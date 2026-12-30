from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone
import logging
import time

logger = logging.getLogger('cybersandbox.client_errors')

def landing_view(request):
    """Render landing page — redirect to /app/ if already authenticated"""
    if request.session.get('_auth_user_id'):
        return redirect('/app/')
    
    context = {
        'steps': [
            {'number': '1', 'label': 'Submit', 'desc': 'Upload binaries, URLs, or hashes via portal or API.'},
            {'number': '2', 'label': 'Analyze', 'desc': 'Parallel execution in isolated guest environments.'},
            {'number': '3', 'label': 'Verify', 'desc': 'On-chain hash anchoring for integrity validation.'},
            {'number': '4', 'label': 'Report', 'desc': 'Comprehensive PDF and JSON artifact generation.'},
        ],
        'tech_stack': ['TensorFlow', 'XGBoost', 'Django', 'Solidity', 'Docker', 'AWS', 'Ethereum'],
        'features': [
            {'icon': 'boxes', 'title': 'AI Detection', 'desc': 'XGBoost + Random Forest + SVM ensemble for 9-class attack detection.'},
            {'icon': 'database', 'title': 'Blockchain Ledger', 'desc': 'Immutable IoC verification via SHA-256 anchoring to Polygon network.'},
            {'icon': 'microscope', 'title': 'Malware Sandbox', 'desc': 'Fully isolated kernel-level VM monitoring for behavioral analysis.'},
            {'icon': 'message-square', 'title': 'Cyber Guru AI', 'desc': 'Gemini-powered context-aware security co-pilot.'},
            {'icon': 'zap', 'title': 'API-First', 'desc': 'Full REST API with Django REST Framework + WebSocket real-time feed.'},
            {'icon': 'shield-check', 'title': 'GDPR Compliant', 'desc': 'IP anonymisation, data export, and right-to-erasure built-in.'},
        ],
    }
    return render(request, 'landing.html', context)

def app_view(request):
    """Main app shell — JWT auth handled client-side"""
    return render(request, 'app.html')

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Health check endpoint for monitoring"""
    checks = {
        'status': 'healthy',
        'timestamp': timezone.now().isoformat(),
        'version': '2.0.0',
        'checks': {}
    }
    
    # 1. Database check
    db_start = time.time()
    try:
        from django.db import connection
        connection.ensure_connection()
        with connection.cursor() as cursor:
            cursor.execute('SELECT 1')
        checks['checks']['database'] = {
            'status': 'ok',
            'latency_ms': round((time.time() - db_start) * 1000, 2)
        }
    except Exception as e:
        checks['checks']['database'] = {'status': 'error', 'detail': str(e)[:100]}
        checks['status'] = 'degraded'
    
    # 2. Cache/Redis check
    cache_start = time.time()
    try:
        from django.core.cache import cache
        cache.set('health_check', 'ok', 10)
        val = cache.get('health_check')
        checks['checks']['cache'] = {
            'status': 'ok' if val == 'ok' else 'degraded',
            'latency_ms': round((time.time() - cache_start) * 1000, 2)
        }
    except Exception as e:
        checks['checks']['cache'] = {'status': 'error', 'detail': str(e)[:100]}
        # Cache failure is degraded, not critical
    
    # 3. ML models check
    try:
        from apps.ml_engine.model_registry import registry
        stats = registry.get_stats()
        checks['checks']['ml_models'] = {
            'status': 'ok' if stats else 'warning',
            'models_loaded': list(stats.keys()),
            'count': len(stats)
        }
    except Exception as e:
        checks['checks']['ml_models'] = {'status': 'error', 'detail': str(e)[:100]}
    
    # 4. Celery check (non-blocking)
    try:
        from cybersandbox.celery import app as celery_app
        inspector = celery_app.control.inspect()
        ping = inspector.ping(timeout=1.0)  # 1 second timeout
        checks['checks']['celery'] = {
            'status': 'ok' if ping else 'warning',
            'workers': len(ping) if ping else 0
        }
    except Exception:
        checks['checks']['celery'] = {'status': 'unknown'}
    
    # Return 503 if any critical check failed
    http_status = 200 if checks['status'] == 'healthy' else 503
    
    return Response(checks, status=http_status)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def client_error_view(request):
    """
    Receive client-side JavaScript errors from the frontend.
    Errors are logged to the security/error log for monitoring.
    """
    logger.error('Client-side error', extra={
        'user': str(request.user),
        'error': request.data.get('error', ''),
        'page': request.data.get('page', ''),
        'stack': str(request.data.get('stack', ''))[:2000],
    })
    return Response({'received': True})
