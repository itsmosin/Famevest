#!/usr/bin/env python3
"""Merge a filled data/famevest-profiles-to-fill.csv back into data/media.csv and data/profiles-extra.csv.
Usage: python3 tools/import_fill.py [path-to-filled.csv]   then run tools/build_site.py.
Only non-empty cells overwrite existing values; empty cells never erase anything."""
import csv, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data/famevest-profiles-to-fill.csv"
filled = {(r["type"].strip(), r["id"].strip()): r for r in csv.DictReader(open(src, newline="", encoding="utf-8-sig"))}
def merge(path, mapping):
    rows = list(csv.DictReader(open(path, newline="", encoding="utf-8"))); hdr = list(rows[0].keys()); n = 0
    for r in rows:
        f = filled.get((r["type"], r["id"]))
        if not f: continue
        for dst, s in mapping.items():
            v = (f.get(s) or "").strip()
            if v and r.get(dst, "") != v: r[dst] = v; n += 1
    with open(path, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=hdr); w.writeheader(); w.writerows(rows)
    return n
a = merge(ROOT / "data/media.csv", {"image_url": "image_url", "license": "image_license", "credit": "image_credit"})
b = merge(ROOT / "data/profiles-extra.csv", {k: k for k in ["website", "instagram", "youtube", "tiktok", "x", "linkedin", "source_url"]})
print(f"updated {a} image cells and {b} link cells")
