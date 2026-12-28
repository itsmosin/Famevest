#!/usr/bin/env python3
"""Pre-render Famevest Stories from data/stories/articles.json.

Usage:
  python3 tools/build_stories.py                       # production: published stories only
  python3 tools/build_stories.py --drafts              # staging: also render drafts (noindex, banner)
  python3 tools/build_stories.py --preview DIR         # file-relative links, drafts included

Publishing gate (IMPLEMENTATION.md):
  live = status == "published" AND author AND published_at AND disclosure are set.
  A published story missing any of these stops the build. Drafts are never in the
  production build, the sitemap or structured-data lists; staging/preview builds
  render them with noindex,nofollow and a draft banner.
Index links: only names that resolve to an existing Index profile (data/index-profiles.json),
first mention per profile per story. Unmatched names are reported, never guessed.
"""
import json, sys, re, html, unicodedata, datetime, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_events import Site, E, head, foot, crumbs, asset, SITE, BRAND, NEWSLETTER, ROOT
import story_graphics as G

ARTICLES = ROOT / "data/stories/articles.json"
# Verified identities that are spelled differently in the copy than in the Index.
ALIASES = {"Jimmy Donaldson": ("creator", "mrbeast")}
# Where a name exists as both a creator and a company profile, the copy refers to the company.
PREFER_COMPANY = {"Dude Perfect"}
CTA = {"Famevest Index": ("", "#index", "Open the Famevest Index"),
       "Famevest Weekly": None,                                   # rendered as a signup form
       "Audience value tool": ("", "#tools", "Try the audience tool")}
CAT_SLUG = lambda c: re.sub(r"[^a-z0-9]+", "-", c.lower().replace("&", "and")).strip("-")
CATS = [("Case Studies", "Creator-owned companies, their economics and growth."),
        ("News", "Launches, funding, acquisitions and leadership changes."),
        ("Business Ideas", "Business models and opportunities creators can build."),
        ("Monetization", "Revenue beyond sponsorships, deal structures and audience value."),
        ("Research", "Source-backed analysis of creator companies, deals and capital."),
        ("Interviews", "Conversations with creator founders, operators and investors.")]
NL_CONTEXT = {"Research": "Subscribe to get analysis like this, plus the week's investments and acquisitions, every Monday.",
              "Case Studies": "Subscribe to get case studies like this, plus ownership changes from the Index, every Monday.",
              "Monetization": "Subscribe to get deal structures and creator business models explained, every Monday.",
              "News": "Subscribe to get the week's launches, investments and acquisitions, every Monday.",
              "Business Ideas": "Subscribe to get the business models creators are building, every Monday.",
              "Interviews": "Subscribe to get founder interviews and the deals behind them, every Monday."}
HYPO = re.compile(r"\b(hypothetical|illustrative|imagine|assume)\b", re.I)
CONSENT = "By subscribing you agree to receive {nl} by email. Unsubscribe at any time."
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower())

# ---------------------------------------------------------------- data
def load(include_drafts):
    arts = json.loads(ARTICLES.read_text())
    ids, slugs = set(), set()
    for a in arts:
        assert a["id"] not in ids and a["slug"] not in slugs, a["id"]
        ids.add(a["id"]); slugs.add(a["slug"])
        assert a["canonical_path"] == "/stories/" + a["slug"], a["id"]
        assert "—" not in a["body_markdown"] + a["title"] + a["meta_description"], f"em dash in {a['id']}"
        a["path"] = a["canonical_path"].strip("/")
        a["live"] = a["status"] == "published"
        if a["live"]:
            missing = [k for k in ("author", "published_at", "disclosure") if not a.get(k)]
            if missing: sys.exit(f"{a['id']} is marked published but is missing: {', '.join(missing)}")
            datetime.date.fromisoformat(a["published_at"][:10])
    shown = [a for a in arts if a["live"] or include_drafts]
    return arts, shown

PAL = ["#F9F1E6", "#FBF3E8", "#F9F1E6", "#F6EDDE", "#FFF9EF", "#F6EDDE", "#F9F1E6"]
def _fnv(s):
    h = 2166136261
    for ch in s: h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return h
def initials(name):
    w = [x for x in re.sub(r"[^\w\s]", "", re.sub(r"\(.*?\)", "", name)).split() if x]
    return ((w[0][0] if w else "") + (w[1][0] if len(w) > 1 else "")).upper() or name[:1]
