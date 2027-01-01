"""Build and validate independent labels from the CSV and authored intentions."""

import hashlib
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

from corpus import CORPUS, ROOT, digest, load, name_values, write_json

FIXTURE = ROOT / "fixtures" / "queries-v1.jsonl"
MANIFEST = FIXTURE.with_name("manifest-v1.json")
SEED = 61729
VERSION = "1"
TARGETS = {
    "exact_identifier_top1": 1.0,
    "exact_membership": 1.0,
    "name_typo_hit_at_5": 0.80,
    "identifier_typo_recovery": 0.90,
    "negative_false_positive_rate_max": 0.10,
    "ambiguous_complete_coverage": 0.80,
    "invariant_violations_max": 0,
}


def label(suite, category, text, intent, expected, rationale, *, filters=None, acceptable=(),
          fields=None, rank=None, state=None, family=None, origin="authored",
          tags=(), exclude=(), ambiguity=None):
    expected = sorted(set(expected))
    return {
        "id": "", "suite": suite, "category": category, "query": text, "intent": intent,
        "filters": filters or {}, "expected": expected, "acceptable": sorted(set(acceptable)),
        "expected_fields": fields or {}, "rank_band": rank, "expected_state": state,
        "ambiguity": ambiguity or ("multiple_supported" if len(expected) > 1 else "none"),
        "exclude": sorted(set(exclude)), "rationale": rationale, "origin": origin,
        "family": family, "split": "safety" if suite == "C" else "exhaustive",
        "tags": sorted(tags),
    }


def exact_fields(records):
    groups = defaultdict(lambda: defaultdict(set))
    for number, field, name in name_values(records):
        groups[name][number].add(field)
    return {name: {key: sorted(fields) for key, fields in members.items()}
            for name, members in groups.items()}


def eligible(filters, company):
    return all(getattr(company, dimension) == value for dimension, value in filters.items())


def exhaustive(records, groups):
    by_id = {record.number: record for record in records}
    for number in sorted(by_id):
        yield label("A", "exact_number", number, "Look up a number copied from a document",
                    [number], "Exact CSV identifier equality", fields={number: ["number"]},
                    rank=1, origin="csv")
    for query, fields in sorted(groups.items()):
        current = sum("current" in f for f in fields.values())
        former = sum("former" in f for f in fields.values())
        tags = [tag for tag, applies in (
            ("exact_current", current), ("exact_former", former), ("current_former_collision", current and former),
            ("repeated_current", current > 1), ("repeated_former", former > 1),
        ) if applies]
        yield label("A", "exact_name", query, "Find every company with this exact supplied name",
                    fields, "Direct equality against both original CSV name fields",
                    fields=fields, rank=len(fields), origin="csv", tags=tags)
        if len(fields) < 2:
            continue
        intersections = sorted({(by_id[n].state, by_id[n].status) for n in fields})
        for state, status in intersections:
            filters = {"state": state, "status": status}
            filtered_fields = {n: f for n, f in fields.items() if eligible(filters, by_id[n])}
            yield label("A", "filter_intersection", query, "Confirm a name with known state and status",
                        filtered_fields, "Intersect exact name hits with the matching CSV attributes",
                        fields=filtered_fields, rank=len(filtered_fields), exclude=fields.keys() - filtered_fields.keys(),
                        filters=filters, origin="csv", tags=tags)
    for dimension in ("state", "status"):
        values = sorted({getattr(record, dimension) for record in records})
        for value in values:
            query, fields = next((q, f) for q, f in sorted(groups.items())
                                 if len(f) > 1 and 0 < sum(getattr(by_id[n], dimension) == value for n in f) < len(f))
            filters = {dimension: value}
            chosen = {n: f for n, f in fields.items() if eligible(filters, by_id[n])}
            yield label("A", f"filter_{dimension}", query, "Refine an ambiguous exact name with one filter",
                        chosen, "One-dimensional intersection backed by CSV equality",
                        fields=chosen, rank=len(chosen), exclude=fields.keys() - chosen.keys(),
                        filters=filters, origin="csv")


def first_word(label):
    return re.findall(r"[A-Za-z]+", label.casefold())[0]


