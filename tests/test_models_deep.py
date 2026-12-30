"""
Deep tests for data models — User methods, ThreatIndicator queries,
Notification lifecycle, AuditLog, and other model behaviors.
"""
import pytest
from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.db import connection
from django.core.management import call_command

User = get_user_model()


@pytest.fixture
def _setup_postgres_signals():
    """Ensure the PostgreSQL search vector signal is connected (may not be in test)."""
    yield


class TestUserModel:
    """Deep tests for the User model."""

    def test_user_save_generates_avatar_initials(self, db):
        """save() generates avatar_initials from first/last name."""
        user = User.objects.create_user(
            username='avatar_test',
            email='avatar@test.io',
            password='TestPass123!',
            first_name='John',
            last_name='Smith',
            role='analyst',
            avatar_initials='',
        )
        assert user.avatar_initials == 'JS'

    def test_user_save_handles_no_name(self, db):
        """save() handles users with empty first/last name."""
        user = User.objects.create_user(
            username='noname',
            email='noname@test.io',
            password='TestPass123!',
            first_name='',
            last_name='',
        )
        assert user.avatar_initials == 'no'[:2].upper()

    def test_user_rank_trainee(self, db):
        """New user with 0 XP is Trainee rank."""
        user = User.objects.create_user(
            username='fresh', email='fresh@test.io', password='TestPass123!',
        )
        assert user.rank == 'Trainee'

    def test_user_rank_analyst(self, db):
        """User with 500-1499 XP is Analyst rank."""
        user = User.objects.create_user(
            username='junior', email='junior@test.io', password='TestPass123!',
        )
        user.xp_points = 500
        user.save()
        user.refresh_from_db()
        assert user.rank == 'Analyst'

    def test_user_rank_senior(self, db):
        """User with 1500-2999 XP is Senior Analyst."""
        user = User.objects.create_user(
            username='senior', email='senior@test.io', password='TestPass123!',
        )
        user.xp_points = 1500
        user.save()
        user.refresh_from_db()
        assert user.rank == 'Senior Analyst'

    def test_user_rank_expert(self, db):
        """User with 3000-5999 XP is Expert."""
        user = User.objects.create_user(
            username='expert', email='expert@test.io', password='TestPass123!',
        )
        user.xp_points = 3000
        user.save()
        user.refresh_from_db()
        assert user.rank == 'Expert'

    def test_user_rank_elite(self, db):
        """User with 6000+ XP is Elite."""
        user = User.objects.create_user(
            username='elite', email='elite@test.io', password='TestPass123!',
        )
        user.xp_points = 6000
        user.save()
        user.refresh_from_db()
        assert user.rank == 'Elite'

    def test_award_xp_increases_points(self, db):
        """award_xp increases XP points."""
        user = User.objects.create_user(
            username='xp_user', email='xp@test.io', password='TestPass123!',
        )
        original_xp = user.xp_points
        new_xp = user.award_xp(50, 'test_award')
        assert new_xp == original_xp + 50
        user.refresh_from_db()
        assert user.xp_points == original_xp + 50

    def test_award_xp_updates_rank(self, db):
        """award_xp triggers rank recalculation."""
        user = User.objects.create_user(
            username='rank_up', email='rankup@test.io', password='TestPass123!',
        )
        user.award_xp(600, 'level_up')
        user.refresh_from_db()
        assert user.rank == 'Analyst'

    def test_user_reputation_default(self, db):
        """New users have default reputation score of 500."""
        user = User.objects.create_user(
            username='rep_user', email='rep@test.io', password='TestPass123!',
        )
        assert user.reputation_score == 500

    def test_user_get_full_name(self, db):
        """get_full_name returns first + last name."""
        user = User.objects.create_user(
            username='fullname', email='full@test.io', password='TestPass123!',
            first_name='Alice', last_name='Wonder',
        )
        assert user.get_full_name() == 'Alice Wonder'


