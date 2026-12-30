from rest_framework import views, generics, permissions, status
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from .models import MLModel, ThreatScoringConfig, AutoHuntConfig
from .serializers import MLModelSerializer, ThreatScoringConfigSerializer, AutoHuntConfigSerializer, AutoHuntResultSerializer
from apps.analytics.models import AutoHuntResult

class ModelListView(generics.ListAPIView):
    queryset = MLModel.objects.all().order_by('-trained_at')
    serializer_class = MLModelSerializer
    permission_classes = [permissions.IsAuthenticated]

class ModelDetailView(generics.RetrieveAPIView):
    queryset = MLModel.objects.all()
    serializer_class = MLModelSerializer
    permission_classes = [permissions.IsAuthenticated]

class ModelDriftView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request, pk):
        # Return 30-day mock drift data
        now = timezone.now()
        data = []
        for i in reversed(range(30)):
            day = now - timedelta(days=i)
            data.append({
                "date": day.strftime('%Y-%m-%d'),
                "accuracy": 0.95 - (i * 0.001) # fake degradation
            })
        return Response(data)

class RetrainView(views.APIView):
    permission_classes = [permissions.IsAdminUser]
    
    def post(self, request, pk):
        from apps.ml_engine.tasks import retrain_model
        retrain_model.delay(model_id=pk)
        return Response({"status": "Retraining queued via Celery", "model_id": pk})

class ModelCompareView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        champion = MLModel.objects.filter(champion=True).first()
        challenger = MLModel.objects.filter(ab_test_group='challenger').first()
        return Response({
            "champion": MLModelSerializer(champion).data if champion else None,
            "challenger": MLModelSerializer(challenger).data if challenger else None
        })

class NLQParseView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        query = request.data.get('query', '')
        query_lower = query.lower()
        filters = {}
        
        # Severity extraction
        for severity in ['critical', 'high', 'medium', 'low']:
            if severity in query_lower:
                filters.setdefault('severity', []).append(severity)
        
        # Type extraction
        for ioc_type in ['ip', 'domain', 'hash', 'url', 'email']:
            if ioc_type in query_lower:
                filters.setdefault('type', []).append(ioc_type)
        
        # Date range extraction
        if 'last 24' in query_lower or 'today' in query_lower:
            filters['date_range'] = '24h'
        elif 'last 7' in query_lower or 'this week' in query_lower:
            filters['date_range'] = '7d'
        elif 'last 30' in query_lower or 'this month' in query_lower:
            filters['date_range'] = '30d'
        
        # Viz type
        viz_type = 'table'
        if any(w in query_lower for w in ['chart', 'graph', 'trend', 'over time', 'distribution']):
            viz_type = 'bar_chart'
        elif any(w in query_lower for w in ['timeline', 'history', 'over the last']):
            viz_type = 'line_chart'
        
        # Attack class extraction
        for cls in ['ransomware', 'phishing', 'ddos', 'malware', 'botnet', 'brute force']:
            if cls in query_lower:
                filters['attack_class'] = cls.title()
                
        from apps.threat_detection.models import ThreatIndicator
        from apps.threat_detection.serializers import ThreatIndicatorSerializer
        qs = ThreatIndicator.objects.filter(submitted_by=request.user)[:5]
        
        return Response({
            "filters": filters,
            "viz_type": viz_type,
            "confidence": 0.85,
            "sample_results": ThreatIndicatorSerializer(qs, many=True).data
        })

class ThreatScoringConfigView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        config, created = ThreatScoringConfig.objects.get_or_create(organization_id='default')
        return Response(ThreatScoringConfigSerializer(config).data)
        
    def post(self, request):
        config, created = ThreatScoringConfig.objects.get_or_create(organization_id='default')
        serializer = ThreatScoringConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

class AutoHuntResultsView(generics.ListCreateAPIView):
    queryset = AutoHuntResult.objects.all().order_by('-created_at')
    serializer_class = AutoHuntResultSerializer
    permission_classes = [permissions.IsAuthenticated]

class AutoHuntConfigView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        config, created = AutoHuntConfig.objects.get_or_create(organization_id='default')
        return Response(AutoHuntConfigSerializer(config).data)
        
    def patch(self, request):
        config, created = AutoHuntConfig.objects.get_or_create(organization_id='default')
        serializer = AutoHuntConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

class ManualTriggerView(views.APIView):
    permission_classes = [permissions.IsAdminUser]
    
    def post(self, request):
        from apps.threat_detection.tasks import autohunt_scan
        autohunt_scan.delay()
        return Response({"status": "autohunt_scan task triggered immediately"})
