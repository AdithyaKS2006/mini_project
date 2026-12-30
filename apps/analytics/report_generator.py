"""
Threat intelligence report generator — produces PDF, JSON, and STIX 2.1 bundles.
"""
import io
import json
from datetime import datetime

from django.conf import settings
from django.db.models import Count
from django.template.loader import render_to_string
from django.utils import timezone

from weasyprint import HTML, CSS


class ReportGenerator:
    """Generate threat intelligence reports in PDF, JSON, or STIX 2.1 format."""

    # ── public API ──────────────────────────────────────────────────────────

    def generate_pdf(self, config: dict, user) -> bytes:
        """
        Generate a PDF report from threat intelligence data.

        config keys:
            date_from     -- optional datetime/string
            date_to       -- optional datetime/string
            severity_filter -- list of severity strings (e.g. ['critical', 'high'])
            sections      -- list of section names to include
        """
        data = self._collect_data(config)
        context = {
            'data': data,
            'config': config,
            'user': user,
            'generated_at': datetime.utcnow(),
            'platform_name': 'CyberSandbox',
            'platform_url': getattr(settings, 'PLATFORM_URL', 'https://cybersandbox.io'),
        }

        html_string = render_to_string('reports/pdf_report.html', context)
        pdf_bytes = HTML(
            string=html_string,
            base_url=getattr(settings, 'PLATFORM_URL', 'https://cybersandbox.io'),
        ).write_pdf(
            stylesheets=[
                CSS(string=self._get_pdf_styles()),
            ]
        )
        return pdf_bytes

    def generate_json(self, config: dict, user) -> bytes:
        """Generate a JSON report."""
        data = self._collect_data(config)
        return json.dumps({
            'generated_at': datetime.utcnow().isoformat(),
            'generated_by': user.get_full_name() or user.username,
            'user_email': user.email,
            'config': config,
            'data': data,
        }, indent=2, default=str).encode('utf-8')

    def generate_stix(self, config: dict, user) -> bytes:
        """Generate a STIX 2.1 bundle from IoC data."""
        iocs = self._get_iocs(config)

        indicators = []
        for ioc in iocs:
            indicator = {
                'type': 'indicator',
                'spec_version': '2.1',
                'id': f"indicator--{ioc['id']}",
                'created': ioc['first_seen'],
                'modified': ioc['last_seen'],
                'name': f"{ioc['ioc_type'].upper()}: {ioc['value']}",
                'description': (
                    f"Attack class: {ioc['attack_class']} "
                    f"(confidence: {ioc['ml_confidence']:.1%})"
                ),
                'indicator_types': [self._stix_type(ioc['attack_class'])],
                'pattern': self._stix_pattern(ioc),
                'pattern_type': 'stix',
                'valid_from': ioc['first_seen'],
                'confidence': int(ioc['ml_confidence'] * 100),
                'labels': [
                    ioc['severity'],
                    ioc['attack_class'].lower().replace(' ', '-'),
                ],
            }
            indicators.append(indicator)

        bundle = {
            'type': 'bundle',
            'id': f"bundle--{user.id}",
            'spec_version': '2.1',
            'objects': indicators,
        }
        return json.dumps(bundle, indent=2, default=str).encode('utf-8')

    # ── data collection ─────────────────────────────────────────────────────

    def _collect_data(self, config: dict) -> dict:
        from apps.threat_detection.models import ThreatIndicator
        from apps.incidents.models import Incident

        qs = ThreatIndicator.objects.all()
        if config.get('date_from'):
            qs = qs.filter(first_seen__gte=config['date_from'])
        if config.get('date_to'):
            qs = qs.filter(first_seen__lte=config['date_to'])
        if config.get('severity_filter'):
            qs = qs.filter(severity__in=config['severity_filter'])

        iocs = list(qs.values(
            'id', 'ioc_type', 'value', 'severity', 'attack_class',
            'ml_confidence', 'blockchain_verified', 'first_seen',
            'last_seen', 'source', 'country_code',
        )[:500])

        severity_summary = {
            'critical': qs.filter(severity='critical').count(),
            'high': qs.filter(severity='high').count(),
            'medium': qs.filter(severity='medium').count(),
            'low': qs.filter(severity='low').count(),
            'info': qs.filter(severity='info').count(),
        }

        top_attack_classes = list(
            qs.values('attack_class')
              .annotate(count=Count('id'))
              .order_by('-count')[:5]
        )

        incidents = list(
            Incident.objects.exclude(status='resolved')
            .values('incident_id', 'severity', 'status', 'sla_deadline', 'id')
            .order_by('-created_at')[:50]
        )
        for inc in incidents:
            inc['linked_iocs_count'] = Incident.objects.filter(id=inc['id']).values_list('linked_iocs', flat=True).count()

        return {
            'total_iocs': len(iocs),
            'iocs': iocs,
            'severity_summary': severity_summary,
            'top_attack_classes': top_attack_classes,
            'open_incidents': Incident.objects.exclude(status='resolved').count(),
            'total_incidents': Incident.objects.count(),
            'verified_iocs': qs.filter(blockchain_verified=True).count(),
            'incidents': incidents,
            'attack_class_svg': self._build_attack_class_svg(top_attack_classes),
        }

    def _get_iocs(self, config):
        return self._collect_data(config)['iocs']

    # ── STIX helpers ────────────────────────────────────────────────────────

    def _stix_type(self, attack_class):
        mapping = {
            'Malware':    'malicious-activity',
            'Ransomware': 'malicious-activity',
            'Phishing':   'malicious-activity',
            'DDoS':       'dos',
            'Clean':      'benign',
        }
        return mapping.get(attack_class, 'unknown')

    def _stix_pattern(self, ioc):
        if ioc['ioc_type'] == 'ip':
            return f"[ipv4-addr:value = '{ioc['value']}'"
        elif ioc['ioc_type'] == 'domain':
            return f"[domain-name:value = '{ioc['value']}'"
        elif ioc['ioc_type'] == 'hash':
            return f"[file:hashes.'SHA-256' = '{ioc['value']}'"
        elif ioc['ioc_type'] == 'url':
            return f"[url:value = '{ioc['value']}'"
        return f"[artifact:payload_bin = '{ioc['value']}'"

    # ── SVG chart ─────────────────────────────────────────────────────────────

    def _build_attack_class_svg(self, top_classes):
        """Build a simple bar-chart SVG for the PDF cover / attack class distribution."""
        if not top_classes:
            return '<p style="color:#6b7280;font-size:10px;">No data to display.</p>'

        max_count = max(c['count'] for c in top_classes) or 1
        bar_height = 200
        bar_width = 45
        gap = 20
        chart_width = (bar_width + gap) * len(top_classes)
        chart_height = bar_height + 80
        colors = ['#10b981', '#059669', '#047857', '#065f46', '#064e3b']

        parts = [
            f'<svg width="{chart_width}" height="{chart_height}" '
            f'xmlns="http://www.w3.org/2000/svg">',
        ]
        for i, cls in enumerate(top_classes):
            x = i * (bar_width + gap)
            bar_h = int((cls['count'] / max_count) * bar_height)
            y = chart_height - 60 - bar_h
            color = colors[i % len(colors)]
            label = cls.get('attack_class', 'Unclassified')[:16]

            parts.append(
                f'<rect x="{x}" y="{y}" width="{bar_width}" height="{bar_h}" '
                f'fill="{color}" opacity="0.8" rx="3"/>'
            )
            parts.append(
                f'<text x="{x + bar_width // 2}" y="{y - 6}" font-size="9" '
                f'fill="#064e3b" font-family="Arial" text-anchor="middle" font-weight="bold">'
                f'{cls["count"]}</text>'
            )
            parts.append(
                f'<text x="{x + bar_width // 2}" y="{chart_height - 10}" font-size="8" '
                f'fill="#6b7280" font-family="Arial" text-anchor="middle">'
                f'{label}</text>'
            )
        parts.append('</svg>')
        return ''.join(parts)

    # ── styling ─────────────────────────────────────────────────────────────

    def _get_pdf_styles(self):
        return """
            @page {
                size: A4;
                margin: 2cm;
                @bottom-center {
                    content: counter(page) " of " counter(pages);
                    font-size: 9px;
                    color: #6b7280;
                }
            }
            body {
                font-family: 'Segoe UI', Arial, sans-serif;
                color: #1a1a1a;
            }
            h1 {
                color: #065f46;
                border-bottom: 2px solid #10b981;
                padding-bottom: 8px;
                font-size: 28px;
                margin-top: 0;
            }
            h2 {
                color: #064e3b;
                font-size: 20px;
                margin-top: 36px;
                margin-bottom: 12px;
                border-bottom: 1px solid #d1fae5;
                padding-bottom: 6px;
            }
            h3 {
                color: #064e3b;
                font-size: 15px;
                margin: 12px 0 6px 0;
            }
            table {
                width: 100%;
                border-collapse: collapse;
                margin: 16px 0;
                font-size: 10px;
            }
            th {
                background-color: #064e3b;
                color: #ffffff;
                padding: 8px 10px;
                text-align: left;
                font-weight: 700;
                font-size: 9px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            td {
                padding: 6px 10px;
                border-bottom: 1px solid #d1fae5;
                font-size: 9px;
            }
            tr:nth-child(even) {
                background-color: #f0fdf4;
            }
            .critical { color: #dc2626; font-weight: bold; }
            .high { color: #ea580c; font-weight: bold; }
            .medium { color: #ca8a04; }
            .low { color: #16a34a; }
            .info { color: #2563eb; }
            .cover {
                text-align: center;
                padding: 120px 0;
                page-break-after: always;
            }
            .cover h1 {
                font-size: 36px;
                border: none;
                color: #065f46;
                margin-bottom: 8px;
            }
            .cover .subtitle {
                font-size: 16px;
                color: #4b5563;
                margin-top: 0;
            }
            .stat-box {
                display: inline-block;
                border: 2px solid #10b981;
                border-radius: 8px;
                padding: 20px 36px;
                margin: 10px;
                text-align: center;
                min-width: 120px;
            }
            .stat-value {
                font-size: 32px;
                color: #065f46;
                font-weight: bold;
                line-height: 1.2;
            }
            .stat-label {
                font-size: 10px;
                color: #6b7280;
                text-transform: uppercase;
                letter-spacing: 1px;
                margin-top: 4px;
            }
            .badge {
                display: inline-block;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 8px;
                font-weight: 700;
                text-transform: uppercase;
            }
            .badge-critical { background-color: #fee2e2; color: #991b1b; }
            .badge-high { background-color: #ffedd5; color: #9a3412; }
            .badge-medium { background-color: #fef3c7; color: #92400e; }
            .badge-low { background-color: #dcfce8; color: #166534; }
            .badge-info { background-color: #dbeafe; color: #1e40af; }
            .section-break {
                page-break-before: always;
            }
            .methodology {
                background-color: #f9fafb;
                border-left: 4px solid #065f46;
                padding: 16px 24px;
                margin: 24px 0;
                font-size: 11px;
                line-height: 1.6;
            }
            .footer-meta {
                margin-top: 40px;
                padding-top: 16px;
                border-top: 1px solid #d1fae5;
                font-size: 9px;
                color: #6b7280;
            }
        """
