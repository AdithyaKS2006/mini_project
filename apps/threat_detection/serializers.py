from rest_framework import serializers
from django.core.validators import RegexValidator
from .models import ThreatIndicator, ThreatAnnotation, Campaign, AssetProfile


class AssetProfileSerializer(serializers.ModelSerializer):
    business_criticality_display = serializers.CharField(
        source='get_business_criticality_display', read_only=True
    )
    data_sensitivity_display = serializers.CharField(
        source='get_data_sensitivity_display', read_only=True
    )
    environment_display = serializers.CharField(
        source='get_environment_display', read_only=True
    )
    threat_count = serializers.SerializerMethodField()

    class Meta:
        model = AssetProfile
        fields = '__all__'

    def get_threat_count(self, obj):
        return obj.threats.exclude(status='false_positive').count()


class ThreatIndicatorSerializer(serializers.ModelSerializer):
    value = serializers.CharField(
        max_length=500,
        validators=[
            RegexValidator(
                regex=r'^[a-zA-Z0-9.\-_:/\[\]@!#$%^&*()+={}|\\<>?,~`\s]+$',
                message='Invalid characters in IoC value'
            )
        ]
    )
    sla_label = serializers.SerializerMethodField()
    sla_color = serializers.SerializerMethodField()
    asset_name = serializers.CharField(source='linked_asset.name', read_only=True, default=None)
    submitted_by = serializers.SerializerMethodField()

    class Meta:
        model = ThreatIndicator
        fields = '__all__'

    def get_sla_label(self, obj):
        h = obj.remediation_sla_hours or 72
        return f'{h}h' if h < 24 else f'{h // 24}d'

    def get_sla_color(self, obj):
        h = obj.remediation_sla_hours or 72
        if h <= 4: return 'critical'
        elif h <= 24: return 'high'
        elif h <= 72: return 'medium'
        return 'low'

    def get_submitted_by(self, obj):
        if obj.submitted_by:
            return {
                'id': str(obj.submitted_by.id),
                'username': obj.submitted_by.username,
                'full_name': obj.submitted_by.get_full_name() or obj.submitted_by.username,
            }
        return None

class ThreatAnnotationSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.username', read_only=True)
    
    class Meta:
        model = ThreatAnnotation
        fields = '__all__'
        read_only_fields = ['author', 'ioc']

class CampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Campaign
        fields = '__all__'


from .models import ThreatRemediationHistory

class ThreatRemediationHistorySerializer(serializers.ModelSerializer):
    resolved_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ThreatRemediationHistory
        fields = '__all__'

    def get_resolved_by_name(self, obj):
        if obj.resolved_by:
            return obj.resolved_by.get_full_name() or obj.resolved_by.username
        return "AI Auto-Hunt Engine"

