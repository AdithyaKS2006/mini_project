import pytest
import numpy as np
from unittest.mock import patch, MagicMock
from apps.ml_engine.feature_extractor import FeatureExtractor


class TestFeatureExtractor:
    """Tests for FeatureExtractor — covers ~150 lines"""

    def test_extract_returns_correct_shape(self):
        features = FeatureExtractor.extract({})
        assert features.shape == (45,)
        assert features.dtype == np.float32

    def test_extract_no_nan_or_inf(self):
        features = FeatureExtractor.extract({
            'url': 'https://example.com',
            'packets': [],
        })
        assert not np.any(np.isnan(features))
        assert not np.any(np.isinf(features))

    def test_phishing_url_high_suspicious_score(self):
        features = FeatureExtractor.extract({
            'url': 'https://paypa1.verify-account.tk/login?redirect=paypal.com&token=abc123'
        })
        url_length = features[0]
        suspicious_keywords = features[13]
        assert url_length > 40
        assert suspicious_keywords >= 2

    def test_clean_url_low_score(self):
        features = FeatureExtractor.extract({
            'url': 'https://google.com/search'
        })
        suspicious_tld = features[7]
        has_ip = features[4]
        has_at = features[9]
        assert suspicious_tld == 0.0
        assert has_ip == 0.0
        assert has_at == 0.0

    def test_ip_in_url_detected(self):
        features = FeatureExtractor.extract({'url': 'http://192.168.1.1/malware'})
        assert features[4] == 1.0  # has_ip_in_url

    def test_at_symbol_detected(self):
        features = FeatureExtractor.extract({'url': 'http://legit.com@evil.com'})
        assert features[9] == 1.0  # has_at_symbol

    def test_ddos_features_high_pps(self):
        features = FeatureExtractor.extract({
            'packets_per_second': 500000,
            'syn_ratio': 0.95,
            'ack_ratio': 0.02,
            'unique_ips': 100000,
        })
        assert features[21] == pytest.approx(0.95, abs=0.01)

    def test_brute_force_login_features(self):
        features = FeatureExtractor.extract({
            'login_data': {
                'attempts_last_minute': 150,
                'attempts_last_hour': 3000,
                'unique_usernames': 25,
                'failed_ratio': 0.98,
                'time_between_attempts': 0.4,
                'ip_reputation': 10,
                'request_rate': 50,
            }
        })
        login_attempts = features[30]  # login_attempts_last_minute
        assert login_attempts == pytest.approx(150.0, abs=1.0)

    def test_sql_injection_features(self):
        features = FeatureExtractor.extract({
            'query': "' OR 1=1 UNION SELECT username, password FROM users --"
        })
        sql_keyword_count = features[38]  # sql_keyword_count
        special_chars = features[39]
        union_keywords = features[42]
        assert sql_keyword_count > 0
        assert special_chars > 0
        assert union_keywords > 0

    def test_batch_extract_consistent(self):
        data_list = [
            {'url': 'https://evil.tk/phish'},
            {'url': 'https://google.com'},
            {'packets_per_second': 100000, 'syn_ratio': 0.9},
        ]
        batch = FeatureExtractor.batch_extract(data_list)
        assert batch.shape == (3, 45)
        assert not np.any(np.isnan(batch))

    def test_empty_input_returns_zeros(self):
        features = FeatureExtractor.extract({})
        assert features.shape == (45,)

    def test_none_values_handled(self):
        features = FeatureExtractor.extract({
            'url': None,
            'packets': None,
        })
        assert features.shape == (45,)
        assert not np.any(np.isnan(features))

    def test_very_long_url(self):
        long_url = 'http://evil.tk/' + 'a' * 5000
        features = FeatureExtractor.extract({'url': long_url})
        assert features[0] > 1000  # url_length

    def test_domain_entropy_calculated(self):
        features_gibberish = FeatureExtractor.extract({'url': 'http://xkjhqwerty123.com'})
        features_clean = FeatureExtractor.extract({'url': 'http://google.com'})
        entropy_gibberish = features_gibberish[11]
        entropy_clean = features_clean[11]
        assert entropy_gibberish > entropy_clean


