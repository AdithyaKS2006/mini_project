"""
Build the CVE exploitation prioritization dataset from raw NVD, KEV, and EPSS files.

Answer key (label):
  - 1 if the CVE was added to CISA KEV between day 31 and day 365 (inclusive)
    after its NVD `published` date.
  - 0 otherwise.
  - CVEs added to KEV on days 0..30 are DROPPED from training/evaluation to
    prevent label leakage (since our model only observes facts up to day 30).

Output:
  ml/data/processed/cve_dataset.csv
"""
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd

ML_DIR = Path(__file__).resolve().parent
RAW_DIR = ML_DIR / "data" / "raw"
PROCESSED_DIR = ML_DIR / "data" / "processed"
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

# Keywords often visible in NVD descriptions on day 30
KEYWORDS = {
    "kw_rce": r"\b(remote code execution|arbitrary code|execute arbitrary)\b",
    "kw_auth_bypass": r"\b(authentication bypass|auth bypass|unauthenticated|without authentication)\b",
    "kw_sqli": r"\b(sql injection|sqli)\b",
    "kw_xss": r"\b(cross-site scripting|xss)\b",
    "kw_buffer_overflow": r"\b(buffer overflow|heap overflow|stack overflow|out-of-bounds)\b",
    "kw_priv_esc": r"\b(privilege escalation|elevation of privilege|gain privileges)\b",
    "kw_cmd_injection": r"\b(command injection|os command|code injection)\b",
    "kw_ssrf": r"\b(ssrf|server-side request forgery)\b",
    "kw_path_traversal": r"\b(path traversal|directory traversal)\b",
    "kw_dos": r"\b(denial of service|dos|crash)\b",
}

TOP_CWE_GROUPS = [
    "CWE-79",
    "CWE-89",
    "CWE-787",
    "CWE-20",
    "CWE-125",
    "CWE-78",
    "CWE-416",
    "CWE-22",
    "CWE-352",
    "CWE-434",
    "CWE-862",
    "CWE-476",
    "CWE-287",
    "CWE-190",
    "CWE-502",
    "CWE-77",
    "CWE-94",
    "CWE-918",
]

AV_MAP = {"NETWORK": 3, "ADJACENT_NETWORK": 2, "LOCAL": 1, "PHYSICAL": 0}
AC_MAP = {"LOW": 1, "HIGH": 0}
PR_MAP = {"NONE": 2, "LOW": 1, "HIGH": 0}
UI_MAP = {"NONE": 1, "REQUIRED": 0}
SCOPE_MAP = {"CHANGED": 1, "UNCHANGED": 0}
IMPACT_MAP = {"HIGH": 2, "LOW": 1, "NONE": 0}


