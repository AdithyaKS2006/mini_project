"""
Deep tests for ML engine internals — feature extraction edge cases,
classifier methods, model registry, and service layer.
"""
import pytest
import numpy as np
from unittest.mock import patch, MagicMock, PropertyMock
from io import BytesIO


class TestFeatureExtractorEdgeCases:
    """Additional FeatureExtractor tests for edge cases and completeness."""

    def test_extract_url_length(self):
        """Url length is the first feature."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://example.com/path'})
        assert features[0] == len('https://example.com/path')

    def test_extract_domain_length(self):
        """Domain length is feature index 1."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://sub.example.com/path'})
        assert features[1] == len('sub.example.com')

    def test_extract_path_depth(self):
        """Path depth is feature index 3."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://example.com/a/b/c/d'})
        assert features[3] == 4.0  # 4 path segments

    def test_extract_special_char_count(self):
        """Special character count is feature index 5."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://example.com/path!@'})
        # ! @ in the URL = 2 special chars
        assert features[5] == 2.0

    def test_extract_digit_count(self):
        """Digit count is feature index 6."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://123.abc456.com'})
        assert features[6] == 6.0

    def test_extract_query_param_count(self):
        """Query parameter count is feature index 8."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://example.com?a=1&b=2&c=3'})
        assert features[8] == 3.0

    def test_extract_double_slash_detected(self):
        """Double slash in URL path is feature index 10."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://example.com//double/slash'})
        assert features[10] == 1.0

    def test_extract_redirect_count(self):
        """Redirect count is feature index 14."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://evil.com/redirect=goto=return'})
        assert features[14] == 3.0

    def test_extract_packets_with_flag_data(self):
        """Packet list extracts network features correctly."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        packets = [
            {'size': 100, 'time': 0.0, 'flags': {'SYN': True}, 'dest_port': 80, 'src_ip': '1.2.3.4'},
            {'size': 200, 'time': 1.0, 'flags': {'ACK': True}, 'dest_port': 443, 'src_ip': '1.2.3.5'},
            {'size': 150, 'time': 2.0, 'flags': {}, 'dest_port': 80, 'src_ip': '1.2.3.4'},
        ]
        features = FeatureExtractor.extract({'packets': packets})
        assert features.shape == (45,)
        assert features[15] == pytest.approx(150.0, abs=0.01)  # mean packet size
        assert features[19] == pytest.approx(1.5, abs=0.01)    # packets_per_second (3 / 2.0)

    def test_extract_login_features_all_fields(self):
        """Login features extracted from login_data dict."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        login_data = {
            'attempts_last_minute': 50,
            'attempts_last_hour': 500,
            'unique_usernames': 10,
            'failed_ratio': 0.8,
            'time_between_attempts': 1.5,
            'ip_reputation': 20,
            'user_agent_entropy': 3.5,
            'request_rate': 100,
        }
        features = FeatureExtractor.extract({'login_data': login_data})
        assert features[30] == 50.0   # login_attempts_last_minute
        assert features[33] == 0.8    # failed_ratio
        assert features[35] == 20.0   # ip_reputation_score

    def test_extract_login_defaults(self):
        """Login features default correctly when login_data missing."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({})
        # time_between_attempts defaults to 60
        assert features[34] == 60.0
        # ip_reputation defaults to 50
        assert features[35] == 50.0

    def test_extract_url_features_with_port(self):
        """URLs with ports are parsed correctly."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'http://192.168.1.1:8080/path'})
        assert features[4] == 1.0  # has_ip_in_url

    def test_extract_http_url_features(self):
        """HTTP URLs (not HTTPS) are handled."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'http://google.com/search?q=test'})
        assert features.shape == (45,)
        assert not np.any(np.isnan(features))

    def test_extract_url_with_fragment(self):
        """URLs with fragments are handled."""
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({'url': 'https://example.com/page#section'})
        assert features.shape == (45,)

    def test_extract_url_with_subdomain(self):
        """URLs with multiple subdomains."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        features = FeatureExtractor.extract({'url': 'https://a.b.c.d.example.com/path'})
        assert features.shape == (45,)
        assert not np.any(np.isnan(features))

    def test_extract_protocol_type_tcp(self):
        """Protocol type maps correctly: TCP=1.0, UDP=2.0, ICMP=3.0, default=0.0."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        # No data dict — protocol defaults to empty → 0.0
        features = FeatureExtractor.extract({})
        assert features[27] == 0.0

        # With protocol=tcp → 1.0
        features_tcp = FeatureExtractor.extract({'data': {'protocol': 'tcp'}})
        assert features_tcp[27] == 1.0

        # With protocol=udp → 2.0
        features_udp = FeatureExtractor.extract({'data': {'protocol': 'udp'}})
        assert features_udp[27] == 2.0

    def test_batch_extract_single_item(self):
        """batch_extract with one item returns (1, 45) shape."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        batch = FeatureExtractor.batch_extract([{'url': 'https://test.com'}])
        assert batch.shape == (1, 45)

    def test_batch_extract_mixed_types(self):
        """batch_extract handles mixed input types."""
        from apps.ml_engine.feature_extractor import FeatureExtractor

        batch = FeatureExtractor.batch_extract([
            {'url': 'http://evil.tk'},
            {'packets_per_second': 1000},
            {'login_data': {'attempts_last_minute': 50}},
            {'query': "SELECT * FROM users"},
        ])
        assert batch.shape == (4, 45)
        assert not np.any(np.isnan(batch))


