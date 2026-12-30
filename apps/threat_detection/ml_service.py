"""
Service layer connecting threat detection to ML models.
Handles classification, enrichment, and IoC creation.
"""
import logging
import hashlib
from typing import Dict, Any, Optional
import requests
from django.conf import settings
from django.core.cache import cache
import numpy as np

from apps.ml_engine.feature_extractor import FeatureExtractor
from apps.core.metrics import ioc_classifications, measure_ml_inference
from .models import ThreatIndicator

logger = logging.getLogger(__name__)

# Singleton ensemble classifier (lazy-loaded to avoid startup ordering issues)
_ensemble = None


def get_ensemble():
    """Return a singleton EnsembleClassifier instance."""
    global _ensemble
    if _ensemble is None:
        from apps.ml_engine.classifiers import EnsembleClassifier
        _ensemble = EnsembleClassifier()
    return _ensemble


def _get_cache_key(ioc_value: str, ioc_type: str) -> str:
    """Build a deterministic cache key for an IoC prediction."""
    raw = f"{ioc_type}:{ioc_value}".encode()
    return f"ml_pred:{hashlib.sha256(raw).hexdigest()[:16]}"


def get_cached_prediction(ioc_value: str, ioc_type: str) -> Optional[Dict]:
    """Retrieve a cached ML prediction if available."""
    cache_key = _get_cache_key(ioc_value, ioc_type)
    return cache.get(cache_key)


def cache_prediction(ioc_value: str, ioc_type: str, result: Dict, timeout: int = 3600):
    """Cache an ML prediction result."""
    cache_key = _get_cache_key(ioc_value, ioc_type)
    cache.set(cache_key, result, timeout)


def classify_ioc(ioc_value: str, ioc_type: str, extra_data: Dict = None) -> Dict[str, Any]:
    """
    Classify a single IoC using the ensemble ML model.
    Returns classification result with attack class and confidence.
    Includes input validation, prediction caching, and robust error handling.
    """
    # Validate inputs
    if not ioc_value or not isinstance(ioc_value, str):
        return {'predicted_class': 'Unknown', 'confidence': 0.0, 'error': 'Invalid input'}
    
    ioc_value = ioc_value.strip()[:500]  # Truncate long inputs
    
    if not ioc_type or ioc_type not in ('ip', 'domain', 'hash', 'url', 'email'):
        ioc_type = 'ip'  # Default fallback
    
    try:
        data = extra_data or {}
        if ioc_type == 'ip':
            # Validate IP format (before cache check to avoid serving cached results for invalid IPs)
            import ipaddress
            try:
                ipaddress.ip_address(ioc_value)
            except ValueError:
                return {'predicted_class': 'Unknown', 'confidence': 0.0, 'error': 'Invalid IP format'}
            data['ip'] = ioc_value
        elif ioc_type in ('url', 'domain'):
            data['url'] = ioc_value
        elif ioc_type == 'hash':
            data['query'] = ioc_value
        elif ioc_type == 'email':
            data['url'] = ioc_value
        
        # Check cache after validation
        cached = get_cached_prediction(ioc_value, ioc_type)
        if cached:
            return {**cached, 'from_cache': True}
        
        features = FeatureExtractor.extract(data)
        
        # Check for NaN/Inf in features
        if np.any(np.isnan(features)) or np.any(np.isinf(features)):
            features = np.nan_to_num(features, nan=0.0, posinf=0.0, neginf=0.0)
        
        ensemble = get_ensemble()
        with measure_ml_inference('ensemble'):
            result = ensemble.predict_with_explanation(
                features.reshape(1, -1),
                FeatureExtractor.FEATURE_NAMES
            )
        
        # Validate output confidence is within [0, 1]
        if result.get('confidence', 0) < 0 or result.get('confidence', 0) > 1:
            result['confidence'] = max(0.0, min(1.0, result.get('confidence', 0)))
        
        # Cache successful predictions only
        if result.get('predicted_class') != 'Unknown':
            cache_prediction(ioc_value, ioc_type, result)
            # Record classification metric
            ioc_classifications.labels(
                attack_class=result['predicted_class'],
                model_name=result.get('model_name', 'ensemble')
            ).inc()
        
        return result
    
    except Exception as e:
        logger.error(f"classify_ioc failed for {ioc_type}:{ioc_value[:50]}: {e}", exc_info=True)
        from apps.ml_engine.classifiers import ATTACK_CLASSES
        return {
            'predicted_class': 'Unknown',
            'confidence': 0.0,
            'class_probabilities': {cls: 0.0 for cls in ATTACK_CLASSES},
            'error': 'Classification failed',
        }


