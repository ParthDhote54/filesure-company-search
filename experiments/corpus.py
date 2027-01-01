"""Read the experiment corpus and describe search-specific collisions."""

import csv
import hashlib
import itertools
import json
import re
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CORPUS = ROOT / "input" / "companies.csv"
NUMBER = re.compile(r"[A-Z][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}")
FIELDS = ("company_number", "name", "old_name", "state", "incorporated", "status",
          "paid_up_capital_inr")
SUFFIX = re.compile(r"(?:^| )(?:private limited|limited)$")


@dataclass(frozen=True, slots=True)
class Company:
    number: str
    current: str
    former: str
    state: str
    incorporated: str
    status: str
    capital: int


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(path=CORPUS):
    with path.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        if tuple(reader.fieldnames or ()) != FIELDS:
            raise ValueError("Unexpected company CSV header")
        records = []
        numbers = set()
        for row in reader:
            if None in row or any(row[field] is None for field in FIELDS):
                raise ValueError(f"Malformed company CSV row {reader.line_num}")
            number, name, old, state, incorporated, status, capital = (row[f] for f in FIELDS)
            if not NUMBER.fullmatch(number) or number in numbers or not all((name, state, status)):
                raise ValueError(f"Invalid company identity at CSV row {reader.line_num}")
            date.fromisoformat(incorporated)
            records.append(Company(number, name, old, state, incorporated, status, int(capital)))
            numbers.add(number)
    if len(records) != 600:
        raise ValueError(f"Expected 600 assignment records, found {len(records)}")
    return tuple(records)


def literal(value):
    return " ".join(value.casefold().split())


def punctuated(value):
    return " ".join(re.sub(r"[^\w]+|_", " ", value.casefold()).split())


def expand_suffix(value):
    value = re.sub(r"\bltd$", "limited", value)
    return re.sub(r"\bpvt(?= limited$)", "private", value)


def canonical(value):
    return expand_suffix(punctuated(value))


def without_suffix(value):
    return SUFFIX.sub("", value).rstrip()


def name_values(records):
    for company in records:
        yield company.number, "current", company.current
        if company.former:
            yield company.number, "former", company.former


def name_groups(records, transform):
    buckets = defaultdict(list)
    for number, field, label in name_values(records):
        buckets[transform(label)].append((number, field, label))
    return buckets


def collision_pairs(buckets):
    return {
        pair for members in buckets.values()
        for pair in itertools.combinations(sorted({number for number, _, _ in members}), 2)
    }


def number_distance_one(a, b):
    """Check one insertion, deletion, substitution or adjacent transposition."""
    if abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        differences = [i for i, (left, right) in enumerate(zip(a, b)) if left != right]
        if len(differences) == 1:
            return True
        if len(differences) == 2:
            i, j = differences
            return j == i + 1 and a[i] == b[j] and a[j] == b[i]
        return False
    if len(a) > len(b):
        a, b = b, a
    i = next((i for i, (left, right) in enumerate(zip(a, b)) if left != right), len(a))
    return a[i:] == b[i + 1:]


def number_profile(records):
    numbers = sorted(record.number for record in records)
    distances = Counter()
    closest = []
    midpoints = []
    for a, b in itertools.combinations(numbers, 2):
        differences = [i for i, (left, right) in enumerate(zip(a, b)) if left != right]
        distance = len(differences)
        if distance <= 6:
            closest.append((distance, a, b))
        if distance == 2:
            i = differences[0]
            midpoints.append({"query": a[:i] + b[i] + a[i + 1:], "numbers": [a, b]})
        distances[distance] += 1
    deletions = defaultdict(set)
    for number in numbers:
        for i in range(len(number)):
            deletions[number[:i] + number[i + 1:]].add(number)
    shared_deletions = {key: sorted(ids) for key, ids in deletions.items() if len(ids) > 1}
    prefixes = {}
    for length in (2, 4, 6, 8, 10, 12, 14, 16, 19, 20):
        groups = Counter(n[:length] for n in numbers)
        sample, maximum = sorted(groups.items(), key=lambda pair: (-pair[1], pair[0]))[0]
        prefixes[length] = {"groups": len(groups), "ambiguous": sum(n > 1 for n in groups.values()),
                            "max_candidates": maximum, "example": sample}
    return {
        "lengths": dict(Counter(map(len, numbers))),
        "pairs": sum(distances.values()), "hamming": dict(sorted(distances.items())),
        "single_adjacent_swap_pairs": sum(number_distance_one(a, b)
                                         for distance, a, b in closest if distance == 2),
        "shared_one_deletion_count": len(shared_deletions),
        "shared_one_deletion_examples": dict(list(shared_deletions.items())[:4]),
        "two_substitution_midpoints": midpoints[:6],
        "min_hamming": min(distances), "closest_examples": sorted(closest)[:6],
        "prefixes": prefixes,
    }


