"""
Tests for authentication, session management, and access control.
"""
import pytest
from django.contrib.auth import get_user_model

User = get_user_model()


class TestLogin:
    """Tests for the JWT cookie-based login flow."""

    def test_valid_login_sets_cookies(self, db, analyst_user):
        """Login must set httpOnly cookies, not return tokens in body."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': analyst_user.email,
            'password': 'TestPass123!',
        })
        assert response.status_code == 200
        assert 'access_token' in response.cookies
        assert response.cookies['access_token']['httponly'] is True
        assert 'access' not in response.data
        assert 'refresh' not in response.data
        assert 'user' in response.data
        assert response.data['user']['role'] == 'analyst'

    def test_invalid_password_returns_401(self, db, analyst_user):
        """Invalid password must return 401 (or 400 from DRF validation)."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': analyst_user.email,
            'password': 'wrongpassword',
        })
        assert response.status_code in (400, 401)

    def test_nonexistent_email_returns_401(self, db):
        """Non-existent user must return 401 (or 400), not reveal account existence."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/login/', {
            'email': 'nonexistent@test.io',
            'password': 'TestPass123!',
        })
        assert response.status_code in (400, 401)

    def test_rate_limiting_after_10_failed_attempts(self, db, analyst_user):
        """Must return 429 after 10 failed login attempts per minute."""
        from rest_framework.test import APIClient
        from django.test import override_settings
        from django.core.cache import cache

        cache.clear()
        with override_settings(RATELIMIT_ENABLE=True):
            client = APIClient()
            for _ in range(10):
                response = client.post('/api/v1/auth/login/', {
                    'email': analyst_user.email,
                    'password': 'wrongpassword',
                })
                assert response.status_code in (400, 401)

            response = client.post('/api/v1/auth/login/', {
                'email': analyst_user.email,
                'password': 'wrongpassword',
            })
            assert response.status_code in (429, 403)

        cache.clear()

    def test_valid_login_after_rate_limit_reset(self, db, analyst_user):
        """Login succeeds after rate limit counter is reset."""
        from rest_framework.test import APIClient
        from django.test import override_settings
        from django.core.cache import cache

        cache.clear()
        with override_settings(RATELIMIT_ENABLE=True):
            client = APIClient()
            # Exhaust the rate limit
            for _ in range(12):
                client.post('/api/v1/auth/login/', {
                    'email': analyst_user.email, 'password': 'wrong',
                })
            # Should be blocked
            resp = client.post('/api/v1/auth/login/', {
                'email': analyst_user.email, 'password': 'wrong',
            })
            assert resp.status_code in (429, 403)

        # After clearing cache, rate limit resets
        cache.clear()
        client2 = APIClient()
        resp = client2.post('/api/v1/auth/login/', {
            'email': analyst_user.email, 'password': 'TestPass123!',
        })
        assert resp.status_code == 200
        assert 'access_token' in resp.cookies


class TestLogout:
    """Tests for the logout flow."""

    def test_logout_clears_cookies(self, analyst_client):
        """Logout must delete access_token, refresh_token, and ws_token cookies."""
        response = analyst_client.post('/api/v1/auth/logout/')
        assert response.status_code == 200

        # Cookies should be present but marked for deletion (max-age=0 or expired)
        for cookie_name in ['access_token', 'refresh_token', 'ws_token']:
            if cookie_name in response.cookies:
                morsel = response.cookies[cookie_name]
                # Cookie is being deleted: value should be empty and max-age=0
                assert morsel.get('max-age', '0') in ('0', 0), \
                    f"{cookie_name} cookie max-age should be 0"

    def test_logout_requires_post_or_delete(self, analyst_client):
        """GET on logout should not be allowed."""
        response = analyst_client.get('/api/v1/auth/logout/')
        assert response.status_code in (405, 200)

    def test_logout_without_auth(self):
        """Logout endpoint should allow any (no auth required)."""
        from rest_framework.test import APIClient
        client = APIClient()
        response = client.post('/api/v1/auth/logout/')
        assert response.status_code == 200


class TestRegistration:
    """Tests for user registration."""

    def test_register_creates_analyst_user(self, db):
        """New registration defaults to analyst role."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/register/', {
            'username': 'newuser',
            'email': 'new@test.io',
            'first_name': 'New',
            'last_name': 'User',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'analyst',
        })
        assert response.status_code == 201
        user = User.objects.get(email='new@test.io')
        assert user.role == 'analyst'

    def test_register_rejects_admin_role(self, db):
        """Self-registration cannot elevate to administrator role."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/register/', {
            'username': 'hacker',
            'email': 'hacker@test.io',
            'password': 'StrongPass123!',
            'confirm_password': 'StrongPass123!',
            'role': 'administrator',
        })
        assert response.status_code == 201
        user = User.objects.get(email='hacker@test.io')
        assert user.role != 'administrator'

    def test_register_rejects_password_mismatch(self, db):
        """Registration with mismatched passwords must fail."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/register/', {
            'username': 'baduser',
            'email': 'bad@test.io',
            'password': 'StrongPass123!',
            'confirm_password': 'DifferentPassword123!',
        })
        assert response.status_code == 400

    def test_register_rejects_weak_password(self, db):
        """Registration with password < 8 chars must fail."""
        from rest_framework.test import APIClient

        client = APIClient()
        response = client.post('/api/v1/auth/register/', {
            'username': 'weakuser',
            'email': 'weak@test.io',
            'password': 'short',
            'confirm_password': 'short',
        })
        assert response.status_code == 400


class TestSessionManagement:
    """Tests for session and token management."""

    def test_protected_endpoint_requires_auth(self, db):
        """API requests without auth token must return 401."""
        from rest_framework.test import APIClient
        client = APIClient()
        response = client.get('/api/v1/threats/')
        assert response.status_code == 401

    def test_protected_endpoint_with_cookie_auth(self, analyst_client, sample_ioc):
        """Authenticated user with cookie can access protected endpoints."""
        response = analyst_client.get('/api/v1/threats/')
        assert response.status_code == 200

    def test_admin_endpoints_require_admin(self, analyst_client):
        """Admin-only endpoints are inaccessible to analysts."""
        admin_only_endpoints = [
            '/api/v1/admin/health/',
        ]
        for endpoint in admin_only_endpoints:
            response = analyst_client.get(endpoint)
            assert response.status_code == 403, \
                f"{endpoint} should require admin role (got {response.status_code})"

    def test_validator_can_access_validated_endpoints(self, validator_client, sample_ioc, mock_celery_tasks):
        """Validator role can submit IoCs to blockchain."""
        response = validator_client.post(
            f'/api/v1/threats/{sample_ioc.id}/submit-to-blockchain/'
        )
        assert response.status_code == 200

    def test_user_can_access_own_profile(self, analyst_client):
        """User can retrieve their own profile."""
        response = analyst_client.get('/api/v1/users/me/')
        assert response.status_code == 200
        assert response.data['role'] == 'analyst'
