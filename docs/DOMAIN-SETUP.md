# Putting a store on its own domain

This guide takes one store (for example the **blades-01 / Damascus Forge** website) from "created in super admin" to
"live on `www.yourstore.pk` with HTTPS". It assumes the platform itself is already deployed as described in
[`docs/DEPLOY.md`](DEPLOY.md) (Vercel project, Supabase database, wildcard `*.ROOT_DOMAIN`).

Throughout this guide:

- `yourstore.pk` is the store's own domain (replace it with the real one),
- `ROOT_DOMAIN` is the platform's domain (the value of the `ROOT_DOMAIN` environment variable, e.g. `baxoq.pk`),
- **Vercel** means your Vercel project → **Settings** → **Domains**.

> Facts about Vercel in this guide were checked on **2026-12-17** against:
> [Adding & Configuring a Custom Domain](https://vercel.com/docs/domains/working-with-domains/add-a-domain) (updated 2026-12-01),
> [Troubleshooting domains](https://vercel.com/docs/domains/troubleshooting) (updated 2026-12-16),
> [Deploying & Redirecting Domains](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting) (updated 2026-08-11),
> [Setting up a custom domain](https://vercel.com/docs/domains/set-up-custom-domain) (updated 2026-11-09).
> Vercel changes its recommended DNS values over time. **Always copy the values Vercel shows for your project**;
> the values below are examples.

---

## 0. Before you start: production environment checklist

Set these in **Vercel → Settings → Environment Variables** (scope **Production**; also **Preview** if Preview uses the
same database), then **redeploy** (values are read at boot). Names are exactly as in `src/config/env.ts`.

| Variable | Needed for | How to get the value |
|---|---|---|
| `SETTINGS_ENCRYPTION_KEY` | Online payment gateway keys (Safepay, JazzCash …) and the Meta / TikTok server tokens. Without it those admin fields are disabled. | 32 random bytes, base64. Run once on your computer: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and paste the output. **Keep a copy in your password manager. Never change or lose it**: secrets saved with another key cannot be opened and every store must re-enter them. |
| `RESEND_API_KEY` | Order / lead e-mails to the store owner and order e-mails to customers. | [resend.com](https://resend.com) → API Keys → Create. Verify your sending domain in Resend first. |
| `NOTIFY_FROM_EMAIL` | Sender of those e-mails. **Required as soon as `RESEND_API_KEY` is set.** | An address on the domain you verified in Resend, either `orders@yourdomain.pk` or `Damascus Forge <orders@yourdomain.pk>`. |
| `CRON_SECRET` | Daily maintenance job (expired sessions, rate-limit rows, unconfirmed uploads) and the detailed `/api/health`. Unset = the job is switched off. | At least 16 random characters, e.g. `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`. |

Also already required by the platform (see DEPLOY.md §0): `ROOT_DOMAIN`, `NEXT_PUBLIC_ROOT_DOMAIN`, `SESSION_SECRET`,
`DATABASE_URL`, `DIRECT_URL`, and the four `R2_*` values for image uploads.

---

## 1. Buy the domain

1. Buy `yourstore.pk` at any registrar (for `.pk`: PKNIC or a PKNIC reseller; for `.com`: Namecheap, GoDaddy,
   Cloudflare, …).
2. Make sure you can log in to the registrar's **DNS** page (sometimes called "DNS management", "Zone editor" or
   "Advanced DNS"). You will add two records there in step 3.
3. If the domain uses Cloudflare for DNS, every record you add for the website must be **DNS only (grey cloud)**,
   not proxied.

## 2. Add the domain in Vercel (apex + www)

1. Open **Vercel → your project → Settings → Domains → Add Existing**.
2. Type `www.yourstore.pk` and add it.
3. Add `yourstore.pk` (without www) as well. Vercel offers to add the `www` version automatically when you add the
   bare domain; either order works.
4. Decide which address visitors end on. **Use `www.yourstore.pk` as the main address** — this is what Vercel
   recommends (a `www` name uses a CNAME record, which lets Vercel route traffic more reliably than a fixed IP).
5. On `yourstore.pk` click **Edit**, choose **Redirect to** → `www.yourstore.pk`, save. From now on
   `https://yourstore.pk/anything` permanently redirects to `https://www.yourstore.pk/anything`.
6. Leave this page open: next to each domain Vercel shows **the exact DNS record it expects**.

## 3. Add the DNS records at your registrar

Create exactly these two records (and nothing else for these names):

| Type | Name / Host | Value / Points to | Example value (yours may differ) |
|---|---|---|---|
| `A` | `@` (or leave empty if your registrar does not accept `@`) | the **A record value Vercel shows for `yourstore.pk`** | `76.76.21.21` on many projects; newer projects show e.g. `216.198.79.1` |
| `CNAME` | `www` | the **CNAME value Vercel shows for `www.yourstore.pk`** | a project-specific name such as `d1d4fc829fe7bc7c.vercel-dns-017.com` (older projects: `cname.vercel-dns.com`) |

Rules that prevent most problems:

1. **Delete every other `A` and `AAAA` record** for `@` (the registrar's "parking" page usually adds one). Vercel does
   not serve IPv6 for custom domains, so an `AAAA` record breaks the site for some visitors.
2. **Delete any other record named `www`** (a second CNAME, an A record or a "URL redirect" record).
3. Type only `www` in the name field, not `www.yourstore.pk`.
4. Copy the CNAME value **exactly**, including the final dot if Vercel shows one.
5. Do not touch `MX` records (e-mail) or `TXT` records you already have.
6. If you have a `CAA` record, it must allow Let's Encrypt: `0 issue "letsencrypt.org"` (Vercel also uses
   `pki.goog` and `sectigo.com` as backups). No CAA record at all is fine.
7. Optional, makes mistakes easy to undo: set the TTL of the records to 300 seconds (5 minutes) while you set up.

## 4. Wait for DNS and the SSL certificate

1. A and CNAME changes usually show up within minutes and normally within a few hours (if you changed the
   domain's nameservers it can take 24–48 hours).
2. In **Vercel → Settings → Domains** both names turn to **Valid Configuration**. Vercel then issues the HTTPS
   certificate automatically, typically within a few minutes. Nothing to install.
3. You can check from any computer: `nslookup www.yourstore.pk 8.8.8.8` must show the Vercel CNAME / address.

## 5. Attach the domain to the store in super admin

1. Open `https://ROOT_DOMAIN/super` and sign in (super admin account: see DEPLOY.md §5; the first one comes from
   `SEED_SUPER_USERNAME` / `SEED_SUPER_PASSWORD` of the seed run).
2. **New store:** **Websites → New website**. Fill in the business name, category **Swords & Knives**, template
   **#… Damascus Forge (blades-01)**, a subdomain (e.g. `damascus-forge`, gives `damascus-forge.ROOT_DOMAIN`), the
   owner's name and username, a password (**Generate** is fine; minimum 10 characters with letters and numbers),
   contact basics, Urdu on/off and the default language. Status **Draft** until the store is ready.
   **Existing store:** **Websites → open the store**.
3. In the store's **Domains** card, choose **Custom domain** and add `www.yourstore.pk`, then add `yourstore.pk`.
   You may paste `https://www.yourstore.pk/`; capital letters, a trailing dot and international (Unicode) names are
   converted automatically. A wildcard (`*.…`), an IP address or a name used by another store is refused.
4. Click **Make primary** on `www.yourstore.pk` (the same address you chose in Vercel step 2.4). The admin links and
   the product feed links use the primary address.
5. Click **Check** on each hostname:
   - `live` — DNS, certificate and routing work;
   - `redirects` — expected for `yourstore.pk` once the Vercel redirect is set;
   - `no DNS yet` / `DNS wrong` / `waiting for SSL` — the message says what to fix (step 3 or 4).
6. Keep the platform subdomain (`damascus-forge.ROOT_DOMAIN`) as a backup way into the admin.
7. Image uploads from the store admin need the new address in the R2 bucket's CORS list: Cloudflare → R2 → bucket →
   Settings → CORS policy → add `https://www.yourstore.pk` and `https://yourstore.pk` to `AllowedOrigins`
   (DEPLOY.md §2.4). Without it, uploads fail with a CORS error.
8. When the store is ready, set **Status → Active** (button **Activate** on the store page). Draft stores show
   "coming soon" to visitors; Suspended stores show a "temporarily unavailable" page and their admin is locked.

## 6. Check the live store

Open each of these in a private browser window:

| URL | Expected |
|---|---|
| `https://www.yourstore.pk` | the store home page, padlock shown |
| `https://yourstore.pk` | redirects to `https://www.yourstore.pk` |
| `http://www.yourstore.pk` | redirects to `https://…` |
| `https://www.yourstore.pk/admin` | the store admin sign-in page |
| `https://www.yourstore.pk/sitemap.xml` | an XML list of pages and products (only when the store is **Active**) |
| `https://www.yourstore.pk/robots.txt` | text that ends with `Sitemap: https://www.yourstore.pk/sitemap.xml` (Draft / Suspended stores answer `Disallow: /` on purpose) |
| `https://www.yourstore.pk/api/health` | `{"status":"ok",…}` |

## 7. Google, Merchant Center and Meta verification

All three verify the domain with a meta tag that the store adds for you:

1. **Google Search Console** → Add property → **URL prefix** `https://www.yourstore.pk/` → choose **HTML tag** →
   copy the code (or the whole `<meta …>` tag).
2. In the **store admin** (`https://www.yourstore.pk/admin`) → **Settings → Marketing → Site verification** →
   paste it into **Google (Search Console / Merchant Center)** → Save. Back in Search Console press **Verify**.
   Then **Sitemaps** → submit `https://www.yourstore.pk/sitemap.xml`.
3. **Google Merchant Center** → Business info → Website → enter `https://www.yourstore.pk` → claim it. If Search
   Console is verified with the same Google account it is claimed at once; otherwise use the **HTML tag** method and
   paste the code into the same Google field. Product feed for Merchant Center: the link shown under
   **Settings → Marketing → Product feeds** (`/feeds/google.xml`).
4. **Meta (Facebook / Instagram)** → Business Settings → Brand safety → **Domains** → Add `yourstore.pk` → choose
   **Meta-tag verification** → paste the code into **Meta domain verification** in the same admin section → Save →
   **Verify** in Meta.
5. TikTok and Bing have their own fields in the same section.

The marketing IDs (GA4, Google Ads, Tag Manager, Meta Pixel, TikTok Pixel) are entered in the same Marketing page.

## 8. Hand the store over to the owner

1. Share the **admin address**, **username** and **password** shown after "Create website" privately (WhatsApp /
   phone call), never in a public group. The password is shown only once. If it is lost: super admin → store →
   **Users → Reset password** (generates a new one and signs that user out everywhere).
2. Ask the owner to sign in at `https://www.yourstore.pk/admin` and immediately open **Users → Change my password**
   (`/admin/users/password`) and choose their own password (10+ characters, letters and numbers).
3. Optional: super admin → store → **Users → Add user** for staff (roles Owner / Admin / Staff). The last active
   owner cannot be deactivated.
4. After 5 wrong passwords an account is locked for 15 minutes (store admin and super admin alike). A super admin
   password reset unlocks it at once.

## 9. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Vercel shows **Invalid Configuration** / **DNS Change Recommended** | The record differs from the value Vercel shows for *your* project (an old `76.76.21.21` copied from a guide while Vercel shows another IP, or `cname.vercel-dns.com` instead of the project CNAME), or an extra `A`/`AAAA`/`CNAME` record is left. Make the records match step 3 exactly. |
| "This site is not set up yet" page on your domain | DNS and SSL work, but the hostname is not attached to a store in super admin (step 5.3), or it was typed differently (e.g. you attached `yourstore.pk` but visit `www.yourstore.pk`). Attach both names. |
| `ERR_TOO_MANY_REDIRECTS` (redirect loop) | Usually Cloudflare **proxy** (orange cloud) with SSL mode **Flexible**: set the records to **DNS only**. Also check that Vercel does not redirect `www → apex` *and* `apex → www` at the same time: only `yourstore.pk` should redirect. |
| Works with `www`, not without (or the reverse) | Both names must be added in Vercel **and** have a DNS record. Add the missing one (step 2–3). |
| Works on your phone, not on your laptop (or one network) | Old DNS cached. Wait, or flush it: Windows `ipconfig /flushdns`; compare with `nslookup www.yourstore.pk 8.8.8.8`. |
| Address typed with capital letters or a trailing dot | Harmless: browsers and the platform lower-case the name and ignore the final dot. |
| International domain (Urdu or accented letters) | Browsers send the `xn--…` (punycode) form; super admin converts what you type. In Vercel, add the `xn--…` form (Vercel's docs: convert to punycode first). |
| Certificate not issued for hours | A `CAA` record forbids Let's Encrypt (add `0 issue "letsencrypt.org"`), or an `AAAA` record points elsewhere. Vercel's troubleshooting page lists Let's Debug and DNSViz to diagnose. |
| Image uploads fail in the store admin after the move | Add the new address to the R2 CORS `AllowedOrigins` (step 5.7). |
| Store shows "temporarily unavailable" | The store is **Suspended** in super admin. Click **Activate**. |
| Store shows "coming soon" | The store is **Draft**. Click **Activate** when ready. |