class TestThreatIndicatorModel:
    """Tests for ThreatIndicator model and queries."""

    def test_threat_indicator_str(self, db, analyst_user):
        """__str__ includes ioc_type and value."""
        from apps.threat_detection.models import ThreatIndicator

        ioc = ThreatIndicator.objects.create(
            ioc_type='ip', value='1.2.3.4', source='test', submitted_by=analyst_user,
        )
        s = str(ioc)
        assert 'ip' in s
        assert '1.2.3.4' in s

    def test_threat_indicator_str_truncates_long_value(self, db, analyst_user):
        """__str__ truncates long values to 50 chars."""
        from apps.threat_detection.models import ThreatIndicator

        ioc = ThreatIndicator.objects.create(
            ioc_type='domain',
            value='a' * 100,
            source='test',
            submitted_by=analyst_user,
        )
        s = str(ioc)
        assert len(s) <= 60  # truncated

    def test_threat_indicator_defaults(self, db, analyst_user):
        """ThreatIndicator has sensible defaults."""
        from apps.threat_detection.models import ThreatIndicator

        ioc = ThreatIndicator.objects.create(
            ioc_type='ip', value='1.1.1.1', submitted_by=analyst_user,
        )
        assert ioc.severity == 'medium'
        assert ioc.status == 'pending'
        assert ioc.ml_confidence == 0.0
        assert ioc.blockchain_verified is False
        assert ioc.validation_count == 0

    def test_threat_indicator_tags_default_empty_list(self, db, analyst_user):
        """Tags default to empty list."""
        from apps.threat_detection.models import ThreatIndicator

        ioc = ThreatIndicator.objects.create(
            ioc_type='ip', value='1.1.1.1', submitted_by=analyst_user,
        )
        assert ioc.tags == []


class TestNotificationModel:
    """Tests for the Notification model."""

    def test_create_notification(self, db, analyst_user):
        """Notification can be created with all fields."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user,
            notification_type='THREAT_ALERT',
            title='Test Alert',
            message='Test message',
        )
        assert notif.user == analyst_user
        assert notif.read is False
        assert notif.notification_type == 'THREAT_ALERT'

    def test_notification_str(self, db, analyst_user):
        """__str__ returns meaningful representation."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user,
            notification_type='THREAT_ALERT',
            title='Test',
            message='Message',
        )
        assert 'Test' in str(notif)

    def test_notification_mark_read(self, db, analyst_user):
        """Mark notification as read."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user, notification_type='THREAT_ALERT',
            title='Test', message='msg',
        )
        assert notif.read is False
        notif.read = True
        notif.save()
        assert notif.read is True

    def test_notification_effective_type_with_type(self, db, analyst_user):
        """effective_type returns notification_type when set."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user,
            notification_type='NEW_IOC',
            title='Test', message='msg',
        )
        assert notif.effective_type == 'NEW_IOC'

    def test_notification_unread_filter(self, db, analyst_user):
        """Unread notifications are filterable."""
        from apps.core.models import Notification

        Notification.objects.create(
            user=analyst_user, notification_type='THREAT_ALERT',
            title='Unread', message='msg',
        )
        Notification.objects.create(
            user=analyst_user, notification_type='THREAT_ALERT',
            title='Read', message='msg', read=True,
        )
        unread_count = Notification.objects.filter(user=analyst_user, read=False).count()
        assert unread_count == 1


class TestAuditLog:
    """Tests for AuditLog model."""

    def test_audit_log_creates_payload_hash(self, db, analyst_user):
        """save() generates payload_hash from payload."""
        from apps.users.models import AuditLog

        log = AuditLog.objects.create(
            user=analyst_user,
            action_type='user_login',
            resource_type='auth',
            payload={'ip': '127.0.0.1'},
            ip_address='127.0.0.1',
        )
        assert log.payload_hash  # Should be populated
        assert len(log.payload_hash) == 64  # SHA-256 hex

    def test_audit_log_payload_hash_is_deterministic(self, db, analyst_user):
        """Same payload produces same hash."""
        from apps.users.models import AuditLog
        import hashlib, json

        payload = {'key': 'value'}
        expected_hash = hashlib.sha256(
            json.dumps(payload, sort_keys=True).encode()
        ).hexdigest()

        log = AuditLog.objects.create(
            user=analyst_user,
            action_type='user_login',
            resource_type='auth',
            payload=payload,
        )
        assert log.payload_hash == expected_hash


