#!/usr/bin/env python3
"""Read data/media.csv (one row per creator/company) and return the photos and logos to show.
Columns: type (creator|company), id, name, website, image_url, source, license, credit.
- image_url: an https link to a licensed or official image (square works best, at least 128x128).
  For creators this is a photo; for companies a logo. Leave empty to show no image.
- source / license / credit: where the image came from and on what terms; credit is shown on hover.
Companies with a website but no image_url fall back to the icon served by their own website."""
import csv, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
def load():
    out = {"creators": {}, "companies": {}}; errors = []
    p = ROOT / "data/media.csv"
    if not p.exists(): return out, errors
    for i, r in enumerate(csv.DictReader(open(p, newline="", encoding="utf-8")), start=2):
        url = (r.get("image_url") or "").strip()
        site = re.sub(r"^www\.", "", re.sub(r"^https?://", "", (r.get("website") or "").strip()).split("/")[0])
        if not url:
            if r["type"].strip() == "company" and "." in site:
                out["companies"][r["id"].strip()] = {"url": f"https://icons.duckduckgo.com/ip3/{site}.ico", "credit": "", "site": site}
            continue
        if not re.match(r"^https://[^\s\"'<>]+$", url): errors.append(f"media.csv line {i}: image_url must be an https link ({r.get('id')})"); continue
        if not (r.get("license") or "").strip(): errors.append(f"media.csv line {i}: add the license or permission for {r.get('name')}"); continue
        key = "creators" if r["type"].strip() == "creator" else "companies"
        out[key][r["id"].strip()] = {"url": url, "credit": (r.get("credit") or r.get("source") or "").strip()}
    return out, errors
if __name__ == "__main__":
    m, err = load()
    print(f"photos: {len(m['creators'])} creators, logos: {sum(1 for v in m['companies'].values() if 'site' not in v)} companies (+ {sum(1 for v in m['companies'].values() if 'site' in v)} site icons)")
    for e in err: print("  E", e)
    sys.exit(1 if err else 0)
