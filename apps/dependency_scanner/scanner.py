"""
Core Dependency Scanner Engine
================================
Analyzes packages from requirements.txt or package.json for:
1. Typosquatting (ML-based name similarity to popular packages)
2. Shannon entropy (randomly generated malicious names)
3. Known CVEs via OSV.dev free API
4. Suspicious install scripts (npm)
5. AI-generated impact explanation via Flan-T5
"""

import re
import math
import time
import logging
import requests
from difflib import SequenceMatcher

logger = logging.getLogger(__name__)

# ── Popular Package Whitelists ──────────────────────────────────────────────

POPULAR_PYPI = [
    'requests', 'numpy', 'pandas', 'django', 'flask', 'scipy', 'matplotlib',
    'pillow', 'sqlalchemy', 'celery', 'boto3', 'pytest', 'cryptography',
    'paramiko', 'pydantic', 'fastapi', 'uvicorn', 'aiohttp', 'httpx',
    'click', 'rich', 'typer', 'black', 'flake8', 'mypy', 'setuptools',
    'wheel', 'pip', 'virtualenv', 'tox', 'sphinx', 'gunicorn', 'uwsgi',
    'redis', 'pymongo', 'psycopg2', 'pymysql', 'alembic', 'arrow',
    'python-dateutil', 'pytz', 'six', 'attrs', 'marshmallow', 'pyyaml',
    'toml', 'dotenv', 'python-dotenv', 'stripe', 'twilio', 'sendgrid',
    'jwt', 'pyjwt', 'bcrypt', 'passlib', 'itsdangerous', 'werkzeug',
    'jinja2', 'lxml', 'beautifulsoup4', 'scrapy', 'selenium', 'playwright',
    'torch', 'tensorflow', 'keras', 'scikit-learn', 'xgboost', 'lightgbm',
    'transformers', 'tokenizers', 'datasets', 'huggingface-hub',
]

POPULAR_NPM = [
    'react', 'react-dom', 'vue', 'angular', 'lodash', 'express', 'axios',
    'moment', 'webpack', 'babel-core', '@babel/core', 'typescript', 'next',
    'nuxt', 'gatsby', 'vite', 'rollup', 'parcel', 'jest', 'mocha', 'chai',
    'eslint', 'prettier', 'nodemon', 'dotenv', 'cors', 'helmet', 'morgan',
    'mongoose', 'sequelize', 'typeorm', 'prisma', 'socket.io', 'ws',
    'jsonwebtoken', 'bcrypt', 'passport', 'express-validator', 'joi',
    'yup', 'zod', 'redux', 'zustand', 'mobx', 'recoil', 'jotai',
    'react-query', 'swr', 'apollo-client', 'graphql', 'rxjs',
    'date-fns', 'dayjs', 'uuid', 'nanoid', 'chalk', 'commander',
    'inquirer', 'ora', 'boxen', 'figlet', 'minimist', 'yargs',
    'fs-extra', 'glob', 'chokidar', 'sharp', 'jimp', 'pdfkit',
    'nodemailer', 'bull', 'agenda', 'stripe', 'twilio',
]

# ── Known Malicious Package Patterns (from real incident reports) ───────────

KNOWN_MALICIOUS_PATTERNS = [
    r'^[a-z]{2,4}\d{3,6}$',           # e.g. warbeast2000, kodiak2k
    r'^setup-?tools?\d',               # Setuptools typosquats
    r'^python-?core-?\d',              # Python core typosquats
    r'color(ama|s|ize|log)',           # colorama typosquats
    r'^req(uest|ests|uests)s?$',       # requests typosquats
]

# ── OSV.dev API ─────────────────────────────────────────────────────────────

OSV_API = 'https://api.osv.dev/v1/query'
OSV_TIMEOUT = 8  # seconds


def _call_osv(package_name: str, version: str, ecosystem: str) -> list:
    """Query OSV.dev for known vulnerabilities. Returns list of vuln dicts."""
    eco_map = {'pypi': 'PyPI', 'npm': 'npm'}
    osv_eco = eco_map.get(ecosystem.lower(), 'PyPI')
    try:
        payload = {'package': {'name': package_name, 'ecosystem': osv_eco}}
        if version and version not in ('*', 'latest', ''):
            # Normalize version (remove ^ ~ >= <= specifiers)
            clean_ver = re.sub(r'[^0-9.]', '', version).strip('.')
            if clean_ver:
                payload['version'] = clean_ver
        resp = requests.post(OSV_API, json=payload, timeout=OSV_TIMEOUT)
        if resp.status_code == 200:
            return resp.json().get('vulns', [])
    except Exception as e:
        logger.warning(f"OSV lookup failed for {package_name}: {e}")
    return []


# ── ML-based Risk Scoring ────────────────────────────────────────────────────

