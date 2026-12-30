"""
Tests for blockchain integration — transactions, ZK proofs, governance, and evidence.
"""
import pytest
from unittest.mock import patch


class TestBlockchainTransactions:
    """Tests for blockchain transaction listing and detail."""

    def test_list_transactions_authenticated(self, analyst_client, db):
        """Authenticated users can list blockchain transactions."""
        from tests.factories import BlockchainTXFactory

        BlockchainTXFactory(action_type='validateThreat')
        BlockchainTXFactory(action_type='anchorEvidence')

        response = analyst_client.get('/api/v1/blockchain/transactions/')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        assert len(results) >= 2

    def test_list_transactions_unauthenticated(self, unauthenticated_client):
        """Unauthenticated users get 401."""
        response = unauthenticated_client.get('/api/v1/blockchain/transactions/')
        assert response.status_code == 401

    def test_filter_by_action_type(self, analyst_client, db):
        """Transactions can be filtered by action_type."""
        from tests.factories import BlockchainTXFactory

        BlockchainTXFactory(action_type='validateThreat')
        BlockchainTXFactory(action_type='anchorEvidence')

        response = analyst_client.get('/api/v1/blockchain/transactions/?action_type=anchorEvidence')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        for tx in results:
            assert tx['action_type'] == 'anchorEvidence'

    def test_filter_by_status(self, analyst_client, db):
        """Transactions can be filtered by status."""
        from tests.factories import BlockchainTXFactory

        BlockchainTXFactory(status='confirmed')
        BlockchainTXFactory(status='pending')

        response = analyst_client.get('/api/v1/blockchain/transactions/?status=pending')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        for tx in results:
            assert tx['status'] == 'pending'

    def test_get_transaction_by_tx_hash(self, analyst_client, db):
        """Transactions are retrievable by tx_hash."""
        from tests.factories import BlockchainTXFactory

        tx = BlockchainTXFactory()
        response = analyst_client.get(f'/api/v1/blockchain/transactions/{tx.tx_hash}/')
        assert response.status_code == 200
        assert response.data['tx_hash'] == tx.tx_hash


class TestEvidenceAnchoring:
    """Tests for blockchain evidence submission and verification."""

    def test_anchor_evidence_requires_auth(self, unauthenticated_client):
        """Evidence anchoring requires authentication."""
        response = unauthenticated_client.post('/api/v1/blockchain/evidence/anchor/', {
            'filename': 'test.txt',
            'file_hash': 'a' * 64,
            'evidence_type': 'report',
            'notes': 'Test evidence',
        })
        assert response.status_code == 401

    def test_anchor_evidence_valid(self, analyst_client, db, mock_celery_tasks):
        """Valid evidence submission returns 201 with blockchain record."""
        response = analyst_client.post('/api/v1/blockchain/evidence/anchor/', {
            'filename': 'threat_report.pdf',
            'file_hash_sha256': 'a' * 64,
            'file_size_bytes': 1024,
            'evidence_type': 'report',
            'notes': 'Q4 threat report',
        })
        assert response.status_code == 201

    def test_anchor_evidence_missing_hash(self, analyst_client):
        """Missing file_hash returns 400."""
        response = analyst_client.post('/api/v1/blockchain/evidence/anchor/', {
            'filename': 'test.txt',
        })
        assert response.status_code == 400