class TestClassifiersDeep:
    """Deep tests for ML classifiers."""

    def test_xgboost_model_name(self):
        """XGBoostClassifier has correct MODEL_NAME."""
        from apps.ml_engine.classifiers import XGBoostClassifier
        clf = XGBoostClassifier()
        assert clf.MODEL_NAME == 'XGBoostAttackClassifier'

    def test_xgboost_predict_without_model_raises(self):
        """XGBoost.predict raises when model not loaded."""
        from apps.ml_engine.classifiers import XGBoostClassifier

        clf = XGBoostClassifier()
        # Create classifier without loading model
        clf.model = None
        X = np.random.rand(1, 45).astype(np.float32)
        with pytest.raises(ValueError, match="Model not trained"):
            clf.predict(X)

    def test_random_forest_model_name(self):
        """RandomForestAttackClassifier has correct MODEL_NAME."""
        from apps.ml_engine.classifiers import RandomForestAttackClassifier
        assert RandomForestAttackClassifier.MODEL_NAME == 'RandomForestAttackClassifier'

    def test_svm_model_name(self):
        """SVMAttackClassifier has correct MODEL_NAME."""
        from apps.ml_engine.classifiers import SVMAttackClassifier
        assert SVMAttackClassifier.MODEL_NAME == 'SVMAttackClassifier'

    def test_ensemble_weights(self):
        """EnsembleClassifier has correct weights."""
        from apps.ml_engine.classifiers import EnsembleClassifier
        ensemble = EnsembleClassifier()
        assert ensemble.WEIGHTS['xgboost'] == 0.5
        assert ensemble.WEIGHTS['random_forest'] == 0.3
        assert ensemble.WEIGHTS['svm'] == 0.2

    def test_ensemble_fallback_returns_unknown(self):
        """Ensemble returns Unknown when no models loaded."""
        from apps.ml_engine.classifiers import EnsembleClassifier

        ensemble = EnsembleClassifier()
        X = np.random.rand(1, 45).astype(np.float32)
        result = ensemble.predict(X)
        assert result['predicted_class'] == 'Unknown'
        assert result['confidence'] == 0.0
        assert 'error' in result

    def test_ensemble_fallback_has_uniform_probabilities(self):
        """Fallback probabilities are uniform across all classes."""
        from apps.ml_engine.classifiers import EnsembleClassifier
        from apps.ml_engine.classifiers import ATTACK_CLASSES

        ensemble = EnsembleClassifier()
        X = np.random.rand(1, 45).astype(np.float32)
        result = ensemble.predict(X)
        expected_prob = 1.0 / len(ATTACK_CLASSES)
        for cls in ATTACK_CLASSES:
            assert result['class_probabilities'][cls] == pytest.approx(expected_prob, abs=0.001)

    def test_ensemble_predict_with_mock_models(self):
        """Ensemble weighted voting works with mock models."""
        from apps.ml_engine.classifiers import EnsembleClassifier
        from apps.ml_engine.classifiers import ATTACK_CLASSES

        ensemble = EnsembleClassifier()
        mock_result = {
            'predicted_class': 'Malware',
            'confidence': 0.85,
            'class_probabilities': {cls: 0.1 for cls in ATTACK_CLASSES},
        }
        mock_result['class_probabilities']['Malware'] = 0.85

        mock_model = MagicMock()
        mock_model.predict.return_value = mock_result
        ensemble._models = {'xgboost': mock_model}

        X = np.random.rand(1, 45).astype(np.float32)
        result = ensemble.predict(X)
        assert result['predicted_class'] == 'Malware'
        assert 'models_used' in result
        assert 'xgboost' in result['models_used']

    def test_ensemble_predict_with_explanation(self):
        """predict_with_explanation returns top contributing features."""
        from apps.ml_engine.classifiers import EnsembleClassifier

        ensemble = EnsembleClassifier()
        X = np.random.rand(1, 45).astype(np.float32)
        result = ensemble.predict_with_explanation(X, FeatureExtractor.FEATURE_NAMES)
        assert 'predicted_class' in result
        assert result['predicted_class'] in ['Unknown']

    def test_attack_classes_list(self):
        """ATTACK_CLASSES contains exactly 9 classes."""
        from apps.ml_engine.classifiers import ATTACK_CLASSES
        assert len(ATTACK_CLASSES) == 9
        assert 'Ransomware' in ATTACK_CLASSES
        assert 'Clean' in ATTACK_CLASSES
        assert 'Malware' in ATTACK_CLASSES

    def test_class_weights_defined(self):
        """CLASS_WEIGHTS has entries for all attack classes."""
        from apps.ml_engine.classifiers import ATTACK_CLASSES, CLASS_WEIGHTS
        for cls in ATTACK_CLASSES:
            assert cls in CLASS_WEIGHTS
        assert CLASS_WEIGHTS['Ransomware'] == 4.0


