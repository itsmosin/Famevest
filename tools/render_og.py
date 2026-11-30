#!/usr/bin/env python3
"""Render story graphics to 1200x630 PNG (Open Graph / Article image) and the publisher logo.
Usage: python3 tools/render_og.py OUTDIR   (OUTDIR = public or a preview dir)"""
import sys, pathlib, asyncio
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1])
FONT = (ROOT / "tools/fonts/fraunces-latin-600-normal.woff2").as_uri()
PAGE = '<html><head><style>@font-face{font-family:Fraunces;src:url(%s);font-weight:600 700}html,body{margin:0}svg{display:block;width:%dpx;height:%dpx}</style></head><body>%s</body></html>'
LOGO_OLD = '<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" rx="112" fill="#111"/><g transform="translate(96 96) scale(13.33)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M4 18 10 11l4 4 6-9"/><path d="M15 6h5v5"/></g></svg>'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1200, "height": 630})
        for f in sorted((out / "stories/media").glob("*.svg")):
            await pg.set_content(PAGE % (FONT, 1200, 630, f.read_text())); await pg.wait_for_timeout(150)
            await pg.screenshot(path=str(f.with_suffix(".png")))
        sys.path.insert(0, str(ROOT / "tools")); import story_graphics as G
        wm = lambda h, x, y, fill: f'<g transform="translate({x} {y}) scale({h / G.WM_H:.5f})"><path fill="{fill}" fill-rule="evenodd" d="{G.WM_PATH}"/></g>'
        OG = ('<svg viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#E7E1D7"/>'
              + wm(64, 72, 80, "#002581") +
              '<text x="72" y="360" font-family="Fraunces" font-size="92" font-weight="600" letter-spacing="-3" fill="#0F1222">The business</text>'
              '<text x="72" y="460" font-family="Fraunces" font-size="92" font-weight="600" letter-spacing="-3" fill="#002581">behind fame.</text>'
              '<text x="72" y="550" font-family="Inter,system-ui,sans-serif" font-size="28" fill="#4a4740">The companies creators build, own and invest in.</text></svg>')
        await pg.set_content(PAGE % (FONT, 1200, 630, OG)); await pg.wait_for_timeout(150)
        await pg.screenshot(path=str(out / "assets/famevest-og.png"))
        await pg.set_viewport_size({"width": 600, "height": 111})
        LOGO = f'<svg viewBox="0 0 {G.WM_W} {G.WM_H}" xmlns="http://www.w3.org/2000/svg"><path fill="#002581" fill-rule="evenodd" d="{G.WM_PATH}"/></svg>'
        await pg.set_content(PAGE % (FONT, 600, 111, LOGO)); await pg.screenshot(path=str(out / "assets/famevest-logo.png"), omit_background=True)
        await b.close()
asyncio.run(main())
print("rendered", len(list((out / "stories/media").glob("*.png"))), "story images + logo ->", out)