class TestZKProofs:
    """Tests for zero-knowledge proof generation and verification."""

    def test_generate_zk_proof(self, analyst_client, db):
        """ZK proof generation creates a valid proof record."""
        response = analyst_client.post('/api/v1/blockchain/zk/generate/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 201
        assert 'proof_string' in response.data
        assert response.data['proof_string'].startswith('mock_proof_')

    def test_verify_zk_proof(self, analyst_client, db):
        """A valid proof string verifies successfully."""
        gen_response = analyst_client.post('/api/v1/blockchain/zk/generate/', {
            'hash': 'a' * 64,
        })
        proof_string = gen_response.data['proof_string']

        verify_response = analyst_client.post('/api/v1/blockchain/zk/verify/', {
            'proof': proof_string,
        })
        assert verify_response.status_code == 200
        assert verify_response.data['is_valid'] is True

    def test_verify_invalid_zk_proof(self, analyst_client):
        """An invalid proof string fails verification."""
        response = analyst_client.post('/api/v1/blockchain/zk/verify/', {
            'proof': 'nonexistent_proof',
        })
        assert response.status_code == 400
        assert response.data['is_valid'] is False


class TestGovernance:
    """Tests for governance proposals and voting."""

    def test_create_proposal(self, analyst_client, db):
        """Authenticated users can create governance proposals."""
        from django.utils import timezone
        from datetime import timedelta

        response = analyst_client.post('/api/v1/blockchain/governance/proposals/', {
            'title': 'Increase validation reward',
            'description': 'Proposal to increase reward from 10 to 25 XP',
            'parameter_to_change': 'validation_reward',
            'new_value': '25',
            'quorum_required': 0.2,
            'voting_deadline': (timezone.now() + timedelta(days=7)).isoformat(),
        })
        assert response.status_code == 201
        assert response.data['title'] == 'Increase validation reward'
        assert 'proposer' in response.data

    def test_vote_on_proposal(self, analyst_client, db, mock_celery_tasks):
        """Users can vote on proposals."""
        from django.utils import timezone
        from datetime import timedelta

        proposal_resp = analyst_client.post('/api/v1/blockchain/governance/proposals/', {
            'title': 'Test Proposal',
            'description': 'A test proposal',
            'parameter_to_change': 'reward_rate',
            'new_value': '50',
            'quorum_required': 0.2,
            'voting_deadline': (timezone.now() + timedelta(days=7)).isoformat(),
        })
        assert proposal_resp.status_code == 201
        proposal_id = proposal_resp.data['id']

        vote_resp = analyst_client.post('/api/v1/blockchain/governance/vote/', {
            'proposal_id': proposal_id,
            'vote': 'yes',
        }, format='json')
        assert vote_resp.status_code == 201
        assert 'tx_hash' in vote_resp.data

    def test_double_vote_rejected(self, analyst_client, db, mock_celery_tasks):
        """A user cannot vote twice on the same proposal."""
        from django.utils import timezone
        from datetime import timedelta

        proposal_resp = analyst_client.post('/api/v1/blockchain/governance/proposals/', {
            'title': 'Double Vote Test',
            'description': 'Test',
            'parameter_to_change': 'threshold',
            'new_value': '3',
            'quorum_required': 0.2,
            'voting_deadline': (timezone.now() + timedelta(days=7)).isoformat(),
        })
        proposal_id = proposal_resp.data['id']

        analyst_client.post('/api/v1/blockchain/governance/vote/', {
            'proposal_id': proposal_id, 'vote': 'yes'
        }, format='json')
        double_vote = analyst_client.post('/api/v1/blockchain/governance/vote/', {
            'proposal_id': proposal_id, 'vote': 'no'
        }, format='json')
        assert double_vote.status_code == 400

    def test_vote_on_nonexistent_proposal(self, analyst_client):
        """Voting on a non-existent proposal returns 404."""
        from uuid import uuid4
        response = analyst_client.post('/api/v1/blockchain/governance/vote/', {
            'proposal_id': str(uuid4()),
            'vote': 'yes',
        }, format='json')
        assert response.status_code == 404


class TestBlockchainStats:
    """Tests for blockchain statistics endpoints."""

    def test_stats_endpoint(self, analyst_client, db):
        """Stats endpoint returns blockchain summary."""
        from tests.factories import BlockchainTXFactory

        BlockchainTXFactory(status='confirmed')
        response = analyst_client.get('/api/v1/blockchain/stats/')
        assert response.status_code == 200
        assert 'total_txs' in response.data
        assert 'gas_price' in response.data

    def test_reputation_endpoint(self, analyst_client, db):
        """Reputation endpoint returns user's reputation score."""
        response = analyst_client.get('/api/v1/blockchain/reputation/')
        assert response.status_code == 200
        assert 'reputation_score' in response.data
        assert 'rank' in response.data
