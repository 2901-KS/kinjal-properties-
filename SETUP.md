# Kinjal Properties — launch build

A lightweight, responsive customer website and private property CRM for Kinjal Properties, Lucknow. The UI uses the Stitch design direction (Deep Navy `#101C35`, Champagne Gold `#D6B36A`, Ivory `#F8F6F0`) and the confirmed business details:

- Business: Kinjal Properties
- Principal contact: Shashank Shekhar
- WhatsApp: +91 84009 87165
- Experience: Since 2010
- Market: Lucknow, Uttar Pradesh
- UP RERA agent registration: Not registered (no registration claim is displayed)

## Important before public launch

This package is the implementation source, not a live deployment. Supabase credentials and a real admin user must be configured before customer enquiries can be stored or the CRM can be used. Do not publish unverified property inventory, fake testimonials, fabricated prices, a made-up office address, or RERA/approval claims. The homepage hero image is explicitly illustrative; replace it with a genuine business/property photograph before relying on it for conversion.

## 1. Create Supabase backend

1. Create a Supabase project at https://supabase.com/.
2. Open **SQL Editor** and run the complete contents of `supabase/schema.sql`.
3. Go to **Authentication → Users → Add user**. Create an admin account using an email address controlled by Shashank and a strong unique password. Do not enable public sign-ups.
4. Copy the new user's UUID from Authentication → Users.
5. In SQL Editor run the final `insert into public.admin_users ...` statement shown at the bottom of `supabase/schema.sql`, replacing the placeholder UUID.
6. Open **Project Settings → API** and copy the Project URL and anon/publishable key. The browser key is public by design; RLS policies protect the database. Never expose a `service_role` or secret key.
7. Paste the Project URL and anon/publishable key into `config.js`:

```js
window.KINJAL_CONFIG = {
  supabaseUrl: 'https://YOUR_PROJECT.supabase.co',
  supabaseAnonKey: 'YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY',
  whatsappNumber: '918400987165',
  businessName: 'Kinjal Properties',
  ownerName: 'Shashank Shekhar',
  city: 'Lucknow',
  experienceSince: '2010'
};
```

The anon/publishable key can be present in frontend code. The service-role key must NEVER be put in this website.

## 2. Run locally

Because browser modules and Supabase requests should be tested over HTTP, serve this folder with a local static server rather than opening the HTML files directly.

Python:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

Customer pages:
- `/` or `/index.html`
- `/properties.html`
- `/property.html?id=PROPERTY_UUID`

Admin:
- `/admin/login.html`
- `/admin/index.html`

## 3. Add the first property

1. Sign in at `/admin/login.html` with the admin user created in Supabase.
2. Click **Add property**.
3. Enter a genuine title, locality, type, sale/rent intent, actual price, accurate description and optional area/BHK details.
4. Upload a real property photograph (JPG, PNG or WebP, maximum 8 MB).
5. Save as Draft first. Verify ownership/authority to advertise, availability, price, location, photographs and applicable approvals/RERA requirements.
6. Publish only after verification. Published and available/reserved properties appear on the customer website.
7. Change status to Sold/Rented when appropriate; those listings are hidden from public results.

The existing JSON file from the old website is intentionally not imported: its sample-looking inventory and claims have not been verified by the business owner.

## 4. Cloudflare Pages deployment (free plan subject to current terms/limits)

1. Push this project folder to a new GitHub repository. Do not commit private credentials or service-role keys.
2. In Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git, select the repository.
3. For a plain static site, use no build command and set the output directory to `/` (the repository root). If the dashboard requires a build setting, leave build command blank and set output directory to `.`.
4. Deploy and test the assigned `*.pages.dev` URL.
5. Test customer property search, property detail links, enquiry insertion, admin sign-in, listing create/edit/delete, image uploads and lead status changes.

Cloudflare's free-plan limits and commercial-use terms can change. Check the current plan terms before using it for a commercial business. A custom domain is not required for the initial test launch; purchase one when ready.

## 5. Security checklist

- RLS is enabled for all application tables.
- Public visitors can read only published available/reserved properties.
- Public visitors can insert an enquiry but cannot read or update leads.
- Only UUIDs explicitly inserted into `admin_users` can manage inventory and leads.
- Storage is public-read for property images, but upload/update/delete is admin-only.
- No public admin registration is provided.
- Use a strong unique password and enable MFA for the admin account if available.
- Never share Supabase secret/service-role keys in chat, source control, or frontend code.

## 6. Known first-version limitations

- Single cover image per listing; gallery/multiple images can be added in a later iteration.
- No automated email/SMS notifications; enquiries are stored in CRM and customers can also use WhatsApp/call.
- No customer accounts, online payments, map integration or site-visit calendar yet.
- No fake reviews or fabricated listings are seeded.
- Add a privacy policy and appropriate consent text before collecting real customer data at scale.
- Add anti-spam/rate limiting (e.g. Turnstile + server-side validation/edge function) before broad promotion.

## 7. Google visibility after deployment

- Verify the site in Google Search Console and submit `/sitemap.xml`.
- Add the actual deployed website URL to the eligible Google Business Profile.
- Keep business name, phone, address/service-area configuration consistent and truthful.
- Ask real customers for honest reviews; never buy or fabricate reviews.
- Search indexing and rankings are not guaranteed. A temporary `pages.dev` URL can be indexed, but a future domain migration should use redirects and Search Console updates.
