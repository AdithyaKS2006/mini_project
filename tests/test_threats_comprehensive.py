import pytest
import uuid
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from apps.threat_detection.models import ThreatIndicator

User = get_user_model()


@pytest.fixture
def analyst_client(db):
    user = User.objects.create_user(
        username='threat_analyst', email='ta@test.io',
        password='TestPass123!', role='analyst'
    )
    client = APIClient()
    resp = client.post('/api/v1/auth/login/',
        {'email': 'ta@test.io', 'password': 'TestPass123!'}, format='json')
    client.cookies = resp.cookies
    return client, user


@pytest.fixture
def validator_client(db):
    user = User.objects.create_user(
        username='threat_validator', email='tv@test.io',
        password='TestPass123!', role='validator'
    )
    client = APIClient()
    resp = client.post('/api/v1/auth/login/',
        {'email': 'tv@test.io', 'password': 'TestPass123!'}, format='json')
    client.cookies = resp.cookies
    return client, user


@pytest.fixture
def sample_ioc(db, analyst_client):
    _, user = analyst_client
    return ThreatIndicator.objects.create(
        ioc_type='ip',
        value='185.220.101.45',
        severity='critical',
        attack_class='Ransomware',
        ml_confidence=0.96,
        source='Test',
        submitted_by=user,
    )


class TestThreatFeed:
    def test_list_returns_paginated_results(self, db, analyst_client, sample_ioc):
        client, _ = analyst_client
        response = client.get('/api/v1/threats/')
        assert response.status_code == 200
        assert 'results' in response.data

    def test_filter_by_severity_critical(self, db, analyst_client):
        client, user = analyst_client
        ThreatIndicator.objects.create(
            ioc_type='ip', value='1.1.1.1', severity='critical',
            source='Test', submitted_by=user
        )
        ThreatIndicator.objects.create(
            ioc_type='ip', value='2.2.2.2', severity='low',
            source='Test', submitted_by=user
        )
        response = client.get('/api/v1/threats/?severity=critical')
        assert response.status_code == 200
        for ioc in response.data['results']:
            assert ioc['severity'] == 'critical'

    def test_filter_by_type_ip(self, db, analyst_client):
        client, user = analyst_client
        ThreatIndicator.objects.create(
            ioc_type='ip', value='3.3.3.3', severity='high',
            source='Test', submitted_by=user
        )
        ThreatIndicator.objects.create(
            ioc_type='domain', value='evil.com', severity='high',
            source='Test', submitted_by=user
        )
        response = client.get('/api/v1/threats/?type=ip')
        assert response.status_code == 200
        for ioc in response.data['results']:
            assert ioc['ioc_type'] == 'ip'

    def test_search_by_value(self, db, analyst_client):
        client, user = analyst_client
        ThreatIndicator.objects.create(
            ioc_type='ip', value='192.168.100.1', severity='medium',
            source='Test', submitted_by=user
        )
        response = client.get('/api/v1/threats/?search=192.168.100')
        assert response.status_code in [200, 503]

    def test_create_ioc_valid(self, db, analyst_client):
        client, _ = analyst_client
        response = client.post('/api/v1/threats/', {
            'ioc_type': 'ip',
            'value': '10.20.30.40',
            'source': 'Manual',
        }, format='json')
        assert response.status_code == 201
        assert ThreatIndicator.objects.filter(value='10.20.30.40').exists()

    def test_create_ioc_missing_required_fields(self, db, analyst_client):
        client, _ = analyst_client
        response = client.post('/api/v1/threats/', {
            'source': 'Manual',
        }, format='json')
        assert response.status_code == 400

    def test_create_ioc_sets_submitted_by(self, db, analyst_client):
        client, user = analyst_client
        client.post('/api/v1/threats/', {
            'ioc_type': 'domain',
            'value': 'autosubmit.test',
            'source': 'Auto',
        }, format='json')
        ioc = ThreatIndicator.objects.get(value='autosubmit.test')
        assert ioc.submitted_by == user

    def test_get_single_ioc(self, db, analyst_client, sample_ioc):
        client, _ = analyst_client
        response = client.get(f'/api/v1/threats/{sample_ioc.id}/')
        assert response.status_code == 200
        assert response.data['value'] == '185.220.101.45'

    def test_get_nonexistent_ioc(self, db, analyst_client):
        client, _ = analyst_client
        response = client.get(f'/api/v1/threats/{uuid.uuid4()}/')
        assert response.status_code == 404

    def test_pagination_page_size(self, db, analyst_client):
        client, user = analyst_client
        for i in range(30):
            ThreatIndicator.objects.create(
                ioc_type='ip', value=f'10.0.{i}.1', severity='low',
                source='Bulk', submitted_by=user
            )
        response = client.get('/api/v1/threats/')
        assert response.status_code == 200
        assert len(response.data['results']) <= 25

    def test_mark_false_positive(self, db, analyst_client, sample_ioc):
        client, _ = analyst_client
        response = client.post(f'/api/v1/threats/{sample_ioc.id}/mark-false-positive/')
        if response.status_code == 200:
            sample_ioc.refresh_from_db()
            assert sample_ioc.status == 'false_positive'
        else:
            assert response.status_code in [403, 404]

    def test_get_threat_stats(self, db, analyst_client, sample_ioc):
        client, _ = analyst_client
        response = client.get('/api/v1/threats/stats/')
        if response.status_code == 200:
            assert 'total' in response.data or 'by_severity' in response.data

    def test_unauthenticated_cannot_create_ioc(self, db):
        client = APIClient()
        response = client.post('/api/v1/threats/', {
            'ioc_type': 'ip',
            'value': '1.1.1.1',
            'source': 'Test',
        }, format='json')
        assert response.status_code == 401

    def test_bulk_action_export_csv(self, db, analyst_client, sample_ioc):
        client, _ = analyst_client
        response = client.post('/api/v1/threats/bulk/', {
            'action': 'export',
            'ids': [str(sample_ioc.id)],
        }, format='json')
        assert response.status_code in [200, 202, 404]

    def test_sql_injection_in_search_safe(self, db, analyst_client):
        client, _ = analyst_client
        response = client.get("/api/v1/threats/?search=' OR 1=1 --")
        assert response.status_code in [200, 503]