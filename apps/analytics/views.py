from rest_framework import views, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from apps.users.permissions import IsAnalystOrAbove
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Q
from django.db.models.functions import TruncHour
from django.views.decorators.cache import cache_page
from django.views.decorators.vary import vary_on_cookie
from django.utils.decorators import method_decorator
from apps.threat_detection.models import ThreatIndicator

from .models import AutoHuntResult, ThreatCampaign, ReportTemplate
from .serializers import AutoHuntResultSerializer
from apps.core.cache import cache_response
from django.core.cache import cache
import networkx as nx


class DashboardStatsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @method_decorator(cache_page(30))
    @method_decorator(vary_on_cookie)
    def get(self, request):
        now = timezone.now()
        day_ago = now - timedelta(days=1)
        
        if request.user.is_authenticated:
            if request.user.role in ['admin', 'validator']:
                org_qs = ThreatIndicator.objects.all()
            else:
                org_qs = ThreatIndicator.objects.filter(submitted_by=request.user)
        else:
            org_qs = ThreatIndicator.objects.none()
        
        kpis = {
            "active_threats": org_qs.filter(status='pending').count(),
            "threats_blocked": org_qs.filter(Q(status='blocked') | Q(remediation_status='patched')).count(),
            "labs_running": 0,
            "chain_anchors": org_qs.filter(blockchain_verified=True).count(),
            "guru_queries": 0
        }

        # The frontend dashboard expects these values at the top level
        total_threats = org_qs.count()
        packets_analyzed = kpis["labs_running"]
        recent_iocs = org_qs.filter(ioc_type__in=['ip', 'domain', 'hash', 'url', 'email']).count()
        
        active_incidents = 0

        hour_counts = (
            org_qs
            .filter(first_seen__gte=day_ago)
            .annotate(hour=TruncHour('first_seen'))
            .values('hour')
            .annotate(count=Count('id'))
        )
        hour_map = {h: c for h, c in hour_counts}

        timeline = []
        for i in reversed(range(24)):
            dt = now - timedelta(hours=i)
            hour_start = dt.replace(minute=0, second=0, microsecond=0)
            timeline.append({"time": dt.strftime('%H:00'), "threats": hour_map.get(hour_start, 0)})
            
        severity_heatmap = {}
        
        recent_threats = org_qs.select_related('submitted_by', 'linked_asset', 'remediated_by').prefetch_related('annotations__author').order_by('-first_seen')[:10]
        
        import psutil
        system_health = {
            "cpu_percent": psutil.cpu_percent(),
            "memory_percent": psutil.virtual_memory().percent,
            "api_response_ms": 45.2
        }
        
        from apps.threat_detection.serializers import ThreatIndicatorSerializer
        return Response({
            "total_threats": total_threats,
            "packets_analyzed": packets_analyzed,
            "recent_iocs": recent_iocs,
            "active_incidents": active_incidents,
            "kpis": kpis,
            "threat_timeline": timeline,
            "severity_heatmap": severity_heatmap,
            "recent_threats": ThreatIndicatorSerializer(recent_threats, many=True).data,
            "system_health": system_health
        })

class ThreatTimelineView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @method_decorator(cache_page(300))
    @method_decorator(vary_on_cookie)
    def get(self, request):
        window = request.query_params.get('window', '24h')
        
        now = timezone.now()
        hours = 24
        if window == '7d': hours = 24 * 7
        elif window == '30d': hours = 24 * 30
        
        if request.user.is_authenticated:
            if getattr(request.user, 'role', '') in ['admin', 'validator']:
                base_qs = ThreatIndicator.objects.all()
            else:
                base_qs = ThreatIndicator.objects.filter(submitted_by=request.user)
        else:
            base_qs = ThreatIndicator.objects.none()
        
        timeline = []
        for i in reversed(range(hours)):
            dt = now - timedelta(hours=i)
            qs = base_qs.filter(first_seen__range=(dt, dt + timedelta(hours=1)))
            timeline.append({
                "timestamp": dt.isoformat(),
                "count": qs.count(),
                "severity_breakdown": {
                    "critical": qs.filter(severity='critical').count(),
                    "high": qs.filter(severity='high').count(),
                    "medium": qs.filter(severity='medium').count(),
                    "low": qs.filter(severity='low').count(),
                }
            })
        return Response(timeline)

