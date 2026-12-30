from django.urls import path
from . import views

urlpatterns = [
    path('scan/upload/', views.upload_and_scan, name='dep-scan-upload'),
    path('scan/<uuid:session_id>/status/', views.scan_status, name='dep-scan-status'),
    path('scan/history/', views.scan_history, name='dep-scan-history'),
    path('scan/summary/', views.scan_summary, name='dep-scan-summary'),
    path('scan/quick/', views.quick_scan_package, name='dep-scan-quick'),
]