def parse_iso_date(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    text = value.strip().replace("Z", "")
    for fmt in ("%Y-%m-%dT%H:%M:%S.%f", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    return None


def compute_kev_label(
    published_dt: datetime, kev_date_added: Optional[datetime]
) -> Tuple[Optional[int], Optional[int]]:
    """
    Returns (label, days_to_kev).
      - label = None if added on day 0..30 (exclude to prevent leakage)
      - label = 1 if added between day 31 and day 365 inclusive
      - label = 0 otherwise (not in KEV, or added after day 365, or before pub)
    """
    if kev_date_added is None:
        return 0, None
    delta_days = (kev_date_added.date() - published_dt.date()).days
    if 0 <= delta_days <= 30:
        return None, delta_days
    if 31 <= delta_days <= 365:
        return 1, delta_days
    return 0, delta_days


def load_kev(path: Path) -> Dict[str, Dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    out: Dict[str, Dict[str, Any]] = {}
    for entry in data.get("vulnerabilities", []):
        cve_id = entry.get("cveID", "").upper().strip()
        if cve_id:
            out[cve_id] = entry
    return out


def load_epss(path: Path) -> Dict[str, Dict[str, float]]:
    # First line is a comment header like "#model_version:...,score_date:..."
    with path.open("r", encoding="utf-8") as fh:
        first_line = fh.readline()
    skip = 1 if first_line.startswith("#") else 0
    df = pd.read_csv(path, skiprows=skip)
    df["cve"] = df["cve"].astype(str).str.upper().str.strip()
    return {
        row["cve"]: {
            "epss": float(row["epss"]),
            "percentile": float(row["percentile"]),
        }
        for row in df.to_dict(orient="records")
    }


def extract_cvss(metrics: Dict[str, Any]) -> Dict[str, Any]:
    """Extract CVSS v3.1 (preferred), else v3.0, else v2.0."""
    for key in ("cvssMetricV31", "cvssMetricV30"):
        entries = metrics.get(key) or []
        if entries:
            primary = next(
                (e for e in entries if e.get("type") == "Primary"), entries[0]
            )
            cvss = primary.get("cvssData", {})
            return {
                "cvss_score": float(cvss.get("baseScore", 0.0)),
                "cvss_version": cvss.get("version", key[-2:]),
                "attack_vector": AV_MAP.get(cvss.get("attackVector", ""), -1),
                "attack_complexity": AC_MAP.get(cvss.get("attackComplexity", ""), -1),
                "privileges_required": PR_MAP.get(
                    cvss.get("privilegesRequired", ""), -1
                ),
                "user_interaction": UI_MAP.get(cvss.get("userInteraction", ""), -1),
                "scope": SCOPE_MAP.get(cvss.get("scope", ""), -1),
                "confidentiality_impact": IMPACT_MAP.get(
                    cvss.get("confidentialityImpact", ""), -1
                ),
                "integrity_impact": IMPACT_MAP.get(
                    cvss.get("integrityImpact", ""), -1
                ),
                "availability_impact": IMPACT_MAP.get(
                    cvss.get("availabilityImpact", ""), -1
                ),
                "exploitability_subscore": float(
                    primary.get("exploitabilityScore", 0.0) or 0.0
                ),
                "impact_subscore": float(primary.get("impactScore", 0.0) or 0.0),
            }
    entries = metrics.get("cvssMetricV2") or []
    if entries:
        primary = entries[0]
        cvss = primary.get("cvssData", {})
        return {
            "cvss_score": float(cvss.get("baseScore", 0.0)),
            "cvss_version": "2.0",
            "attack_vector": AV_MAP.get(cvss.get("accessVector", ""), -1),
            "attack_complexity": AC_MAP.get(cvss.get("accessComplexity", ""), -1),
            "privileges_required": -1,
            "user_interaction": -1,
            "scope": -1,
            "confidentiality_impact": IMPACT_MAP.get(
                cvss.get("confidentialityImpact", ""), -1
            ),
            "integrity_impact": IMPACT_MAP.get(
                cvss.get("integrityImpact", ""), -1
            ),
            "availability_impact": IMPACT_MAP.get(
                cvss.get("availabilityImpact", ""), -1
            ),
            "exploitability_subscore": float(
                primary.get("exploitabilityScore", 0.0) or 0.0
            ),
            "impact_subscore": float(primary.get("impactScore", 0.0) or 0.0),
        }
    return {
        "cvss_score": 0.0,
        "cvss_version": "none",
        "attack_vector": -1,
        "attack_complexity": -1,
        "privileges_required": -1,
        "user_interaction": -1,
        "scope": -1,
        "confidentiality_impact": -1,
        "integrity_impact": -1,
        "availability_impact": -1,
        "exploitability_subscore": 0.0,
        "impact_subscore": 0.0,
    }


def extract_cwe(weaknesses: List[Dict[str, Any]]) -> str:
    for w in weaknesses or []:
        for desc in w.get("description", []):
            val = desc.get("value", "")
            if val.startswith("CWE-"):
                return val
    return "CWE-UNKNOWN"


def extract_description(descriptions: List[Dict[str, Any]]) -> str:
    for d in descriptions or []:
        if d.get("lang") == "en":
            return d.get("value", "")
    return descriptions[0].get("value", "") if descriptions else ""


def build_dataset() -> pd.DataFrame:
    kev_map = load_kev(RAW_DIR / "kev.json")
    epss_map = load_epss(RAW_DIR / "epss.csv")
    nvd_cves = json.loads((RAW_DIR / "nvd_cves.json").read_text(encoding="utf-8"))

    print(
        f"[BUILD] Loaded {len(nvd_cves)} NVD CVEs, {len(kev_map)} KEV entries, {len(epss_map)} EPSS entries"
    )

    rows: List[Dict[str, Any]] = []
    dropped_early_kev = 0
    dropped_no_date = 0

    for cve in nvd_cves:
        cve_id = cve.get("id", "").upper().strip()
        pub_dt = parse_iso_date(cve.get("published"))
        if not cve_id or pub_dt is None:
            dropped_no_date += 1
            continue

        kev_entry = kev_map.get(cve_id)
        kev_dt = parse_iso_date(kev_entry.get("dateAdded")) if kev_entry else None
        label, days_to_kev = compute_kev_label(pub_dt, kev_dt)
        if label is None:
            dropped_early_kev += 1
            continue

        cvss_info = extract_cvss(cve.get("metrics", {}))
        cwe = extract_cwe(cve.get("weaknesses", []))
        desc = extract_description(cve.get("descriptions", []))
        desc_lower = desc.lower()

        refs = cve.get("references", []) or []
        has_exploit_tag = int(
            any("Exploit" in (r.get("tags") or []) for r in refs)
        )
        has_patch_tag = int(any("Patch" in (r.get("tags") or []) for r in refs))
        has_vendor_advisory = int(
            any("Vendor Advisory" in (r.get("tags") or []) for r in refs)
        )
        has_github_ref = int(
            any("github.com" in (r.get("url") or "").lower() for r in refs)
        )
        has_exploitdb_ref = int(
            any("exploit-db.com" in (r.get("url") or "").lower() for r in refs)
        )

        # CPE counts (number of affected product configurations)
        configs = cve.get("configurations", []) or []
        cpe_count = 0
        for cfg in configs:
            for node in cfg.get("nodes", []) or []:
                cpe_count += len(node.get("cpeMatch", []) or [])

        epss_info = epss_map.get(cve_id, {"epss": 0.0, "percentile": 0.0})

        row: Dict[str, Any] = {
            "cve_id": cve_id,
            "published_date": pub_dt.strftime("%Y-%m-%d"),
            "published_year": pub_dt.year,
            "published_month": pub_dt.month,
            "in_kev": int(kev_entry is not None),
            "kev_date_added": kev_dt.strftime("%Y-%m-%d") if kev_dt else "",
            "days_to_kev": days_to_kev if days_to_kev is not None else -1,
            "label": label,
            "cvss_score": cvss_info["cvss_score"],
            "cvss_version": cvss_info["cvss_version"],
            "epss_score": epss_info["epss"],
            "epss_percentile": epss_info["percentile"],
            "attack_vector": cvss_info["attack_vector"],
            "attack_complexity": cvss_info["attack_complexity"],
            "privileges_required": cvss_info["privileges_required"],
            "user_interaction": cvss_info["user_interaction"],
            "scope": cvss_info["scope"],
            "confidentiality_impact": cvss_info["confidentiality_impact"],
            "integrity_impact": cvss_info["integrity_impact"],
            "availability_impact": cvss_info["availability_impact"],
            "exploitability_subscore": cvss_info["exploitability_subscore"],
            "impact_subscore": cvss_info["impact_subscore"],
            "cwe": cwe,
            "cwe_group": cwe if cwe in TOP_CWE_GROUPS else "CWE-OTHER",
            "ref_count": len(refs),
            "has_exploit_tag": has_exploit_tag,
            "has_patch_tag": has_patch_tag,
            "has_vendor_advisory": has_vendor_advisory,
            "has_github_ref": has_github_ref,
            "has_exploitdb_ref": has_exploitdb_ref,
            "cpe_count": cpe_count,
            "desc_len": len(desc),
            "description": desc[:300],
        }

        for kw_name, pattern in KEYWORDS.items():
            row[kw_name] = int(bool(re.search(pattern, desc_lower)))

        rows.append(row)

    df = pd.DataFrame(rows).sort_values("published_date").reset_index(drop=True)
    out_path = PROCESSED_DIR / "cve_dataset.csv"
    df.to_csv(out_path, index=False)

    positives = int(df["label"].sum())
    print(
        f"[BUILD] Saved {len(df)} rows -> {out_path} "
        f"(positives={positives}, dropped_early_kev={dropped_early_kev}, dropped_no_date={dropped_no_date})"
    )
    print("[BUILD] Positives by year:")
    print(df.groupby("published_year")["label"].agg(["count", "sum"]))
    return df


if __name__ == "__main__":
    build_dataset()
