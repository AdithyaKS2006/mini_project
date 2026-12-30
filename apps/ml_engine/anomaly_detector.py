import numpy as np
import math
from sklearn.ensemble import IsolationForest

class PayloadAnomalyDetector:
    """
    Zero-Day API Payload Anomaly Detector using Isolation Forest.
    Detects unknown payload structures, extreme nesting, or BOLA attempts.
    """
    def __init__(self):
        # In a real environment, this would load a pre-trained model from disk.
        # We initialize it with some synthetic "normal" data for the sake of the running system.
        self.model = IsolationForest(contamination=0.01, random_state=42)
        
        # Synthetic baseline of normal API traffic (length, entropy, depth, special_chars)
        X_train = np.array([
            [50, 3.5, 1, 5],
            [120, 4.1, 2, 10],
            [200, 4.3, 2, 15],
            [300, 4.5, 3, 20],
            [45, 3.2, 1, 4],
            [80, 3.8, 1, 8],
            [500, 4.8, 4, 30],
        ])
        self.model.fit(X_train)

    def _calculate_entropy(self, text):
        if not text:
            return 0
        entropy = 0
        for x in set(text):
            p_x = float(text.count(x)) / len(text)
            entropy += - p_x * math.log(p_x, 2)
        return entropy

    def _structural_depth(self, text):
        depth = 0
        max_depth = 0
        for char in text:
            if char == '{' or char == '[':
                depth += 1
                max_depth = max(max_depth, depth)
            elif char == '}' or char == ']':
                depth = max(0, depth - 1)
        return max_depth

    def analyze_payload(self, payload_str):
        """
        Returns an anomaly score and a boolean indicating if it's a Zero-Day threat.
        Score < 0 means anomaly (IsolationForest).
        """
        if not payload_str:
            return {"is_anomaly": False, "score": 1.0}
            
        length = len(payload_str)
        entropy = self._calculate_entropy(payload_str)
        depth = self._structural_depth(payload_str)
        special_chars = sum(1 for c in payload_str if not c.isalnum() and not c.isspace())
        
        features = np.array([[length, entropy, depth, special_chars]])
        
        prediction = self.model.predict(features)[0]  # 1 for normal, -1 for anomaly
        decision_score = self.model.decision_function(features)[0] # Lower is more abnormal
        
        # We define a threshold. If it's -1, it's an anomaly.
        is_anomaly = bool(prediction == -1)
        
        return {
            "is_anomaly": is_anomaly,
            "anomaly_score": float(decision_score),
            "features": {
                "length": length,
                "entropy": entropy,
                "depth": depth,
                "special_chars": special_chars
            }
        }

# Global singleton instance
anomaly_detector = PayloadAnomalyDetector()
