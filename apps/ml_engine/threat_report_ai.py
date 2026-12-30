"""
Local Threat AI — powered by google/flan-t5-base (HuggingFace Transformers)
Runs 100% offline on CPU. No API key required.
Used for Stage 2 (threat analysis) and Stage 4 (incident report generation)
in the Autonomous Threat Response Pipeline.

Model: google/flan-t5-base
- Size: ~250 MB (downloaded once, cached locally)
- Inference: CPU, ~2-8s per generation
- Task: text2text-generation (instruction-following)
- License: Apache 2.0
"""
import logging
import os
import threading
from typing import Optional

logger = logging.getLogger(__name__)

# ── Singleton pattern — model loaded once per process ──────────────
_pipeline = None
_pipeline_lock = threading.Lock()

MODEL_ID = "google/flan-t5-base"
CACHE_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "ml_models", "saved_models", "hf_cache"
)


def _load_pipeline():
    """Load flan-t5 tokenizer + model (once). Thread-safe singleton."""
    global _pipeline
    if _pipeline is not None:
        return _pipeline

    with _pipeline_lock:
        if _pipeline is not None:
            return _pipeline
        try:
            from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
            import torch

            logger.info(f"[ThreatAI] Loading {MODEL_ID} from cache/hub...")
            os.makedirs(CACHE_DIR, exist_ok=True)

            tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, cache_dir=CACHE_DIR)
            model     = AutoModelForSeq2SeqLM.from_pretrained(MODEL_ID, cache_dir=CACHE_DIR)
            model.eval()

            device_name = 'cuda' if torch.cuda.is_available() else 'cpu'
            if torch.cuda.is_available():
                model = model.to('cuda')

            # Store tokenizer + model together
            _pipeline = {'tokenizer': tokenizer, 'model': model, 'device': device_name}
            logger.info(f"[ThreatAI] {MODEL_ID} loaded on {device_name.upper()}")
        except Exception as e:
            logger.error(f"[ThreatAI] Failed to load {MODEL_ID}: {e}")
            _pipeline = None
    return _pipeline


def generate(prompt: str, max_new_tokens: int = 300, temperature: float = 0.7) -> Optional[str]:
    """
    Run inference using flan-t5-base (direct model.generate — transformers v5 compatible).
    Returns generated text or None if model unavailable.
    """
    bundle = _load_pipeline()
    if bundle is None:
        return None
    try:
        import torch
        tokenizer = bundle['tokenizer']
        model     = bundle['model']
        device    = bundle['device']

        inputs = tokenizer(
            prompt,
            return_tensors='pt',
            max_length=512,
            truncation=True,
        )
        if device == 'cuda':
            inputs = {k: v.to('cuda') for k, v in inputs.items()}

        with torch.no_grad():
            outputs = model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                num_beams=4,
                early_stopping=True,
                do_sample=False,         # deterministic for reliability
                no_repeat_ngram_size=3,
            )

        text = tokenizer.decode(outputs[0], skip_special_tokens=True).strip()
        return text if text else None
    except Exception as e:
        logger.error(f"[ThreatAI] Inference error: {e}")
        return None


def is_available() -> bool:
    """Check if the local AI model is ready."""
    return _load_pipeline() is not None


# ── Cybersecurity-specific generation helpers ──────────────────────

