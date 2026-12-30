from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
import random


class Command(BaseCommand):
    help = 'Seed CyberNyaya with realistic Indian cybercrime demo data'

    def handle(self, *args, **options):
        from django.contrib.auth import get_user_model
        from apps.threat_detection.models import (
            ThreatIndicator, ThreatRemediationHistory
        )
        from apps.blockchain.models import Evidence
        
        User = get_user_model()
        
        self.stdout.write('Creating demo users...')
        
        # Demo users
        users_data = [
            {
                'username': 'insp_ramesh',
                'email': 'admin@cybernyaya.demo',
                'password': 'DemoSecure2026!',
                'first_name': 'Inspector',
                'last_name': 'Ramesh',
                'role': 'administrator',
                'is_org_admin': True,
            },
            {
                'username': 'si_priya',
                'email': 'si@cybernyaya.demo',
                'password': 'DemoSecure2026!',
                'first_name': 'SI',
                'last_name': 'Priya',
                'role': 'validator',
            },
            {
                'username': 'const_arjun',
                'email': 'analyst@cybernyaya.demo',
                'password': 'DemoSecure2026!',
                'first_name': 'Constable',
                'last_name': 'Arjun',
                'role': 'analyst',
            },
        ]
        
        created_users = []
        for ud in users_data:
            is_admin = ud.pop('is_org_admin', False)
            password = ud.pop('password')
            user, created = User.objects.get_or_create(
                email=ud['email'],
                defaults={**ud}
            )
            if created:
                user.set_password(password)
                user.save()
            created_users.append(user)
            if created:
                self.stdout.write(f'  Created: {user.get_full_name()} ({user.role})')
        
        analyst = created_users[2]
        supervisor = created_users[1]
        
        # Complaint data
        complaints_data = [
            {
                'ioc_type': 'ip',
                'value': '103.148.70.45',
                'attack_class': 'UPI/Payment Fraud',
                'severity': 'critical',
                'case_number': 'CC/HBL/2026/001',
                'amount_lost_inr': 85000,
                'ipc_sections': ['66C IT Act', '420 IPC', '66D IT Act'],
                'status': 'blocked',
                'recovery_status': 'full',
                'amount_recovered_inr': 85000,
                'response_time_seconds': 3240,  # 54 minutes
            },
            {
                'ioc_type': 'domain',
                'value': 'sbi-secure-verify.in',
                'attack_class': 'Phishing/Vishing',
                'severity': 'high',
                'case_number': 'CC/HBL/2026/002',
                'amount_lost_inr': 45000,
                'ipc_sections': ['66C IT Act', '419 IPC'],
                'status': 'blocked',
                'recovery_status': 'partial',
                'amount_recovered_inr': 20000,
                'response_time_seconds': 1800,  # 30 minutes
            },
            {
                'ioc_type': 'ip',
                'value': '185.220.101.45',
                'attack_class': 'Sextortion/Extortion',
                'severity': 'critical',
                'case_number': 'CC/HBL/2026/003',
                'amount_lost_inr': 150000,
                'ipc_sections': ['67A IT Act', '384 IPC', '354A IPC'],
                'status': 'pending',
                'recovery_status': 'none',
            },
            {
                'ioc_type': 'domain',
                'value': 'hdfc-reward-point.com',
                'attack_class': 'Phishing/Vishing',
                'severity': 'high',
                'case_number': 'CC/HBL/2026/004',
                'amount_lost_inr': 32000,
                'ipc_sections': ['66C IT Act', '420 IPC'],
                'status': 'pending',
                'recovery_status': 'none',
            },
            {
                'ioc_type': 'ip',
                'value': '45.33.32.156',
                'attack_class': 'Ransomware/Investment Scam',
                'severity': 'critical',
                'case_number': 'CC/HBL/2026/005',
                'amount_lost_inr': 500000,
                'ipc_sections': ['66F IT Act', '384 IPC'],
                'status': 'active',
                'recovery_status': 'pending',
            },
            # This one intentionally matches complaint 004 exactly
            # to demonstrate the "proven fix" feature
            {
                'ioc_type': 'domain',
                'value': 'icici-secure-login.net',
                'attack_class': 'Phishing/Vishing',
                'severity': 'high',
                'case_number': 'CC/HBL/2026/006',
                'amount_lost_inr': 28000,
                'ipc_sections': ['66C IT Act', '420 IPC'],
                'status': 'pending',
                'recovery_status': 'none',
            },
        ]
        
        created_complaints = []
        for i, cd in enumerate(complaints_data):
            status = cd.pop('status', 'pending')
            recovery = cd.pop('recovery_status', 'none')
            recovered = cd.pop('amount_recovered_inr', None)
            resp_time = cd.pop('response_time_seconds', None)
            
            complaint, created = ThreatIndicator.objects.get_or_create(
                case_number=cd['case_number'],
                defaults={
                    **cd,
                    'submitted_by': analyst,
                    'source': 'Citizen Complaint',
                    'status': status,
                    'recovery_status': recovery,
                    'amount_recovered_inr': recovered,
                    'response_time_seconds': resp_time,
                    'first_seen': timezone.now() - timedelta(days=random.randint(1, 30)),
                }
            )
            created_complaints.append(complaint)
            if created:
                self.stdout.write(f'  Complaint: {complaint.case_number} — {complaint.attack_class}')
        
        # Remediation history (proven playbooks)
        history_data = [
            {
                'ioc': created_complaints[0],
                'action_taken': 'UPI Account Frozen + IP Blocked',
                'solution_playbook': (
                    '1. Contact NPCI fraud team at 1800-120-1740\n'
                    '2. Request immediate UPI ID freeze for receiving account\n'
                    '3. File cyber complaint on I4C portal (cybercrime.gov.in)\n'
                    '4. Block sender IP at ISP level via legal notice to telecom\n'
                    '5. Coordinate with bank for transaction reversal within 24h\n'
                    '6. Verify freeze after 30 minutes by attempting test transaction'
                ),
                'firewall_rule': 'iptables -A INPUT -s 103.148.70.45 -j DROP',
                'ipc_sections_used': ['66C IT Act', '420 IPC'],
                'was_effective': True,
                'effectiveness_score': 0.92,
                'recovery_achieved': True,
                'amount_recovered_inr': 85000,
                'times_reused': 4,
            },
            {
                'ioc': created_complaints[1],
                'action_taken': 'Domain Takedown + DNS Blacklist',
                'solution_playbook': (
                    '1. File complaint with CERT-In (cert-in@cert-in.org.in)\n'
                    '2. Request domain suspension from .in registry (NIXI)\n'
                    '3. Submit domain to Google SafeBrowsing and PhishTank\n'
                    '4. Notify bank fraud team to blacklist domain in SMS filters\n'
                    '5. File FIR under 66C IT Act + 419 IPC\n'
                    '6. Verify domain unreachable after 4 hours'
                ),
                'firewall_rule': (
                    'Add to /etc/hosts: 0.0.0.0 sbi-secure-verify.in\n'
                    'DNS Block: iptables -A FORWARD -p udp --dport 53 '
                    '-m string --string "sbi-secure-verify" --algo bm -j DROP'
                ),
                'ipc_sections_used': ['66C IT Act', '419 IPC'],
                'was_effective': True,
                'effectiveness_score': 0.88,
                'recovery_achieved': True,
                'amount_recovered_inr': 20000,
                'times_reused': 7,
            },
            {
                'ioc': created_complaints[0],
                'attack_class': 'Phishing/Vishing',
                'ioc_type': 'domain',
                'value': 'axis-verify-account.com',
                'action_taken': 'IP Block Only (FAILED — C2 rotated)',
                'solution_playbook': (
                    'WARNING: IP blocking alone is insufficient.\n'
                    'Attacker rotated to new IP within 2 hours.\n'
                    'REQUIRED SEQUENCE:\n'
                    '1. Block IP immediately (temporary)\n'
                    '2. Request domain suspension (primary action)\n'
                    '3. Freeze receiving bank account\n'
                    '4. Reset victim credentials\n'
                    '5. Monitor for 48h for new domain registration'
                ),
                'firewall_rule': 'iptables -A INPUT -s 185.220.x.x/24 -j DROP',
                'ipc_sections_used': ['66C IT Act', '419 IPC'],
                'was_effective': False,
                'effectiveness_score': 0.25,
                'recovery_achieved': False,
                'times_reused': 2,
            },
        ]
        
        for hd in history_data:
            ioc = hd.pop('ioc')
            # Override ioc fields if explicitly set
            value = hd.pop('value', ioc.value)
            attack_class = hd.pop('attack_class', ioc.attack_class)
            ioc_type = hd.pop('ioc_type', ioc.ioc_type)
            
            hist, created = ThreatRemediationHistory.objects.get_or_create(
                value=value,
                resolved_at__date=timezone.now().date() - timedelta(days=random.randint(5, 60)),
                defaults={
                    'threat': ioc,
                    'ioc_type': ioc_type,
                    'attack_class': attack_class,
                    'value': value,
                    'resolved_by': supervisor,
                    'resolved_at': timezone.now() - timedelta(
                        days=random.randint(5, 60)
                    ),
                    **hd,
                }
            )
            if created:
                self.stdout.write(
                    f'  Playbook: {hist.attack_class} — '
                    f'Effectiveness: {hist.effectiveness_score:.0%}'
                )
        
        self.stdout.write(self.style.SUCCESS(
            '\n✅ CyberNyaya demo data seeded successfully!'
        ))
        self.stdout.write('\nDemo Credentials:')
        self.stdout.write('  Inspector Ramesh (Admin): admin@cybernyaya.demo / DemoSecure2026!')
        self.stdout.write('  SI Priya (Supervisor):    si@cybernyaya.demo / DemoSecure2026!')
        self.stdout.write('  Constable Arjun (Officer): analyst@cybernyaya.demo / DemoSecure2026!')
        self.stdout.write('\nRun demo at: http://localhost:3000')
        self.stdout.write('API docs at: http://localhost:8000/api/docs/')
