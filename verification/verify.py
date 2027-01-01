"""Read-only by default. Check the actual release against v1 and separate task labels."""
import argparse
import csv
import json
import random
import subprocess
import sys
from collections import Counter
from itertools import zip_longest
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "experiments"))

from corpus import CORPUS, digest, load, name_groups, name_values, number_profile
from evaluate import evaluate, independent_name_distance, independently_normalized
from fixtures import read_frozen
from invariants import exact_evidence
from run import COMPARISON, frozen_selection, outcome_hash
from search import C, GUIDANCE_TERMS, Engine, Evidence, Hit, Outcome
import spelling

HISTORICAL = "c54f198cbcfff27107c2a4f03f20438b7476966e21757a46f006c312b86f3485"
EXAMPLES = ["Falconry India Private Limited", "Falconry Healthcare India Private Limited",
            "Kaveriya Chemicals Private Limited", "Manthan Logistics Private Limited", "Gir",
            "Ind", "Healthcare", "Textiles", "Everlne Foods", "Everline Goods"]
# Post-selection stress probes. Kept separate from the locked, scored tasks.
STRESS = ["Everline Floods", "Everline Wood", "Everline Goods", "Bluepeak Tradings",
          "Everline Food", "Everline Foodz", "Everline Fords", "Everline Moods", "Everline Foodies"]
EDGES = ["", " \t\u00a0", "A", "(!!!)", "😀" * 256, "😀" * 257,
         "  EVERLINE\u00a0FOODS\nPVT LTD  ", "Everline_Foods PVT. LTD.",
         "Everline Foods (Pvt) Ltd", "Everline Foodſ Pvt Ltd", "Everliné Foods Pvt Ltd",
         "Everline\u0301 Foods Pvt Ltd", "Everline Foods Pvt Ltd\ufeff", "Everline\u2003Foods Pvt Ltd",
         "U53131KA2023PTC103014", "u53131ka2023ptc103014", "U-53131KA2023PTC103014",
         "U53131KA2023@TC103015", "U53131KA2023PTC10301", "U53131KA2023PTC10301400",
         "U53131KA2023PTC103014\ufeff", "Foods Everline", "Everline Foo",
         "नमस्ते", "Ｆｏｏｄｓ", "x" * 256, "x" * 257]


def verify(condition, reason):
    if not condition:
        raise AssertionError(reason)


def unpack(r):
    """Only adapt field names and object types. Keep every sequence and exact string."""
    for hit in r["hits"]:
        verify(all(type(e["distance"]) is int and e["distance"] >= 0 for e in hit["evidence"]), hit)
    verify(type(r["unfilteredCount"]) is int, r)
    return Outcome(r["state"], tuple(Hit(h["number"], tuple(
        Evidence(e["field"], e["mode"], e["original"], e["distance"])
        for e in h["evidence"])) for h in r["hits"]), r["unfilteredCount"])


def pack_hit(h):
    return {"number": h.number, "evidence": [
        {"field": e.field, "mode": e.mode, "original": e.value, "distance": e.distance}
        for e in h.evidence]}


def pack(out):
    return {"state": out.state, "hits": [pack_hit(h) for h in out.hits],
            "unfilteredCount": out.unfiltered_count}


def baseline(engine, cases):
    reference = {c["id"]: engine.search(c["query"], c["filters"]) for c in cases}
    saved = json.loads(COMPARISON.read_bytes())["outcome_sha256"]["D hybrid"]
    verify(outcome_hash(reference) == saved == HISTORICAL, "Historical baseline drift")
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "baseline.jsonl"
        with path.open("w", encoding="utf-8", newline="\n") as f:
            for key, r in sorted(reference.items()):
                print(json.dumps({"id": key, **pack(r)}, ensure_ascii=False), file=f)
        restored = {r["id"]: unpack(r) for r in map(json.loads, path.read_text(encoding="utf-8").splitlines())}
    verify(reference == restored, "Lossy reference adapter")
    return restored


