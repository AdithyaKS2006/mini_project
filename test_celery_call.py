import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
django.setup()
from apps.sandbox.tasks import run_sandbox_analysis
try:
    print(run_sandbox_analysis('fake_id'))
except Exception as e:
    print("Error:", e)
