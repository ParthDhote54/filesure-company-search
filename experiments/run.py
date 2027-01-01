"""Run development selection, frozen comparisons and local timing."""

import argparse
import gc
import hashlib
import json
import os
import platform
import random
import statistics
import sys
from collections import Counter
from dataclasses import asdict, fields, is_dataclass, replace
from time import perf_counter_ns

from corpus import CORPUS, ROOT, digest, load, write_json
from evaluate import brief, evaluate, identifier_summary
from fixtures import read_frozen
from invariants import invariant_checks
from search import ABLATIONS, STRATEGIES, Config, Engine

RESULTS = ROOT / "results"
SELECTION = RESULTS / "selection.json"
COMPARISON = RESULTS / "comparison.json"
CODE_FILES = ("corpus.py", "fixtures.py", "search.py", "evaluate.py", "invariants.py", "run.py")


def signature(manifest):
    return {
        "fixture_sha256": manifest["fixture_sha256"],
        "corpus_snapshot_sha256": manifest["corpus_snapshot_sha256"],
        "code_sha256": {path: digest(ROOT / path) for path in CODE_FILES},
    }


def eligible(summary, targets):
    return (summary["name_typo_hit_at_5"]["rate"] >= targets["name_typo_hit_at_5"]
            and summary["ambiguous_complete_coverage"]["rate"] >= targets["ambiguous_complete_coverage"])


def select(records, rows, manifest):
    development = [f for f in rows if f["split"] == "development"]
    summaries = {}
    for config in (*STRATEGIES, *ABLATIONS):
        summary, _ = evaluate(Engine(records, config), development, audit=False)
        summaries[config.name] = summary
        print(f'{config.name}: development complete {summary["complete_positive_queries"]}; '
              f'typo Top-5 {summary["name_typo_hit_at_5"]}', flush=True)
    chosen = max(STRATEGIES, key=lambda config: (
        eligible(summaries[config.name], manifest["targets"]),
        summaries[config.name]["complete_positive_queries"]["numerator"],
        -summaries[config.name]["retrieval_failure"]["numerator"],
        -(config.normalize + config.tokens + config.fuzzy),
    ))
    selection = {"selection": asdict(chosen), "integrity": signature(manifest),
                 "development_cases": len(development),
                 "development_gates_met": eligible(summaries[chosen.name], manifest["targets"]),
                 "eligible_strategies": [c.name for c in STRATEGIES
                                         if eligible(summaries[c.name], manifest["targets"])],
                 "development": summaries}
    if SELECTION.exists() and json.loads(SELECTION.read_text(encoding="utf-8")) != selection:
        raise ValueError("Existing v1 selection is frozen. Use a new experiment version for changes")
    write_json(SELECTION, selection)
    print(f"Froze {chosen.name} using development outcomes only", flush=True)


def frozen_selection(manifest):
    data = json.loads(SELECTION.read_text(encoding="utf-8"))
    if data["integrity"] != signature(manifest):
        raise ValueError("Selection, source or fixture digest differs from the frozen evaluation")
    return data, Config(**data["selection"])


