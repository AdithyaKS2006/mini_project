from django.core.management.base import BaseCommand
from apps.threat_detection.models import AssetProfile, ThreatIndicator


class Command(BaseCommand):
    help = "Seed realistic demo data for hackathon presentation"

    def handle(self, *args, **options):
        self.stdout.write("Seeding demo data...")

        assets_data = [
            {
                "name": "Payment Gateway",
                "business_criticality": 4,
                "is_internet_facing": True,
                "regulatory_scope": ["PCI-DSS", "GDPR"],
                "environment": "production",
                "owner_team": "Payments Engineering",
                "owner_contact": "payments@company.com",
            },
            {
                "name": "Patient Records DB",
                "business_criticality": 4,
                "is_internet_facing": False,
                "regulatory_scope": ["HIPAA", "GDPR"],
                "environment": "production",
                "owner_team": "Healthcare IT",
                "owner_contact": "healthit@hospital.com",
            },
            {
                "name": "Customer Auth API",
                "business_criticality": 3,
                "is_internet_facing": True,
                "regulatory_scope": ["GDPR"],
                "environment": "production",
                "owner_team": "Backend Engineering",
                "owner_contact": "backend@company.com",
            },
            {
                "name": "Internal Wiki",
                "business_criticality": 1,
                "is_internet_facing": False,
                "regulatory_scope": [],
                "environment": "production",
                "owner_team": "IT Ops",
                "owner_contact": "itops@company.com",
            },
            {
                "name": "Dev Testing Server",
                "business_criticality": 1,
                "is_internet_facing": False,
                "regulatory_scope": [],
                "environment": "development",
                "owner_team": "DevOps",
                "owner_contact": "devops@company.com",
            },
        ]

        threats_data = [
            {
                "ioc_type": "ip",
                "value": "185.220.101.45",
                "attack_class": "Ransomware",
                "ml_confidence": 0.94,
                "severity": "critical",
                "business_risk_score": 97,
                "cve_id": "CVE-2024-43922",
                "exploit_available": True,
                "remediation_sla_hours": 4,
                "cve_data": {
                    "cisa_kev": True,
                    "cvss_score": 9.8,
                    "description": "MOVEit Transfer SQL Injection RCE",
                },
                "remediation_status": "open",
            },
            {
                "ioc_type": "ip",
                "value": "91.108.4.177",
                "attack_class": "Data Exfiltration",
                "ml_confidence": 0.89,
                "severity": "critical",
                "business_risk_score": 91,
                "cve_id": "CVE-2023-4966",
                "exploit_available": True,
                "remediation_sla_hours": 4,
                "cve_data": {
                    "cisa_kev": True,
                    "cvss_score": 9.4,
                    "description": "Citrix Bleed Session Token Leak",
                },
                "remediation_status": "open",
            },
            {
                "ioc_type": "ip",
                "value": "192.168.1.254",
                "attack_class": "Lateral Movement",
                "ml_confidence": 0.78,
                "severity": "high",
                "business_risk_score": 74,
                "linked_asset_name": "Customer Auth API",
                "exploit_available": False,
                "remediation_sla_hours": 24,
                "remediation_status": "in_progress",
            },
            {
                "ioc_type": "ip",
                "value": "103.41.167.211",
                "attack_class": "Botnet C2",
                "ml_confidence": 0.71,
                "severity": "high",
                "business_risk_score": 62,
                "linked_asset_name": "Customer Auth API",
                "exploit_available": False,
                "remediation_sla_hours": 24,
                "remediation_status": "open",
            },
            {
                "ioc_type": "ip",
                "value": "10.0.0.55",
                "attack_class": "Port Scan",
                "ml_confidence": 0.55,
                "severity": "medium",
                "business_risk_score": 31,
                "linked_asset_name": "Internal Wiki",
                "exploit_available": False,
                "remediation_sla_hours": 72,
                "remediation_status": "open",
            },
            {
                "ioc_type": "ip",
                "value": "10.0.1.20",
                "attack_class": "Port Scan",
                "ml_confidence": 0.45,
                "severity": "low",
                "business_risk_score": 14,
                "linked_asset_name": "Dev Testing Server",
                "exploit_available": False,
                "remediation_sla_hours": 168,
                "remediation_status": "patched",
                "time_to_remediate_hours": 3.5,
            },
        ]

        assets = {}
        for data in assets_data:
            asset, created = AssetProfile.objects.get_or_create(
                name=data["name"],
                defaults=data,
            )
            assets[asset.name] = asset
            status = "created" if created else "exists"
            self.stdout.write(f"  Asset {asset.name}: {status}")

        for data in threats_data:
            linked_asset = assets.get(data.pop("linked_asset_name", ""))
            threat, created = ThreatIndicator.objects.get_or_create(
                value=data["value"],
                defaults={**data, "linked_asset": linked_asset},
            )
            status = "created" if created else "exists"
            self.stdout.write(f"  Threat {threat.value}: {status}")

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