def intent_labels(records, groups):
    authored = [
        ("partial", "Chandika Textiles", None, "chandika", "Recall a brand and industry, with no legal suffix"),
        ("prefix", "Falconry Health", None, "falconry", "Autocomplete a partly typed registered name"),
        ("prefix", "Gir", None, "girnar", "Look up a distinctive three-character brand prefix"),
        ("prefix", "Manthan Log", None, "manthan", "Remember the beginning of a name"),
        ("omission", "Falconry India Private Limited", "Falconry Healthcare India Private Limited",
         "falconry", "Recall brand, geography and legal suffix but omit the industry"),
        ("reordered", "Textiles Chandika", None, "chandika", "Recall the same two words in reverse order"),
        ("reordered", "Logistics Manthan", None, "manthan", "Type the industry before the brand"),
        ("abbreviation", "Kaveriya Trading Pvt. Ltd.", "Kaveriya Trading Private Limited", "kaveriya",
         "Use common legal abbreviations while preserving the legal type"),
        ("punctuation", "Girnar Infra India Limited", "Girnar Infra (India) Limited", "girnar",
         "Copy a legal name from a document that omitted parentheses"),
        ("capitalization", "kAVERIYA CHEMICALS Private Limited", "Kaveriya Chemicals Private Limited", "kaveriya",
         "Type an exact current/former collision using mixed case"),
        ("former_typo", "Everlne Foods Pvt Ltd", "Everline Foods Pvt Ltd", "quillon",
         "Use the old name from a document with a missing letter"),
        ("former_typo", "Kaveriya Chemcials Private Limited", "Kaveriya Chemicals Private Limited", "kaveriya",
         "Use a misspelt legacy name where current-name candidates also exist"),
    ]
    values = list(name_values(records))
    for category, query, target, family, intent in authored:
        alternatives = set()
        if target:
            expected_fields = dict(groups[target])
            if category == "punctuation":
                bare = lambda name: re.sub(r"[()]", "", name).casefold()
                for source, ids in groups.items():
                    if bare(source) == query.casefold():
                        for number, fields in ids.items():
                            expected_fields[number] = sorted(set(expected_fields.get(number, []) + fields))
            if category == "omission":
                wanted = set(query.casefold().split())
                alternatives = {n for n, _, source in values if wanted <= set(source.casefold().split())}
            if category == "abbreviation":
                alternatives = set(groups.get(query, {}))
            rationale = f"Authored intent anchored to the CSV wording {target!r}; explicitly include supported alternatives"
        else:
            expected_set = defaultdict(set)
            for number, field, source in values:
                raw = source.casefold()
                applies = (raw.startswith(query.casefold()) if category == "prefix" else
                           set(query.casefold().split()) <= set(raw.split()) if category == "reordered" else
                           query.casefold() in raw)
                if applies:
                    expected_set[number].add(field)
            expected_fields = {number: sorted(fields) for number, fields in expected_set.items()}
            rationale = "Direct CSV prefix, substring or exact word-set relationship, as stated by the intent"
        yield label("B", category, query, intent, expected_fields, rationale, family=family,
                    acceptable=alternatives - expected_fields.keys(), fields=expected_fields,
                    rank=5 if len(expected_fields) <= 5 else None)


def synthetic_names(records, groups):
    by_family = defaultdict(list)
    for rec in sorted(records, key=lambda r: r.number):
        if len(groups[rec.current]) == 1 and len(first_word(rec.current)) >= 5:
            by_family[first_word(rec.current)].append(rec)
    rng = random.Random(SEED)
    selected = sorted(by_family)
    for family in selected:
        candidates = by_family[family]
        safe_aliases = [r for r in candidates if r.former and len(groups[r.former]) == 1
                        and first_word(r.former) not in by_family]
        record = rng.choice(safe_aliases or candidates)
        raw = record.current
        words = raw.split()
        # Edit the brand before the suffix so a common suffix alone cannot solve the query.
        i = next(i for i in range(1, len(words[0]) - 1) if raw[i] != raw[i + 1])
        alternatives = [
            ("substitution", raw[:i] + ("q" if raw[i] != "q" else "z") + raw[i + 1:]),
            ("insertion", raw[:i] + "x" + raw[i:]),
            ("deletion", raw[:i] + raw[i + 1:]),
            ("transposition", raw[:i] + raw[i + 1] + raw[i] + raw[i + 2:]),
            ("multi_typo", raw[:1] + "q" + raw[2:i + 1] + "z" + raw[i + 2:]),
        ]
        for kind, query in alternatives:
            if query == raw or query in groups:
                continue
            yield label("B", kind, query, "Copy a distinctive present name with a controlled typing mistake",
                        [record.number], f"Seeded {kind} of the original name {raw!r}",
                        fields={record.number: ["current"]}, rank=5, family=family, origin="synthetic")
        if safe_aliases:
            alias = record.former
            query = alias[:2] + alias[3:]
            if query not in groups:
                yield label("B", "former_typo", query, "Copy an obsolete name with a controlled deletion",
                            [record.number], f"One deleted character from the supplied former name {alias!r}",
                            fields={record.number: ["former"]}, rank=5, family=family, origin="synthetic")


