"""Clears stored prices that a school's own site no longer shows.

    python3 scripts/catalogue/apply_freshness.py --confirmed confirmed.json [--dry-run]

`confirmed.json` is a list of {file, id, price} that has been checked twice,
on two passes, against the school's own pages. Nothing is inferred here: this
script only writes what that list says, so a single bad fetch can never clear
a price. Produce the list with:

    python3 scripts/catalogue/verify_freshness.py      # first pass
    # ...review data/catalogue-freshness.json...
    python3 scripts/catalogue/verify_freshness.py --ids <the flagged ids>   # second pass

then keep the ids that came back priceStillShown=false with site=OK both times.

The non-Swedish catalogues store the amount in `lessonPrice`; the Swedish
dataset stores it in `lesson.priceSek` with `minutes` and `pricePerMinuteSek`.
Clearing one clears the other two, so no page can show a price with no length.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCHOOL_FILES = ["nordic", "europe", "us", "canada", "brazil", "uk", "australia"]
PRICES_FILE = ROOT / "data/school-prices/school-prices.json"
NO_PRICE_STATUS = "PRICE_NOT_PUBLISHED"


def has_other_price(school: dict) -> bool:
    """Whether the row still shows something worth keeping it as OK for."""
    if school.get("risk1Sek") or school.get("risk2Sek") or school.get("testLessonSek"):
        return True
    if school.get("packages"):
        return True
    intensive = school.get("intensive") or {}
    return bool(intensive.get("cheapestPriceSek") or intensive.get("courses"))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--confirmed", required=True, help="JSON list of {file, id, price}")
    parser.add_argument("--dry-run", action="store_true", help="report without writing")
    args = parser.parse_args()
    apply = not args.dry_run
    confirmed = json.loads(Path(args.confirmed).read_text())
    wanted: dict[str, set[str]] = {}
    for entry in confirmed:
        wanted.setdefault(entry["file"], set()).add(entry["id"])
    cleared: list[dict] = []
    for name in SCHOOL_FILES:
        ids = wanted.get(name)
        if not ids:
            continue
        path = ROOT / f"data/{name}-schools/schools.json"
        if not path.exists():
            continue
        data = json.loads(path.read_text())
        changed = False
        for school in data["schools"]:
            if school["id"] not in ids or not school.get("lessonPrice"):
                continue
            cleared.append(
                {
                    "file": name,
                    "name": school.get("name"),
                    "city": school.get("city"),
                    "price": school["lessonPrice"],
                    "currency": school.get("currency"),
                    "sourceUrl": school.get("sourceUrl"),
                }
            )
            school["lessonPrice"] = None
            # A length with no price is meaningless, and some pages print one
            # for a lesson they no longer price. Clear them together.
            school["lessonMinutes"] = None
            changed = True
        if changed and apply:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    ids = wanted.get("school-prices")
    if ids:
        prices = json.loads(PRICES_FILE.read_text())
        changed = False
        for school in prices["schools"]:
            lesson = school.get("lesson") or {}
            if school["id"] not in ids or not lesson.get("priceSek"):
                continue
            cleared.append(
                {
                    "file": "school-prices",
                    "name": school.get("name"),
                    "city": school.get("cities"),
                    "price": lesson["priceSek"],
                    "currency": "SEK",
                    "sourceUrl": school.get("sourceUrl"),
                }
            )
            school["lesson"] = {"priceSek": None, "minutes": None, "pricePerMinuteSek": None, "note": None}
            if not has_other_price(school):
                school["status"] = NO_PRICE_STATUS
            changed = True
        if changed and apply:
            counts = prices.setdefault("meta", {}).setdefault("counts", {})
            counts["withLessonPrice"] = sum(
                1 for school in prices["schools"] if (school.get("lesson") or {}).get("priceSek")
            )
            PRICES_FILE.write_text(json.dumps(prices, ensure_ascii=False, indent=2) + "\n")
    for entry in cleared:
        print(
            f"{entry['file']:14} {entry['price']:>5} {entry['currency'] or '':3}  "
            f"{(entry['name'] or '')[:36]:36} {(entry['sourceUrl'] or '')[:44]}"
        )
    print(f"{len(cleared)} lesson prices cleared" + ("" if apply else " (dry run, nothing written)"))


if __name__ == "__main__":
    main()