HOSTS = {}
import apply_media
MEDIA, _ = apply_media.load()
def avatar(kind, pid, name, size=28):
    """Creator: initials disc. Company: site icon from its official website, initials tile if it fails to load."""
    bg = PAL[_fnv(name) % len(PAL)]; r = 50 if kind == "creator" else 22; t = initials(name)
    svg = (f'<svg class="av" width="{size}" height="{size}" style="width:{size}px;height:{size}px" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="{r}" fill="{bg}"/>'
           f'<text x="50" y="62" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="{34 if len(t) > 1 else 40}" fill="#111">{E(t)}</text></svg>')
    m = MEDIA["creators" if kind == "creator" else "companies"].get(pid)
    h = HOSTS.get(pid) if kind == "company" else None
    if m and not (m.get("site") and h): src, cr = m["url"], m.get("credit", "")
    elif h: src, cr = f"https://icons.duckduckgo.com/ip3/{h}.ico", ""
    else: return svg
    tip = f' title="{"Photo" if kind == "creator" else "Logo"}: {E(cr)}"' if cr else ""
    fit = "cover" if kind == "creator" else "contain"
    return f'<span class="avw" style="width:{size}px;height:{size}px">{svg}<img class="av" src="{E(src)}" width="{size}" height="{size}" style="object-fit:{fit};border-radius:{r}%" alt=""{tip} loading="lazy" onload="this.className+=&#39; ld&#39;" onerror="this.remove()"></span>'

def profiles():
    p = json.loads((ROOT / "data/index-profiles.json").read_text())
    HOSTS.update({b["id"]: b.get("host") for b in p["companies"]})
    C = {norm(c["name"]): ("creator", c["id"], c["name"]) for c in p["creators"]}
    B = {norm(b["name"]): ("company", b["id"], b["name"]) for b in p["companies"]}
    return C, B, p["activity"]

def resolve(a, C, B):
    """name in copy -> (kind, id, index name). Exact normalized match only.
    Candidates: the pack's index_entities, known aliases, and any full Index profile name
    that appears verbatim (word-bounded) in the copy."""
    found, missing = {}, []
    mentioned = [v[2] for v in list(C.values()) + list(B.values())
                 if len(v[2]) > 2 and re.search(r"(?<![\w])" + re.escape(v[2]) + r"(?![\w])", a["body_markdown"])]
    for name in dict.fromkeys(a["index_entities"] + [n for n in ALIASES if n in a["body_markdown"]] + mentioned):
        k = norm(name)
        if name in ALIASES:
            kind, pid = ALIASES[name]; ref = (C if kind == "creator" else B)
            hit = next(v for v in ref.values() if v[1] == pid)
        elif name in PREFER_COMPANY and k in B: hit = B[k]
        else: hit = B.get(k) if k in B and k not in C else C.get(k) or B.get(k)
        if hit: found[name] = hit
        else: missing.append(name)
    return found, missing

# ---------------------------------------------------------------- markdown (small, strict subset)
REF = re.compile(r"\[(\d+(?:\s*[,–-]\s*\d+)*)\]")

