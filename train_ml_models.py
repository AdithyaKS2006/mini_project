import os
import sys
import numpy as np

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings')
import django
django.setup()

from apps.ml_engine.lgbm_classifier import LightGBMThreatClassifier, IsolationForestAnomalyDetector, ATTACK_CLASSES
from apps.ml_engine.feature_extractor import FeatureExtractor

def generate_synthetic_data(num_samples=1000):
    np.random.seed(42)
    num_features = len(FeatureExtractor.FEATURE_NAMES)
    X = np.random.rand(num_samples, num_features)
    
    # Generate labels
    y = np.random.choice(ATTACK_CLASSES, size=num_samples)
    
    # Add some basic structure so the model can learn something trivial
    for i, cls in enumerate(ATTACK_CLASSES):
        mask = (y == cls)
        # Shift the mean of the features slightly based on the class index
        X[mask] += i * 0.1
        
    return X, y

def train_models():
    print("Generating synthetic data for ML models...")
    X, y = generate_synthetic_data(5000)
    
    print("Training LightGBMThreatClassifier...")
    lgbm = LightGBMThreatClassifier()
    lgbm_results = lgbm.train(X, y)
    print("LightGBM Results:", lgbm_results)
    
    print("\nTraining IsolationForestAnomalyDetector...")
    iso = IsolationForestAnomalyDetector()
    iso_results = iso.train(X)
    print("Isolation Forest Results:", iso_results)
    
    print("\nML Models finalized and saved!")

if __name__ == '__main__':
    train_models()
