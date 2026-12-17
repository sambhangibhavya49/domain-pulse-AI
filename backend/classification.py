"""Explainable industry classification with an optional trained scikit-learn model.

No trained model is shipped because the repository contains demo examples, not a
sufficiently representative labeled corpus. The deterministic taxonomy is the
safe baseline. A trained Pipeline can be opted into with INDUSTRY_MODEL_PATH.
"""
from __future__ import annotations

import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Iterable

CATEGORIES = (
    "Healthcare",
    "Artificial Intelligence",
    "Finance",
    "Education",
    "Technology",
    "Renewable Energy",
    "E-commerce",
)

INDUSTRY_TERMS = {
    "Healthcare": (
        "healthcare", "health care", "digital health", "medical", "medicine",
        "medtech", "telemedicine", "telehealth", "patient", "diagnostic",
        "diagnostics", "clinic", "hospital", "pharma", "wellness", "biotech",
    ),
    "Artificial Intelligence": (
        "artificial intelligence", "ai", "machine learning", "ml", "deep learning",
        "neural", "neural network", "llm", "generative ai", "computer vision",
        "natural language processing", "automation intelligence",
    ),
    "Finance": (
        "finance", "financial", "fintech", "banking", "payment", "payments",
        "insurance", "investment", "crypto", "cryptocurrency", "blockchain",
        "budget", "lending", "wealth", "accounting", "trading",
    ),
    "Education": (
        "education", "edtech", "learning", "e-learning", "elearning", "school",
        "student", "curriculum", "course", "tutoring", "teaching", "lms",
        "training", "skill development",
    ),
    "Technology": (
        "technology", "software", "cloud", "saas", "api", "developer", "devops",
        "cybersecurity", "cyber security", "security", "data platform", "hosting",
        "infrastructure", "network", "integration", "application",
    ),
    "Renewable Energy": (
        "renewable energy", "clean energy", "solar", "wind energy", "wind turbine",
        "battery", "energy storage", "sustainability", "green energy", "hydrogen",
        "carbon", "climate tech", "electric vehicle",
    ),
    "E-commerce": (
        "e-commerce", "ecommerce", "online store", "storefront", "retail",
        "marketplace", "shopping", "commerce", "d2c", "direct to consumer",
        "merchant", "product catalog",
    ),
}

SEARCH_SYNONYMS = {
    "ai": ("artificial intelligence", "machine learning", "ml", "neural", "deep learning", "llm"),
    "artificial intelligence": ("ai", "machine learning", "ml", "neural", "deep learning"),
    "ml": ("machine learning", "ai", "artificial intelligence", "neural network"),
    "health": ("healthcare", "health care", "medical", "medtech", "telemedicine", "patient"),
    "healthcare": ("health", "health care", "medical", "medtech", "telemedicine"),
    "fintech": ("finance", "financial", "payments", "banking", "payment"),
    "finance": ("fintech", "financial", "payment", "banking", "investment"),
    "edtech": ("education", "learning", "school", "course", "student"),
    "education": ("edtech", "learning", "school", "course", "training"),
    "tech": ("technology", "software", "cloud", "saas", "developer"),
    "technology": ("tech", "software", "cloud", "saas", "cybersecurity"),
    "renewable": ("clean energy", "solar", "wind energy", "battery", "sustainability"),
    "energy": ("renewable energy", "clean energy", "solar", "wind", "battery"),
    "e-commerce": ("ecommerce", "online store", "retail", "marketplace", "d2c"),
    "ecommerce": ("e-commerce", "online store", "retail", "marketplace", "d2c"),
    "retail": ("e-commerce", "ecommerce", "online store", "marketplace", "shopping"),
    "crypto": ("cryptocurrency", "blockchain", "finance", "fintech"),
    "medical": ("healthcare", "health care", "patient", "diagnostic", "medtech"),
    "solar": ("renewable energy", "clean energy", "battery", "sustainability"),
}


def _phrase_present(phrase: str, text: str) -> bool:
    phrase = phrase.casefold().strip()
    if not phrase:
        return False
    # Phrases and abbreviations need word boundaries to avoid e.g. "ai" in "retail".
    return bool(re.search(r"(?<![a-z0-9])" + re.escape(phrase) + r"(?![a-z0-9])", text))


