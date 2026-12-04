#!/usr/bin/env python3
"""Read data/profiles-extra.csv: optional profile facts the team adds by hand.
Columns: type (creator|company), id, name, website (official site), bio, founded, headquarters, business_model,
instagram, youtube, tiktok, x, linkedin (official profile URLs), audience_total, audience_as_of, source_url.
Rules: source_url is optional (team-supplied rows may leave it blank) but must be https when given. Social links must be https.
Creators use bio, social links and audience; companies use bio, founded, headquarters and business_model."""
import csv, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SOC = ["website", "instagram", "youtube", "tiktok", "x", "linkedin"]
def load():
    out = {"creators": {}, "companies": {}}; errors = []
    p = ROOT / "data/profiles-extra.csv"
    if not p.exists(): return out, errors
    for i, r in enumerate(csv.DictReader(open(p, newline="", encoding="utf-8")), start=2):
        r = {k: (v or "").strip() for k, v in r.items()}
        facts = {k: r.get(k, "") for k in ["bio", "founded", "headquarters", "business_model", "audience_total", "audience_as_of"] + SOC}
        if not any(facts.values()): continue
        src = r.get("source_url", "")
        if src and not re.match(r"^https://\S+$", src): errors.append(f"profiles-extra.csv line {i}: source_url must be an https link ({r.get('name')})"); continue
        bad = [k for k in SOC if facts[k] and not re.match(r"^https://\S+$", facts[k])]
        if bad: errors.append(f"profiles-extra.csv line {i}: {', '.join(bad)} must be https links"); continue
        if facts["founded"] and not re.match(r"^(1[89]|20)\d\d$", facts["founded"]): errors.append(f"profiles-extra.csv line {i}: founded must be a year"); continue
        if facts["audience_total"] and not re.match(r"^\d+$", facts["audience_total"].replace(",", "")): errors.append(f"profiles-extra.csv line {i}: audience_total must be a whole number"); continue
        rec = {k: v for k, v in facts.items() if v}
        if "audience_total" in rec: rec["audience_total"] = int(rec["audience_total"].replace(",", ""))
        rec["src"] = src
        out["creators" if r["type"] == "creator" else "companies"][r["id"]] = rec
    return out, errors
if __name__ == "__main__":
    m, err = load()
    print(f"profile extras: {len(m['creators'])} creators, {len(m['companies'])} companies")
    for e in err: print("  E", e)
    sys.exit(1 if err else 0)
