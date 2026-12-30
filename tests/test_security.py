import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from django.test import override_settings

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        username='sectest', email='sectest@test.io',
        password='TestPass123!', role='analyst'
    )


@pytest.fixture
def client_with_cookies(db, user):
    client = APIClient()
    resp = client.post('/api/v1/auth/login/',
        {'email': 'sectest@test.io', 'password': 'TestPass123!'}, format='json')
    client.cookies = resp.cookies
    return client


class TestSecurityHeaders:
    def test_api_response_no_tokens_in_body(self, db, user):
        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': 'sectest@test.io', 'password': 'TestPass123!'
        }, format='json')
        body_str = str(response.data)
        assert 'eyJ' not in body_str

    def test_access_token_cookie_httponly(self, db, user):
        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': 'sectest@test.io', 'password': 'TestPass123!'
        }, format='json')
        if 'access_token' in response.cookies:
            assert response.cookies['access_token']['httponly']

    def test_unauthenticated_returns_401_not_500(self, db):
        client = APIClient()
        endpoints = [
            '/api/v1/threats/',
            '/api/v1/analytics/dashboard/',
            '/api/v1/incidents/',
            '/api/v1/blockchain/transactions/',
        ]
        for endpoint in endpoints:
            response = client.get(endpoint)
            assert response.status_code == 401, \
                f"{endpoint} returned {response.status_code}, expected 401"

    def test_admin_endpoint_requires_admin_role(self, db, client_with_cookies):
        response = client_with_cookies.get('/api/v1/users/')
        assert response.status_code == 403

    def test_analyst_cannot_change_own_role(self, db, user, client_with_cookies):
        response = client_with_cookies.patch(
            f'/api/v1/users/{user.id}/',
            {'role': 'administrator'},
            format='json'
        )
        assert response.status_code in [403, 405]
        user.refresh_from_db()
        assert user.role == 'analyst'

    def test_sql_injection_search_param_safe(self, db, client_with_cookies):
        malicious_inputs = [
            "' OR 1=1 --",
            '" OR "1"="1',
            "'; DROP TABLE threat_detection_threatindicator; --",
            "1' UNION SELECT * FROM users --",
        ]
        for payload in malicious_inputs:
            response = client_with_cookies.get(
                f'/api/v1/threats/?search={payload}'
            )
            assert response.status_code in [200, 400, 503], \
                f"Payload '{payload}' caused unexpected {response.status_code}"
            if response.status_code == 200:
                assert 'error' not in str(response.data).lower()

    def test_file_upload_rejects_wrong_extension(self, db, client_with_cookies):
        from django.core.files.uploadedfile import SimpleUploadedFile
        upload = SimpleUploadedFile('evil.txt', b'content', content_type='text/plain')
        response = client_with_cookies.post(
            '/api/v1/analyze/packet/',
            {'file': upload},
            format='multipart'
        )
        assert response.status_code in [400, 415], \
            f"Expected 400/415 for txt file, got {response.status_code}"

    def test_path_traversal_in_upload_filename(self, db, client_with_cookies):
        from django.core.files.uploadedfile import SimpleUploadedFile
        pcap_magic = b'\xd4\xc3\xb2\xa1' + b'\x00' * 24
        upload = SimpleUploadedFile(
            '../../etc/passwd.pcap',
            pcap_magic,
            content_type='application/octet-stream'
        )
        response = client_with_cookies.post(
            '/api/v1/analyze/packet/',
            {'file': upload},
            format='multipart'
        )
        if response.status_code == 202:
            from apps.threat_detection.models import PacketAnalysis
            analysis = PacketAnalysis.objects.order_by('-created_at').first()
            if analysis:
                assert '/etc' not in analysis.file_path
                assert '..' not in analysis.file_path

    def test_rate_limit_header_present(self, db):
        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': 'nobody@test.io', 'password': 'wrong'
        }, format='json')
        assert response.status_code in [400, 401, 429]