def enrich_ioc(ioc: ThreatIndicator) -> ThreatIndicator:
    """Enrich IoC with VirusTotal, AbuseIPDB, geolocation data"""
    
    # VirusTotal enrichment
    if settings.VIRUSTOTAL_API_KEY and ioc.ioc_type in ('ip', 'domain', 'hash', 'url'):
        try:
            vt_result = _query_virustotal(ioc.value, ioc.ioc_type)
            if vt_result:
                ioc.virustotal_score = vt_result.get('malicious_count', 0)
                ioc.virustotal_data = vt_result
        except Exception as e:
            logger.warning(f"VirusTotal enrichment failed: {e}")
    
    # AbuseIPDB for IP addresses
    if ioc.ioc_type == 'ip':
        try:
            abuse_result = _query_abuseipdb(ioc.value)
            if abuse_result:
                ioc.abuseipdb_score = abuse_result.get('abuseConfidenceScore', 0)
                ioc.country_code = abuse_result.get('countryCode', '')
        except Exception as e:
            logger.warning(f"AbuseIPDB enrichment failed: {e}")
    
    # Simple severity determination from ML confidence + VT score
    ioc.severity = _determine_severity(ioc)
    
    ioc.save()
    return ioc


def _query_virustotal(value: str, ioc_type: str) -> Optional[Dict]:
    """Query VirusTotal API v3"""
    api_key = settings.VIRUSTOTAL_API_KEY
    if not api_key:
        return None
    
    url_map = {
        'ip': f'https://www.virustotal.com/api/v3/ip_addresses/{value}',
        'domain': f'https://www.virustotal.com/api/v3/domains/{value}',
        'hash': f'https://www.virustotal.com/api/v3/files/{value}',
        'url': f'https://www.virustotal.com/api/v3/urls/{value}',
    }
    
    url = url_map.get(ioc_type)
    if not url:
        return None
    
    headers = {'x-apikey': api_key}
    response = requests.get(url, headers=headers, timeout=10)
    
    if response.status_code == 200:
        data = response.json()
        stats = data.get('data', {}).get('attributes', {}).get('last_analysis_stats', {})
        return {
            'malicious_count': stats.get('malicious', 0),
            'suspicious_count': stats.get('suspicious', 0),
            'harmless_count': stats.get('harmless', 0),
            'total_engines': sum(stats.values()),
            'raw': data,
        }
    return None


def _query_abuseipdb(ip: str) -> Optional[Dict]:
    """Query AbuseIPDB API"""
    api_key = getattr(settings, 'ABUSEIPDB_API_KEY', '')
    if not api_key:
        return None
    
    response = requests.get(
        'https://api.abuseipdb.com/api/v2/check',
        headers={'Key': api_key, 'Accept': 'application/json'},
        params={'ipAddress': ip, 'maxAgeInDays': 90},
        timeout=10
    )
    
    if response.status_code == 200:
        return response.json().get('data', {})
    return None


def _determine_severity(ioc: ThreatIndicator) -> str:
    score = contextual_risk_score(ioc, getattr(ioc, 'linked_asset', None))
    ioc.business_risk_score = score
    if score >= 70: return 'critical'
    elif score >= 45: return 'high'
    elif score >= 25: return 'medium'
    else: return 'low'


