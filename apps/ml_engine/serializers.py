from rest_framework import serializers
from .models import MLModel, MLPrediction, ThreatScoringConfig, AutoHuntConfig
from apps.analytics.models import AutoHuntResult

class MLModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = MLModel
        fields = '__all__'

class MLPredictionSerializer(serializers.ModelSerializer):
    class Meta:
        model = MLPrediction
        fields = '__all__'

class ThreatScoringConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = ThreatScoringConfig
        fields = '__all__'

class AutoHuntConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutoHuntConfig
        fields = '__all__'

class AutoHuntResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutoHuntResult
        fields = '__all__'
