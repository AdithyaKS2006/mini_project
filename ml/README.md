# CVE Exploitation Prioritization Pipeline (`ml/`)

This directory implements the ML pipeline for ranking CVEs by how likely they are to be exploited in the wild, rather than relying only on CVSS severity.

## Rules & Methodology Decisions
1. **Answer key (`label`):**
   - `1` if the CVE was added to the **CISA KEV** catalog between **day 31 and day 365** (inclusive) after its NVD `published` date.
   - `0` otherwise.
   - CVEs added to KEV between **day 0 and day 30** are **excluded** to prevent label leakage.
2. **Features (available on day 30):**
   - CVSS score and vector components (attack vector, complexity, privileges required, user interaction, scope, CIA impact, exploitability/impact subscores)
   - Weakness type (CWE category)
   - Reference counts and tags (`Exploit`, `Patch`, `Vendor Advisory`, GitHub/Exploit-DB links)
   - Affected product count (CPE matches) and description keyword flags (RCE, auth bypass, SQLi, XSS, buffer overflow, privilege escalation, command injection, SSRF, path traversal, DoS)
3. **Baselines:**
   - Ranking by **CVSS score**
   - Ranking by **EPSS score**
4. **Temporal split:**
   - Older **70%** of CVEs → training set
   - Newer **30%** of CVEs → unseen test set
5. **Metrics:**
   - `precision@50`, `precision@100`, `recall@100` (plus `ROC-AUC` and `PR-AUC`).

## Honest Expectations & Limitations
- We report exact numbers against both CVSS and EPSS without cherry-picking.
- EPSS is a strong specialized score; beating it with only NVD day-30 metadata is hard, and we report the comparison honestly.
- This pipeline uses the **current** FIRST.org EPSS snapshot rather than historical day-30 snapshots (which are not bundled in the single current CSV).
- Asset/computer details (`sample_upload.csv`) are **simulated** because real company inventories are private. We do not scan real networks, exploit anything, or auto-patch systems.

## How to Reproduce
```bash
source venv/bin/activate
python ml/download_data.py
python ml/build_dataset.py
python ml/train_and_eval.py
pytest ml/tests/test_pipeline.py
```

## Handover Files (`ml/outputs/`)
- `cve_scores.csv` — scored CVEs with short plain-English reasons
- `eval_results.csv` / `eval_results.json` — CVSS vs EPSS vs LightGBM comparison
- `sample_upload.csv` — simulated company CVE + computer inventory for testing
- `lgbm_cve_model.pkl` — trained LightGBM model
