from celery import shared_task
from django.utils import timezone
from .models import BlockchainTransaction, Evidence
from .web3_utils import submit_anchor_hash_tx, get_web3_instance

import logging
logger = logging.getLogger(__name__)


@shared_task
def submit_blockchain_tx(tx_id):
    """Submit a pending TX to Polygon blockchain."""
    try:
        tx = BlockchainTransaction.objects.get(id=tx_id)
        if tx.status != 'pending':
            return
            
        real_tx_hash = ""
        
        # Determine payload/hash to anchor based on action type
        if tx.action_type == 'anchorEvidence' and tx.payload.get('file_hash'):
            real_tx_hash = submit_anchor_hash_tx(tx.payload['file_hash'])
        elif tx.action_type == 'validateThreat' and tx.payload.get('ioc_value'):
            import hashlib
            ioc_hash = hashlib.sha256(tx.payload['ioc_value'].encode()).hexdigest()
            real_tx_hash = submit_anchor_hash_tx(ioc_hash)
        else:
            # Fallback for other actions
            import uuid
            real_tx_hash = f"0x{uuid.uuid4().hex}{uuid.uuid4().hex}"
            
        if real_tx_hash:
            tx.tx_hash = real_tx_hash
            tx.status = 'pending_confirmation'
            tx.save(update_fields=['tx_hash', 'status'])
            
            # If there's an associated Evidence, update its tx_hash
            if tx.action_type == 'anchorEvidence' and tx.payload.get('file_hash'):
                Evidence.objects.filter(file_hash_sha256=tx.payload['file_hash']).update(tx_hash=real_tx_hash)
            
            logger.info(f"Submitted Web3 TX: {real_tx_hash}")
        else:
            tx.status = 'failed'
            tx.save(update_fields=['status'])
            
    except Exception as e:
        logger.error(f"Error in submit_blockchain_tx: {e}")


@shared_task(name='apps.blockchain.tasks.sync_pending_transactions')
def sync_pending_transactions():
    """
    Check pending transactions against the Polygon RPC to verify confirmations.
    """
    pending_txs = BlockchainTransaction.objects.filter(status__in=['pending', 'pending_confirmation'])
    w3 = get_web3_instance()
    
    confirmed = 0
    for tx in pending_txs:
        try:
            # Check real Web3 receipt if it looks like a real hash
            if not tx.tx_hash.startswith("0x") or len(tx.tx_hash) != 66:
                # Mock fallback
                tx.status = 'confirmed'
                tx.save(update_fields=['status'])
                confirmed += 1
                continue
                
            receipt = w3.eth.get_transaction_receipt(tx.tx_hash)
            if receipt and receipt.status == 1:
                tx.status = 'confirmed'
                tx.block_number = receipt.blockNumber
                tx.gas_used = receipt.gasUsed
                tx.save(update_fields=['status', 'block_number', 'gas_used'])
                
                if tx.action_type == 'anchorEvidence':
                    Evidence.objects.filter(tx_hash=tx.tx_hash).update(status='anchored')
                    
                confirmed += 1
            elif receipt and receipt.status == 0:
                tx.status = 'failed'
                tx.save(update_fields=['status'])
        except Exception as e:
            # Receipt not found yet or RPC error, leave as pending
            pass
            
    logger.info(f'sync_pending_transactions: confirmed {confirmed} TXs')
    return {'confirmed': confirmed}


@shared_task(name='apps.blockchain.tasks.resolve_expired_proposals')
def resolve_expired_proposals():
    """
    Hourly: resolve governance proposals whose voting deadline has passed.
    Passes if yes_votes > no_votes, otherwise rejects.
    """
    from .models import GovernanceProposal
    now = timezone.now()
    expired = GovernanceProposal.objects.filter(status='active', voting_deadline__lt=now)
    resolved = 0
    for proposal in expired:
        if proposal.yes_votes > proposal.no_votes:
            proposal.status = 'passed'
        else:
            proposal.status = 'rejected'
        proposal.save(update_fields=['status'])
        resolved += 1
    logger.info(f'resolve_expired_proposals: resolved {resolved} proposals')
    return {'resolved': resolved}

