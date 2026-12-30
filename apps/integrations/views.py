from rest_framework import views, generics, permissions, status
from rest_framework.response import Response
from .models import IntegrationConfig
from .serializers import IntegrationConfigSerializer
import random

class IntegrationListView(generics.ListAPIView):
    queryset = IntegrationConfig.objects.all().order_by('category', 'display_name')
    serializer_class = IntegrationConfigSerializer
    permission_classes = [permissions.IsAuthenticated]

class IntegrationConfigView(generics.RetrieveUpdateAPIView):
    queryset = IntegrationConfig.objects.all()
    serializer_class = IntegrationConfigSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'name'

class IntegrationTestView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, name):
        # Test connectivity (mock: 80% success rate)
        is_success = random.random() < 0.8
        if is_success:
            return Response({"status": "success", "message": f"Successfully connected to {name}"})
        else:
            return Response({"status": "error", "message": f"Connection to {name} timed out"}, status=status.HTTP_400_BAD_REQUEST)

class IntegrationToggleView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, name):
        try:
            integration = IntegrationConfig.objects.get(name=name)
            integration.is_connected = not integration.is_connected
            integration.save()
            return Response({"status": "success", "is_connected": integration.is_connected})
        except IntegrationConfig.DoesNotExist:
            return Response({"error": "Integration not found"}, status=status.HTTP_404_NOT_FOUND)

class GitHubWebhookView(views.APIView):
    """
    Receives push events from GitHub. Triggers dependency scanner.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        payload = request.data
        if 'commits' in payload:
            from apps.dependency_scanner.scanner import analyze_package
            from django.core.cache import cache
            
            # Simple simulation: just queueing scan logic for Supply Chain
            # We would typically parse modified files here and run celery task
            package_name = "react-dom-core" # Example typosquatting package
            
            # Use cache to trigger websocket broadcast in a background task
            cache.set("latest_github_push", {"repo": payload.get('repository', {}).get('name'), "pusher": payload.get('pusher', {}).get('name')})
            
        return Response({"status": "received"})
