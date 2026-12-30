import threading
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.core.cache import cache
from .models import ScanSession, PackageRisk
from .serializers import ScanSessionSerializer, ScanSessionListSerializer, PackageRiskSerializer
from .scanner import detect_ecosystem, run_scan_session


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def upload_and_scan(request):
    """
    Upload requirements.txt or package.json → trigger async scan.
    Returns the ScanSession ID to poll for results.
    """
    file_obj = request.FILES.get('file')
    if not file_obj:
        return Response({'error': 'No file uploaded. Send a "file" field.'}, status=400)

    # Validate file size (max 1MB)
    if file_obj.size > 1_000_000:
        return Response({'error': 'File too large. Maximum 1MB.'}, status=400)

    # Validate filename
    allowed = ['.txt', '.json', '.toml', '.lock']
    filename = file_obj.name.lower()
    if not any(filename.endswith(ext) for ext in allowed):
        return Response(
            {'error': f'Unsupported file type. Allowed: {", ".join(allowed)}'},
            status=400
        )

    content = file_obj.read().decode('utf-8', errors='replace')
    ecosystem = detect_ecosystem(file_obj.name, content)

    # Create scan session
    session = ScanSession.objects.create(
        user=request.user,
        filename=file_obj.name,
        ecosystem=ecosystem,
        status='pending',
    )

    # Store content in cache for background worker
    cache.set(f'dep_scan_{session.id}', {
        'content': content,
        'ecosystem': ecosystem,
    }, timeout=300)

    # Run scan in a background thread (no Celery needed for demo)
    def _run():
        run_scan_session(str(session.id))

    t = threading.Thread(target=_run, daemon=True)
    t.start()

    return Response({
        'session_id': str(session.id),
        'filename': session.filename,
        'ecosystem': ecosystem,
        'status': 'scanning',
        'message': 'Scan started. Poll /status/ for results.',
    }, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def scan_status(request, session_id):
    """Poll scan session status and results."""
    try:
        session = ScanSession.objects.prefetch_related('package_risks').get(
            id=session_id, user=request.user
        )
    except ScanSession.DoesNotExist:
        return Response({'error': 'Scan session not found.'}, status=404)

    serializer = ScanSessionSerializer(session)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def scan_history(request):
    """List all scan sessions for the current user."""
    sessions = ScanSession.objects.filter(user=request.user).order_by('-created_at')[:20]
    serializer = ScanSessionListSerializer(sessions, many=True)
    return Response({'sessions': serializer.data, 'count': sessions.count()})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def scan_summary(request):
    """Aggregate stats: total scans, total critical findings, etc."""
    from django.db.models import Sum, Count
    sessions = ScanSession.objects.filter(user=request.user, status='complete')
    agg = sessions.aggregate(
        total_scans=Count('id'),
        total_packages=Sum('total_packages'),
        total_critical=Sum('critical_count'),
        total_high=Sum('high_count'),
    )
    return Response({
        'total_scans': agg['total_scans'] or 0,
        'total_packages_scanned': agg['total_packages'] or 0,
        'total_critical': agg['total_critical'] or 0,
        'total_high': agg['total_high'] or 0,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def quick_scan_package(request):
    """
    Quick-scan a single package by name + version (no file upload needed).
    Body: { "name": "requests", "version": "2.25.0", "ecosystem": "pypi" }
    """
    name = request.data.get('name', '').strip()
    version = request.data.get('version', '').strip()
    ecosystem = request.data.get('ecosystem', 'pypi').strip().lower()

    if not name:
        return Response({'error': '"name" is required.'}, status=400)
    if ecosystem not in ('pypi', 'npm'):
        return Response({'error': 'ecosystem must be "pypi" or "npm".'}, status=400)

    from .scanner import analyze_package
    result = analyze_package(name, version, ecosystem)
    return Response(result)
