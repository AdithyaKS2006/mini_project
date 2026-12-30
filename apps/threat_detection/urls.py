from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from . import cve_priority_views

router = DefaultRouter()
router.register(r'campaigns', views.CampaignViewSet, basename='campaign')
router.register(r'assets', views.AssetProfileViewSet, basename='assetprofile')

urlpatterns = [
    path('', include(router.urls)),
    path('threats/', views.ThreatFeedView.as_view(), name='threat_feed'),
    path('threats/stats/', views.ThreatStatsView.as_view(), name='threat_stats'),
    path('threats/bulk/', views.ThreatBulkActionView.as_view(), name='threat_bulk'),
    path('threats/bulk-apply/', views.BulkApplyPastSolutionsView.as_view(), name='bulk_apply_solutions'),
    path('threats/export/', views.ThreatExportView.as_view(), name='threat_export'),
    path('threats/mttr-stats/', views.MTTRStatsView.as_view(), name='mttr_stats'),
    path('threats/priority-queue/', views.PriorityQueueView.as_view(), name='priority_queue'),
    path('threats/auto-ingest/', views.AutoIngestView.as_view(), name='auto_ingest'),        # NEW
    path('telemetry/endpoint/', views.EndpointTelemetryView.as_view(), name='endpoint_telemetry'),
    path('threats/blocklist/', views.BlocklistView.as_view(), name='blocklist'),             # NEW
    path('threats/<uuid:pk>/block/', views.BlockThreatView.as_view(), name='block_threat'),  # NEW
    path('threats/<uuid:threat_id>/report/', views.ThreatReportView.as_view(), name='threat_report'), # NEW
    path('agents/', views.AgentListView.as_view(), name='agent_list'),                       # NEW
    path('agents/status/', views.AgentStatusView.as_view(), name='agent_status'),
    path('agents/lockdown/', views.GlobalLockdownView.as_view(), name='global_lockdown'),    # NEW
    path('agents/bluetooth/scan/', views.BluetoothScanView.as_view(), name='bluetooth_scan'),# NEW
    path('agents/secure-share/', views.SecureShareView.as_view(), name='secure_share'),      # NEW
    path('agents/sos/sync/', views.SOSSyncView.as_view(), name='sos_sync'),              # NEW
    path('agents/<uuid:agent_id>/', views.AgentDetailView.as_view(), name='agent_detail'),
    path('agents/<uuid:agent_id>/data/', views.AgentDataView.as_view(), name='agent_data'),  # NEW
    path('agents/<uuid:agent_id>/heartbeat/', views.AgentHeartbeatView.as_view(), name='agent_heartbeat'),  # NEW
    path('threats/<uuid:pk>/', views.ThreatDetailView.as_view(), name='threat_detail'),
    path('threats/<uuid:pk>/submit-to-blockchain/', views.ThreatSubmitToBlockchainView.as_view(), name='threat_submit_blockchain'),
    path('threats/<uuid:pk>/mark-false-positive/', views.ThreatMarkFalsePositiveView.as_view(), name='threat_mark_false_positive'),
    path('threats/<uuid:pk>/remediate/', views.RemediationUpdateView.as_view(), name='remediation_update'),
    path('threats/<uuid:pk>/risk-explanation/', views.RiskExplanationView.as_view(), name='risk_explanation'),
    path('threats/<uuid:pk>/score-breakdown/', views.ScoreBreakdownView.as_view(), name='score_breakdown'),  # NEW
    path('threats/<uuid:ioc_id>/annotations/', views.AnnotationView.as_view(), name='annotations'),
    path('ml/classify/', views.classify_single, name='classify_single'),
    path('ml/classify/result/<str:task_id>/', views.classify_result, name='classify_result'),
    path('ml/classify/bulk/', views.bulk_classify, name='bulk_classify'),
    path('cve/<str:cve_id>/', views.CVELookupView.as_view(), name='cve_lookup'),
    path('cve/kev-check/<str:cve_id>/', views.KEVCheckView.as_view(), name='kev_check'),
    # CVE Exploitation Prioritization (ml/ handover integration)
    path('cve-priority/metrics/', cve_priority_views.CVEPriorityMetricsView.as_view(), name='cve_priority_metrics'),
    path('cve-priority/sample/', cve_priority_views.CVEPrioritySampleView.as_view(), name='cve_priority_sample'),
    path('cve-priority/rank/', cve_priority_views.CVEPriorityRankView.as_view(), name='cve_priority_rank'),
    path('cve-priority/auto-scan/', cve_priority_views.CVEPriorityAutoScanView.as_view(), name='cve_priority_auto_scan'),
    path('cve-priority/auto-scan/csv/', cve_priority_views.CVEPriorityAutoScanCSVView.as_view(), name='cve_priority_auto_scan_csv'),
    # Remediation History & Intelligence
    path('threats/history/stats/', views.HistoryStatsView.as_view(), name='history_stats'),
    path('threats/history/', views.ThreatHistoryView.as_view(), name='threat_history'),
    path('threats/<uuid:pk>/historical_matches/', views.HistoricalMatchView.as_view(), name='historical_matches'),
    path('threats/<uuid:pk>/apply-past-solution/', views.ApplyPastSolutionView.as_view(), name='apply_past_solution'),
    # Autonomous Response Pipeline Logs
    path('threats/auto-response/', views.AutoResponseLogView.as_view(), name='auto_response_log'),
    path('threats/auto-response/<uuid:pk>/', views.AutoResponseDetailView.as_view(), name='auto_response_detail'),
]