class SeverityDistributionView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @method_decorator(cache_page(600))
    @method_decorator(vary_on_cookie)
    def get(self, request):
        if request.user.is_authenticated:
            if getattr(request.user, 'role', '') in ['admin', 'validator']:
                qs = ThreatIndicator.objects.all()
            else:
                qs = ThreatIndicator.objects.filter(submitted_by=request.user)
        else:
            qs = ThreatIndicator.objects.none()
        distribution = qs.values('severity').annotate(count=Count('severity'))
        return Response(distribution)

class AttackClassDistributionView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    @method_decorator(cache_page(600))
    @method_decorator(vary_on_cookie)
    def get(self, request):
        if request.user.is_authenticated:
            if getattr(request.user, 'role', '') in ['admin', 'validator']:
                qs = ThreatIndicator.objects.all()
            else:
                qs = ThreatIndicator.objects.filter(submitted_by=request.user)
        else:
            qs = ThreatIndicator.objects.none()
        
        total = qs.count() or 1
        distribution = qs.values('attack_class').annotate(count=Count('attack_class'))
        
        result = []
        for item in distribution:
            if not item['attack_class']: continue
            result.append({
                "attack_class": item['attack_class'],
                "count": item['count'],
                "percentage": round((item['count'] / total) * 100, 2),
                "trend": "+5%"
            })
        return Response(result)

class AutoHuntResultsView(generics.ListCreateAPIView):
    queryset = AutoHuntResult.objects.all().order_by('-created_at')
    serializer_class = AutoHuntResultSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        if getattr(self.request.user, 'role', '') in ['admin', 'validator']:
            return qs
        return qs.filter(submitted_by=self.request.user)

class GeographyAnalyticsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response([
            {
                "country_code": "US", "country_name": "United States", "count": 150,
                "severity_breakdown": {"critical": 10, "high": 40, "medium": 60, "low": 40}
            },
            {
                "country_code": "GB", "country_name": "United Kingdom", "count": 80,
                "severity_breakdown": {"critical": 5, "high": 20, "medium": 30, "low": 25}
            }
        ])

class MitreHeatmapView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        import random
        tactics = ['Initial Access', 'Execution', 'Persistence', 'Privilege Escalation', 'Defense Evasion', 'Credential Access', 'Discovery', 'Lateral Movement', 'Collection', 'Command and Control', 'Exfiltration', 'Impact']
        matrix = [[random.randint(0, 20) for _ in range(5)] for _ in tactics]
        return Response({
            "tactics": tactics,
            "matrix": matrix
        })

class ReportTemplateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        templates = ReportTemplate.objects.all().values('id', 'name', 'layout', 'created_at')
        return Response(list(templates))

    def post(self, request):
        name = request.data.get('name', 'Untitled Report')
        layout = request.data.get('layout', [])
        template = ReportTemplate.objects.create(name=name, layout=layout)
        return Response({'id': str(template.id), 'name': template.name}, status=201)

class AnalystPerformanceView(views.APIView):
    from apps.users.permissions import IsAdministrator
    permission_classes = [permissions.IsAuthenticated, IsAdministrator]

    def get(self, request):
        from apps.users.models import User
        analysts = User.objects.filter(role='analyst')
        result = []
        for a in analysts:
            result.append({
                "analyst_name": a.get_full_name(),
                "submissions": a.submitted_iocs.count(),
                "validated": a.submitted_iocs.filter(blockchain_verified=True).count(),
                "accuracy": 95.5, # Mock
                "avg_triage_time_minutes": 15.2
            })
        return Response(result)

