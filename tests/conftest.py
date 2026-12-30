"""
Pytest fixtures for the CyberSandbox test suite.

All fixtures use the Django DB (via the ``db`` marker) and configure
a LocMemCache so that django-ratelimit works without a running Redis.
"""
import pytest
from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APIClient

User = get_user_model()

# LocMem cache so rate-limiting works without Redis in the test environment
_LOC_MEM_CACHE = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'test-cybersandbox-cache',
        'TIMEOUT': 3600,
    }
}


@pytest.fixture(autouse=True)
def override_cache():
    """Override the cache backend to LocMemCache for every test."""
    with override_settings(CACHES=_LOC_MEM_CACHE):
        # Clear any rate-limit counters left over from previous tests
        from django.core.cache import cache
        cache.clear()
        yield
        cache.clear()


@pytest.fixture(autouse=True)
def disconnect_postgres_signals():
    """
    The ThreatIndicator post_save signal uses PostgreSQL SearchVector
    (to_tsvector), which is unavailable in SQLite test databases.
    Disconnect it so ThreatIndicator creation works under SQLite.
    """
    from django.db.models.signals import post_save
    from apps.threat_detection.models import ThreatIndicator

    post_save.disconnect(
        receiver=None,
        dispatch_uid='threat_detection.update_search_vector',
    )
    # Directly disconnect by looking up the receiver
    from apps.threat_detection.models import update_search_vector
    post_save.disconnect(update_search_vector, sender=ThreatIndicator)
    yield
    # Reconnect after test
    post_save.connect(update_search_vector, sender=ThreatIndicator)


@pytest.fixture(autouse=True)
def configure_celery_eager():
    """
    Ensure Celery runs tasks eagerly (without a broker) in test mode.
    The Celery app may have been configured before test settings were applied.
    """
    from celery import current_app
    current_app.conf.task_always_eager = True
    current_app.conf.task_eager_propagates = True
    current_app.conf.broker_url = 'memory://'
    yield


# ── Users ─────────────────────────────────────────────────────────────────────

@pytest.fixture
def analyst_user(db):
    return User.objects.create_user(
        username='test_analyst',
        email='analyst@test.io',
        password='TestPass123!',
        first_name='Test',
        last_name='Analyst',
        role='analyst',
    )


@pytest.fixture
def validator_user(db):
    return User.objects.create_user(
        username='test_validator',
        email='validator@test.io',
        password='TestPass123!',
        role='validator',
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username='test_admin',
        email='admin@test.io',
        password='TestPass123!',
        first_name='Test',
        last_name='Admin',
        role='administrator',
        is_staff=True,
        is_superuser=True,
    )


# ── API Clients ───────────────────────────────────────────────────────────────

@pytest.fixture
def analyst_client(analyst_user):
    client = APIClient()
    response = client.post('/api/v1/auth/login/', {
        'email': analyst_user.email,
        'password': 'TestPass123!',
    })
    client.cookies = response.cookies
    return client


@pytest.fixture
def validator_client(validator_user):
    client = APIClient()
    response = client.post('/api/v1/auth/login/', {
        'email': validator_user.email,
        'password': 'TestPass123!',
    })
    client.cookies = response.cookies
    return client


@pytest.fixture
def admin_client(admin_user):
    client = APIClient()
    response = client.post('/api/v1/auth/login/', {
        'email': admin_user.email,
        'password': 'TestPass123!',
    })
    client.cookies = response.cookies
    return client


@pytest.fixture
def unauthenticated_client():
    return APIClient()


# ── Sample data ───────────────────────────────────────────────────────────────

@pytest.fixture
def sample_ioc(db, analyst_user):
    from apps.threat_detection.models import ThreatIndicator
    return ThreatIndicator.objects.create(
        ioc_type='ip',
        value='185.220.101.45',
        severity='critical',
        attack_class='Ransomware',
        ml_confidence=0.96,
        submitted_by=analyst_user,
    )


@pytest.fixture
def sample_incident(db, analyst_user):
    import uuid as _uuid
    from apps.incidents.models import Incident
    return Incident.objects.create(
        incident_id=f'INC-{_uuid.uuid4().hex[:8].upper()}',
        title='Critical Ransomware Attack on Finance Server',
        description='Ransomware detected on the finance department server.',
        severity='critical',
        status='triaging',
        lead_analyst=analyst_user,
    )


# ── Celery ────────────────────────────────────────────────────────────────────

@pytest.fixture(autouse=True)
def enable_db_access_for_all_tests(db):
    """Allow DB access for all tests by default."""
    pass


@pytest.fixture
def mock_celery_tasks(monkeypatch):
    """
    Patch all Celery ``delay()`` calls so tests run synchronously
    without a running worker.
    """
    from unittest.mock import MagicMock

    modules_to_patch = [
        'apps.threat_detection.tasks.classify_ioc_async',
        'apps.threat_detection.tasks.analyze_packet_capture',
        'apps.threat_detection.tasks.bulk_classify_iocs',
        'apps.sandbox.tasks.run_sandbox_analysis',
        'apps.ml_engine.tasks.retrain_model',
        'apps.ml_engine.tasks.check_all_model_drift',
        'apps.core.tasks.send_notification_email',
        'apps.core.tasks.check_sla_warnings',
        'apps.core.tasks.send_report_ready_notification',
        'apps.reports.tasks.generate_report_task',
        'apps.blockchain.tasks.submit_blockchain_tx',
    ]

    for mod_path in modules_to_patch:
        parts = mod_path.rsplit('.', 1)
        mod = __import__(parts[0], fromlist=[parts[1]])
        task_attr = getattr(mod, parts[1])
        task_attr.delay = MagicMock()

    return modules_to_patch
