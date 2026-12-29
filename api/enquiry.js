// POST /api/enquiry: checks the form and saves it as a lead on the Eazotel dashboard.
// The Eazotel account is found by its domain name. An account registered as "Humrahi Travels" gets "humrahitravels".
// Override with EAZOTEL_DOMAIN and EAZOTEL_HID in Vercel if the account shows something else (Settings > Lead webhooks).
const LEADS_URL = "https://gn.eazotel.com/api/v1/public/leads";
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, max);

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ delivered: false, error: "POST only" });
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== "object") return res.status(400).json({ delivered: false, error: "Could not read the form" });
  if (clean(b.website, 200)) return res.status(200).json({ delivered: false }); // hidden field: only bots fill it
  if (!Number(b.started) || Date.now() - Number(b.started) < 2000) return res.status(400).json({ delivered: false, error: "Too fast" });

  const name = clean(b.name, 120), phone = clean(b.phone, 30), digits = phone.replace(/\D/g, ""), email = clean(b.email, 200);
  if (!name || digits.length < 10 || digits.length > 15) return res.status(422).json({ delivered: false, error: "Name and a valid phone number are needed" });

  const camp = b.from_campaign && typeof b.from_campaign === "object" ? b.from_campaign : {};
  const src = clean(camp.utm_source, 60).toLowerCase();
  const source = camp.gclid || camp.gbraid || camp.wbraid || src === "google" ? "google_ads" : /insta/.test(src) ? "instagram" : camp.fbclid || /face|fb|meta/.test(src) ? "facebook" : "webform";
  const about = clean(b.about, 160), guests = clean(b.guests, 20);
  const campaign = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].map((k) => clean(camp[k], 120) && `${k.slice(4)}: ${clean(camp[k], 120)}`).filter(Boolean).join(", ");
  const message = [about && `Interested in: ${about}`, clean(b.message, 2000), campaign && `Campaign: ${campaign}`].filter(Boolean).join("\n");

  try {
    const r = await fetch(LEADS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: process.env.EAZOTEL_DOMAIN || "humrahitravels", hid: process.env.EAZOTEL_HID || "", name, phone, email, subject: about || "Website enquiry", message, checkIn: clean(b.from, 20), checkOut: clean(b.to, 20), guests, source, sourceUrl: clean(b.page, 500) }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await r.json().catch(() => null);
    const delivered = r.ok && data?.success === true;
    if (!delivered) console.error("Eazotel did not take the lead:", r.status, data?.code || data?.error?.code || "");
    return res.status(delivered ? 200 : 502).json({ delivered });
  } catch (err) {
    console.error("Eazotel unreachable:", err?.name);
    return res.status(502).json({ delivered: false });
  }
};
