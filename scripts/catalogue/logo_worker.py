#!/usr/bin/env python3
"""Print one logo URL from a website, or nothing."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "schools"))
from collect_logos import logo_from  # noqa: E402


def main() -> None:
    if len(sys.argv) < 2:
        return
    try:
        logo = logo_from(sys.argv[1])
    except Exception:
        logo = None
    if logo:
        print(logo)


if __name__ == "__main__":
    main()
