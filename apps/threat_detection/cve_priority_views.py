import csv
import io
import json
from pathlib import Path
from typing import Dict, List

from django.conf import settings
from django.http import HttpResponse
from rest_framework import permissions, status
from rest_framework.parsers import JSONParser, MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView

OUTPUTS_DIR = Path(settings.BASE_DIR) / "ml" / "outputs"
SCORES_PATH = OUTPUTS_DIR / "cve_scores.csv"
METRICS_PATH = OUTPUTS_DIR / "eval_results.json"
SAMPLE_PATH = OUTPUTS_DIR / "sample_upload.csv"

CRITICALITY_WEIGHTS = {
    "critical": 1.6,
    "high": 1.3,
    "medium": 1.0,
    "low": 0.7,
}
SENSITIVITY_WEIGHTS = {
    "high": 1.3,
    "medium": 1.1,
    "low": 0.9,
}

_SCORES_CACHE: Dict[str, dict] = {}
_SCORES_MTIME: float = 0.0


def _load_scores_map() -> Dict[str, dict]:
    global _SCORES_CACHE, _SCORES_MTIME
    if not SCORES_PATH.exists():
        return {}
    mtime = SCORES_PATH.stat().st_mtime
    if _SCORES_CACHE and mtime == _SCORES_MTIME:
        return _SCORES_CACHE
    mapping: Dict[str, dict] = {}
    with SCORES_PATH.open("r", encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            cid = (row.get("cve_id") or "").strip().upper()
            if cid:
                mapping[cid] = {
                    "cve_id": cid,
                    "published_date": row.get("published_date", ""),
                    "split": row.get("split", ""),
                    "cvss_score": float(row.get("cvss_score") or 0.0),
                    "epss_score": float(row.get("epss_score") or 0.0),
                    "lgbm_score": float(row.get("lgbm_score") or 0.0),
                    "in_kev": int(row.get("in_kev") or 0),
                    "cwe": row.get("cwe", "CWE-UNKNOWN"),
                    "reason_summary": row.get("reason_summary", ""),
                }
    _SCORES_CACHE = mapping
    _SCORES_MTIME = mtime
    return mapping


def _parse_bool(value) -> bool:
    if isinstance(value, bool):
        return value
    text = str(value or "").strip().lower()
    return text in ("1", "true", "yes", "y", "public")


def compute_asset_importance(
    internet_facing: bool, criticality: str, data_sensitivity: str
) -> float:
    crit = CRITICALITY_WEIGHTS.get(str(criticality or "medium").strip().lower(), 1.0)
    sens = SENSITIVITY_WEIGHTS.get(str(data_sensitivity or "medium").strip().lower(), 1.0)
    exposure = 1.4 if internet_facing else 1.0
    return round(crit * sens * exposure, 3)


class CVEPriorityMetricsView(APIView):
    """Returns honest evaluation results (CVSS vs EPSS vs LightGBM)."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not METRICS_PATH.exists():
            return Response(
                {
                    "error": "Evaluation results not generated yet. Run ml/train_and_eval.py."
                },
                status=status.HTTP_404_NOT_FOUND,
            )
        data = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        return Response(data)


class CVEPrioritySampleView(APIView):
    """Downloads the simulated company CVE + computer inventory CSV."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not SAMPLE_PATH.exists():
            return Response(
                {"error": "Sample CSV not generated yet."},
                status=status.HTTP_404_NOT_FOUND,
            )
        content = SAMPLE_PATH.read_text(encoding="utf-8")
        resp = HttpResponse(content, content_type="text/csv; charset=utf-8")
        resp["Content-Disposition"] = 'attachment; filename="sample_cve_assets.csv"'
        return resp


class CVEPriorityRankView(APIView):
    """
    Ranks an uploaded CSV (or JSON rows) of CVEs and computers by:
        final_priority = model_score * asset_importance
    Returns the ranked list with a short plain-English reason for each row.
    """

    permission_classes = [permissions.AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        scores_map = _load_scores_map()
        if not scores_map:
            return Response(
                {"error": "ml/outputs/cve_scores.csv not found. Run ml/train_and_eval.py."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        score_source = str(request.data.get("score_source", "lgbm")).strip().lower()
        if score_source not in ("lgbm", "epss", "cvss"):
            score_source = "lgbm"

        rows: List[dict] = []
        uploaded_file = request.FILES.get("file")
        if uploaded_file is not None:
            raw_text = uploaded_file.read().decode("utf-8-sig", errors="replace")
            reader = csv.DictReader(io.StringIO(raw_text))
            rows = list(reader)
        elif isinstance(request.data.get("rows"), list):
            rows = request.data.get("rows")
        else:
            return Response(
                {"error": "Provide a CSV file in field 'file' or a JSON array in field 'rows'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        ranked: List[dict] = []
        missing_cves = 0
        for row in rows:
            cve_id = str(row.get("cve_id") or row.get("cve") or "").strip().upper()
            if not cve_id:
                continue
            asset_name = str(row.get("asset_name") or row.get("host") or "unknown-asset").strip()
            internet_facing = _parse_bool(row.get("internet_facing", False))
            criticality = str(row.get("criticality") or "medium").strip().lower()
            data_sensitivity = str(row.get("data_sensitivity") or "medium").strip().lower()

            asset_importance = compute_asset_importance(
                internet_facing, criticality, data_sensitivity
            )

            info = scores_map.get(cve_id)
            if info is None:
                missing_cves += 1
                model_score = 0.0
                cvss_score = 0.0
                epss_score = 0.0
                lgbm_score = 0.0
                in_kev = 0
                cwe = "CWE-UNKNOWN"
                reason_base = "CVE not in scored dataset (default baseline)"
            else:
                cvss_score = info["cvss_score"]
                epss_score = info["epss_score"]
                lgbm_score = info["lgbm_score"]
                in_kev = info["in_kev"]
                cwe = info["cwe"]
                reason_base = info["reason_summary"]
                if score_source == "epss":
                    model_score = epss_score
                elif score_source == "cvss":
                    model_score = round(cvss_score / 10.0, 4)
                else:
                    model_score = lgbm_score

            final_priority = round(model_score * asset_importance, 4)
            asset_notes = []
            if internet_facing:
                asset_notes.append("internet-facing")
            if criticality in ("critical", "high"):
                asset_notes.append(f"{criticality} asset")
            if data_sensitivity == "high":
                asset_notes.append("sensitive data")
            asset_note_str = f" on {', '.join(asset_notes)}" if asset_notes else ""

            ranked.append(
                {
                    "cve_id": cve_id,
                    "asset_name": asset_name,
                    "internet_facing": internet_facing,
                    "criticality": criticality,
                    "data_sensitivity": data_sensitivity,
                    "in_dataset": info is not None,
                    "in_kev": bool(in_kev),
                    "cwe": cwe,
                    "cvss_score": cvss_score,
                    "epss_score": epss_score,
                    "lgbm_score": lgbm_score,
                    "model_score": round(model_score, 4),
                    "score_source": score_source,
                    "asset_importance": asset_importance,
                    "final_priority": final_priority,
                    "reason": f"{reason_base}{asset_note_str}.",
                }
            )

        ranked.sort(key=lambda r: -r["final_priority"])
        for idx, item in enumerate(ranked, start=1):
            item["rank"] = idx

        return Response(
            {
                "count": len(ranked),
                "missing_from_dataset": missing_cves,
                "score_source": score_source,
                "simulated_assets_disclaimer": "Computer/asset details are simulated for demonstration; no real company data or live network scans are used.",
                "results": ranked,
            }
        )


AUTO_SCAN_CSV_PATH = OUTPUTS_DIR / "auto_scan_result.csv"


def _collect_local_packages(base_dir: Path) -> List[dict]:
    """
    Safely reads this project's own installed Python (requirements.txt) and
    JavaScript (package.json) dependencies — no external network probing.
    """
    queries: List[dict] = []

    req_file = base_dir / "requirements.txt"
    if req_file.exists():
        for line in req_file.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "==" not in line:
                continue
            name, ver = line.split("==", 1)
            name = name.strip().split("[")[0]
            ver = ver.strip().split(";")[0].strip()
            if name and ver:
                queries.append(
                    {
                        "package": {"name": name, "ecosystem": "PyPI"},
                        "version": ver,
                        "asset_name": "local-backend-django",
                        "internet_facing": True,
                        "criticality": "critical",
                        "data_sensitivity": "high",
                    }
                )

    pkg_file = base_dir / "package.json"
    if pkg_file.exists():
        try:
            pkg_data = json.loads(pkg_file.read_text(encoding="utf-8"))
            deps = {}
            deps.update(pkg_data.get("dependencies", {}) or {})
            for name, ver in deps.items():
                clean_ver = str(ver).lstrip("^~>=<").strip()
                if name and clean_ver and clean_ver[0].isdigit():
                    queries.append(
                        {
                            "package": {"name": name, "ecosystem": "npm"},
                            "version": clean_ver,
                            "asset_name": "local-frontend-react",
                            "internet_facing": True,
                            "criticality": "high",
                            "data_sensitivity": "medium",
                        }
                    )
        except Exception:
            pass

    return queries[:150]


def _rank_rows(rows: List[dict], scores_map: Dict[str, dict], score_source: str) -> tuple:
    ranked: List[dict] = []
    missing_cves = 0
    for row in rows:
        cve_id = str(row.get("cve_id") or row.get("cve") or "").strip().upper()
        if not cve_id:
            continue
        asset_name = str(row.get("asset_name") or row.get("host") or "unknown-asset").strip()
        internet_facing = _parse_bool(row.get("internet_facing", False))
        criticality = str(row.get("criticality") or "medium").strip().lower()
        data_sensitivity = str(row.get("data_sensitivity") or "medium").strip().lower()

        asset_importance = compute_asset_importance(
            internet_facing, criticality, data_sensitivity
        )
        info = scores_map.get(cve_id)
        if info is None:
            missing_cves += 1
            model_score = float(row.get("fallback_score") or 0.0)
            cvss_score = float(row.get("fallback_cvss") or 0.0)
            epss_score = 0.0
            lgbm_score = 0.0
            in_kev = 0
            cwe = "CWE-UNKNOWN"
            pkg_hint = f" ({row['package']})" if row.get("package") else ""
            reason_base = f"Found in local dependency scan{pkg_hint} (not in 2022–2024 training snapshot)"
        else:
            cvss_score = info["cvss_score"]
            epss_score = info["epss_score"]
            lgbm_score = info["lgbm_score"]
            in_kev = info["in_kev"]
            cwe = info["cwe"]
            pkg_hint = f" [{row['package']}]" if row.get("package") else ""
            reason_base = f"{info['reason_summary']}{pkg_hint}"
            if score_source == "epss":
                model_score = epss_score
            elif score_source == "cvss":
                model_score = round(cvss_score / 10.0, 4)
            else:
                model_score = lgbm_score

        final_priority = round(model_score * asset_importance, 4)
        asset_notes = []
        if internet_facing:
            asset_notes.append("internet-facing")
        if criticality in ("critical", "high"):
            asset_notes.append(f"{criticality} asset")
        if data_sensitivity == "high":
            asset_notes.append("sensitive data")
        asset_note_str = f" on {', '.join(asset_notes)}" if asset_notes else ""

        ranked.append(
            {
                "cve_id": cve_id,
                "asset_name": asset_name,
                "internet_facing": internet_facing,
                "criticality": criticality,
                "data_sensitivity": data_sensitivity,
                "in_dataset": info is not None,
                "in_kev": bool(in_kev),
                "cwe": cwe,
                "cvss_score": cvss_score,
                "epss_score": epss_score,
                "lgbm_score": lgbm_score,
                "model_score": round(model_score, 4),
                "score_source": score_source,
                "asset_importance": asset_importance,
                "final_priority": final_priority,
                "reason": f"{reason_base}{asset_note_str}.",
            }
        )

    ranked.sort(key=lambda r: -r["final_priority"])
    for idx, item in enumerate(ranked, start=1):
        item["rank"] = idx
    return ranked, missing_cves


class CVEPriorityAutoScanView(APIView):
    """
    Authorized self-scan of this server's local software dependencies
    (requirements.txt + package.json) against the public OSV.dev advisory API.
    Automatically generates ml/outputs/auto_scan_result.csv and immediately
    returns the prioritized CVE list.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        import requests

        score_source = str(request.data.get("score_source", "lgbm")).strip().lower()
        if score_source not in ("lgbm", "epss", "cvss"):
            score_source = "lgbm"

        base_dir = Path(settings.BASE_DIR)
        pkg_items = _collect_local_packages(base_dir)
        osv_queries = [
            {"package": item["package"], "version": item["version"]}
            for item in pkg_items
        ]

        discovered_rows: List[dict] = []
        seen_pairs = set()
        scan_mode = "osv_live"
        scan_error = None

        try:
            resp = requests.post(
                "https://api.osv.dev/v1/querybatch",
                json={"queries": osv_queries},
                timeout=20,
            )
            resp.raise_for_status()
            batch_results = resp.json().get("results", [])

            vuln_ids_to_lookup: List[tuple] = []
            for meta, res_entry in zip(pkg_items, batch_results):
                for vuln in (res_entry or {}).get("vulns", [])[:5]:
                    vid = vuln.get("id", "")
                    if vid:
                        vuln_ids_to_lookup.append((meta, vid))

            # Resolve up to 40 advisories to their real CVE IDs
            for meta, vid in vuln_ids_to_lookup[:40]:
                cve_id = vid if vid.startswith("CVE-") else None
                if cve_id is None:
                    try:
                        v_resp = requests.get(
                            f"https://api.osv.dev/v1/vulns/{vid}",
                            timeout=6,
                        )
                        if v_resp.status_code == 200:
                            v_data = v_resp.json()
                            for alias in v_data.get("aliases", []) or []:
                                if alias.startswith("CVE-"):
                                    cve_id = alias
                                    break
                    except Exception:
                        pass
                final_id = cve_id or vid
                key = (final_id, meta["asset_name"])
                if key in seen_pairs:
                    continue
                seen_pairs.add(key)
                discovered_rows.append(
                    {
                        "cve_id": final_id,
                        "asset_name": meta["asset_name"],
                        "internet_facing": meta["internet_facing"],
                        "criticality": meta["criticality"],
                        "data_sensitivity": meta["data_sensitivity"],
                        "package": f"{meta['package']['name']}=={meta['version']}",
                        "fallback_score": 0.35 if final_id.startswith("CVE-") else 0.25,
                    }
                )
        except Exception as exc:
            scan_mode = "offline_fallback"
            scan_error = str(exc)

        # Save generated CSV so the user can download/inspect it
        OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
        with AUTO_SCAN_CSV_PATH.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.DictWriter(
                fh,
                fieldnames=[
                    "cve_id",
                    "asset_name",
                    "internet_facing",
                    "criticality",
                    "data_sensitivity",
                ],
            )
            writer.writeheader()
            for r in discovered_rows:
                writer.writerow(
                    {
                        "cve_id": r["cve_id"],
                        "asset_name": r["asset_name"],
                        "internet_facing": "true" if r["internet_facing"] else "false",
                        "criticality": r["criticality"],
                        "data_sensitivity": r["data_sensitivity"],
                    }
                )

        scores_map = _load_scores_map()
        ranked, missing = _rank_rows(discovered_rows, scores_map, score_source)

        return Response(
            {
                "scan_mode": scan_mode,
                "scan_error": scan_error,
                "packages_scanned": len(pkg_items),
                "csv_generated": AUTO_SCAN_CSV_PATH.name,
                "csv_download_url": "/api/v1/cve-priority/auto-scan/csv/",
                "count": len(ranked),
                "missing_from_dataset": missing,
                "score_source": score_source,
                "simulated_assets_disclaimer": "Authorized local dependency scan via OSV.dev. Asset criticality labels are simulated; no external networks are scanned.",
                "results": ranked,
            }
        )


class CVEPriorityAutoScanCSVView(APIView):
    """Downloads the CSV automatically generated by the latest local server scan."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not AUTO_SCAN_CSV_PATH.exists():
            return Response(
                {"error": "No auto-scan CSV generated yet. Run Auto-Scan first."},
                status=status.HTTP_404_NOT_FOUND,
            )
        content = AUTO_SCAN_CSV_PATH.read_text(encoding="utf-8")
        resp = HttpResponse(content, content_type="text/csv; charset=utf-8")
        resp["Content-Disposition"] = 'attachment; filename="auto_scan_result.csv"'
        return resp
