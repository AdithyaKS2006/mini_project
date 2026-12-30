"""
Download real public CVE data for exploitation prioritization:
  1. CISA Known Exploited Vulnerabilities (KEV) catalog (JSON)
  2. FIRST.org EPSS scores (CSV.gz)
  3. NIST NVD CVE 2.0 API (JSON slices across 2022–2024)

Outputs saved to ml/data/raw/:
  - kev.json
  - epss.csv
  - nvd_cves.json
"""
import gzip
import json
import os
import time
from pathlib import Path
from typing import Any, Dict, List

import requests

RAW_DIR = Path(__file__).resolve().parent / "data" / "raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)

KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS_URLS = [
    "https://epss.empiricalsecurity.com/epss_scores-current.csv.gz",
    "https://epss.cyentia.com/epss_scores-current.csv.gz",
]
NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"

HEADERS = {"User-Agent": "CyberNyaya-CVE-Prioritizer/1.0 (academic project)"}

# Contiguous 90-day windows spanning 2022–2024 (unbiased temporal slices).
# Each window fetches up to MAX_PER_WINDOW CVEs from NVD API v2.
NVD_WINDOWS = [
    ("2022-01-01T00:00:00.000", "2022-03-31T23:59:59.999"),
    ("2022-07-01T00:00:00.000", "2022-09-30T23:59:59.999"),
    ("2023-01-01T00:00:00.000", "2023-03-31T23:59:59.999"),
    ("2023-07-01T00:00:00.000", "2023-09-30T23:59:59.999"),
    ("2024-01-01T00:00:00.000", "2024-03-31T23:59:59.999"),
    ("2024-07-01T00:00:00.000", "2024-09-30T23:59:59.999"),
]
MAX_PER_WINDOW = 2000


def download_kev(force: bool = False) -> Path:
    out_path = RAW_DIR / "kev.json"
    if out_path.exists() and not force:
        print(f"[KEV] Using cached {out_path}")
        return out_path
    print(f"[KEV] Downloading {KEV_URL} ...")
    resp = requests.get(KEV_URL, headers=HEADERS, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    out_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    vulns = data.get("vulnerabilities", [])
    print(f"[KEV] Saved {len(vulns)} known exploited vulnerabilities -> {out_path}")
    return out_path


def download_epss(force: bool = False) -> Path:
    out_path = RAW_DIR / "epss.csv"
    if out_path.exists() and not force:
        print(f"[EPSS] Using cached {out_path}")
        return out_path
    last_err = None
    for url in EPSS_URLS:
        try:
            print(f"[EPSS] Downloading {url} ...")
            resp = requests.get(url, headers=HEADERS, timeout=90)
            resp.raise_for_status()
            raw_csv = gzip.decompress(resp.content).decode("utf-8")
            out_path.write_text(raw_csv, encoding="utf-8")
            line_count = raw_csv.count("\n")
            print(f"[EPSS] Saved ~{line_count} rows -> {out_path}")
            return out_path
        except Exception as exc:
            last_err = exc
            print(f"[EPSS] Failed from {url}: {exc}")
    raise RuntimeError(f"Could not download EPSS from any mirror: {last_err}")


def download_nvd(force: bool = False) -> Path:
    out_path = RAW_DIR / "nvd_cves.json"
    if out_path.exists() and not force:
        print(f"[NVD] Using cached {out_path}")
        return out_path

    api_key = os.getenv("NVD_API_KEY", "").strip()
    headers = dict(HEADERS)
    if api_key:
        headers["apiKey"] = api_key
    sleep_sec = 0.8 if api_key else 6.2

    all_cves: Dict[str, Dict[str, Any]] = {}
    for start, end in NVD_WINDOWS:
        params = {
            "pubStartDate": start,
            "pubEndDate": end,
            "resultsPerPage": min(MAX_PER_WINDOW, 2000),
            "startIndex": 0,
        }
        print(f"[NVD] Fetching {start[:10]} -> {end[:10]} ...")
        try:
            resp = requests.get(NVD_API_URL, params=params, headers=headers, timeout=60)
            resp.raise_for_status()
            payload = resp.json()
            vulns = payload.get("vulnerabilities", [])
            for item in vulns:
                cve = item.get("cve", {})
                cve_id = cve.get("id")
                if cve_id:
                    all_cves[cve_id] = cve
            print(
                f"      Got {len(vulns)} CVEs (window total={payload.get('totalResults', '?')}, cumulative={len(all_cves)})"
            )
        except Exception as exc:
            print(f"      [WARN] Window {start[:10]} failed: {exc}")
        time.sleep(sleep_sec)

    records: List[Dict[str, Any]] = list(all_cves.values())
    out_path.write_text(json.dumps(records), encoding="utf-8")
    print(f"[NVD] Saved {len(records)} unique CVEs -> {out_path}")
    return out_path


def main() -> None:
    download_kev()
    download_epss()
    download_nvd()
    print("[DONE] All raw datasets downloaded.")


if __name__ == "__main__":
    main()
