#!/usr/bin/env python3
"""Apply data/index-corrections.json to the dataset export used by the app.
Usage: apply_corrections.py BASE_JSON OUT_JSON"""
import json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
base, out = sys.argv[1], sys.argv[2]
d = json.loads(pathlib.Path(base).read_text())
cx = json.loads((ROOT / "data/index-corrections.json").read_text())
d["sources"].update(cx.get("sources", {}))
B = {b["id"]: b for b in d["businesses"]}
for bid, ch in cx["businesses"].items():
    assert bid in B, bid
    for k, v in ch.items():
        if not k.startswith("_"): B[bid][k] = v
    for r in ch.get("rounds", []) + ([ch["acq"]] if "acq" in ch else []) + ([ch["revenue"]] if "revenue" in ch else []):
        for u in r.get("src", []): assert u in d["sources"], f"{bid}: source not registered: {u}"
pathlib.Path(out).write_text(json.dumps(d, ensure_ascii=False))
print("applied corrections to", len(cx["businesses"]), "companies")
