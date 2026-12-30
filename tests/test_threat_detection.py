"""
Tests for threat detection — IoC feed, classification, submission, and bulk actions.
"""
from unittest.mock import patch, MagicMock


class TestThreatFeed:
    """Tests for the threat indicator feed API."""

    def test_list_threats_authenticated(self, analyst_client, sample_ioc):
        """Authenticated users can list all threats."""
        response = analyst_client.get('/api/v1/threats/')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        assert len(results) >= 1

    def test_list_threats_unauthenticated(self, unauthenticated_client):
        """Unauthenticated requests must return 401."""
        response = unauthenticated_client.get('/api/v1/threats/')
        assert response.status_code == 401

    def test_filter_by_severity(self, db, analyst_client):
        """Severity filter returns only matching IoCs."""
        from tests.factories import ThreatIndicatorFactory

        ThreatIndicatorFactory(severity='critical')
        ThreatIndicatorFactory(severity='low')
        response = analyst_client.get('/api/v1/threats/?severity=critical')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        for ioc in results:
            assert ioc['severity'] == 'critical'

    def test_filter_by_type(self, db, analyst_client):
        """IoC type filter returns only matching types."""
        from tests.factories import ThreatIndicatorFactory

        ThreatIndicatorFactory(ioc_type='ip')
        ThreatIndicatorFactory(ioc_type='domain')
        response = analyst_client.get('/api/v1/threats/?type=domain')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        for ioc in results:
            assert ioc['ioc_type'] == 'domain'

    def test_search_filter(self, db, analyst_client):
        """Search by value returns matching IoCs (skipped on SQLite)."""
        import pytest
        from tests.factories import ThreatIndicatorFactory
        from django.db import connection

        if connection.vendor == 'sqlite':
            pytest.skip("PostgreSQL full-text search not available in SQLite")

        ThreatIndicatorFactory(value='192.168.1.100')
        ThreatIndicatorFactory(value='10.0.0.1')
        response = analyst_client.get('/api/v1/threats/?search=192.168')
        assert response.status_code == 200
        assert response.data['count'] >= 1
        for ioc in response.data['results']:
            assert '192.168' in ioc['value']

    def test_verified_filter(self, db, analyst_client, sample_ioc):
        """Filter for blockchain-verified IoCs."""
        sample_ioc.blockchain_verified = True
        sample_ioc.save()
        response = analyst_client.get('/api/v1/threats/?verified=true')
        assert response.status_code == 200
        for ioc in response.data['results']:
            assert ioc['blockchain_verified'] is True

    def test_stats_endpoint(self, db, analyst_client, sample_ioc):
        """Dashboard stats endpoint returns correct structure."""
        response = analyst_client.get('/api/v1/threats/stats/')
        assert response.status_code == 200
        assert 'total' in response.data
        assert 'by_severity' in response.data
        assert 'by_type' in response.data
        assert 'verified_count' in response.data
        assert response.data['total'] >= 1


class TestThreatCreation:
    """Tests for creating threat indicators."""

    def test_create_ioc_triggers_classification(self, db, analyst_client, mock_celery_tasks):
        """Creating an IoC queues a Celery task for ML classification."""
        response = analyst_client.post('/api/v1/threats/', {
            'ioc_type': 'ip',
            'value': '192.168.1.100',
            'source': 'Test Submission',
        })
        assert response.status_code == 201
        from apps.threat_detection.tasks import classify_ioc_async
        classify_ioc_async.delay.assert_called_once()

    def test_create_ioc_requires_auth(self, unauthenticated_client):
        """Unauthenticated users cannot create IoCs."""
        response = unauthenticated_client.post('/api/v1/threats/', {
            'ioc_type': 'ip',
            'value': '192.168.1.1',
        })
        assert response.status_code == 401

    def test_create_ioc_invalid_value(self, analyst_client):
        """Invalid IoC values (bad characters) must be rejected."""
        response = analyst_client.post('/api/v1/threats/', {
            'ioc_type': 'ip',
            'value': 'not;an;ip;with;bad;chars',
        })
        assert response.status_code == 400

    def test_create_ioc_invalid_type(self, analyst_client):
        """Invalid ioc_type must be rejected."""
        response = analyst_client.post('/api/v1/threats/', {
            'ioc_type': 'invalid_type',
            'value': '192.168.1.1',
        })
        assert response.status_code == 400

    def test_ioc_creation_awards_xp(self, db, analyst_client, analyst_user):
        """Creating an IoC awards reputation XP to the submitter."""
        initial_xp = analyst_user.xp_points
        response = analyst_client.post('/api/v1/threats/', {
            'ioc_type': 'domain',
            'value': 'evil-domain.com',
            'source': 'Test',
        })
        assert response.status_code == 201
        analyst_user.refresh_from_db()
        assert analyst_user.xp_points > initial_xp