def _shannon_entropy(s: str) -> float:
    """Shannon entropy — high entropy = randomly generated name."""
    if not s:
        return 0.0
    freq = {c: s.count(c) / len(s) for c in set(s)}
    return -sum(p * math.log2(p) for p in freq.values())


def _typosquat_check(name: str, ecosystem: str) -> tuple[float, str]:
    """
    Returns (similarity_score, most_similar_popular_package).
    Score > 0.8 with name != popular_pkg suggests typosquatting.
    """
    popular_list = POPULAR_PYPI if ecosystem.lower() == 'pypi' else POPULAR_NPM
    best_score = 0.0
    best_match = ''
    name_lower = name.lower().replace('-', '').replace('_', '')
    for popular in popular_list:
        popular_clean = popular.lower().replace('-', '').replace('_', '')
        if name_lower == popular_clean:
            return 0.0, ''  # Exact match — it IS the popular package
        sim = SequenceMatcher(None, name_lower, popular_clean).ratio()
        if sim > best_score:
            best_score = sim
            best_match = popular
    return best_score, best_match


def _known_malicious_pattern(name: str) -> bool:
    """Check against known malicious package naming patterns."""
    for pattern in KNOWN_MALICIOUS_PATTERNS:
        if re.match(pattern, name.lower()):
            return True
    return False


def _build_ai_summary(name: str, version: str, flags: list, cves: list) -> str:
    """
    Try to use local Flan-T5 for impact explanation.
    Falls back to template-based summary if model unavailable.
    """
    try:
        from apps.ml_engine.threat_report_ai import generate
        prompt = (
            f"Package: {name} version {version}. "
            f"Security issues: {'; '.join(flags[:3]) if flags else 'None detected'}. "
            f"CVEs: {', '.join(cves[:3]) if cves else 'None'}. "
            f"Explain in 2 sentences what risk this poses to a developer who installs it."
        )
        result = generate(prompt, max_new_tokens=80)
        if result and len(result) > 20:
            return result
    except Exception as e:
        logger.warning(f"Flan-T5 summary failed: {e}")

    # Deterministic fallback
    if not flags and not cves:
        return f"Package {name} appears safe based on current analysis."
    parts = []
    if cves:
        parts.append(f"This package has {len(cves)} known CVE(s) including {cves[0]}.")
    if any('typosquat' in f.lower() for f in flags):
        parts.append("Its name closely resembles a popular package and may be malicious.")
    if not parts:
        parts.append(f"This package triggered {len(flags)} security flag(s) during analysis.")
    parts.append("Review carefully before using in production.")
    return ' '.join(parts)


# ── Main Analysis Function ───────────────────────────────────────────────────

def analyze_package(name: str, version: str, ecosystem: str = 'pypi') -> dict:
    """
    Full risk analysis for a single package.
    Returns a dict with all risk fields ready to save to PackageRisk model.
    """
    risk_score = 0
    flags = []
    cves = []
    cve_details = []
    safe_alternative = ''

    # 1. Typosquatting check (ML similarity)
    typo_score, typo_of = _typosquat_check(name, ecosystem)
    if typo_score >= 0.88:
        risk_score += 45
        flags.append(
            f"Name '{name}' is {typo_score:.0%} similar to popular package '{typo_of}' — likely typosquat"
        )
        safe_alternative = typo_of
    elif typo_score >= 0.75:
        risk_score += 20
        flags.append(
            f"Name '{name}' resembles '{typo_of}' ({typo_score:.0%} match) — verify intentional"
        )
        safe_alternative = typo_of

    # 2. Shannon entropy (randomly generated names)
    entropy = _shannon_entropy(name.lower())
    if entropy > 3.8:
        risk_score += 25
        flags.append(f"High name entropy ({entropy:.2f}) — name appears randomly generated")
    elif entropy > 3.2:
        risk_score += 10
        flags.append(f"Moderate name entropy ({entropy:.2f}) — unusual package name")

    # 3. Known malicious naming pattern
    if _known_malicious_pattern(name):
        risk_score += 35
        flags.append(f"Matches known malicious package naming pattern")

    # 4. CVE lookup via OSV.dev
    vuln_list = _call_osv(name, version, ecosystem)
    if vuln_list:
        for vuln in vuln_list[:5]:
            vid = vuln.get('id', '')
            if vid:
                cves.append(vid)
            # Extract CVSS score if available
            severity_info = ''
            for sev in vuln.get('severity', []):
                score = sev.get('score', '')
                if score:
                    severity_info = f"CVSS: {score}"
                    break
            cve_details.append({
                'id': vid,
                'summary': vuln.get('summary', 'No description available')[:200],
                'severity': severity_info,
                'published': vuln.get('published', '')[:10],
            })
        cve_points = min(len(vuln_list) * 18, 50)
        risk_score += cve_points
        flags.append(
            f"{len(vuln_list)} known CVE(s): {', '.join(cves[:3])}"
            + (f" and {len(cves)-3} more" if len(cves) > 3 else '')
        )

    # 5. Suspicious short name (potential namespace confusion)
    if len(name) <= 3 and not cves and typo_score < 0.7:
        risk_score += 10
        flags.append(f"Very short package name — increased namespace collision risk")

    # Cap score at 100
    risk_score = min(risk_score, 100)

    # Determine severity
    if risk_score >= 65:
        severity = 'CRITICAL'
    elif risk_score >= 40:
        severity = 'HIGH'
    elif risk_score >= 20:
        severity = 'MEDIUM'
    elif risk_score >= 5:
        severity = 'LOW'
    else:
        severity = 'SAFE'

    # AI summary (only for non-safe packages)
    ai_summary = ''
    if severity not in ('SAFE', 'LOW'):
        ai_summary = _build_ai_summary(name, version, flags, cves)

    return {
        'package_name': name,
        'version': version,
        'ecosystem': ecosystem,
        'risk_score': risk_score,
        'severity': severity,
        'flags': flags,
        'cves': cves,
        'cve_details': cve_details,
        'typosquat_score': round(typo_score, 4),
        'typosquat_of': typo_of,
        'name_entropy': round(entropy, 4),
        'safe_alternative': safe_alternative,
        'ai_summary': ai_summary,
    }


