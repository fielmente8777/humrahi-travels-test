# Humrahi Travels website

Static site built by one script, plus one Vercel function that saves enquiries to the Eazotel dashboard. No packages to install.

```bash
npm run build     # writes dist/
npm run preview   # same, with links that work from a folder and noindex pages
```

| To change | Edit |
| --- | --- |
| Hotels, resorts, villas | `data/stays.mjs` (one record is one page) |
| Yatras and tours, fares | `data/tours.mjs` |
| Phone, email, menus, page text | `scripts/build.mjs` |
| Look | `assets/site.css` |
| Photos | `assets/img/<slug>-1.webp`, 1200 x 800; set `img` to the number of photos |
| Travel photo credits | `data/photo-credits.json` |

## Leads

Every form posts to `/api/enquiry`, which sends the lead to `https://gn.eazotel.com/api/v1/public/leads`.
The visitor sees "Thank you" only after Eazotel confirms the save. If it does not, they are offered WhatsApp with the message filled in.
Google, Facebook and Instagram leads are labelled from the ad click (`gclid`, `fbclid`, `utm_source`).

## Settings in Vercel

| Name | What |
| --- | --- |
| `EAZOTEL_DOMAIN` | Account domain on Eazotel. Default `humrahitravels` |
| `EAZOTEL_HID` | Location id. Empty means the account's first location |
| `GA4_ID`, `GTM_ID`, `META_PIXEL_ID`, `GOOGLE_SITE_VERIFICATION` | Tags. Nothing loads until set |
| `CLARITY_ID` | Microsoft Clarity. Defaults to the project the old site used |

Events sent to `dataLayer`: `generate_lead`, `click_call`, `click_whatsapp`, `lead_not_delivered`.
Old addresses such as `/stay-naad-wellness.html` redirect to the new pages (`vercel.json`).