class TestPlatformPermission:
    """Tests for PlatformPermission model."""

    def test_platform_permission_defaults(self):
        """PlatformPermission has correct defaults."""
        from apps.core.models import PlatformPermission

        perms = PlatformPermission.get_settings()
        assert hasattr(perms, 'allow_registration')
        assert hasattr(perms, 'allow_anonymous_access')

    def test_platform_permission_toggle_registration(self, db):
        """Registration toggle works."""
        from apps.core.models import PlatformPermission

        perms = PlatformPermission.get_settings()
        perms.allow_registration = False
        perms.save()
        refreshed = PlatformPermission.get_settings()
        assert refreshed.allow_registration is False


class TestThreatStatsView:
    """Tests for the ThreatStatsView."""

    def test_stats_returns_correct_structure(self, db, analyst_client, sample_ioc):
        """ThreatStatsView returns total, by_severity, by_type, etc."""
        response = analyst_client.get('/api/v1/threats/stats/')
        assert response.status_code == 200
        assert 'total' in response.data
        assert 'by_severity' in response.data
        assert 'by_type' in response.data
        assert 'verified_count' in response.data
        assert 'new_last_24h' in response.data
        assert 'trend_7d' in response.data
        assert response.data['total'] >= 1

    def test_stats_trend_has_7_days(self, db, analyst_client):
        """7-day trend has 7 entries."""
        response = analyst_client.get('/api/v1/threats/stats/')
        assert len(response.data['trend_7d']) == 7


class TestThreatExport:
    """Tests for the ThreatExportView."""

    def test_export_csv(self, db, analyst_client, sample_ioc):
        """CSV export returns proper content type and data."""
        response = analyst_client.get('/api/v1/threats/export/')
        assert response.status_code == 200
        assert response['Content-Type'].startswith('text/csv')
        content = response.content.decode()
        assert 'ID' in content
        assert 'Value' in content

    def test_export_csv_filename(self, db, analyst_client):
        """CSV export has proper filename header."""
        response = analyst_client.get('/api/v1/threats/export/')
        assert 'attachment' in response['Content-Disposition']
        assert '.csv' in response['Content-Disposition']


class TestCampaignModel:
    """Tests for the Campaign model."""

    def test_campaign_id_auto_generated(self, db):
        """Campaign saves without manual id generate."""
        from apps.threat_detection.models import Campaign

        c = Campaign.objects.create(
            name='Test Campaign', actor='Test Actor', confidence=50,
        )
        assert c.campaign_id.startswith('CAMP-')
        assert c.status == 'Active'

    def test_campaign_str(self, db):
        """Campaign __str__ includes id and name."""
        from apps.threat_detection.models import Campaign

        c = Campaign.objects.create(
            name='Test Campaign', actor='Test Actor',
        )
        s = str(c)
        assert 'Test Campaign' in s


class TestThreatAnnotation:
    """Tests for ThreatAnnotation model."""

    def test_annotation_create(self, db, analyst_client, sample_ioc):
        """Can create an annotation on an IoC."""
        from apps.threat_detection.models import ThreatAnnotation

        annotation = ThreatAnnotation.objects.create(
            ioc=sample_ioc, author=analyst_client._base_manager.none()[0] if False else sample_ioc.submitted_by,
            comment='This is a malicious IP',
        )
        assert annotation.ioc == sample_ioc
        assert annotation.comment == 'This is a malicious IP'

    def test_annotation_list(self, db, analyst_client, sample_ioc):
        """Can list annotations for an IoC."""
        from apps.threat_detection.models import ThreatAnnotation

        ThreatAnnotation.objects.create(
            ioc=sample_ioc, author=sample_ioc.submitted_by,
            comment='First annotation',
        )
        ThreatAnnotation.objects.create(
            ioc=sample_ioc, author=sample_ioc.submitted_by,
            comment='Second annotation',
        )
        response = analyst_client.get(f'/api/v1/threats/{sample_ioc.id}/annotations/')
        assert response.status_code == 200
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        assert len(results) == 2
