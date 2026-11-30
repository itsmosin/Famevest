#!/usr/bin/env python3
"""Automated data checks before each publish: duplicates, broken references, inconsistent metrics,
missing sources and outdated figures. Usage: check_data.py [DATA_JSON]  (exit code 1 on errors)"""
import json, sys, re, datetime, collections, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
p = sys.argv[1] if len(sys.argv) > 1 else str(ROOT.parent / "build/data.json")
d = json.loads(open(p).read()); today = datetime.date.today()
B = {b["id"]: b for b in d["businesses"]}; C = {c["id"]: c for c in d["creators"]}; S = d["sources"]
err, warn = [], []
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
for kind, rows in (("company", d["businesses"]), ("creator", d["creators"])):
    for k, n in collections.Counter(norm(r["name"]) for r in rows).items():
        if n > 1: warn.append(f"possible duplicate {kind} name: {[r['name'] for r in rows if norm(r['name']) == k]}")
    for k, n in collections.Counter(r["id"] for r in rows).items():
        if n > 1: err.append(f"duplicate {kind} id: {k}")
for l in d["links"]:
    if l["b"] not in B or l["c"] not in C: err.append(f"link to missing record: {l['c']} -> {l['b']}")
    if not l.get("src"): warn.append(f"link without source: {l['c']} -> {l['b']}")
for a in d["activity"]:
    if (a["ref"] not in B and a["about"] == "Business") or (a["ref"] not in C and a["about"] != "Business"): err.append(f"activity about missing record: {a['ref']}")
    for u in a.get("src", []):
        if u not in S: warn.append(f"activity source not registered: {u}")
for b in d["businesses"]:
    if b["vtype"] != "Undisclosed" and not b.get("vsrc"): warn.append(f"{b['id']}: valuation without a source")
    if b["vtype"] == "Undisclosed" and b.get("rank"): err.append(f"{b['id']}: undisclosed valuation has a ranking value")
    if b["rstatus"] == "Amount" and not b.get("raised"): err.append(f"{b['id']}: capital raised marked Amount without a figure")
    if b.get("rounds") and b["rstatus"] == "Amount" and sum(r["amount"] for r in b["rounds"]) > b["raised"]: err.append(f"{b['id']}: rounds exceed capital raised")
    if b.get("parent") and b["parent"] not in B: err.append(f"{b['id']}: missing parent {b['parent']}")
    if b.get("vasof") and b["vtype"] != "Undisclosed" and (today - datetime.date.fromisoformat(b["vasof"])).days > 730: warn.append(f"{b['id']}: valuation older than 2 years ({b['vasof']})")
    for r in (b.get("rounds") or []) + ([b["acq"]] if b.get("acq") else []):
        if r.get("state") == "Announced" and (today - datetime.date.fromisoformat(r["date"])).days > 120: warn.append(f"{b['id']}: transaction still 'Announced' after 120 days ({r['date']}); confirm completion")
    if b.get("revenue") and b["vtype"] != "Undisclosed" and b.get("vlow") == b["revenue"]["amount"]: err.append(f"{b['id']}: valuation equals revenue; check the metric")
for c in d["creators"]:
    act = [B[l["b"]] for l in d["links"] if l["c"] == c["id"] and B[l["b"]]["active"]]
    calc = sum(b["rank"] for b in act if b.get("rank"))
    if c.get("pv") and abs(calc - c["pv"]) > 1: err.append(f"{c['id']}: portfolio value {c['pv']} != sum of active ranked companies {calc}")
for u, s in S.items():
    if not re.match(r"^https?://", u): err.append(f"malformed source URL: {u}")
print(f"checked {len(B)} companies, {len(C)} creators, {len(d['links'])} links, {len(S)} sources")
print(f"errors: {len(err)}"); [print("  E", e) for e in err]
print(f"warnings: {len(warn)}"); [print("  W", w) for w in warn[:25]]; print("  ..." if len(warn) > 25 else "")
sys.exit(1 if err else 0)
