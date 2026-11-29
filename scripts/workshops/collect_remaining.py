#!/usr/bin/env python3
"""Read mapped businesses region by region.

A country-wide area query returned an empty file for France and a few small
places. Each region is read from its own OpenStreetMap area. The same read
covers Africa. Addresses still come only from addr:* and the mapped
municipality. A catalogue file is written only when at least one named
business was found. Nothing here is a price or a verified permit.

Tags:
  shop=car_repair          https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar_repair
  shop=car                 https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar
  shop=car_parts           https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar_parts
  shop=tyres               https://wiki.openstreetmap.org/wiki/Tag:shop%3Dtyres
  amenity=vehicle_inspection https://wiki.openstreetmap.org/wiki/Tag:amenity%3Dvehicle_inspection
  amenity=driving_school   https://wiki.openstreetmap.org/wiki/Tag:amenity%3Ddriving_school
  A driving school is also filed as taxi training when its license_classes
  tag contains taxi. OpenStreetMap documents license_classes as the licence
  classes taught at that school.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import collect

collect.ENDPOINT = "https://lz4.overpass-api.de/api/interpreter"
FALLBACK = "https://overpass.openstreetmap.fr/api/interpreter"
ROOT = collect.OUT.parent
PARTIAL = collect.OUT / ".partial" / "multi"
CHECKED_AT = "2026-11-29"
TAXI = re.compile(r"taxi", re.IGNORECASE)

# folder, wiki tag stored on the file, source page
CATALOGUES = {
    "workshops": (
        "shop=car_repair",
        "https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar_repair",
    ),
    "car-dealers": (
        "shop=car",
        "https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar",
    ),
    "parts-shops": (
        "shop=car_parts",
        "https://wiki.openstreetmap.org/wiki/Tag:shop%3Dcar_parts",
    ),
    "tire-shops": (
        "shop=tyres",
        "https://wiki.openstreetmap.org/wiki/Tag:shop%3Dtyres",
    ),
    "inspection-stations": (
        "amenity=vehicle_inspection",
        "https://wiki.openstreetmap.org/wiki/Tag:amenity%3Dvehicle_inspection",
    ),
    "driving-schools": (
        "amenity=driving_school",
        "https://wiki.openstreetmap.org/wiki/Tag:amenity%3Ddriving_school",
    ),
    "taxi-schools": (
        "amenity=driving_school",
        "https://wiki.openstreetmap.org/wiki/Tag:amenity%3Ddriving_school",
    ),
}

GAPS = ["FR", "GI", "VA", "GD", "PR", "VI"]
AFRICA = [
    "DZ", "AO", "BJ", "BW", "BF", "BI", "CV", "CM", "CF", "TD", "KM", "CG", "CD",
    "CI", "DJ", "EG", "GQ", "ER", "SZ", "ET", "GA", "GM", "GH", "GN", "GW", "KE",
    "LS", "LR", "LY", "MG", "MW", "ML", "MR", "MU", "MA", "MZ", "NA", "NE", "NG",
    "RW", "ST", "SN", "SC", "SL", "SO", "ZA", "SS", "SD", "TZ", "TG", "TN", "UG",
    "ZM", "ZW", "EH",
]


def fetch_text(query: str) -> str:
    last_error: Exception | None = None
    for endpoint in (collect.ENDPOINT, FALLBACK):
        collect.ENDPOINT = endpoint
        for _attempt in range(2):
            try:
                body = collect.fetch(query)
            except (urllib.error.URLError, TimeoutError, urllib.error.HTTPError) as exc:
                last_error = exc
                print(f"  retry {exc}", flush=True)
                time.sleep(8)
                continue
            if body.startswith("@") or body.startswith("<?xml"):
                return body
            last_error = RuntimeError("unexpected")
            time.sleep(5)
    raise RuntimeError(f"query failed: {last_error}")


def lookup_relations(isos: list[str]) -> dict[str, int]:
    pattern = "|".join(isos)
    query = f"""
[out:csv(::id,"ISO3166-1",admin_level;true;"|")][timeout:180];
relation["boundary"="administrative"]["ISO3166-1"~"^({pattern})$"];
out tags;
"""
    body = fetch_text(query)
    found: dict[str, tuple[int, int]] = {}
    for line in body.splitlines()[1:]:
        fields = line.split("|")
        if len(fields) < 3 or not fields[0].isdigit() or len(fields[1]) != 2:
            continue
        level = int(fields[2]) if fields[2].isdigit() else 99
        iso = fields[1]
        current = found.get(iso)
        if current is None or level < current[1]:
            found[iso] = (int(fields[0]), level)
    return {iso: value[0] for iso, value in found.items()}


def lookup_france() -> list[tuple[int, str]]:
    query = """
