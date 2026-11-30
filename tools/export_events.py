#!/usr/bin/env python3
"""Export the Creator Events workbook to data/events.json (the single data source).

Usage:
  python3 tools/export_events.py Gaply_Media_Creator_Events_2027.xlsx [data/verification-*.json ...]

- Maps the Events sheet's snake_case headers directly; empty strings become null.
- Dates stay ISO local calendar dates (YYYY-MM-DD).
- IDs and slugs are kept exactly as in the workbook (stable URLs).
- Verification logs (newest last) are merged in under "verification".
- The SEO landing pages sheet is exported to data/landing-pages.json.
"""
import json, sys, pathlib, datetime
import openpyxl

ROOT = pathlib.Path(__file__).resolve().parent.parent

def clean(v):
    if v is None: return None
    if isinstance(v, (datetime.date, datetime.datetime)): return v.strftime("%Y-%m-%d")
    if isinstance(v, str):
        v = v.strip()
        return v or None
    return v

def main(xlsx, logs):
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    ws = wb["Events"]
    head = [c.value for c in ws[1]]
    events = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row[0]: continue
        events.append({h: clean(v) for h, v in zip(head, row)})
    ids = [e["event_id"] for e in events]; slugs = [e["slug"] for e in events]
    assert len(ids) == len(set(ids)), "duplicate event_id"
    assert len(slugs) == len(set(slugs)), "duplicate slug"
    for e in events:
        if e["start_date"] and e["end_date"]: assert e["start_date"] <= e["end_date"], e["event_id"]
        if e["page_path"]: assert e["page_path"] == f"/events/{e['slug']}", e["event_id"]
    ver = {}
    for p in logs:
        log = json.loads(pathlib.Path(p).read_text())
        for k, v in log["events"].items():
            ver[k] = {**v, "checked_on": v.get("checked_on", log["checked_on"])}
    for e in events:
        if e["event_id"] in ver: e["verification"] = ver[e["event_id"]]
    out = {"generated": datetime.date.today().isoformat(), "source": pathlib.Path(xlsx).name, "events": events}
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data/events.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    lp = [{"type": clean(r[0]), "path": clean(r[1]), "seo_title": clean(r[2]), "target_query": clean(r[3]), "brief": clean(r[4])}
          for r in wb["SEO landing pages"].iter_rows(min_row=2, values_only=True) if r[0]]
    (ROOT / "data/landing-pages.json").write_text(json.dumps(lp, ensure_ascii=False, indent=1))
    print(f"{len(events)} events, {len(ver)} with verification, {len(lp)} landing page specs")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
