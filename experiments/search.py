"""Local search strategies. Ordered, fully explained results precede filtering."""

import re
from collections import Counter
from dataclasses import dataclass, replace
from time import perf_counter_ns
from typing import NamedTuple

from corpus import literal, name_values, number_distance_one, punctuated, expand_suffix, without_suffix

NAME_MODES = ("exact", "normalized_exact", "prefix", "partial", "normalized_prefix",
              "normalized_partial", "tokens", "frequency_tokens", "approximate_name")
BANDS = {mode: rank for rank, mode in enumerate(NAME_MODES)}
GUIDANCE_TERMS = frozenset({"private", "pvt", "limited", "ltd", "india", "healthcare"})
NUMBER_LIKE = re.compile(r"[A-Z][0-9]{3,}|(?=[A-Z0-9]*[0-9]{5})[A-Z0-9]{8,}")
NUMBER_PREFIX = re.compile(r"[A-Z][0-9]{3,}")
MAX_QUERY = 256


@dataclass(frozen=True, slots=True)
class Config:
    name: str
    normalize: bool = False
    tokens: bool = False
    fuzzy: bool = False
    fuzzy_fallback: bool = True
    fuzzy_min: int = 7
    two_edits_from: int = 18
    abbreviations: bool = True
    strip_suffix: bool = False
    frequency_tokens: bool = False
    current_first: bool = True
    guide_broad: bool = True
    browse_filters: bool = False
    identifier: str = "combined"
    identifier_prefix_min: int = 12


A = Config("A literal")
B = Config("B token", normalize=True, tokens=True)
C = Config("C edit distance", fuzzy=True, fuzzy_fallback=False)
D = Config("D hybrid", normalize=True, tokens=True, fuzzy=True)
STRATEGIES = (A, B, C, D)
ABLATIONS = (
    replace(D, name="D without fuzzy", fuzzy=False),
    replace(D, name="D without tokens", tokens=False),
    replace(D, name="D without abbreviations", abbreviations=False),
    replace(D, name="D with suffix removal", strip_suffix=True),
    replace(D, name="D with former-first", current_first=False),
    replace(D, name="D with additive fuzzy", fuzzy_fallback=False),
    replace(D, name="D with one edit", two_edits_from=MAX_QUERY + 1),
    replace(D, name="D with frequency relaxation", frequency_tokens=True),
)


class Evidence(NamedTuple):
    field: str
    mode: str
    value: str
    distance: int = 0


class Entry(NamedTuple):
    original: str
    raw: str
    normalized: str
    words: frozenset


class Hit(NamedTuple):
    number: str
    evidence: tuple


class Outcome(NamedTuple):
    state: str
    hits: tuple
    unfiltered_count: int


def edit_distance(left, right, limit):
    """Optimal string alignment, capped at limit + 1, with adjacent transpositions."""
    if abs(len(left) - len(right)) > limit:
        return limit + 1
    ceiling = limit + 1
    width = len(right)
    previous_two = None
    previous = list(range(width + 1))
    for i, a in enumerate(left, 1):
        row = [ceiling] * (width + 1)
        row[0] = i
        for j in range(max(1, i - limit), min(width, i + limit) + 1):
            b = right[j - 1]
            row[j] = min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a != b))
            if previous_two is not None and j > 1 and a == right[j - 2] and left[i - 2] == b:
                row[j] = min(row[j], previous_two[j - 2] + 1)
        previous_two, previous = previous, row
    return min(previous[width], ceiling)


def normalize(value, config):
    clean = punctuated(value)
    if config.abbreviations:
        clean = expand_suffix(clean)
    return without_suffix(clean) if config.strip_suffix else clean


def lexical_match(raw, clean, words, entry, config, distinctive):
    if entry.raw == raw:
        return "exact", 0
    if config.normalize and entry.normalized == clean:
        return "normalized_exact", 0
    if entry.raw.startswith(raw):
        return "prefix", 0
    if raw in entry.raw:
        return "partial", 0
    if config.normalize and entry.normalized.startswith(clean):
        return "normalized_prefix", 0
    if config.normalize and clean in entry.normalized:
        return "normalized_partial", 0
    if config.tokens and words <= entry.words:
        return "tokens", len(entry.words - words)
    if (config.frequency_tokens and len(words) >= 3 and distinctive & entry.words
            and len(words - entry.words) == 1):
        return "frequency_tokens", len(entry.words - words)
    return None


def field_priority(field, current_first):
    return 0 if (field == "current") == current_first else 1


def rank_key(evidence, config):
    return BANDS[evidence.mode], evidence.distance, field_priority(evidence.field, config.current_first)