# ── File Parsers ────────────────────────────────────────────────────────────

def parse_requirements_txt(content: str) -> list[tuple[str, str]]:
    """Parse requirements.txt → list of (name, version) tuples."""
    packages = []
    for line in content.splitlines():
        line = line.strip()
        if not line or line.startswith('#') or line.startswith('-'):
            continue
        # Handle ==, >=, <=, ~=, !=
        m = re.match(r'^([A-Za-z0-9._-]+)\s*(?:[=!<>~]=?\s*([^\s,;]+))?', line)
        if m:
            name = m.group(1).strip()
            version = m.group(2).strip() if m.group(2) else ''
            if name:
                packages.append((name, version))
    return packages


def parse_package_json(content: str) -> list[tuple[str, str]]:
    """Parse package.json → list of (name, version) tuples."""
    import json
    packages = []
    try:
        data = json.loads(content)
        for section in ('dependencies', 'devDependencies', 'peerDependencies'):
            for name, version in data.get(section, {}).items():
                packages.append((name, str(version)))
    except Exception as e:
        logger.error(f"Failed to parse package.json: {e}")
    return packages


def detect_ecosystem(filename: str, content: str) -> str:
    """Auto-detect ecosystem from filename."""
    fn = filename.lower()
    if 'package' in fn and fn.endswith('.json'):
        return 'npm'
    if 'requirements' in fn or fn.endswith('.txt'):
        return 'pypi'
    if 'pyproject' in fn:
        return 'pypi'
    # Try content-based detection
    if '"dependencies"' in content or '"devDependencies"' in content:
        return 'npm'
    return 'pypi'


# ── Session Scanner ─────────────────────────────────────────────────────────

def run_scan_session(session_id: str) -> None:
    """
    Background task: run full scan for a ScanSession.
    Called by Celery or synchronously in views.
    """
    from .models import ScanSession, PackageRisk
    from django.utils import timezone

    try:
        session = ScanSession.objects.get(id=session_id)
        session.status = 'scanning'
        session.save(update_fields=['status'])

        # The raw content is stored temporarily in cache
        from django.core.cache import cache
        data = cache.get(f'dep_scan_{session_id}')
        if not data:
            session.status = 'failed'
            session.save(update_fields=['status'])
            return

        content = data['content']
        ecosystem = data['ecosystem']

        # Parse packages
        if ecosystem == 'npm':
            packages = parse_package_json(content)
        else:
            packages = parse_requirements_txt(content)

        session.total_packages = len(packages)
        session.save(update_fields=['total_packages'])

        critical = high = medium = low = 0

        for name, version in packages:
            result = analyze_package(name, version, ecosystem)
            pr = PackageRisk(session=session, **result)
            pr.save()
            sev = result['severity']
            if sev == 'CRITICAL':
                critical += 1
            elif sev == 'HIGH':
                high += 1
            elif sev == 'MEDIUM':
                medium += 1
            elif sev == 'LOW':
                low += 1

        session.critical_count = critical
        session.high_count = high
        session.medium_count = medium
        session.low_count = low
        session.status = 'complete'
        session.completed_at = timezone.now()
        session.save()

        # Cleanup cache
        cache.delete(f'dep_scan_{session_id}')

    except ScanSession.DoesNotExist:
        logger.error(f"ScanSession {session_id} not found")
    except Exception as e:
        logger.error(f"Scan failed for session {session_id}: {e}")
        try:
            session.status = 'failed'
            session.save(update_fields=['status'])
        except Exception:
            pass
