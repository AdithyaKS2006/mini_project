from .models import ComplianceFramework, ComplianceCheck
from django.utils import timezone
import random

class ComplianceEngine:
    @staticmethod
    def run_checks():
        # Setup initial frameworks if they don't exist
        frameworks_data = [
            {'name': 'NIST CSF', 'description': 'National Institute of Standards and Technology Cybersecurity Framework'},
            {'name': 'ISO 27001', 'description': 'Information security management systems (ISMS)'}
        ]
        
        for fw_data in frameworks_data:
            fw, created = ComplianceFramework.objects.get_or_create(name=fw_data['name'], defaults={'description': fw_data['description']})
            if created:
                # Seed some controls
                if fw.name == 'NIST CSF':
                    ComplianceCheck.objects.create(framework=fw, control_id='ID.AM-1', title='Physical devices and systems within the organization are inventoried', remediation_steps='Deploy asset discovery tool.')
                    ComplianceCheck.objects.create(framework=fw, control_id='PR.AC-1', title='Identities and credentials are managed for authorized devices and users', remediation_steps='Enforce MFA on all accounts.')
                    ComplianceCheck.objects.create(framework=fw, control_id='DE.CM-1', title='The network is monitored to detect potential cybersecurity events', remediation_steps='Deploy IDS/IPS sensors.')
                elif fw.name == 'ISO 27001':
                    ComplianceCheck.objects.create(framework=fw, control_id='A.8.1.1', title='Inventory of assets', remediation_steps='Maintain asset register.')
                    ComplianceCheck.objects.create(framework=fw, control_id='A.9.4.2', title='Secure log-on procedures', remediation_steps='Enforce strong passwords and MFA.')
        
        # Run dummy checks
        for framework in ComplianceFramework.objects.all():
            checks = framework.checks.all()
            passed_count = 0
            for check in checks:
                # Mock evaluation
                check.status = random.choice(['passed', 'failed'])
                check.last_verified = timezone.now()
                check.save()
                
                if check.status == 'passed':
                    passed_count += 1
            
            if checks.count() > 0:
                framework.overall_score = (passed_count / checks.count()) * 100
            framework.last_checked = timezone.now()
            framework.save()

    @staticmethod
    def get_report():
        report = []
        for framework in ComplianceFramework.objects.all():
            report.append({
                'id': str(framework.id),
                'name': framework.name,
                'description': framework.description,
                'score': framework.overall_score,
                'last_checked': framework.last_checked,
                'checks': list(framework.checks.values('id', 'control_id', 'title', 'status', 'remediation_steps', 'last_verified'))
            })
        return report

    @staticmethod
    def remediate(check_id):
        try:
            check = ComplianceCheck.objects.get(id=check_id)
            # Simulate applying the fix and rechecking
            check.status = 'passed'
            check.last_verified = timezone.now()
            check.save()
            
            # Update framework score
            fw = check.framework
            passed = fw.checks.filter(status='passed').count()
            total = fw.checks.count()
            fw.overall_score = (passed / total) * 100 if total > 0 else 0
            fw.save()
            
            return True, check
        except ComplianceCheck.DoesNotExist:
            return False, None
