from rest_framework import serializers
from .models import IntegrationConfig

class IntegrationConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = IntegrationConfig
        fields = '__all__'
        extra_kwargs = {
            'config': {'write_only': True}
        }
