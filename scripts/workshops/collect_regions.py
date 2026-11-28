#!/usr/bin/env python3
"""Collect car-repair workshops for one country from mapped regions.

The country-wide area lookup returned nothing for some countries, so each
region is read from its own OpenStreetMap area. Addresses still come only
from addr:* and the mapped municipality. Region ids were read from Overpass
on 2026-11-28.
https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar_repair
"""

from __future__ import annotations

import json
import sys
import time
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import collect

collect.ENDPOINT = "https://lz4.overpass-api.de/api/interpreter"
FALLBACK = "https://overpass.openstreetmap.fr/api/interpreter"
PARTIAL = collect.OUT / ".partial"

# Relation id, then name. Area id is relation id + 3_600_000_000.
US = [
    (60759, "Vermont"),
    (61315, "Massachusetts"),
    (61320, "New York"),
    (63512, "Maine"),
    (67213, "New Hampshire"),
    (114690, "Texas"),
    (122586, "Illinois"),
    (161638, "Missouri"),
    (161644, "Kansas"),
    (161645, "Oklahoma"),
    (161646, "Arkansas"),
    (161648, "Nebraska"),
    (161650, "Iowa"),
    (161652, "South Dakota"),
    (161653, "North Dakota"),
    (161655, "Kentucky"),
    (161816, "Indiana"),
    (161838, "Tennessee"),
    (161943, "Mississippi"),
    (161950, "Alabama"),
    (161957, "Georgia"),
    (161961, "Colorado"),
    (161991, "Wyoming"),
    (161993, "Utah"),
    (162014, "New Mexico"),
    (162018, "Arizona"),
    (162050, "Florida"),
    (162061, "Ohio"),
    (162068, "West Virginia"),
    (162069, "District of Columbia"),
    (162109, "Pennsylvania"),
    (162110, "Delaware"),
    (162112, "Maryland"),
    (162115, "Montana"),
    (162116, "Idaho"),
    (165466, "Wisconsin"),
    (165471, "Minnesota"),
    (165473, "Nevada"),
    (165475, "California"),
    (165476, "Oregon"),
    (165479, "Washington"),
    (165789, "Michigan"),
    (165794, "Connecticut"),
    (166563, "Hawaii"),
    (224040, "South Carolina"),
    (224042, "Virginia"),
    (224045, "North Carolina"),
    (224922, "Louisiana"),
    (224951, "New Jersey"),
    (286898, "United States Virgin Islands"),
    (306001, "Guam"),
    (306004, "Northern Mariana Islands"),
    (392915, "Rhode Island"),
    (1116270, "Alaska"),
    (2177187, "American Samoa"),
    (4422604, "Puerto Rico"),
]

SOUTH_AMERICA = [
    ("AR", [(286393, "Argentina")]),
    ("BO", [(252645, "Bolivia")]),
    ("BR", [(59470, "Brasil")]),
    ("CL", [(167454, "Chile")]),
    ("CO", [(120027, "Colombia")]),
    ("EC", [(108089, "Ecuador")]),
    ("GY", [(287083, "Guyana")]),
    ("PE", [(288247, "Perú")]),
    ("PY", [(287077, "Paraguay")]),
    ("SR", [(287082, "Suriname")]),
    ("UY", [(287072, "Uruguay")]),
    ("VE", [(272644, "Venezuela")]),
]


def shop_query(area_id: int) -> str:
    return f"""
[out:csv(::type, ::id, name, brand, operator, "addr:housenumber", "addr:street", "addr:postcode", "addr:city", website; true; "|")][timeout:180];
area({area_id})->.a;
nwr["shop"="car_repair"](area.a);
out;
"""


def fetch_area(name: str, area_id: int) -> str:
    query = shop_query(area_id)
    last_error: Exception | None = None
    for endpoint in (collect.ENDPOINT, FALLBACK):
        collect.ENDPOINT = endpoint
        for _attempt in range(2):
            try:
                body = collect.fetch(query)
            except (urllib.error.URLError, TimeoutError, urllib.error.HTTPError) as exc:
                last_error = exc
                print(f"  {name} retry {exc}", flush=True)
                time.sleep(8)
                continue
            if body.startswith("@type"):
                return body
            last_error = RuntimeError("unexpected")
            time.sleep(5)
    raise RuntimeError(f"{name} failed: {last_error}")


def relation_for(iso: str) -> int | None:
    query = f"""
[out:csv(::id,"ISO3166-1";true;"|")][timeout:60];
relation["boundary"="administrative"]["ISO3166-1"="{iso}"];
out tags;
"""
    for endpoint in (FALLBACK, collect.ENDPOINT):
        collect.ENDPOINT = endpoint
        try:
            body = collect.fetch(query)
        except (urllib.error.URLError, TimeoutError, urllib.error.HTTPError) as exc:
            print(f"  lookup {iso} {exc}", flush=True)
            continue
        if not body.startswith("@id"):
            continue
        for line in body.splitlines()[1:]:
            fields = line.split("|")
            if fields and fields[0].isdigit():
                return int(fields[0])
    return None


def complete(country: str) -> bool:
    loaded = collect.load_country(country)
    return loaded is not None and loaded[1] and len(loaded[0]) > 0


def partial_path(country: str) -> Path:
    return PARTIAL / f"{country}.json"


def load_partial(country: str) -> tuple[dict[str, dict[str, str]], set[int]]:
    path = partial_path(country)
    if not path.exists():
        loaded = collect.load_country(country)
        if loaded is not None and loaded[0] and not loaded[1]:
            return {row["id"]: row for row in loaded[0]}, set()
        return {}, set()
    payload = json.loads(path.read_text(encoding="utf-8"))
    rows = payload.get("rows")
    done = payload.get("done")
    merged = {row["id"]: row for row in rows} if isinstance(rows, list) else {}
    finished = {int(item) for item in done} if isinstance(done, list) else set()
    return merged, finished


def save_partial(country: str, merged: dict[str, dict[str, str]], done: set[int]) -> None:
    PARTIAL.mkdir(parents=True, exist_ok=True)
    payload = {"rows": list(merged.values()), "done": sorted(done)}
    path = partial_path(country)
    temporary = PARTIAL / f".{country}.json.tmp"
    temporary.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(path)


def collect_country(country: str, regions: list[tuple[int, str]]) -> None:
    if complete(country):
        print(f"skip {country}", flush=True)
        return
    merged, done = load_partial(country)
    for relation_id, name in regions:
        if relation_id in done:
            continue
        body = fetch_area(name, 3_600_000_000 + relation_id)
        found = collect.parse_shops(body)
        for row in found:
            merged.setdefault(row["id"], row)
        done.add(relation_id)
        save_partial(country, merged, done)
        print(f"listed {country} {name} {len(found)} total {len(merged)}", flush=True)
        time.sleep(2)
    rows = list(merged.values())
    if not rows:
        print(f"ok {country} 0", flush=True)
        return
    collect.write_country(country, rows, False)
    filled = collect.fill_cities(rows)
    collect.write_country(country, rows, filled)
    named = sum(1 for row in rows if row["city"])
    print(f"ok {country} {len(rows)} cities {named} filled {filled}", flush=True)


def main() -> None:
    collect.self_check()
    groups = list(SOUTH_AMERICA)
    for iso in ("GF", "GL", "AX", "SJ"):
        relation_id = relation_for(iso)
        print(f"lookup {iso} {relation_id}", flush=True)
        if relation_id is not None:
            groups.append((iso, [(relation_id, iso)]))
    groups.append(("US", US))
    for country, regions in groups:
        collect_country(country, regions)


if __name__ == "__main__":
    main()