class Engine:
    def __init__(self, records, config):
        self.config = config
        normalization_start = perf_counter_ns()
        self.entries = {}
        for _, _, original in name_values(records):
            if original not in self.entries:
                clean = normalize(original, config)
                self.entries[original] = Entry(original, literal(original), clean, frozenset(clean.split()))
        self.normalize_ms = (perf_counter_ns() - normalization_start) / 1_000_000

        index_start = perf_counter_ns()
        self.records = {company.number: company for company in records}
        self.name_rows = tuple(name_values(records))
        self.number_order = tuple(sorted(self.records))
        self.token_counts = (Counter(word for entry in self.entries.values() for word in entry.words)
                             if config.frequency_tokens else Counter())
        self.index_ms = (perf_counter_ns() - index_start) / 1_000_000

    def search(self, query, filters=None):
        if not isinstance(query, str):
            raise TypeError("Query must be a string")
        filters = filters or {}
        if set(filters) - {"state", "status"}:
            raise ValueError("Unexpected company filter")
        if len(query) > MAX_QUERY:
            return Outcome("too_long", (), 0)
        raw = literal(query)
        if not raw:
            if filters and self.config.browse_filters:
                return self.apply_filters((Hit(n, ()) for n in self.number_order), filters)
            return Outcome("initial", (), 0)
        upper = raw.upper()
        if NUMBER_PREFIX.match(upper) or NUMBER_LIKE.fullmatch(upper):
            return self.identifiers(upper, filters)
        clean = normalize(query, self.config)
        if not clean:
            return Outcome("invalid", (), 0)
        words = frozenset(clean.split())
        if self.config.guide_broad and (len(clean) <= 2 or words <= GUIDANCE_TERMS):
            return Outcome("refine", (), 0)
        return self.names(raw, clean, words, filters)

    def apply_filters(self, hits, filters):
        hits = tuple(hits)
        eligible = tuple(hit for hit in hits if all(getattr(self.records[hit.number], key) == value
                                                    for key, value in filters.items()))
        state = "results" if eligible else "filtered_empty" if hits else "no_match"
        return Outcome(state, eligible, len(hits))

    def identifiers(self, upper, filters):
        if upper in self.records:
            evidence = Evidence("number", "exact_number", upper)
            return self.apply_filters((Hit(upper, (evidence,)),), filters)
        if not re.fullmatch(r"[A-Z0-9]+", upper):
            return Outcome("invalid_identifier", (), 0)
        config = self.config
        if len(upper) < config.identifier_prefix_min:
            return Outcome("refine_identifier", (), 0)
        if config.identifier in ("partial", "combined") and len(upper) < 21:
            matches = [n for n in self.number_order if n.startswith(upper)]
            if len(matches) > 1:
                return Outcome("ambiguous_identifier", (), len(matches))
            if matches:
                n = matches[0]
                return self.apply_filters((Hit(n, (Evidence("number", "number_prefix", n),)),), filters)
        if config.identifier in ("approximate", "combined") and 20 <= len(upper) <= 22:
            suggestions = [n for n in self.number_order if number_distance_one(upper, n)]
            if len(suggestions) > 1:
                return Outcome("ambiguous_identifier", (), len(suggestions))
            if suggestions:
                n = suggestions[0]
                return self.apply_filters((Hit(n, (Evidence("number", "approximate_number", n, 1),)),), filters)
        return Outcome("no_match", (), 0)

    def names(self, raw, clean, words, filters):
        config = self.config
        distinctive = {word for word in words - GUIDANCE_TERMS if self.token_counts[word] <= 18}
        matches = {}
        for original, entry in self.entries.items():
            match = lexical_match(raw, clean, words, entry, config, distinctive)
            if match:
                matches[original] = match
        if (config.fuzzy and len(clean) >= config.fuzzy_min
                and (not config.fuzzy_fallback or not matches)):
            query = clean if config.normalize else raw
            limit = 2 if len(query) >= config.two_edits_from else 1
            for original, entry in self.entries.items():
                if original in matches:
                    continue
                target = entry.normalized if config.normalize else entry.raw
                distance = edit_distance(query, target, limit)
                if distance <= limit:
                    matches[original] = ("approximate_name", distance)
        supporting = {}
        for number, field, original in self.name_rows:
            if original in matches:
                mode, distance = matches[original]
                supporting.setdefault(number, []).append(Evidence(field, mode, original, distance))
        hits = [Hit(number, tuple(sorted(reasons, key=lambda evidence: rank_key(evidence, config))))
                for number, reasons in supporting.items()]
        hits.sort(key=lambda hit: (rank_key(hit.evidence[0], config), hit.number))
        return self.apply_filters(hits, filters)
