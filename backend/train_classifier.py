"""Train an optional scikit-learn industry model from reviewed labeled CSV data.

CSV columns: text, industry. At least 10 reviewed examples per supported category
are required. Demo mock records should not be treated as training labels.
"""
from __future__ import annotations

import argparse
import csv
from collections import Counter
from pathlib import Path

from .classification import CATEGORIES


def train(csv_path, output_path):
    try:
        from joblib import dump
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.linear_model import LogisticRegression
        from sklearn.pipeline import Pipeline
    except ImportError as exc:
        raise RuntimeError("Install optional dependencies with: pip install -r requirements-ml.txt") from exc

    texts, labels = [], []
    with Path(csv_path).open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not {"text", "industry"}.issubset(set(reader.fieldnames or [])):
            raise ValueError("Training CSV needs text and industry columns")
        for row in reader:
            text, label = str(row.get("text", "")).strip(), str(row.get("industry", "")).strip()
            if text and label in CATEGORIES:
                texts.append(text)
                labels.append(label)
    counts = Counter(labels)
    insufficient = {name: counts.get(name, 0) for name in CATEGORIES if counts.get(name, 0) < 10}
    if insufficient:
        raise ValueError("Need at least 10 reviewed rows in every supported category; counts: " + repr(counts))

    model = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), strip_accents="unicode", min_df=1)),
        ("classifier", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
    ])
    model.fit(texts, labels)
    output = Path(output_path)
    output.parent.mkdir(parents=True, exist_ok=True)
    dump(model, output)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_path", help="Reviewed CSV containing text,industry columns")
    parser.add_argument("--output", default="backend/data/industry_model.joblib")
    args = parser.parse_args()
    print(f"Trained model written to {train(args.csv_path, args.output)}")
