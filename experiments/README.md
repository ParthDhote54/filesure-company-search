# FileSure Phase 1 experiments

Run from the project root in Windows PowerShell with Python 3.10 or later. The recorded run used Python 3.14.2 and only its standard library. The project contains a read-only evaluation snapshot of all 600 rows, the frozen benchmark and the measured outputs.

```powershell
python -B experiments/fixtures.py
python -B -m unittest discover -s experiments -p 'test_*.py' -v
python -B experiments/corpus.py
python -B experiments/run.py select
python -B experiments/run.py compare
python -B experiments/run.py performance --repeats 5
```

Check the exit code after each command. The fixture command regenerates the labels in memory and compares them to the frozen JSONL. On the first run in a fresh experiment directory it creates the fixture and manifest. The v1 commands refuse mismatched checksums or a changed development selection. To reproduce the report, keep the shipped configuration and fixtures. A fresh performance run updates wall-clock values.

| Location | Contents |
| --- | --- |
| `input/companies.csv` | Read-only Library text snapshot of the attached CSV. Its complete 601 lines and 61,117-byte UTF-8 serialization match the attachment metadata. The signed byte transfer was unavailable. The SHA-256 identifies this snapshot. |
| `corpus.py` | CSV validation, normalization profiles, number-neighbour investigation and source examples |
| `fixtures.py`, `fixtures/` | Independent compiler, frozen labels and manifest |
| `search.py` | Local candidate retrieval, deterministic ordering, match reasons and post-ranking filters |
| `evaluate.py`, `invariants.py`, `test_experiments.py` | Metrics, independent evidence checks, ordering invariants and unit tests |
| `run.py`, `results/` | Development freeze, split comparison, diagnostics, outcome fingerprints, and timing |

The candidate implementation is for offline experiments. Product behaviour and the outstanding checks are documented in the Phase 1 review files.
