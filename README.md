# Famevest

Static site. Vercel deploys only `public/` (see `vercel.json`); `data/` and `tools/` stay private.

```
data/
  events.json                  # SINGLE SOURCE for events (exported from the workbook + verification logs)
  verification-2026-11-26.json # official-source checks (dates, venues, addresses, editorial context)
  landing-pages.json           # SEO landing-page specs from the workbook
  review-queue.json            # generated: events NOT published (needs human verification)
  stories/articles.json        # SINGLE SOURCE for Stories (editorial pack; .md files are the editorial copies)
  stories/entity-report.json   # generated: Index links made per story, and names with no Index profile
  index-profiles.json          # Index creator/company names + latest updates, used to link stories
src/famevest.html              # main app bundle (unpatched); patch_spa.py writes public/index.html
tools/
  build_site.py                # runs everything below
  build_stories.py             # articles.json -> public/stories/**
  story_graphics.py            # original story graphics (SVG); render_og.py makes the PNG social images
  export_events.py             # workbook -> data/events.json
  build_events.py              # data/events.json -> public/events/**, sitemap.xml, robots.txt
  assets/                      # events.css / events.js
  patch_spa.py                 # points the main site's Events nav at /events
public/                        # deploy output (committed)
```

## Launch configuration (fill in before going live)
- **Email platform**: set `window.FV_CAPTURE_ENDPOINT` in `src/famevest.html` (and `FORM_ENDPOINT` in `tools/build_events.py` for event submissions).
  Every capture (newsletter, follow, tool report, Gaply) is POSTed as one JSON record with separate permissions:
  `newsletter`, `alert` (followed profile), `report`, `gaply`, plus `source`, `utm`, optional `role`/`interests`.
  The platform must send confirmation (double opt-in), unsubscribe and preference links. No accounts or logins.
- **Logos and photos**: company logos load from each company's website icon (28 companies have a website on file);
  others show initials. Creator photos need a `photo` URL per creator (licensed or official).
- **Tool benchmarks**: replace `RATES` in the app with sourced per-1,000-view benchmarks and cite them on the Tools page.

## Data corrections and checks
- `data/index-corrections.json` holds sourced editorial corrections applied on top of the dataset export
  (`tools/apply_corrections.py data/index-base.json ../build/data.json`). Current: Feastables (revenue, not valuation),
  Beast Industries ($200M BitMine round), Step (acquired by Beast Industries), SKIMS (four disclosed rounds, $889M).
- `tools/check_data.py` runs on every build: duplicates, broken references, inconsistent portfolio values, revenue used as
  valuation, transactions left as "Announced", missing sources and valuations older than two years (warnings).

## Photos and logos
`data/media.csv` has one row per creator and company (open it in Excel or Google Sheets, then save it as CSV).
- `image_url`: an https link to a licensed or official image. Creators get a photo, companies a logo. Square images of at
  least 128x128 work best. Host them yourself (for example in `public/media/`, then use `https://famevest.com/media/...`).
- `source`, `license`, `credit`: where the image came from and the permission to use it. `license` is required; the build
  stops if it is missing. `credit` shows when someone hovers over the image.
- `website`: a company's own domain. Companies with a website but no `image_url` show that site's icon automatically.
- Rows left empty show no image. Check the file with `python3 tools/apply_media.py`, then rebuild.

## Build
`python3 tools/build_site.py` (production) · `--drafts` (staging, drafts rendered noindex) · `--preview DIR` (static preview with drafts)

## Stories
Every story stays a draft until an editor approves it. To publish one, edit its record in `data/stories/articles.json`:
`"status": "published"`, `"author": "<real name>"`, `"published_at": "YYYY-MM-DD"`, `"disclosure": "<text, or None.>"`
(and `updated_at` only for substantive changes). The build stops if any of these is missing. Never use `research_cutoff` as a date.

- Drafts are not in the production build or sitemap. Staging/preview pages carry `noindex,nofollow` and a draft banner.
- Live stories get Article + BreadcrumbList JSON-LD (no FAQ markup), canonical, Open Graph image, sitemap entry.
- Related stories only link to live stories. CTAs map to real pages: Index -> `/#index`, Weekly -> signup form, Audience value tool -> `/#tools`. Optional `cta_href` sends an Index CTA to filtered results, e.g. `#companies?sector=Software` (also `industry`, `country`, `status`, `sort`).
- Optional per-story fields: `key_takeaways` (drafted from the copy, approve before publishing), `gaply_cta` (labelled partnership box), `media` (YouTube embeds: `{"type":"youtube","id":"...","title":"..."}`).
- Names link to the Index only on an exact profile match (first mention per story). See `entity-report.json` for names without a profile
  (e.g. rhode, Hailey Bieber, Slow Ventures, Diageo); add the profile to the Index first, then rebuild.
- Graphics are original (Famevest) and use only figures stated in each story. Add licensed photography only with credit and alt text.
- Before publishing: check keyword volume/intent in an SEO tool (search terms in the pack are hypotheses), recheck links,
  calculations and current company relationships, and confirm the conflict disclosure.
- Analytics events (dataLayer): `index_referral`, `story_cta`, `newsletter_signup` (src `story_*`). Organic clicks: Search Console.
- The app's former Stories feed of sourced Index updates now lives at `/#updates`; `/#stories` redirects to `/stories`.

## Updating events
Optional verified fields per event (in the verification log): `event_status` (Scheduled, Postponed, Cancelled, Rescheduled; Completed is automatic), `registration_url`, `ticket_price`, `access`, `speakers` (`[{"name":..., "profile": "/#creator-id"}]`). They appear only when set.

1. Edit the workbook (keep `event_id` and `slug` stable), then
   `python3 tools/export_events.py Gaply_Media_Creator_Events_2027.xlsx data/verification-2026-11-26.json [newer logs…]`
2. Check official sources; add/extend a `data/verification-YYYY-MM-DD.json` log (status `verified` or `review`, source URL, verified venue/address).
3. `python3 tools/build_events.py` and commit `public/`.

### Publishing gate
- Public = `publish_action == "Publish"` **and** `verification.status == "verified"`.
- Everything else (except `Internal only`) goes to `data/review-queue.json` and is never rendered.
- Event JSON-LD is emitted only for verified in-person events with a verified venue name and full street address. Others get BreadcrumbList only.
- Region/country/category pages exist only when they have events; they are indexed (and in the sitemap) only with ≥3 events, otherwise `noindex,follow`.
- `/events/2027` redirects to `/events` (avoids a duplicate of the global hub).

### Before launch
- Confirm `SITE` (famevest.com) in `tools/build_events.py` and `BASE_URL` in `public/index.html`.
- Set `FORM_ENDPOINT` for event submissions; connect newsletter forms to your email platform.
- Recheck official sources weekly, and more often near event dates. Past events stay listed with a "Past" label; don't overwrite 2027 dates with 2028.
- Validate a few event pages in Google's Rich Results Test and submit `sitemap.xml` in Search Console.

## Filling photos, logos, websites and social links
Open `data/famevest-profiles-to-fill.csv` in Excel or Google Sheets (one row per creator and company, biggest first), fill what you have, save as CSV, then run `python3 tools/import_fill.py` and `python3 tools/build_site.py`. Empty cells never erase existing values.
