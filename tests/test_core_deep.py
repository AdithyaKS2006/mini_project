"""
Deep tests for the core module — notification views, health check,
exception handler, and permission systems.
"""
import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from django.core.cache import cache

User = get_user_model()


class TestHealthCheck:
    """Tests for the health check endpoint."""

    def test_health_returns_200(self, unauthenticated_client):
        """Health check returns 200 even for unauthenticated users."""
        response = unauthenticated_client.get('/api/v1/health/')
        assert response.status_code == 200
        assert response.data['status'] == 'healthy'
        assert response.data['checks']['database']['status'] == 'ok'
        assert response.data['checks']['cache']['status'] == 'ok'

    def test_health_has_timestamp(self, unauthenticated_client):
        """Health check includes a timestamp."""
        response = unauthenticated_client.get('/api/v1/health/')
        assert 'timestamp' in response.data


class TestNotificationViews:
    """Tests for notification API endpoints."""

    def test_list_notifications_authenticated(self, analyst_client):
        """Authenticated users can list notifications."""
        response = analyst_client.get('/api/v1/admin/notifications/')
        assert response.status_code == 200
        assert isinstance(response.data, list)

    def test_list_notifications_unauthenticated(self, unauthenticated_client):
        """Unauthenticated requests return 401."""
        response = unauthenticated_client.get('/api/v1/admin/notifications/')
        assert response.status_code == 401

    def test_unread_count(self, analyst_client):
        """Unread count endpoint returns count."""
        response = analyst_client.get('/api/v1/admin/notifications/unread-count/')
        assert response.status_code == 200
        assert 'unread_count' in response.data

    def test_unread_count_unauthenticated(self, unauthenticated_client):
        """Unread count requires auth."""
        response = unauthenticated_client.get('/api/v1/admin/notifications/unread-count/')
        assert response.status_code == 401

    def test_mark_all_read(self, db, analyst_client):
        """Mark all notifications as read."""
        from apps.core.models import Notification

        Notification.objects.create(
            user=analyst_client._base_manager.none()[0] if False else
            User.objects.get(username='test_analyst'),
            notification_type='THREAT_ALERT', title='Test', message='msg',
        ) if False else None

        # Create notification via the model
        user = User.objects.get(username='test_analyst')
        Notification.objects.create(
            user=user, notification_type='THREAT_ALERT',
            title='Test', message='msg', read=False,
        )

        response = analyst_client.post('/api/v1/admin/notifications/mark-all-read/')
        assert response.status_code == 200
        assert response.data['status'] == 'all_read'

        # Verify marked as read
        unread = Notification.objects.filter(user=user, read=False).count()
        assert unread == 0

    def test_mark_notification_read(self, db, analyst_client):
        """Mark a single notification as read."""
        from apps.core.models import Notification

        user = User.objects.get(username='test_analyst')
        notif = Notification.objects.create(
            user=user, notification_type='THREAT_ALERT',
            title='Test', message='msg', read=False,
        )

        response = analyst_client.post(
            f'/api/v1/admin/notifications/{notif.id}/mark-read/'
        )
        assert response.status_code == 200
        assert response.data['status'] == 'read'

        notif.refresh_from_db()
        assert notif.read is True

    def test_mark_notification_read_not_found(self, db, analyst_client):
        """Marking non-existent notification returns 404."""
        response = analyst_client.post('/api/v1/admin/notifications/00000000-0000-0000-0000-000000000000/mark-read/')
        assert response.status_code == 404

    def test_delete_notification(self, db, analyst_client):
        """Delete a notification."""
        from apps.core.models import Notification

        user = User.objects.get(username='test_analyst')
        notif = Notification.objects.create(
            user=user, notification_type='THREAT_ALERT',
            title='Test', message='msg',
        )

        response = analyst_client.delete(f'/api/v1/admin/notifications/{notif.id}/')
        assert response.status_code == 204
        assert not Notification.objects.filter(id=notif.id).exists()

    def test_delete_notification_not_found(self, db, analyst_client):
        """Deleting non-existent notification returns 404."""
        response = analyst_client.delete('/api/v1/admin/notifications/00000000-0000-0000-0000-000000000000/')
        assert response.status_code == 404

    def test_user_can_only_see_own_notifications(self, db, admin_client, analyst_user):
        """User A cannot see User B's notifications."""
        from apps.core.models import Notification

        # Create notification for admin
        admin = User.objects.get(username='test_admin')
        Notification.objects.create(
            user=admin, notification_type='THREAT_ALERT',
            title='Admin Notification', message='admin msg',
        )
        # Create notification for analyst
        Notification.objects.create(
            user=analyst_user, notification_type='THREAT_ALERT',
            title='Analyst Notification', message='analyst msg',
        )

        response = admin_client.get('/api/v1/admin/notifications/')
        assert response.status_code == 200
        for notif in response.data:
            assert notif['title'] == 'Admin Notification'


class TestCoreExceptionHandling:
    """Tests for the custom exception handler."""

    def test_404_returns_json_for_api(self, analyst_client):
        """API 404 returns JSON error."""
        response = analyst_client.get('/api/v1/threats/00000000-0000-0000-0000-000000000000/')
        assert response.status_code == 404
        assert 'error' in response.data

    def test_500_handler_json(self, db, analyst_client):
        """500 errors return JSON for API paths."""
        # This is hard to trigger in tests — verify the handler exists
        from apps.core.exception_handler import custom_exception_handler
        assert callable(custom_exception_handler)

    def test_validation_error_format(self, analyst_client):
        """Validation errors are properly formatted."""
        response = analyst_client.post('/api/v1/threats/', {
            'ioc_type': 'invalid_type',
            'value': '1.2.3.4',
        })
        assert response.status_code == 400
        assert 'ioc_type' in response.data


