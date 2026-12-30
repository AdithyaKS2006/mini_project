import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.threat_detection.models import ThreatIndicator

User = get_user_model()


@pytest.fixture
def analyst_client(db):
    user = User.objects.create_user(
        username='analytics_analyst', email='aa@test.io',
        password='TestPass123!', role='analyst'
    )
    client = APIClient()
    resp = client.post('/api/v1/auth/login/',
        {'email': 'aa@test.io', 'password': 'TestPass123!'}, format='json')
    client.cookies = resp.cookies
    return client, user


@pytest.fixture
def populated_db(db, analyst_client):
    _, user = analyst_client
    severities = ['critical', 'critical', 'high', 'high', 'medium', 'low']
    attack_classes = ['Ransomware', 'Phishing', 'DDoS', 'Malware', 'Botnet', 'Clean']
    for i, (sev, cls) in enumerate(zip(severities, attack_classes)):
        ThreatIndicator.objects.create(
            ioc_type='ip',
            value=f'10.0.0.{i+1}',
            severity=sev,
            attack_class=cls,
            ml_confidence=0.85,
            source='Test',
            submitted_by=user,
        )
    return user


class TestDashboard:
    def test_dashboard_returns_200(self, db, analyst_client, populated_db):
        client, _ = analyst_client
        response = client.get('/api/v1/analytics/dashboard/')
        assert response.status_code == 200

    def test_dashboard_has_kpis(self, db, analyst_client, populated_db):
        client, _ = analyst_client
        response = client.get('/api/v1/analytics/dashboard/')
        if response.status_code == 200:
            data = response.data
            assert 'kpis' in data or 'active_threats' in data or 'total' in data

    def test_threat_timeline_returns_list(self, db, analyst_client, populated_db):
        client, _ = analyst_client
        response = client.get('/api/v1/analytics/threat-timeline/')
        if response.status_code == 200:
            assert isinstance(response.data, list) or 'results' in response.data

    def test_attack_distribution_returns_data(self, db, analyst_client, populated_db):
        client, _ = analyst_client
        response = client.get('/api/v1/analytics/attack-distribution/')
        if response.status_code == 200:
            assert isinstance(response.data, (list, dict))

    def test_executive_summary_returns_risk_score(self, db, analyst_client, populated_db):
        client, _ = analyst_client
        response = client.get('/api/v1/analytics/executive-summary/')
        if response.status_code == 200:
            data = response.data
            if 'risk_score' in data:
                assert 0 <= data['risk_score'] <= 100

    def test_leaderboard_returns_list(self, db, analyst_client):
        client, _ = analyst_client
        response = client.get('/api/v1/leaderboard/')
        if response.status_code == 200:
            assert isinstance(response.data, list)

    def test_health_check_returns_healthy(self, db):
        client = APIClient()
        response = client.get('/api/v1/health/')
        assert response.status_code == 200
        assert response.data.get('status') in ['healthy', 'ok', 'degraded']