def normalization_probes(records):
    target = "Kaveriya Trading Private Limited"
    probes = (
        ("case", target.swapcase(), target, str.casefold),
        ("edge whitespace", f"  {target} ", target, str.strip),
        ("repeated whitespace", target.replace(" ", "   "), target, literal),
        ("punctuation", "Kaveriya-Trading Private Limited", target, punctuated),
        ("parentheses", "Girnar Infra India Limited", "Girnar Infra (India) Limited", punctuated),
        ("Pvt", "Kaveriya Trading Pvt Limited", target, canonical),
        ("Ltd", "Kaveriya Trading Private Ltd", target, canonical),
        ("token order", "Trading Kaveriya Limited Private", target,
         lambda s: " ".join(sorted(canonical(s).split()))),
        ("suffix removal", "Manthan Logistics", "Manthan Logistics Private Limited",
         lambda s: without_suffix(canonical(s))),
    )
    source = list(name_values(records))
    output = []
    for kind, query, intended_literal, transform in probes:
        before = {n for n, _, name in source if name == query}
        expected = {n for n, _, name in source if name == intended_literal}
        after = {n for n, _, name in source if transform(name) == transform(query)}
        output.append({"transform": kind, "query": query, "literal_intent": intended_literal,
                       "expected_ids": sorted(expected), "before_ids": sorted(before),
                       "recovered_expected": sorted((after - before) & expected),
                       "additional_other_ids": sorted((after - before) - expected)})
    return output


def profile(records):
    transformations = [
        ("original", lambda value: value),
        ("casefold", str.casefold),
        ("trim", lambda value: value.casefold().strip()),
        ("collapse_space", literal),
        ("punctuation_keep_parenthetical_words", punctuated),
        ("delete_parenthetical_words", lambda value: punctuated(re.sub(r"\([^)]*\)", " ", value))),
        ("expand_pvt_ltd", canonical),
        ("sort_tokens", lambda value: " ".join(sorted(canonical(value).split()))),
        ("strip_legal_suffix", lambda value: without_suffix(canonical(value))),
    ]
    comparison_base = {"delete_parenthetical_words": "punctuation_keep_parenthetical_words",
                       "expand_pvt_ltd": "punctuation_keep_parenthetical_words",
                       "sort_tokens": "expand_pvt_ltd", "strip_legal_suffix": "expand_pvt_ltd"}
    observed = {}
    transformation_stats = []
    previous = None
    for label, transform in transformations:
        groups = name_groups(records, transform)
        pairs = collision_pairs(groups)
        base = comparison_base.get(label, previous)
        prior_pairs = observed.get(base, set())
        new_pairs = pairs - prior_pairs if base else set()
        examples = [
            {"key": key, "members": values}
            for key, values in sorted(groups.items())
            if base and collision_pairs({key: values}) & new_pairs
        ]
        transformation_stats.append({
            "transform": label, "compared_to": base, "keys": len(groups),
            "changed_values": sum(transform(value) != value for _, _, value in name_values(records)),
            "multi_id_keys": sum(len({number for number, _, _ in v}) > 1 for v in groups.values()),
            "identity_pairs": len(pairs), "new_cross_identity_pairs": len(new_pairs),
            "lost_cross_identity_pairs": len(prior_pairs - pairs),
            "same_record_multi_field_keys": sum(
                len({number for number, _, _ in v}) < len(v) for v in groups.values()),
            "examples": examples[:3],
        })
        observed[label] = pairs
        previous = label
    examples = ("Falconry Healthcare India Private Limited", "Manthan Logistics",
                "Kaveriya Trading Private Limited", "Kaveriya Chemicals Private Limited",
                "Girnar Infra (India) Limited", "Chandika Textiles")
    tokens = Counter(token for _, _, value in name_values(records) for token in canonical(value).split())
    tokens_by_record = Counter(
        token for rec in records for token in set(canonical(rec.current + " " + rec.former).split()))
    prefixes = {length: Counter(value[:length] for _, field, label in name_values(records)
                               if field == "current" and len(value := literal(label)) >= length)
                for length in (1, 2, 3)}
    return {
        "records": len(records),
        "state": dict(sorted(Counter(r.state for r in records).items())),
        "status": dict(sorted(Counter(r.status for r in records).items())),
        "transformations": transformation_stats, "frequent_tokens": tokens.most_common(20),
        "normalization_probes": normalization_probes(records),
        "rare_tokens": sorted((token, count) for token, count in tokens.items() if count <= 3)[:20],
        "token_record_counts": dict(tokens_by_record.most_common()),
        "suffixes": dict(Counter(match.group().strip() if
                       (match := SUFFIX.search(canonical(value))) else "(none)"
                       for _, _, value in name_values(records))),
        "leading_prefixes": {length: counts.most_common(6) for length, counts in prefixes.items()},
        "named_examples": {
            label: [{"number": r.number, "current": r.current, "former": r.former,
                     "state": r.state, "status": r.status, "incorporated": r.incorporated}
                    for r in records if label.casefold() in r.current.casefold()
                    or label.casefold() in r.former.casefold()]
            for label in examples
        },
        "number_findings": number_profile(records),
    }


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as stream:
        json.dump(value, stream, indent=2, ensure_ascii=False, sort_keys=True)
        stream.write("\n")


if __name__ == "__main__":
    write_json(ROOT / "results" / "profile.json", profile(load()))
