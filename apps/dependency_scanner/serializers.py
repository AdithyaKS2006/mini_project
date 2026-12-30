from rest_framework import serializers
from .models import ScanSession, PackageRisk


class PackageRiskSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageRisk
        fields = [
            'id', 'package_name', 'version', 'ecosystem',
            'risk_score', 'severity', 'flags', 'cves', 'cve_details',
            'typosquat_score', 'typosquat_of', 'name_entropy',
            'safe_alternative', 'ai_summary', 'created_at',
        ]


class ScanSessionSerializer(serializers.ModelSerializer):
    package_risks = PackageRiskSerializer(many=True, read_only=True)
    duration_seconds = serializers.SerializerMethodField()

    class Meta:
        model = ScanSession
        fields = [
            'id', 'filename', 'ecosystem', 'status',
            'total_packages', 'critical_count', 'high_count',
            'medium_count', 'low_count', 'created_at', 'completed_at',
            'duration_seconds', 'package_risks',
        ]

    def get_duration_seconds(self, obj):
        if obj.completed_at and obj.created_at:
            return round((obj.completed_at - obj.created_at).total_seconds(), 1)
        return None


class ScanSessionListSerializer(serializers.ModelSerializer):
    """Lightweight list serializer without nested package risks."""
    class Meta:
        model = ScanSession
        fields = [
            'id', 'filename', 'ecosystem', 'status',
            'total_packages', 'critical_count', 'high_count',
            'medium_count', 'low_count', 'created_at', 'completed_at',
        ]
