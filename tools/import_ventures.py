#!/usr/bin/env python3
"""Import the filled venture-database workbook (famevest-venture-database.xlsx) into data/index-base.json.

Usage:
  import_ventures.py WORKBOOK.xlsx [BASE_JSON]      apply Update / New / Remove rows to the base dataset
  import_ventures.py --recompute DATA_JSON          recompute creator portfolio values and ranks in place,
                                                    and refresh data/index-profiles.json

Rows with an empty Action are left untouched. The Notes column is internal and never published.
A summary of every change is written next to the base file as import-report-YYYY-MM-DD.json."""
import json, sys, re, datetime, unicodedata, pathlib, collections
from urllib.parse import urlparse

ROOT = pathlib.Path(__file__).resolve().parent.parent
COUNTRY_FIX = {"austria": "AT", "us (atlanta)": "US", "other": None, "uk": "GB", "usa": "US"}
NO_RANK = {"Undisclosed"}


def clean(v):
    if v is None: return None
    if isinstance(v, (datetime.datetime, datetime.date)): return v.strftime("%Y-%m-%d")
    if isinstance(v, float) and v == int(v): return int(v)
    if isinstance(v, str):
        v = v.strip()
        if not v: return None
        if re.fullmatch(r"\d{4}-\d{2}-\d{2}( 00:00:00)?", v): return v[:10]
    return v


def num(v):
    v = clean(v)
    if v is None: return None
    if isinstance(v, (int, float)): return int(v) if float(v) == int(v) else v
    f = float(re.sub(r"[,$\s]", "", str(v)))
    return int(f) if f == int(f) else f


def urls(v):
    return [u.strip() for u in re.split(r"[\n\r]+", str(v or "")) if u.strip()]


def country(v):
    v = clean(v)
    if v is None: return None
    k = str(v).strip().lower()
    if k in COUNTRY_FIX: return COUNTRY_FIX[k]
    if not re.fullmatch(r"[A-Za-z]{2}", v): raise SystemExit(f"unrecognised country: {v!r}")
    return v.upper()


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "x"


def unique_id(name, taken):
    base = slug(name); i, s = 1, base
    while s in taken: i += 1; s = f"{base}-{i}"
    taken.add(s); return s


def rows(wb, name):
    ws = wb[name]; h = [c.value for c in ws[1]]; out = []
    for i, r in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
        if any(v is not None and str(v).strip() for v in r):
            x = {k: clean(v) for k, v in zip(h, r)}; x["_row"] = i; out.append(x)
    return out


def recompute(d, touched=()):
    """Creator portfolio values and ranks for everyone; company ranking values only for imported rows
    (rows set by data/index-corrections.json keep their editorial ranking value)."""
    B = {b["id"]: b for b in d["businesses"]}
    for b in (B[i] for i in touched if i in B):
        par = B.get(b.get("parent"))
        rolled = par is not None and par["vtype"] not in NO_RANK
        b["rank"] = 0 if (b["vtype"] in NO_RANK or rolled) else (b.get("vlow") or 0)
    links = collections.defaultdict(list)
    for l in d["links"]: links[l["c"]].append(B[l["b"]])
    for c in d["creators"]:
        bs = links[c["id"]]; act = [b for b in bs if b["active"]]
        c["pv"] = sum(b["rank"] for b in act if b.get("rank"))
        c["est"] = any(b["vtype"] in ("Floor (at least)", "Range") and b.get("rank") for b in act)
        c["act"], c["all"] = len(act), len(bs)
    pvs = sorted((c["pv"] for c in d["creators"]), reverse=True)
    first = {}
    for i, v in enumerate(pvs, 1): first.setdefault(v, i)
    for c in d["creators"]: c["rank"] = first[c["pv"]]


