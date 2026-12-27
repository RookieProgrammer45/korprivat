#!/usr/bin/env python3
"""Read each school's Google Maps listing and, when Google names the school's
own site, store that site's logo.

Ratings come from Google Maps. Logos still come from the school's website.
A shared Google place (one business on several listings) is not attributed.

  python3 scripts/schools/collect_google.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import time
import unicodedata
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
PLACES_PATH = ROOT / "data/google-reviews/published-places.json"
LOGO_PATH = ROOT / "data/business-logos/logos.json"
WORKSHOP_COUNTRIES = ("SE", "NO", "FI", "DK", "IS", "GB", "FR", "DE", "US")
PLACES_FILE_BUDGET = 7_000_000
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
    "AU": ("en", "au", "en-AU,en;q=0.9"),
    "US": ("en", "us", "en-US,en;q=0.9"),
    "FR": ("fr", "fr", "fr-FR,fr;q=0.9"),
}
REVIEW_WORDS = (
    "recensioner|reviews|anmeldelser|vurderinger|arvostelua|arvostelut|"
    "rezensionen|bewertungen|recensies|reseñas|avis|recensioni|omdömen"
)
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
}


def ascii_fold(value: str) -> str:
    return unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")


def tokens(name: str) -> set[str]:
    folded = re.sub(r"[^a-z0-9]+", " ", ascii_fold(name).lower())
    return {part for part in folded.split() if len(part) > 2 and part not in STOP}


def compact(name: str) -> str:
    folded = re.sub(r"[^a-z0-9]+", "", ascii_fold(name).lower())
    for stop in (
        "trafikskolan",
        "trafikskola",
        "bilskolan",
        "bilskola",
        "stockholm",
        "goteborg",
        "malmo",
    ):
        folded = folded.replace(stop, "")
    if folded.endswith("ab") and len(folded) > 4:
        folded = folded[:-2]
    return folded


def names_match(ours: str, google: str) -> bool:
    ours_compact = compact(ours)
    google_compact = compact(google)
    if ours_compact and google_compact:
        if ours_compact == google_compact:
            return True
        if len(min(ours_compact, google_compact, key=len)) >= 3 and (
            ours_compact in google_compact or google_compact in ours_compact
        ):
            return True
        if (
            min(len(ours_compact), len(google_compact)) >= 6
            and SequenceMatcher(None, ours_compact, google_compact).ratio() >= 0.86
        ):
            return True
    ours_tokens = tokens(ours)
    google_fold = ascii_fold(google).lower()
    if not ours_tokens:
        return ascii_fold(ours).lower() in google_fold or google_fold in ascii_fold(ours).lower()
    google_tokens = tokens(google)
    return bool(ours_tokens & google_tokens) or any(token in google_fold for token in ours_tokens)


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
        rf'"(\d+)\s+(?:{REVIEW_WORDS})".{{0,1200}}?([0-9](?:[.,][0-9])?),\s*(\d+)',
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
    count = int(review_match.group(3))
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
    if not names_match(short, google_name) and not names_match(name, google_name):
        print("skip name", name, "!=", google_name, flush=True)
        return None
    if city and ascii_fold(city).lower() not in ascii_fold(raw).lower():
        # City missing from the payload is allowed when the business name matched.
        pass
    parsed["mapsUri"] = maps_uri(google_name, str(parsed["placeId"]))
    parsed["syncedAt"] = date.today().isoformat()
    return parsed


def write_places(by_listing: dict[str, dict[str, object]]) -> None:
    payload = {
        "meta": {
            "collectedAt": date.today().isoformat(),
            "note": (
                "Google Maps public listing: rating, review count, Maps link, "
                "and quoted reviews when Google returned them. "
                "Identification only. Not a DriveLinkUp endorsement."
            ),
        },
        "byListingId": dict(sorted(by_listing.items())),
    }
    PLACES_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")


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


def main() -> None:
    hidden = shared_listing_ids()
    school_rows = listing_targets()
    school_ids = {row["listingId"] for row in school_rows}
    targets = school_rows + catalogue_targets()
    existing = json.loads(PLACES_PATH.read_text()).get("byListingId") or {}
    by_listing: dict[str, dict[str, object]] = {
        key: value for key, value in existing.items() if isinstance(value, dict)
    }
    websites: dict[str, list[str]] = {}
    lookup_cache: dict[str, dict[str, object] | None] = {}
    print(
        f"google listings {len(school_rows)} catalogues {len(targets) - len(school_rows)} "
        f"already {len(by_listing)} hidden {len(hidden)}",
        flush=True,
    )
    for index, row in enumerate(targets, start=1):
        listing_id = row["listingId"]
        if listing_id in hidden or listing_id in by_listing:
            continue
        cache_key = (
            f"{row['name']}|{row['city']}|{row.get('hint', '')}|{row.get('country', 'SE')}"
        )
        if cache_key in lookup_cache:
            parsed = lookup_cache[cache_key]
        else:
            parsed = lookup(
                row["name"],
                row["city"],
                row.get("hint", ""),
                row.get("country", "SE"),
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
            write_places(by_listing)
            print(f"google {index}/{len(targets)} stored {len(by_listing)}", flush=True)
            if PLACES_PATH.stat().st_size >= PLACES_FILE_BUDGET:
                print(
                    "google file budget reached",
                    PLACES_PATH.stat().st_size,
                    flush=True,
                )
                break
    drop_shared(by_listing, school_rows)
    for row in by_listing.values():
        row.pop("cid", None)
    write_places(by_listing)
    print("wrote places", len(by_listing), flush=True)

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


if __name__ == "__main__":
    main()
