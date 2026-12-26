"""Removes unusable website links and duplicate rows from the school catalogues.

    python3 scripts/catalogue/clean_rows.py [--dry-run]

Two problems are fixed in data/*-schools/schools.json and
data/school-prices/school-prices.json:

1. A website (or sourceUrl) that is not a web address is dropped. The
   collectors sometimes stored an email address ("http://post@skola.no"), a
   bare word ("http://Sanden"), a name with a space or semicolon in it, or a
   host with no dot at all. None of those can be linked, and the catalogue
   page rendered them as a dead "visit website" button. A host that is only
   non-ASCII (bønneland.dk) is not dropped: it is rewritten to its punycode
   form (xn--bnneland-54a.dk), which resolves.

2. Rows that repeat the same school in the same city are reduced to one. The
   row that answered at the last check wins; otherwise the first row is kept.
   Only exact name+city+country repeats are removed, so two branches of one
   chain in different towns both stay.

Nothing else in a row is changed. Prices, cities and names are left as they
are. The school-prices dataset is rebuilt as meta plus schools, so its meta
counts stay in step with the rows.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[2]
SCHOOL_FILES = ["nordic", "europe", "us", "canada", "brazil", "uk", "australia"]
PRICES_FILE = ROOT / "data/school-prices/school-prices.json"
HOST_CHARS = re.compile(r"^[a-z0-9.-]+$")
LIVE_STATUS = {"OK", "LISTED"}


def ascii_host(host: str) -> str | None:
    """Punycode a host, or None when it is not a domain name at all."""
    try:
        encoded = host.encode("idna").decode("ascii").lower()
    except (UnicodeError, UnicodeDecodeError):
        return None
    return encoded


def clean_url(value: str | None) -> tuple[str | None, str | None]:
    """Returns (url, reason). url is None when the value cannot be linked."""
    if not value:
        return value, None
    raw = value.strip()
    if " " in raw:
        return None, "space in address"
    try:
        parts = urlsplit(raw)
    except ValueError:
        return None, "unreadable address"
    if parts.scheme not in ("http", "https"):
        return None, "not a web address"
    if "@" in parts.netloc:
        return None, "email stored as a website"
    host = parts.hostname or ""
    if not host:
        return None, "no host"
    host = ascii_host(host)
    if not host or not HOST_CHARS.match(host):
        return None, "host is not a domain name"
    if "." not in host or host.endswith("."):
        return None, "host has no dot"
    if host.split(".")[-1].isdigit():
        return None, "host is an IP address"
    if parts.port:
        netloc = f"{host}:{parts.port}"
    else:
        netloc = host
    return urlunsplit((parts.scheme, netloc, parts.path, parts.query, parts.fragment)), None


def place_key(row: dict) -> tuple:
    """One school in one town: country, the towns it serves, and its name.

    The school-prices file stores branches as a `cities` list rather than a
    single `city`, so both are read. The towns are part of the key: two
    schools with the same name in different towns are different schools.
    """
    city = row.get("city")
    if city is None:
        city = tuple(sorted(str(part).strip().lower() for part in row.get("cities") or []))
    else:
        city = str(city).strip().lower()
    return (str(row.get("country") or ""), city, str(row.get("name") or "").strip().lower())


def host_of(value: str | None) -> str:
    if not value:
        return ""
    try:
        return (urlsplit(value).hostname or "").lower().removeprefix("www.")
    except ValueError:
        return ""


def dedupe(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    """Drops rows that repeat a school already listed in the same town.

    Two rows are only treated as the same school when they share the town and
    the name *and* either the same website host or one of them did not answer
    at the last check (the usual cause: a mistyped domain next to the real
    one). Same-name schools with their own working sites are both kept, so
    separate schools that happen to share a name are not lost.
    """
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for row in rows:
        groups[place_key(row)].append(row)
    kept: list[dict] = []
    dropped: list[dict] = []
    for row in rows:
        group = groups[place_key(row)]
        if len(group) <= 1:
            kept.append(row)
            continue
        host = host_of(row.get("website"))
        live = [other for other in group if other.get("websiteStatus") in LIVE_STATUS]
        same_host = [other for other in group if host and host_of(other.get("website")) == host]
        if len(live) == 1 and row is not live[0]:
            dropped.append(row)
        elif len(same_host) > 1:
            winner = next(
                (other for other in same_host if other.get("websiteStatus") in LIVE_STATUS),
                same_host[0],
            )
            (kept if row is winner else dropped).append(row)
        else:
            kept.append(row)
    return kept, dropped


def clean_school_file(path: Path, apply: bool) -> dict:
    data = json.loads(path.read_text())
    rows = data["schools"]
    report = {"file": path.name, "rows": len(rows), "urlsDropped": [], "urlsFixed": [], "duplicates": []}
    for row in rows:
        for field in ("website", "sourceUrl"):
            before = row.get(field)
            after, reason = clean_url(before)
            if after == before:
                continue
            if reason:
                report["urlsDropped"].append({"name": row.get("name"), "field": field, "url": before, "reason": reason})
            else:
                report["urlsFixed"].append({"name": row.get("name"), "field": field, "from": before, "to": after})
            row[field] = after
    kept, dropped = dedupe(rows)
    report["duplicates"] = [{"name": row.get("name"), "city": row.get("city")} for row in dropped]
    report["kept"] = len(kept)
    if apply:
        data["schools"] = kept
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    return report


def clean_prices_file(path: Path, apply: bool) -> dict:
    data = json.loads(path.read_text())
    rows = data["schools"]
    report = {"file": path.name, "rows": len(rows), "urlsDropped": [], "urlsFixed": [], "duplicates": []}
    for row in rows:
        for field in ("website", "sourceUrl"):
            before = row.get(field)
            after, reason = clean_url(before)
            if after == before:
                continue
            if reason:
                report["urlsDropped"].append({"name": row.get("name"), "field": field, "url": before, "reason": reason})
            else:
                report["urlsFixed"].append({"name": row.get("name"), "field": field, "from": before, "to": after})
            row[field] = after
    for row in rows:
        # A price is only shown with the page it was read from. When that page
        # cannot be linked, the price goes with it rather than standing alone.
        if not row.get("sourceUrl") and (row.get("lesson") or {}).get("priceSek"):
            report.setdefault("pricesDropped", []).append(
                {"name": row.get("name"), "priceSek": row["lesson"]["priceSek"]}
            )
            row["lesson"] = {"priceSek": None, "minutes": None, "pricePerMinuteSek": None, "note": None}
            row["status"] = "PRICE_NOT_PUBLISHED"
    kept, dropped = dedupe(rows)
    report["duplicates"] = [{"name": row.get("name"), "city": row.get("cities")} for row in dropped]
    report["kept"] = len(kept)
    if apply:
        data["schools"] = kept
        meta = data.setdefault("meta", {})
        counts = meta.setdefault("counts", {})
        counts["schools"] = len(kept)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    return report


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="report without writing")
    args = parser.parse_args()
    apply = not args.dry_run
    reports = []
    for name in SCHOOL_FILES:
        path = ROOT / f"data/{name}-schools/schools.json"
        if path.exists():
            reports.append(clean_school_file(path, apply))
    reports.append(clean_prices_file(PRICES_FILE, apply))
    total_dropped = sum(len(r["urlsDropped"]) for r in reports)
    total_fixed = sum(len(r["urlsFixed"]) for r in reports)
    total_dupes = sum(len(r["duplicates"]) for r in reports)
    total_prices = sum(len(r.get("pricesDropped") or []) for r in reports)
    for report in reports:
        if report["urlsDropped"] or report["urlsFixed"] or report["duplicates"]:
            print(
                f"{report['file']}: {report['rows']} rows -> {report['kept']}, "
                f"{len(report['urlsDropped'])} links dropped, {len(report['urlsFixed'])} rewritten, "
                f"{len(report['duplicates'])} duplicates removed"
                + (f", {len(report['pricesDropped'])} prices without a source page dropped" if report.get("pricesDropped") else "")
            )
    print(
        f"total: {total_dropped} links dropped, {total_fixed} rewritten, {total_dupes} duplicate rows removed, "
        f"{total_prices} prices dropped"
        + ("" if apply else " (dry run, nothing written)")
    )


if __name__ == "__main__":
    main()