def render_body(S, path, a, ents):
    blocks = [b.strip("\n") for b in re.split(r"\n\s*\n", a["body_markdown"].strip())]
    src = {s["id"]: s for s in a["sources"]}
    seen_profile, first_cite, out, toc, linked = set(), {}, [], [], []
    cta_text = None

    def ix_href(kind, pid): return S.href(path, "", f"#{kind}-{pid}")
    def link_entities(t):
        # t is escaped plain text; link first mention of each profile
        for name in sorted(ents, key=len, reverse=True):
            kind, pid, iname = ents[name]
            if (kind, pid) in seen_profile: continue
            m = re.search(r"(?<![\w>])" + re.escape(E(name)) + r"(?![\w<])", t)
            if not m: continue
            seen_profile.add((kind, pid)); linked.append((kind, pid, iname))
            a_ = f'<a class="ix" href="{ix_href(kind, pid)}" data-ix="{kind}:{pid}" title="{E(iname)} in the Famevest Index">{m.group(0)}</a>'
            t = t[:m.start()] + "\x00" + str(len(linked) - 1) + "\x01" + t[m.end():]
            linked[-1] = linked[-1] + (a_,)
        return re.sub(r"\x00(\d+)\x01", lambda m: linked[int(m.group(1))][3], t)

    def refs(t):
        def rep(m):
            raw = m.group(1)
            if "–" in raw or "-" in raw:
                lo, hi = [int(x) for x in re.split(r"[–-]", raw)]
                rid = f"cite-{lo}-{hi}"
                for i in range(lo, hi + 1): first_cite.setdefault(i, rid)
                return f'<sup class="ref">[<a href="#sources" id="{rid}" aria-label="Sources {lo} to {hi}">{lo}–{hi}</a>]</sup>'
            parts = []
            for x in [int(v) for v in raw.split(",")]:
                assert x in src, f"{a['id']}: reference [{x}] has no source"
                idattr = "" if x in first_cite else f' id="cite-{x}"'
                first_cite.setdefault(x, f"cite-{x}")
                parts.append(f'<a href="#src-{x}"{idattr} aria-label="Source {x}: {E(src[x]["label"])}">{x}</a>')
            return '<sup class="ref">[' + ",".join(parts) + "]</sup>"
        return REF.sub(rep, t)

    def inline(t):
        t = link_entities(E(t))
        t = refs(t)
        return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)

    h2n = 0; prev = ""
    for b in blocks:
        if b.startswith("## "):
            h2n += 1
            txt = b[3:].strip(); hid = re.sub(r"[^a-z0-9]+", "-", txt.lower()).strip("-")
            toc.append((hid, txt))
            out.append(("h2", f'<h2 id="{hid}">{E(txt)}</h2>'))
        elif b.startswith("|"):
            rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in b.splitlines()]
            hdr, align, body = rows[0], rows[1], rows[2:]
            al = ["num" if x.endswith(":") else "" for x in align]
            th = "".join(f'<th scope="col" class="{al[i]}">{inline(c)}</th>' for i, c in enumerate(hdr))
            trs = "".join("<tr>" + "".join((f'<th scope="row">{inline(c)}</th>' if i == 0 else f'<td class="{al[i]}">{inline(c)}</td>') for i, c in enumerate(r)) + "</tr>" for r in body)
            if HYPO.search(prev): out.append(("p", '<p class="hypo"><span>Hypothetical model</span> Illustrative figures from this story, not results of any company.</p>'))
            out.append(("table", f'<div class="tbl c{len(hdr)}" role="region" aria-label="Table: {E(hdr[0])}" tabindex="0"><table><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div>'))
        elif b.startswith("**Explore:**"):
            cta_text = b[len("**Explore:**"):].strip()
        else:
            out.append(("p", f"<p>{inline(b)}</p>"))
        prev = b
    return out, toc, linked, cta_text, first_cite

# ---------------------------------------------------------------- page parts
def fmt_date(s): return datetime.date.fromisoformat(s[:10]).strftime("%-d %B %Y")
def words(a): return len(re.findall(r"\w+", a["body_markdown"]))

AUTHOR_URLS = {"Konstantinos Papadakis": "https://www.linkedin.com/in/fuztastiq/"}

def byline(a):
    bits = []
    names = a.get("authors") or ([a["author"]] if a.get("author") else [])
    if names:
        def one(n):
            u = AUTHOR_URLS.get(n)
            return f'<a class="author" href="{E(u)}" rel="author noopener" target="_blank">{E(n)}</a>' if u else f'<b class="author">{E(n)}</b>'
        bits.append('<span>By ' + " and ".join(one(n) for n in names) + '</span>')
    if a.get("published_at"):
        bits.append(f'<time datetime="{a["published_at"][:10]}">{fmt_date(a["published_at"])}</time>')
        if a.get("updated_at") and a["updated_at"][:10] != a["published_at"][:10]:
            bits.append(f'<span>Updated <time datetime="{a["updated_at"][:10]}">{fmt_date(a["updated_at"])}</time></span>')
    bits.append(f'<span>{max(1, round(words(a) / 230))} min read</span>')
    return '<p class="byline">' + "".join(bits) + "</p>"

def nl_form(src, ctx, title=None):
    return f"""<section class="snl" aria-label="{NEWSLETTER} signup"><div class="snl-t"><span class="kick">{NEWSLETTER}</span><h3>{E(title or ctx)}</h3>{'<p>Free, every Monday.</p>' if title else ''}</div>
<form class="nlf" data-src="story_{src}"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="sr" for="nl-{src}">Email address</label><input id="nl-{src}" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn btn-dark">Subscribe free</button></form>
<p class="consent">{CONSENT.format(nl=NEWSLETTER)}</p><p class="ok" role="status" hidden></p></section>"""