def contextual_risk_score(ioc: ThreatIndicator, asset=None) -> int:
    """
    Problem Statement #8: Contextual Business Risk Score (0-100).

    Combines:
    1. ML signal        — how confident is the model this is malicious?
    2. External intel   — VirusTotal flagging + AbuseIPDB reputation
    3. Exploit signal   — is a public exploit available?
    4. Attack severity  — class-based weight (Ransomware > DDoS)
    5. Asset context    — internet-facing? business criticality? regulatory scope?

    Without an asset, falls back to the original technical-only formula.
    """
    ml_confidence = getattr(ioc, 'ml_confidence', 0.0) or 0.0
    virustotal_score = getattr(ioc, 'virustotal_score', 0) or 0
    abuseipdb_score = getattr(ioc, 'abuseipdb_score', 0) or 0
    attack_class = getattr(ioc, 'attack_class', '') or ''
    exploit_available = getattr(ioc, 'exploit_available', False)

    # --- Base technical signal (0-40) ---
    base = 0
    if ml_confidence > 0.9:   base += 40
    elif ml_confidence > 0.7: base += 25
    elif ml_confidence > 0.5: base += 15

    # --- External threat intelligence (0-30) ---
    vt_bonus = 0
    if virustotal_score > 20:  vt_bonus = 30
    elif virustotal_score > 10: vt_bonus = 20
    elif virustotal_score > 5:  vt_bonus = 10

    abuse_bonus = 0
    if abuseipdb_score > 80:   abuse_bonus = 30
    elif abuseipdb_score > 50: abuse_bonus = 20
    elif abuseipdb_score > 25: abuse_bonus = 10

    external = max(vt_bonus, abuse_bonus)  # take the stronger signal

    # --- Exploit / attack class bonus (0-25) ---
    if exploit_available:
        exploit_bonus = 25
    else:
        exploit_bonus = 0

    class_bonus = 0
    if attack_class in ('Ransomware', 'Data Extortion'): class_bonus = 20
    elif attack_class in ('Malware', 'SQL Injection'):   class_bonus = 15
    elif attack_class in ('DDoS', 'Botnet'):             class_bonus = 10
    elif attack_class == 'Brute Force':                  class_bonus = 8

    raw_score = base + external + max(exploit_bonus, class_bonus)

    # --- CISA KEV bonus (+30) ---
    cisa_kev_bonus = 0
    if getattr(ioc, 'cisa_kev', False):
        cisa_kev_bonus = 30
    raw_score += cisa_kev_bonus

    # --- Asset context multiplier + bonuses ---
    if asset is not None:
        multiplier = asset.asset_multiplier  # 0.5 – 2.0
        internet_bonus = 15 if asset.is_internet_facing else 0
        env_penalty = -10 if asset.environment in ('test', 'development') else 0
        reg_bonus = asset.regulatory_bonus  # PCI +20, HIPAA +15, GDPR +15…
        raw_score = int(raw_score * multiplier) + internet_bonus + env_penalty + reg_bonus

    return min(100, max(0, int(raw_score)))


