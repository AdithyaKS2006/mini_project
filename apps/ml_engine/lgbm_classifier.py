"""
LightGBM Threat Classifier + Isolation Forest Anomaly Detector
Latest ML model (2024-2026 industry standard) replacing XGBoost/RF/SVM ensemble.
"""
import os
import time
import logging
import numpy as np
import joblib
from pathlib import Path
from typing import Dict, Any, List, Optional

from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.pipeline import Pipeline
from sklearn.ensemble import IsolationForest
import lightgbm as lgb

logger = logging.getLogger(__name__)

ATTACK_CLASSES = [
    'Clean/Legitimate', 'Phishing/Vishing', 'DDoS Attack', 'Unauthorized Access',
    'Data Breach', 'Malware Distribution', 'Sextortion/Extortion',
    'Ransomware/Investment Scam', 'UPI/Payment Fraud'
]

MODELS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    'ml_models', 'saved_models'
)


class LightGBMThreatClassifier:
    """
    LightGBM-based attack classifier.
    Microsoft's latest Gradient Boosted Decision Tree framework.
    Faster training, higher accuracy, and native categorical support vs XGBoost.
    Used by industry leaders and Kaggle champions (2024-2026 standard).
    """

    MODEL_NAME = 'LightGBMThreatClassifier'
    VERSION = '2.0.0'

    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.label_encoder = LabelEncoder()
        self.label_encoder.classes_ = np.array(ATTACK_CLASSES)
        self.scaler = StandardScaler()
        self.model_path = model_path or os.path.join(MODELS_DIR, 'lgbm_classifier.pkl')
        self._loaded = False

        if os.path.exists(self.model_path):
            self.load()

    def _build_model(self):
        return lgb.LGBMClassifier(
            num_leaves=63,
            n_estimators=500,
            learning_rate=0.05,
            max_depth=10,
            class_weight='balanced',
            subsample=0.8,
            colsample_bytree=0.8,
            min_child_samples=20,
            reg_alpha=0.1,
            reg_lambda=0.1,
            objective='multiclass',
            metric='multi_logloss',
            num_class=len(ATTACK_CLASSES),
            verbose=-1,
            n_jobs=1,
            random_state=42,
        )

    def train(self, X: np.ndarray, y: np.ndarray) -> Dict[str, Any]:
        """Train LightGBM on labelled data. Returns performance metrics dict."""
        start = time.time()
        logger.info(f"Training LightGBM on {len(X)} samples, {X.shape[1]} features")

        # Encode labels
        le = LabelEncoder()
        y_enc = le.fit_transform(y)
        self.label_encoder = le

        # Train/validation split
        X_train, X_val, y_train, y_val = train_test_split(
            X, y_enc, test_size=0.2, random_state=42, stratify=y_enc
        )

        # Fit scaler on training data only
        self.scaler.fit(X_train)
        X_train_s = self.scaler.transform(X_train)
        X_val_s = self.scaler.transform(X_val)

        # Build and train model
        self.model = self._build_model()
        self.model.fit(
            X_train_s, y_train,
            eval_set=[(X_val_s, y_val)],
            callbacks=[lgb.early_stopping(50, verbose=False), lgb.log_evaluation(-1)]
        )

        # Evaluate
        y_pred = self.model.predict(X_val_s)
        acc = accuracy_score(y_val, y_pred)
        f1 = f1_score(y_val, y_pred, average='weighted', zero_division=0)
        prec = precision_score(y_val, y_pred, average='weighted', zero_division=0)
        rec = recall_score(y_val, y_pred, average='weighted', zero_division=0)
        duration = time.time() - start

        logger.info(f"LightGBM trained: acc={acc:.4f}, f1={f1:.4f} in {duration:.1f}s")

        # Save model bundle
        os.makedirs(MODELS_DIR, exist_ok=True)
        bundle = {
            'model': self.model,
            'scaler': self.scaler,
            'label_encoder': self.label_encoder,
            'feature_count': X.shape[1],
            'version': self.VERSION,
        }
        joblib.dump(bundle, self.model_path)
        self._loaded = True
        logger.info(f"LightGBM saved to {self.model_path}")

        return {
            'accuracy': float(acc),
            'f1_score': float(f1),
            'precision': float(prec),
            'recall': float(rec),
            'training_duration_seconds': float(duration),
            'training_samples': len(X),
            'best_iteration': getattr(self.model, 'best_iteration_', self.model.n_estimators),
        }

    def load(self):
        """Load model bundle from disk."""
        try:
            bundle = joblib.load(self.model_path)
            self.model = bundle['model']
            self.scaler = bundle['scaler']
            self.label_encoder = bundle['label_encoder']
            self._loaded = True
            logger.info(f"LightGBM loaded from {self.model_path}")
        except Exception as e:
            logger.error(f"Failed to load LightGBM: {e}")
            self._loaded = False

    def predict(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Predict attack class for a single IoC.
        data: dict matching FeatureExtractor.extract() input format.
        Returns: {predicted_class, confidence, all_probabilities, is_loaded}
        """
        from apps.ml_engine.feature_extractor import FeatureExtractor

        if not self._loaded or self.model is None:
            return {
                'predicted_class': 'Unknown',
                'confidence': 0.0,
                'all_probabilities': {},
                'is_loaded': False,
                'error': 'Model not loaded',
            }

        try:
            features = FeatureExtractor.extract(data).reshape(1, -1)
            features_scaled = self.scaler.transform(features)
            probs = self.model.predict_proba(features_scaled)[0]
            classes = self.label_encoder.classes_
            pred_idx = int(np.argmax(probs))
            return {
                'predicted_class': str(classes[pred_idx]),
                'confidence': float(probs[pred_idx]),
                'all_probabilities': {str(c): float(p) for c, p in zip(classes, probs)},
                'is_loaded': True,
            }
        except Exception as e:
            logger.error(f"LightGBM prediction error: {e}")
            return {
                'predicted_class': 'Unknown',
                'confidence': 0.0,
                'all_probabilities': {},
                'is_loaded': True,
                'error': str(e),
            }

    def predict_raw(self, X: np.ndarray) -> Dict[str, Any]:
        """Predict from a raw feature array (already scaled)."""
        if not self._loaded or self.model is None:
            return {'predicted_class': 'Unknown', 'confidence': 0.0}
        try:
            X_s = self.scaler.transform(X.reshape(1, -1))
            probs = self.model.predict_proba(X_s)[0]
            classes = self.label_encoder.classes_
            pred_idx = int(np.argmax(probs))
            return {
                'predicted_class': str(classes[pred_idx]),
                'confidence': float(probs[pred_idx]),
                'all_probabilities': {str(c): float(p) for c, p in zip(classes, probs)},
            }
        except Exception as e:
            return {'predicted_class': 'Unknown', 'confidence': 0.0, 'error': str(e)}

    def get_feature_importance(self) -> Dict[str, float]:
        """Return top 20 feature importances by gain."""
        if not self._loaded or self.model is None:
            return {}
        try:
            from apps.ml_engine.feature_extractor import FeatureExtractor
            names = FeatureExtractor.FEATURE_NAMES
            importances = self.model.feature_importances_
            paired = sorted(zip(names, importances), key=lambda x: x[1], reverse=True)
            return {k: float(v) for k, v in paired[:20]}
        except Exception:
            return {}


class IsolationForestAnomalyDetector:
    """
    Isolation Forest for zero-day / anomaly detection.
    Detects threats that don't match any known attack class.
    Unsupervised — trained on 'normal' traffic patterns.
    """

    MODEL_NAME = 'IsolationForestAnomalyDetector'

    def __init__(self, model_path: Optional[str] = None):
        self.model = None
        self.scaler = StandardScaler()
        self.model_path = model_path or os.path.join(MODELS_DIR, 'isolation_forest.pkl')
        self._loaded = False

        if os.path.exists(self.model_path):
            self.load()

    def train(self, X: np.ndarray) -> Dict[str, Any]:
        """Train Isolation Forest on full dataset (unsupervised)."""
        start = time.time()
        logger.info(f"Training Isolation Forest on {len(X)} samples")

        self.scaler.fit(X)
        X_scaled = self.scaler.transform(X)

        self.model = IsolationForest(
            n_estimators=200,
            contamination=0.1,  # assume 10% of traffic is anomalous
            max_features=1.0,
            bootstrap=False,
            n_jobs=1,
            random_state=42,
            verbose=0,
        )
        self.model.fit(X_scaled)
        self._loaded = True

        os.makedirs(MODELS_DIR, exist_ok=True)
        bundle = {'model': self.model, 'scaler': self.scaler}
        joblib.dump(bundle, self.model_path)
        duration = time.time() - start
        logger.info(f"Isolation Forest trained and saved in {duration:.1f}s")
        return {'training_duration_seconds': float(duration), 'samples': len(X)}

    def load(self):
        """Load Isolation Forest from disk."""
        try:
            bundle = joblib.load(self.model_path)
            self.model = bundle['model']
            self.scaler = bundle['scaler']
            self._loaded = True
        except Exception as e:
            logger.error(f"Failed to load IsolationForest: {e}")
            self._loaded = False

    def predict(self, features: np.ndarray) -> Dict[str, Any]:
        """
        Returns {is_anomaly: bool, anomaly_score: float (0=normal, 1=extreme anomaly)}.
        """
        if not self._loaded or self.model is None:
            return {'is_anomaly': False, 'anomaly_score': 0.0, 'is_loaded': False}
        try:
            X = features.reshape(1, -1)
            X_scaled = self.scaler.transform(X)
            # predict: -1=anomaly, 1=normal
            pred = self.model.predict(X_scaled)[0]
            raw_score = self.model.score_samples(X_scaled)[0]  # more negative = more anomalous
            # Normalize to 0-1 range (1 = most anomalous)
            anomaly_score = float(max(0.0, min(1.0, (-raw_score - 0.1) / 0.5)))
            return {
                'is_anomaly': bool(pred == -1),
                'anomaly_score': anomaly_score,
                'is_loaded': True,
            }
        except Exception as e:
            logger.error(f"IsolationForest predict error: {e}")
            return {'is_anomaly': False, 'anomaly_score': 0.0, 'error': str(e)}
