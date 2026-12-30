"""
WebSocket consumers for real-time data streaming.
Connects Django Channels to Redis channel layers.
"""
import json
import logging
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone

logger = logging.getLogger(__name__)


class DashboardConsumer(AsyncWebsocketConsumer):
    """
    Real-time dashboard data stream.
    Broadcasts: threat counts, active threats, system metrics.
    """
    
    async def connect(self):
        self._tasks = []
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
        
        self.group_name = 'dashboard'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        
        # Send initial dashboard data
        data = await self.get_dashboard_data()
        await self.send(text_data=json.dumps({'type': 'dashboard_init', 'data': data}))
        
        # Start periodic updates
        task = asyncio.create_task(self._periodic_update())
        self._tasks.append(task)
    
    async def disconnect(self, close_code):
        # Cancel all running tasks for this connection
        for task in getattr(self, '_tasks', []):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
    
    async def receive(self, text_data):
        data = json.loads(text_data)
        if data.get('type') == 'ping':
            await self.send(text_data=json.dumps({'type': 'pong'}))
    
    async def dashboard_update(self, event):
        await self.send(text_data=json.dumps(event))
    
    async def _periodic_update(self):
        """Send threat timeline update every 5 seconds"""
        while True:
            await asyncio.sleep(5)
            try:
                data = await self.get_threat_timeline()
                await self.send(text_data=json.dumps({
                    'type': 'threat_timeline_update',
                    'data': data,
                    'timestamp': timezone.now().isoformat(),
                }))
            except asyncio.CancelledError:
                raise
            except Exception as e:
                logger.warning(f"Dashboard update error: {e}")
                break
    
    @database_sync_to_async
    def get_dashboard_data(self):
        from apps.threat_detection.models import ThreatIndicator
        from django.db.models import Q
        
        user = self.scope.get('user')
        
        if user and user.is_authenticated:
            if user.role in ['admin', 'validator']:
                org_qs = ThreatIndicator.objects.all()
            else:
                org_qs = ThreatIndicator.objects.filter(submitted_by=user)
            
            labs_count = 0
        else:
            org_qs = ThreatIndicator.objects.none()
            labs_count = 0
        
        return {
            'active_threats': org_qs.count(),
            'labs_running': labs_count,
            'chain_anchors': org_qs.filter(blockchain_verified=True).count(),
            'total_iocs': org_qs.filter(ioc_type__in=['ip', 'domain', 'hash', 'url', 'email']).count(),
            'critical_count': org_qs.filter(severity='critical').count(),
            'open_incidents': 0,
        }
    
    @database_sync_to_async
    def get_threat_timeline(self):
        from apps.threat_detection.models import ThreatIndicator
        from django.utils import timezone
        from datetime import timedelta
        
        user = self.scope.get('user')
        
        if user and user.is_authenticated:
            if user.role in ['admin', 'validator']:
                base_qs = ThreatIndicator.objects.all()
            else:
                base_qs = ThreatIndicator.objects.filter(submitted_by=user)
        else:
            base_qs = ThreatIndicator.objects.none()
            
        now = timezone.now()
        points = []
        for i in range(6, -1, -1):
            hour_start = now - timedelta(hours=i+1)
            hour_end = now - timedelta(hours=i)
            count = base_qs.filter(
                first_seen__gte=hour_start,
                first_seen__lt=hour_end,
            ).count()
            points.append({
                'time': hour_end.strftime('%H:00'),
                'threats': count,
            })
        return points


class ThreatFeedConsumer(AsyncWebsocketConsumer):
    """Real-time threat feed updates"""
    
    async def connect(self):
        self._tasks = []
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
        
        self.group_name = 'threat_feed'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        
        # Send current analyst count
        await self.send(text_data=json.dumps({
            'type': 'presence',
            'analysts_online': await self.get_online_count(),
        }))
    
    async def disconnect(self, close_code):
        # Cancel all running tasks for this connection
        for task in getattr(self, '_tasks', []):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
    
    async def new_threat(self, event):
        """Called when a new IoC is submitted — broadcast to all feed viewers"""
        await self.send(text_data=json.dumps({
            'type': 'new_threat',
            'data': event['data'],
        }))
    
    @database_sync_to_async
    def get_online_count(self):
        from apps.users.models import User
        from django.utils import timezone
        from datetime import timedelta
        return User.objects.filter(last_seen__gte=timezone.now()-timedelta(minutes=5)).count()


