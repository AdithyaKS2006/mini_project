import os
import django
import secrets

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.threat_detection.models import SystemAgent

User = get_user_model()
user = User.objects.first() # Assign to first user

# Always generate a fresh key
fresh_key = secrets.token_hex(32)

agent = SystemAgent.objects.filter(name="onepiece").first()
if not agent:
    agent = SystemAgent.objects.create(
        name="onepiece",
        hostname='onepiece-device',
        os_type='linux',
        registered_by=user,
        is_active=True,
        status='offline',
        api_key=fresh_key
    )
else:
    agent.is_active = True
    agent.api_key = fresh_key
    agent.save()

print(f"ID={agent.id}")
print(f"KEY={agent.api_key}")