def analyze_threat(
    ioc_type: str,
    ioc_value: str,
    detected_class: str,
    confidence: float,
    is_zero_day: bool,
    mitre_techniques: list,
    historical_summary: str,
) -> str:
    """
    Stage 2: Generate a concise 3-sentence threat analysis.
    Falls back to a deterministic template if model unavailable.
    """
    prompt = (
        f"You are a cybersecurity analyst. Analyze this threat and provide 3 sentences covering "
        f"what it does, the attack vector, and the business impact.\n\n"
        f"Threat details: Type={ioc_type}, Value={ioc_value[:60]}, "
        f"Class={detected_class}, Confidence={confidence:.0%}, "
        f"Zero-day={'yes' if is_zero_day else 'no'}, "
        f"MITRE={', '.join(mitre_techniques[:3]) if mitre_techniques else 'unknown'}, "
        f"History={historical_summary[:120]}\n\n"
        f"Analysis:"
    )

    result = generate(prompt, max_new_tokens=150, temperature=0.6)

    if result:
        return result

    # Deterministic fallback (no model needed)
    ATTACK_DESC = {
        "Phishing":       "social engineering to steal credentials via deceptive emails/pages",
        "DDoS":           "overwhelming the target with traffic to cause service outages",
        "Brute Force":    "systematically trying passwords to gain unauthorized access",
        "SQL Injection":  "injecting malicious SQL to extract or corrupt database data",
        "Malware":        "malicious code execution to compromise the host system",
        "Ransomware":     "encrypting files and demanding payment for decryption",
        "Data Extortion": "exfiltrating sensitive data for financial extortion",
        "Botnet":         "using a network of infected machines for coordinated attacks",
        "Clean":          "normal traffic with no malicious indicators",
    }
    desc = ATTACK_DESC.get(detected_class, "performing an unknown malicious activity")
    zero_note = " This appears to be a novel zero-day pattern not matching known signatures." if is_zero_day else ""
    hist_note = f" {historical_summary[:80]}..." if "MATCH" in historical_summary else " This is a newly observed threat."

    return (
        f"This {detected_class} attack ({confidence:.0%} confidence) involves {desc}.{zero_note} "
        f"The attack uses techniques {', '.join(mitre_techniques[:2]) if mitre_techniques else 'N/A'} "
        f"to target the organization's systems and data.{hist_note}"
    )


