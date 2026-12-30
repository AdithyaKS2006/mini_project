"""
ML Classifiers: XGBoost, Random Forest, SVM
Each classifier handles attack classification independently.
"""
import os
import time
import logging
import numpy as np
import joblib
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

from sklearn.ensemble import RandomForestClassifier, VotingClassifier
from sklearn.svm import SVC
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.metrics import (
    accuracy_score, f1_score, precision_score, recall_score,
    roc_auc_score, classification_report, confusion_matrix
)
from sklearn.utils.class_weight import compute_class_weight
from sklearn.pipeline import Pipeline
import xgboost as xgb
from django.conf import settings
from apps.ml_engine.model_registry import registry

logger = logging.getLogger(__name__)

ATTACK_CLASSES = [
    'Clean/Legitimate', 'Phishing/Vishing', 'DDoS Attack', 'Unauthorized Access',
    'Data Breach', 'Malware Distribution', 'Sextortion/Extortion',
    'Ransomware/Investment Scam', 'UPI/Payment Fraud'
]

CLASS_WEIGHTS = {
    'Clean/Legitimate': 1.0,
    'Phishing/Vishing': 2.5,
    'DDoS Attack': 2.0,
    'Unauthorized Access': 2.0,
    'Data Breach': 3.0,
    'Malware Distribution': 3.0,
    'Sextortion/Extortion': 3.5,
    'Ransomware/Investment Scam': 4.0,
    'UPI/Payment Fraud': 2.5,
}


