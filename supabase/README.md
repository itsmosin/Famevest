# Supabase setup for Famevest forms

Every form on the site saves into three tables:

| Table | What goes in it | Filled by |
|---|---|---|
| `subscribers` | One row per newsletter email | Newsletter boxes, Follow (if ticked), Tools report (if ticked), Event submit (if ticked) |
| `follows` | One row per email + creator/company | Follow button on profiles |
| `submissions` | Everything else, with a `form` column | Suggest an edit (`edit`), Contact and Submit a company/story (`contact`), Build with Gaply (`gaply`), Submit an event (`event`), Tools report (`tool_report`), interests step (`profile`), issue poll (`poll`) |

The details of each form are in the `payload` column (JSON).

## One-time setup (about 10 minutes)

1. Create a project at supabase.com. Pick the region closest to your readers.
2. Open **SQL Editor → New query**, paste all of `supabase/schema.sql` and click **Run**. It is safe to run again.
3. Open **Project Settings → API Keys** and copy:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **Publishable key** (`sb_publishable_...`). The legacy `anon` key also works.
4. Put both in `config/supabase.json`, then rebuild (`python3 tools/build_site.py`) and deploy.
   On Vercel you can instead set the environment variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

**Never** use the secret key, the `service_role` key or the database password in the site. The build refuses secret keys.

## What the public key can and cannot do

- It can only **add** rows, and only to the columns listed in `schema.sql`.
- It cannot read, change or delete anything. You read the data in **Table Editor** (or export CSV from there).
- Bad input is rejected by the database: invalid emails, unknown form types, oversized payloads, and attempts to set `status` (e.g. mark yourself as confirmed).
- Every form also has a hidden bot trap field. Bots that fill it are ignored.

## Working with the data

- **Status columns:** `subscribers.status` (`pending`, `confirmed`, `unsubscribed`) and `submissions.status` (`new`, `in_review`, `done`, `spam`) are yours to update in Table Editor.
- **Email alerts for new submissions (optional):** **Database → Webhooks → Create** on `submissions` (insert) pointing at Slack, Zapier or Make.
- **Newsletter sending:** Supabase stores subscribers but does not send email. Connect your email tool (beehiiv, Kit, Mailchimp) by importing or syncing the `subscribers` table. That tool sends the confirmation email ("double opt-in").

## Before you connect

If `config/supabase.json` is empty, forms still work for visitors, but nothing is saved anywhere.