class BlockchainConsumer(AsyncWebsocketConsumer):
    """
    Real-time blockchain event stream.
    Broadcasts new transactions every 4 seconds.
    """
    
    async def connect(self):
        self._tasks = []
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
        
        if self.user.role not in ('validator', 'administrator'):
            await self.close(code=4003)
            return
        
        self.group_name = 'blockchain_events'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        
        # Send recent TXs on connect
        txs = await self.get_recent_txs()
        await self.send(text_data=json.dumps({'type': 'tx_history', 'data': txs}))
        
        # Start periodic TX simulation
        task = asyncio.create_task(self._simulate_tx_stream())
        self._tasks.append(task)
    
    async def disconnect(self, close_code):
        # Cancel all running tasks for this connection
        for task in getattr(self, '_tasks', []):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
    
    async def blockchain_tx(self, event):
        await self.send(text_data=json.dumps(event))
    
    async def _simulate_tx_stream(self):
        """Send new mock TX every 4 seconds (replace with real Web3 event listener in production)"""
        import random, string
        
        while True:
            await asyncio.sleep(4)
            try:
                tx = {
                    'type': 'new_tx',
                    'data': {
                        'hash': '0x' + ''.join(random.choices(string.hexdigits, k=8)) + '...',
                        'block': random.randint(18420000, 18430000),
                        'action': random.choice(['validateThreat', 'anchorEvidence', 'updateReputation']),
                        'from': '0x' + ''.join(random.choices(string.hexdigits, k=8)),
                        'timestamp': timezone.now().isoformat(),
                        'status': 'Confirmed',
                        'gas': random.randint(21000, 80000),
                    }
                }
                await self.send(text_data=json.dumps(tx))
            except asyncio.CancelledError:
                raise
            except Exception:
                break
    
    @database_sync_to_async
    def get_recent_txs(self):
        from apps.blockchain.models import BlockchainTransaction
        txs = BlockchainTransaction.objects.order_by('-created_at')[:20]
        return [
            {
                'hash': tx.tx_hash,
                'block': tx.block_number,
                'action': tx.action_type,
                'status': tx.status,
                'timestamp': tx.created_at.isoformat(),
            }
            for tx in txs
        ]


class NotificationConsumer(AsyncWebsocketConsumer):
    """Per-user notification delivery"""
    
    async def connect(self):
        self._tasks = []
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
        
        # User-specific group
        self.group_name = f'user_{self.user.id}_notifications'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        
        # Send unread count
        count = await self.get_unread_count()
        await self.send(text_data=json.dumps({'type': 'unread_count', 'count': count}))
    
    async def disconnect(self, close_code):
        # Cancel all running tasks for this connection
        for task in getattr(self, '_tasks', []):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
    
    async def notification(self, event):
        """Receive from channel layer and forward to WebSocket"""
        await self.send(text_data=json.dumps({
            'type': 'notification',
            'data': event['data'],
        }))
    
    @database_sync_to_async
    def get_unread_count(self):
        from apps.core.models import Notification
        return Notification.objects.filter(user=self.user, read=False).count()


class ContractEventsConsumer(AsyncWebsocketConsumer):
    """Smart contract event stream (every 6 seconds)"""
    
    async def connect(self):
        self._tasks = []
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
        
        self.group_name = 'contract_events'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        
        task = asyncio.create_task(self._simulate_events())
        self._tasks.append(task)
    
    async def disconnect(self, close_code):
        # Cancel all running tasks for this connection
        for task in getattr(self, '_tasks', []):
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass
        
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
    
    async def _simulate_events(self):
        import random, string
        event_types = ['ThreatValidated', 'ReputationUpdated', 'AccessGranted', 'EvidenceAnchored']
        
        while True:
            await asyncio.sleep(6)
            try:
                event = {
                    'type': 'contract_event',
                    'data': {
                        'event_type': random.choice(event_types),
                        'data': f"hash: 0x{''.join(random.choices(string.hexdigits, k=8))}",
                        'timestamp': timezone.now().isoformat(),
                    }
                }
                await self.send(text_data=json.dumps(event))
            except asyncio.CancelledError:
                raise
            except Exception:
                break

class EnterpriseDefenseConsumer(AsyncWebsocketConsumer):
    """
    Real-time stream for enterprise defense events like Zero-Day WAF drops,
    Wiper blocks, and AI agent anomalies.
    """
    async def connect(self):
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
            
        self.group_name = 'enterprise_defense'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def defense_event(self, event):
        """
        Receives messages from channel layer and sends them to WebSocket.
        """
        await self.send(text_data=json.dumps(event['data']))


class BluetoothConsumer(AsyncWebsocketConsumer):
    """
    Real-time bridge between RFCOMM Bluetooth sockets and the frontend UI.
    Receives incoming Bluetooth data and broadcasts to the dashboard/Secure Comms UI.
    """
    
    async def connect(self):
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return
            
        self.group_name = 'bluetooth_chat'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def bt_message(self, event):
        """
        Receives messages from channel layer and sends them to WebSocket.
        """
        await self.send(text_data=json.dumps({
            'type': 'bt_message',
            'data': event['message']
        }))