class XGBoostClassifier:
    """
    XGBoost-based attack classifier.
    Best for: high-accuracy classification with imbalanced datasets.
    Uses scale_pos_weight and sample_weight to handle class imbalance.
    """
    
    MODEL_NAME = 'XGBoostAttackClassifier'
    
    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.scaler = StandardScaler()
        self.label_encoder = LabelEncoder()
        self.label_encoder.classes_ = np.array(ATTACK_CLASSES)
        self.model_path = model_path or os.path.join(settings.ML_MODELS_DIR, 'xgboost_v1.pkl')
        self.feature_names = None
        
        if os.path.exists(self.model_path):
            self.load()
        else:
            self._init_model()
    
    def _init_model(self):
        self.model = xgb.XGBClassifier(
            n_estimators=300,
            max_depth=8,
            learning_rate=0.05,
            subsample=0.8,
            colsample_bytree=0.8,
            min_child_weight=3,
            gamma=0.1,
            reg_alpha=0.05,
            reg_lambda=1.0,
            use_label_encoder=False,
            eval_metric='mlogloss',
            num_class=len(ATTACK_CLASSES),
            objective='multi:softprob',
            random_state=42,
            n_jobs=-1,
            verbosity=0,
        )
    
    def train(self, X: np.ndarray, y: np.ndarray) -> Dict[str, float]:
        logger.info(f"Training XGBoost on {len(X)} samples, {X.shape[1]} features")
        start_time = time.time()
        
        # Encode labels
        y_encoded = self.label_encoder.transform(y)
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Compute sample weights for class imbalance
        sample_weights = np.array([CLASS_WEIGHTS.get(label, 1.0) for label in y])
        
        # Train/val split preserving class distribution
        X_train, X_val, y_train, y_val, w_train, _ = train_test_split(
            X_scaled, y_encoded, sample_weights,
            test_size=0.2, random_state=42, stratify=y_encoded
        )
        
        # Fit with early stopping on validation set
        eval_set = [(X_val, y_val)]
        self.model.fit(
            X_train, y_train,
            sample_weight=w_train,
            eval_set=eval_set,
            verbose=False,
        )
        
        # Evaluate
        y_pred = self.model.predict(X_val)
        metrics = self._compute_metrics(y_val, y_pred, time.time() - start_time)
        
        # Save model
        Path(settings.ML_MODELS_DIR).mkdir(parents=True, exist_ok=True)
        self.save()
        
        logger.info(f"XGBoost training complete. Accuracy: {metrics['accuracy']:.4f}")
        return metrics
    
    def predict(self, X: np.ndarray) -> Dict[str, Any]:
        if self.model is None:
            raise ValueError("Model not trained. Call train() first or load a saved model.")
        
        start = time.time()
        X_scaled = self.scaler.transform(X)
        
        proba = self.model.predict_proba(X_scaled)[0]
        predicted_idx = np.argmax(proba)
        predicted_class = self.label_encoder.classes_[predicted_idx]
        confidence = float(proba[predicted_idx])
        
        class_probabilities = {
            cls: float(p)
            for cls, p in zip(self.label_encoder.classes_, proba)
        }
        
        result = {
            'predicted_class': predicted_class,
            'confidence': confidence,
            'class_probabilities': class_probabilities,
            'processing_time_ms': (time.time() - start) * 1000,
            'model_name': self.MODEL_NAME,
        }
        
        try:
            import shap
            from apps.ml_engine.feature_extractor import FeatureExtractor
            explainer = shap.TreeExplainer(self.model)
            shap_values = explainer.shap_values(X_scaled)
            
            if isinstance(shap_values, list):
                class_shap = shap_values[predicted_idx][0]
            elif hasattr(shap_values, 'shape') and len(shap_values.shape) == 3:
                class_shap = shap_values[0, :, predicted_idx]
            else:
                class_shap = shap_values[0]
            
            feature_names = FeatureExtractor.FEATURE_NAMES
            shap_items = []
            for name, val in zip(feature_names, class_shap):
                try:
                    v = float(val)
                    shap_items.append({'feature': name, 'impact': v, 'direction': 'increases' if v > 0 else 'decreases', 'abs_impact': abs(v)})
                except (ValueError, TypeError):
                    pass
            
            top_features = sorted(shap_items, key=lambda x: x['abs_impact'], reverse=True)[:5]
            for item in top_features:
                del item['abs_impact']
                
            result['shap_explanation'] = top_features
        except Exception as e:
            logger.debug(f"SHAP explanation skipped: {e}")
            result['shap_explanation'] = []
        
        return result
    
    def predict_batch(self, X: np.ndarray) -> List[Dict[str, Any]]:
        X_scaled = self.scaler.transform(X)
        probas = self.model.predict_proba(X_scaled)
        results = []
        for proba in probas:
            idx = np.argmax(proba)
            results.append({
                'predicted_class': self.label_encoder.classes_[idx],
                'confidence': float(proba[idx]),
                'class_probabilities': {
                    cls: float(p)
                    for cls, p in zip(self.label_encoder.classes_, proba)
                },
            })
        return results
    
    def get_feature_importance(self) -> Dict[str, float]:
        if self.model is None:
            return {}
        from apps.ml_engine.feature_extractor import FeatureExtractor
        feature_names = FeatureExtractor.FEATURE_NAMES
        importances = self.model.feature_importances_
        return {
            name: float(imp)
            for name, imp in zip(feature_names, importances)
        }
    
    def save(self):
        joblib.dump({
            'model': self.model,
            'scaler': self.scaler,
            'label_encoder': self.label_encoder,
        }, self.model_path)
        logger.info(f"XGBoost model saved to {self.model_path}")
    
    def load(self):
        data = joblib.load(self.model_path)
        self.model = data['model']
        self.scaler = data['scaler']
        self.label_encoder = data['label_encoder']
        logger.info(f"XGBoost model loaded from {self.model_path}")
    
    def _compute_metrics(self, y_true, y_pred, duration) -> Dict[str, float]:
        return {
            'accuracy': float(accuracy_score(y_true, y_pred)),
            'f1_score': float(f1_score(y_true, y_pred, average='weighted', zero_division=0)),
            'precision': float(precision_score(y_true, y_pred, average='weighted', zero_division=0)),
            'recall': float(recall_score(y_true, y_pred, average='weighted', zero_division=0)),
            'training_duration_seconds': duration,
            'classification_report': classification_report(y_true, y_pred, target_names=ATTACK_CLASSES, zero_division=0),
        }


