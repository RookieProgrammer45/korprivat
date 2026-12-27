#!/usr/bin/env python3
"""Collect published images for catalogue objects from each object's own page.

  python3 scripts/catalogue/collect_object_images.py
"""

from __future__ import annotations

import json
import re
import socket
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from urllib.parse import urlparse

socket.setdefaulttimeout(12)

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "schools"))
from collect_logos import fetch, logo_from  # noqa: E402

WORKER = ROOT / "scripts" / "catalogue" / "logo_worker.py"


def logo_from_hard(url: str) -> str | None:
    try:
        completed = subprocess.run(
            [sys.executable, str(WORKER), url],
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
    except Exception:
        return None
    logo = (completed.stdout or "").strip().splitlines()
    value = logo[-1] if logo else ""
    return value if value.startswith(("http://", "https://")) else None

LOGO_PATH = ROOT / "data" / "business-logos" / "logos.json"
PARTS_PATH = ROOT / "data" / "parts" / "products.json"
DEALERS_PATH = ROOT / "data" / "dealerships" / "dealerships.json"
SKIP_IMAGE = (
    "default_image",
    "placeholder",
    "logo-default",
    "1x1",
    "pixel",
    "spacer",
    "datocms-assets.com",
    "motonet_logo",
    "facebook-logo",
    "instagram-logo",
)


def http(url: object) -> str | None:
    return url.strip() if isinstance(url, str) and url.startswith(("http://", "https://")) else None


def page_image(url: str) -> str | None:
    try:
        final, raw, _ = fetch(url, timeout=12, limit=1_500_000)
    except Exception:
        return None
    html = raw.decode("utf-8", "replace").replace("\\/", "/")
    candidates: list[str] = []
    for match in re.finditer(
        r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\'][^>]+content=["\']([^"\']+)',
        html,
        re.I,
    ):
        candidates.append(match.group(1))
    for match in re.finditer(
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\'](?:og:image|twitter:image)["\']',
        html,
        re.I,
    ):
        candidates.append(match.group(1))
    for match in re.finditer(r'"mainImageUrl"\s*:\s*"(https:[^"]+)"', html):
        candidates.append(match.group(1))
    candidates.extend(re.findall(r'https://cdn\.broman\.group/api/image/[^"\']+', html, re.I))
    candidates.extend(re.findall(r'https?://[^"\']+\.(?:jpg|jpeg|png|webp)', html, re.I))
    for match in re.finditer(r'"imageUrl"\s*:\s*"([^"]+)"', html):
        candidates.append(match.group(1))
    seen: set[str] = set()
    for raw_url in candidates:
        image = raw_url.strip()
        if image.startswith("//"):
            image = "https:" + image
        if image.startswith("/"):
            parsed = urlparse(final)
            image = f"{parsed.scheme}://{parsed.netloc}{image}"
        if not image.startswith(("http://", "https://")):
            continue
        lowered = image.lower()
        if any(piece in lowered for piece in SKIP_IMAGE):
            continue
        if image in seen:
            continue
        seen.add(image)
        return image
    return None


def fill_parts() -> int:
    payload = json.loads(PARTS_PATH.read_text())
    missing = [row for row in payload["products"] if not http(row.get("imageUrl")) and http(row.get("sourceUrl"))]
    print(f"parts missing image {len(missing)}", flush=True)
    found = 0

    def job(row: dict) -> tuple[str, str | None]:
        return row["id"], page_image(row["sourceUrl"])

    by_id = {row["id"]: row for row in payload["products"]}
    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(job, row) for row in missing]
        for index, future in enumerate(as_completed(futures), start=1):
            row_id, image = future.result()
            if image:
                by_id[row_id]["imageUrl"] = image
                found += 1
            if index % 50 == 0:
                PARTS_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
                print(f"parts {index}/{len(missing)} filled {found}", flush=True)
    PARTS_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    print(f"parts filled {found}", flush=True)
    return found


