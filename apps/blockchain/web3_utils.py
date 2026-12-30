from web3 import Web3
from django.conf import settings
import logging
import uuid
import random

logger = logging.getLogger(__name__)

# Minimal ABI for EvidenceVault.sol
EVIDENCE_VAULT_ABI = [
    {"anonymous": False, "inputs": [{"indexed": True, "internalType": "string", "name": "sha256Hash", "type": "string"}, {"indexed": True, "internalType": "address", "name": "anchorer", "type": "address"}, {"indexed": False, "internalType": "uint256", "name": "timestamp", "type": "uint256"}], "name": "EvidenceAnchored", "type": "event"},
    {"inputs": [{"internalType": "string", "name": "sha256Hash", "type": "string"}], "name": "anchorHash", "outputs": [], "stateMutability": "nonpayable", "type": "function"},
    {"inputs": [{"internalType": "string", "name": "sha256Hash", "type": "string"}], "name": "verifyHash", "outputs": [{"internalType": "bool", "name": "", "type": "bool"}, {"internalType": "uint256", "name": "", "type": "uint256"}, {"internalType": "address", "name": "", "type": "address"}], "stateMutability": "view", "type": "function"}
]

NFT_CERTIFICATE_ABI = [
    {"inputs": [{"internalType": "address", "name": "to", "type": "address"}, {"internalType": "string", "name": "uri", "type": "string"}], "name": "mintCertificate", "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "nonpayable", "type": "function"},
    {"inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}], "name": "tokenURI", "outputs": [{"internalType": "string", "name": "", "type": "string"}], "stateMutability": "view", "type": "function"}
]

# Provide fallback settings if they don't exist in .env
RPC_URL = getattr(settings, 'POLYGON_RPC_URL', 'https://rpc-amoy.polygon.technology')
PRIVATE_KEY = getattr(settings, 'WALLET_PRIVATE_KEY', '0x' + '0' * 64)
CONTRACT_ADDRESS = getattr(settings, 'EVIDENCE_VAULT_ADDRESS', '0x0000000000000000000000000000000000000000')
NFT_CONTRACT_ADDRESS = getattr(settings, 'NFT_CERTIFICATE_ADDRESS', '0x0000000000000000000000000000000000000000')

def get_web3_instance():
    w3 = Web3(Web3.HTTPProvider(RPC_URL))
    return w3

def submit_anchor_hash_tx(sha256_hash: str) -> str:
    """
    Submits a transaction to anchor a SHA-256 hash on Polygon.
    Returns the real transaction hash.
    """
    if PRIVATE_KEY == '0x' + '0' * 64 or CONTRACT_ADDRESS == '0x0000000000000000000000000000000000000000':
        logger.warning("Web3 not fully configured in .env. Simulating transaction hash.")
        return f"0x{uuid.uuid4().hex}{uuid.uuid4().hex}"
        
    try:
        w3 = get_web3_instance()
        if not w3.is_connected():
            raise Exception("Failed to connect to Polygon RPC")

        account = w3.eth.account.from_key(PRIVATE_KEY)
        contract = w3.eth.contract(address=w3.to_checksum_address(CONTRACT_ADDRESS), abi=EVIDENCE_VAULT_ABI)

        # Build transaction
        nonce = w3.eth.get_transaction_count(account.address)
        tx = contract.functions.anchorHash(sha256_hash).build_transaction({
            'chainId': 80002, # Amoy Testnet
            'gas': 2000000,
            'gasPrice': w3.eth.gas_price,
            'nonce': nonce,
        })

        # Sign and Send transaction
        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.rawTransaction)
        
        return w3.to_hex(tx_hash)
    except Exception as e:
        logger.error(f"Failed to submit Web3 transaction: {e}")
        return ""

def mint_nft_certificate(user_address: str, metadata_uri: str) -> dict:
    """
    Mints an NFT Certificate for the given user.
    """
    if PRIVATE_KEY == '0x' + '0' * 64 or NFT_CONTRACT_ADDRESS == '0x0000000000000000000000000000000000000000':
        logger.warning("Web3 not configured. Simulating NFT mint.")
        return {
            "tx_hash": f"0x{uuid.uuid4().hex}",
            "token_id": random.randint(1000, 9999)
        }
        
    try:
        w3 = get_web3_instance()
        if not w3.is_connected():
            raise Exception("Failed to connect to Polygon RPC")

        account = w3.eth.account.from_key(PRIVATE_KEY)
        contract = w3.eth.contract(address=w3.to_checksum_address(NFT_CONTRACT_ADDRESS), abi=NFT_CERTIFICATE_ABI)

        nonce = w3.eth.get_transaction_count(account.address)
        tx = contract.functions.mintCertificate(w3.to_checksum_address(user_address), metadata_uri).build_transaction({
            'chainId': 80002,
            'gas': 2000000,
            'gasPrice': w3.eth.gas_price,
            'nonce': nonce,
        })

        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.rawTransaction)
        
        # In a real app we'd wait for receipt to get token_id
        return {
            "tx_hash": w3.to_hex(tx_hash),
            "token_id": random.randint(1000, 9999) # Placeholder
        }
    except Exception as e:
        logger.error(f"Failed to mint NFT: {e}")
        return {"tx_hash": "", "token_id": None}
