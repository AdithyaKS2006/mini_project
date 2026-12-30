"""
Train a LightGBM model on older CVEs and evaluate honestly on newer unseen CVEs
against two simple baselines:
  1. Ranking by CVSS score
  2. Ranking by EPSS score

Metrics reported:
  - precision@50
  - precision@100
  - recall@100
  - ROC-AUC and PR-AUC (bonus context)

Handover outputs saved to ml/outputs/:
  - cve_scores.csv       (score + short reason for every CVE)
  - eval_results.csv     (comparison table)
  - eval_results.json    (comparison table + metadata for the Django API)
  - sample_upload.csv    (simulated company CVE + asset inventory)
  - lgbm_cve_model.pkl   (trained LightGBM model)
"""
import json
import pickle
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List

import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, roc_auc_score

ML_DIR = Path(__file__).resolve().parent
DATA_PATH = ML_DIR / "data" / "processed" / "cve_dataset.csv"
OUTPUTS_DIR = ML_DIR / "outputs"
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

NUMERIC_FEATURES = [
    "cvss_score",
    "attack_vector",
    "attack_complexity",
    "privileges_required",
    "user_interaction",
    "scope",
    "confidentiality_impact",
    "integrity_impact",
    "availability_impact",
    "exploitability_subscore",
    "impact_subscore",
    "ref_count",
    "has_exploit_tag",
    "has_patch_tag",
    "has_vendor_advisory",
    "has_github_ref",
    "has_exploitdb_ref",
    "cpe_count",
    "desc_len",
    "kw_rce",
    "kw_auth_bypass",
    "kw_sqli",
    "kw_xss",
    "kw_buffer_overflow",
    "kw_priv_esc",
    "kw_cmd_injection",
    "kw_ssrf",
    "kw_path_traversal",
    "kw_dos",
]


def precision_at_k(y_true: np.ndarray, scores: np.ndarray, k: int) -> float:
    if len(y_true) == 0 or k <= 0:
        return 0.0
    k_eff = min(k, len(y_true))
    order = np.argsort(-scores, kind="mergesort")[:k_eff]
    return float(np.sum(y_true[order]) / k_eff)


def recall_at_k(y_true: np.ndarray, scores: np.ndarray, k: int) -> float:
    total_pos = int(np.sum(y_true))
    if total_pos == 0 or len(y_true) == 0 or k <= 0:
        return 0.0
    k_eff = min(k, len(y_true))
    order = np.argsort(-scores, kind="mergesort")[:k_eff]
    return float(np.sum(y_true[order]) / total_pos)


def evaluate_method(name: str, y_true: np.ndarray, scores: np.ndarray) -> Dict:
    p50 = precision_at_k(y_true, scores, 50)
    p100 = precision_at_k(y_true, scores, 100)
    r100 = recall_at_k(y_true, scores, 100)
    roc = (
        float(roc_auc_score(y_true, scores))
        if len(np.unique(y_true)) > 1
        else 0.0
    )
    pr = (
        float(average_precision_score(y_true, scores))
        if len(np.unique(y_true)) > 1
        else 0.0
    )
    return {
        "method": name,
        "precision_at_50": round(p50, 4),
        "precision_at_100": round(p100, 4),
        "recall_at_100": round(r100, 4),
        "roc_auc": round(roc, 4),
        "pr_auc": round(pr, 4),
    }


def make_reason(row: pd.Series) -> str:
    reasons: List[str] = []
    if row["in_kev"] == 1:
        reasons.append("In CISA KEV (known exploited)")
    if row["has_exploit_tag"] == 1 or row["has_exploitdb_ref"] == 1:
        reasons.append("Public exploit reference")
    if row["kw_rce"] == 1:
        reasons.append("Remote code execution")
    if row["kw_auth_bypass"] == 1:
        reasons.append("Auth bypass")
    if row["attack_vector"] == 3 and row["privileges_required"] == 2:
        reasons.append("Network, no auth required")
    if row["cvss_score"] >= 9.0:
        reasons.append(f"Critical CVSS ({row['cvss_score']:.1f})")
    elif row["cvss_score"] >= 7.0:
        reasons.append(f"High CVSS ({row['cvss_score']:.1f})")
    if row["epss_score"] >= 0.5:
        reasons.append(f"High EPSS ({row['epss_score']:.2f})")
    elif row["epss_score"] >= 0.1:
        reasons.append(f"Elevated EPSS ({row['epss_score']:.2f})")
    if not reasons:
        reasons.append(f"Weakness {row['cwe']} (CVSS {row['cvss_score']:.1f})")
    return "; ".join(reasons[:3])


