import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
django.setup()
from apps.sandbox.tasks import run_sandbox_analysis
import threading

def run_test():
    try:
        t = threading.Thread(target=run_sandbox_analysis, args=('fake_id',))
        t.start()
        t.join()
    except Exception as e:
        print("Error:", e)

run_test()
