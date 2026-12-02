#!/usr/bin/env python3
"""Point the main site's Events and Stories navigation at the pre-rendered pages.
Events: #events/#event-* redirect to /events. Stories: #stories redirects to /stories;
the existing sourced Index updates feed stays in the app at #updates.
Usage: patch_spa.py SRC DST EVENTS_BASE STORIES_BASE"""
import sys, pathlib
src, dst, base, sbase = sys.argv[1:5]   # "/events" "/stories" (prod) or "events/index.html" "stories/index.html" (preview)
sub = "/events/submit" if base == "/events" else "events/submit/index.html"
s = pathlib.Path(src).read_text()
reps = [
 ('<a href="#stories" data-nav="stories">Stories</a>', f'<a href="{sbase}" data-nav="stories">Stories</a>'),
 ('<a href="#stories">Stories</a><a href="#tools">Tools</a>', f'<a href="{sbase}">Stories</a><a href="#tools">Tools</a>'),
 ('else if(h==="stories"){app.innerHTML=pageStories();bindStories();nav="stories";title="Stories"}',
  f'else if(h==="stories"){{location.replace("{sbase}");return}}else if(h==="updates"){{SS.cat="News";app.innerHTML=pageStories();bindStories();nav="stories";title="Index updates"}}'),
 ('<section class="page-hero"><div class="eyebrow" style="color:var(--clay)">Stories</div><h1>The business of creators, reported.</h1><p>Case studies, news, interviews and research on creator-owned companies. Every story links to the creators and companies in the Index.</p></section>',
  f'<section class="page-hero"><div class="eyebrow" style="color:var(--clay)">Index updates</div><h1>Latest from the Index.</h1><p>Sourced launches, funding, acquisitions and ownership changes for the creators and companies we track. For reported analysis, read <a class="ul" href="{sbase}">Stories</a>.</p></section>'),
 ('${CATS.map(([c])=>{const n=c==="News"?ACT.length:STORIES.filter(s=>s.cat===c).length;return `<button class="chip ${SS.cat===c?"on":""}" data-cat2="${esc(c)}">${esc(c)}<span>${n}</span></button>`}).join("")}', ''),
 ('<a href="#events" data-nav="events">Events</a>', f'<a href="{base}" data-nav="events">Events</a>'),
 ('<a class="tb" href="#stories"', f'<a class="tb" href="{sbase}"'),
 ('<a class="tb" href="#events"', f'<a class="tb" href="{base}"'),
 ('<a href="#tools">Tools</a><a href="#events">Events</a></div>', f'<a href="#tools">Tools</a><a href="{base}">Events</a></div>'),
 ('<button data-modal="edit">Suggest an edit</button><button data-modal="intake" data-cat="Submit an event">Submit an event</button>', f'<button data-modal="edit">Suggest an edit</button><a href="{sub}">Submit an event</a>'),
 ('else if(h==="events"){app.innerHTML=pageEvents();bindEvents();nav="events";title="Events"}',
  f'else if(h==="events"||kind==="event"){{location.replace("{base}");return}}'),
 ('else if(kind==="event"){app.innerHTML=pageEvent(slug);nav="events";title=EVENTS.find(e=>e.id===slug)?.title}', ''),
]
cards = pathlib.Path(__file__).resolve().parent.parent / "data/stories/.app-cards.json"
if cards.exists():
    reps.append(('const STORIES=[]; const STORIES_URL="#stories";',
                 'const STORIES=' + cards.read_text().replace("</", "<\\/") + '; const STORIES_URL="' + sbase + '";'))
evs = pathlib.Path(__file__).resolve().parent.parent / "data/.app-events.json"
if evs.exists():
    reps.append(('const EVENTS=[]; // Events live', 'window.FV_EVENTS=' + evs.read_text().replace("</", "<\\/") + ';const EVENTS=[]; // Events live'))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import apply_media, json
media, _ = apply_media.load()
import social
reps.append(('<div class="fbottom">', social.html_icons() + '<div class="fbottom">'))
import apply_extra
extra, _ = apply_extra.load()
reps.append(('window.FV_CAPTURE_ENDPOINT="";', 'window.FV_CAPTURE_ENDPOINT=""; window.FV_MEDIA=' + json.dumps(media).replace("</", "<\\/") + '; window.FV_EXTRA=' + json.dumps(extra).replace("</", "<\\/") + ';'))
for a, b in reps:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
pathlib.Path(dst).parent.mkdir(parents=True, exist_ok=True)
pathlib.Path(dst).write_text(s)
print("patched", dst)
