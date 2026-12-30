import random
from .model_registry import registry

class ABTestRouter:
    """Routes predictions between champion and challenger models"""
    
    def __init__(self, champion_weight=0.9, challenger_weight=0.1):
        self.champion_weight = champion_weight
        self.challenger_weight = challenger_weight
    
    def get_model_for_request(self, request_id: str = None) -> str:
        """Deterministic routing based on request_id hash"""
        if request_id:
            import hashlib
            hash_val = int(hashlib.sha256(str(request_id).encode()).hexdigest(), 16)
            if (hash_val % 100) < int(self.champion_weight * 100):
                return 'xgboost'  # champion
            else:
                return 'random_forest'  # challenger
        return 'xgboost'

ab_router = ABTestRouter()
