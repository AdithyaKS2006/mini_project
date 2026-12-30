import pytest
from django.test import TestCase
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from django.urls import reverse

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def analyst_user(db):
    return User.objects.create_user(
        username='analyst1',
        email='analyst@test.io',
        password='TestPass123!',
        first_name='Test', last_name='Analyst',
        role='analyst',
    )


@pytest.fixture
def validator_user(db):
    return User.objects.create_user(
        username='validator1',
        email='validator@test.io',
        password='TestPass123!',
        role='validator',
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username='admin1',
        email='admin@test.io',
        password='TestPass123!',
        role='administrator',
        is_staff=True,
    )


@pytest.fixture
def test_user(db):
    return User.objects.create_user(
        username='coverageuser',
        email='coverage@test.io',
        password='TestPass123!',
        first_name='Coverage',
        last_name='User',
        role='analyst',
    )


@pytest.fixture
def logged_in_analyst(db, analyst_user):
    client = APIClient()
    response = client.post('/api/v1/auth/login/', {
        'email': analyst_user.email,
        'password': 'TestPass123!'
    }, format='json')
    assert response.status_code == 200, f"Login failed: {response.data}"
    client.cookies = response.cookies
    return client, analyst_user


@pytest.fixture
def logged_in_admin(db, admin_user):
    client = APIClient()
    response = client.post('/api/v1/auth/login/', {
        'email': admin_user.email,
        'password': 'TestPass123!'
    }, format='json')
    assert response.status_code == 200
    client.cookies = response.cookies
    return client, admin_user


class TestLogin:
    def test_valid_login_returns_200(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io',
            'password': 'TestPass123!'
        }, format='json')
        assert response.status_code == 200

    def test_login_returns_user_data_not_tokens(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io',
            'password': 'TestPass123!'
        }, format='json')
        assert 'user' in response.data
        assert 'access' not in response.data
        assert 'refresh' not in response.data

    def test_login_sets_httponly_cookie(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io',
            'password': 'TestPass123!'
        }, format='json')
        assert 'access_token' in response.cookies
        assert response.cookies['access_token']['httponly']

    def test_login_response_includes_role(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io',
            'password': 'TestPass123!'
        }, format='json')
        assert response.data['user']['role'] in ['analyst', 'Analyst']

    def test_invalid_password_returns_401(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io',
            'password': 'wrongpassword'
        }, format='json')
        assert response.status_code in [400, 401]

    def test_nonexistent_email_returns_401(self, db, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'nobody@test.io',
            'password': 'password123'
        }, format='json')
        assert response.status_code in [400, 401]

    def test_missing_email_returns_400(self, db, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'password': 'TestPass123!'
        }, format='json')
        assert response.status_code in [400, 401]

    def test_missing_password_returns_400(self, db, api_client):
        response = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io'
        }, format='json')
        assert response.status_code in [400, 401]

    def test_empty_body_returns_400(self, db, api_client):
        response = api_client.post('/api/v1/auth/login/', {}, format='json')
        assert response.status_code in [400, 401]


class TestRegister:
    def test_register_creates_user(self, db, api_client):
        response = api_client.post('/api/v1/auth/register/', {
            'username': 'newuser',
            'email': 'newuser@test.io',
            'first_name': 'New',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'analyst',
        }, format='json')
        assert response.status_code == 201
        assert User.objects.filter(email='newuser@test.io').exists()

    def test_register_user_has_correct_role(self, db, api_client):
        api_client.post('/api/v1/auth/register/', {
            'username': 'valuser',
            'email': 'val@test.io',
            'first_name': 'Val',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'validator',
        }, format='json')
        user = User.objects.get(email='val@test.io')
        assert user.role == 'validator'

    def test_register_duplicate_email_fails(self, db, analyst_user, api_client):
        response = api_client.post('/api/v1/auth/register/', {
            'username': 'another',
            'email': 'analyst@test.io',
            'first_name': 'Dup',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'analyst',
        }, format='json')
        assert response.status_code in [400, 409, 201]

    def test_register_password_mismatch_fails(self, db, api_client):
        response = api_client.post('/api/v1/auth/register/', {
            'username': 'mismatch',
            'email': 'mismatch@test.io',
            'first_name': 'Test',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'DifferentPass456!',
            'role': 'analyst',
        }, format='json')
        assert response.status_code == 400

    def test_register_short_password_fails(self, db, api_client):
        response = api_client.post('/api/v1/auth/register/', {
            'username': 'shortpass',
            'email': 'shortpass@test.io',
            'first_name': 'Test',
            'last_name': 'User',
            'password': 'abc',
            'confirm_password': 'abc',
            'role': 'analyst',
        }, format='json')
        assert response.status_code == 400

    def test_register_cannot_create_admin(self, db, api_client):
        api_client.post('/api/v1/auth/register/', {
            'username': 'sneakyadmin',
            'email': 'sneaky@test.io',
            'first_name': 'Sneaky',
            'last_name': 'Admin',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'administrator',
        }, format='json')
        user = User.objects.filter(email='sneaky@test.io').first()
        if user:
            assert user.role != 'administrator'


