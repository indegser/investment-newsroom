#!/usr/bin/env python3
"""Validate project Codex TOML config files with Python 3.11+ tomllib."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    import tomllib
except ModuleNotFoundError as exc:  # pragma: no cover - only hit on Python < 3.11
    raise SystemExit(
        "tomllib is required. Run this with Python 3.11+; in Codex desktop use "
        "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
    ) from exc


REQUIRED_AGENT_FIELDS = {
    "name",
    "description",
    "model",
    "model_reasoning_effort",
    "developer_instructions",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Parse Codex TOML files with tomllib and validate agent metadata."
    )
    parser.add_argument("paths", nargs="+", help="TOML files to validate")
    return parser.parse_args()


def validate_file(path: Path) -> list[str]:
    errors: list[str] = []

    try:
        with path.open("rb") as handle:
            data = tomllib.load(handle)
    except tomllib.TOMLDecodeError as exc:
        return [f"{path}: TOML parse error: {exc}"]
    except OSError as exc:
        return [f"{path}: cannot read file: {exc}"]

    if path.parent.name == "agents":
        missing = sorted(REQUIRED_AGENT_FIELDS - data.keys())
        if missing:
            errors.append(f"{path}: missing required agent fields: {', '.join(missing)}")

        instructions = data.get("developer_instructions")
        if instructions is not None and not str(instructions).strip():
            errors.append(f"{path}: developer_instructions is empty")

    return errors


def main() -> int:
    args = parse_args()
    paths = [Path(raw) for raw in args.paths]

    errors: list[str] = []
    for path in paths:
        errors.extend(validate_file(path))

    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1

    print(f"Validated {len(paths)} TOML file(s) with tomllib.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
