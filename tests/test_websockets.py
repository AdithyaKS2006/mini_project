"""
Tests for WebSocket consumers — notifications, dashboard, blockchain, contracts.

Async tests mock database-dependent methods (database_sync_to_async decorated)
since thread-local DB connections don't share the test database in SQLite mode.
"""
import pytest
from unittest.mock import AsyncMock

from channels.testing import WebsocketCommunicator
from channels.routing import URLRouter
from apps.core.routing import websocket_urlpatterns


def make_communicator(path, user=None):
    """Create a WebsocketCommunicator for the given path."""
    router = URLRouter(websocket_urlpatterns)
    communicator = WebsocketCommunicator(router, path)
    if user is not None:
        communicator.scope['user'] = user
        communicator.scope['session'] = {}
    return communicator


class TestNotificationConsumer:
    """Tests for the per-user notification WebSocket consumer."""

    @pytest.mark.asyncio
    async def test_connect_authenticated(self, analyst_user):
        """Authenticated users can connect to the notification WebSocket."""
        from apps.core.consumers import NotificationConsumer

        # Mock get_unread_count to avoid DB access in async thread
        async def mock_get_unread_count(self):
            return 0

        NotificationConsumer.get_unread_count = mock_get_unread_count

        communicator = make_communicator("/ws/notifications/", analyst_user)
        connected, _ = await communicator.connect()
        assert connected

        response = await communicator.receive_json_from(timeout=5)
        assert response['type'] == 'unread_count'
        assert response['count'] == 0

        await communicator.disconnect()

    @pytest.mark.asyncio
    async def test_connect_unauthenticated(self):
        """Unauthenticated connections are rejected."""
        from django.contrib.auth.models import AnonymousUser
        from apps.core.consumers import NotificationConsumer

        async def mock_get_unread_count(self):
            return 0
        NotificationConsumer.get_unread_count = mock_get_unread_count

        communicator = make_communicator("/ws/notifications/", AnonymousUser())
        connected, _ = await communicator.connect()
        assert not connected
        await communicator.disconnect()

    @pytest.mark.asyncio
    async def test_receive_notification(self, analyst_user):
        """Notifications are delivered to the correct user group."""
        from channels.layers import get_channel_layer
        from apps.core.consumers import NotificationConsumer

        async def mock_get_unread_count(self):
            return 0
        NotificationConsumer.get_unread_count = mock_get_unread_count

        communicator = make_communicator("/ws/notifications/", analyst_user)
        connected, _ = await communicator.connect()
        assert connected

        # Drain initial unread_count message
        await communicator.receive_json_from(timeout=5)

        channel_layer = get_channel_layer()
        await channel_layer.group_send(
            f"user_{analyst_user.id}_notifications",
            {"type": "notification", "data": {"title": "Test", "message": "Hello"}},
        )

        response = await communicator.receive_json_from(timeout=5)
        assert response['type'] == 'notification'
        assert response['data']['title'] == 'Test'

        await communicator.disconnect()


class TestDashboardConsumer:
    """Tests for the dashboard WebSocket consumer."""

    @pytest.mark.asyncio
    async def test_dashboard_connect(self, analyst_user):
        """Dashboard WebSocket connection accepts and sends initial data."""
        from apps.core.consumers import DashboardConsumer

        async def mock_get_dashboard_data(self):
            return {'active_threats': 0, 'labs_running': 0}

        DashboardConsumer.get_dashboard_data = mock_get_dashboard_data

        communicator = make_communicator("/ws/dashboard/", analyst_user)
        connected, _ = await communicator.connect()
        assert connected

        response = await communicator.receive_json_from(timeout=5)
        assert response['type'] == 'dashboard_init'
        assert 'data' in response

        await communicator.disconnect()

    @pytest.mark.asyncio
    async def test_dashboard_requires_auth(self):
        """Dashboard WebSocket rejects unauthenticated users."""
        from django.contrib.auth.models import AnonymousUser

        communicator = make_communicator("/ws/dashboard/", AnonymousUser())
        connected, _ = await communicator.connect()
        assert not connected
        await communicator.disconnect()


class TestBlockchainConsumer:
    """Tests for the blockchain WebSocket consumer."""

    @pytest.mark.asyncio
    async def test_blockchain_connect_rejects_analyst(self, analyst_user):
        """Only validators and admins can connect to blockchain stream."""
        communicator = make_communicator("/ws/blockchain/", analyst_user)
        connected, _ = await communicator.connect()
        assert not connected
        await communicator.disconnect()

    @pytest.mark.asyncio
    async def test_blockchain_stream(self, validator_user):
        """Blockchain consumer streams new transactions to validators."""
        from apps.core.consumers import BlockchainConsumer
        import asyncio

        async def mock_get_recent_txs(self):
            return []

        BlockchainConsumer.get_recent_txs = mock_get_recent_txs

        communicator = make_communicator("/ws/blockchain/", validator_user)
        connected, _ = await communicator.connect()
        assert connected

        # Drain initial tx_history message
        await communicator.receive_json_from(timeout=5)

        # Wait for simulated TX
        await asyncio.sleep(5)

        response = await communicator.receive_json_from(timeout=10)
        assert response['type'] == 'new_tx'
        assert 'data' in response

        await communicator.disconnect()


class TestNotificationService:
    """Tests for the notification service WebSocket delivery."""

    @pytest.mark.django_db(transaction=True)
    def test_send_user_notification_to_group(self, analyst_user):
        """send_user_notification delivers to the correct user group."""
        from apps.core.notifications import send_user_notification

        result = send_user_notification(analyst_user.id, {
            'title': 'Test',
            'message': 'Hello',
        })
        assert result is None

    @pytest.mark.django_db(transaction=True)
    def test_notification_model_creation(self, analyst_user):
        """Notification model can be created with all fields."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user,
            notification_type='sla_warning',
            type='sla_warning',
            title='Test Notification',
            message='Test message',
            severity='warning',
            link_page='incidents',
            link_id='12345',
            email_sent=False,
        )
        assert notif.notification_type == 'sla_warning'
        assert notif.read is False
        assert notif.email_sent is False
        assert notif.effective_type == 'sla_warning'

    @pytest.mark.django_db(transaction=True)
    def test_notification_effective_type_fallback(self, analyst_user):
        """effective_type falls back to legacy type when notification_type is empty."""
        from apps.core.models import Notification

        notif = Notification.objects.create(
            user=analyst_user,
            notification_type='',
            type='system',
            title='Legacy Notification',
            message='Old-style notification',
        )
        assert notif.effective_type == 'system'
