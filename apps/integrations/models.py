from django.db import models
from django.db.models import UUIDField, CharField, BooleanField, JSONField, DateTimeField
from uuid import uuid4

class IntegrationConfig(models.Model):
    CATEGORIES = [('siem','SIEM'),('ticketing','Ticketing'),('communication','Communication'),('threat_intel','Threat Intel'),('cloud','Cloud'),('identity','Identity')]
    
    id = UUIDField(primary_key=True, default=uuid4)
    name = CharField(max_length=50, unique=True)  # 'splunk', 'slack', etc.
    display_name = CharField(max_length=100)
    category = CharField(max_length=20, choices=CATEGORIES)
    description = CharField(max_length=200)
    icon = CharField(max_length=10)  # emoji
    is_connected = BooleanField(default=False)
    config = JSONField(default=dict)  # encrypted in production
    last_sync = DateTimeField(null=True)
    sync_history = JSONField(default=list)