def safety(records, groups):
    no_hits = [
        ("empty", "", "initial"), ("whitespace", " \t   ", "initial"),
        ("punctuation_only", "!@#$%()...", "invalid"),
        ("unrelated_company", "Tessera Orbital Mining Private Limited", "no_match"),
        ("unrelated_company", "Zamora Quantum Fisheries Limited", "no_match"),
        ("unrelated_company", "Indigo Maritime Insurance", "no_match"),
        ("nonsense", "zzzzqqqqqq zzq", "no_match"), ("nonsense", "abcdefghijk", "no_match"),
        ("long", "Falconry" * 500, "too_long"),
        ("one_character", "f", "refine"), ("two_characters", "ka", "refine"),
        ("initials", "KL", "refine"), ("suffix_only", "Private Limited", "refine"),
        ("generic_term", "Limited", "refine"), ("generic_term", "India", "refine"),
        ("malformed_number", "U12345KA20@4PTC123456", "invalid_identifier"),
        ("incorrect_number", "U00000MH2020PTC000000", "no_match"),
        ("incorrect_number", "U99999DL1991PTC999999", "no_match"),
        ("ambiguous_number_prefix", "U111", "refine_identifier"),
        ("short_number", "U53131", "refine_identifier"),
    ]
    for category, query, state in no_hits:
        yield label("C", category, query, "Request safe recovery or honest no-match feedback",
                    [], "Guided state specified for this input or verified absent from the CSV", state=state,
                    ambiguity="insufficient" if "refine" in state else "none")
    filter_cases = [
        ("Chandika Textiles Private Limited", {"state": "Delhi"}, "name"),
        ("Kaveriya Chemicals Private Limited", {"state": "Telangana", "status": "Active"}, "name"),
        ("U53131KA2023PTC103014", {"state": "Delhi"}, "number"),
    ]
    for query, filters, field in filter_cases:
        exact = list(groups[query]) if field == "name" else [query]
        by_id = {r.number: r for r in records}
        if any(eligible(filters, by_id[n]) for n in exact):
            raise ValueError("Expected all literal matches to be excluded")
        yield label("C", "filtered_out", query, "Recover an existing entity hidden by chosen filters",
                    [], "CSV-backed exact hits are outside the filters", state="filtered_empty",
                    exclude=exact, filters=filters)
    selected = [records[index] for index in (2, 22, 105, 201, 320, 599)]
    for row in selected:
        n = row.number
        edits = (
            ("id_substitution", n[:-1] + str((int(n[-1]) + 1) % 10)),
            ("id_insertion", n[:14] + "9" + n[14:]),
            ("id_deletion", n[:12] + n[13:]),
            ("id_transposition", n[:6] + n[7] + n[6] + n[8:]),
        )
        for category, query in edits:
            if query == n:
                continue
            yield label("C", category, query, "Repair a single plausible mistake in a copied company number",
                        [n], f"Controlled {category.removeprefix('id_')} of {n}", rank=1,
                        fields={n: ["number_suggestion"]}, origin="synthetic", state="results")
    for number in ("U53131KA2023PTC103014", "U55876TG1990PTC102192", "U86183KA1989PTC120002"):
        yield label("C", "id_partial", number[:14], "Recall only the opening portion of a company number",
                    [number], "A 14-character prefix with one direct CSV match", rank=1,
                    fields={number: ["number_prefix"]}, state="results")
    yield label("C", "wrong_valid_number", "U86183KA1989PTC120002",
                "User intended the 2023 Falconry row but pasted the valid number of its 1989 twin",
                ["U86183KA1989PTC120002"], "Synthetic intent mismatch: observable exact input is the 1989 row",
                rank=1, fields={"U86183KA1989PTC120002": ["number"]},
                exclude=["U53131KA2023PTC103014"], state="results", origin="synthetic",
                ambiguity="latent_intent")
    yield label("C", "other_field_overlap", "Healthcare", "Recall only the industry",
                [], "Generic single-token query needs refinement", state="refine")