def generate_incident_report(
    ioc_type: str,
    ioc_value: str,
    detected_class: str,
    confidence: float,
    is_zero_day: bool,
    anomaly_score: float,
    mitre_techniques: list,
    vulnerability_type: str,
    historical_summary: str,
    response_action: str,
    firewall_rule: str,
    expert_required: bool,
    expert_notes: str,
    model_used: str,
    analysis_notes: str,
    pipeline_status: str,
) -> str:
    """
    Stage 4: Generate a full incident response report.
    Uses flan-t5-base for the Executive Summary section.
    Remaining sections use structured templates for reliability.
    """
    action_label = response_action.replace("_", " ").upper()

    # Use local AI for the executive summary paragraph only
    summary_prompt = (
        f"Write a 2-sentence executive summary for a cybersecurity incident report. "
        f"A {detected_class} attack was detected on {ioc_type} '{ioc_value[:40]}' "
        f"with {confidence:.0%} confidence. "
        f"The autonomous system responded with: {action_label}. "
        f"Summary:"
    )
    ai_summary = generate(summary_prompt, max_new_tokens=100, temperature=0.5)

    if not ai_summary:
        ai_summary = (
            f"CyberSandbox Autonomous AI detected a **{detected_class}** threat on "
            f"`{ioc_value[:60]}` with **{confidence:.0%}** confidence using {model_used}. "
            f"The system automatically responded with **{action_label}**."
        )

    # Recommendation prompt
    rec_prompt = (
        f"Give 3 short security recommendations to prevent future {detected_class} attacks. "
        f"Be specific and technical. Use bullet points."
    )
    ai_recs = generate(rec_prompt, max_new_tokens=120, temperature=0.5)

    if not ai_recs:
        RECS = {
            "Phishing":       "- Enable DMARC/DKIM/SPF email policies\n- Deploy anti-phishing gateway\n- Conduct regular phishing simulation training",
            "DDoS":           "- Configure rate limiting and traffic scrubbing\n- Enable CDN-level DDoS protection\n- Set up anycast failover routing",
            "Brute Force":    "- Enforce MFA on all accounts\n- Implement account lockout after 5 failures\n- Deploy geo-blocking for unusual login origins",
            "SQL Injection":  "- Use parameterized queries exclusively\n- Deploy a Web Application Firewall (WAF)\n- Perform regular SAST/DAST scans",
            "Malware":        "- Enable application whitelisting\n- Deploy EDR solution on all endpoints\n- Enforce least-privilege execution policies",
            "Ransomware":     "- Maintain offline 3-2-1 backup strategy\n- Disable SMBv1 and unnecessary file shares\n- Segment network to limit lateral movement",
            "Data Extortion": "- Enable DLP (Data Loss Prevention) policies\n- Monitor outbound traffic for large transfers\n- Encrypt sensitive data at rest and in transit",
            "Botnet":         "- Block known C2 IP ranges at perimeter\n- Monitor DNS for unusual resolution patterns\n- Deploy network traffic anomaly detection",
        }
        ai_recs = RECS.get(detected_class, "- Review security policies\n- Update threat signatures\n- Conduct incident response drill")

    # Build the full markdown report
    zero_day_section = (
        f"\n> ⚠️ **Zero-Day Alert**: Isolation Forest anomaly score **{anomaly_score:.3f}** — "
        f"this pattern does not match any known attack signature. Treat with highest priority.\n"
        if is_zero_day else ""
    )

    firewall_section = (
        f"```bash\n{firewall_rule}\n```"
        if firewall_rule
        else "_No firewall rule applied (confidence below auto-block threshold)._"
    )

    expert_section = (
        f"\n## 7. ⚠️ Expert Action Required\n\n"
        f"> **Reason:** {expert_notes}\n\n"
        f"Please review this incident and take manual action based on the context above."
        if expert_required else ""
    )

    status_emoji = {"completed": "✅", "partial_failure": "⚠️", "failed": "❌", "running": "🔄"}.get(pipeline_status, "✅")

    formatted_mitre = [
        f"{t.get('id', '')} - {t.get('name', '')}" if isinstance(t, dict) else str(t)
        for t in mitre_techniques
    ]

    report = f"""# 🤖 Autonomous Threat Response Report

---

## 1. Executive Summary

{ai_summary}
{zero_day_section}
| Field | Value |
|---|---|
| **Pipeline Status** | {status_emoji} {pipeline_status.replace('_', ' ').title()} |
| **ML Model** | {model_used} |
| **Response Action** | {action_label} |
| **Timestamp** | Auto-generated by CyberSandbox AI Engine |

---

## 2. Detection Results

| Parameter | Value |
|---|---|
| IoC Type | `{ioc_type}` |
| IoC Value | `{ioc_value}` |
| Detected Class | **{detected_class}** |
| Confidence | **{confidence:.0%}** |
| Zero-Day Anomaly | {'**YES** ⚠️' if is_zero_day else 'NO'} |
| Anomaly Score | `{anomaly_score:.4f}` |
| Model Used | `{model_used}` |

---

## 3. Threat Analysis

{analysis_notes}

**Vulnerability Classification:** {vulnerability_type}

**Historical Context:** {historical_summary}

**MITRE ATT&CK Techniques:**
{chr(10).join(f'- `{t}`' for t in formatted_mitre) if formatted_mitre else '- None mapped'}

---

## 4. Autonomous Response Taken

**Action:** `{action_label}`

**Firewall / Isolation Rule:**
{firewall_section}

---

## 5. Indicators of Compromise

| Field | Value |
|---|---|
| Type | `{ioc_type}` |
| Value | `{ioc_value}` |
| Attack Class | `{detected_class}` |
| MITRE Techniques | `{', '.join(formatted_mitre) if formatted_mitre else 'N/A'}` |

---

## 6. Recommendations

{ai_recs}
{expert_section}

---
*Generated by CyberSandbox Autonomous AI Engine — {model_used} + Flan-T5 (local)*
"""
    return report.strip()
