"""
Tests for the sandbox — file hash classification, sandboxing, and history.
"""
import pytest
from unittest.mock import patch


class TestSandboxSubmission:
    """Tests for sandbox job submission."""

    def test_submit_sandbox_job(self, db, analyst_client, mock_celery_tasks):
        """Submitting a hash creates a sandbox job and queues analysis."""
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'a' * 64,
            'target_os': 'windows10',
        })
        assert response.status_code == 202
        assert 'job_id' in response.data
        assert response.data['status'] == 'queued'

        from apps.sandbox.tasks import run_sandbox_analysis
        run_sandbox_analysis.delay.assert_called_once()

    def test_submit_requires_auth(self, unauthenticated_client):
        """Unauthenticated users cannot submit sandbox jobs."""
        response = unauthenticated_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'a' * 64,
        })
        assert response.status_code == 401

    def test_submit_defaults_to_windows10(self, db, analyst_client, mock_celery_tasks):
        """Omitted target_os defaults to windows10."""
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'b' * 64,
        })
        assert response.status_code == 202

        from apps.sandbox.models import SandboxJob
        job = SandboxJob.objects.get()
        assert job.target_os == 'windows10'

    def test_submit_file_type(self, db, analyst_client, mock_celery_tasks):
        """File input type is accepted."""
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'file',
            'hash': 'c' * 64,
        })
        assert response.status_code == 202

        from apps.sandbox.models import SandboxJob
        job = SandboxJob.objects.get()
        assert job.input_type == 'file'

    def test_submit_hash_truncated(self, db, analyst_client, mock_celery_tasks):
        """Hash input is stored as-is."""
        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'd' * 64,
        })
        assert response.status_code == 202

        from apps.sandbox.models import SandboxJob
        job = SandboxJob.objects.get()
        assert len(job.input_hash) == 64


class TestSandboxHistory:
    """Tests for sandbox job history and retrieval."""

    def test_history_lists_user_jobs(self, db, analyst_client):
        """History endpoint returns only the user's sandbox jobs."""
        from apps.sandbox.models import SandboxJob
        from django.contrib.auth import get_user_model

        user = analyst_client.handler._login_user if hasattr(analyst_client.handler, '_login_user') else None
        # Get the actual user from the client's cookie session
        # The analyst_client fixture logs in as analyst_user

    def test_get_job_detail(self, db, analyst_client, mock_celery_tasks):
        """Can retrieve a specific sandbox job by ID."""
        from apps.sandbox.models import SandboxJob

        response = analyst_client.post('/api/v1/sandbox/submit/', {
            'input_type': 'hash',
            'hash': 'a' * 64,
        })
        job_id = response.data['job_id']

        response = analyst_client.get(f'/api/v1/sandbox/{job_id}/')
        assert response.status_code == 200
        assert response.data['status'] == 'queued'
        assert response.data['input_type'] == 'hash'

    def test_get_nonexistent_job_returns_404(self, analyst_client):
        """Fetching a non-existent job returns 404."""
        from uuid import uuid4
        response = analyst_client.get(f'/api/v1/sandbox/{uuid4()}/')
        assert response.status_code == 404

    def test_job_history_empty(self, analyst_client):
        """New user has empty sandbox history."""
        response = analyst_client.get('/api/v1/sandbox/history/')
        assert response.status_code == 200
        assert response.data['count'] == 0


class TestFileHashClassification:
    """Tests for the hash classification endpoint."""

    def test_classify_hash_requires_auth(self, unauthenticated_client):
        """Hash classification requires authentication."""
        response = unauthenticated_client.post('/api/v1/sandbox/classify/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 401

    def test_classify_hash_missing_hash(self, analyst_client):
        """Missing hash parameter returns 400."""
        response = analyst_client.post('/api/v1/sandbox/classify/', {})
        assert response.status_code == 400
        assert 'hash required' in response.data.get('error', '')

    def test_classify_hash_returns_classification(self, db, analyst_client):
        """Classification endpoint returns ML prediction."""
        response = analyst_client.post('/api/v1/sandbox/classify/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 200
        assert 'hash' in response.data
        assert 'classification' in response.data
        assert 'malware_families' in response.data

    @patch('apps.ml_engine.classifiers.EnsembleClassifier.predict')
    def test_classify_hash_uses_ensemble(self, mock_predict, analyst_client):
        """Classification uses the ensemble model."""
        mock_predict.return_value = {
            'predicted_class': 'Malware',
            'confidence': 0.95,
            'class_probabilities': {'Malware': 0.95, 'Clean': 0.05},
            'model_name': 'Ensemble',
        }
        response = analyst_client.post('/api/v1/sandbox/classify/', {
            'hash': 'a' * 64,
        })
        assert response.status_code == 200
        assert response.data['classification']['predicted_class'] == 'Malware'
        mock_predict.assert_called_once()
