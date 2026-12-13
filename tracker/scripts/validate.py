"""Validate engineering records, references, and input baselines."""

import hashlib
import json
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator


ROOT = Path(__file__).resolve().parents[2]


def local_path(relative: str) -> Path:
    path = (ROOT / relative).resolve()
    if Path(relative).is_absolute() or not path.is_relative_to(ROOT):
        raise ValueError(f"Expected a project-relative path: {relative}")
    if not path.is_file():
        raise ValueError(f"Missing file: {relative}")
    return path


def main() -> None:
    validators = {}
    for kind in ("record", "release"):
        schema_path = ROOT / "tracker" / "schemas" / f"{kind}.schema.json"
        schema = json.loads(schema_path.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        validators[kind] = Draft202012Validator(schema)

    records = {}
    block_ids = set()
    for path in sorted((ROOT / "tracker" / "data").rglob("*.yaml")):
        record = yaml.safe_load(path.read_text(encoding="utf-8"))
        kind = "release" if record.get("type") == "release" else "record"
        validators[kind].validate(record)
        identifier = record["id"]
        if identifier != path.stem or identifier in records:
            raise ValueError(f"Duplicate ID or filename mismatch: {identifier} in {path}")
        records[identifier] = record
        for block in record.get("blocks", []):
            block_id = block["id"]
            if block_id in block_ids or not block_id.startswith(identifier + "-"):
                raise ValueError(f"{identifier}: invalid or duplicate block {block_id}")
            block_ids.add(block_id)

    for identifier, record in records.items():
        references = []
        for key in ("subsystems", "requirements", "related", "depends_on", "verification"):
            references.extend(record.get(key, []))
        for maturity in record.get("maturity", {}).values():
            linked = maturity.get("records", [])
            references.extend(linked)
            if maturity["state"] == "passed" and not any(
                records.get(ref, {}).get("state") == "passed" for ref in linked
            ):
                raise ValueError(f"{identifier}: maturity pass lacks a passed record")
        for reference in references:
            if reference not in records:
                raise ValueError(f"{identifier}: unknown record {reference}")
        for key in ("sources", "evidence"):
            for source in record.get(key, []):
                local_path(source)
        for item in record.get("compatibility", []):
            for evidence in item["evidence"]:
                local_path(evidence)
        hashes = dict(record.get("input_hashes", {}))
        for artifact in record.get("artifacts", []):
            hashes[artifact["path"]] = artifact["sha256"]
        for source, expected in hashes.items():
            with local_path(source).open("rb") as stream:
                actual = hashlib.file_digest(stream, "sha256").hexdigest()
            if actual != expected:
                raise ValueError(f"{identifier}: stale input or artifact mismatch: {source}")
    print(f"Validated {len(records)} engineering records and {len(block_ids)} subsystem blocks.")


if __name__ == "__main__":
    main()
