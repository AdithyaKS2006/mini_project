from datetime import datetime
from pathlib import Path
import numpy as np
import pandas as pd

from ml.build_dataset import compute_kev_label
from ml.train_and_eval import precision_at_k, recall_at_k

OUTPUTS_DIR = Path(__file__).resolve().parent.parent / "outputs"


def test_kev_label_day_boundaries():
    pub = datetime(2024, 1, 1)

    # Day 0..30 -> excluded (None) to avoid label leakage
    assert compute_kev_label(pub, datetime(2024, 1, 1))[0] is None
    assert compute_kev_label(pub, datetime(2024, 1, 31))[0] is None

    # Day 31..365 -> positive (1)
    assert compute_kev_label(pub, datetime(2024, 2, 1))[0] == 1
    assert compute_kev_label(pub, datetime(2024, 12, 31))[0] == 1  # 2024 is leap year (365 days)

    # Day > 365 -> negative (0)
    assert compute_kev_label(pub, datetime(2025, 1, 2))[0] == 0

    # Not in KEV -> negative (0)
    assert compute_kev_label(pub, None)[0] == 0


def test_precision_and_recall_at_k():
    y_true = np.array([1, 0, 1, 0, 0, 1])
    scores = np.array([0.9, 0.8, 0.7, 0.6, 0.2, 0.1])

    # Top 2 are indices 0 (1) and 1 (0) -> precision@2 = 0.5, recall@2 = 1/3
    assert precision_at_k(y_true, scores, 2) == 0.5
    assert abs(recall_at_k(y_true, scores, 2) - (1 / 3)) < 1e-9

    # Top 3 are indices 0 (1), 1 (0), 2 (1) -> precision@3 = 2/3, recall@3 = 2/3
    assert abs(precision_at_k(y_true, scores, 3) - (2 / 3)) < 1e-9
    assert abs(recall_at_k(y_true, scores, 3) - (2 / 3)) < 1e-9


def test_handover_files_exist_and_schema():
    scores_path = OUTPUTS_DIR / "cve_scores.csv"
    results_path = OUTPUTS_DIR / "eval_results.csv"
    sample_path = OUTPUTS_DIR / "sample_upload.csv"

    assert scores_path.exists(), "cve_scores.csv missing"
    assert results_path.exists(), "eval_results.csv missing"
    assert sample_path.exists(), "sample_upload.csv missing"

    scores = pd.read_csv(scores_path)
    expected_score_cols = {
        "cve_id",
        "published_date",
        "split",
        "cvss_score",
        "epss_score",
        "lgbm_score",
        "in_kev",
        "label",
        "cwe",
        "reason_summary",
    }
    assert expected_score_cols.issubset(scores.columns)
    assert len(scores) > 0
    assert scores["lgbm_score"].between(0.0, 1.0).all()

    results = pd.read_csv(results_path)
    assert set(results["method"]) == {
        "CVSS Baseline",
        "EPSS Baseline",
        "LightGBM (Day-30 NVD features)",
    }
    for col in ("precision_at_50", "precision_at_100", "recall_at_100"):
        assert col in results.columns
        assert results[col].between(0.0, 1.0).all()

    sample = pd.read_csv(sample_path)
    assert {"cve_id", "asset_name", "internet_facing", "criticality", "data_sensitivity"}.issubset(
        sample.columns
    )
    assert len(sample) > 0
