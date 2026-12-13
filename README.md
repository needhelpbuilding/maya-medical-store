# Maya Medical Store

Public price list, weekly stock and pharmacist details for the pharmacy at Maya
Hospital, Lakhimpur Kheri, as directed by the Food Safety and Drug
Administration, Uttar Pradesh (UPFSDA self-disclosure order, 2026-27), plus a
secure admin to keep it up to date.

| Page     | What it shows                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------- |
| `/`      | Price list (Manufacturer, Brand, Generic, PTR, PTC), weekly stock, pharmacists, store details   |
| `/qr`    | Printable counter poster with the site's QR code (the order asks for the URL at the counter)    |
| `/admin` | Sign in (email + password), then add / edit / delete items, pharmacists, store info |

The look is the Maya Hospital lander's brand kit (`src/styles/maya-theme.css`,
`src/theme/*`, copied from the `maya-lander` repo; keep them in sync). Admin
add / edit screens reuse the lander's booking flow (`Flow.module.css`).

## Architecture

- **Vercel** serves only the static front end (`output: "export"`): no API
  routes, no server code, no secrets.
- **Supabase** holds everything else: Postgres, Auth, Storage. The browser
  talks to it with the public anon key, and **row-level security decides every
  read and write**.

## Security

Enforced in Postgres (`supabase/migrations/20261209000000_init.sql`), so it
holds even if someone bypasses the website:

- Visitors can only **read** listed items, active pharmacists and store details.
- **Writes need a signed-in user listed in `admin_users`** (email + password;
  no authenticator step).
- `admin_users` has no API write policy: admins are added only from the SQL editor.
- Every insert / update / delete goes to an **append-only audit log** (who,
  when, old and new values). Nobody can edit or delete it through the API.
- `updated_at`, `updated_by`, `stock_updated_at` and `created_at` are set by
  triggers, so they cannot be forged.
- CHECK constraints on every field (lengths, prices ≥ 0, GSTIN format, …).
- Edits use optimistic locking (`updated_at` must match), so two admins cannot
  silently overwrite each other.
- Pharmacist photos: public to view, upload only by admins, max 2 MB,
  JPEG / PNG / WebP only (checked by file bytes, not just the name), and the
  bucket cannot be listed.

In the browser:

- The session is kept in `sessionStorage`: closing the tab signs out. 15 minutes
  idle signs out too.
- Login errors never reveal whether an email exists; repeated failures back off
  (Supabase also rate-limits server-side).
- Deleting requires typing the item's name or the pharmacist's registration number.
- `vercel.json` sets HSTS, a strict Content-Security-Policy, `X-Frame-Options:
  DENY`, `nosniff`, a tight Permissions-Policy, and `noindex` + `no-store` on `/admin`.

## Setup

### 1. Supabase

1. Use the hospital's Supabase project (`ckkvjabmnvljajtdedog`). It is shared with
   the website, reception, founder, doctor and patient apps, whose tables are in
   the `maya-reception` repository. Sign-in settings there apply to every app.
2. **SQL editor** → run the files in `supabase/migrations/` in name order:
   `20261209000000_init.sql`, `20261209010000_product_images.sql`,
   `20261209020000_password_only_admin.sql`, `20261213000000_licence_holder.sql`.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up"
   (the `maya-reception` README says when it may be turned on, for patients).
4. **Authentication → Users → Add user**: create each admin with a strong password.
5. Make them admins (SQL editor):

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email from auth.users where email = 'admin@example.com';
   ```

6. Recommended hardening in the dashboard:
   - Authentication → **Leaked password protection**: on; minimum password length 12.
   - Authentication → **JWT expiry**: 900 seconds (15 min).
   - Authentication → **URL configuration**: set the Site URL to the live domain.

Admins then sign in at `/admin` with that email and password.

### 2. Vercel

1. Import the GitHub repo. Framework: Next.js (detected).
2. Environment variables (from Supabase → Settings → API):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the anon / publishable key, **never** the service role key)
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://medical.mayahospital.care`, printed on the counter QR)
3. Deploy, add the domain, then print `/qr` for the counter.

## Local development

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```

With the Supabase CLI you can also run `supabase start` and point
`NEXT_PUBLIC_SUPABASE_URL` at `http://127.0.0.1:54321` (allowed only in `next dev`).