class RandomForestAttackClassifier:
    """
    Random Forest classifier for attack detection.
    Best for: general attack patterns and anomaly detection.
    Good baseline model with strong interpretability.
    """
    
    MODEL_NAME = 'RandomForestAttackClassifier'
    
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or os.path.join(settings.ML_MODELS_DIR, 'random_forest_v1.pkl')
        self.label_encoder = LabelEncoder()
        self.label_encoder.classes_ = np.array(ATTACK_CLASSES)
        
        if os.path.exists(self.model_path):
            self.load()
        else:
            self._init_model()
    
    def _init_model(self):
        self.pipeline = Pipeline([
            ('scaler', StandardScaler()),
            ('classifier', RandomForestClassifier(
                n_estimators=500,
                max_depth=20,
                min_samples_split=5,
                min_samples_leaf=2,
                max_features='sqrt',
                class_weight='balanced',  # handles imbalanced data
                bootstrap=True,
                oob_score=True,
                random_state=42,
                n_jobs=-1,
            ))
        ])
    
    def train(self, X: np.ndarray, y: np.ndarray) -> Dict[str, float]:
        logger.info(f"Training Random Forest on {len(X)} samples")
        start = time.time()
        
        y_encoded = self.label_encoder.transform(y)
        X_train, X_val, y_train, y_val = train_test_split(
            X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
        )
        
        self.pipeline.fit(X_train, y_train)
        y_pred = self.pipeline.predict(X_val)
        
        metrics = self._compute_metrics(y_val, y_pred, time.time() - start)
        
        # OOB score
        rf = self.pipeline.named_steps['classifier']
        metrics['oob_score'] = float(rf.oob_score_) if hasattr(rf, 'oob_score_') else 0.0
        
        self.save()
        return metrics
    
    def predict(self, X: np.ndarray) -> Dict[str, Any]:
        start = time.time()
        proba = self.pipeline.predict_proba(X)[0]
        idx = np.argmax(proba)
        
        return {
            'predicted_class': self.label_encoder.classes_[idx],
            'confidence': float(proba[idx]),
            'class_probabilities': {
                cls: float(p)
                for cls, p in zip(self.label_encoder.classes_, proba)
            },
            'processing_time_ms': (time.time() - start) * 1000,
            'model_name': self.MODEL_NAME,
        }
    
    def get_feature_importance(self) -> Dict[str, float]:
        from apps.ml_engine.feature_extractor import FeatureExtractor
        rf = self.pipeline.named_steps['classifier']
        names = FeatureExtractor.FEATURE_NAMES
        return {name: float(imp) for name, imp in zip(names, rf.feature_importances_)}
    
    def save(self):
        from pathlib import Path
        Path(self.model_path).parent.mkdir(parents=True, exist_ok=True)
        joblib.dump({'pipeline': self.pipeline, 'label_encoder': self.label_encoder}, self.model_path)
    
    def load(self):
        data = joblib.load(self.model_path)
        self.pipeline = data['pipeline']
        self.label_encoder = data['label_encoder']
    
    def _compute_metrics(self, y_true, y_pred, duration) -> Dict[str, float]:
        return {
            'accuracy': float(accuracy_score(y_true, y_pred)),
            'f1_score': float(f1_score(y_true, y_pred, average='weighted', zero_division=0)),
            'precision': float(precision_score(y_true, y_pred, average='weighted', zero_division=0)),
            'recall': float(recall_score(y_true, y_pred, average='weighted', zero_division=0)),
            'training_duration_seconds': duration,
        }


class SVMAttackClassifier:
    """
    SVM classifier for attack detection.
    Best for: Brute Force detection (clear margin in login feature space)
    and high-dimensional anomaly separation.
    """
    
    MODEL_NAME = 'SVMAttackClassifier'
    
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or os.path.join(settings.ML_MODELS_DIR, 'svm_v1.pkl')
        self.label_encoder = LabelEncoder()
        self.label_encoder.classes_ = np.array(ATTACK_CLASSES)
        
        if os.path.exists(self.model_path):
            self.load()
        else:
            self._init_model()
    
    def _init_model(self):
        self.pipeline = Pipeline([
            ('scaler', StandardScaler()),
            ('classifier', SVC(
                kernel='rbf',
                C=10.0,
                gamma='scale',
                class_weight='balanced',
                probability=True,    # needed for predict_proba
                random_state=42,
                cache_size=2000,
                decision_function_shape='ovr',
            ))
        ])
    
    def train(self, X: np.ndarray, y: np.ndarray) -> Dict[str, float]:
        logger.info(f"Training SVM on {len(X)} samples (may take a while)")
        start = time.time()
        
        y_encoded = self.label_encoder.transform(y)
        X_train, X_val, y_train, y_val = train_test_split(
            X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
        )
        
        # SVM is slow on large datasets — subsample if needed
        if len(X_train) > 50000:
            indices = np.random.choice(len(X_train), 50000, replace=False)
            X_train, y_train = X_train[indices], y_train[indices]
            logger.warning("SVM: subsampled to 50K training samples for performance")
        
        self.pipeline.fit(X_train, y_train)
        y_pred = self.pipeline.predict(X_val)
        
        metrics = self._compute_metrics(y_val, y_pred, time.time() - start)
        self.save()
        return metrics
    
    def predict(self, X: np.ndarray) -> Dict[str, Any]:
        start = time.time()
        proba = self.pipeline.predict_proba(X)[0]
        idx = np.argmax(proba)
        
        return {
            'predicted_class': self.label_encoder.classes_[idx],
            'confidence': float(proba[idx]),
            'class_probabilities': {
                cls: float(p)
                for cls, p in zip(self.label_encoder.classes_, proba)
            },
            'processing_time_ms': (time.time() - start) * 1000,
            'model_name': self.MODEL_NAME,
        }
    
    def save(self):
        from pathlib import Path
        Path(self.model_path).parent.mkdir(parents=True, exist_ok=True)
        joblib.dump({'pipeline': self.pipeline, 'label_encoder': self.label_encoder}, self.model_path)
    
    def load(self):
        data = joblib.load(self.model_path)
        self.pipeline = data['pipeline']
        self.label_encoder = data['label_encoder']
    
    def _compute_metrics(self, y_true, y_pred, duration) -> Dict[str, float]:
        return {
            'accuracy': float(accuracy_score(y_true, y_pred)),
            'f1_score': float(f1_score(y_true, y_pred, average='weighted', zero_division=0)),
            'training_duration_seconds': duration,
        }


