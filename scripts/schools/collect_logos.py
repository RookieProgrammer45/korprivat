#!/usr/bin/env python3
"""Read a driving school's logo from that school's own website.

The mark is kept only when the page links to it (a logo image, an apple
touch icon, a site icon, or an og:image). It identifies the school. It is
not a DriveLinkUp endorsement. Existing marks are left in place.

  python3 scripts/schools/collect_logos.py
"""

from __future__ import annotations

import html as html_lib
import json
import re
import socket
import ssl

socket.setdefaulttimeout(12)
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
LOGO_PATH = ROOT / "data" / "business-logos" / "logos.json"
UNMATCHED_PATH = ROOT / "data" / "school-prices" / "unmatched-listings.json"
PRICES_PATH = ROOT / "data" / "school-prices" / "school-prices.json"
SCHOOL_FILES = [
    "data/nordic-schools/schools.json",
    "data/europe-schools/schools.json",
    "data/uk-schools/schools.json",
    "data/us-schools/schools.json",
    "data/canada-schools/schools.json",
    "data/brazil-schools/schools.json",
    "data/australia-schools/schools.json",
    "data/school-prices/school-prices.json",
]
UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
CTX = ssl.create_default_context()
CTX_INSECURE = ssl._create_unverified_context()
SKIP = (
    "googletagmanager",
    "facebook.com",
    "fbcdn.net",
    "cookiebot",
    "cookieinformation",
    "gstatic.com",
    "pfavico.ico",
    "wp-includes/",
    "gravatar.com",
    "doubleclick",
    "spacer",
    "blank.gif",
    "1x1",
    "pixel.gif",
    "s.w.org",
    "wix.com/favicon",
    "pfavico.ico",
    "default-favicon",
    "logo-default.png",
    "/themes/custom/",
    "ntsf-logo.png",
    "modele409/images/cer-logo",
    "cdn.website-start.de/s/img/logo.gif",
    "drivelinkup.com",
    "schema.org",
    "w3.org",
    "x.com/",
    "twitter.com",
    "instagram.com",
    "cdninstagram.com",
    "linkedin.com",
    "tiktok.com",
    "reddit.com",
    "youtube.com",
    "youtu.be",
)
SOCIAL_HOSTS = (
    "drivelinkup.com",
    "google.com",
    "gstatic.com",
    "facebook.com",
    "x.com",
    "twitter.com",
    "instagram.com",
    "linkedin.com",
    "tiktok.com",
    "reddit.com",
    "youtube.com",
    "youtu.be",
)
IMAGE_TYPES = ("image/", "application/octet-stream", "binary/octet-stream")