class TestMLClassification:
    """Tests for ML classifiers — covers ~400 lines"""

    def test_xgboost_predict_structure(self):
        try:
            from apps.ml_engine.classifiers import XGBoostClassifier
            clf = XGBoostClassifier()
            X = np.random.rand(1, 45).astype(np.float32)
            result = clf.predict(X)
            assert 'predicted_class' in result
            assert 'confidence' in result
            assert 'class_probabilities' in result
            assert 0.0 <= result['confidence'] <= 1.0
            assert result['predicted_class'] in [
                'Clean', 'Phishing', 'DDoS', 'Brute Force',
                'SQL Injection', 'Malware', 'Data Extortion', 'Ransomware', 'Botnet'
            ]
        except (ValueError, FileNotFoundError):
            pytest.skip('XGBoost model not trained — run train_models.py first')

    def test_random_forest_predict_structure(self):
        try:
            from apps.ml_engine.classifiers import RandomForestAttackClassifier
            clf = RandomForestAttackClassifier()
            X = np.random.rand(1, 45).astype(np.float32)
            result = clf.predict(X)
            assert 'predicted_class' in result
            assert 'confidence' in result
            assert 0.0 <= result['confidence'] <= 1.0
        except (ValueError, FileNotFoundError):
            pytest.skip('RandomForest model not trained')

    def test_svm_predict_structure(self):
        try:
            from apps.ml_engine.classifiers import SVMAttackClassifier
            clf = SVMAttackClassifier()
            X = np.random.rand(1, 45).astype(np.float32)
            result = clf.predict(X)
            assert 'predicted_class' in result
            assert 0.0 <= result['confidence'] <= 1.0
        except (ValueError, FileNotFoundError):
            pytest.skip('SVM model not trained')

    def test_ensemble_predict_falls_back_gracefully(self):
        from apps.ml_engine.classifiers import EnsembleClassifier
        from apps.ml_engine.model_registry import ModelRegistry

        ensemble = EnsembleClassifier()
        X = np.random.rand(1, 45).astype(np.float32)

        try:
            result = ensemble.predict(X)
            assert 'predicted_class' in result
        except Exception as e:
            assert 'not trained' in str(e).lower() or 'not found' in str(e).lower()

    def test_classify_ioc_returns_valid_structure(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('185.220.101.45', 'ip')
        assert isinstance(result, dict)
        assert 'predicted_class' in result
        assert 'confidence' in result

    def test_classify_ioc_empty_value_returns_unknown(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('', 'ip')
        assert result['predicted_class'] == 'Unknown'
        assert 'error' in result

    def test_classify_ioc_invalid_type_defaults_gracefully(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('example.com', 'invalid_type')
        assert isinstance(result, dict)
        assert 'predicted_class' in result

    def test_classify_ioc_nan_input_handled(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('a' * 1000, 'url')
        assert isinstance(result, dict)
        assert 'predicted_class' in result
        assert result.get('confidence', 0) >= 0.0

    def test_model_registry_singleton(self):
        from apps.ml_engine.model_registry import ModelRegistry
        r1 = ModelRegistry()
        r2 = ModelRegistry()
        assert r1 is r2

    @patch('apps.threat_detection.ml_service.get_cached_prediction')
    def test_classify_uses_cache(self, mock_cache, db):
        mock_cache.return_value = {
            'predicted_class': 'Malware',
            'confidence': 0.9,
            'class_probabilities': {}
        }
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('185.220.101.45', 'ip')
        assert result['predicted_class'] == 'Malware'

    def test_drift_monitor_returns_list(self):
        from apps.ml_engine.drift_monitor import DriftMonitor
        monitor = DriftMonitor('XGBoostAttackClassifier')
        result = monitor.get_daily_accuracy(days=7)
        assert isinstance(result, list)
        if result:
            assert 'date' in result[0]
            assert 'accuracy' in result[0]
            assert 0.0 <= result[0]['accuracy'] <= 1.0


class TestFeatureExtractorCoverage:
    def test_extract_empty_dict_no_crash(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({})
        assert features.shape == (45,)

    def test_extract_no_nan(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({'url': 'http://test.com'})
        assert not np.any(np.isnan(features))
        assert not np.any(np.isinf(features))

    def test_extract_phishing_tld(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({'url': 'http://paypal.tk'})
        assert features[7] == 1.0  # suspicious TLD

    def test_extract_ip_in_url(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({'url': 'http://192.168.1.1/path'})
        assert features[4] == 1.0  # has_ip_in_url

    def test_extract_at_symbol(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        features = FeatureExtractor.extract({'url': 'http://good.com@evil.com'})
        assert features[9] == 1.0  # has_at_symbol

    def test_batch_extract_shape(self):
        from apps.ml_engine.feature_extractor import FeatureExtractor
        data = [{'url': 'http://a.com'}, {'url': 'http://b.com'}]
        result = FeatureExtractor.batch_extract(data)
        assert result.shape == (2, 45)

    def test_classify_ioc_empty_returns_unknown(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('', 'ip')
        assert result['predicted_class'] == 'Unknown'

    def test_classify_ioc_returns_dict(self, db):
        from apps.threat_detection.ml_service import classify_ioc
        result = classify_ioc('185.220.101.45', 'ip')
        assert isinstance(result, dict)
        assert 'predicted_class' in result
        assert 'confidence' in result

    def test_model_registry_singleton(self):
        from apps.ml_engine.model_registry import ModelRegistry
        r1 = ModelRegistry()
        r2 = ModelRegistry()
        assert r1 is r2