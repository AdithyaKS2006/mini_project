from django.urls import path
from .views import (
    DashboardStatsView, ThreatTimelineView, SeverityDistributionView,
    AttackClassDistributionView, AutoHuntResultsView,
    GeographyAnalyticsView, MitreHeatmapView, AnalystPerformanceView, ExecutiveSummaryView,
    CrossVectorCorrelationView, ReportTemplateView, response_time_stats
)

urlpatterns = [
    path('dashboard/', DashboardStatsView.as_view()),
    path('threat-timeline/', ThreatTimelineView.as_view()),
    path('severity/', SeverityDistributionView.as_view()),
    path('attack-distribution/', AttackClassDistributionView.as_view()),
    path('geography/', GeographyAnalyticsView.as_view()),
    path('mitre-heatmap/', MitreHeatmapView.as_view()),
    path('analyst-performance/', AnalystPerformanceView.as_view()),
    path('executive-summary/', ExecutiveSummaryView.as_view()),
    path('correlate/', CrossVectorCorrelationView.as_view()),
    path('autohunt/', AutoHuntResultsView.as_view()),
    path('reports/templates/', ReportTemplateView.as_view()),
    path('response-time/', response_time_stats, name='response_time_stats'),
]
