import threading
import logging
import os
from typing import Optional, Dict
from django.conf import settings

logger = logging.getLogger(__name__)

class ModelRegistry:
    """
    Thread-safe singleton registry for all ML models.
    Models are loaded once at startup and cached in memory.
    """
    _instance = None
    _lock = threading.Lock()
    _models: Dict = {}
    _loaded = False
    
    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
        return cls._instance
    
    def load_all(self):
        """Load all models at startup. Call from apps/ml_engine/apps.py ready()"""
        if self._loaded:
            return
        with self._lock:
            if self._loaded:
                return
            logger.info("Loading ML models into registry...")
            
            model_configs = [
                ('xgboost', 'XGBoostClassifier', 'xgboost_v1.pkl'),
                ('random_forest', 'RandomForestAttackClassifier', 'random_forest_v1.pkl'),
                ('svm', 'SVMAttackClassifier', 'svm_v1.pkl'),
            ]
            
            for key, class_name, filename in model_configs:
                model_path = os.path.join(settings.ML_MODELS_DIR, filename)
                if os.path.exists(model_path):
                    try:
                        module = __import__(
                            'apps.ml_engine.classifiers',
                            fromlist=[class_name]
                        )
                        cls_obj = getattr(module, class_name)
                        self._models[key] = cls_obj(model_path=model_path)
                        logger.info(f"Loaded {key} model from {model_path}")
                    except Exception as e:
                        logger.error(f"Failed to load {key} model: {e}")
                else:
                    logger.warning(f"Model file not found: {model_path}. Run train_models.py first.")
            
            self._loaded = True
            logger.info(f"ML Registry loaded: {list(self._models.keys())}")
    
    def get(self, model_key: str):
        if not self._loaded:
            self.load_all()
        model = self._models.get(model_key)
        if model is None:
            raise ValueError(f"Model '{model_key}' not in registry. Available: {list(self._models.keys())}")
        return model
    
    def get_ensemble(self):
        if not self._loaded:
            self.load_all()
        return self._models
    
    def is_available(self, model_key: str) -> bool:
        return model_key in self._models
    
    def get_stats(self) -> Dict:
        return {
            key: {
                'loaded': True,
                'model_path': getattr(model, 'model_path', 'unknown'),
            }
            for key, model in self._models.items()
        }

# Global instance
registry = ModelRegistry()
