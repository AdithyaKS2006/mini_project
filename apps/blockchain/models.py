from django.db import models
from django.db.models import UUIDField, CharField, IntegerField, JSONField, ForeignKey, DateTimeField, BigIntegerField, TextField, FloatField, BooleanField, SET_NULL, CASCADE
from uuid import uuid4

class BlockchainTransaction(models.Model):
    ACTIONS = [('validateThreat','Validate Threat'),('anchorEvidence','Anchor Evidence'),('updateReputation','Update Reputation'),('grantRole','Grant Role'),('mintCertificate','Mint Certificate')]
    id = UUIDField(primary_key=True, default=uuid4)
    tx_hash = CharField(max_length=100, unique=True)
    block_number = IntegerField(default=0)
    action_type = CharField(max_length=30, choices=ACTIONS)
    from_address = CharField(max_length=100)
    to_address = CharField(max_length=100, default='ThreatRegistry.sol')
    gas_used = IntegerField(default=0)
    status = CharField(max_length=20, default='confirmed')
    network = CharField(max_length=20, default='polygon')
    payload = JSONField(default=dict)
    related_ioc = ForeignKey('threat_detection.ThreatIndicator', null=True, on_delete=SET_NULL)
    created_at = DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['action_type', 'status']),
            models.Index(fields=['created_at']),
        ]

class Evidence(models.Model):
    STATUS = [('pending','Pending'),('anchored','Anchored'),('verified','Verified')]
    id = UUIDField(primary_key=True, default=uuid4)
    filename = CharField(max_length=255)
    file = models.FileField(upload_to='evidence_vault/', null=True, blank=True)
    file_hash_sha256 = CharField(max_length=64, unique=True)
    file_size_bytes = BigIntegerField()
    evidence_type = CharField(max_length=30)

    # CyberNyaya police fields
    case_number = CharField(max_length=50, default="UNKNOWN")
    complaint = ForeignKey(
        'threat_detection.ThreatIndicator',
        on_delete=SET_NULL,
        null=True, blank=True,
        related_name='evidence_files',
    )
    evidence_category = CharField(
        max_length=30,
        choices=[
            ('screenshot', 'Screenshot'),
            ('chat_export', 'Chat Export'),
            ('call_record', 'Call Record'),
            ('cctv', 'CCTV Footage'),
            ('bank_statement', 'Bank Statement'),
            ('social_media', 'Social Media Profile'),
            ('email', 'Email Export'),
            ('other', 'Other Digital Evidence'),
        ],
        default='other'
    )
    officer_badge_number = CharField(max_length=50, blank=True)
    collection_location = CharField(max_length=200, blank=True)
    device_seized_from = CharField(max_length=200, blank=True)
    transfer_log = JSONField(
        default=list,
        help_text='List of custody transfers: [{from, to, timestamp, reason}]'
    )

    custodian = ForeignKey('users.User', on_delete=CASCADE)
    notes = TextField(blank=True)
    tx_hash = CharField(max_length=100, blank=True)
    status = CharField(max_length=20, choices=STATUS, default='pending')
    created_at = DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['created_at']),
        ]


class NFTCertificate(models.Model):
    id = UUIDField(primary_key=True, default=uuid4)
    user = ForeignKey('users.User', on_delete=CASCADE, related_name='certificates')
    certificate_type = CharField(max_length=50) # e.g. Threat Analyst L1, Case Closed
    score = FloatField(default=100.0)
    tx_hash = CharField(max_length=100, blank=True)
    token_id = CharField(max_length=100, blank=True)
    metadata_uri = CharField(max_length=255, blank=True)
    created_at = DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
