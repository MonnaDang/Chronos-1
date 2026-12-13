# Engineering records

YAML under `data/` is authoritative. Use one stable ID per record. Subsystem maturity categories are independent and can reference their underlying verification record. Use `unknown` when evidence is absent and `pending` for planned work. Use `stale` when changed inputs invalidate a prior result.

Run `python -m pip install PyYAML jsonschema` in your development environment, then run `python tracker/scripts/validate.py` from the project root. The validator checks schemas, path existence, IDs, record references and SHA-256 input baselines. Include all material inputs in `input_hashes` for concluded checks and rerun when the validator detects drift. Refresh hashes only after rerunning the check or recording a reviewed evidence disposition.

`web/` preserves the earlier standalone prototype as a historical snapshot. It is independent of the canonical YAML and should be replaced by the future read-only portal.