class TestThreatDetail:
    """Tests for individual IoC operations."""

    def test_get_ioc_detail(self, analyst_client, sample_ioc):
        """Retrieve details of a specific IoC."""
        response = analyst_client.get(f'/api/v1/threats/{sample_ioc.id}/')
        assert response.status_code == 200
        assert response.data['ioc_type'] == 'ip'
        assert response.data['value'] == '185.220.101.45'

    def test_update_ioc(self, analyst_client, sample_ioc):
        """Owner can update their IoC."""
        response = analyst_client.patch(
            f'/api/v1/threats/{sample_ioc.id}/',
            {'description': 'Updated description'},
        )
        assert response.status_code == 200

    def test_delete_ioc(self, analyst_client, sample_ioc):
        """Owner can delete their IoC."""
        response = analyst_client.delete(f'/api/v1/threats/{sample_ioc.id}/')
        assert response.status_code == 204

    def test_submit_to_blockchain_requires_validator(self, analyst_client, sample_ioc):
        """Only validators and admins can submit IoCs to the blockchain."""
        response = analyst_client.post(
            f'/api/v1/threats/{sample_ioc.id}/submit-to-blockchain/'
        )
        assert response.status_code == 403

    def test_submit_to_blockchain_as_validator(
        self, db, validator_client, sample_ioc, mock_celery_tasks
    ):
        """Validators can submit verified IoCs to the blockchain."""
        response = validator_client.post(
            f'/api/v1/threats/{sample_ioc.id}/submit-to-blockchain/'
        )
        assert response.status_code == 200
        assert 'tx_hash' in response.data
        # Verify the IoC was marked as verified
        from apps.threat_detection.models import ThreatIndicator
        updated = ThreatIndicator.objects.get(id=sample_ioc.id)
        assert updated.blockchain_verified is True

    def test_mark_false_positive(self, db, analyst_client, sample_ioc):
        """Marking an IoC as false positive updates status and reputation."""
        original_reputation = sample_ioc.submitted_by.reputation_score
        response = analyst_client.post(
            f'/api/v1/threats/{sample_ioc.id}/mark-false-positive/'
        )
        assert response.status_code == 200
        sample_ioc.refresh_from_db()
        assert sample_ioc.status == 'false_positive'
        sample_ioc.submitted_by.refresh_from_db()
        assert sample_ioc.submitted_by.reputation_score < original_reputation


