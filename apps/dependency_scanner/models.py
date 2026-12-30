import uuid
from django.db import models
from django.conf import settings


class ScanSession(models.Model):
    """Tracks a complete dependency scan session."""
    ECOSYSTEM_CHOICES = [('pypi', 'PyPI (Python)'), ('npm', 'npm (Node.js)')]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('scanning', 'Scanning'),
        ('complete', 'Complete'),
        ('failed', 'Failed'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='scan_sessions'
    )
    filename = models.CharField(max_length=255)
    ecosystem = models.CharField(max_length=10, choices=ECOSYSTEM_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    total_packages = models.IntegerField(default=0)
    critical_count = models.IntegerField(default=0)
    high_count = models.IntegerField(default=0)
    medium_count = models.IntegerField(default=0)
    low_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.filename} ({self.ecosystem}) — {self.status}"


class PackageRisk(models.Model):
    """Risk analysis result for a single package in a scan session."""
    SEVERITY_CHOICES = [
        ('CRITICAL', 'Critical'),
        ('HIGH', 'High'),
        ('MEDIUM', 'Medium'),
        ('LOW', 'Low'),
        ('SAFE', 'Safe'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(ScanSession, on_delete=models.CASCADE, related_name='package_risks')
    package_name = models.CharField(max_length=200)
    version = models.CharField(max_length=100, blank=True)
    ecosystem = models.CharField(max_length=10)
    risk_score = models.IntegerField(default=0)  # 0-100
    severity = models.CharField(max_length=10, choices=SEVERITY_CHOICES, default='LOW')
    flags = models.JSONField(default=list)        # List of human-readable reasons
    cves = models.JSONField(default=list)         # List of CVE IDs
    cve_details = models.JSONField(default=list)  # Detailed CVE objects
    typosquat_score = models.FloatField(default=0.0)  # 0.0 - 1.0
    typosquat_of = models.CharField(max_length=200, blank=True)  # Which popular package it resembles
    name_entropy = models.FloatField(default=0.0)
    safe_alternative = models.CharField(max_length=200, blank=True)
    ai_summary = models.TextField(blank=True)  # Flan-T5 plain-English impact explanation
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-risk_score']

    def __str__(self):
        return f"{self.package_name}=={self.version} — {self.severity} (score: {self.risk_score})"
