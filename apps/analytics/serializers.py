from rest_framework import serializers
from .models import AutoHuntResult, ThreatCampaign

class AutoHuntResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutoHuntResult
        fields = '__all__'

class ThreatCampaignSerializer(serializers.ModelSerializer):
    class Meta:
        model = ThreatCampaign
        fields = '__all__'
