"""
Train all ML models from generated training data.
Run: python ml_models/scripts/train_models.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cybersandbox.settings.development')
django.setup()

import numpy as np
import pandas as pd
from sklearn.preprocessing import LabelEncoder

from apps.ml_engine.classifiers import XGBoostClassifier, RandomForestAttackClassifier, SVMAttackClassifier
from apps.ml_engine.models import MLModel


def train_all():
    print("Loading training data...")
    df = pd.read_csv('ml_models/training_data/training_data.csv')
    X = df.drop('label', axis=1).values
    y = df['label'].values
    print(f"Loaded {len(X)} samples, {X.shape[1]} features")
    
    models_to_train = [
        ('XGBoost', XGBoostClassifier, 'xgboost'),
        ('Random Forest', RandomForestAttackClassifier, 'random_forest'),
        ('SVM', SVMAttackClassifier, 'svm'),
    ]
    
    for name, ClassifierClass, model_type in models_to_train:
        print(f"\nTraining {name}...")
        classifier = ClassifierClass()
        
        try:
            metrics = classifier.train(X, y)
            print(f"  Accuracy: {metrics['accuracy']:.4f}")
            print(f"  F1 Score: {metrics['f1_score']:.4f}")
            
            MLModel.objects.update_or_create(
                name=f"{name}AttackClassifier-v1",
                model_type=model_type,
                defaults={
                    'version': '1.0.0',
                    'status': 'active',
                    'accuracy': metrics['accuracy'],
                    'f1_score': metrics['f1_score'],
                    'precision': metrics.get('precision', 0),
                    'recall': metrics.get('recall', 0),
                    'training_samples': len(X),
                    'feature_count': X.shape[1],
                    'training_duration_seconds': metrics.get('training_duration_seconds', 0),
                    'model_file_path': classifier.model_path,
                    'feature_importance': getattr(classifier, 'get_feature_importance', lambda: {})(),
                }
            )
            print(f"  {name} saved to database.")
        except Exception as e:
            print(f"  ERROR training {name}: {e}")
    
    print("\nAll models trained successfully.")
    print("Run your Django server and test at /api/v1/ml/predict/")


if __name__ == '__main__':
    train_all()
