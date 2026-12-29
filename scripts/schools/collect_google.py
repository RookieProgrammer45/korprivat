#!/usr/bin/env python3
"""Read each school's Google Maps listing and, when Google names the school's
own site, store that site's logo.

Ratings come from Google Maps. Logos still come from the school's website.
A shared Google place (one business on several listings) is not attributed.

  python3 scripts/schools/collect_google.py --self-test
  python3 scripts/schools/collect_google.py --prune
  python3 scripts/schools/collect_google.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
import unicodedata
from collections import defaultdict
from difflib import SequenceMatcher
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "schools"))
from collect_logos import write_logos  # noqa: E402

PRICES_PATH = ROOT / "data/school-prices/school-prices.json"
UNMATCHED_PATH = ROOT / "data/school-prices/unmatched-listings.json"
SHARED_PATH = ROOT / "data/google-reviews/shared-places.json"
LEGACY_PLACES_PATH = ROOT / "data/google-reviews/published-places.json"
PLACES_DIR = ROOT / "data/google-reviews/places"
LOGO_PATH = ROOT / "data/business-logos/logos.json"
WORKSHOP_COUNTRIES = (
    "SE",
    "NO",
    "FI",
    "DK",
    "IS",
    "GB",
    "FR",
    "DE",
    "US",
    "ES",
    "PT",
)
COUNTRY_FILE_BUDGET = 7_000_000
PLACES_NOTE = (
    "Google Maps public listing: rating, review count, Maps link, "
    "and quoted reviews when Google returned them. "
    "Identification only. Not a DriveLinkUp endorsement."
)
ID_PREFIX = re.compile(r"^([a-z]{2})-")
MAPS_LOCALE = {
    "SE": ("sv", "se", "sv-SE,sv;q=0.9"),
    "NO": ("no", "no", "nb-NO,nb;q=0.9"),
    "DK": ("da", "dk", "da-DK,da;q=0.9"),
    "FI": ("fi", "fi", "fi-FI,fi;q=0.9"),
    "IS": ("is", "is", "is-IS,is;q=0.9"),
    "NL": ("nl", "nl", "nl-NL,nl;q=0.9"),
    "DE": ("de", "de", "de-DE,de;q=0.9"),
    "GB": ("en", "uk", "en-GB,en;q=0.9"),
    "ES": ("es", "es", "es-ES,es;q=0.9"),
    "PT": ("pt", "pt", "pt-PT,pt;q=0.9"),
    "AU": ("en", "au", "en-AU,en;q=0.9"),
    "US": ("en", "us", "en-US,en;q=0.9"),
    "FR": ("fr", "fr", "fr-FR,fr;q=0.9"),
}
REVIEW_WORDS = (
    "recensioner|reviews|anmeldelser|vurderinger|arvostelua|arvostelut|"
    "rezensionen|bewertungen|bewertung|berichte|bericht|"
    "recensies|reseñas|reseña|opiniones|evaluaciones|"
    "avaliações|avaliacoes|opiniões|opinioes|comentários|críticas|criticas|"
    "avis|recensioni|omdömen"
)
COUNT = r"(?:\d{1,3}(?:[.\s]\d{3})+|\d+)"
UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
STOP = {
    "trafikskola",
    "trafikskolan",
    "bilskola",
    "bilskolan",
    "ab",
    "hb",
    "ef",
    "eftr",
    "i",
    "och",
    "the",
    "school",
    "driving",
    "center",
    "traffic",
    "mc",
    "utbildning",
    "utbildningar",
    "yrkesforarutbildning",
    "halkbana",
    "nya",
    "on",
    "via",
    "for",
    "korkort",
    "taller",
    "talleres",
    "garage",
    "garagem",
    "oficina",
    "oficinas",
    "clinica",
    "clinic",
    "estudio",
    "verkstad",
    "workshop",
    "service",
    "services",
    "dr",
}


def ascii_fold(value: str) -> str:
    return unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")


def tokens(name: str) -> set[str]:
    folded = re.sub(r"[^a-z0-9]+", " ", ascii_fold(name).lower())
    return {part for part in folded.split() if len(part) > 2 and part not in STOP}


GENERIC_COMPACT = (
    "trafikskolan",
    "trafikskola",
    "bilskolan",
    "bilskola",
    "talleres",
    "taller",
    "garagem",
    "garage",
    "oficinas",
    "oficina",
    "clinicas",
    "clinica",
    "clinic",
    "estudios",
    "estudio",
    "verkstad",
    "workshops",
    "workshop",
    "stockholm",
    "goteborg",
    "malmo",
)


def compact(name: str) -> str:
    folded = re.sub(r"[^a-z0-9]+", "", ascii_fold(name).lower())
    for stop in GENERIC_COMPACT:
        folded = folded.replace(stop, "")
    for suffix in ("ab", "as", "oy", "sl", "sa"):
        if folded.endswith(suffix) and len(folded) > len(suffix) + 2:
            folded = folded[: -len(suffix)]
    return folded


def names_match(ours: str, google: str, city: str = "") -> bool:
    """True only when Google named the same business. Missing is preferred to a guess."""
    ours_name = ours
    if city:
        ours_name = re.sub(re.escape(ascii_fold(city)), " ", ascii_fold(ours), flags=re.I)
    ours_compact = compact(ours_name)
    google_compact = compact(google)
    if ours_compact and google_compact:
        if ours_compact == google_compact:
            return True
        if google_compact in ours_compact and len(google_compact) >= 5:
            return True
        if ours_compact in google_compact and len(ours_compact) >= 8:
            return True
        if (
            min(len(ours_compact), len(google_compact)) >= 8
            and SequenceMatcher(None, ours_compact, google_compact).ratio() >= 0.92
        ):
            return True
    ours_tokens = tokens(ours_name)
    google_tokens = tokens(google)
    if not ours_tokens or not google_tokens:
        return False
    if google_tokens <= ours_tokens:
        return True
    if ours_tokens <= google_tokens:
        extras = google_tokens - ours_tokens
        return len(ours_tokens) >= 2 or not extras
    overlap = ours_tokens & google_tokens
    smaller = ours_tokens if len(ours_tokens) <= len(google_tokens) else google_tokens
    return len(overlap) >= 2 and len(overlap) >= (len(smaller) + 1) // 2


def catalogue_targets() -> list[dict[str, str]]:
    """Catalogue objects keyed the same way the UI looks them up."""
    rows: list[dict[str, str]] = []
    seen: set[str] = set()

    def add(
        listing_id: str,
        name: str,
        city: str,
        hint: str = "",
        country: str = "SE",
    ) -> None:
        if listing_id in seen or not listing_id or not name:
            return
        seen.add(listing_id)
        rows.append(
            {
                "listingId": listing_id,
                "schoolId": listing_id,
                "name": name,
                "city": city,
                "hint": hint,
                "country": country,
            }
        )

    for country in WORKSHOP_COUNTRIES:
        path = ROOT / "data/workshops" / f"{country}.json"
        if not path.exists():
            continue
        workshops = json.loads(path.read_text())
        for row in workshops.get("rows") or []:
            if not isinstance(row, dict):
                continue
            listing_id = row.get("id")
            name = row.get("name")
            city = row.get("city") or ""
            street = row.get("street") or ""
            if isinstance(listing_id, str) and isinstance(name, str):
                add(
                    listing_id,
                    name,
                    city if isinstance(city, str) else "",
                    street if isinstance(street, str) else "",
                    country,
                )

    dealers_payload = json.loads((ROOT / "data/dealerships/dealerships.json").read_text())
    for row in dealers_payload.get("dealers") or []:
        if not isinstance(row, dict):
            continue
        listing_id = row.get("id")
        name = row.get("name")
        city = row.get("city") or ""
        country = row.get("country") if isinstance(row.get("country"), str) else "SE"
        if isinstance(listing_id, str) and isinstance(name, str):
            add(listing_id, name, city if isinstance(city, str) else "", "", country)

    price_files = (
        ("data/inspections/published.json", "provider", "place"),
        ("data/tires/published.json", "provider", "place"),
        ("data/taxi-training/published.json", "provider", "place"),
        ("data/leasing/published.json", "provider", "place"),
        ("data/parking/published.json", "spot", "city"),
    )
    for relative, name_key, place_key in price_files:
        payload = json.loads((ROOT / relative).read_text())
        for row in payload.get("rows") or []:
            if not isinstance(row, dict):
                continue
            listing_id = row.get("id")
            name = row.get(name_key)
            city = row.get(place_key) or row.get("place") or row.get("city") or ""
            country = row.get("country") if isinstance(row.get("country"), str) else "SE"
            hint = row.get("provider") if relative.endswith("parking/published.json") else ""
            if isinstance(listing_id, str) and isinstance(name, str):
                add(
                    listing_id,
                    name,
                    city if isinstance(city, str) else "",
                    hint if isinstance(hint, str) else "",
                    country,
                )

    parts = json.loads((ROOT / "data/parts/products.json").read_text())
    for row in parts.get("products") or []:
        if not isinstance(row, dict):
            continue
        listing_id = row.get("id")
        seller = row.get("sellerName")
        stores = row.get("stores") if isinstance(row.get("stores"), list) else []
        store = next((item for item in stores if isinstance(item, dict)), None)
        country = (
            row.get("sellerCountry")
            if isinstance(row.get("sellerCountry"), str)
            else (store.get("country") if isinstance(store, dict) else "SE")
        )
        city = ""
        if isinstance(store, dict) and isinstance(store.get("city"), str):
            city = store["city"]
        if isinstance(listing_id, str) and isinstance(seller, str) and isinstance(country, str):
            add(listing_id, seller, city, "", country)

    return rows


def listing_targets() -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    seen: set[str] = set()
    prices = json.loads(PRICES_PATH.read_text())
    for school in prices.get("schools", []):
        name = school.get("name")
        school_id = school.get("id")
        cities = school.get("cities") or []
        city = cities[0] if cities else ""
        if not isinstance(name, str) or not isinstance(school_id, str):
            continue
        for listing_id in school.get("listingIds") or []:
            if not isinstance(listing_id, str) or listing_id in seen:
                continue
            seen.add(listing_id)
            rows.append(
                {
                    "listingId": listing_id,
                    "schoolId": school_id,
                    "name": name,
                    "city": city if isinstance(city, str) else "",
                    "country": "SE",
                }
            )
    unmatched = json.loads(UNMATCHED_PATH.read_text())
    for row in unmatched.get("listings", []):
        listing_id = row.get("listingId")
        name = row.get("name")
        city = row.get("city") or ""
        if not isinstance(listing_id, str) or listing_id in seen or not isinstance(name, str):
            continue
        seen.add(listing_id)
        rows.append(
            {
                "listingId": listing_id,
                "schoolId": listing_id,
                "name": name,
                "city": city if isinstance(city, str) else "",
                "country": "SE",
            }
        )
    return rows


def shared_listing_ids() -> set[str]:
    payload = json.loads(SHARED_PATH.read_text())
    ids: set[str] = set()
    for place in payload.get("places", []):
        for listing in place.get("listings", []):
            listing_id = listing.get("id")
            if isinstance(listing_id, str):
                ids.add(listing_id)
    return ids


def fetch_maps(query: str, country: str = "SE") -> str:
    hl, gl, accept = MAPS_LOCALE.get(country.upper(), ("en", country.lower(), "en;q=0.9"))
    url = f"https://www.google.com/search?tbm=map&hl={hl}&gl={gl}&q=" + quote(query)
    request = Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept-Language": accept,
            "Accept": "*/*",
        },
    )
    with urlopen(request, timeout=20) as response:
        return response.read(1_500_000).decode("utf-8", "replace")


def parse_maps(raw: str) -> dict[str, object] | None:
    text = raw[4:] if raw.startswith(")]}'") else raw
    try:
        blob = json.dumps(json.loads(text), ensure_ascii=False)
    except json.JSONDecodeError:
        blob = text
    place_match = re.search(r"placeid=([A-Za-z0-9_-]+)", blob)
    review_match = re.search(
        rf'"({COUNT})\s+(?:{REVIEW_WORDS})".{{0,1200}}?([0-9](?:[.,][0-9])?),\s*({COUNT})',
        blob,
        re.S | re.I,
    )
    name_match = re.search(r'"(0x[0-9a-f]+:0x[0-9a-f]+)"\s*,\s*"([^"]+)"', blob)
    site_match = re.search(
        r'"(https?://[^"]+)"\s*,\s*"([a-z0-9.-]+\.[a-z]{2,})"',
        blob,
        re.I,
    )
    if not place_match or not review_match:
        return None
    rating = float(review_match.group(2).replace(",", "."))
    count = int(re.sub(r"[.\s]", "", review_match.group(3)))
    if rating < 0 or rating > 5 or count < 1:
        return None
    website = site_match.group(1) if site_match else None
    if website and urlparse(website).scheme not in {"http", "https"}:
        website = None
    google_name = name_match.group(2) if name_match else None
    cid = name_match.group(1) if name_match else ""
    if not google_name:
        return None
    return {
        "placeId": place_match.group(1),
        "cid": cid,
        "name": google_name,
        "rating": rating,
        "reviewCount": count,
        "website": website,
    }


def logo_from_hard(website: str) -> str | None:
    try:
        result = subprocess.run(
            [sys.executable, str(ROOT / "scripts/catalogue/logo_worker.py"), website],
            capture_output=True,
            text=True,
            timeout=20,
        )
    except (subprocess.TimeoutExpired, OSError):
        return None
    logo = result.stdout.strip()
    if not logo.startswith("http"):
        return None
    if logo.startswith("http://"):
        return "https://" + logo[len("http://") :]
    return logo


def maps_uri(name: str, place_id: str) -> str:
    return (
        "https://www.google.com/maps/search/?api=1&query="
        + quote(name)
        + "&query_place_id="
        + quote(place_id)
    )


def search_name(name: str) -> str:
    return name.split(",")[0].strip()


def lookup(name: str, city: str, hint: str = "", country: str = "SE") -> dict[str, object] | None:
    short = search_name(name)
    query = f"{short} {city}".strip()
    if not city and hint:
        query = f"{short} {hint}".strip()
    elif hint and hint.lower() not in query.lower():
        query = f"{short} {hint} {city}".strip()
    try:
        raw = fetch_maps(query, country)
    except Exception as error:
        print("maps fail", query, error, flush=True)
        return None
    parsed = parse_maps(raw)
    if not parsed:
        return None
    google_name = str(parsed["name"])
    if not names_match(short, google_name, city) and not names_match(name, google_name, city):
        print("skip name", name, "!=", google_name, flush=True)
        return None
    if city and ascii_fold(city).lower() not in ascii_fold(raw).lower():
        # City missing from the payload is allowed when the business name matched.
        pass
    parsed["mapsUri"] = maps_uri(google_name, str(parsed["placeId"]))
    parsed["syncedAt"] = date.today().isoformat()
    return parsed


def infer_country(listing_id: str) -> str:
    prefixed = ID_PREFIX.match(listing_id)
    if prefixed:
        return prefixed.group(1).upper()
    return "SE"


def workshop_id_countries() -> dict[str, str]:
    mapping: dict[str, str] = {}
    directory = ROOT / "data/workshops"
    if not directory.exists():
        return mapping
    for path in sorted(directory.glob("[A-Z][A-Z].json")):
        payload = json.loads(path.read_text())
        for row in payload.get("rows") or []:
            if not isinstance(row, dict):
                continue
            listing_id = row.get("id")
            if isinstance(listing_id, str):
                mapping[listing_id] = path.stem
    return mapping


def object_country_map(targets: list[dict[str, str]] | None = None) -> dict[str, str]:
    mapping = workshop_id_countries()
    for row in targets or []:
        listing_id = row.get("listingId")
        country = row.get("country")
        if isinstance(listing_id, str) and isinstance(country, str) and len(country) == 2:
            mapping[listing_id] = country.upper()
    return mapping


def country_files() -> list[Path]:
    if not PLACES_DIR.exists():
        return []
    return sorted(path for path in PLACES_DIR.glob("[A-Z][A-Z].json") if path.is_file())


def load_places() -> dict[str, dict[str, object]]:
    by_listing: dict[str, dict[str, object]] = {}
    for path in country_files():
        payload = json.loads(path.read_text())
        rows = payload.get("byListingId") or {}
        for key, value in rows.items():
            if isinstance(key, str) and isinstance(value, dict):
                by_listing[key] = value
    if by_listing or not LEGACY_PLACES_PATH.exists():
        return by_listing
    legacy = json.loads(LEGACY_PLACES_PATH.read_text()).get("byListingId") or {}
    for key, value in legacy.items():
        if isinstance(key, str) and isinstance(value, dict):
            by_listing[key] = value
    return by_listing


def write_places(
    by_listing: dict[str, dict[str, object]],
    country_of: dict[str, str],
) -> dict[str, int]:
    PLACES_DIR.mkdir(parents=True, exist_ok=True)
    grouped: dict[str, dict[str, dict[str, object]]] = defaultdict(dict)
    for listing_id, row in by_listing.items():
        country = country_of.get(listing_id) or infer_country(listing_id)
        grouped[country][listing_id] = row
    sizes: dict[str, int] = {}
    for country, rows in grouped.items():
        payload = {
            "meta": {
                "collectedAt": date.today().isoformat(),
                "country": country,
                "note": PLACES_NOTE,
            },
            "byListingId": dict(sorted(rows.items())),
        }
        path = PLACES_DIR / f"{country}.json"
        path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
        sizes[country] = path.stat().st_size
    if LEGACY_PLACES_PATH.exists():
        LEGACY_PLACES_PATH.unlink()
    return sizes


def prune_name_mismatches(
    by_listing: dict[str, dict[str, object]],
    targets: list[dict[str, str]],
) -> int:
    """Drop stored ratings whose Google name is not this listing."""
    by_id = {row["listingId"]: row for row in targets}
    dropped = 0
    for listing_id in list(by_listing):
        target = by_id.get(listing_id)
        stored = by_listing[listing_id]
        google_name = stored.get("name")
        if not target or not isinstance(google_name, str):
            by_listing.pop(listing_id, None)
            dropped += 1
            continue
        ours = target["name"]
        city = target.get("city") or ""
        if names_match(search_name(ours), google_name, city) or names_match(ours, google_name, city):
            continue
        by_listing.pop(listing_id, None)
        dropped += 1
    print(f"pruned Google name mismatches {dropped}", flush=True)
    return dropped


def drop_shared(by_listing: dict[str, dict[str, object]], targets: list[dict[str, str]]) -> None:
    school_ids = {row["listingId"] for row in targets}
    by_place: dict[str, list[str]] = {}
    for listing_id, row in by_listing.items():
        if listing_id not in school_ids:
            continue
        place_id = str(row.get("placeId") or "")
        if place_id:
            by_place.setdefault(place_id, []).append(listing_id)
    shared_ids = {listing_id for ids in by_place.values() if len(ids) > 1 for listing_id in ids}
    if not shared_ids:
        return
    name_by_id = {row["listingId"]: row for row in targets}
    shared_payload = json.loads(SHARED_PATH.read_text())
    existing = {
        tuple(sorted(listing["id"] for listing in place.get("listings", []) if listing.get("id")))
        for place in shared_payload.get("places", [])
    }
    added = 0
    for place_id, listing_ids in by_place.items():
        if len(listing_ids) < 2:
            continue
        key = tuple(sorted(listing_ids))
        if key in existing:
            continue
        cid = str(by_listing[listing_ids[0]].get("cid") or "")
        decimal = None
        if ":0x" in cid:
            try:
                decimal = str(int(cid.split(":0x", 1)[1], 16))
            except ValueError:
                decimal = cid
        shared_payload.setdefault("places", []).append(
            {
                "googleCid": decimal or place_id,
                "listings": [
                    {
                        "id": listing_id,
                        "name": name_by_id.get(listing_id, {}).get("name", ""),
                        "city": name_by_id.get(listing_id, {}).get("city", ""),
                    }
                    for listing_id in listing_ids
                ],
            }
        )
        existing.add(key)
        added += 1
    shared_payload["checkedAt"] = date.today().isoformat()
    SHARED_PATH.write_text(json.dumps(shared_payload, ensure_ascii=False, indent=2) + "\n")
    for listing_id in shared_ids:
        by_listing.pop(listing_id, None)
    print(f"shared Google places newly hidden {added} listings {len(shared_ids)}", flush=True)


def country_at_budget(country: str) -> bool:
    path = PLACES_DIR / f"{country}.json"
    return path.exists() and path.stat().st_size >= COUNTRY_FILE_BUDGET


def requested_countries(argv: list[str]) -> tuple[str, ...] | None:
    if "--countries" not in argv:
        return None
    index = argv.index("--countries")
    if index + 1 >= len(argv):
        return None
    countries = tuple(
        part.strip().upper()
        for part in argv[index + 1].split(",")
        if part.strip()
    )
    return countries or None


def main(
    split_only: bool = False,
    only_countries: tuple[str, ...] | None = None,
    prune_only: bool = False,
) -> None:
    hidden = shared_listing_ids()
    school_rows = listing_targets()
    school_ids = {row["listingId"] for row in school_rows}
    targets = school_rows + catalogue_targets()
    country_of = object_country_map(targets)
    by_listing = load_places()
    for listing_id in by_listing:
        country_of.setdefault(listing_id, infer_country(listing_id))
    pruned = prune_name_mismatches(by_listing, targets)
    if prune_only or split_only:
        sizes = write_places(by_listing, country_of)
        print(
            "pruned" if prune_only else "split places",
            len(by_listing),
            "dropped",
            pruned,
            "countries",
            {country: size for country, size in sorted(sizes.items())},
            flush=True,
        )
        return
    websites: dict[str, list[str]] = {}
    lookup_cache: dict[str, dict[str, object] | None] = {}
    by_country: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in targets:
        by_country[row.get("country", "SE")].append(row)
    print(
        f"google listings {len(school_rows)} catalogues {len(targets) - len(school_rows)} "
        f"already {len(by_listing)} hidden {len(hidden)} countries {len(by_country)}",
        flush=True,
    )
    preferred = [country for country in WORKSHOP_COUNTRIES if country in by_country]
    country_order = preferred + sorted(
        country for country in by_country if country not in WORKSHOP_COUNTRIES
    )
    if only_countries:
        allowed = {country.upper() for country in only_countries}
        country_order = [country for country in country_order if country in allowed]
        print(f"google only countries {country_order}", flush=True)
    for country in country_order:
        rows = by_country[country]
        if country_at_budget(country):
            print(f"google skip {country} at budget", flush=True)
            continue
        for index, row in enumerate(rows, start=1):
            listing_id = row["listingId"]
            country_of[listing_id] = country
            if listing_id in hidden or listing_id in by_listing:
                continue
            cache_key = (
                f"{row['name']}|{row['city']}|{row.get('hint', '')}|{country}"
            )
            if cache_key in lookup_cache:
                parsed = lookup_cache[cache_key]
            else:
                parsed = lookup(
                    row["name"],
                    row["city"],
                    row.get("hint", ""),
                    country,
                )
                lookup_cache[cache_key] = parsed
                time.sleep(0.55)
            if parsed:
                stored = {
                    "placeId": parsed["placeId"],
                    "name": parsed["name"],
                    "rating": parsed["rating"],
                    "reviewCount": parsed["reviewCount"],
                    "mapsUri": parsed["mapsUri"],
                    "website": parsed.get("website"),
                    "syncedAt": parsed["syncedAt"],
                    "cid": parsed.get("cid"),
                }
                reviews = parsed.get("reviews")
                if isinstance(reviews, list) and reviews:
                    stored["reviews"] = reviews
                by_listing[listing_id] = stored
                website = parsed.get("website")
                if listing_id in school_ids and isinstance(website, str) and website.startswith("http"):
                    websites.setdefault(website, [])
                    for key in (listing_id, row["schoolId"]):
                        if key not in websites[website]:
                            websites[website].append(key)
            if index % 25 == 0:
                sizes = write_places(by_listing, country_of)
                print(
                    f"google {country} {index}/{len(rows)} stored {len(by_listing)}",
                    flush=True,
                )
                if sizes.get(country, 0) >= COUNTRY_FILE_BUDGET:
                    print("google country budget reached", country, sizes[country], flush=True)
                    break
    drop_shared(by_listing, school_rows)
    for row in by_listing.values():
        row.pop("cid", None)
    sizes = write_places(by_listing, country_of)
    print("wrote places", len(by_listing), sizes, flush=True)

    logos = json.loads(LOGO_PATH.read_text())
    by_key = logos.get("byKey")
    if not isinstance(by_key, dict):
        by_key = {}
    for listing_id, row in by_listing.items():
        if listing_id not in school_ids:
            continue
        website = row.get("website")
        if isinstance(website, str) and website.startswith("http"):
            websites.setdefault(website, [])
            if listing_id not in websites[website]:
                websites[website].append(listing_id)
    pending = {
        website: keys
        for website, keys in websites.items()
        if any(key not in by_key for key in keys)
    }
    print(f"google sites missing a logo {len(pending)}", flush=True)
    found = 0
    for website, keys in pending.items():
        logo = logo_from_hard(website.replace("http://", "https://", 1)) or logo_from_hard(website)
        if not logo:
            continue
        for key in keys:
            by_key.setdefault(key, logo)
        found += 1
        print("logo", website, logo, flush=True)
    write_logos(logos, by_key)
    print("logos from google websites", found, "keys", len(by_key), flush=True)


def self_test() -> int:
    # Honest Google matches keep the stored rating.
    assert names_match("A.R. Automoción", "TALLERES A.R. AUTOMOCIÓN")
    assert names_match("AML", "Taller Aml")
    assert names_match("Adrian's Garage", "Adrian’s Garage")
    assert names_match("City Trafikskola Karlstad", "City Trafikskola")
    assert names_match("PO's Trafikskola", "PO:s Trafikskola AB")
    assert names_match("Carglass", "Carglass")
    assert names_match("Alves e Estrela - Bosch Car Service", "Alves e Estrela - Bosch Car Service")
    # A different Google business must not donate its rating.
    assert not names_match("Adrián Menéndez", "Clínica Dr. Adrián Benito")
    assert not names_match("Alberto", "ESTUDIO ALBERTO BURGOS")
    print("self-test ok")
    return 0


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        raise SystemExit(self_test())
    main(
        split_only="--split-only" in sys.argv,
        only_countries=requested_countries(sys.argv),
        prune_only="--prune" in sys.argv,
    )