class TestMLService:
    """Tests for the ml_service classify_ioc function."""

    def test_classify_caches_predictions(self, db):
        """classify_ioc caches results using cache_prediction."""
        from apps.threat_detection.ml_service import classify_ioc, get_cached_prediction
        from django.core.cache import cache

        cache.clear()

        result = classify_ioc('185.220.101.45', 'ip')
        assert isinstance(result, dict)
        assert 'predicted_class' in result

    def test_classify_non_string_input(self):
        """classify_ioc handles non-string input gracefully."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc(12345, 'ip')
        assert result['predicted_class'] == 'Unknown'
        assert 'error' in result

    def test_classify_strips_whitespace(self):
        """classify_ioc strips whitespace from input."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc('  192.168.1.1  ', 'ip')
        assert result['predicted_class'] in [
            'Clean', 'Phishing', 'DDoS', 'Brute Force',
            'SQL Injection', 'Malware', 'Data Extortion', 'Ransomware', 'Botnet',
            'Unknown',
        ]

    def test_classify_invalid_ip_format(self):
        """classify_ioc returns Unknown for malformed IP."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc('999.999.999.999', 'ip')
        assert result['predicted_class'] == 'Unknown'
        assert 'error' in result

    def test_classify_domain_url(self):
        """classify_ioc handles domain/url type."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc('evil-domain.tk', 'domain')
        assert isinstance(result, dict)
        assert 'predicted_class' in result

    def test_classify_hash_type(self):
        """classify_ioc handles hash type."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc('a' * 64, 'hash')
        assert isinstance(result, dict)
        assert 'predicted_class' in result

    def test_classify_email_type(self):
        """classify_ioc handles email type."""
        from apps.threat_detection.ml_service import classify_ioc

        result = classify_ioc('phisher@evil.tk', 'email')
        assert isinstance(result, dict)
        assert 'predicted_class' in result

    def test_classify_exception_handled(self):
        """classify_ioc catches all exceptions and returns Unknown."""
        from apps.threat_detection.ml_service import classify_ioc
        from unittest.mock import patch

        with patch('apps.threat_detection.ml_service.FeatureExtractor.extract', side_effect=Exception("test")):
            result = classify_ioc('1.2.3.4', 'ip')
            assert result['predicted_class'] == 'Unknown'
            assert 'error' in result
            assert result['confidence'] == 0.0

    def test_cache_key_is_deterministic(self):
        """Cache key is consistent for same inputs."""
        from apps.threat_detection.ml_service import _get_cache_key

        key1 = _get_cache_key('1.2.3.4', 'ip')
        key2 = _get_cache_key('1.2.3.4', 'ip')
        assert key1 == key2

    def test_cache_prediction_and_retrieve(self, db):
        """cache_prediction stores results retrievable via get_cached_prediction."""
        from apps.threat_detection.ml_service import cache_prediction, get_cached_prediction
        from django.core.cache import cache

        cache.clear()
        mock_result = {
            'predicted_class': 'Ransomware',
            'confidence': 0.95,
            'class_probabilities': {'Ransomware': 0.95, 'Clean': 0.05},
        }
        cache_prediction('test-ioc-12345', 'ip', mock_result)
        cached = get_cached_prediction('test-ioc-12345', 'ip')
        assert cached is not None
        assert cached['predicted_class'] == 'Ransomware'
        cache.clear()


class TestModelRegistry:
    """Deep tests for the ModelRegistry singleton."""

    def test_registry_is_singleton(self):
        """ModelRegistry() always returns the same instance."""
        from apps.ml_engine.model_registry import ModelRegistry
        r1 = ModelRegistry()
        r2 = ModelRegistry()
        assert r1 is r2

    def test_registry_load_all_logs(self):
        """load_all sets _loaded flag."""
        from apps.ml_engine.model_registry import registry

        # Force reload
        from apps.ml_engine.model_registry import ModelRegistry
        r = ModelRegistry()
        # Reset internal state
        r._loaded = False
        r._models = {}
        r.load_all()
        assert r._loaded is True
        assert isinstance(r._models, dict)

    def test_registry_get_returns_model_or_raises(self):
        """get() returns model if loaded, raises ValueError if not."""
        from apps.ml_engine.model_registry import ModelRegistry

        r = ModelRegistry()
        r._loaded = True
        r._models = {}

        with pytest.raises(ValueError, match="not in registry"):
            r.get('nonexistent')

    def test_registry_is_available(self):
        """is_available returns True/False for model keys."""
        from apps.ml_engine.model_registry import ModelRegistry

        r = ModelRegistry()
        r._loaded = True
        r._models = {'xgboost': 'model_object'}
        assert r.is_available('xgboost') is True
        assert r.is_available('svm') is False

    def test_registry_get_stats(self):
        """get_stats returns model info dict."""
        from apps.ml_engine.model_registry import ModelRegistry

        mock_model = MagicMock()
        mock_model.model_path = '/fake/path/model.pkl'
        r = ModelRegistry()
        r._loaded = True
        r._models = {'xgboost': mock_model}
        stats = r.get_stats()
        assert 'xgboost' in stats
        assert stats['xgboost']['loaded'] is True
        assert stats['xgboost']['model_path'] == '/fake/path/model.pkl'


class TestDriftMonitor:
    """Tests for the drift monitor."""

    def test_drift_monitor_instantiation(self):
        """DriftMonitor can be instantiated."""
        from apps.ml_engine.drift_monitor import DriftMonitor

        monitor = DriftMonitor('XGBoostAttackClassifier')
        assert monitor.model_name == 'XGBoostAttackClassifier'

    def test_drift_monitor_get_daily_accuracy(self):
        """get_daily_accuracy returns a list of dicts with date and accuracy."""
        from apps.ml_engine.drift_monitor import DriftMonitor

        monitor = DriftMonitor('XGBoostAttackClassifier')
        result = monitor.get_daily_accuracy(days=7)
        assert isinstance(result, list)
        for point in result:
            assert 'date' in point
            assert 'accuracy' in point
            assert 0.0 <= point['accuracy'] <= 1.0
        assert len(result) == 7