def score_breakdown(ioc, asset=None) -> dict:
    """
    Returns a transparent, step-by-step breakdown of how the Business Risk
    Score was calculated. Used by the frontend to prove scores are live-computed.
    """
    ml_confidence = getattr(ioc, 'ml_confidence', 0.0) or 0.0
    virustotal_score = getattr(ioc, 'virustotal_score', 0) or 0
    abuseipdb_score = getattr(ioc, 'abuseipdb_score', 0) or 0
    attack_class = getattr(ioc, 'attack_class', '') or ''
    exploit_available = getattr(ioc, 'exploit_available', False)

    if ml_confidence > 0.9:   base = 40
    elif ml_confidence > 0.7: base = 25
    elif ml_confidence > 0.5: base = 15
    else:                      base = 0

    if virustotal_score > 20:   vt_bonus = 30
    elif virustotal_score > 10: vt_bonus = 20
    elif virustotal_score > 5:  vt_bonus = 10
    else:                        vt_bonus = 0

    if abuseipdb_score > 80:   abuse_bonus = 30
    elif abuseipdb_score > 50: abuse_bonus = 20
    elif abuseipdb_score > 25: abuse_bonus = 10
    else:                       abuse_bonus = 0

    external = max(vt_bonus, abuse_bonus)
    exploit_bonus = 25 if exploit_available else 0

    if attack_class in ('Ransomware', 'Data Extortion'):   class_bonus = 20
    elif attack_class in ('Malware', 'SQL Injection'):     class_bonus = 15
    elif attack_class in ('DDoS', 'Botnet'):               class_bonus = 10
    elif attack_class == 'Brute Force':                    class_bonus = 8
    else:                                                   class_bonus = 0

    cisa_kev_bonus = 30 if (ioc.cve_data or {}).get('cisa_kev') else 0
    raw = base + external + max(exploit_bonus, class_bonus) + cisa_kev_bonus

    multiplier = 1.0
    internet_bonus = 0
    reg_bonus = 0
    env_penalty = 0
    asset_name = None
    if asset:
        multiplier = asset.asset_multiplier
        internet_bonus = 15 if asset.is_internet_facing else 0
        env_penalty = -10 if asset.environment in ('test', 'development') else 0
        reg_bonus = asset.regulatory_bonus
        asset_name = asset.name

    final = min(100, max(0, int(raw * multiplier) + internet_bonus + env_penalty + reg_bonus))

    return {
        "final_score": final,
        "steps": [
            {"label": "ML Confidence",      "value": base,            "detail": f"{ml_confidence*100:.0f}% confidence → +{base}pts"},
            {"label": "Threat Intel",       "value": external,        "detail": f"VirusTotal:{virustotal_score} engines, AbuseIPDB:{abuseipdb_score}% → +{external}pts"},
            {"label": "Attack Class",       "value": max(exploit_bonus, class_bonus), "detail": f"{attack_class} → +{max(exploit_bonus, class_bonus)}pts"},
            {"label": "CISA KEV",           "value": cisa_kev_bonus,  "detail": f"{'Actively exploited by hackers → +30pts' if cisa_kev_bonus else 'Not on CISA KEV list'}"},
            {"label": "Asset Multiplier",   "value": multiplier,      "detail": f"{asset_name or 'No asset'} → ×{multiplier}"},
            {"label": "Internet Exposure",  "value": internet_bonus,  "detail": f"{'Public internet-facing → +15pts' if internet_bonus else 'Internal network'}"},
            {"label": "Regulatory Scope",   "value": reg_bonus,       "detail": f"PCI/HIPAA/GDPR compliance risk → +{reg_bonus}pts"},
        ],
        "formula": f"({base} ML + {external} Intel + {max(exploit_bonus,class_bonus)} Attack + {cisa_kev_bonus} KEV) × {multiplier} + {internet_bonus} Exposure + {reg_bonus} Regulatory = {final}/100"
    }


def _sla_hours_from_score(score: int) -> int:
    """Return remediation SLA in hours based on business risk score."""
    if score >= 70: return 4    # CRITICAL: fix within 4 hours
    elif score >= 45: return 24  # HIGH: fix within 24 hours
    elif score >= 25: return 72  # MEDIUM: fix within 3 days
    else: return 168             # LOW: fix within 1 week


def fetch_cve_context(cve_id: str) -> Optional[Dict]:
    """
    Fetch CVE details from NIST NVD API v2 (free, no API key required).
    Returns cvss_score, exploit_available, description.
    Also checks CISA KEV catalog for active exploitation status.
    """
    if not cve_id or not cve_id.upper().startswith('CVE-'):
        return None
    try:
        url = f"https://services.nvd.nist.gov/rest/json/cves/2.0?cveId={cve_id.upper()}"
        resp = requests.get(url, timeout=8, headers={'User-Agent': 'CyberSandbox/1.0'})
        if resp.status_code != 200:
            return None
        data = resp.json()
        vulns = data.get('vulnerabilities', [])
        if not vulns:
            return None
        cve = vulns[0]['cve']
        description = next(
            (d['value'] for d in cve.get('descriptions', []) if d.get('lang') == 'en'),
            'No description available'
        )
        # CVSS v3.1 → v3.0 → v2 fallback
        metrics = cve.get('metrics', {})
        cvss_score = None
        vector = None
        for key in ('cvssMetricV31', 'cvssMetricV30', 'cvssMetricV2'):
            if key in metrics and metrics[key]:
                m = metrics[key][0]
                cvss_score = m.get('cvssData', {}).get('baseScore')
                vector = m.get('cvssData', {}).get('vectorString', '')
                break
        # Exploit available if known-exploited or EPSS high (simple heuristic: CVSS >= 8.5)
        exploit_available = (cvss_score or 0) >= 8.5
        # Check CISA KEV catalog
        kev_result = check_cisa_kev(cve_id.upper())
        cisa_kev = kev_result.get('is_kev', False)
        cve_data = {
            'cve_id': cve_id.upper(),
            'cvss_score': cvss_score,
            'cvss_vector': vector,
            'description': description,
            'exploit_available': exploit_available,
            'cisa_kev': cisa_kev,
        }
        if cisa_kev:
            cve_data['cisa_kev_date_added'] = kev_result.get('date_added', '')
            cve_data['cisa_kev_due_date'] = kev_result.get('due_date', '')
            cve_data['cisa_kev_short_description'] = kev_result.get('short_description', '')
        return cve_data
    except Exception as e:
        logger.warning(f"NVD CVE lookup failed for {cve_id}: {e}")
        return None


