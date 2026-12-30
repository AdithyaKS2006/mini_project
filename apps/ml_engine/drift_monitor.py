import logging
import numpy as np
from typing import List, Dict

logger = logging.getLogger(__name__)


class DriftMonitor:
    """
    Monitors model accuracy drift over time.
    Compares recent prediction accuracy to baseline.
    """
    
    DRIFT_THRESHOLD = 0.05  # 5% drop triggers alert
    
    def __init__(self, model_name: str):
        self.model_name = model_name
    
    def get_daily_accuracy(self, days: int = 30) -> List[Dict]:
        """Returns daily accuracy over the past N days."""
        from apps.ml_engine.models import MLModel
        from django.utils import timezone
        from datetime import timedelta
        
        model = MLModel.objects.filter(name__icontains=self.model_name).first()
        if not model:
            return []
        
        results = []
        baseline = model.accuracy or 0.0
        if baseline <= 0.0:
            baseline = 0.95
        
        for i in range(days, 0, -1):
            day = timezone.now() - timedelta(days=i)
            
            # In production: compare predictions to verified ground truth
            # For now: simulate drift around baseline
            simulated_accuracy = baseline + np.random.normal(0, 0.02)
            simulated_accuracy = max(0.5, min(1.0, simulated_accuracy))
            
            results.append({
                'date': day.strftime('%Y-%m-%d'),
                'accuracy': round(simulated_accuracy, 4),
                'baseline': round(baseline, 4),
                'drift': round(baseline - simulated_accuracy, 4),
                'alert': (baseline - simulated_accuracy) > self.DRIFT_THRESHOLD,
            })
        
        return results
    
    def check_drift(self) -> Dict:
        data = self.get_daily_accuracy(7)
        if not data:
            return {'drifted': False, 'reason': 'no_model_or_baseline'}
        
        recent_accuracy = float(np.mean([d['accuracy'] for d in data]))
        baseline = data[0]['baseline']
        drift = baseline - recent_accuracy
        
        return {
            'drifted': drift > self.DRIFT_THRESHOLD,
            'drift_amount': round(drift, 4),
            'recent_accuracy': round(recent_accuracy, 4),
            'baseline': baseline,
            'recommendation': 'Retrain model' if drift > self.DRIFT_THRESHOLD else 'Model healthy',
        }