def _model_pipeline():
    path = os.getenv("INDUSTRY_MODEL_PATH", "").strip()
    if not path or not Path(path).is_file():
        return None
    try:
        import joblib  # optional dependency, installed with requirements-ml.txt
        return joblib.load(path)
    except Exception:
        return None


@lru_cache(maxsize=1)
def _cached_model():
    return _model_pipeline()


def classify_industry(domain: str, description: str = "", keywords: Iterable[str] = ()) -> dict:
    """Return industry, confidence, evidence, and method for a domain record."""
    keyword_list = [str(item) for item in (keywords or []) if str(item).strip()]
    text = " ".join([str(domain or ""), str(description or ""), *keyword_list]).casefold()

    model = _cached_model()
    if model is not None:
        try:
            probabilities = model.predict_proba([text])[0]
            labels = list(model.classes_)
            best_index = int(probabilities.argmax())
            label = str(labels[best_index])
            confidence = float(probabilities[best_index])
            if label in CATEGORIES and confidence >= 0.45:
                return {
                    "industry": label,
                    "confidence": round(min(confidence, 1.0), 4),
                    "evidence": [],
                    "method": "trained_ml",
                }
        except Exception:
            pass

    scores = {}
    evidence_by_industry = {}
    for industry, terms in INDUSTRY_TERMS.items():
        hits = [term for term in terms if _phrase_present(term, text)]
        scores[industry] = len(hits)
        evidence_by_industry[industry] = hits

    best_score = max(scores.values(), default=0)
    if best_score == 0:
        # Technology is the conservative default category for generic software/domain
        # signals, but the low confidence makes the uncertainty explicit.
        return {
            "industry": "Technology",
            "confidence": 0.25,
            "evidence": [],
            "method": "taxonomy_fallback",
        }

    winners = [name for name, score in scores.items() if score == best_score]
    # Stable tie-breaking keeps results deterministic and avoids noisy category flips.
    winner = winners[0]
    total_hits = sum(scores.values())
    confidence = min(0.95, 0.48 + min(best_score, 4) * 0.09 + (0.08 if len(winners) == 1 else 0))
    if total_hits > best_score:
        confidence = max(0.42, confidence - 0.08)
    return {
        "industry": winner,
        "confidence": round(confidence, 4),
        "evidence": evidence_by_industry[winner],
        "method": "taxonomy",
    }


def expand_search_terms(query: str, maximum: int = 30) -> list[str]:
    """Expand search terms with a bounded, deterministic synonym dictionary."""
    query = " ".join(str(query or "").casefold().split())
    if not query:
        return []
    terms = [query]
    if query in SEARCH_SYNONYMS:
        terms.extend(SEARCH_SYNONYMS[query])
    # Expand meaningful individual tokens too, while omitting one-character noise.
    for token in re.findall(r"[a-z0-9][a-z0-9+.-]*", query):
        if len(token) > 1:
            terms.append(token)
            terms.extend(SEARCH_SYNONYMS.get(token, ()))
    seen = set()
    result = []
    for term in terms:
        term = " ".join(term.split())
        if term and term not in seen:
            seen.add(term)
            result.append(term)
        if len(result) >= maximum:
            break
    return result


def normalize_industry(value: str) -> str | None:
    value = " ".join(str(value or "").casefold().replace("&", "and").split())
    aliases = {
        "all": "ALL", "health": "Healthcare", "healthcare": "Healthcare",
        "health care": "Healthcare", "ai": "Artificial Intelligence",
        "artificial intelligence": "Artificial Intelligence", "machine learning": "Artificial Intelligence",
        "finance": "Finance", "fintech": "Finance", "financial technology": "Finance",
        "education": "Education", "edtech": "Education", "technology": "Technology",
        "tech": "Technology", "renewable energy": "Renewable Energy",
        "clean energy": "Renewable Energy", "e-commerce": "E-commerce",
        "ecommerce": "E-commerce", "retail": "E-commerce",
    }
    return aliases.get(value)