def _check_cisa_kev(cve_id: str) -> bool:
    """Check if a CVE is in the CISA Known Exploited Vulnerabilities catalog."""
    result = check_cisa_kev(cve_id)
    return result.get('is_kev', False)


def _get_cisa_kev_catalog() -> Optional[set]:
    """Legacy helper retained for compatibility."""
    result = check_cisa_kev('CVE-2024-0001')
    return None


def check_cisa_kev(cve_id: str) -> dict:
    """
    Check if a CVE is on the CISA Known Exploited Vulnerabilities catalog.
    Free API, no key needed.
    Returns: { "is_kev": True/False, "date_added": "...", "due_date": "...", "short_description": "..." }
    """
    global _cisa_kev_cache
    if '_cisa_kev_cache' not in globals():
        _cisa_kev_cache = None

    if _cisa_kev_cache is None:
        try:
            url = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
            resp = requests.get(url, timeout=10, headers={'User-Agent': 'CyberSandbox/1.0'})
            if resp.status_code == 200:
                data = resp.json()
                vulnerabilities = data.get('vulnerabilities', [])
                _cisa_kev_cache = {}
                for v in vulnerabilities:
                    cve_id_val = v.get('cveID', '').upper()
                    _cisa_kev_cache[cve_id_val] = {
                        'date_added': v.get('dateAdded', ''),
                        'due_date': v.get('dueDate', ''),
                        'short_description': v.get('shortDescription', ''),
                    }
            else:
                _cisa_kev_cache = {}
        except Exception as e:
            logger.warning(f"Failed to fetch CISA KEV catalog: {e}")
            _cisa_kev_cache = {}

    cve_upper = cve_id.upper()
    if cve_upper in _cisa_kev_cache:
        entry = _cisa_kev_cache[cve_upper]
        return {
            'is_kev': True,
            'date_added': entry.get('date_added', ''),
            'due_date': entry.get('due_date', ''),
            'short_description': entry.get('short_description', ''),
        }
    return {'is_kev': False}


def generate_risk_explanation(ioc: ThreatIndicator) -> str:
    """
    Ask Gemini AI to explain WHY this IoC is high priority for this organisation.
    Returns a 2-3 sentence plain English explanation focused on business impact.
    """
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel('gemini-2.0-flash')

        asset = getattr(ioc, 'linked_asset', None)
        asset_desc = (
            f"{asset.name} (internet-facing: {asset.is_internet_facing}, "
            f"sensitivity: {asset.get_data_sensitivity_display()}, "
            f"regulations: {', '.join(asset.regulatory_scope) or 'none'})"
            if asset else 'Unknown asset'
        )

        prompt = (
            "You are a cybersecurity risk advisor. In 2-3 plain English sentences, "
            "explain WHY the following threat is high priority for this organisation. "
            "Focus on business impact, regulatory risk, and exploitability. "
            "Do NOT use technical jargon that a non-security executive would not understand.\n\n"
            f"Threat type: {ioc.attack_class} (ML confidence: {ioc.ml_confidence:.0%})\n"
            f"VirusTotal engines: {ioc.virustotal_score or 0}\n"
            f"Exploit publicly available: {ioc.exploit_available}\n"
            f"Business Risk Score: {ioc.business_risk_score}/100\n"
            f"Target asset: {asset_desc}\n"
            f"CVE: {ioc.cve_id or 'None associated'}\n"
        )

        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        logger.warning(f"Risk explanation generation failed: {e}")
        attack_class = ioc.attack_class or 'Unknown'
        score = ioc.business_risk_score
        return (
            f"This {attack_class} threat has a Business Risk Score of {score}/100, "
            f"indicating {'critical' if score >= 70 else 'high' if score >= 45 else 'moderate'} "
            f"potential impact. ML confidence: {ioc.ml_confidence:.0%}. "
            f"Exploit available: {'Yes' if ioc.exploit_available else 'Unknown'}."
        )
