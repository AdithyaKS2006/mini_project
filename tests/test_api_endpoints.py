"""
Comprehensive API endpoint tests — verifying that every endpoint
returns the expected status codes and response structures.
"""
import pytest
from uuid import uuid4


class TestThreatDetectionEndpoints:
    """Verify all threat_detection endpoints."""

    def test_threat_feed(self, analyst_client, sample_ioc):
        response = analyst_client.get('/api/v1/threats/')
        assert response.status_code == 200

    def test_threat_stats(self, analyst_client):
        response = analyst_client.get('/api/v1/threats/stats/')
        assert response.status_code == 200

    def test_threat_detail(self, analyst_client, sample_ioc):
        response = analyst_client.get(f'/api/v1/threats/{sample_ioc.id}/')
        assert response.status_code == 200

    def test_threat_export_csv(self, analyst_client):
        response = analyst_client.get('/api/v1/threats/export/')
        assert response.status_code == 200
        assert response['Content-Type'].startswith('text/csv')

    def test_campaigns_list(self, analyst_client):
        response = analyst_client.get('/api/v1/campaigns/')
        assert response.status_code == 200

    def test_packet_upload_no_auth(self, unauthenticated_client):
        response = unauthenticated_client.post('/api/v1/analyze/packet/', {})
        assert response.status_code == 401

    def test_ml_classify_single(self, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': '1.2.3.4', 'type': 'ip',
        })
        assert response.status_code == 200

    def test_ml_classify_bulk(self, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/bulk/', {
            'items': [{'value': '1.2.3.4', 'type': 'ip'}],
        }, format='json')
        assert response.status_code == 200


class TestUserEndpoints:
    """Verify all user management endpoints."""

    def test_list_users_admin(self, admin_client):
        response = admin_client.get('/api/v1/users/')
        assert response.status_code == 200

    def test_list_users_analyst_denied(self, analyst_client):
        response = analyst_client.get('/api/v1/users/')
        assert response.status_code == 403

    def test_me_endpoint(self, analyst_client):
        response = analyst_client.get('/api/v1/users/me/')
        assert response.status_code == 200

    def test_user_detail_admin(self, admin_client, analyst_user):
        response = admin_client.get(f'/api/v1/users/{analyst_user.id}/')
        assert response.status_code == 200

    def test_audit_log(self, admin_client):
        response = admin_client.get('/api/v1/audit-log/')
        assert response.status_code == 200

    def test_leaderboard(self, analyst_client):
        response = analyst_client.get('/api/v1/leaderboard/')
        assert response.status_code == 200


class TestIncidentEndpoints:
    """Verify all incident endpoints."""

    def test_incident_list(self, analyst_client, sample_incident):
        response = analyst_client.get('/api/v1/incidents/')
        assert response.status_code == 200

    def test_incident_detail(self, analyst_client, sample_incident):
        response = analyst_client.get(f'/api/v1/incidents/{sample_incident.id}/')
        assert response.status_code == 200

    def test_playbook_list(self, analyst_client):
        response = analyst_client.get('/api/v1/incidents/playbooks/')
        assert response.status_code == 200