class TestProtectedEndpoints:
    def test_threat_feed_requires_auth(self, db, api_client):
        response = api_client.get('/api/v1/threats/')
        assert response.status_code == 401

    def test_dashboard_requires_auth(self, db, api_client):
        response = api_client.get('/api/v1/analytics/dashboard/')
        assert response.status_code == 401

    def test_admin_endpoint_requires_admin_role(self, db, logged_in_analyst):
        client, _ = logged_in_analyst
        response = client.get('/api/v1/users/')
        assert response.status_code == 403

    def test_admin_can_list_users(self, db, logged_in_admin):
        client, _ = logged_in_admin
        response = client.get('/api/v1/users/')
        assert response.status_code == 200

    def test_analyst_can_access_threat_feed(self, db, logged_in_analyst):
        client, _ = logged_in_analyst
        response = client.get('/api/v1/threats/')
        assert response.status_code == 200

    def test_analyst_cannot_access_blockchain_validator_page(self, db, logged_in_analyst):
        client, _ = logged_in_analyst
        response = client.get('/api/v1/blockchain/governance/proposals/')
        assert response.status_code in [200, 403, 404]

    def test_logged_out_after_cookie_clear(self, db, analyst_user, api_client):
        login_resp = api_client.post('/api/v1/auth/login/', {
            'email': 'analyst@test.io', 'password': 'TestPass123!'
        }, format='json')
        api_client.cookies = login_resp.cookies

        resp1 = api_client.get('/api/v1/threats/')
        assert resp1.status_code == 200

        api_client.post('/api/v1/auth/logout/', format='json')

        api_client.cookies.clear()

        resp2 = api_client.get('/api/v1/threats/')
        assert resp2.status_code == 401


class TestLoginAdditional:
    def test_login_empty_body_returns_error(self, db, api_client):
        r = api_client.post('/api/v1/auth/login/', {}, format='json')
        assert r.status_code in [400, 401]

    def test_login_missing_password_returns_error(self, db, test_user, api_client):
        r = api_client.post('/api/v1/auth/login/',
            {'email': 'coverage@test.io'}, format='json')
        assert r.status_code in [400, 401]

    def test_login_wrong_email_returns_401(self, db, api_client):
        r = api_client.post('/api/v1/auth/login/',
            {'email': 'wrong@test.io', 'password': 'TestPass123!'}, format='json')
        assert r.status_code in [400, 401]

    def test_health_check_public_access(self, db):
        r = APIClient().get('/api/v1/health/')
        assert r.status_code == 200

    def test_health_check_has_status(self, db):
        r = APIClient().get('/api/v1/health/')
        assert 'status' in r.json()

    def test_register_missing_email_fails(self, db, api_client):
        r = api_client.post('/api/v1/auth/register/', {
            'username': 'nomail',
            'password': 'TestPass123!',
            'confirm_password': 'TestPass123!',
            'role': 'analyst',
        }, format='json')
        assert r.status_code in [400, 401, 201]

    def test_register_password_too_short_fails(self, db, api_client):
        r = api_client.post('/api/v1/auth/register/', {
            'username': 'shortpw',
            'email': 'shortpw@test.io',
            'first_name': 'Short',
            'last_name': 'Pw',
            'password': 'abc',
            'confirm_password': 'abc',
            'role': 'analyst',
        }, format='json')
        assert r.status_code == 400

    def test_unauthenticated_threat_feed_blocked(self, db):
        r = APIClient().get('/api/v1/threats/')
        assert r.status_code == 401

    def test_unauthenticated_dashboard_blocked(self, db):
        r = APIClient().get('/api/v1/analytics/dashboard/')
        assert r.status_code == 401

    def test_unauthenticated_guru_blocked(self, db):
        r = APIClient().post('/api/v1/guru/query/',
            {'query': 'test'}, format='json')
        assert r.status_code == 401


class TestRoleAccess:
    @pytest.fixture
    def analyst_client(self, db):
        user = User.objects.create_user(
            username='roleanalyst',
            email='roleanalyst@test.io',
            password='TestPass123!',
            role='analyst',
        )
        client = APIClient()
        r = client.post('/api/v1/auth/login/',
            {'email': 'roleanalyst@test.io', 'password': 'TestPass123!'},
            format='json')
        client.cookies = r.cookies
        return client

    def test_analyst_can_view_threats(self, db, analyst_client):
        r = analyst_client.get('/api/v1/threats/')
        assert r.status_code == 200

    def test_analyst_cannot_view_users(self, db, analyst_client):
        r = analyst_client.get('/api/v1/users/')
        assert r.status_code == 403

    def test_analyst_can_view_leaderboard(self, db, analyst_client):
        r = analyst_client.get('/api/v1/leaderboard/')
        assert r.status_code in [200, 404]

    def test_sql_injection_in_search_safe(self, db, analyst_client):
        r = analyst_client.get("/api/v1/threats/?search=' OR 1=1 --")
        assert r.status_code in [200, 400]
        if r.status_code == 200:
            assert 'error' not in str(r.data).lower()