class EnsembleClassifier:
    """
    Ensemble of XGBoost + Random Forest + SVM.
    Uses soft voting (average of class probabilities).
    XGBoost gets highest weight (0.5) due to best overall performance.
    
    Important: Models are loaded once by the singleton ModelRegistry,
    not on every request. Do not instantiate individual classifiers here.
    """
    
    MODEL_NAME = 'EnsembleAttackClassifier'
    WEIGHTS = {'xgboost': 0.5, 'random_forest': 0.3, 'svm': 0.2}
    
    def __init__(self):
        self.label_encoder = LabelEncoder()
        self.label_encoder.classes_ = np.array(ATTACK_CLASSES)
    
    def _fallback_prediction(self, X: np.ndarray) -> Dict[str, Any]:
        """Return a uniform fallback when no models are available."""
        return {
            'predicted_class': 'Unknown',
            'confidence': 0.0,
            'class_probabilities': {cls: 1.0 / len(ATTACK_CLASSES) for cls in ATTACK_CLASSES},
            'error': 'No models loaded',
            'model_name': self.MODEL_NAME,
            'models_used': [],
        }
    
    def predict(self, X: np.ndarray) -> Dict[str, Any]:
        """Soft-voting ensemble prediction using registry-cached models."""
        start = time.time()
        
        from apps.ml_engine.model_registry import registry
        models = registry.get_ensemble()
        if not models:
            return self._fallback_prediction(X)
        
        results = {}
        for model_name, model in models.items():
            try:
                results[model_name] = model.predict(X)
            except Exception as e:
                logger.warning(f"{model_name} prediction failed: {e}")
        
        if not results:
            return self._fallback_prediction(X)
        
        # Weighted average of class probabilities
        combined_proba = {cls: 0.0 for cls in ATTACK_CLASSES}
        total_weight = 0.0
        
        for model_name, result in results.items():
            weight = self.WEIGHTS.get(model_name, 1.0)
            total_weight += weight
            for cls, prob in result.get('class_probabilities', {}).items():
                combined_proba[cls] = combined_proba.get(cls, 0.0) + (prob * weight)
        
        # Normalize
        if total_weight > 0:
            combined_proba = {cls: p / total_weight for cls, p in combined_proba.items()}
        
        predicted_class = max(combined_proba, key=combined_proba.get)
        confidence = combined_proba[predicted_class]
        
        # Aggregate SHAP explanations from XGBoost when available
        shap_explanation = results.get('xgboost', {}).get('shap_explanation', [])
        
        return {
            'predicted_class': predicted_class,
            'confidence': confidence,
            'class_probabilities': combined_proba,
            'individual_predictions': {k: v['predicted_class'] for k, v in results.items()},
            'processing_time_ms': (time.time() - start) * 1000,
            'model_name': self.MODEL_NAME,
            'models_used': list(results.keys()),
            'shap_explanation': shap_explanation,
        }
    
    def predict_with_explanation(self, X: np.ndarray, feature_names: List[str]) -> Dict[str, Any]:
        """Predict and include feature importance explanation"""
        result = self.predict(X)
        
        # Get feature importance from XGBoost (most reliable)
        try:
            from apps.ml_engine.model_registry import registry
            xgb_model = registry.get('xgboost')
            importance = xgb_model.get_feature_importance()
            top_features = sorted(importance.items(), key=lambda x: x[1], reverse=True)[:5]
            result['top_contributing_features'] = [
                {'feature': name, 'importance': imp}
                for name, imp in top_features
            ]
        except Exception:
            pass
        
        return result
