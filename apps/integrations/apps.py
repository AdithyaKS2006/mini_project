from django.apps import AppConfig

MOCK_INTEGRATIONS = [
    {'name': 'splunk', 'display_name': 'Splunk Enterprise', 'category': 'siem', 'description': 'Forward alerts and metrics to Splunk HTTP Event Collector', 'icon': '🔍'},
    {'name': 'jira', 'display_name': 'Jira Service Desk', 'category': 'ticketing', 'description': 'Create tickets automatically on high severity alerts', 'icon': '🎫'},
    {'name': 'slack', 'display_name': 'Slack', 'category': 'communication', 'description': 'Send alerts to SOC channel', 'icon': '💬'},
    {'name': 'virustotal', 'display_name': 'VirusTotal', 'category': 'threat_intel', 'description': 'Query file hashes and IPs against VT API', 'icon': '🦠'},
    {'name': 'aws', 'display_name': 'AWS GuardDuty', 'category': 'cloud', 'description': 'Ingest findings from AWS', 'icon': '☁️'},
    {'name': 'okta', 'display_name': 'Okta', 'category': 'identity', 'description': 'User context enrichment and automated revokes', 'icon': '🔑'}
]

class IntegrationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.integrations'

    def ready(self):
        # We wrap in a try-except to handle database operations that might fail
        # when running migrations or before tables are created
        try:
            from .models import IntegrationConfig
            if IntegrationConfig.objects.count() == 0:
                for i in MOCK_INTEGRATIONS:
                    IntegrationConfig.objects.create(**i)
        except Exception:
            pass