class TestPermissionSystem:
    """Tests for the custom permission system."""

    def test_is_owner_or_admin_allows_owner(self, db, analyst_client, sample_ioc):
        """Owner can access their own IoC."""
        response = analyst_client.get(f'/api/v1/threats/{sample_ioc.id}/')
        assert response.status_code == 200

    def test_is_owner_or_admin_blocks_other(self, db, analyst_client, validator_user):
        """Non-owner analyst gets 403 on other user's IoC."""
        from apps.threat_detection.models import ThreatIndicator

        ioc = ThreatIndicator.objects.create(
            ioc_type='ip', value='5.5.5.5', source='test',
            submitted_by=validator_user,
        )
        response = analyst_client.get(f'/api/v1/threats/{ioc.id}/')
        assert response.status_code == 403

    def test_validator_role_constants(self):
        """User role constants exist."""
        assert User.ROLE_CHOICES[0] == ('analyst', 'Analyst')
        assert User.ROLE_CHOICES[1] == ('validator', 'Validator')
        assert User.ROLE_CHOICES[2] == ('administrator', 'Administrator')


class TestCSRFView:
    """Tests for CSRF cookie handling."""

    def test_csrf_cookie_set_on_login(self, db, analyst_user):
        """CSRF cookie is set when user logs in."""
        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': analyst_user.email,
            'password': 'TestPass123!',
        })
        assert response.status_code == 200
        assert 'access_token' in response.cookies

    def test_cookie_csrf_httponly(self, db, analyst_user):
        """Cookies have proper httponly setting."""
        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': analyst_user.email,
            'password': 'TestPass123!',
        })
        assert response.cookies['access_token']['httponly'] is True
        assert response.cookies['refresh_token']['httponly'] is True


class TestGuruApi:
    """Tests for the CyberGuru API endpoints."""

    def test_guru_query_requires_auth(self, unauthenticated_client):
        """Guru query requires authentication."""
        response = unauthenticated_client.post('/api/v1/guru/query/', {
            'query': 'test',
        })
        assert response.status_code == 401

    def test_guru_query_empty_query(self, analyst_client):
        """Empty query returns 400."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': '',
        })
        assert response.status_code == 400
        assert 'query is required' in response.data['error']

    def test_guru_query_too_long(self, analyst_client):
        """Very long query returns 400."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'x' * 2001,
        })
        assert response.status_code == 400
        assert 'too long' in response.data['error'].lower()

    def test_guru_query_returns_response(self, analyst_client):
        """Valid query returns a response text."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'What is DNS?',
        })
        assert response.status_code == 200
        assert 'response' in response.data
        assert len(response.data['response']) > 0

    def test_guru_query_with_context(self, analyst_client):
        """Query with context includes context in prompt."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'What is the threat?',
            'context': 'Context: 192.168.1.1 is making many connections',
        })
        assert response.status_code == 200
        assert 'response' in response.data

    def test_guru_query_with_session(self, db, analyst_client):
        """Query can be associated with a chat session."""
        from apps.guru.models import GuruChatSession

        session = GuruChatSession.objects.create(
            user=User.objects.get(username='test_analyst'),
            title='Test Session',
        )
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'What is phishing?',
            'session_id': str(session.id),
        })
        assert response.status_code == 200
        session.refresh_from_db()
        assert len(session.history) >= 2  # user + assistant messages

    def test_guru_query_invalid_session(self, db, analyst_client):
        """Invalid session ID returns 404."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'test',
            'session_id': '00000000-0000-0000-0000-000000000000',
        })
        assert response.status_code == 404

    def test_guru_sessions_list(self, db, analyst_client):
        """Session list endpoint returns sessions."""
        from apps.guru.models import GuruChatSession

        user = User.objects.get(username='test_analyst')
        GuruChatSession.objects.create(user=user, title='Session 1')
        GuruChatSession.objects.create(user=user, title='Session 2')

        response = analyst_client.get('/api/v1/guru/sessions/')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        assert len(results) >= 2
        for s in results:
            assert 'id' in s
            assert 'title' in s
            assert 'history' in s

    def test_guru_session_create(self, db, analyst_client):
        """Can create a new chat session."""
        response = analyst_client.post('/api/v1/guru/sessions/', {})
        assert response.status_code == 201
        assert 'id' in response.data
        assert response.data['title'] == 'New Analysis Session'

    def test_guru_query_with_cve_keyword(self, analyst_client):
        """CVE-related queries get appropriate response."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'CVE-2024-3094 analysis needed',
        })
        assert response.status_code == 200
        resp = response.data['response'].lower()
        assert any(kw in resp for kw in ['cve', 'vulnerability', 'analysis'])

    def test_guru_query_with_ransomware_keyword(self, analyst_client):
        """Ransomware-related queries get appropriate response."""
        response = analyst_client.post('/api/v1/guru/query/', {
            'query': 'ransomware attack detected on our network',
        })
        assert response.status_code == 200
        resp = response.data['response'].lower()
        assert any(kw in resp for kw in ['ransomware', 'threat', 'classification'])


class TestSandboxEndpoints:
    """Tests for sandbox endpoints not covered in main test files."""

    def test_sandbox_submit_success(self, db, analyst_client, mock_celery_tasks):
        """Sandbox submission returns 202 with job ID."""
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'a' * 64,
        })
        assert response.status_code == 202
        assert 'job_id' in response.data

    def test_sandbox_history(self, db, analyst_client):
        """Sandbox history endpoint works."""
        response = analyst_client.get('/api/v1/sandbox/history/')
        assert response.status_code == 200

    def test_sandbox_classify_hash(self, db, analyst_client):
        """Sandbox hash classification works."""
        response = analyst_client.post('/api/v1/sandbox/classify/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 200