[out:csv(::id,name,"ISO3166-2";true;"|")][timeout:90];
relation["boundary"="administrative"]["admin_level"="4"]["ISO3166-2"~"^FR-"];
out tags;
"""
    body = fetch_text(query)
    regions: list[tuple[int, str]] = []
    seen: set[int] = set()
    for line in body.splitlines()[1:]:
        fields = line.split("|")
        if len(fields) < 2 or not fields[0].isdigit():
            continue
        relation_id = int(fields[0])
        if relation_id in seen:
            continue
        seen.add(relation_id)
        label = fields[2] if len(fields) > 2 and fields[2] else fields[1]
        regions.append((relation_id, label or f"FR-{relation_id}"))
    regions.sort(key=lambda item: item[1])
    return regions


def child_regions(relation_id: int, level: str) -> list[tuple[int, str]]:
    query = f"""
[out:csv(::id,name,admin_level;true;"|")][timeout:120];
area({3_600_000_000 + relation_id})->.a;
relation(area.a)["boundary"="administrative"]["admin_level"="{level}"];
out tags;
"""
    try:
        body = fetch_text(query)
    except RuntimeError as exc:
        print(f"  regions {relation_id} {exc}", flush=True)
        return []
    if not body.startswith("@id"):
        return []
    regions: list[tuple[int, str]] = []
    seen: set[int] = set()
    for line in body.splitlines()[1:]:
        fields = line.split("|")
        if len(fields) < 2 or not fields[0].isdigit():
            continue
        if fields[0] == str(relation_id):
            continue
        child = int(fields[0])
        if child in seen:
            continue
        seen.add(child)
        regions.append((child, fields[1] or str(child)))
    return regions


def business_query(area_id: int) -> str:
    return f"""