def build(records):
    groups = exact_fields(records)
    relevance = list(intent_labels(records, groups)) + list(synthetic_names(records, groups))
    families = sorted({fixture["family"] for fixture in relevance})
    random.Random(SEED).shuffle(families)
    held = set(families[:round(len(families) / 3)])
    for fixture in relevance:
        fixture["split"] = "held_back" if fixture["family"] in held else "development"
    rows = list(exhaustive(records, groups)) + relevance + list(safety(records, groups))
    counters = Counter()
    for row in rows:
        counters[row["suite"]] += 1
        row["id"] = f'{row["suite"]}-{counters[row["suite"]]:04d}'
    return rows


def verify(rows, records):
    by_id = {row.number: row for row in records}
    keys = set()
    family_splits = defaultdict(set)
    query_splits = defaultdict(set)
    relevant_target_splits = defaultdict(set)
    for f in rows:
        if f["id"] in keys or not f["rationale"]:
            raise ValueError("Missing rationale or duplicate fixture ID")
        keys.add(f["id"])
        expected, acceptable, excluded = map(set, (f["expected"], f["acceptable"], f["exclude"]))
        if (expected | acceptable | excluded) - by_id.keys() or expected & excluded or expected & acceptable:
            raise ValueError(f'{f["id"]}: conflicting or unknown company IDs')
        if any(not eligible(f["filters"], by_id[n]) for n in expected | acceptable):
            raise ValueError(f'{f["id"]}: expected company outside the filters')
        if set(f["expected_fields"]) - expected:
            raise ValueError(f'{f["id"]}: match evidence labels are not a subset of expected IDs')
        if f["suite"] == "B":
            family_splits[f["family"]].add(f["split"])
            query_splits[f["query"].casefold()].add(f["split"])
            for number in expected | acceptable:
                relevant_target_splits[number].add(f["split"])
    if any(len(v) > 1 for v in (*family_splits.values(), *query_splits.values())):
        raise ValueError("Relevance leakage across query strings or assigned company-family groups")
    return sorted(number for number, splits in relevant_target_splits.items() if len(splits) > 1)


def manifest(rows, records):
    overlap = verify(rows, records)
    return {
        "version": VERSION, "seed": SEED, "fixture_sha256": digest(FIXTURE),
        "corpus_snapshot_sha256": digest(CORPUS),
        "counts": dict(Counter(f'{f["suite"]}/{f["split"]}' for f in rows)),
        "categories": dict(Counter(f'{f["split"]}/{f["category"]}' for f in rows)),
        "families_by_split": {split: sorted({f["family"] for f in rows if f["split"] == split})
                              for split in ("development", "held_back")},
        "target_company_ids_across_relevance_splits": overlap,
        "targets": TARGETS,
    }


def read_frozen(records):
    with FIXTURE.open(encoding="utf-8") as stream:
        rows = [json.loads(line) for line in stream]
    expected = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if manifest(rows, records) != expected:
        raise ValueError("Frozen fixture or corpus checksums, labels or targets changed")
    return rows, expected


if __name__ == "__main__":
    records = load()
    compiled = build(records)
    verify(compiled, records)
    if FIXTURE.exists() or MANIFEST.exists():
        old, _ = read_frozen(records)
        if old != compiled:
            raise ValueError("Compiler output differs from the frozen v1 fixtures")
        print(f"Verified {len(old)} frozen cases")
    else:
        FIXTURE.parent.mkdir(parents=True, exist_ok=True)
        with FIXTURE.open("x", encoding="utf-8", newline="\n") as stream:
            for row in compiled:
                stream.write(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")
        write_json(MANIFEST, manifest(compiled, records))
        print(f"Froze {len(compiled)} independently labelled cases")
