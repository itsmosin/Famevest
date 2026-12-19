#!/usr/bin/env python3
"""Build everything.
  python3 tools/build_site.py                 # production -> public/ (published stories only)
  python3 tools/build_site.py --drafts        # staging -> public/ with draft stories (noindex)
  python3 tools/build_site.py --preview DIR   # file-relative preview with drafts
"""
import sys, subprocess, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_events, build_stories
ROOT = build_events.ROOT
a = sys.argv[1:]
prev = a[a.index("--preview") + 1] if "--preview" in a else None
subprocess.run([sys.executable, str(ROOT / "spa/assemble.py")], check=True)
subprocess.run([sys.executable, str(ROOT / "tools/check_data.py"), str(ROOT / "build/data.json")], check=True)
subprocess.run([sys.executable, str(ROOT / "tools/apply_media.py")], check=True)
subprocess.run([sys.executable, str(ROOT / "tools/apply_extra.py")], check=True)
build_events.build(prev)
build_stories.build(prev, "--drafts" in a)
out = pathlib.Path(prev) if prev else ROOT / "public"
subprocess.run([sys.executable, str(ROOT / "tools/patch_spa.py"), str(ROOT / "src/famevest.html"), str(out / "index.html"),
                "events/index.html" if prev else "/events", "stories/index.html" if prev else "/stories"], check=True)
subprocess.run([sys.executable, str(ROOT / "tools/split_assets.py"), str(out)], check=True)
subprocess.run([sys.executable, str(ROOT / "tools/render_og.py"), str(out)], check=True)
