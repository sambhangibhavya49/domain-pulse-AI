"""Transparent heuristic lead scoring; these are research-priority signals, not guarantees."""
from __future__ import annotations

import math
import re
from datetime import datetime, timezone


def _as_utc(value):
    if isinstance(value, datetime):
        parsed = value
    else:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def score_domain(domain: str, registered_at, classification_confidence: float, evidence=(), tld: str = "") -> dict:
    """Calculate a reproducible 0–100 relevance score with five explicit factors.

    Weights: recency 30, category evidence 30, classifier confidence 20,
    domain lexical quality 10, and TLD match 10. The result is a heuristic for
    discovery prioritization, not a prediction that a business exists or will succeed.
    """
    now = datetime.now(timezone.utc)
    registered = _as_utc(registered_at)
    age_days = max(0.0, (now - registered).total_seconds() / 86400.0)
    recency = 30.0 * max(0.0, 1.0 - age_days / 30.0)

    evidence_count = len(set(str(item).casefold() for item in (evidence or []) if str(item).strip()))
    category_evidence = min(30.0, evidence_count * 7.5)
    confidence = max(0.0, min(1.0, float(classification_confidence or 0.0)))
    classifier = 20.0 * confidence

    bare = str(domain or "").split(".")[0].casefold()
    lexical = 10.0
    if not 4 <= len(bare) <= 16:
        lexical -= 2.5
    if "-" in bare:
        lexical -= 2.0
    if any(character.isdigit() for character in bare):
        lexical -= 2.0
    if re.search(r"[^a-z0-9-]", bare):
        lexical -= 3.5
    lexical = max(0.0, lexical)

    tld_value = (tld or ("." + domain.rsplit(".", 1)[-1] if "." in domain else "")).casefold().lstrip(".")
    # This component represents common market adoption, not an assertion of authority.
    tld_signal = 10.0 if tld_value in {"com", "ai", "io", "tech"} else 7.0

    factors = {
        "recency": round(recency, 2),
        "categoryEvidence": round(category_evidence, 2),
        "classificationConfidence": round(classifier, 2),
        "domainQuality": round(lexical, 2),
        "tldSignal": round(tld_signal, 2),
    }
    total = max(0, min(100, int(round(sum(factors.values())))))
    if total >= 80:
        explanation = "High research priority under the configured recency, category-evidence, and domain-quality heuristic."
    elif total >= 50:
        explanation = "Moderate research priority; review the classification evidence and available registration details."
    else:
        explanation = "Speculative research lead with limited recency or category evidence; verify before outreach."
    return {"score": total, "factors": factors, "explanation": explanation}