def fill_dealers() -> tuple[int, int]:
    payload = json.loads(DEALERS_PATH.read_text())
    dealers = payload["dealers"]
    logo_jobs = [dealer for dealer in dealers if not http(dealer.get("logoUrl")) and http(dealer.get("website"))]
    image_jobs = []
    for dealer in dealers:
        for vehicle in dealer.get("vehicles") or []:
            if not http(vehicle.get("imageUrl")) and http(vehicle.get("sourceUrl")):
                image_jobs.append(vehicle)
    print(f"dealers missing logo {len(logo_jobs)}; vehicles missing image {len(image_jobs)}", flush=True)
    logos = 0
    images = 0

    def logo_job(dealer: dict) -> tuple[str, str | None]:
        try:
            return dealer["id"], logo_from_hard(dealer["website"])
        except Exception:
            return dealer["id"], None

    def image_job(vehicle: dict) -> tuple[int, str | None]:
        return id(vehicle), page_image(vehicle["sourceUrl"])

    by_dealer = {dealer["id"]: dealer for dealer in dealers}
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(logo_job, dealer) for dealer in logo_jobs]
        for index, future in enumerate(as_completed(futures), start=1):
            try:
                dealer_id, logo = future.result(timeout=40)
            except Exception:
                dealer_id, logo = None, None
            if logo and dealer_id:
                by_dealer[dealer_id]["logoUrl"] = logo
                logos += 1
            if index % 10 == 0:
                print(f"dealer logos {index}/{len(logo_jobs)} filled {logos}", flush=True)
        futures = [pool.submit(image_job, vehicle) for vehicle in image_jobs]
        vehicle_by_id = {id(vehicle): vehicle for vehicle in image_jobs}
        for future in as_completed(futures):
            try:
                vehicle_id, image = future.result(timeout=40)
            except Exception:
                continue
            if image:
                vehicle_by_id[vehicle_id]["imageUrl"] = image
                images += 1
    by_website: dict[str, str] = {}
    for dealer in dealers:
        website = http(dealer.get("website"))
        logo = http(dealer.get("logoUrl"))
        if website and logo:
            by_website.setdefault(website.rstrip("/").lower(), logo)
    for dealer in dealers:
        website = http(dealer.get("website"))
        if website and not http(dealer.get("logoUrl")):
            copied = by_website.get(website.rstrip("/").lower())
            if copied:
                dealer["logoUrl"] = copied
                logos += 1
    DEALERS_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    print(f"dealer logos filled {logos}; vehicle images filled {images}", flush=True)
    return logos, images


def collect_row_logos(rows: list[tuple[str, str]], by_key: dict[str, str], label: str) -> int:
    pending = [(row_id, url) for row_id, url in rows if row_id not in by_key and http(url)]
    print(f"{label} missing logo {len(pending)}", flush=True)
    found = 0

    def job(item: tuple[str, str]) -> tuple[str, str | None]:
        row_id, url = item
        try:
            return row_id, logo_from_hard(url) or page_image(url)
        except Exception:
            return row_id, page_image(url)

    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(job, item) for item in pending]
        for index, future in enumerate(as_completed(futures), start=1):
            try:
                row_id, image = future.result(timeout=40)
            except Exception:
                row_id, image = None, None
            if image and row_id:
                by_key[row_id] = image
                found += 1
            if index % 25 == 0:
                print(f"{label} {index}/{len(pending)} filled {found}", flush=True)
    print(f"{label} filled {found}", flush=True)
    return found


def fill_other_logos() -> int:
    payload = json.loads(LOGO_PATH.read_text())
    by_key = payload.get("byKey")
    if not isinstance(by_key, dict):
        by_key = {}
    filled = 0

    for country in ("SE", "NO", "DK", "FI", "IS"):
        workshops = []
        payload_rows = json.loads((ROOT / "data" / "workshops" / f"{country}.json").read_text())
        for row in payload_rows.get("rows") or []:
            if isinstance(row, dict) and isinstance(row.get("id"), str):
                workshops.append((row["id"], row.get("website") or ""))
        filled += collect_row_logos(workshops, by_key, f"workshops-{country.lower()}")
        by_website: dict[str, str] = {}
        for row_id, url in workshops:
            mark = by_key.get(row_id)
            if mark and url:
                by_website.setdefault(url.rstrip("/").lower(), mark)
        for row_id, url in workshops:
            if row_id not in by_key and url and url.rstrip("/").lower() in by_website:
                by_key[row_id] = by_website[url.rstrip("/").lower()]
                filled += 1
        payload["byKey"] = dict(sorted(by_key.items()))
        LOGO_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")

    for label, relative, url_key in [
        ("inspections", "data/inspections/published.json", "sourceUrl"),
        ("tires", "data/tires/published.json", "sourceUrl"),
        ("taxi", "data/taxi-training/published.json", "sourceUrl"),
        ("leasing", "data/leasing/published.json", "sourceUrl"),
        ("parking", "data/parking/published.json", "sourceUrl"),
    ]:
        data = json.loads((ROOT / relative).read_text())
        rows = [(row["id"], row.get(url_key) or "") for row in data.get("rows") or [] if isinstance(row.get("id"), str)]
        filled += collect_row_logos(rows, by_key, label)
        by_source: dict[str, str] = {}
        for row_id, url in rows:
            mark = by_key.get(row_id)
            if mark and url:
                by_source.setdefault(url, mark)
        for row_id, url in rows:
            if row_id not in by_key and url in by_source:
                by_key[row_id] = by_source[url]
                filled += 1

    payload["byKey"] = dict(sorted(by_key.items()))
    LOGO_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    return filled


def main() -> None:
    fill_parts()
    fill_dealers()
    fill_other_logos()


if __name__ == "__main__":
    main()
