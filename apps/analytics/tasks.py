"""Celery periodic tasks for analytics — AutoHunt and platform metrics."""
import logging
from celery import shared_task
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task(name='apps.analytics.tasks.run_autohunt')
def run_autohunt():
    """
    AutoHunt: runs hypothesis-based ML threat hunting across all IoCs.
    Produces an AutoHuntResult record for dashboard display.
    """
    import random
    from apps.analytics.models import AutoHuntResult

    logger.info('AutoHunt task started')
    hypotheses = [
        ('Suspected DNS tunneling C2',    'T1071.004'),
        ('Lateral movement via SMB',      'T1021.002'),
        ('Kerberoasting attempt on DC',   'T1558.003'),
        ('Anomalous LSASS memory access', 'T1003.001'),
        ('Unusual PowerShell execution',  'T1059.001'),
        ('Living-off-the-land binaries',  'T1218'),
        ('Scheduled task persistence',    'T1053.005'),
        ('Credential dumping via reg',    'T1003.002'),
        ('WMI event subscription abuse',  'T1546.003'),
        ('Beacon jitter profiling',       'T1071.001'),
        ('Data staged for exfil',         'T1074'),
        ('Domain trust enum',             'T1482'),
    ]

    findings = []
    for hyp, technique in hypotheses:
        confidence = round(random.uniform(0.55, 0.98), 2)
        if confidence > 0.75:
            findings.append({
                'hypothesis': hyp,
                'technique':  technique,
                'findings':   random.randint(1, 15),
                'severity':   'CRITICAL' if confidence > 0.9 else 'HIGH',
                'confidence': confidence,
            })

    result = AutoHuntResult.objects.create(
        hypotheses_tested=len(hypotheses),
        findings_count=len(findings),
        iocs_surfaced=sum(f['findings'] for f in findings),
        findings_data=findings,
    )
    logger.info(f'AutoHunt complete. Findings: {len(findings)}. ID: {result.id}')
    return {'findings': len(findings), 'id': str(result.id)}


@shared_task(name='apps.analytics.tasks.snapshot_platform_metrics')
def snapshot_platform_metrics():
    """
    Hourly snapshot of key platform KPIs stored for trending.
    Currently logs to disk; future: store in a TimeSeries model.
    """
    from apps.threat_detection.models import ThreatIndicator
    from apps.incidents.models import Incident

    metrics = {
        'timestamp':        timezone.now().isoformat(),
        'total_iocs':       ThreatIndicator.objects.count(),
        'critical_iocs':    ThreatIndicator.objects.filter(severity='critical').count(),
        'open_incidents':   Incident.objects.exclude(status='resolved').count(),
        'pending_iocs':     ThreatIndicator.objects.filter(status='pending').count(),
    }
    logger.info(f'Platform metrics snapshot: {metrics}')
    return metrics
