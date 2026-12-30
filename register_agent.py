import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
django.setup()
from apps.users.models import User
from apps.threat_detection.models import SystemAgent
user = User.objects.filter(email="consumer@example.com").first()
agent = SystemAgent.objects.create(name="My Desktop", hostname="localhost", os_type="linux", registered_by=user)
agent.generate_api_key()
agent.save()
print(f"{agent.id} {agent.api_key}")