class Marks(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.icons: list[tuple[int, str]] = []
        self.og: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = {key: value or "" for key, value in attrs}
        if tag == "link":
            rel = data.get("rel", "").lower()
            href = data.get("href")
            if not href:
                return
            if "apple-touch-icon" in rel:
                self.icons.append((0, href))
            elif "icon" in rel:
                self.icons.append((1, href))
        elif tag == "meta" and data.get("property", "").lower() == "og:image" and data.get("content"):
            self.og = data["content"]
        elif tag == "img":
            blob = " ".join(
                [
                    data.get("src", ""),
                    data.get("data-src", ""),
                    data.get("alt", ""),
                    data.get("class", ""),
                    data.get("id", ""),
                ]
            ).lower()
            src = data.get("src") or ""
            lazy = data.get("data-src") or ""
            if src.startswith("data:") and lazy:
                src = lazy
            elif not src:
                src = lazy
            blob = " ".join([blob, src, lazy]).lower()
            if src and not src.startswith("data:") and any(
                word in blob for word in ("logo", "logotyp", "logga", "brand")
            ):
                self.icons.append((0, src))


def absolute(base: str, href: str | None) -> str | None:
    if not href:
        return None
    href = html_lib.unescape(href.strip())
    if href.startswith(("data:", "javascript:")):
        return None
    joined = urljoin(base, href)
    parsed = urlparse(joined)
    if parsed.scheme not in ("http", "https"):
        return None
    if any(piece in joined.lower() for piece in SKIP):
        return None
    return joined


def fetch(url: str, timeout: int = 10, limit: int = 220_000) -> tuple[str, bytes, str]:
    current = url
    for _ in range(8):
        request = Request(current, headers={"User-Agent": UA, "Accept": "text/html,image/*,*/*"})
        try:
            with urlopen(request, timeout=timeout, context=CTX) as response:
                return response.geturl(), response.read(limit), response.headers.get("Content-Type", "")
        except HTTPError as error:
            # Python 3.9 urllib does not follow 308 Permanent Redirect.
            if error.code in {301, 302, 303, 307, 308}:
                location = error.headers.get("Location")
                if location:
                    current = urljoin(current, location)
                    continue
            raise
        except ssl.SSLError:
            with urlopen(request, timeout=timeout, context=CTX_INSECURE) as response:
                return response.geturl(), response.read(limit), response.headers.get("Content-Type", "")
        except Exception as error:
            if "CERTIFICATE_VERIFY_FAILED" in str(error) or "SSL" in str(error):
                with urlopen(request, timeout=timeout, context=CTX_INSECURE) as response:
                    return response.geturl(), response.read(limit), response.headers.get("Content-Type", "")
            raise
    raise RuntimeError(f"too many redirects for {url}")


def resolved_image(url: str) -> str | None:
    try:
        final, body, content_type = fetch(url, timeout=8)
    except Exception:
        return None
    if len(body) <= 80:
        return None
    lowered = content_type.lower()
    if any(lowered.startswith(kind) for kind in IMAGE_TYPES):
        return final
    if body.startswith((b"\x89PNG", b"\xff\xd8\xff", b"GIF87a", b"GIF89a", b"RIFF")) or body.lstrip().startswith(
        (b"<svg", b"<?xml")
    ):
        return final
    path = urlparse(final).path.lower()
    if path.endswith((".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico", ".gif")):
        return final
    return None


def looks_like_image(url: str) -> bool:
    return resolved_image(url) is not None


def logo_from(website: str) -> str | None:
    final, raw, _ = fetch(website, timeout=15)
    html = raw.decode("utf-8", "replace")
    parser = Marks()
    try:
        parser.feed(html)
    except Exception:
        parser = Marks()
    candidates: list[str] = []
    for _, href in sorted(parser.icons, key=lambda item: item[0]):
        logo = absolute(final, href)
        if logo:
            candidates.append(logo)
    og = absolute(final, parser.og)
    if og:
        candidates.append(og)
    for match in re.finditer(r"([^{}]+)\{([^{}]+)\}", html):
        selector, body = match.group(1).lower(), match.group(2)
        if not any(word in selector for word in ("logo", "logotyp", "logga")):
            continue
        for url_match in re.finditer(r"url\((['\"]?)([^)'\"]+)\1\)", body, re.I):
            logo = absolute(final, url_match.group(2))
            if logo:
                candidates.append(logo)
    for match in re.finditer(r"url\((['\"]?)([^)'\"]+)\1\)", html, re.I):
        href = match.group(2)
        if any(word in href.lower() for word in ("logo", "logotyp", "logga")):
            logo = absolute(final, href)
            if logo:
                candidates.append(logo)
    origin = f"{urlparse(final).scheme}://{urlparse(final).netloc}"
    candidates.extend(
        [
            f"{origin}/apple-touch-icon.png",
            f"{origin}/apple-touch-icon-precomposed.png",
            f"{origin}/favicon.ico",
        ]
    )
    seen: set[str] = set()
    for logo in candidates:
        if logo in seen:
            continue
        seen.add(logo)
        resolved = resolved_image(logo)
        if resolved:
            return resolved
    host = urlparse(final).netloc.lower().removeprefix("www.")
    tried = 0
    for href in re.findall(r'(?:src|data-src)=["\']([^"\']+)', html, re.I):
        logo = absolute(final, href)
        if not logo:
            continue
        lowered = logo.lower()
        if any(piece in lowered for piece in ("unsplash", "placeholder", "pixel", "spacer", "santa_")):
            continue
        logo_host = urlparse(logo).netloc.lower().removeprefix("www.")
        if host not in logo_host and logo_host not in host and "usercontent.one" not in logo_host:
            continue
        tried += 1
        resolved = resolved_image(logo)
        if resolved:
            return resolved
        if tried >= 6:
            break
    return None


def school_rows() -> list[dict]:
    rows = []
    for relative in SCHOOL_FILES:
        payload = json.loads((ROOT / relative).read_text())
        rows.extend(school for school in payload.get("schools", []) if isinstance(school, dict))
    return rows


def listing_school_ids() -> dict[str, str]:
    mapping: dict[str, str] = {}
    payload = json.loads(PRICES_PATH.read_text())
    for school in payload.get("schools", []):
        school_id = school.get("id")
        if not isinstance(school_id, str):
            continue
        for listing_id in school.get("listingIds") or []:
            if isinstance(listing_id, str) and listing_id:
                mapping[listing_id] = school_id
    return mapping


def has_mark(by_key: dict[str, str], key: str, listing_map: dict[str, str]) -> bool:
    if key in by_key:
        return True
    school_id = listing_map.get(key)
    return bool(school_id and school_id in by_key)


def missing_targets(by_key: dict[str, str]) -> dict[str, list[str]]:
    """Website -> school ids that still have no stored mark."""
    listing_map = listing_school_ids()
    wanted: dict[str, list[str]] = {}
    for school in school_rows():
        website = school.get("website")
        if not isinstance(website, str) or not website.startswith(("http://", "https://")):
            continue
        keys = [school.get("id"), *(school.get("listingIds") or [])]
        pending = [
            key
            for key in keys
            if isinstance(key, str) and key and not has_mark(by_key, key, listing_map)
        ]
        if not pending:
            continue
        wanted.setdefault(website, [])
        for key in pending:
            if key not in wanted[website]:
                wanted[website].append(key)
    return wanted


def live_listing_ids() -> dict[str, str]:
    """id8 -> listing id for Swedish directory rows we can name."""
    ids: dict[str, str] = {}
    prices = json.loads(PRICES_PATH.read_text())
    for school in prices.get("schools", []):
        for listing_id in school.get("listingIds") or []:
            if isinstance(listing_id, str) and listing_id:
                ids[listing_id.replace("-", "")[:8]] = listing_id
    unmatched = json.loads(UNMATCHED_PATH.read_text())
    for row in unmatched.get("listings", []):
        listing_id = row.get("listingId")
        if isinstance(listing_id, str) and listing_id:
            ids[listing_id.replace("-", "")[:8]] = listing_id
    return ids


def website_from_profile(url: str) -> str | None:
    try:
        _, raw, _ = fetch(url, timeout=12)
    except Exception:
        return None
    html = raw.decode("utf-8", "replace").replace("\\/", "/")
    hrefs = re.findall(r"https?://[^\s\"'<>]+", html)
    preferred = []
    other = []
    for href in hrefs:
        clean = href.rstrip("\\").rstrip(".,);")
        host = urlparse(clean).netloc.lower().removeprefix("www.")
        if not host or any(host == social or host.endswith("." + social) for social in SOCIAL_HOSTS):
            continue
        if any(skip in clean.lower() for skip in SKIP):
            continue
        if "mer info" in html.lower() and clean in html[html.lower().find("mer info") : html.lower().find("mer info") + 240]:
            preferred.append(clean)
        else:
            other.append(clean)
    for href in preferred + other:
        return href.split("?")[0]
    return None


def add_live_listing_targets(by_key: dict[str, str], wanted: dict[str, list[str]]) -> None:
    listing_map = listing_school_ids()
    id8_to_listing = live_listing_ids()
    try:
        _, raw, _ = fetch("https://www.drivelinkup.com/sitemap.xml", timeout=30, limit=8_000_000)
    except Exception as error:
        print("sitemap unread", error, flush=True)
        return
    xml = raw.decode("utf-8", "replace")
    urls = []
    for line in xml.split("<loc>"):
        if "https://www.drivelinkup.com/trafikskola/" not in line:
            continue
        url = line.split("</loc>", 1)[0].strip()
        if url.count("/") >= 5:
            urls.append(url)
    pending: list[tuple[str, str]] = []
    for url in urls:
        slug = url.rstrip("/").rsplit("/", 1)[-1]
        id8 = slug.rsplit("-", 1)[-1]
        listing_id = id8_to_listing.get(id8)
        if not listing_id or has_mark(by_key, listing_id, listing_map):
            continue
        pending.append((listing_id, url))
    print(f"live listings without a mark {len(pending)}", flush=True)

    def job(item: tuple[str, str]) -> tuple[str, str | None]:
        listing_id, url = item
        return listing_id, website_from_profile(url)

    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(job, item) for item in pending]
        for future in as_completed(futures):
            listing_id, website = future.result()
            if not website:
                continue
            wanted.setdefault(website, [])
            if listing_id not in wanted[website]:
                wanted[website].append(listing_id)


