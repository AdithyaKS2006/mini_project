from django.db import models
from django.conf import settings
try:
    from django.contrib.postgres.search import SearchVectorField, SearchVector
    from django.contrib.postgres.indexes import GinIndex
    POSTGRES_AVAILABLE = True
except Exception:
    SearchVectorField = models.TextField
    SearchVector = None
    GinIndex = None
    POSTGRES_AVAILABLE = False
import uuid


class AssetProfile(models.Model):
    """
    Represents an organisational asset.
    Used to calculate contextual business risk (Problem Statement #8).
    A threat against a public-facing PCI server is far more critical than
    the same threat against an isolated test box.
    """
    CRITICALITY_CHOICES = [
        (1, 'Low'),
        (2, 'Medium'),
        (3, 'High'),
        (4, 'Critical'),
    ]
    SENSITIVITY_CHOICES = [
        ('public', 'Public'),
        ('internal', 'Internal'),
        ('confidential', 'Confidential'),
        ('pii', 'PII / PCI / HIPAA'),
    ]
    ENVIRONMENT_CHOICES = [
        ('production', 'Production'),
        ('staging', 'Staging'),
        ('development', 'Development'),
        ('test', 'Test / Isolated'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, help_text='Friendly name, e.g. "Payment Gateway"')
    ip_range = models.CharField(max_length=200, blank=True, help_text='CIDR range or individual IP')
    hostname = models.CharField(max_length=255, blank=True)
    is_internet_facing = models.BooleanField(
        default=False,
        help_text='Is this asset reachable from the public internet?'
    )
    environment = models.CharField(
        max_length=20, choices=ENVIRONMENT_CHOICES, default='production'
    )
    business_criticality = models.IntegerField(
        choices=CRITICALITY_CHOICES, default=2,
        help_text='How critical is this asset to business operations?'
    )
    data_sensitivity = models.CharField(
        max_length=20, choices=SENSITIVITY_CHOICES, default='internal',
        help_text='Classification of data stored or processed on this asset'
    )
    regulatory_scope = models.JSONField(
        default=list,
        help_text='Applicable regulations, e.g. ["PCI-DSS", "GDPR", "HIPAA"]'
    )
    owner_team = models.CharField(max_length=100, blank=True)
    owner_contact = models.EmailField(blank=True)
    description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-business_criticality', 'name']

    def __str__(self):
        return f"{self.name} (criticality={self.get_business_criticality_display()})"

    @property
    def asset_multiplier(self) -> float:
        """Weight multiplier based on business criticality."""
        return {1: 0.5, 2: 1.0, 3: 1.5, 4: 2.0}.get(self.business_criticality, 1.0)

    @property
    def regulatory_bonus(self) -> int:
        """Extra risk points for each compliance framework in scope."""
        bonus = 0
        regs = self.regulatory_scope or []
        if 'PCI-DSS' in regs: bonus += 20
        if 'HIPAA' in regs: bonus += 15
        if 'GDPR' in regs: bonus += 15
        if 'SOC2' in regs: bonus += 10
        return bonus


class ThreatIndicator(models.Model):
    TYPE_CHOICES = [
        ('ip', 'IP Address'),
        ('domain', 'Domain'),
        ('hash', 'File Hash'),
        ('url', 'URL'),
        ('email', 'Email'),
    ]
    SEVERITY_CHOICES = [
        ('critical', 'Critical'),
        ('high', 'High'),
        ('medium', 'Medium'),
        ('low', 'Low'),
        ('info', 'Info'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('false_positive', 'False Positive'),
        ('expired', 'Expired'),
    ]
    TLP_CHOICES = [
        ('red', 'TLP:RED - Not for disclosure'),
        ('amber', 'TLP:AMBER - Limited disclosure'),
        ('green', 'TLP:GREEN - Community wide'),
        ('clear', 'TLP:CLEAR - Unlimited'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ioc_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    value = models.CharField(max_length=500, db_index=True)
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES, default='medium')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    tlp = models.CharField(max_length=10, choices=TLP_CHOICES, default='clear')
    search_vector = SearchVectorField(null=True)
    
    # CyberNyaya fields
    case_number = models.CharField(
        max_length=50, blank=True,
        help_text='FIR/complaint number assigned by officer'
    )
    complainant_name = models.CharField(
        max_length=200, blank=True,
        help_text='Name of victim/complainant (stored encrypted)'
    )
    amount_lost_inr = models.DecimalField(
        max_digits=12, decimal_places=2, 
        null=True, blank=True,
        help_text='Amount lost in INR for financial fraud cases'
    )
    ipc_sections = models.JSONField(
        default=list,
        help_text='Applicable IPC/IT Act sections'
    )
    jurisdiction = models.CharField(
        max_length=200, blank=True,
        help_text='Police station jurisdiction (e.g. Hubballi Cyber Cell)'
    )
    recovery_status = models.CharField(
        max_length=20,
        choices=[
            ('none', 'No Recovery'),
            ('partial', 'Partial Recovery'),
            ('full', 'Full Recovery'),
            ('pending', 'Recovery Pending'),
        ],
        default='none'
    )
    amount_recovered_inr = models.DecimalField(
        max_digits=12, decimal_places=2,
        null=True, blank=True
    )

    # ML Classification
    attack_class = models.CharField(max_length=50, blank=True)  # XGBoost output
    ml_confidence = models.FloatField(default=0.0)
    ml_model_used = models.CharField(max_length=100, blank=True)
    class_probabilities = models.JSONField(default=dict)

    # Contextual Business Risk (Problem Statement #8)
    business_risk_score = models.IntegerField(
        default=0,
        help_text='0-100 composite score: ML confidence × asset criticality × regulatory impact'
    )
    linked_asset = models.ForeignKey(
        AssetProfile, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='threats',
        help_text='The organisational asset most likely targeted by this IoC'
    )
    cve_id = models.CharField(
        max_length=20, blank=True,
        help_text='Associated CVE identifier, e.g. CVE-2024-1234'
    )
    cve_data = models.JSONField(
        default=dict,
        help_text='Cached NVD CVE details (cvss_score, exploit_available, description)'
    )
    exploit_available = models.BooleanField(
        default=False,
        help_text='Is a public exploit available for this threat?'
    )
    cisa_kev = models.BooleanField(
        default=False,
        help_text='Is this CVE listed in the CISA Known Exploited Vulnerabilities catalog?'
    )
    remediation_sla_hours = models.IntegerField(
        default=72,
        help_text='Target hours to remediate based on business risk score'
    )
    REMEDIATION_STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('patched', 'Patched'),
        ('accepted_risk', 'Accepted Risk'),
    ]
    remediation_status = models.CharField(
        max_length=20,
        choices=REMEDIATION_STATUS_CHOICES,
        default='open',
        db_index=True
    )
    remediation_note = models.TextField(blank=True, default='')
    remediated_at = models.DateTimeField(
        null=True, blank=True,
        help_text='Timestamp when the threat was remediated'
    )
    remediated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='remediated_threats'
    )
    time_to_remediate_hours = models.FloatField(null=True, blank=True)
    risk_explanation = models.TextField(
        blank=True,
        help_text='Gemini AI natural-language explanation of why this IoC is high priority'
    )
    
    # Enrichment
    country_code = models.CharField(max_length=5, blank=True)
    country_name = models.CharField(max_length=100, blank=True)
    asn = models.CharField(max_length=100, blank=True)
    virustotal_score = models.IntegerField(null=True, blank=True)
    virustotal_data = models.JSONField(default=dict)
    shodan_data = models.JSONField(default=dict)
    abuseipdb_score = models.IntegerField(null=True, blank=True)
    
    # Metadata
    source = models.CharField(max_length=100, default='Internal')
    tags = models.JSONField(default=list)
    description = models.TextField(blank=True)
    submitted_by = models.ForeignKey(
        'users.User', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='submitted_iocs'
    )

    
    # Blockchain
    tx_hash = models.CharField(max_length=100, blank=True)
    blockchain_verified = models.BooleanField(default=False)
    validation_count = models.IntegerField(default=0)
    
    first_seen = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    # Analytics
    detected_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    response_time_seconds = models.IntegerField(null=True, blank=True)
    was_auto_resolved = models.BooleanField(default=False)
    
    class Meta:
        ordering = ['-first_seen']
        indexes = [
            models.Index(fields=['severity', 'first_seen']),
            models.Index(fields=['ioc_type', 'severity'], name='ioc_type_severity_idx'),
            models.Index(fields=['attack_class', 'ml_confidence'], name='attack_class_confidence_idx'),
            models.Index(fields=['status', 'first_seen'], name='status_first_seen_idx'),
            models.Index(fields=['blockchain_verified'], name='blockchain_verified_idx'),
            models.Index(fields=['submitted_by', 'first_seen'], name='submitter_date_idx'),
            models.Index(
                fields=['value'],
                name='ioc_value_idx',
                condition=models.Q(status='verified'),
            ),
            GinIndex(fields=['search_vector'], name='ioc_search_vector_idx'),
        ]
    
    def __str__(self):
        return f"{self.ioc_type}: {self.value[:50]} ({self.severity})"

from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.utils import timezone

@receiver(pre_save, sender=ThreatIndicator)
def track_response_time(sender, instance, **kwargs):
    if instance.pk:
        try:
            old = ThreatIndicator.objects.get(pk=instance.pk)
            if (old.status not in ['blocked', 'resolved'] and 
                instance.status in ['blocked', 'resolved']):
                instance.responded_at = timezone.now()
                if instance.detected_at:
                    delta = instance.responded_at - instance.detected_at
                    instance.response_time_seconds = int(delta.total_seconds())
        except ThreatIndicator.DoesNotExist:
            pass

@receiver(post_save, sender=ThreatIndicator)
def update_search_vector(sender, instance, **kwargs):
    from django.db import connection
    if connection.vendor != 'postgresql':
        return
    ThreatIndicator.objects.filter(pk=instance.pk).update(
        search_vector=SearchVector('value', 'description', 'source', 'attack_class')
    )


class BlockedIndicator(models.Model):
    """
    Tracks threats that have been actively blocked/killed.
    Stores the blocking method and generated firewall rules.
    """
    BLOCK_METHOD_CHOICES = [
        ('firewall', 'Firewall Rule (iptables)'),
        ('dns',      'DNS Sinkhole'),
        ('proxy',    'Proxy Blocklist'),
        ('manual',   'Manual Remediation'),
    ]

    threat = models.OneToOneField(
        ThreatIndicator,
        on_delete=models.CASCADE,
        related_name='block_record'
    )
    block_method = models.CharField(max_length=20, choices=BLOCK_METHOD_CHOICES)
    blocked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True
    )
    blocked_at = models.DateTimeField(auto_now_add=True)
    firewall_rule = models.TextField(blank=True)
    block_note = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)


    class Meta:
        ordering = ['-blocked_at']

    def __str__(self):
        return f"BLOCKED: {self.threat.value} at {self.blocked_at}"