class TestPacketAnalysis:
    """Tests for PCAP upload and analysis."""

    def test_file_upload_rejects_non_pcap(self, analyst_client):
        """Non-PCAP file uploads must be rejected with 400."""
        from io import BytesIO

        fake_file = BytesIO(b'not a pcap file' * 100)
        fake_file.name = 'test.txt'
        response = analyst_client.post(
            '/api/v1/analyze/packet/',
            {'file': fake_file},
        )
        assert response.status_code == 400
        assert 'Invalid' in response.data.get('error', '')

    def test_file_upload_requires_file(self, analyst_client):
        """Missing file must return 400."""
        response = analyst_client.post('/api/v1/analyze/packet/', {})
        assert response.status_code == 400
        assert response.data['error'] == 'No file provided'

    def test_file_upload_rejects_wrong_extension(self, analyst_client):
        """Files without .pcap/.pcapng extension must be rejected."""
        from io import BytesIO

        fake_file = BytesIO(b'\xd4\xc3\xb2\xa1' + b'\x00' * 2048)
        fake_file.name = 'malware.exe'
        response = analyst_client.post(
            '/api/v1/analyze/packet/',
            {'file': fake_file},
        )
        assert response.status_code == 400

    def test_file_upload_queues_analysis(
        self, db, analyst_client, mock_celery_tasks
    ):
        """Valid PCAP upload creates an analysis and queues the task."""
        from io import BytesIO
        from apps.threat_detection.models import PacketAnalysis

        # Minimal valid PCAP file (magic number + header)
        pcap_data = b'\xd4\xc3\xb2\xa1' + b'\x00' * 2048
        pcap_file = BytesIO(pcap_data)
        pcap_file.name = 'capture.pcap'

        response = analyst_client.post(
            '/api/v1/analyze/packet/',
            {'file': pcap_file},
        )
        assert response.status_code == 202
        assert 'analysis_id' in response.data
        assert 'status' in response.data
        assert response.data['status'] == 'queued'

        from apps.threat_detection.tasks import analyze_packet_capture
        analyze_packet_capture.delay.assert_called_once()

    def test_file_upload_rejects_oversized_file(self, analyst_client):
        """Files over 100MB must be rejected."""
        from io import BytesIO

        fake_file = BytesIO(b'\xd4\xc3\xb2\xa1' + b'\x00' * (101 * 1024 * 1024))
        fake_file.name = 'large.pcap'
        response = analyst_client.post(
            '/api/v1/analyze/packet/',
            {'file': fake_file},
        )
        assert response.status_code == 400


class TestThreatBulkActions:
    """Tests for bulk IoC operations."""

    def test_bulk_false_positive(self, db, analyst_client, analyst_user):
        """Bulk false-positive action marks all specified IoCs."""
        from tests.factories import ThreatIndicatorFactory

        iocs = [ThreatIndicatorFactory(submitted_by=analyst_user) for _ in range(3)]
        ioc_ids = [str(ioc.id) for ioc in iocs]
        response = analyst_client.post('/api/v1/threats/bulk/', {
            'action': 'false_positive',
            'ids': ioc_ids,
        }, format='json')
        assert response.status_code == 200
        assert response.data['processed'] == 3

    def test_bulk_invalid_action(self, analyst_client, sample_ioc):
        """Invalid bulk action should be rejected."""
        response = analyst_client.post('/api/v1/threats/bulk/', {
            'action': 'invalid_action',
            'ids': [str(sample_ioc.id)],
        })
        assert response.status_code == 200
        assert response.data['failed'] >= 1

    def test_bulk_action_validates_ids(self, analyst_client):
        """Bulk actions must handle invalid IDs gracefully."""
        response = analyst_client.post('/api/v1/threats/bulk/', {
            'action': 'false_positive',
            'ids': ['invalid-uuid'],
        })
        assert response.status_code == 200
        assert response.data['failed'] >= 1


class TestClassificationEndpoint:
    """Tests for real-time ML classification."""

    def test_classify_without_value(self, analyst_client):
        """Classification without a value must return 400."""
        response = analyst_client.post('/api/v1/ml/classify/', {})
        assert response.status_code == 400

    def test_classify_returns_attack_classes(self, db, analyst_client):
        """Classification endpoint returns all attack classes."""
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': '8.8.8.8',
            'type': 'ip',
        })
        assert response.status_code == 200
        assert 'attack_classes' in response.data
        assert len(response.data['attack_classes']) == 9
        assert 'classification' in response.data

    def test_bulk_classify_rejects_too_many(self, analyst_client):
        """Bulk classify must reject more than 100 items."""
        items = [{'value': f'10.0.0.{i}', 'type': 'ip'} for i in range(101)]
        response = analyst_client.post('/api/v1/ml/classify/bulk/', {
            'items': items,
        }, format='json')
        assert response.status_code == 400
        assert 'Maximum 100' in response.data.get('error', '')
