"""
Management command to seed the database with demo data.
Run: python manage.py seed_data
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from apps.threat_detection.models import ThreatIndicator
from apps.incidents.models import Incident, IncidentTimelineEvent
from apps.blockchain.models import BlockchainTransaction, GovernanceProposal
from apps.integrations.models import IntegrationConfig
from apps.users.models import Achievement
from apps.analytics.models import AutoHuntResult, ThreatCampaign
import random
from datetime import timedelta
from django.utils import timezone

User = get_user_model()

INTEGRATIONS_DATA = [
    {'name': 'splunk', 'display_name': 'Splunk', 'category': 'siem', 'description': 'Push IoCs via HTTP Event Collector', 'icon': '⚡', 'is_connected': False},
    {'name': 'sentinel', 'display_name': 'Microsoft Sentinel', 'category': 'siem', 'description': 'Stream events to Sentinel workspace', 'icon': '🛡️', 'is_connected': False},
    {'name': 'slack', 'display_name': 'Slack', 'category': 'communication', 'description': 'Threat alerts and slash commands', 'icon': '💬', 'is_connected': True},
]

ACHIEVEMENTS_DATA = [
    {'slug': 'first-blood', 'name': 'First Blood', 'description': 'Submit your first IoC', 'xp_reward': 50, 'icon': '🩸', 'domain': 'Threat Analysis', 'earn_condition': 'Submit 1 IoC to the threat feed'},
    {'slug': 'chain-anchor', 'name': 'Chain Anchor', 'description': 'Anchor evidence to blockchain', 'xp_reward': 100, 'icon': '⛓️', 'domain': 'Blockchain', 'earn_condition': 'Successfully anchor 1 piece of evidence'},
    {'slug': 'malware-hunter', 'name': 'Malware Hunter', 'description': 'Classify 10 malware families', 'xp_reward': 250, 'icon': '🦠', 'domain': 'Malware', 'earn_condition': 'Sandbox and classify 10 unique malware families'},
    {'slug': 'incident-commander', 'name': 'Incident Commander', 'description': 'Lead a P1 incident to resolution', 'xp_reward': 500, 'icon': '👁️', 'domain': 'Incident Response', 'earn_condition': 'Lead and close a P1 incident within SLA'},
    {'slug': 'oracle', 'name': 'Oracle', 'description': '100 validated IoCs with < 5% FP rate', 'xp_reward': 750, 'icon': '🔮', 'domain': 'Threat Analysis', 'earn_condition': 'Contribute 100 validated IoCs with less than 5% false positive rate'},
    {'slug': 'ghost-protocol', 'name': 'Ghost Protocol', 'description': 'Discover an unknown C2', 'xp_reward': 1000, 'icon': '👻', 'domain': 'Threat Hunting', 'earn_condition': 'Complete a Threat Hunt that discovers a previously unknown C2'},
    {'slug': 'zero-day', 'name': 'Zero Day', 'description': 'Submit a confirmed 0-day IoC', 'xp_reward': 2000, 'icon': '💀', 'domain': 'All', 'earn_condition': 'Submit an IoC later confirmed as a 0-day by external CVE database'},
]

class Command(BaseCommand):
    help = 'Seed database with demo data for CyberSandbox'
    
    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')
        
        # Create demo users
        users = self._create_users()
        
        # Create achievements
        self._create_achievements()
        
        # Create IoCs
        self._create_iocs(users)
        
        # Create incidents
        self._create_incidents(users)
        
        # Create blockchain TXs
        self._create_blockchain_txs()
        
        # Create integrations
        self._create_integrations()
        
        # Create governance proposals
        self._create_proposals(users)
        
        # Create AutoHunt result
        self._create_autohunt()
        
        self.stdout.write(self.style.SUCCESS('Database seeded successfully!'))
        self.stdout.write('Login credentials:')
        self.stdout.write('  analyst@cyber.io / demo1234')
        self.stdout.write('  validator@cyber.io / demo1234')
        self.stdout.write('  admin@cyber.io / demo1234')
    
    def _create_users(self):
        users = []
        for data in [
            {'username': 'jsmith', 'email': 'analyst@cyber.io', 'first_name': 'J.', 'last_name': 'Smith', 'role': 'analyst', 'xp_points': 4200},
            {'username': 'apatel', 'email': 'validator@cyber.io', 'first_name': 'A.', 'last_name': 'Patel', 'role': 'validator', 'xp_points': 7800},
            {'username': 'mchen', 'email': 'admin@cyber.io', 'first_name': 'M.', 'last_name': 'Chen', 'role': 'administrator', 'xp_points': 15400},
        ]:
            user, created = User.objects.get_or_create(
                email=data['email'],
                defaults={**data, 'skill_threat_analysis': random.randint(60, 95), 'skill_blockchain': random.randint(40, 90), 'reputation_score': random.randint(600, 1000)}
            )
            if created:
                user.set_password('demo1234')
                user.save()
            users.append(user)
        return users
    
    def _create_iocs(self, users):
        MOCK_IOCS = [
            {'ioc_type': 'ip', 'value': '185.220.101.45', 'severity': 'critical', 'attack_class': 'Ransomware', 'ml_confidence': 0.96, 'source': 'CrowdStrike'},
            {'ioc_type': 'domain', 'value': 'c2-server.ru', 'severity': 'critical', 'attack_class': 'Botnet', 'ml_confidence': 0.94, 'source': 'AlienVault'},
            {'ioc_type': 'hash', 'value': 'a3f8c21d9e4b7a6f2c1d8e5b9f3c7a2d', 'severity': 'critical', 'attack_class': 'Malware', 'ml_confidence': 0.91, 'source': 'Internal'},
            {'ioc_type': 'domain', 'value': 'malware-dist.cn', 'severity': 'high', 'attack_class': 'Malware', 'ml_confidence': 0.87, 'source': 'MISP'},
            {'ioc_type': 'ip', 'value': '45.33.32.156', 'severity': 'high', 'attack_class': 'DDoS', 'ml_confidence': 0.82, 'source': 'Internal'},
        ]
        for ioc_data in MOCK_IOCS:
            ThreatIndicator.objects.get_or_create(
                value=ioc_data['value'],
                defaults={**ioc_data, 'submitted_by': random.choice(users), 'blockchain_verified': random.choice([True, False])}
            )

    def _create_achievements(self):
        for data in ACHIEVEMENTS_DATA:
            Achievement.objects.get_or_create(slug=data['slug'], defaults=data)

    def _create_incidents(self, users):
        for data in [
            {'title': 'Active Ransomware Campaign — Finance Systems', 'severity': 'critical', 'status': 'triaging'},
            {'title': 'Suspected APT28 C2 Beaconing', 'severity': 'high', 'status': 'contained'},
            {'title': 'Mass Phishing Wave — HR Department', 'severity': 'high', 'status': 'new'},
        ]:
            incident, created = Incident.objects.get_or_create(
                title=data['title'],
                defaults={**data, 'lead_analyst': random.choice(users)}
            )

    def _create_blockchain_txs(self):
        actions = ['validateThreat', 'anchorEvidence', 'updateReputation']
        for i in range(20):
            BlockchainTransaction.objects.get_or_create(
                tx_hash=f'0x{i:064x}',
                defaults={
                    'block_number': 18420000 + i,
                    'action_type': actions[i % len(actions)],
                    'from_address': f'0x{i*7:040x}',
                    'gas_used': random.randint(21000, 80000),
                    'status': 'confirmed',
                }
            )

    def _create_integrations(self):
        for data in INTEGRATIONS_DATA:
            IntegrationConfig.objects.get_or_create(name=data['name'], defaults=data)

    def _create_proposals(self, users):
        from django.utils import timezone
        GovernanceProposal.objects.get_or_create(
            title='Increase validation threshold from 3 to 5',
            defaults={
                'description': 'Improve accuracy by requiring more validators.',
                'parameter_to_change': 'THRESHOLD',
                'new_value': '5',
                'proposer': users[1],
                'yes_votes': 67, 'no_votes': 23, 'abstain_votes': 10,
                'voting_deadline': timezone.now() + timezone.timedelta(days=2),
            }
        )

    def _create_autohunt(self):
        AutoHuntResult.objects.get_or_create(
            run_date=timezone.now().date(),
            defaults={
                'findings_count': 4,
                'hypotheses_tested': 12,
                'findings_data': [
                    {'hypothesis': 'Suspected DNS tunneling C2', 'technique': 'T1071.004', 'findings': 8, 'severity': 'CRITICAL', 'confidence': 0.91},
                    {'hypothesis': 'Lateral movement via SMB', 'technique': 'T1021.002', 'findings': 5, 'severity': 'HIGH', 'confidence': 0.84},
                ],
            }
        )