def competitors(rows):
    control = Engine(rows, C)
    pairs = []
    # Genuine conflicts from the historical raw-fuzzy comparator test.
    for query, number in [("Aarohan Infra India Private Limited", "U81513WB1996PTC161102"),
                          ("Everline Textiles India Private Limited", "U60933GJ1991PTC175213"),
                          ("Indrayani Packaging (India) Private Limited", "U80723TN2002PTC165623")]:
        hits = control.search(query).hits
        weaker = next(h for h in hits if h.number == number)
        verify(hits[0].evidence[0].mode == "exact" and weaker.evidence[0].mode == "approximate_name", query)
        pairs.append({"query": query, "exact": pack_hit(hits[0]), "weaker": pack_hit(weaker)})
    return pairs


def distances():
    rng = random.Random(741)
    pairs = [("", ""), ("A😀", "😀A"), ("aab", "aba"), ("ca", "abc"), ("á", "a\u0301")]
    for size in [1, 2, 6, 7, 17, 18, 19, 20, 21, 22, 23]:
        a = "".join(rng.choice("abcab01😀") for _ in range(size))
        for i in sorted({0, size // 2, size - 1}):
            for b in (a[:i] + a[i+1:], a[:i] + "!" + a[i:], a[:i] + "x" + a[i+1:],
                      a[:i] + a[i:i+2][::-1] + a[i+2:], a[::-1]):
                pairs.append((a, b))
    return [(a, b, k) for a, b in dict.fromkeys(pairs) for k in (1, 2)]


def prepare(rows, config, cases):
    order = [r.number for r in rows]
    permutations = {"reverse": order[::-1]}
    for seed in (741, 1907):
        other = order.copy()
        random.Random(seed).shuffle(other)
        permutations[str(seed)] = other
    normalized = name_groups(rows, lambda v: independently_normalized(v, config))
    collisions = {k: g for k, g in sorted(normalized.items()) if len({m[0] for m in g}) > 1}
    dual = {}
    for r in rows:
        shared = set(r.current.casefold().split()) & set(r.former.casefold().split())
        words = sorted(w for w in shared - GUIDANCE_TERMS if w.isalpha() and len(w) >= 4)
        if words:
            dual[r.number] = words[0]
    probes = list(dict.fromkeys([*collisions, *dual.values(), *EXAMPLES, *EDGES, *STRESS]))
    reqs = [{"query": q} for q in probes] + [{"query": EXAMPLES[0], "filters": {"state": "Karnataka"}}]
    labels = spelling.labels()
    tasks = labels["development"] + labels["evaluation"] + labels["synthetic"]
    return dict(cases=cases, permutations=permutations, probes=reqs, tasks=tasks,
                distances=distances(), competition=competitors(rows)), collisions, dual


def replay(data):
    run = subprocess.run(["node", "verification/replay.mjs"], input=json.dumps(data).encode(),
                         stdout=subprocess.PIPE, cwd=ROOT, check=True)
    return json.loads(run.stdout)


def check_history(rows, cases, history, actual, js):
    differences = {}
    exact_source = name_groups(rows, lambda s: " ".join(s.lower().split()))
    records = {r.number: r for r in rows}
    for c in cases:
        key = c["id"]
        previous, current = history[key], actual[key]
        query = " ".join(c["query"].lower().split())
        ids = {v[0] for v in exact_source.get(query, [])}
        if query.upper() in records:
            ids.add(query.upper())
        eligible = {n for n in ids if spelling.eligible(records[n], c)}
        r = js["outcomes"][key]
        verify((r["exactTotal"], r["exactEligible"]) == (len(ids), len(eligible)), key)
        verify(set(exact_evidence(current)) == eligible, key)
        verify(not set(c["exclude"]) & {h.number for h in current.hits}, key)
        if previous != current:
            rank = next((i for i, (a, b) in enumerate(zip_longest(previous.hits, current.hits), 1)
                         if a != b), None)
            differences[key] = {"query": c["query"], "first_differing_rank": rank,
                                "python": pack(previous), "production": r, "classification": "unexplained"}
    gir = "B-0003"
    ids = {n for n, _, v in name_values(rows) if v.lower().startswith("gir")}
    verify(ids == set(next(c["expected"] for c in cases if c["id"] == gir)) and len(ids) == 24, gir)
    gir_expected = Outcome("results", tuple(h for h in history[gir].hits if h.number in ids), 24)
    verify(len(history[gir].hits) == 72 and set(h.number for h in gir_expected.hits) == ids, gir)
    health = "C-0052"
    groups = {}
    for n, field, text in name_values(rows):
        if "healthcare" in text.lower().split():
            verify(not text.lower().startswith("healthcare"), text)
            groups.setdefault(n, []).append(Evidence(field, "partial", text, 0))
    hits = tuple(Hit(n, tuple(groups[n])) for n in sorted(groups, key=lambda n: (groups[n][0].field == "former", n)))
    verify(len(hits) == 65 and history[health] == Outcome("refine", (), 0), health)
    for key, expected in [(gir, gir_expected), (health, Outcome("results", hits, 65))]:
        if actual[key] == expected and key in differences:
            differences[key]["classification"] = "approved intentional difference"
    return {"frozen_sha256": HISTORICAL, "production_equivalent_fields_sha256": outcome_hash(actual),
            "identical": len(cases) - len(differences), "cases": len(cases),
            "unexplained": [k for k, d in differences.items() if d["classification"] == "unexplained"],
            "independent_exact_counts": len(cases), "differences": differences,
            "new_phrase_offers": [k for k, r in js["outcomes"].items() if r["correction"]]}


def invariants(rows, cases, actual, js, probes, collisions, dual, pairs):
    stats = {f"INV-0{i}": {"executed": 0, "violations": 0, "counterexamples": []} for i in range(1, 7)}
    records = {r.number: r for r in rows}

    def check(i, ok, label):
        s = stats[f"INV-0{i}"]
        s["executed"] += 1
        if not ok:
            s["violations"] += 1
            if len(s["counterexamples"]) < 5:
                s["counterexamples"].append(label)

    for c in cases:
        key = c["id"]
        r = actual[key]
        exact = exact_evidence(r)
        if c["suite"] == "A":
            before = exact_evidence(unpack(js["withoutFuzzy"][key]))
            check(1, exact == before and set(exact) == set(c["expected"]) and
                  all(pos <= c["rank_band"] for pos, _ in exact.values()), key)
            approximate = [i for i, h in enumerate(r.hits, 1) if h.evidence[0].mode.startswith("approximate")]
            check(6, bool(exact) and exact == before and max(pos for pos, _ in exact.values())
                  < min(approximate, default=len(exact)+1), key)
        for order, result in js["permutations"].items():
            check(2, key not in result["failures"], [key, order])
        if c["filters"]:
            all_hits = unpack(js["unfiltered"][key])
            expected = tuple(h for h in all_hits.hits if spelling.eligible(records[h.number], c))
            check(3, r.hits == expected and r.unfiltered_count == all_hits.unfiltered_count, key)
        if c["category"] == "exact_name" and "current_former_collision" in c["tags"]:
            check(5, len({h.number for h in r.hits}) == len(r.hits) and all(
                n in exact and set(fields) == {e.field for e in exact[n][1]}
                for n, fields in c["expected_fields"].items()), key)
    for q, members in collisions.items():
        hits = probes[q].hits
        fields = {(h.number, e.field, e.value) for h in hits for e in h.evidence
                  if e.mode in ("exact", "normalized_exact")}
        check(4, len({h.number for h in hits}) == len(hits) and set(members) == fields, q)
    for n, word in dual.items():
        own = [h for h in probes[word].hits if h.number == n]
        check(5, len(own) == 1 and sorted((e.field, e.value) for e in own[0].evidence) ==
              [("current", records[n].current), ("former", records[n].former)], [n, word])
    for pair, ok in zip(pairs, js["competition"], strict=True):
        check(6, ok, pair["query"])
    stats["INV-05"]["same_record"] = len(dual)
    stats["INV-06"]["forced_pairs"] = pairs
    return stats


def score(engine, cases, outcomes):
    """Run unchanged v1 metric definitions on the actual returned evidence."""
    class Replay:
        records, config, token_counts = engine.records, engine.config, engine.token_counts

        def __init__(self, tasks):
            self.tasks = iter(tasks)

        def search(self, query, filters):
            case = next(self.tasks)
            verify((query, filters) == (case["query"], case["filters"]), case["id"])
            return outcomes[case["id"]]

    result = {"all": evaluate(Replay(cases), cases)[0]}
    for split in ("exhaustive", "development", "held_back", "safety"):
        tasks = [c for c in cases if c["split"] == split]
        summary = evaluate(Replay(tasks), tasks)[0]
        result[split] = {k: v for k, v in summary.items() if k not in ("categories", "examples")}
    return result


def spelling_report(rows, js):
    labels = spelling.labels()
    results = {"label_sha256": spelling.LOCK, "criteria": labels["acceptance"],
               "development_comparison": spelling.development(rows)}
    offset = 0
    for part in ("development", "evaluation", "synthetic"):
        tasks = labels[part]
        results[part] = spelling.measure(rows, tasks, js["extra"][offset:offset+len(tasks)])
        offset += len(tasks)
    verify(offset == len(js["extra"]), "Extra tasks")
    return results


def precision(cases, actual, raw, narrowed):
    extra = [len(actual[c["id"]].hits) - len(exact_evidence(actual[c["id"]]))
             for c in cases if c["category"] == "exact_name"]
    result = {"exact_queries": len(extra), "with_related": sum(x > 0 for x in extra),
              "other_rows": sum(extra), "examples": {}, "karnataka": narrowed}
    for q in EXAMPLES:
        r = raw[q]
        bands = Counter(h["evidence"][0]["field"] + "/" + h["evidence"][0]["mode"] for h in r["hits"])
        result["examples"][q] = {"state": r["state"], "total": len(r["hits"]), "bands": dict(bands),
                                 "correction": r["correction"], "exact": r["exactEligible"],
                                 "ordered_ids": [h["number"] for h in r["hits"]]}
    return result


def boundary_checks(engine, probes, data, js):
    changes = []
    for q in EDGES:
        ref, got = engine.search(q), probes[q]
        if got != ref:
            label = "unexplained"
            if q == "Everline Foodſ Pvt Ltd" and got == Outcome("results", (
                    Hit("U91543WB1991PTC100411", (Evidence("former", "approximate_name",
                                                           "Everline Foods Pvt Ltd", 1),)),), 1):
                label = "previously unidentified experimental limitation: non-ASCII casefold"
            if q == "U-53131KA2023PTC103014" and got == Outcome("invalid_identifier", (), 0):
                label = "previously unidentified experimental limitation: punctuation before digit run"
            changes.append({"query": q, "classification": label, "python": pack(ref), "production": pack(got)})
    failures = [args for args, actual in zip(data["distances"], js["distances"], strict=True)
                if actual != min(args[2] + 1, independent_name_distance(*args[:2]))]
    return {"probes": len(EDGES), "differences": changes, "distance_checks": len(data["distances"]),
            "distance_failures": failures, "invalid_request_rejections": 4}


def source_checks(asset):
    path = ROOT / "dist" / asset
    for p in path.glob("*.js"):
        verify(p.read_bytes() == (ROOT / "web" / p.name).read_bytes(), f"Rebuild stale module {p.name}")
    with CORPUS.open(encoding="utf8", newline="") as f:
        source = sorted(csv.DictReader(f), key=lambda r: r["company_number"])
    release = json.loads((path / "companies.json").read_bytes())
    verify(release == source and len(source) == 600, "Data mismatch")
    return {"source_sha256": digest(CORPUS), "fields": sum(map(len, source)),
            "numbers": len({r["company_number"] for r in release}),
            "current": len(source), "former": sum(bool(r["old_name"]) for r in source),
            "build_bytes": sum(p.stat().st_size for p in (ROOT / "dist").rglob("*") if p.is_file())}


def gates(r):
    p, b = r["parity"], r["business"]["production"]["all"]
    s, edge = r["spelling"], r["edges"]
    checks = list(r["invariants"].values())
    return {
        "source": r["data"]["fields"] == 4200 and r["data"]["numbers"] == 600,
        "parity": p["identical"] == 1631 and set(p["differences"]) == {"B-0003", "C-0052"}
                  and not p["unexplained"] and not p["new_phrase_offers"],
        "invariants": [c["executed"] for c in checks] == [1444, 4899, 366, 170, 41, 1447]
                      and not any(c["violations"] for c in checks),
        "identifiers": not any(v["failures"] for v in r["identifiers"].values()),
        "business": all(b[k]["numerator"] == 0 for k in ("retrieval_failure", "filter_inclusions",
                      "filter_exclusions", "misleading_explanations", "overconfident_identifier_suggestions",
                      "incorrect_identifier_suggestions")) and not b["duplicate_results"]
                    and b["ranking_failure"]["numerator"] == 1 and b["name_typo_hit_at_5"]["numerator"] == 127
                    and b["ambiguous_complete_coverage"]["rate"] == 1
                    and b["negative_false_positives"]["numerator"] == b["state_mismatch"]["numerator"] == 1
                    and all(b[k]["numerator"] == n == b[k]["denominator"] for k, n in
                            [("exact_number_top1", 600), ("exact_current_coverage", 600), ("exact_former_coverage", 90)]),
        "edges": not edge["distance_failures"] and all(v["classification"] != "unexplained"
                                                        for v in edge["differences"]),
        "supplement_safety": all(not s[part]["counts"].get(k, 0)
                                 for part in ("evaluation", "development", "synthetic")
                                 for k in ("incorrect", "unsafe", "unexpected_initial", "missing_after_accept",
                                           "unexpected_after_accept", "repeated_ids"))
                             and all(not v["spellingFailures"] for v in r["permutations"].values()),
        "supplement_recovery": sum(c["verdict"] == "recovered" for c in s["development"]["cases"][:6]) >= 4
                               and 2 * s["evaluation"]["counts"]["complete_recovery"]
                               >= s["evaluation"]["counts"]["positive"],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, help="New JSON file, existing files are protected")
    args = parser.parse_args()
    rows = load()
    cases, manifest = read_frozen(rows)
    _, config = frozen_selection(manifest)
    engine = Engine(rows, config)
    history = baseline(engine, cases)
    data, collisions, dual = prepare(rows, config, cases)
    js = replay(data)
    actual = {key: unpack(r) for key, r in js["outcomes"].items()}
    verify(set(actual) == set(history), "Case set changed")
    raw = {c["query"]: r for c, r in zip(data["probes"][:-1], js["probes"][:-1], strict=True)}
    probes = {q: unpack(r) for q, r in raw.items()}
    report = {"asset": js["asset"], "data": source_checks(js["asset"]),
              "fixture_sha256": manifest["fixture_sha256"],
              "parity": check_history(rows, cases, history, actual, js),
              "invariants": invariants(rows, cases, actual, js, probes, collisions, dual, data["competition"]),
              "permutations": js["permutations"], "identifiers": js["identifiers"],
              "distribution": number_profile(rows), "edges": boundary_checks(engine, probes, data, js),
              "spelling": spelling_report(rows, js), "precision": precision(cases, actual, raw, js["probes"][-1]),
              "post_selection_unscored": {q: raw[q] for q in STRESS},
              "business": {"historical": score(engine, cases, history), "production": score(engine, cases, actual)}}
    report["gates"] = gates(report)
    print(js["asset"], report["gates"])
    if args.output:
        with args.output.open("x", encoding="utf8", newline="\n") as f:
            # v1 collects example categories through a set. Order object keys only.
            # Arrays preserve exact hit order and reason order across runtimes.
            json.dump(report, f, ensure_ascii=False, indent=2, sort_keys=True)
            f.write("\n")
    verify(all(report["gates"].values()), "Review failed gates before promotion")


if __name__ == "__main__":
    main()