class SystemAgent(models.Model):
    """
    Represents a lightweight agent installed on a company server.
    The agent monitors the server and sends suspicious activity
    to CyberSandbox in real-time.
    """
    STATUS_CHOICES = [
        ('online',   'Online'),
        ('offline',  'Offline'),
        ('warning',  'Warning'),
        ('unknown',  'Unknown'),
    ]
    OS_CHOICES = [
        ('linux',   'Linux'),
        ('windows', 'Windows'),
        ('macos',   'macOS'),
        ('other',   'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name         = models.CharField(max_length=100)
    api_key      = models.CharField(max_length=64, unique=True, db_index=True)
    hostname     = models.CharField(max_length=255, blank=True)
    ip_address   = models.GenericIPAddressField(null=True, blank=True)
    os_type      = models.CharField(max_length=10, choices=OS_CHOICES, default='linux')
    linked_asset = models.ForeignKey(
        AssetProfile, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='agents'
    )
    registered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL, null=True, blank=True
    )

    status           = models.CharField(max_length=10, choices=STATUS_CHOICES, default='unknown')
    last_heartbeat   = models.DateTimeField(null=True, blank=True)
    total_events_sent = models.PositiveIntegerField(default=0)
    threats_detected  = models.PositiveIntegerField(default=0)
    created_at        = models.DateTimeField(auto_now_add=True)
    is_active         = models.BooleanField(default=True)
    telemetry_data    = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-last_heartbeat']

    def __str__(self):
        return f"{self.name} ({self.hostname}) [{self.status}]"

    def generate_api_key(self):
        import secrets
        self.api_key = secrets.token_hex(32)

    @property
    def is_online(self):
        if not self.last_heartbeat:
            return False
        from django.utils import timezone
        delta = timezone.now() - self.last_heartbeat
        return delta.total_seconds() < 120  # online if heard from in last 2 minutes





class ThreatAnnotation(models.Model):
    ioc = models.ForeignKey(ThreatIndicator, on_delete=models.CASCADE, related_name='annotations')
    author = models.ForeignKey('users.User', on_delete=models.CASCADE)
    comment = models.TextField()
    severity_override = models.CharField(max_length=10, blank=True)
    override_reason = models.TextField(blank=True)
    tags_added = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['created_at']

class Campaign(models.Model):
    STATUS_CHOICES = [
        ('Active', 'Active'),
        ('Monitoring', 'Monitoring'),
        ('Resolved', 'Resolved'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    campaign_id = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=200)
    actor = models.CharField(max_length=200)
    confidence = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Active')
    linked_iocs = models.ManyToManyField(ThreatIndicator, blank=True, related_name='campaigns')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.campaign_id:
            count = Campaign.objects.count() + 1
            self.campaign_id = f'CAMP-{count:03d}'
        super().save(*args, **kwargs)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.campaign_id} - {self.name}"


class ThreatRemediationHistory(models.Model):
    """
    Stores historical remediation intelligence and solutions for resolved threats.
    Enables automatic matching when recurring threats are detected.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    threat = models.ForeignKey(
        ThreatIndicator, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='remediation_records'
    )
    ioc_type = models.CharField(max_length=20)
    value = models.CharField(max_length=500, db_index=True)
    attack_class = models.CharField(max_length=100, blank=True)
    severity = models.CharField(max_length=20, default='medium')
    
    # Solution details
    action_taken = models.CharField(
        max_length=100,
        help_text='Action taken, e.g. "Firewall Block", "Quarantined Process", "Patch Applied"'
    )
    solution_playbook = models.TextField(
        help_text='Detailed steps / procedure used to resolve this threat'
    )
    firewall_rule = models.TextField(blank=True, default='')
    resolution_note = models.TextField(blank=True, default='')
    ipc_sections_used = models.JSONField(default=list)
    recovery_achieved = models.BooleanField(default=False)
    amount_recovered_inr = models.DecimalField(
        max_digits=12, decimal_places=2, null=True, blank=True
    )
    
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )
    resolved_at = models.DateTimeField(auto_now_add=True)
    times_reused = models.PositiveIntegerField(
        default=1,
        help_text='Number of times this historical fix has been re-applied for recurring threats'
    )
    
    # Outcome tracking fields
    remediation_steps = models.JSONField(
        default=list,
        help_text='Ordered list of steps taken: [{step, timestamp, result}]'
    )
    was_effective = models.BooleanField(
        null=True,
        help_text='True=threat stopped, False=threat continued, None=unverified'
    )
    effectiveness_score = models.FloatField(
        default=0.0,
        help_text='Calculated score based on recurrence and recovery success'
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    recurrence_detected = models.BooleanField(default=False)
    recurrence_date = models.DateTimeField(null=True, blank=True)
    behavioral_fingerprint = models.JSONField(
        default=dict,
        help_text='Behavioral markers used to identify similar future threats'
    )

    class Meta:
        ordering = ['-resolved_at']
        indexes = [
            models.Index(fields=['value']),
            models.Index(fields=['attack_class']),
        ]

    def __str__(self):
        return f"History: {self.value} -> {self.action_taken} ({self.resolved_at.strftime('%Y-%m-%d')})"


class AutoResponseLog(models.Model):
    """
    Records every run of the Autonomous Threat Response Pipeline.
    Tracks all 4 stages: Detect → Analyze → Kill → Report
    """

    RESPONSE_CHOICES = [
        ('auto_blocked',      'Auto Blocked'),
        ('flagged_expert',    'Flagged for Expert Review'),
        ('logged_suspicious', 'Logged as Suspicious'),
        ('no_action',         'No Action (Clean)'),
        ('failed',            'Response Failed'),
    ]
    STATUS_CHOICES = [
        ('running',          'Running'),
        ('completed',        'Completed'),
        ('partial_failure',  'Partial Failure'),
        ('failed',           'Failed'),
    ]

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ioc            = models.ForeignKey(
        'ThreatIndicator', on_delete=models.CASCADE,
        related_name='auto_responses', null=True, blank=True
    )

    pipeline_start = models.DateTimeField(auto_now_add=True)
    pipeline_end   = models.DateTimeField(null=True, blank=True)

    # ── STAGE 1: Detection ──────────────────────────────────────────
    detected_class      = models.CharField(max_length=100, blank=True)
    detection_confidence= models.FloatField(default=0.0)
    is_zero_day         = models.BooleanField(default=False)
    anomaly_score       = models.FloatField(default=0.0)
    model_used          = models.CharField(max_length=100, default='LightGBM-v2.0')

    # ── STAGE 2: Analysis ──────────────────────────────────────────
    is_known_threat          = models.BooleanField(default=False)
    historical_match_summary = models.TextField(blank=True)
    vulnerability_type       = models.CharField(max_length=200, blank=True)
    mitre_techniques         = models.JSONField(default=list)
    analysis_notes           = models.TextField(blank=True)
    analysis_source          = models.CharField(
        max_length=50, default='gemini',
        help_text='gemini | fallback | none'
    )

    # ── STAGE 3: Response ──────────────────────────────────────────
    response_action       = models.CharField(
        max_length=50, choices=RESPONSE_CHOICES, default='logged_suspicious'
    )
    firewall_rule_applied = models.TextField(blank=True)
    response_success      = models.BooleanField(default=False)
    response_error        = models.TextField(blank=True)

    # ── STAGE 4: Report ───────────────────────────────────────────
    full_report_markdown  = models.TextField(blank=True)
    report_generated      = models.BooleanField(default=False)
    expert_action_required= models.BooleanField(default=False)
    expert_action_notes   = models.TextField(blank=True)

    # ── Pipeline Status ───────────────────────────────────────────
    pipeline_status = models.CharField(
        max_length=30, choices=STATUS_CHOICES, default='running'
    )

    class Meta:
        ordering = ['-pipeline_start']
        indexes = [
            models.Index(fields=['-pipeline_start']),
            models.Index(fields=['response_action']),
            models.Index(fields=['pipeline_status']),
        ]

    def __str__(self):
        ioc_val = self.ioc.value if self.ioc else 'N/A'
        return (
            f"AutoResponse [{self.detected_class}] "
            f"{self.response_action} — {ioc_val} @ "
            f"{self.pipeline_start.strftime('%Y-%m-%d %H:%M')}"
        )

    @property
    def duration_seconds(self):
        if self.pipeline_end and self.pipeline_start:
            return (self.pipeline_end - self.pipeline_start).total_seconds()
        return None
