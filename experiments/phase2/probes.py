"""Read-only Phase 2 diagnostics. Run with python -B experiments/phase2/probes.py."""
import csv
import gzip
import hashlib
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from corpus import CORPUS, canonical, load, name_values
from evaluate import independent_name_distance
from fixtures import read_frozen
from run import COMPARISON, frozen_selection, outcome_hash
from search import Engine


# Authored after v1. These probes diagnose a gap, not an independent test set.
FRAGMENTS = {
    "Kaveriya Tradng": ("kaveriya", "trading"),
    "Falcorny Healthcare": ("falconry", "healthcare"),
    "Everlne Foods": ("everline", "foods"),
    "Manthan Logistcs": ("manthan", "logistics"),
    "Textiles Chandka": ("chandika", "textiles"),
    "Girnar Infrra": ("girnar", "infra"),
}
ABSENT = ("Everline Goods", "Falconry Healthcarexpress", "Kaveriya Finance",
          "Manthan Logic", "Chandika Motors", "Girnar Power")


def compact_bytes(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def data_check():
    with CORPUS.open(encoding="utf-8", newline="") as source:
        header, *rows = csv.reader(source, strict=True)
    rows.sort(key=lambda row: row[0])
    ordered = compact_bytes([header, *rows])
    objects = compact_bytes([dict(zip(header, row)) for row in rows])
    print("Sorted field digest", hashlib.sha256(ordered).hexdigest())
    print("JSON and gzip-9 bytes", len(objects), len(gzip.compress(objects, compresslevel=9, mtime=0)))


def prefix_counts(pairs, prefix):
    starts = {n for n, text in pairs if text.startswith(prefix)}
    word_starts = {n for n, text in pairs if any(w.startswith(prefix) for w in text.split())}
    infix = {n for n, text in pairs if prefix in text}
    return len(starts), len(word_starts), len(infix)


def prefix_review(pairs, records):
    for query in ("gir", "ind", "agr", "sof", "nar", "priv"):
        print("Name start / word start / substring", query, prefix_counts(pairs, query))
    for size in (2, 3, 4, 5):
        keys = {text[:size] for _, text in pairs}
        results = [prefix_counts(pairs, q) for q in keys]
        print("Name prefix length, distinct queries, summed memberships",
              size, len(keys), [sum(column) for column in zip(*results)])
    for size in (4, 5, 6, 7, 8, 10, 12, 16, 20, 21):
        counts = Counter(r.number[:size] for r in records)
        masked = defaultdict(set)
        for prefix in counts:
            for i in range(size):
                masked[i, prefix[:i] + prefix[i + 1:]].add(prefix)
        adjacent = [group for group in masked.values() if len(group) > 1]
        near = {key for group in adjacent for key in group if counts[key] == 1}
        edges = sum(len(group) * (len(group) - 1) // 2 for group in adjacent)
        print("ID length / shared keys / one-substitution pairs / exposed unique keys",
              size, sum(count > 1 for count in counts.values()), edges, len(near))


def fragment_review(pairs, engine):
    # A diagnostic set intersection over words within one original name field.
    # It deliberately ignores the ordering and rendering of production results.
    vocabulary = {word for _, text in pairs for word in text.split()}
    for query in (*FRAGMENTS, *ABSENT):
        left, right = query.casefold().split()
        corrections = set()
        for anchor, changed in ((left, right), (right, left)):
            if anchor in vocabulary and len(changed) >= 4:
                for word in vocabulary:
                    if independent_name_distance(changed, word) == 1:
                        corrections.add(frozenset((anchor, word)))
        possible = {n for n, name in pairs if any(terms <= set(name.split()) for terms in corrections)}
        wanted = set(FRAGMENTS.get(query, (left, right)))
        labelled = {n for n, name in pairs if wanted <= set(name.split())}
        if query in ABSENT:
            assert not labelled, query
        else:
            assert labelled, query
        print("Fragment, labelled / v1 / probe expected / probe other", query, len(labelled),
              len(engine.search(query).hits), len(possible & labelled), len(possible - labelled))


def result_review(engine, cases):
    results = {case["id"]: engine.search(case["query"], case["filters"]) for case in cases}
    reference = json.loads(COMPARISON.read_text(encoding="utf-8"))
    digest = outcome_hash(results)
    if digest != reference["outcome_sha256"][engine.config.name]:
        raise ValueError("Replay differs from the saved Phase 1 outcomes")
    print("Unchanged v1 outcomes", len(results), digest)
    for term in ("healthcare", "textiles", "foods"):
        ids = {n for n, _, text in engine.name_rows if term in canonical(text).split()}
        print("Industry word, source / v1", term, len(ids), len(engine.search(term).hits))
    exact = [case for case in cases if case["category"] == "exact_name"]
    counts = Counter()
    for case in exact:
        hits = results[case["id"]].hits
        observed = {h.number for h in hits if any(e.mode == "exact" for e in h.evidence)}
        assert observed == set(case["expected"]), case["id"]
        counts["queries_with_extras"] += len(hits) > len(observed)
        counts["extra_ids"] += len(hits) - len(observed)
    print("Exact names", len(exact), dict(counts))
    for query, filters in (
        ("Falconry India Private Limited", {}),
        ("Falconry India Private Limited", {"state": "Karnataka"}),
        ("Kaveriya Chemicals Private Limited", {}),
        ("Kaveriya Chemicals Private Limited", {"state": "Gujarat"}),
        ("Chandika Textiles Private Limited", {"state": "Delhi"}),
    ):
        outcome = engine.search(query, filters)
        print(query, filters, outcome.state, [(h.number, h.evidence[0].mode) for h in outcome.hits])
    shared = Counter()
    for row in engine.records.values():
        overlap = set(canonical(row.current).split()) & set(canonical(row.former).split())
        shared.update(overlap - {"private", "limited", "india"})
    print("Words shared within a company's two name fields", sorted(shared.items()))


if __name__ == "__main__":
    records = load()
    cases, manifest = read_frozen(records)
    _, config = frozen_selection(manifest)
    engine = Engine(records, config)
    pairs = [(n, canonical(text)) for n, _, text in name_values(records)]
    data_check()
    prefix_review(pairs, records)
    fragment_review(pairs, engine)
    result_review(engine, cases)
