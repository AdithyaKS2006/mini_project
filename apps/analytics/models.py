from django.db import models
from django.db.models import UUIDField, CharField, IntegerField, JSONField, ManyToManyField, DateTimeField, DateField, FloatField
from uuid import uuid4

class AutoHuntResult(models.Model):
    id = UUIDField(primary_key=True, default=uuid4)
    run_date = DateField(auto_now_add=True)
    hypotheses_tested = IntegerField(default=12)
    findings_count = IntegerField(default=0)
    findings_data = JSONField(default=list)
    iocs_surfaced = IntegerField(default=0)
    created_at = DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-run_date']
        indexes = [
            models.Index(fields=['run_date']),
        ]

class ThreatCampaign(models.Model):
    id = UUIDField(primary_key=True, default=uuid4)
    name = CharField(max_length=100)
    attributed_actor = CharField(max_length=100, blank=True)
    iocs = ManyToManyField('threat_detection.ThreatIndicator', blank=True)
    confidence = FloatField(default=0.0)
    status = CharField(max_length=20, default='active')
    created_at = DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'confidence']),
            models.Index(fields=['created_at']),
        ]

class ReportTemplate(models.Model):
    id = UUIDField(primary_key=True, default=uuid4, editable=False)
    name = CharField(max_length=200)
    layout = JSONField(default=list)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

class ComplianceFramework(models.Model):
    id = UUIDField(primary_key=True, default=uuid4, editable=False)
    name = CharField(max_length=100) # e.g. NIST CSF, ISO 27001
    description = CharField(max_length=500, blank=True)
    last_checked = DateTimeField(null=True, blank=True)
    overall_score = FloatField(default=0.0)

class ComplianceCheck(models.Model):
    id = UUIDField(primary_key=True, default=uuid4, editable=False)
    framework = models.ForeignKey(ComplianceFramework, on_delete=models.CASCADE, related_name='checks')
    control_id = CharField(max_length=50) # e.g. AC-1, IA-2
    title = CharField(max_length=200)
    description = CharField(max_length=500, blank=True)
    status = CharField(max_length=20, default='pending', choices=[('passed', 'Passed'), ('failed', 'Failed'), ('pending', 'Pending')])
    remediation_steps = CharField(max_length=500, blank=True)
    last_verified = DateTimeField(null=True, blank=True)

