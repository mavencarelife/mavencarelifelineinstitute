# Maven Care Lifeline Training Institute Website

This project is a responsive, multi-page website for Maven Care Lifeline Training Institute. The pages use plain HTML, CSS, and JavaScript; the course-enquiry form is handled by a Vercel serverless function.

## Project purpose

The site introduces the institution, highlights its course catalog, answers common questions, communicates the January 2027 intake, and lets prospective students send a course enquiry.

## Project structure

- The seven HTML pages remain at the project root for straightforward static hosting.
- `css/styles.css` — Shared design system and responsive layout
- `js/script.js` — Site configuration, course generation, mobile navigation, and inquiry behavior
- `api/enquiries.js` — Vercel endpoint for course-enquiry submissions
- `lib/` — Server-side validation, email templates, and rate limiting
- `privacy.html` — Draft privacy notice; verify operational and legal details before publication
- `.env.example` — Names of the server-side settings required for email delivery
- `assets/images/` — Images used by the current site
- `assets/icons/` — SVG icons used by the current site
- `vercel.json` — enables extension-free page URLs on Vercel
- `docs/Maven_Care_Website_Build_Brief.md` — Original requirements brief
- `reference-materials/` — Preserved source assets and snapshots, not loaded by the current site

The original posters, alternate images, PNG icon copies, icon ZIP, organogram, and saved landing-page snapshot have been kept under `reference-materials/` for review. They were not deleted; review them before removing any.

The homepage featured-course cards and course catalog show skeleton placeholders while their JavaScript-rendered content initializes.

## Site configuration

Edit the `siteConfig` object at the top of `js/script.js`:

- `courses` — course names, durations, and fees
- `intakeLabel` — intake month/year and inquiry-message text
- `email` — official institute email address
- `phoneNumbers` — add only confirmed public phone numbers
- `whatsappNumber` — add the confirmed WhatsApp number in international digits-only format, without `+`
- `address` — the institute's confirmed public location
- `socialLinks` — Facebook and TikTok are configured; add other verified profiles here
- `tagline` — current institute tagline; update if it changes

The confirmed call and WhatsApp number is +254 183 974 990. WhatsApp inquiry links open a chat with that number.

## Run locally

The enquiry API requires Node.js 20 or newer and Vercel's local development server. Open the project in PowerShell and install the dependencies:

```bash
npm install
Copy-Item .env.example .env.local
```

Set the values described below in `.env.local`, then start the site and API:

```bash
npx vercel dev
```

Visit http://localhost:3000/. The regular `python -m http.server` preview can still display the static pages, but it does not run the enquiry API.

On Vercel, pages use clean URLs: `/about`, `/courses`, `/admissions`, `/faq`, `/contact`, and `/privacy` (the homepage remains `/`). The `.html` files remain the source files; Vercel serves them at these extension-free paths.

Run the focused server-side tests with:

```bash
npm test
```

## Enquiry email setup

The contact form submits to `/api/enquiries`. The endpoint validates the name, email, phone number, selected course, message, adult confirmation, and consent; rejects cross-origin requests; checks a hidden honeypot field; caps request size; escapes user input before inserting it into Resend template HTML; and limits each IP address to five submissions per 15 minutes. Production rate limiting uses Upstash Redis and fails closed if its settings are missing or unavailable.

Configure these server-side environment variables in Vercel (and in `.env.local` for local testing):

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key. Keep it only in server-side environment settings. |
| `RESEND_FROM_EMAIL` | Sender address on a domain verified with Resend, for example `Maven Care Lifeline <enquiries@example.org>`. |
| `INQUIRY_TO_EMAIL` | Institute inbox for new enquiries. The current contact email is `mavencarelife@gmail.com`. |
| `RESEND_INSTITUTION_TEMPLATE_ID` | Published Resend template ID for the institution enquiry notification. |
| `RESEND_STUDENT_TEMPLATE_ID` | Published Resend template ID for the student acknowledgement. |
| `SITE_ORIGIN` | Exact website origin, such as `https://your-project.vercel.app`; update it when the site domain changes. |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL used by the shared production rate limiter. |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token. Keep it server-side. |
| `RATE_LIMIT_HMAC_SECRET` | Random private secret used to hash IP identifiers before rate-limit storage. |
Create a Resend API key and verify the sender's domain in Resend before expecting live email delivery. The two published template IDs above are configured in `.env.example`; their variable names must match the templates in Resend. Vercel can provide a `vercel.app` website address without a custom domain, but Resend still requires a verified sending domain for delivery to prospective students. Create an Upstash Redis database and add its REST URL and token for production. Add the values in Vercel's project environment settings for each deployment environment; do not commit `.env.local`.

The endpoint sends a branded notification to the institute and an acknowledgement to the student. It reports success only after Resend accepts both messages. Live delivery cannot be verified until valid Resend credentials, a verified sender domain, and Upstash settings are configured.

## Important verification items before launch

- [x] Public call and WhatsApp number confirmed as +254 183 974 990.
- Facebook and TikTok URLs have been supplied; add any other official profile URLs as needed.
- The five currently offered course titles were confirmed by the institute. January 2027 fee schedules were supplied for Counselling Psychology and Health Support Service (three-term schedule) and Caregiver Level 4 (two instalments, six months). Schedules for Mediation and Gender and Human Rights are still pending; durations and entry requirements also need management review.
- Mission and vision use the wording supplied on the institute poster.
- The About-page overview is adapted from supplied material; review it with management if it needs further refinement.
- Confirm the January 2027 intake details; no deadlines, application steps, or entry requirements are invented.
- Accreditation wording, staff profiles, testimonials, and real campus imagery are intentionally omitted until approved source material is supplied.
- Configure and deploy the Vercel enquiry endpoint with Resend and Upstash environment variables.
- [ ] Before production, finalize and approve the privacy notice; verify the legal entity, lawful basis, provider locations and transfer safeguards, retention operations, and ODPC obligations, and confirm the draft-warning banner is absent.
- Configure the hosting provider to return `404.html` with an HTTP 404 status for missing pages.
- [ ] Before launch, complete SEO setup after confirming the live domain: add `robots.txt`, `sitemap.xml`, canonical URLs, absolute Open Graph image URLs, and structured data based only on verified institute details; verify the site in Google Search Console and submit the sitemap.

## Launch checklist summary

- [x] Official institute name and capitalization
- [ ] January 2027 intake date and application details
- [x] Current course titles
- [ ] Fees for Certificate in Mediation and Certificate in Gender and Human Rights
- [ ] Confirm course durations and entry requirements
- [ ] Entry requirements and any course descriptions
- [ ] Approve the institutional structure summary before publishing it on the About page; its draft notice is currently hidden.
- [ ] Accreditation wording and scope
- [x] Exact public address
- [x] Active phone numbers and WhatsApp line
- [x] Official email address
- [x] Facebook and TikTok profile URLs
- [ ] Any additional social profiles, if applicable
- [ ] Real staff/facility images and permissions
- [ ] Resend sending domain and API configuration
- [ ] Upstash production rate-limit configuration
- [ ] Vercel deployment and website origin
- [ ] Complete SEO setup and submit sitemap in Google Search Console
- [ ] Update both Resend email template footers to replace the superseded phone numbers with +254 183 974 990

## Notes

The website is implemented, but public launch remains dependent on the confirmations and service configuration above. It intentionally avoids fabricated claims, testimonials, staff biographies, or unverified academic claims.
