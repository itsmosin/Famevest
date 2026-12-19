#!/usr/bin/env python3
"""Make the Index page load fast: split the built index.html into long-cached files.

  split_assets.py OUT_DIR

Moves the main stylesheet, the dataset (#rwdata) and the app script out of OUT_DIR/index.html into
content-hashed files under OUT_DIR/assets/h/ (cached for a year by vercel.json), minifies CSS and JS
with esbuild when it is installed, and replaces them with preloads plus a tiny loader. Until the data
and app arrive, the page shows a skeleton so something appears immediately. Repeat visits only fetch
the small HTML file."""
import sys, hashlib, pathlib, shutil, subprocess, json

out = pathlib.Path(sys.argv[1]); idx = out / "index.html"
html = idx.read_text()
hdir = out / "assets/h"
if hdir.exists(): shutil.rmtree(hdir)
hdir.mkdir(parents=True)
ESB = shutil.which("esbuild")


def minify(text, loader):
    if not ESB: return text
    r = subprocess.run([ESB, "--minify", f"--loader={loader}", "--target=es2020" if loader == "js" else "--target=chrome90,safari14"],
                       input=text, capture_output=True, text=True)
    if r.returncode: raise SystemExit(f"esbuild failed: {r.stderr[:500]}")
    return r.stdout


def put(name, ext, text):
    h = hashlib.sha256(text.encode()).hexdigest()[:10]
    fn = f"{name}.{h}.{ext}"; (hdir / fn).write_text(text); return f"assets/h/{fn}"


# 1. stylesheet (the first <style> in <head>)
s0 = html.index("<style>"); s1 = html.index("</style>", s0) + len("</style>")
assert s0 < html.index("</head>")
css_url = put("app", "css", minify(html[s0 + 7:s1 - 8], "css"))
html = html[:s0] + f'<link rel="stylesheet" href="{css_url}">' + html[s1:]

# 2. dataset
d0 = html.index('<script id="rwdata" type="application/json">'); d1 = html.index("</script>", d0) + len("</script>")
raw = html[d0 + len('<script id="rwdata" type="application/json">'):d1 - 9].replace("<\\/", "</")
D = json.loads(raw)
# Two files: a slim core the Index can render from at once, and a detail file (descriptions, sources,
# funding rounds, activity) that loads in the background. The app merges them (mergeDetail in spa/app.js).
# Source links repeat across companies, links and activity: each URL is sent once and referred to by number.
U = list(D["sources"]); IX = {u: i for i, u in enumerate(U)}
def enc(o):
    if isinstance(o, dict):
        return {k: ([IX[u] if u in IX else u for u in v] if k in ("src", "vsrc") and isinstance(v, list) else enc(v)) for k, v in o.items()}
    if isinstance(o, list): return [enc(x) for x in o]
    return o
BD = ("desc", "vsrc", "rounds", "acq", "revenue", "raisedNote")
core = {k: v for k, v in D.items() if k not in ("businesses", "links", "activity", "sources")}
core["businesses"] = [{k: v for k, v in b.items() if k not in BD} for b in D["businesses"]]
core["links"] = [{k: v for k, v in l.items() if k != "src"} for l in D["links"]]
core["activity"] = []; core["sources"] = {}
detail = {"b": {b["id"]: enc({k: b[k] for k in BD if k in b}) for b in D["businesses"]},
          "l": [[IX[u] if u in IX else u for u in l.get("src", [])] for l in D["links"]],
          "activity": enc(D["activity"]), "sources": [[u] + v for u, v in D["sources"].items()]}
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
data_url = put("core", "json", J(core)); det_url = put("detail", "json", J(detail))
html = html[:d0] + html[d1:]

# 3. app script (the inline script that reads the dataset)
a1 = html.rindex("</script>"); a0 = html.rindex("<script>", 0, a1)
app = html[a0 + 8:a1]
assert "const DATA=" in app, "app script not found"
app_url = put("app", "js", minify(app, "js"))
loader = ('<script>(function(){var m=document.getElementById("app");function j(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})}'
          'var R,F,d=new Promise(function(a,b){R=a;F=b});window.FV_DETAIL=d;'
          f'function getD(){{j("{det_url}").then(R,F)}}var c=j("{data_url}");'
          'var h=location.hash.slice(1),need=!/^(index|companies|search)?(\\?.*)?$/.test(h);if(need)getD();'
          '(need?Promise.all([c,d]).then(function(x){window.FV_DETAIL_DATA=x[1];return x[0]}):c).then(function(x){window.FV_DATA=x;'
          f'var s=document.createElement("script");s.src="{app_url}";if(!need)s.onload=function(){{setTimeout(getD,30)}};document.body.appendChild(s)}}).catch(function(){{'
          'if(m)m.innerHTML=\'<div class="wrap" style="padding:60px 0;text-align:center">Couldn\\u2019t load the Index. <a href="" style="text-decoration:underline">Try again</a></div>\'})})()</script>')
html = html[:a0] + loader + html[a1 + 9:]

# 4. preloads + skeleton
pre = (f'<link rel="preload" href="{data_url}" as="fetch" crossorigin>\n'
       f'<link rel="preload" href="{app_url}" as="script">\n')
html = html.replace("</head>", pre + "</head>", 1)
row = '<div class="sk-row"><i class="sk-a"></i><i class="sk-l"></i><i class="sk-s"></i></div>'
skel = ('<div class="wrap sk" aria-busy="true" aria-label="Loading the Index">'
        '<i class="sk-h"></i><i class="sk-p"></i><i class="sk-b"></i>' + row * 8 + '</div>')
html = html.replace('<main id="app"></main>', f'<main id="app">{skel}</main>', 1)
skcss = ('<style>.sk{padding-top:28px}.sk i{display:block;background:linear-gradient(90deg,#F3EADB 0,#FBF3E8 50%,#F3EADB 100%);'
         'background-size:200% 100%;animation:skp 1.2s ease-in-out infinite;border-radius:10px}'
         '.sk-h{height:34px;width:min(520px,80%);margin:10px 0 14px}.sk-p{height:16px;width:min(380px,60%);margin-bottom:24px}'
         '.sk-b{height:46px;width:100%;margin-bottom:18px}.sk-row{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #EFE6D8}'
         '.sk-row .sk-a{width:36px;height:36px;border-radius:50%;flex:none}.sk-row .sk-l{height:14px;flex:1}.sk-row .sk-s{height:14px;width:80px}'
         '@keyframes skp{0%{background-position:100% 0}100%{background-position:-100% 0}}'
         '@media (prefers-reduced-motion:reduce){.sk i{animation:none}}</style>\n')
html = html.replace("</head>", skcss + "</head>", 1)
idx.write_text(html)
print(f"split index.html -> {len(html)//1024} KB html + {css_url}, {app_url}, {data_url}, {det_url}")