def build_feature_matrix(df: pd.DataFrame, cwe_categories: List[str]) -> pd.DataFrame:
    X = df[NUMERIC_FEATURES].copy().fillna(-1)
    for cat in cwe_categories:
        X[f"cwe_{cat}"] = (df["cwe_group"] == cat).astype(int)
    return X


def train_and_evaluate() -> None:
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"{DATA_PATH} not found. Run ml/build_dataset.py first."
        )

    df = pd.read_csv(DATA_PATH)
    df["published_date"] = pd.to_datetime(df["published_date"])
    df = df.sort_values("published_date").reset_index(drop=True)

    # Temporal split: older 70% train, newer 30% test (unseen CVEs)
    split_idx = int(len(df) * 0.70)
    train_df = df.iloc[:split_idx].copy()
    test_df = df.iloc[split_idx:].copy()

    cutoff_date = train_df["published_date"].max().strftime("%Y-%m-%d")
    test_start_date = test_df["published_date"].min().strftime("%Y-%m-%d")
    test_end_date = test_df["published_date"].max().strftime("%Y-%m-%d")

    print(
        f"[SPLIT] Train: {len(train_df)} CVEs (up to {cutoff_date}, positives={int(train_df['label'].sum())})"
    )
    print(
        f"[SPLIT] Test:  {len(test_df)} CVEs ({test_start_date} -> {test_end_date}, positives={int(test_df['label'].sum())})"
    )

    cwe_categories = sorted(train_df["cwe_group"].dropna().unique().tolist())
    X_train = build_feature_matrix(train_df, cwe_categories)
    y_train = train_df["label"].values.astype(int)
    X_test = build_feature_matrix(test_df, cwe_categories)
    y_test = test_df["label"].values.astype(int)

    pos_count = max(int(y_train.sum()), 1)
    neg_count = max(int(len(y_train) - pos_count), 1)
    scale_pos_weight = min(neg_count / pos_count, 50.0)

    model = lgb.LGBMClassifier(
        objective="binary",
        n_estimators=300,
        learning_rate=0.05,
        num_leaves=31,
        subsample=0.8,
        colsample_bytree=0.8,
        scale_pos_weight=scale_pos_weight,
        random_state=42,
        verbose=-1,
    )
    model.fit(X_train, y_train)

    # Evaluate on unseen newer CVEs
    cvss_scores_test = test_df["cvss_score"].values.astype(float)
    epss_scores_test = test_df["epss_score"].values.astype(float)
    lgbm_scores_test = model.predict_proba(X_test)[:, 1]

    results = [
        evaluate_method("CVSS Baseline", y_test, cvss_scores_test),
        evaluate_method("EPSS Baseline", y_test, epss_scores_test),
        evaluate_method("LightGBM (Day-30 NVD features)", y_test, lgbm_scores_test),
    ]

    results_df = pd.DataFrame(results)
    results_csv = OUTPUTS_DIR / "eval_results.csv"
    results_df.to_csv(results_csv, index=False)

    print("\n=== Honest Evaluation Results (Unseen Newer CVEs) ===")
    print(results_df.to_string(index=False))

    # Top feature importances
    importances = sorted(
        zip(X_train.columns.tolist(), model.feature_importances_.tolist()),
        key=lambda x: -x[1],
    )[:10]

    # Save model artifact
    model_path = OUTPUTS_DIR / "lgbm_cve_model.pkl"
    with model_path.open("wb") as fh:
        pickle.dump(
            {
                "model": model,
                "features": X_train.columns.tolist(),
                "cwe_categories": cwe_categories,
            },
            fh,
        )

    # Score EVERY CVE for handover to Person B
    X_all = build_feature_matrix(df, cwe_categories)
    df["lgbm_score"] = np.round(model.predict_proba(X_all)[:, 1], 4)
    df["split"] = ["train"] * split_idx + ["test"] * (len(df) - split_idx)
    df["reason_summary"] = df.apply(make_reason, axis=1)

    handover_cols = [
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
    ]
    handover_df = df[handover_cols].copy()
    handover_df["published_date"] = handover_df["published_date"].dt.strftime("%Y-%m-%d")
    scores_csv = OUTPUTS_DIR / "cve_scores.csv"
    handover_df.to_csv(scores_csv, index=False)

    # Create a simulated company CVE + asset inventory CSV for immediate UI testing
    test_part = handover_df[handover_df["split"] == "test"]
    pos_sample = test_part[test_part["label"] == 1].head(5)
    high_cvss_neg = (
        test_part[(test_part["label"] == 0) & (test_part["cvss_score"] >= 8.0)]
        .head(8)
    )
    med_sample = (
        test_part[(test_part["label"] == 0) & (test_part["cvss_score"] < 8.0)]
        .head(7)
    )
    sample_cves = pd.concat([pos_sample, high_cvss_neg, med_sample]).drop_duplicates("cve_id")
    simulated_assets = [
        ("prod-api-gateway-01", True, "critical", "high"),
        ("prod-payments-db-01", False, "critical", "high"),
        ("corp-vpn-edge-02", True, "high", "high"),
        ("customer-portal-web", True, "high", "medium"),
        ("internal-wiki-01", False, "low", "low"),
        ("staging-app-03", False, "medium", "low"),
        ("dev-sandbox-07", False, "low", "low"),
    ]
    sample_rows = []
    for i, cve_id in enumerate(sample_cves["cve_id"].tolist()):
        asset_name, internet_facing, criticality, sensitivity = simulated_assets[
            i % len(simulated_assets)
        ]
        sample_rows.append(
            {
                "cve_id": cve_id,
                "asset_name": asset_name,
                "internet_facing": "true" if internet_facing else "false",
                "criticality": criticality,
                "data_sensitivity": sensitivity,
            }
        )
    sample_csv = OUTPUTS_DIR / "sample_upload.csv"
    pd.DataFrame(sample_rows).to_csv(sample_csv, index=False)

    meta = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "total_cves": int(len(df)),
        "train_cves": int(len(train_df)),
        "test_cves": int(len(test_df)),
        "train_positives": int(train_df["label"].sum()),
        "test_positives": int(test_df["label"].sum()),
        "train_cutoff_date": cutoff_date,
        "test_date_range": f"{test_start_date} to {test_end_date}",
        "label_definition": "1 if added to CISA KEV between day 31 and day 365 after publication; days 0-30 excluded to prevent leakage.",
        "simulated_assets_disclaimer": "Asset/computer details in sample_upload.csv are simulated because real company inventories are private.",
        "epss_caveat": "Uses the current FIRST.org EPSS snapshot as a strong reference baseline; historical day-30 EPSS snapshots would make comparison strictly point-in-time.",
        "results": results,
        "top_features": [
            {"feature": name, "importance": int(imp)} for name, imp in importances
        ],
    }
    results_json = OUTPUTS_DIR / "eval_results.json"
    results_json.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    print(f"\n[DONE] Handover files saved to {OUTPUTS_DIR}:")
    print(f"  - {scores_csv.name} ({len(handover_df)} CVEs)")
    print(f"  - {results_csv.name}")
    print(f"  - {results_json.name}")
    print(f"  - {sample_csv.name} ({len(sample_rows)} simulated asset-CVE rows)")
    print(f"  - {model_path.name}")


if __name__ == "__main__":
    train_and_evaluate()
