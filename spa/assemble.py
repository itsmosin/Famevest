#!/usr/bin/env python3
"""Assemble the Index single-page app: spa/shell.html + spa/app.js + dataset -> src/famevest.html.

  python3 spa/assemble.py            # dataset = data/index-base.json + data/index-corrections.json
Also writes build/data.json (git-ignored) that check_data.py and the generators read."""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
out = ROOT / "build/data.json"; out.parent.mkdir(exist_ok=True)
subprocess.run([sys.executable, str(ROOT / "tools/apply_corrections.py"), str(ROOT / "data/index-base.json"), str(out)], check=True)
if (ROOT / "tools/import_ventures.py").exists():
    subprocess.run([sys.executable, str(ROOT / "tools/import_ventures.py"), "--recompute", str(out)], check=True)
data = json.dumps(json.loads(out.read_text()), ensure_ascii=False).replace("</", "<\\/")
shell = (ROOT / "spa/shell.html").read_text(); app = (ROOT / "spa/app.js").read_text()
html = shell.replace("__DATA__", data, 1).replace("__APP__", app, 1)
(ROOT / "src/famevest.html").write_text(html)
print("assembled src/famevest.html", len(html))
