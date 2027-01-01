# JSW Insulation — Coming Soon

The coming-soon site for **JSW Construction & Foam Insulation, Inc.** of Leroy, Michigan. Built with the same stack and structure as the Ivan's Stump Grinding launch page, re-skinned for JSW.

**Live site:** https://jswinsulation.com (coming soon) and https://jswinsulation.com/home (full home page)

## What's included

- Coming-soon homepage with a full-width client photo, gradient overlay, service highlights, and direct contact links
- Full home page at `/home` and About page at `/about`: unlinked from coming-soon and `noindex` until the home page moves to `/` (then change `homePath` in `src/lib/site.ts` and drop the robots tag in `src/layouts/Site.astro`)
- Estimate request form on `/home`, saved to Turso and emailed through Resend
- Launch signup form with duplicate protection and a honeypot
- Subscriber storage in **Turso** (libSQL)
- New-subscriber email notifications through **Resend**
- Privacy Policy and Terms & Conditions starter pages
- LocalBusiness structured data, Open Graph/Twitter metadata, branded favicon and web manifest
- Responsive layout with static desktop and mobile photo crops

## Stack

- [Astro 7](https://astro.build/) + Tailwind CSS 4
- [Turso](https://turso.tech/) / libSQL via `@libsql/client`
- [Resend](https://resend.com/) for notification email (direct REST API, no SDK)
- Vercel adapter (`@astrojs/vercel`)

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:4321.

Production build:

```bash
npm run build
npm run preview
```

## Environment variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `TURSO_URL` | Yes | libSQL URL for the JSW database (`libsql://...turso.io`) |
| `TURSO_AUTH_TOKEN` | Yes | Turso database token |
| `RESEND_API_KEY` | For email | Resend API key (`re_...`) |
| `FROM_EMAIL` | For email | Verified sender, e.g. `JSW Insulation <website@jswinsulation.com>` |
| `TO_EMAILS` | No | Comma-separated inboxes for signups and estimate requests. Defaults to `jswfoam@gmail.com` |
| `PUBLIC_SITE_URL` | No | Site link in the signup email; defaults to `https://www.jswinsulation.com`. Page metadata uses `site` in `astro.config.mjs` instead |

If something is missing:

| Missing | Signup form | Estimate form |
| --- | --- | --- |
| `RESEND_API_KEY` | Saved, no email sent | Saved, no email sent |
| Turso | Visitor sees a "not configured" message | Emailed only, not saved |
| Both | Visitor sees a "not configured" message | Visitor is asked to call instead |

**Without `RESEND_API_KEY`, nobody is told about a new estimate request.** Check the `estimate_requests` table in Turso until the key is set.

Existing deployments can continue using `TURSO_DATABASE_URL`, `RESEND_FROM_EMAIL`, and `NOTIFY_EMAIL` as fallbacks.

## 1. Set up Turso

Use the web dashboard at https://app.turso.tech or the CLI:

```bash
# Install the CLI (macOS/Linux)
curl -sSfL https://get.tur.so/install.sh | bash

turso auth login
turso db create jsw-insulation
turso db show jsw-insulation --url
turso db tokens create jsw-insulation
```

Put the URL and token into `.env`, then create the table:

```bash
npm run db:init
```

That runs `db/schema.sql`, which is safe to re-run on an existing database. It creates `estimate_requests` (home page form) and:

```sql
CREATE TABLE subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'coming-soon',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

CLI docs: https://docs.turso.tech/cli/installation

## 2. Set up Resend email

> The Resend account and API key are being handled by the client. Until the key is added, signups and estimate requests still save to Turso, but no notification email is sent, so check the database for new leads. When the key arrives, add it to the env and no code changes are needed.

1. Add the client's API key at https://resend.com/api-keys.
2. Add and verify the sender domain at https://resend.com/domains (DNS records).
3. Set `FROM_EMAIL` to an address on a verified Resend domain.
4. Set `TO_EMAILS` to the comma-separated inboxes that should receive signups and estimate requests.

The app posts directly to the Resend email endpoint:

```
POST https://api.resend.com/emails
```

For quick testing before the domain is verified, you can use `onboarding@resend.dev` as the from address — Resend only delivers those test emails to the Resend account owner's address. Verify the sending domain before launch so notifications can reach the configured inboxes.

Docs: https://resend.com/docs

## 3. Deploy to Vercel

1. Push this repo to GitHub (`schraderweb/jswinsulation`).
2. Import the project in Vercel. Astro is auto-detected; `@astrojs/vercel` handles output.
3. Add the environment variables above in **Project → Settings → Environment Variables**.
4. Deploy. Add `jswinsulation.com` / `www.jswinsulation.com` in Vercel → Domains and point DNS.
5. Run the database schema against the production Turso DB if you haven't (`npm run db:init` with the production env values).

After setup, every push to `main` deploys to the live site automatically.

CLI alternative:

```bash
vercel link
vercel env add TURSO_URL
vercel env add TURSO_AUTH_TOKEN
vercel env add RESEND_API_KEY
vercel env add FROM_EMAIL
vercel env add TO_EMAILS
vercel --prod
```

## Subscriber flow

1. Visitor submits the form.
2. Honeypot is checked (silently accepted, never stored).
3. Email is normalized and validated.
4. `INSERT OR IGNORE` into `subscribers`.
5. Only a genuinely new subscriber triggers a Resend notification, with `Reply-To` set to the subscriber.
6. Duplicate signups get a friendly "already on the list" message and no extra email.

## Estimate request flow

1. Visitor submits the form on `/home`.
2. Honeypot is checked (silently accepted, never stored).
3. Name, phone, town and project type are required. Email and details are optional.
4. The request is inserted into `estimate_requests`. Repeat requests are all kept.
5. The owner is emailed through Resend, with `Reply-To` set to the visitor if they gave an email.
6. The visitor sees a thank-you if either the save or the email worked. If both failed, they are asked to call.

## Images and content

- Hero image: `public/images/hero-coming-soon.webp` — the client-provided insulation photo, cropped/compressed to 1600×900 WebP. The JPEG source is kept at `originals/hero-client-photo.jpg`. If a higher-resolution version arrives, replace both and keep the 16:9 crop.
- `IMAGE_PROMPTS.md` has image-generation prompts and art direction notes for future marketing images.
- Home page images are in `src/assets/home/`. `job-*` files are real jobs from the client's Facebook page (downloaded January 2027); swap in originals if the client sends them. `hero-installer` and its phone crop `hero-installer-close` (not a real employee) and every `svc-*` file are AI-generated stand-ins until the client sends real photos. A replacement hero needs the worker in the centre, a calm left side for the headline, and nothing important on the right, where the form sits.
- Phone, email, area, and hours are from public business listings — confirm with the client before launch.
- Privacy and Terms copy is starter language; have the client review it.
- Brand name used in the design: **JSW Insulation**; legal name in the footer: **JSW Construction & Foam Insulation, Inc.**

## Project structure

```text
db/schema.sql                    Turso tables + index
scripts/init-db.mjs              Creates the schema from .env
src/layouts/Base.astro           SEO, fonts, metadata, head slot
src/layouts/Legal.astro          Privacy/Terms shell
src/pages/index.astro            Coming-soon page + LocalBusiness JSON-LD
src/pages/home.astro             Full home page (preview at /home)
src/pages/about.astro            About page, linked from the home About section
src/layouts/Site.astro           Header, footer and head for the home and About pages
src/lib/site.ts                  Phone, email, menu links shared by those pages
src/styles/site.css              Styles for those pages
src/pages/api/estimate.ts        Validate → Turso + Resend notification
src/assets/home/                 Home page photos and logos
src/lib/server.ts                Shared env, database and email helpers
src/pages/api/subscribe.ts       Validate → Turso → Resend notification
src/components/coming-soon/      Hero, background, type, features, form, panel
src/components/layout/           Shared footer
public/images/                   Hero and source images
```
