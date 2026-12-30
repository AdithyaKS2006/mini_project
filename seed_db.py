import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings.local')
django.setup()

import secrets as _secrets
from apps.users.models import User
from apps.threat_detection.models import Campaign
from apps.incidents.models import Playbook, PlaybookStep


def get_seed_password(role: str) -> str:
    env_key = f"SEED_{role.upper()}_PASSWORD"
    password = os.environ.get(env_key)
    if not password:
        password = _secrets.token_urlsafe(16)
        print(f"[SEED] Generated password for {role}: {password}")
        print(f"[SEED] Set {env_key}={password} in .env to use a fixed password")
    return password


admin_password = get_seed_password('admin')
analyst_password = get_seed_password('analyst')
validator_password = get_seed_password('validator')

# Create Admin User
if not User.objects.filter(email='admin@example.com').exists():
    User.objects.create_superuser(username='Adithya K S', email='admin@example.com', password=admin_password, role='administrator')

# Create Analyst User
if not User.objects.filter(email='analyst@example.com').exists():
    User.objects.create_user(username='J. Smith', email='analyst@example.com', password=analyst_password, role='analyst')

# Create Validator User
if not User.objects.filter(email='validator@example.com').exists():
    User.objects.create_user(username='M. Chen', email='validator@example.com', password=validator_password, role='validator')

# Seed Campaigns
if not Campaign.objects.exists():
    Campaign.objects.create(name='Operation Ghost Protocol', actor='Lazarus Group', confidence=87, status='Active')
    Campaign.objects.create(name='SolarShadow', actor='APT29', confidence=72, status='Monitoring')

# Seed Playbooks
if not Playbook.objects.exists():
    pb1 = Playbook.objects.create(title='Ransomware Response', category='Ransomware', steps_count=7)
    PlaybookStep.objects.create(playbook=pb1, title='Isolate Systems', description='Immediately disconnect affected endpoints from the network.', initials='JS', order=1)
    PlaybookStep.objects.create(playbook=pb1, title='Identify Family', description='Run sandbox analysis to identify ransomware variant.', initials='AP', order=2)
    PlaybookStep.objects.create(playbook=pb1, title='Notify Stakeholders', description='Alert CISO, legal, and PR teams of the incident.', initials='MC', order=3)

    pb2 = Playbook.objects.create(title='DDoS Mitigation', category='DDoS', steps_count=8)

print("\n" + "=" * 50)
print("SEED DATA CREDENTIALS")
print("=" * 50)
print(f"admin@example.com   : {admin_password}")
print(f"analyst@example.com : {analyst_password}")
print(f"validator@example.com: {validator_password}")
print("=" * 50)
print("SAVE THESE — they will not be shown again\n")
print("Database seeded successfully!")
