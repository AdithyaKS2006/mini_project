from django.urls import path
from .views import IntegrationListView, IntegrationConfigView, IntegrationTestView, IntegrationToggleView, GitHubWebhookView

urlpatterns = [
    path('', IntegrationListView.as_view()),
    path('github/webhook/', GitHubWebhookView.as_view()),
    path('<str:name>/', IntegrationConfigView.as_view()),
    path('<str:name>/test/', IntegrationTestView.as_view()),
    path('<str:name>/toggle/', IntegrationToggleView.as_view()),
]