def outcome_hash(outcomes):
    serialized = json.dumps(outcomes, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(serialized.encode()).hexdigest()


def disagreement_examples(rows, outcomes, config):
    reports = {}
    base = outcomes[STRATEGIES[0].name]
    fuzzy = outcomes[STRATEGIES[2].name]
    selected = outcomes[config.name]
    for f in rows:
        if f["split"] not in ("development", "held_back", "safety"):
            continue
        b, c, d = (m[f["id"]] for m in (base, fuzzy, selected))
        truth = set(f["expected"])
        relevant = truth | set(f["acceptable"])
        b_top = {h.number for h in b.hits[:5]}
        c_top = {h.number for h in c.hits[:5]}
        d_top = {h.number for h in d.hits[:5]}
        kinds = []
        if len(truth & b_top) > len(truth & d_top):
            kinds.append("baseline_higher_top5_recall")
        if truth & b_top and len(b_top - relevant) < len(d_top - relevant):
            kinds.append("baseline_fewer_unlabelled_top5")
        if len(truth & d_top) > len(truth & b_top):
            kinds.append("selected_higher_top5_recall")
        if truth and len(c_top - relevant) > len(b_top - relevant):
            kinds.append("fuzzy_extra_unlabelled_top5")
        if not truth and c.hits and not b.hits:
            kinds.append("fuzzy_negative_false_positive")
        if f["category"] in ("filtered_out", "wrong_valid_number", "former_typo", "id_partial"):
            kinds.append(f["category"])
        for kind in kinds:
            samples = reports.setdefault(kind, [])
            if len(samples) < 3:
                samples.append({"baseline": brief(f, b), "fuzzy": brief(f, c), "selected": brief(f, d)})
    return reports


def diagnostics(records, config):
    queries = ("F", "Ka", "Gir", "KL", "India", "Private Limited", "Healthcare", "Manthan Log",
               "Kaveriya Trading Pvt. Ltd.", "Kaveriya Chemicals Private Limited", "U111", "U53131",
               "U53131KA2023PTC", "")
    variants = [config, replace(config, name="unguided", guide_broad=False),
                replace(config, name="unguided short fuzzy", guide_broad=False, fuzzy_min=1,
                        fuzzy_fallback=False),
                replace(config, name="filter-only browsing", browse_filters=True)]
    output = {}
    for variant in variants:
        engine = Engine(records, variant)
        output[variant.name] = {}
        for query in queries:
            filters = {"state": "Karnataka"} if not query else {}
            result = engine.search(query, filters)
            output[variant.name][query] = {
                "state": result.state, "candidates": len(result.hits),
                "approximate_candidates": sum(any(ev.mode.startswith("approximate") for ev in h.evidence)
                                              for h in result.hits),
                "first_five": [h.number for h in result.hits[:5]],
            }
    return output


def compare(records, rows, manifest):
    _, config = frozen_selection(manifest)
    by_split = {split: [f for f in rows if f["split"] == split]
                for split in ("exhaustive", "development", "held_back", "safety")}
    summaries, outcomes_all = {}, {}
    for strategy in STRATEGIES:
        engine = Engine(records, strategy)
        summaries[strategy.name], outcomes_all[strategy.name] = {}, {}
        for split, cases in by_split.items():
            summary, outcomes = evaluate(engine, cases)
            summaries[strategy.name][split] = summary
            outcomes_all[strategy.name].update(outcomes)
        print(f"Evaluated all {len(rows)} cases for {strategy.name}", flush=True)

    id_cases = [f for f in rows if f["category"] == "exact_number" or f["suite"] == "C"]
    identifiers = {}
    for policy in ("strict", "partial", "approximate", "combined"):
        engine = Engine(records, replace(config, identifier=policy))
        results = {f["id"]: engine.search(f["query"], f["filters"]) for f in id_cases}
        identifiers[policy] = identifier_summary(id_cases, results)

    outcome = outcomes_all[config.name]
    invariants = invariant_checks(records, config, rows, outcome)
    output = {
        "integrity": signature(manifest), "frozen_strategy": config.name, "strategies": summaries,
        "identifiers": identifiers, "diagnostics": diagnostics(records, config),
        "invariants": invariants, "disagreements": disagreement_examples(rows, outcomes_all, config),
        "outcome_sha256": {strategy: outcome_hash(result) for strategy, result in outcomes_all.items()},
    }
    write_json(COMPARISON, output)
    print("Invariant checks:", ", ".join(
        f'{key} {value["executed"]} checks, {value["violations"]} violations'
        for key, value in invariants.items()), flush=True)


def measured(function):
    start = perf_counter_ns()
    value = function()
    return value, (perf_counter_ns() - start) / 1_000_000


def footprint(value, seen=None):
    """Deep approximate size of owned containers and shared Python objects once."""
    seen = set() if seen is None else seen
    if id(value) in seen:
        return 0
    seen.add(id(value))
    own = sys.getsizeof(value)
    if isinstance(value, dict):
        return own + sum(footprint(k, seen) + footprint(v, seen) for k, v in value.items())
    if isinstance(value, (tuple, list, set, frozenset)):
        return own + sum(footprint(v, seen) for v in value)
    if is_dataclass(value):
        return own + sum(footprint(getattr(value, f.name), seen) for f in fields(value))
    return own


def percentile(values, p):
    return sorted(values)[max(0, min(len(values) - 1, (len(values) * p + 99) // 100 - 1))]


def performance(records, rows, manifest, repeats):
    _, config = frozen_selection(manifest)
    warmup = 24
    rng = random.Random(8291)
    sample = []
    for split, count in (("exhaustive", 32), ("development", 32), ("held_back", 20), ("safety", 16)):
        subset = [f for f in rows if f["split"] == split]
        sample.extend(rng.sample(subset, min(count, len(subset))))
    pathological_cases = [f for f in rows if f["category"] in {"long", "nonsense", "suffix_only",
                                                             "ambiguous_number_prefix", "malformed_number"}]
    present = {f["id"] for f in sample}
    sample.extend(f for f in pathological_cases if f["id"] not in present)
    rng.shuffle(sample)
    output = {"runtime": sys.version.split()[0], "os": platform.system(), "os_version": platform.release(),
              "machine": platform.machine(), "processor": platform.processor(), "logical_cpu": os.cpu_count(),
              "seed": 8291, "warmup_queries": warmup, "repetitions": repeats,
              "distribution": dict(Counter(f["split"] for f in sample)),
              "loading_ms": [round(measured(load)[1], 4) for _ in range(7)], "strategies": {}}
    for strategy in (*STRATEGIES, *ABLATIONS):
        sizing_engines = [Engine(records, strategy) for _ in range(3)]
        engine = sizing_engines[-1]
        real_repeats = repeats if strategy in STRATEGIES else min(repeats, 2)
        for f in sample[:warmup]:
            engine.search(f["query"], f["filters"])
        gc.collect()
        timings, by_category = [], {}
        for _ in range(real_repeats):
            for f in sample:
                outcome, duration = measured(lambda: engine.search(f["query"], f["filters"]))
                timings.append(duration)
                by_category.setdefault(f["category"], []).append((duration, len(outcome.hits)))
        output["strategies"][strategy.name] = {
            "search_calls": len(timings), "p50_ms": round(statistics.median(timings), 5),
            "p95_ms": round(percentile(timings, 95), 5), "worst_ms": round(max(timings), 5),
            "normalization_p50_ms": round(statistics.median(e.normalize_ms for e in sizing_engines), 5),
            "index_p50_ms": round(statistics.median(e.index_ms for e in sizing_engines), 5),
            "approximate_engine_bytes": footprint(vars(engine)), "third_party_dependencies": 0,
            "pathological": {kind: {"worst_ms": round(max(x[0] for x in by_category[kind]), 5),
                                    "max_candidates": max(x[1] for x in by_category[kind])}
                             for kind in sorted({f["category"] for f in pathological_cases})},
        }
        print(f'Measured {len(timings)} calls for {strategy.name}', flush=True)
    write_json(RESULTS / "performance.json", output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("select", "compare", "performance"))
    parser.add_argument("--repeats", type=int, default=5)
    args = parser.parse_args()
    if args.repeats < 1:
        parser.error("--repeats must be positive")
    records = load()
    rows, manifest = read_frozen(records)
    if args.stage == "select":
        select(records, rows, manifest)
    elif args.stage == "compare":
        compare(records, rows, manifest)
    else:
        performance(records, rows, manifest, args.repeats)


if __name__ == "__main__":
    main()