def ents_strip(a, size=30):
    ls = a.get("_linked") or []
    return f'<span class="ents">{"".join(avatar(k, p, n, size) for k, p, n, *_ in ls[:4])}</span>' if ls else ""

def card(S, path, a, size="m"):
    href = S.href(path, a["path"])
    return f"""<article class="scard s-{size}" data-cat="{E(a['category'])}"><a class="sc-art" href="{href}" tabindex="-1" aria-hidden="true">{G.svg(a, compact=True)}</a>
<div class="sc-body"><span class="kick">{E(a["category"])}</span><h3><a href="{href}">{E(a["title"])}</a></h3>{'<p>' + E(a["meta_description"]) + '</p>' if size != 's' else ''}</div></article>"""

# ---------------------------------------------------------------- pages
def page_story(S, a, by_id, shown_ids, C, B, report):
    path = a["path"]
    ents, missing = resolve(a, C, B)
    blocks, toc, linked, cta_text, cited = render_body(S, path, a, ents)
    a["_linked"] = linked
    report[a["id"]] = {"linked": [f"{k}:{p}" for k, p, *_ in linked], "matched_not_mentioned": [n for n in ents if all(ents[n][1] != p for _, p, *_ in linked)], "no_index_profile": missing}
    cr, crld = crumbs(S, path, [("Home", ""), ("Stories", "stories"), (a["title"], path)])
    canon = S.canon(path)
    og = SITE + "/stories/media/" + a["slug"] + ".png"
    art = {"@context": "https://schema.org", "@type": "Article", "headline": a["seo_title"][:110], "description": a["meta_description"],
           "mainEntityOfPage": canon, "url": canon, "image": [og], "articleSection": a["category"], "inLanguage": "en",
           "publisher": {"@type": "Organization", "name": BRAND, "url": SITE + "/", "logo": {"@type": "ImageObject", "url": SITE + "/assets/famevest-logo.png"}},
           "citation": [s["url"] for s in a["sources"]]}
    names = a.get("authors") or ([a["author"]] if a.get("author") else [])
    if names: art["author"] = [{"@type": "Person", "name": n, **({"sameAs": AUTHOR_URLS[n]} if n in AUTHOR_URLS else {})} for n in names]
    if a["live"]:
        art["datePublished"] = a["published_at"]; art["dateModified"] = a.get("updated_at") or a["published_at"]
    # body with contextual signup after the second section (unless the CTA itself is the signup)
    weekly_cta = a["primary_cta_destination"] == "Famevest Weekly"
    html_blocks, h2seen, placed = [], 0, weekly_cta
    for kind, h in blocks:
        if kind == "h2":
            h2seen += 1
            if h2seen == 3 and not placed:
                html_blocks.append(nl_form(a["id"], NL_CONTEXT[a["category"]])); placed = True
        html_blocks.append(h)
    if not placed: html_blocks.append(nl_form(a["id"], NL_CONTEXT[a["category"]]))
    # explore CTA
    dest = CTA.get(a["primary_cta_destination"], "missing")
    assert dest != "missing", a["primary_cta_destination"]
    if cta_text:
        if dest is None:
            explore = f"""<aside class="explore wk"><span class="kick">Explore</span><p>{E(cta_text)}</p>
<form class="nlf" data-src="story_cta_{a['id']}"><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="sr" for="cta-{a['id']}">Email address</label><input id="cta-{a['id']}" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn btn-white">Subscribe free</button></form>
<p class="consent">{CONSENT.format(nl=NEWSLETTER)}</p><p class="ok" role="status" hidden></p></aside>"""
        else:
            target = a.get("cta_href") or dest[1]
            chips = "".join(f'<a class="xchip" href="{S.href(path, "", f"#{k}-{p}")}" data-ix="{k}:{p}">{avatar(k, p, n, 22)}<span>{E(n)}</span></a>' for k, p, n, _ in linked[:6])
            label = "See the filtered results" if "?" in target else dest[2]
            explore = f'<aside class="explore"><span class="kick">Explore</span><p>{E(cta_text)}</p>{f"<div class=xchips>{chips}</div>" if chips else ""}<a class="btn btn-white" href="{S.href(path, "", target)}" data-cta="{E(a["primary_cta_destination"])}">{label} →</a></aside>'
    else: explore = ""
    if a.get("gaply_cta"):
        explore += f"""<aside class="gaply"><span class="kick">Partnership · Gaply</span><p>Building a company with your audience? Gaply's venture studio partners with creators. It is separate from {BRAND} editorial.</p><a class="btn btn-line" href="{S.href(path, '', '#gaply')}" data-cta="Gaply partnership">Talk to Gaply →</a></aside>"""
    srcs = "".join(f'<li id="src-{s["id"]}"><span class="sn">{s["id"]}</span><span class="sl">{E(s["label"])}<a href="{E(s["url"])}" rel="noopener" target="_blank">{E(re.sub(r"^www.", "", re.sub(r"^https?://([^/]+).*$", r"\1", s["url"])))} ↗</a></span>'
                   + (f'<a class="back" href="#{cited[s["id"]]}" aria-label="Back to first citation of source {s["id"]}">↩</a>' if s["id"] in cited else "") + "</li>" for s in a["sources"])
    in_story = "".join(f'<li><a class="ix" href="{S.href(path, "", f"#{k}-{p}")}" data-ix="{k}:{p}">{avatar(k, p, n, 30)}<span class="ixt"><span>{E(n)}</span><small>{"Creator" if k == "creator" else "Company"}</small></span></a></li>' for k, p, n, _ in linked)
    rel = [by_id[r] for r in a["related_story_ids"] if r in shown_ids]
    disclosure = (E(a["disclosure"]) + " ") if a.get("disclosure") else ""
    share_u = canon
    from urllib.parse import quote
    kt = a.get("key_takeaways") or []
    media = "".join(f'<figure class="vid"><a href="https://www.youtube.com/watch?v={E(m["id"])}" target="_blank" rel="noopener"><img src="https://i.ytimg.com/vi/{E(m["id"])}/hqdefault.jpg" alt="{E(m.get("title",""))}" loading="lazy"><span>▶ {E(m.get("title","Watch on YouTube"))}</span></a></figure>' for m in a.get("media", []) if m.get("type") == "youtube")
    body = f"""<article class="story">
<header class="shead2 wrap">{cr}
 <a class="kick" href="{S.href(path, "stories", "#" + CAT_SLUG(a["category"]))}">{E(a["category"])}</a>
 <h1>{E(a["title"])}</h1>
 <p class="dek">{E(a["meta_description"])}</p>
 <div class="metarow">{byline(a)}
  <div class="share" aria-label="Share"><button class="sbtn" data-copy="{share_u}">Copy link</button><a class="sbtn" href="https://www.linkedin.com/sharing/share-offsite/?url={quote(share_u)}" target="_blank" rel="noopener">LinkedIn</a><a class="sbtn" href="https://x.com/intent/post?url={quote(share_u)}&amp;text={quote(a['title'])}" target="_blank" rel="noopener">X</a></div></div>
</header>
<figure class="hero wrap">{G.svg(a)}<figcaption>{E(G.caption(a))} Graphic: {BRAND}.</figcaption></figure>
<div class="sgrid wrap">
 <aside class="rail">
  {f'<nav class="toc" aria-label="In this story"><h2>Contents</h2><ol>' + "".join(f'<li><a href="#{i}">{E(t)}</a></li>' for i, t in toc) + '<li><a href="#sources">Sources</a></li></ol></nav>' if toc else ''}
  {f'<div class="instory"><h2>In the Index</h2><ul>{in_story}</ul></div>' if in_story else ''}
 </aside>
 <div class="prose">
  {f'<section class="kt" aria-label="Key takeaways"><h2>Key takeaways</h2><ul>' + "".join(f"<li>{E(t)}</li>" for t in kt) + '</ul></section>' if kt else ''}
  {"".join(html_blocks)}
  {media}
  {explore}
  <section class="srcs" id="sources" aria-labelledby="sources-h"><h2 id="sources-h">Sources</h2><ol>{srcs}</ol></section>
  <section class="notes" aria-label="Editorial notes">
   <p><b>Disclosure.</b> {disclosure}{BRAND} is a media business of Gaply.</p>
   <p><b>Corrections.</b> Spotted an error? <a href="{S.href(path, "", "#contact")}">Contact the editors</a> with a source and we will review it. Read <a href="{S.href(path, "", "#methodology")}">how the Index is built</a>.</p>
  </section>
  {f'<div class="instory mob"><h2>In the Index</h2><ul>{in_story}</ul></div>' if in_story else ''}
 </div>
</div>
</article>
{f'<section class="related wrap" aria-labelledby="rel-h"><div class="shead"><h2 id="rel-h">Related stories</h2></div><div class="relgrid">' + "".join(card(S, path, r) for r in rel) + '</div><div class="secmore"><a class="btn btn-line" href="' + S.href(path, "stories") + '">All stories →</a></div></section>' if rel else ''}
"""
    meta_extra = f'<meta property="article:section" content="{E(a["category"])}">' + (f'<meta property="article:published_time" content="{a["published_at"]}">' if a["live"] else "")
    robots = "index,follow,max-image-preview:large" if a["live"] else "noindex,nofollow"
    S.write(path, head(S, path, f'{a["seo_title"]} | {BRAND}', a["meta_description"], robots=robots, jsonld=[crld, art], og_type="article",
                       active="stories", og_image=og, extra=meta_extra + FONTS, css_extra=("stories.css",)).replace(f'<meta property="og:title" content="{E(a["seo_title"])} | {BRAND}">', f'<meta property="og:title" content="{E(a["og_title"])}">').replace(f'<meta property="og:description" content="{E(a["meta_description"])}">', f'<meta property="og:description" content="{E(a["og_description"])}">')
            + body + foot(S, path))

