from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/dashboard/$', consumers.DashboardConsumer.as_asgi()),
    re_path(r'ws/threat-feed/$', consumers.ThreatFeedConsumer.as_asgi()),
    re_path(r'ws/blockchain/$', consumers.BlockchainConsumer.as_asgi()),
    re_path(r'ws/notifications/$', consumers.NotificationConsumer.as_asgi()),
    re_path(r'ws/contracts/$', consumers.ContractEventsConsumer.as_asgi()),
    re_path(r'ws/enterprise-defense/$', consumers.EnterpriseDefenseConsumer.as_asgi()),
    re_path(r'ws/bluetooth/$', consumers.BluetoothConsumer.as_asgi()),
]
