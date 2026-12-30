import os
import sys
import django
from django.utils import timezone
from datetime import timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
django.setup()

from apps.threat_detection.models import ThreatIndicator, ThreatRemediationHistory
from apps.threat_detection.tasks import verify_remediation_outcome
from apps.users.models import User

def run_test():
    # 1. Get or create a user
    user = User.objects.first()
    if not user:
        user = User.objects.create(username="testofficer", email="test@police.in")
    
    # 2. Create a threat indicator
    threat = ThreatIndicator.objects.create(
        value="test_upi_phishing.com",
        ioc_type="domain",
        severity="high",
        status="resolved",
        attack_class="UPI/Payment Fraud",
        remediated_at=timezone.now() - timedelta(minutes=40)
    )
    print(f"Created Threat: {threat.value} (ID: {threat.id})")

    # 3. Create a Remediation History entry (Resolved)
    history = ThreatRemediationHistory.objects.create(
        threat=threat,
        ioc_type=threat.ioc_type,
        value=threat.value,
        attack_class=threat.attack_class,
        severity=threat.severity,
        action_taken="Blocked Domain & Issued Bank Notice",
        solution_playbook="1. Blocked via DNS 2. Requested bank to freeze receiving account",
        resolved_by=user,
        resolved_at=timezone.now() - timedelta(minutes=40)
    )
    print(f"Created History: {history.action_taken} (ID: {history.id})")
    ThreatRemediationHistory.objects.filter(id=history.id).update(resolved_at=timezone.now() - timedelta(minutes=40))
    history.refresh_from_db()

    # 4. Trigger the task
    print("Triggering verify_remediation_outcome task...")
    try:
        verify_remediation_outcome()
        print("Task executed successfully!")
    except Exception as e:
        print(f"Task Failed: {e}")
        return

    # 5. Check history score update
    history.refresh_from_db()
    print(f"History after verification: was_effective={history.was_effective}, recurrence_detected={history.recurrence_detected}")

if __name__ == "__main__":
    run_test()