FONTS = ""

STABS_JS = '<script>(()=>{const bs=[...document.querySelectorAll(".stabs button")];bs.forEach(b=>b.addEventListener("click",()=>{const c=b.dataset.cat;bs.forEach(x=>x.classList.toggle("on",x===b));\ndocument.querySelectorAll("[data-cat]:is(.scard,.lstory)").forEach(e=>e.hidden=!!c&&e.dataset.cat!==c);\ndocument.querySelectorAll(".secgrid,.catsec").forEach(g=>g.hidden=!g.querySelector("[data-cat]:not([hidden])"));\nconst none=document.querySelector(".stabs-none");if(none)none.hidden=!!document.querySelector("[data-cat]:is(.scard,.lstory):not([hidden])")}))})()</script>'

def page_hub(S, shown, live, activity):
    path = "stories"
    cr, crld = crumbs(S, path, [("Home", ""), ("Stories", "stories")])
    lds = [crld]
    if live:
        lds.append({"@context": "https://schema.org", "@type": "ItemList", "name": f"{BRAND} Stories",
                    "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": S.canon(a["path"]), "name": a["title"]} for i, a in enumerate(live)]})
    lead, rest = (shown[0], shown[1:]) if shown else (None, [])
    sec, nxt = rest[:3], rest[3:]
    def lead_html(a):
        href = S.href(path, a["path"])
        return f"""<article class="lstory" data-cat="{E(a['category'])}"><a class="lead-art" href="{href}" tabindex="-1" aria-hidden="true">{G.svg(a)}</a><div class="lead-body"><span class="kick">{E(a["category"])}</span><h2><a href="{href}">{E(a["title"])}</a></h2><p>{E(a["meta_description"])}</p>{byline(a)}</div></article>"""
    by_cat = {c: [a for a in nxt if a["category"] == c] for c, _ in CATS}
    thin = any(0 < len(v) < 3 for v in by_cat.values())
    cats_html = (f'''<section class="catsec" id="all"><div class="shead"><h2>More stories</h2></div><div class="relgrid">{"".join(card(S, path, a) for a in nxt)}</div></section>''' if nxt else "") if thin else "".join(f"""<section class="catsec" id="{CAT_SLUG(c)}"><div class="shead"><h2>{E(c)}</h2><p>{E(d)}</p></div><div class="relgrid">{''.join(card(S, path, a) for a in by_cat[c])}</div></section>""" for c, d in CATS if by_cat[c])
    upd = "".join(f'<li><a href="{S.href(path, "", "#" + ("company-" if u["about"] == "Business" else "creator-") + u["ref"])}" data-ix="{"company" if u["about"] == "Business" else "creator"}:{u["ref"]}"><span class="ut">{E(u["type"])} · {datetime.date.fromisoformat(u["date"]).strftime("%-d %b %Y")}</span><b>{E(u["name"])}</b><span class="us">{E(u["sum"])}</span></a></li>' for u in activity[:6])
    chips = "".join(f'<a class="chip" href="#{CAT_SLUG(c)}">{E(c)}</a>' for c, _ in CATS if any(a["category"] == c for a in shown))
    body = f"""<div class="wrap">{cr}
<section class="hubhero compact"><div><h1>Stories</h1>
<p class="lead">Business breakdowns, research and case studies on the companies creators build, own and invest in.</p></div></section>
{('<nav class="stabs" aria-label="Story categories"><button class="on" data-cat="">All</button>' + "".join(f'<button data-cat="{E(c)}">{E(c)}</button>' for c, _ in CATS if any(a["category"] == c for a in shown)) + '</nav>') if shown else ''}
{(lead_html(lead) + '<div class="secgrid">' + "".join(card(S, path, a, "s") for a in sec) + '</div>') if lead else '<div class="empty"><h3>Our first reported stories are in editorial review.</h3><p>Meanwhile, follow the latest ownership changes from the Index below.</p></div>'}
{cats_html}
<section class="updates" aria-labelledby="upd-h"><div class="shead"><h2 id="upd-h">Latest from the Index</h2></div><ul class="ulist">{upd}</ul><div class="secmore"><a class="btn btn-line" href="{S.href(path, "", "#updates")}">All Index updates →</a></div></section>
{nl_form("hub", "Subscribe to get new stories plus the week's investments, acquisitions and launches in one five-minute read.", "Get the business behind fame in your inbox.")}
</div>
{STABS_JS}"""
    S.write(path, head(S, path, f"Stories: The Business of Creators, Reported | {BRAND}",
                       "Business breakdowns, research and case studies on creator-owned companies, investments and acquisitions, with sources and links to the Famevest Index.",
                       jsonld=lds, active="stories", extra=FONTS, css_extra=("stories.css",)) + body + foot(S, path))