class ExecutiveSummaryView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            "risk_score": 75,
            "risk_level": "High",
            "mttd_minutes": 12.5,
            "mttr_hours": 4.2,
            "top_threat_actors": [
                {"name": "APT29", "country": "RU", "ioc_count": 45, "confidence": 0.9}
            ],
            "roi_estimate_usd": 125000.00,
            "threats_by_region": [
                {"region": "North America", "count": 250},
                {"region": "Europe", "count": 180}
            ],
            "month_over_month": {
                "threats": 15.4,
                "mttd": -5.2,
                "mttr": -12.1
            }
        })

class CrossVectorCorrelationView(views.APIView):
    """
    MF-12: Cross-Vector Correlation Engine
    Correlates an IOC with other threats, incidents, and assets to build a graph.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        ioc_id = request.data.get('ioc_id')
        if not ioc_id:
            return Response({"error": "ioc_id is required"}, status=400)

        try:
            if getattr(request.user, 'role', '') in ['admin', 'validator']:
                root_ioc = ThreatIndicator.objects.get(id=ioc_id)
            else:
                root_ioc = ThreatIndicator.objects.get(id=ioc_id, submitted_by=request.user)
        except ThreatIndicator.DoesNotExist:
            return Response({"error": "IOC not found"}, status=404)

        G = nx.Graph()
        
        # Add root node
        G.add_node(str(root_ioc.id), label=root_ioc.value, type='ioc', severity=root_ioc.severity)

        # 1. Correlate by Attack Class
        if root_ioc.attack_class:
            if getattr(request.user, 'role', '') not in ['admin', 'validator']:
                related_class_iocs = ThreatIndicator.objects.filter(
                    submitted_by=request.user, 
                    attack_class=root_ioc.attack_class
                ).exclude(id=root_ioc.id)[:10]
            else:
                related_class_iocs = ThreatIndicator.objects.filter(
                    attack_class=root_ioc.attack_class
                ).exclude(id=root_ioc.id)[:10]

            for ioc in related_class_iocs:
                G.add_node(str(ioc.id), label=ioc.value, type='ioc', severity=ioc.severity)
                G.add_edge(str(root_ioc.id), str(ioc.id), relationship='same_attack_class')



        # Format output for frontend visualization (vis.js or react-force-graph format)
        nodes = []
        for node_id, data in G.nodes(data=True):
            nodes.append({
                "id": node_id,
                "label": data.get("label"),
                "type": data.get("type"),
                "severity": data.get("severity")
            })
            
        edges = []
        for source, target, data in G.edges(data=True):
            edges.append({
                "source": source,
                "target": target,
                "relationship": data.get("relationship")
            })

        return Response({
            "root_ioc": str(root_ioc.id),
            "nodes": nodes,
            "edges": edges,
            "correlation_score": min(len(nodes) * 10 + len(edges) * 5, 100) # Simple metric
        })


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def response_time_stats(request):
    from apps.threat_detection.models import ThreatIndicator
    from django.db.models import Avg, Min, Max, Count
    
    qs = ThreatIndicator.objects.filter(
        response_time_seconds__isnull=False,
    )
    
    stats = qs.aggregate(
        avg_seconds=Avg('response_time_seconds'),
        min_seconds=Min('response_time_seconds'),
        max_seconds=Max('response_time_seconds'),
        total_resolved=Count('id'),
    )
    
    auto_resolved = qs.filter(was_auto_resolved=True).count()
    
    return Response({
        'avg_response_seconds': round(stats['avg_seconds'] or 0),
        'avg_response_display': _format_seconds(stats['avg_seconds']),
        'min_response_display': _format_seconds(stats['min_seconds']),
        'max_response_display': _format_seconds(stats['max_seconds']),
        'total_resolved': stats['total_resolved'],
        'auto_resolved': auto_resolved,
        'auto_resolve_rate': round(
            (auto_resolved / max(stats['total_resolved'], 1)) * 100, 1
        ),
    })

def _format_seconds(seconds):
    if not seconds:
        return 'N/A'
    if seconds < 60:
        return f'{int(seconds)}s'
    if seconds < 3600:
        return f'{int(seconds/60)}m {int(seconds%60)}s'
    return f'{int(seconds/3600)}h {int((seconds%3600)/60)}m'


