from rest_framework import generics, views, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.utils import timezone
from .models import BlockchainTransaction, Evidence, NFTCertificate
from .serializers import BlockchainTransactionSerializer, EvidenceSerializer
from .tasks import submit_blockchain_tx
from .web3_utils import mint_nft_certificate
from apps.core.audit import log_action
import uuid
import hashlib
import base64
from django.conf import settings
from django.core.files.base import ContentFile
from django.http import HttpResponse
from cryptography.fernet import Fernet
from rest_framework.parsers import MultiPartParser, FormParser

FERNET_KEY = base64.urlsafe_b64encode(hashlib.sha256(settings.SECRET_KEY.encode()).digest())

class BlockchainTXListView(generics.ListAPIView):
    serializer_class = BlockchainTransactionSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        qs = BlockchainTransaction.objects.select_related('related_ioc').order_by('-created_at')
        user_org = getattr(self.request.user, 'organization', None)
        if user_org:
            qs = qs.filter(related_ioc__organization=user_org)
        action = self.request.query_params.get('action_type')
        tx_status = self.request.query_params.get('status')
        if action: qs = qs.filter(action_type=action)
        if tx_status: qs = qs.filter(status=tx_status)
        return qs

class BlockchainTXDetailView(generics.RetrieveAPIView):
    serializer_class = BlockchainTransactionSerializer
    permission_classes = [IsAuthenticated]
    queryset = BlockchainTransaction.objects.all()
    lookup_field = 'tx_hash'

from rest_framework import viewsets
from rest_framework.decorators import action