def write_profiles(d):
    host = lambda w: urlparse(w).netloc.removeprefix("www.") if w else None
    prof = {"creators": [{"id": c["id"], "name": c["name"]} for c in sorted(d["creators"], key=lambda c: (c["rank"], c["name"]))],
            "companies": [{"id": b["id"], "name": b["name"], "host": host(b.get("web"))} for b in sorted(d["businesses"], key=lambda b: b["name"].lower())],
            "activity": [{k: a[k] for k in ("date", "type", "about", "ref", "name", "sum")} for a in d["activity"][:12]]}
    (ROOT / "data/index-profiles.json").write_text(json.dumps(prof, ensure_ascii=False, indent=1))


def main(xlsx, base_path):
    import openpyxl
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    d = json.loads(pathlib.Path(base_path).read_text())
    today = datetime.date.today().isoformat()
    B = {b["id"]: b for b in d["businesses"]}; C = {c["id"]: c for c in d["creators"]}
    rep = collections.defaultdict(list)
    taken_b, taken_c = set(B), set(C)
    S = d["sources"]; touched = set()

    def reg(us, date=None):
        for u in us:
            if not re.match(r"^https?://", u): raise SystemExit(f"malformed source URL: {u}")
            if u not in S:
                h = urlparse(u).netloc.removeprefix("www.")
                S[u] = [h, h, date, 1]

    for r in rows(wb, "Ventures"):
        a = r["Action"]
        if not a: continue
        if a == "Remove":
            bid = r["Business ID"]; B.pop(bid, None); rep["ventures_removed"].append(bid); continue
        if a == "New":
            bid = unique_id(r["Business"], taken_b); b = {"id": bid}; B[bid] = b; d["businesses"].append(b)
            touched.add(bid); rep["ventures_added"].append(r["Business"])
        else:
            b = B[r["Business ID"]]; touched.add(b["id"]); rep["ventures_updated"].append(b["name"])
        vtype = r["Valuation type"] or "Undisclosed"
        src = urls(r["Valuation sources"]); reg(src, r["Last updated"])
        b.update({"name": r["Business"], "sector": r["Sector"] or "Other", "country": country(r["Country"]),
                  "active": (r["Active"] or "Yes") == "Yes", "vtype": vtype,
                  "vlow": None if vtype == "Undisclosed" else num(r["Valuation, low or exact (USD)"]),
                  "vhigh": num(r["Valuation, high (USD)"]) if vtype == "Range" else None,
                  "cls": r["Classification"] or "Undisclosed", "vasof": r["Valuation as of"],
                  "raised": num(r["Capital raised (USD)"]), "rstatus": r["Capital raised status"] or "Undisclosed",
                  "desc": r["Description"], "web": r["Website"], "vsrc": src, "sourced": bool(src),
                  "updated": r["Last updated"] or today, "parent": r["Parent business ID"]})
        if b["rstatus"] == "Amount" and not b["raised"]: b["rstatus"] = "Undisclosed"
        if b["raised"] and b["rstatus"] == "Undisclosed": b["rstatus"] = "Amount"
    d["businesses"] = [b for b in d["businesses"] if b["id"] in B]
    byname_b = {b["name"].lower(): b["id"] for b in d["businesses"]}

    for r in rows(wb, "Creators"):
        a = r["Action"]
        if not a: continue
        if a == "Remove":
            C.pop(r["Creator ID"], None); rep["creators_removed"].append(r["Creator ID"]); continue
        if a == "New":
            cid = unique_id(r["Creator"], taken_c)
            c = {"id": cid, "rank": 0, "pv": 0, "est": False, "act": 0, "all": 0, "changed": today}
            C[cid] = c; d["creators"].append(c); rep["creators_added"].append(r["Creator"])
        else:
            c = C[r["Creator ID"]]; rep["creators_updated"].append(c["name"])
        c.update({"name": r["Creator"], "niche": r["Niche"] or "Other", "country": country(r["Country"]),
                  "platforms": [p.strip().lower() for p in str(r["Platforms"] or "").split(",") if p.strip()],
                  "status": r["Data status"] or "Unverified"})
    d["creators"] = [c for c in d["creators"] if c["id"] in C]
    byname_c = {c["name"].lower(): c["id"] for c in d["creators"]}

    def rid(idv, name, ids, byname, what, row):
        if idv in ids: return idv
        k = (name or "").lower()
        if k in byname: return byname[k]
        raise SystemExit(f"{what} row {row}: cannot find {name!r} ({idv})")

    L = {(l["c"], l["b"]): l for l in d["links"]}
    for r in rows(wb, "Creator links"):
        a = r["Action"]
        if not a: continue
        cid = rid(r["Creator ID"], r["Creator"], C, byname_c, "Creator links", r["_row"])
        bid = rid(r["Business ID"], r["Business"], B, byname_b, "Creator links", r["_row"])
        if a == "Remove":
            L.pop((cid, bid), None); rep["links_removed"].append(f"{r['Creator']} -> {r['Business']}"); continue
        src = urls(r["Sources"]); reg(src)
        l = L.setdefault((cid, bid), {"c": cid, "b": bid})
        l.update({"rel": r["Relationship"] or "Licensing partner", "conf": r["Confirmed"], "src": src})
        rep["links_added" if a == "New" else "links_updated"].append(f"{r['Creator']} -> {r['Business']} ({l['rel']})")
        C[cid]["changed"] = max(filter(None, [C[cid].get("changed"), r["Confirmed"], B[bid].get("updated")]))
    d["links"] = [l for l in L.values() if l["c"] in C and l["b"] in B]

    for r in rows(wb, "Activity"):
        a = r["Action"]
        if not a: continue
        about = r["About"] or "Business"
        if not r["Date"]:
            rep["held_back"].append(f"Activity row {r['_row']} ({r['Name']}): no date"); continue
        ref = rid(r["ID"], r["Name"], B if about == "Business" else C,
                  byname_b if about == "Business" else byname_c, "Activity", r["_row"])
        key = (r["Date"], about, ref, r["Change type"])
        if a == "Remove":
            d["activity"] = [x for x in d["activity"] if (x["date"], x["about"], x["ref"], x["type"]) != key]; continue
        src = urls(r["Sources"]); reg(src, r["Date"])
        item = {"date": r["Date"], "type": r["Change type"], "about": about, "ref": ref,
                "name": (B if about == "Business" else C)[ref]["name"], "sum": r["Summary"], "src": src}
        d["activity"] = [x for x in d["activity"] if (x["date"], x["about"], x["ref"], x["type"], x["sum"]) != (*key, item["sum"])]
        d["activity"].append(item)
        rep["activity_added" if a == "New" else "activity_updated"].append(f"{r['Date']} {item['name']}: {r['Change type']}")
    d["activity"].sort(key=lambda x: x["date"], reverse=True)

    for b in d["businesses"]:
        if b.get("parent") and b["parent"] not in B:
            rep["warnings"].append(f"{b['name']}: parent {b['parent']} not found, cleared"); b["parent"] = None
    recompute(d, touched)
    d["meta"]["imported"] = today; d["meta"]["import_file"] = pathlib.Path(xlsx).name
    pathlib.Path(base_path).write_text(json.dumps(d, ensure_ascii=False))
    rp = pathlib.Path(base_path).parent / f"import-report-{today}.json"
    rp.write_text(json.dumps(rep, ensure_ascii=False, indent=1))
    print({k: len(v) for k, v in rep.items()}, "->", rp)


if __name__ == "__main__":
    if sys.argv[1] == "--recompute":
        p = pathlib.Path(sys.argv[2]); d = json.loads(p.read_text()); recompute(d)
        p.write_text(json.dumps(d, ensure_ascii=False)); write_profiles(d); print("recomputed", p)
    else:
        main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else str(ROOT / "data/index-base.json"))