class TestAnalyticsEndpoints:
    """Verify all analytics endpoints."""

    def test_dashboard(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/dashboard/')
        assert response.status_code == 200

    def test_threat_timeline(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/threat-timeline/')
        assert response.status_code == 200

    def test_severity_dist(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/severity/')
        assert response.status_code == 200

    def test_attack_distribution(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/attack-distribution/')
        assert response.status_code == 200

    def test_geography(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/geography/')
        assert response.status_code == 200

    def test_mitre_heatmap(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/mitre-heatmap/')
        assert response.status_code == 200

    def test_executive_summary(self, analyst_client):
        response = analyst_client.get('/api/v1/analytics/executive-summary/')
        assert response.status_code == 200

    def test_analyst_performance(self, admin_client):
        response = admin_client.get('/api/v1/analytics/analyst-performance/')
        assert response.status_code == 200


class TestBlockchainEndpoints:
    """Verify all blockchain endpoints."""

    def test_tx_list(self, analyst_client):
        response = analyst_client.get('/api/v1/blockchain/transactions/')
        assert response.status_code == 200

    def test_zk_generate(self, analyst_client):
        response = analyst_client.post('/api/v1/blockchain/zk/generate/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 201

    def test_governance_proposals(self, analyst_client):
        response = analyst_client.get('/api/v1/blockchain/governance/proposals/')
        assert response.status_code == 200

    def test_blockchain_stats(self, analyst_client):
        response = analyst_client.get('/api/v1/blockchain/stats/')
        assert response.status_code == 200

    def test_blockchain_reputation(self, analyst_client):
        response = analyst_client.get('/api/v1/blockchain/reputation/')
        assert response.status_code == 200


class TestMLModelEndpoints:
    """Verify all ML model endpoints."""

    def test_model_list(self, analyst_client):
        response = analyst_client.get('/api/v1/ai/models/')
        assert response.status_code == 200

    def test_model_compare(self, analyst_client):
        response = analyst_client.get('/api/v1/ai/models/compare/')
        assert response.status_code == 200

    def test_scoring_config(self, analyst_client):
        response = analyst_client.get('/api/v1/ai/scoring/config/')
        assert response.status_code == 200

    def test_autohunt_results(self, analyst_client):
        response = analyst_client.get('/api/v1/ai/autohunt/results/')
        assert response.status_code == 200


class TestSandboxEndpoints:
    """Verify all sandbox endpoints."""

    def test_submit(self, analyst_client, mock_celery_tasks):
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash', 'hash': 'a' * 64,
        })
        assert response.status_code == 202

    def test_history(self, analyst_client):
        response = analyst_client.get('/api/v1/sandbox/history/')
        assert response.status_code == 200

    def test_classify_hash(self, analyst_client):
        response = analyst_client.post('/api/v1/sandbox/classify/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 200


class TestAdminEndpoints:
    """Verify admin-only endpoints."""

    def test_system_health_admin(self, admin_client):
        response = admin_client.get('/api/v1/admin/health/')
        assert response.status_code == 200

    def test_system_health_analyst_denied(self, analyst_client):
        response = analyst_client.get('/api/v1/admin/health/')
        assert response.status_code == 403

    def test_api_keys_list(self, admin_client):
        response = admin_client.get('/api/v1/admin/api-keys/')
        assert response.status_code == 200

    def test_api_keys_analyst_access(self, analyst_client):
        """Authenticated analysts can access their own API keys."""
        response = analyst_client.get('/api/v1/admin/api-keys/')
        assert response.status_code == 200

    def test_toggle_user_status(self, admin_client, analyst_user):
        response = admin_client.post(
            f'/api/v1/admin/users/{analyst_user.id}/toggle-status/'
        )
        assert response.status_code == 200


class TestNotificationEndpoints:
    """Verify notification API endpoints."""

    def test_list_notifications(self, analyst_client):
        response = analyst_client.get('/api/v1/admin/notifications/')
        assert response.status_code == 200

    def test_unread_count(self, analyst_client):
        response = analyst_client.get('/api/v1/admin/notifications/unread-count/')
        assert response.status_code == 200
        assert 'unread_count' in response.data

    def test_notification_list_unauthenticated(self, unauthenticated_client):
        response = unauthenticated_client.get('/api/v1/admin/notifications/')
        assert response.status_code == 401


class TestReportEndpoints:
    """Verify report generation endpoints."""

    def test_generate_report_pdf(self, analyst_client, mock_celery_tasks):
        response = analyst_client.post('/api/v1/reports/generate/', {
            'format': 'pdf',
        })
        assert response.status_code == 202
        assert 'report_id' in response.data
        assert 'download_url' in response.data

    def test_generate_report_json(self, analyst_client, mock_celery_tasks):
        response = analyst_client.post('/api/v1/reports/generate/', {
            'format': 'json',
        })
        assert response.status_code == 202

    def test_generate_report_stix(self, analyst_client, mock_celery_tasks):
        response = analyst_client.post('/api/v1/reports/generate/', {
            'format': 'stix',
        })
        assert response.status_code == 202

    def test_generate_report_invalid_format(self, analyst_client):
        response = analyst_client.post('/api/v1/reports/generate/', {
            'format': 'invalid',
        })
        assert response.status_code == 400

    def test_report_history(self, analyst_client):
        response = analyst_client.get('/api/v1/reports/history/')
        assert response.status_code == 200


class TestHealthEndpoint:
    """Verify the health check endpoint."""

    def test_health_check(self, unauthenticated_client):
        response = unauthenticated_client.get('/api/v1/health/')
        assert response.status_code == 200
        assert 'status' in response.data