def write_logos(payload: dict, by_key: dict[str, str]) -> None:
    payload["byKey"] = dict(sorted(by_key.items()))
    payload["meta"] = {
        "collectedAt": date.today().isoformat(),
        "note": "Logo URLs read from each business's own website. Identification only.",
    }
    LOGO_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")


def main() -> None:
    payload = json.loads(LOGO_PATH.read_text())
    by_key = payload.get("byKey")
    if not isinstance(by_key, dict):
        by_key = {}
    targets = missing_targets(by_key)
    add_live_listing_targets(by_key, targets)
    print(f"sites to read {len(targets)}", flush=True)
    found = 0

    def job(website: str) -> tuple[str, str | None]:
        try:
            return website, logo_from(website)
        except Exception:
            return website, None

    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = [pool.submit(job, website) for website in targets]
        for index, future in enumerate(as_completed(futures), start=1):
            website, logo = future.result()
            if logo:
                for key in targets[website]:
                    by_key.setdefault(key, logo)
                found += 1
            if index % 100 == 0:
                write_logos(payload, by_key)
                print(f"read {index}/{len(targets)} with a mark {found}", flush=True)

    write_logos(payload, by_key)
    print("wrote", LOGO_PATH, "keys", len(by_key), "new sites", found)


if __name__ == "__main__":
    main()
