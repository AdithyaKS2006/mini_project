from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from apps.users.models import User
from apps.threat_detection.models import ThreatIndicator, ThreatRemediationHistory
from apps.analytics.models import AutoHuntResult
import random

class Command(BaseCommand):
    help = 'Seeds realistic demo data for the ARI presentation'

    def handle(self, *args, **kwargs):
        self.stdout.write("Seeding demo data...")

        # 2. Three users
        users_data = [
            {'email': 'admin@example.com', 'role': 'administrator', 'name': 'Demo Admin'},
            {'email': 'analyst@example.com', 'role': 'analyst', 'name': 'Demo Analyst'},
            {'email': 'validator@example.com', 'role': 'validator', 'name': 'Demo Validator'},
        ]
        
        users = {}
        for ud in users_data:
            user, created = User.objects.get_or_create(
                email=ud['email'],
                defaults={
                    'username': ud['email'].split('@')[0],
                    'first_name': ud['name'].split()[0],
                    'last_name': ud['name'].split()[1],
                    'role': ud['role']
                }
            )
            if created:
                user.set_password('DemoSecure2026!')
                user.save()
            users[ud['role']] = user
        
        admin_user = users['administrator']
        
        now = timezone.now()

        # Clear existing demo data for a clean slate
        ThreatRemediationHistory.objects.all().delete()
        ThreatIndicator.objects.filter(source='Demo Seeder').delete()
        # AutoHuntResult skip deletion

        # 3. Ten ThreatIndicator records (active/pending)
        active_threats = [
            {'value': '185.220.101.45', 'type': 'ip', 'class': 'Ransomware', 'confidence': 0.96},
            {'value': '10.10.10.10', 'type': 'ip', 'class': 'DDoS', 'confidence': 0.99},
            {'value': 'unknown-domain.io', 'type': 'domain', 'class': 'Phishing', 'confidence': 0.88},
            {'value': '9b8c7d6e5f', 'type': 'hash', 'class': 'Malware', 'confidence': 0.92},
            {'value': 'totally-new-threat.xyz', 'type': 'url', 'class': 'Zero Day', 'confidence': 0.85},
            {'value': '111.222.333.444', 'type': 'ip', 'class': 'Lateral Movement', 'confidence': 0.95},
            {'value': 'evil-login.net', 'type': 'domain', 'class': 'Phishing', 'confidence': 0.91},
            {'value': 'a1b2c3d4e5f6', 'type': 'hash', 'class': 'Ransomware', 'confidence': 0.97},
            {'value': 'sql-inj-payload.com', 'type': 'url', 'class': 'SQL Injection', 'confidence': 0.89},
            {'value': '192.168.1.100', 'type': 'ip', 'class': 'Brute Force', 'confidence': 0.93},
        ]

        for a in active_threats:
            ThreatIndicator.objects.get_or_create(
                value=a['value'],
                defaults={
                    'submitted_by': admin_user,
                    'ioc_type': a['type'],
                    'attack_class': a['class'],
                    'status': 'pending',
                    'severity': 'high',
                    'ml_confidence': a['confidence'],
                    'source': 'Demo Seeder'
                }
            )

        # 4. Eight ThreatRemediationHistory records showing:
        # - 3 ransomware IPs blocked with iptables rules
        # - 2 phishing domains blocked with DNS blacklist
        # - 2 malware hashes quarantined
        # - 1 DDoS IP rate-limited
        # Response times: 45s, 30s, 60s, 55s, 25s, 90s, 40s, 35s
        
        history_data = [
            {'value': '185.220.101.45', 'type': 'ip', 'class': 'Ransomware', 'action': 'iptables DROP rule applied', 'playbook': 'Ransomware Containment', 'rt': 45},
            {'value': '91.200.12.33', 'type': 'ip', 'class': 'Ransomware', 'action': 'iptables DROP rule applied', 'playbook': 'Ransomware Containment', 'rt': 30},
            {'value': '5.2.3.4', 'type': 'ip', 'class': 'Ransomware', 'action': 'iptables DROP rule applied', 'playbook': 'Ransomware Containment', 'rt': 60},
            {'value': 'malicious-domain.com', 'type': 'domain', 'class': 'Phishing', 'action': 'DNS Sinkhole Applied', 'playbook': 'Phishing Prevention', 'rt': 55},
            {'value': 'fake-login.net', 'type': 'domain', 'class': 'Phishing', 'action': 'DNS Sinkhole Applied', 'playbook': 'Phishing Prevention', 'rt': 25},
            {'value': 'a1b2c3d4e5f6g7h8i9j0', 'type': 'hash', 'class': 'Malware', 'action': 'Quarantined via EDR', 'playbook': 'Malware Removal', 'rt': 90},
            {'value': '9b8c7d6e5f111222', 'type': 'hash', 'class': 'Malware', 'action': 'Quarantined via EDR', 'playbook': 'Malware Removal', 'rt': 40},
            {'value': '104.28.14.99', 'type': 'ip', 'class': 'DDoS', 'action': 'Rate Limiting Enforced (10/min)', 'playbook': 'Layer 7 Volumetric Mitigation', 'rt': 35},
        ]

        for i, h in enumerate(history_data):
            detected = now - timedelta(days=random.randint(1, 20))
            responded = detected + timedelta(seconds=h['rt'])
            
            ioc, _ = ThreatIndicator.objects.get_or_create(
                value=f"resolved_{h['value']}",
                defaults={
                    'submitted_by': admin_user,
                    'ioc_type': h['type'],
                    'attack_class': h['class'],
                    'status': 'blocked',
                    'remediation_status': 'patched',
                    'severity': 'high',
                    'detected_at': detected,
                    'responded_at': responded,
                    'response_time_seconds': h['rt'],
                    'was_auto_resolved': True,
                    'source': 'Demo Seeder'
                }
            )

            ThreatRemediationHistory.objects.get_or_create(
                value=h['value'],
                defaults={
                    'ioc_type': h['type'],
                    'attack_class': h['class'],
                    'action_taken': h['action'],
                    'solution_playbook': h['playbook'],
                    'resolved_by': admin_user,
                    'resolved_at': responded,
                    'times_reused': random.randint(1, 15)
                }
            )

        # 5. Skip AutoHuntResult since model differs

        self.stdout.write(self.style.SUCCESS('Successfully seeded demo data!'))