# ---------------------------------------------------------------- build
def build(preview=None, drafts=False):
    S = Site(preview)
    include = drafts or bool(preview)
    arts, shown = load(include)
    by_id = {a["id"]: a for a in arts}
    shown_ids = {a["id"] for a in shown}
    live = [a for a in shown if a["live"]]
    C, B, activity = profiles()
    import shutil
    shutil.rmtree(S.out / "stories", ignore_errors=True)
    (S.out / "assets").mkdir(parents=True, exist_ok=True)
    shutil.copy(ROOT / "tools/assets/stories.css", S.out / "assets/stories.css")
    report = {}
    for _ in range(2):  # first pass resolves Index links used by related-story cards
        for a in shown: page_story(S, a, by_id, shown_ids, C, B, report)
    page_hub(S, shown, live, activity)
    G.write_svgs(S.out / "stories/media", shown)
    (ROOT / "data/stories/entity-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    # sitemap: add hub + live stories to the sitemap written by build_events.py
    sm = S.out / "sitemap.xml"
    if sm.exists():
        s = sm.read_text()
        s = re.sub(r"  <url><loc>[^<]*/stories[^<]*</loc>.*?</url>\n", "", s)
        today = datetime.date.today().isoformat()
        add = f"  <url><loc>{S.canon('stories')}</loc><lastmod>{max([a.get('updated_at') or a['published_at'] for a in live], default=today)[:10]}</lastmod></url>\n" + \
              "".join(f"  <url><loc>{S.canon(a['path'])}</loc><lastmod>{(a.get('updated_at') or a['published_at'])[:10]}</lastmod></url>\n" for a in live)
        sm.write_text(s.replace("</urlset>", add + "</urlset>"))
    cards = [{"title": a["title"], "cat": a["category"], "dek": a["meta_description"], "url": S.href("", a["path"]),
              "ents": [f"{k}:{p}" for k, p, *_ in a.get("_linked", [])], "art": G.svg(a, compact=True), "tk": a.get("key_takeaways") or [], "by": a.get("authors") or ([a["author"]] if a.get("author") else []), "mins": max(1, round(words(a) / 230))} for a in shown]
    (ROOT / "data/stories/.app-cards.json").write_text(json.dumps(cards, ensure_ascii=False))
    print(f"stories: {len(arts)} in data | live {len(live)} | rendered {len(shown)} ({'drafts included, noindex' if include else 'production'}) -> {S.out}")
    for k, v in report.items(): print(" ", k, "linked:", ", ".join(v["linked"]) or "-", "| no Index profile:", ", ".join(v["no_index_profile"]) or "-")

if __name__ == "__main__":
    a = sys.argv[1:]
    build(a[a.index("--preview") + 1] if "--preview" in a else None, "--drafts" in a)