class EvidenceViewSet(viewsets.ModelViewSet):
    serializer_class = EvidenceSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        qs = Evidence.objects.all().order_by('-created_at')
        user_org = getattr(self.request.user, 'organization', None)
        if user_org:
            return qs.filter(incident__organization=user_org)
        return qs.filter(custodian=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(custodian=self.request.user)
    
    @action(detail=False, methods=['post'])
    def anchor(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        evidence = serializer.save(custodian=request.user)
        
        tx = BlockchainTransaction.objects.create(
            tx_hash=f"0x{uuid.uuid4().hex}",
            action_type='anchorEvidence',
            from_address=f"0x{request.user.id.hex[:40]}",
            status='pending',
            payload={"evidence_id": str(evidence.id), "hash": evidence.file_hash_sha256}
        )
        evidence.tx_hash = tx.tx_hash
        evidence.save()
        log_action(
            user=request.user,
            action_type='evidence_anchor',
            resource_type='evidence',
            resource_id=str(evidence.id),
            payload={
                'filename': evidence.filename,
                'hash': evidence.file_hash_sha256[:16],
            },
            request=request,
        )
        submit_blockchain_tx.delay(tx.id)
        return Response(EvidenceSerializer(evidence).data, status=status.HTTP_201_CREATED)
        
    @action(detail=True, methods=['post'])
    def verify(self, request, pk=None):
        evidence = self.get_object()
        client_hash = request.data.get('hash')
        if client_hash == evidence.file_hash_sha256:
            evidence.status = 'verified'
            evidence.save()
            return Response({"status": "VERIFIED"})
        return Response({"status": "FAILED"}, status=status.HTTP_400_BAD_REQUEST)
    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def upload(self, request):
        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({"error": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)
        
        file_data = file_obj.read()
        file_hash = hashlib.sha256(file_data).hexdigest()
        
        # Encrypt
        f = Fernet(FERNET_KEY)
        encrypted_data = f.encrypt(file_data)
        
        evidence = Evidence.objects.create(
            filename=file_obj.name,
            file_hash_sha256=file_hash,
            file_size_bytes=len(file_data),
            evidence_type=request.data.get('evidence_type', 'General'),
            custodian=request.user
        )
        evidence.file.save(f"{evidence.id}.enc", ContentFile(encrypted_data))
        
        # Anchor
        tx = BlockchainTransaction.objects.create(
            tx_hash=f"0x{uuid.uuid4().hex}",
            action_type='anchorEvidence',
            from_address=f"0x{request.user.id.hex[:40]}",
            status='pending',
            payload={"evidence_id": str(evidence.id), "hash": file_hash}
        )
        evidence.tx_hash = tx.tx_hash
        evidence.save()
        
        submit_blockchain_tx.delay(tx.id)
        return Response(EvidenceSerializer(evidence).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        evidence = self.get_object()
        if not evidence.file:
            return Response({"error": "File not found"}, status=status.HTTP_404_NOT_FOUND)
            
        f = Fernet(FERNET_KEY)
        encrypted_data = evidence.file.read()
        try:
            decrypted_data = f.decrypt(encrypted_data)
        except Exception:
            return Response({"error": "Decryption failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
        log_action(
            user=request.user,
            action_type='evidence_download',
            resource_type='evidence',
            resource_id=str(evidence.id),
            payload={'filename': evidence.filename},
            request=request,
        )
        response = HttpResponse(decrypted_data, content_type='application/octet-stream')
        response['Content-Disposition'] = f'attachment; filename="{evidence.filename}"'
        return response

class BlockchainStatsView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user_org = getattr(request.user, 'organization', None)
        qs = BlockchainTransaction.objects.filter(related_ioc__organization=user_org) if user_org else BlockchainTransaction.objects.filter(related_ioc__isnull=True)
        return Response({
            "total_txs": qs.count(),
            "verified_iocs": Evidence.objects.filter(status='verified').count(),
            "gas_price": 45
        })

class BlockchainReputationView(views.APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        return Response({
            "reputation_score": user.reputation_score,
            "rank": "Cyber Expert", # Mock
            "recent_awards": [
                {"reason": "ioc_submission", "amount": 10, "date": timezone.now().strftime("%Y-%m-%d")}
            ]
        })

class MintNFTCertificateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user_id = request.data.get('user_id')
        cert_type = request.data.get('type', 'Threat Analyst L1')
        score = request.data.get('score', 100.0)

        target_user = request.user
        if user_id:
            from apps.users.models import User
            try:
                target_user = User.objects.get(id=user_id)
            except User.DoesNotExist:
                return Response({'error': 'User not found'}, status=404)
        
        metadata_uri = f"https://api.cybersandbox.io/metadata/{uuid.uuid4().hex}"
        wallet = getattr(target_user, 'wallet_address', f"0x{uuid.uuid4().hex[:40]}")
        
        result = mint_nft_certificate(wallet, metadata_uri)
        
        cert = NFTCertificate.objects.create(
            user=target_user,
            certificate_type=cert_type,
            score=score,
            tx_hash=result.get('tx_hash', ''),
            token_id=str(result.get('token_id', '')),
            metadata_uri=metadata_uri
        )

        return Response({
            'message': 'Certificate minted successfully',
            'certificate_id': str(cert.id),
            'tx_hash': cert.tx_hash,
            'token_id': cert.token_id,
            'metadata_uri': cert.metadata_uri
        }, status=201)

class VerifyNFTCertificateView(views.APIView):
    permission_classes = []

    def get(self, request, token_id):
        try:
            cert = NFTCertificate.objects.get(token_id=token_id)
            return Response({
                'valid': True,
                'user': cert.user.username,
                'type': cert.certificate_type,
                'score': cert.score,
                'issued_at': cert.created_at,
                'tx_hash': cert.tx_hash,
                'metadata_uri': cert.metadata_uri
            })
        except NFTCertificate.DoesNotExist:
            return Response({'valid': False, 'error': 'Certificate not found or invalid token ID'}, status=404)

class UserCertificatesView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        certs = NFTCertificate.objects.filter(user=request.user).values(
            'id', 'certificate_type', 'score', 'tx_hash', 'token_id', 'metadata_uri', 'created_at'
        )
        return Response(list(certs))

from rest_framework.views import APIView
from django.http import HttpResponse
from .certificate import generate_evidence_certificate

class EvidenceCertificateView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, evidence_id):
        user_org = getattr(request.user, 'organization', None)
        evidence = Evidence.objects.filter(
            id=evidence_id,
            custodian__organization=user_org
        ).select_related('custodian', 'complaint').first()
        
        if not evidence:
            return Response({'error': 'Evidence not found'}, status=404)
        
        pdf_bytes = generate_evidence_certificate(evidence)
        
        filename = (
            f'evidence_certificate_'
            f'{evidence.case_number}_'
            f'{evidence.filename[:20]}.pdf'
        )
        
        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = (
            f'attachment; filename="{filename}"'
        )
        return response

class EvidenceVerifyPublicView(APIView):
    """
    Public endpoint — anyone with the QR code can verify.
    No authentication required by design.
    Used by courts, lawyers, defense counsel.
    """
    permission_classes = [AllowAny]
    
    def get(self, request, evidence_id):
        submitted_hash = request.query_params.get('hash', '')
        
        evidence = Evidence.objects.filter(id=evidence_id).first()
        
        if not evidence:
            return Response({
                'verified': False,
                'error': 'Evidence record not found',
            }, status=404)
        
        hash_matches = (evidence.file_hash_sha256 == submitted_hash)
        
        return Response({
            'verified': hash_matches,
            'evidence_id': str(evidence.id),
            'case_number': evidence.case_number,
            'evidence_category': evidence.get_evidence_category_display(),
            'filename': evidence.filename,
            'file_size_bytes': evidence.file_size_bytes,
            'sha256_on_record': evidence.file_hash_sha256,
            'sha256_submitted': submitted_hash,
            'hash_matches': hash_matches,
            'collected_at': evidence.created_at.isoformat(),
            'blockchain_tx': evidence.tx_hash or 'Pending',
            'custodian_name': evidence.custodian.get_full_name(),
            'legal_note': (
                'This verification is admissible under Section 65B '
                'of the Indian Evidence Act, 1872.'
                if hash_matches else
                'WARNING: Hash mismatch. This file may have been tampered with.'
            ),
        })


