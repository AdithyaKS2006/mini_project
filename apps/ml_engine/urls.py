from django.urls import path
from .views import (
    ModelListView, ModelDetailView, ModelDriftView, RetrainView,
    ModelCompareView, NLQParseView, ThreatScoringConfigView,
    AutoHuntResultsView, AutoHuntConfigView, ManualTriggerView
)

urlpatterns = [
    path('models/', ModelListView.as_view()),
    path('models/compare/', ModelCompareView.as_view()),
    path('models/<uuid:pk>/', ModelDetailView.as_view()),
    path('models/<uuid:pk>/drift/', ModelDriftView.as_view()),
    path('models/<uuid:pk>/retrain/', RetrainView.as_view()),
    path('nlq/parse/', NLQParseView.as_view()),
    path('scoring/config/', ThreatScoringConfigView.as_view()),
    path('autohunt/results/', AutoHuntResultsView.as_view()),
    path('autohunt/config/', AutoHuntConfigView.as_view()),
    path('autohunt/trigger/', ManualTriggerView.as_view()),
]
