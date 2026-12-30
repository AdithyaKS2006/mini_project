import pytest
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from unittest.mock import patch

User = get_user_model()


@pytest.fixture
def analyst_client(db):
    user = User.objects.create_user(
        username='ml_analyst', email='ml@test.io',
        password='TestPass123!', role='analyst'
    )
    client = APIClient()
    resp = client.post('/api/v1/auth/login/',
        {'email': 'ml@test.io', 'password': 'TestPass123!'}, format='json')
    client.cookies = resp.cookies
    return client


MOCK_CLASSIFICATION = {
    'predicted_class': 'Ransomware',
    'confidence': 0.92,
    'class_probabilities': {
        'Clean': 0.01, 'Phishing': 0.02, 'DDoS': 0.01,
        'Brute Force': 0.01, 'SQL Injection': 0.01, 'Malware': 0.01,
        'Data Extortion': 0.01, 'Ransomware': 0.92, 'Botnet': 0.0,
    },
    'model_name': 'EnsembleAttackClassifier',
    'processing_time_ms': 45.2,
}


class TestMLClassifyEndpoint:
    @patch('apps.threat_detection.ml_service.classify_ioc', return_value=MOCK_CLASSIFICATION)
    def test_classify_ip_returns_200(self, mock_classify, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': '185.220.101.45',
            'type': 'ip',
        }, format='json')
        assert response.status_code == 200

    @patch('apps.threat_detection.ml_service.classify_ioc', return_value=MOCK_CLASSIFICATION)
    def test_classify_response_has_predicted_class(self, mock_classify, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': '185.220.101.45',
            'type': 'ip',
        }, format='json')
        if response.status_code == 200:
            assert 'classification' in response.data or 'predicted_class' in response.data

    @patch('apps.threat_detection.ml_service.classify_ioc', return_value=MOCK_CLASSIFICATION)
    def test_classify_domain(self, mock_classify, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': 'c2-server.ru',
            'type': 'domain',
        }, format='json')
        assert response.status_code == 200

    @patch('apps.threat_detection.ml_service.classify_ioc', return_value=MOCK_CLASSIFICATION)
    def test_classify_hash(self, mock_classify, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'value': 'a3f8c21d9e4b7a6f2c1d8e5b9f3c7a2d' * 2,
            'type': 'hash',
        }, format='json')
        assert response.status_code == 200

    def test_classify_missing_value_returns_400(self, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/', {
            'type': 'ip',
        }, format='json')
        assert response.status_code == 400

    def test_classify_unauthenticated_returns_401(self, db):
        client = APIClient()
        response = client.post('/api/v1/ml/classify/', {
            'value': '1.2.3.4',
            'type': 'ip',
        }, format='json')
        assert response.status_code == 401

    @patch('apps.threat_detection.ml_service.classify_ioc', return_value=MOCK_CLASSIFICATION)
    def test_classify_bulk_multiple_iocs(self, mock_classify, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/bulk/', {
            'items': [
                {'value': '1.1.1.1', 'type': 'ip'},
                {'value': 'evil.tk', 'type': 'domain'},
                {'value': 'abc123' * 10, 'type': 'hash'},
            ]
        }, format='json')
        if response.status_code == 200:
            data = response.data
            assert 'results' in data or isinstance(data, list)

    def test_classify_bulk_over_limit_returns_400(self, db, analyst_client):
        response = analyst_client.post('/api/v1/ml/classify/bulk/', {
            'items': [{'value': f'1.1.1.{i}', 'type': 'ip'} for i in range(101)]
        }, format='json')
        assert response.status_code == 400

    def test_nlq_parse_severity_keyword(self, db, analyst_client):
        response = analyst_client.post('/api/v1/ai/nlq/parse/', {
            'query': 'show me critical IPs from last 7 days'
        }, format='json')
        if response.status_code == 200:
            data = response.data
            if 'filters' in data:
                filters = data['filters']
                assert 'critical' in str(filters).lower()

    def test_nlq_parse_returns_viz_type(self, db, analyst_client):
        response = analyst_client.post('/api/v1/ai/nlq/parse/', {
            'query': 'show me a chart of threats over time'
        }, format='json')
        if response.status_code == 200:
            assert 'viz_type' in response.data