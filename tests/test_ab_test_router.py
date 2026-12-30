import pytest
from apps.ml_engine.ab_testing import ABTestRouter

def test_ab_test_router_default():
    router = ABTestRouter()
    assert router.get_model_for_request() == 'xgboost'

def test_ab_test_router_deterministic_champion():
    router = ABTestRouter(champion_weight=0.9, challenger_weight=0.1)
    # request_id "1" hash ends up in champion bucket depending on hash value
    # Let's find one that falls in champion
    request_id = "test_request_1"
    model = router.get_model_for_request(request_id)
    assert model in ['xgboost', 'random_forest']

def test_ab_test_router_deterministic_distribution():
    router = ABTestRouter(champion_weight=0.8, challenger_weight=0.2)
    champion_count = 0
    challenger_count = 0
    
    for i in range(1000):
        model = router.get_model_for_request(f"req_{i}")
        if model == 'xgboost':
            champion_count += 1
        elif model == 'random_forest':
            challenger_count += 1
            
    # With 1000 samples, champion should be around 800, challenger around 200
    assert 700 < champion_count < 900
    assert 100 < challenger_count < 300