[out:csv(::type, ::id, name, brand, operator, "addr:housenumber", "addr:street", "addr:postcode", "addr:city", website, shop, amenity, license_classes; true; "|")][timeout:180];
area({area_id})->.a;
(
  nwr["shop"="car_repair"](area.a);
  nwr["shop"="car"](area.a);
  nwr["shop"="car_parts"](area.a);
  nwr["shop"="tyres"](area.a);
  nwr["amenity"="vehicle_inspection"](area.a);
  nwr["amenity"="driving_school"](area.a);
);
out;
"""


def folders_for(shop: str, amenity: str, license_classes: str) -> list[str]:
    found: list[str] = []
    if shop == "car_repair":
        found.append("workshops")
    elif shop == "car":
        found.append("car-dealers")
    elif shop == "car_parts":
        found.append("parts-shops")
    elif shop == "tyres":
        found.append("tire-shops")
    if amenity == "vehicle_inspection":
        found.append("inspection-stations")
    if amenity == "driving_school":
        found.append("driving-schools")
        if TAXI.search(license_classes):
            found.append("taxi-schools")
    return found


def parse_businesses(body: str) -> dict[str, list[dict[str, str]]]:
    grouped = {folder: [] for folder in CATALOGUES}
    seen: set[str] = set()
    for index, fields in enumerate(collect.read_csv(body)):
        if index == 0 or len(fields) < 13:
            continue
        (
            kind,
            osm_id,
            name,
            brand,
            operator,
            number,
            street,
            postcode,
            city,
            website,
            shop,
            amenity,
            license_classes,
        ) = fields[:13]
        if kind not in {"node", "way", "relation"} or not osm_id.isdigit():
            continue
        folders = folders_for(shop, amenity, license_classes)
        if not folders:
            continue
        label = collect.clean(name, 120) or collect.clean(brand, 120) or collect.clean(operator, 120)
        if not label:
            continue
        row_id = f"{kind}/{osm_id}"
        if row_id in seen:
            continue
        seen.add(row_id)
        row = {
            "id": row_id,
            "name": label,
            "street": collect.clean(" ".join(part for part in (number.strip(), street.strip()) if part.strip()), 160),
            "postcode": collect.clean(postcode, 16),
            "city": collect.clean(city, 80),
            "website": collect.https_website(website),
            "sourceUrl": f"https://www.openstreetmap.org/{kind}/{osm_id}",
        }
        for folder in folders:
            grouped[folder].append(row)
    return grouped


def partial_path(country: str) -> Path:
    return PARTIAL / f"{country}.json"


def load_partial(country: str) -> tuple[dict[str, dict[str, dict[str, str]]], set[int]]:
    path = partial_path(country)
    if not path.exists():
        return {folder: {} for folder in CATALOGUES}, set()
    payload = json.loads(path.read_text(encoding="utf-8"))
    done = {int(item) for item in payload.get("done", []) if str(item).isdigit()}
    grouped = {folder: {} for folder in CATALOGUES}
    stored = payload.get("buckets")
    if isinstance(stored, dict):
        for folder in CATALOGUES:
            rows = stored.get(folder)
            if isinstance(rows, list):
                for row in rows:
                    if isinstance(row, dict) and isinstance(row.get("id"), str):
                        grouped[folder][row["id"]] = row
    return grouped, done


def save_partial(country: str, grouped: dict[str, dict[str, dict[str, str]]], done: set[int]) -> None:
    PARTIAL.mkdir(parents=True, exist_ok=True)
    payload = {
        "done": sorted(done),
        "buckets": {folder: list(rows.values()) for folder, rows in grouped.items()},
    }
    path = partial_path(country)
    temporary = PARTIAL / f".{country}.json.tmp"
    temporary.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    temporary.replace(path)


def catalogue_ready(folder: str, country: str) -> bool:
    path = ROOT / folder / f"{country}.json"
    if not path.exists():
        return False
    payload = json.loads(path.read_text(encoding="utf-8"))
    rows = payload.get("rows")
    return bool(payload.get("cityPass")) and isinstance(rows, list) and len(rows) > 0


def country_ready(country: str) -> bool:
    return all(catalogue_ready(folder, country) or not (ROOT / folder / f"{country}.json").exists() for folder in CATALOGUES) and partial_path(country).with_name(f"{country}.finished").exists()


def write_catalogue(folder: str, country: str, rows: list[dict[str, str]], city_pass: bool) -> None:
    tag, source = CATALOGUES[folder]
    rows.sort(key=lambda row: (row["city"].casefold(), row["name"].casefold(), row["id"]))
    payload = {
        "country": country,
        "tag": tag,
        "source": source,
        "checkedAt": CHECKED_AT,
        "cityPass": city_pass,
        "rows": rows,
    }
    target_dir = ROOT / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / f"{country}.json"
    temporary = target_dir / f".{country}.json.tmp"
    temporary.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    temporary.replace(target)


def drop_empty(folder: str, country: str) -> None:
    path = ROOT / folder / f"{country}.json"
    if not path.exists():
        return
    payload = json.loads(path.read_text(encoding="utf-8"))
    rows = payload.get("rows")
    if isinstance(rows, list) and len(rows) == 0:
        path.unlink()


def finish_country(country: str, grouped: dict[str, dict[str, dict[str, str]]]) -> None:
    unique: dict[str, dict[str, str]] = {}
    for rows in grouped.values():
        unique.update(rows)
    pending = [row for row in unique.values() if not row["city"]]
    filled = collect.fill_cities(pending) if pending else True
    for folder, rows in grouped.items():
        if not rows:
            drop_empty(folder, country)
            continue
        write_catalogue(folder, country, list(rows.values()), filled)
        named = sum(1 for row in rows.values() if row["city"])
        print(f"ok {country} {folder} {len(rows)} cities {named} filled {filled}", flush=True)
    if filled:
        partial_path(country).unlink(missing_ok=True)
        PARTIAL.mkdir(parents=True, exist_ok=True)
        partial_path(country).with_name(f"{country}.finished").write_text(CHECKED_AT, encoding="utf-8")
    else:
        print(f"hold {country} city fill incomplete", flush=True)


def collect_country(country: str, regions: list[tuple[int, str]]) -> None:
    if country_ready(country):
        print(f"skip {country}", flush=True)
        return
    if not regions:
        print(f"hold {country} no regions", flush=True)
        return
    grouped, done = load_partial(country)
    for relation_id, name in regions:
        if relation_id in done:
            continue
        try:
            body = fetch_text(business_query(3_600_000_000 + relation_id))
        except RuntimeError as exc:
            print(f"fail {country} {name} {exc}", flush=True)
            save_partial(country, grouped, done)
            return
        if not body.startswith("@type"):
            print(f"fail {country} {name} unexpected", flush=True)
            save_partial(country, grouped, done)
            return
        found = parse_businesses(body)
        counts = []
        for folder, rows in found.items():
            for row in rows:
                grouped[folder].setdefault(row["id"], row)
            if rows:
                counts.append(f"{folder} {len(rows)}")
        done.add(relation_id)
        save_partial(country, grouped, done)
        print(f"listed {country} {name} {', '.join(counts) or '0'}", flush=True)
        time.sleep(2)
    if len(done) < len({region[0] for region in regions}):
        print(f"hold {country} regions incomplete", flush=True)
        return
    finish_country(country, grouped)


def regions_for(country: str, relation_id: int) -> list[tuple[int, str]]:
    if country == "FR":
        return lookup_france()
    regions = child_regions(relation_id, "4")
    if len(regions) < 2:
        time.sleep(1)
        finer = child_regions(relation_id, "3")
        if len(finer) > len(regions):
            regions = finer
    if len(regions) < 2:
        return [(relation_id, country)]
    return regions


def main() -> None:
    collect.self_check()
    targets = GAPS + AFRICA
    relations = lookup_relations(targets)
    print(f"lookup {len(relations)}/{len(targets)}", flush=True)
    for country in targets:
        if country == "FR":
            regions = lookup_france()
        else:
            relation_id = relations.get(country)
            if relation_id is None:
                print(f"hold {country} no relation", flush=True)
                continue
            regions = regions_for(country, relation_id)
        print(f"plan {country} {len(regions)}", flush=True)
        collect_country(country, regions)


if __name__ == "__main__":
    main()
