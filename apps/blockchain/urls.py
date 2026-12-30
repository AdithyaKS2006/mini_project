from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    BlockchainTXListView, BlockchainTXDetailView,
    BlockchainStatsView, BlockchainReputationView, EvidenceViewSet,
    MintNFTCertificateView, VerifyNFTCertificateView, UserCertificatesView,
    EvidenceCertificateView
)

router = DefaultRouter()
router.register(r'evidence', EvidenceViewSet, basename='evidence')

urlpatterns = [
    path('', include(router.urls)),
    path('transactions/', BlockchainTXListView.as_view()),
    path('transactions/<str:tx_hash>/', BlockchainTXDetailView.as_view()),

    path('stats/', BlockchainStatsView.as_view()),
    path('reputation/', BlockchainReputationView.as_view()),
    path('certificate/mint/', MintNFTCertificateView.as_view()),
    path('certificate/verify/<str:token_id>/', VerifyNFTCertificateView.as_view()),
    path('certificate/mine/', UserCertificatesView.as_view()),
    path('evidence/<uuid:evidence_id>/certificate/', EvidenceCertificateView.as_view(), name='evidence_certificate'),
]
