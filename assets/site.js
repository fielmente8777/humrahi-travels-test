// Humrahi Travels: menu, filters, trip finder and the enquiry form.
(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const track = (event, data = {}) => { (window.dataLayer = window.dataLayer || []).push({ event, ...data }); };

  const menu = $(".menu"), nav = $(".top nav");
  menu?.addEventListener("click", () => { const on = nav.classList.toggle("on"); menu.setAttribute("aria-expanded", on); menu.textContent = on ? "Close" : "Menu"; });

  // Keep where the visitor came from, so the lead shows the campaign on the dashboard
  const KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid"];
  let from = {};
  try { from = JSON.parse(sessionStorage.getItem("hum-from") || "{}"); } catch {}
  const params = new URLSearchParams(location.search);
  KEYS.forEach((k) => { if (params.get(k)) from[k] = params.get(k).slice(0, 200); });
  try { sessionStorage.setItem("hum-from", JSON.stringify(from)); } catch {}

  // Trip finder on the home page
  const finder = $("#finder");
  finder?.addEventListener("submit", (e) => { e.preventDefault(); const what = $("#find-what").value, where = $("#find-where").value; location.href = finder.dataset[what] + (where ? "#" + where : ""); });

  // Filters on the stays and tours lists
  const list = $("[data-list]");
  if (list) {
    const cards = $$("[data-card]", list), q = $("#f-q"), kind = $("#f-kind"), region = $("#f-region"), count = $(".count");
    const apply = () => {
      const text = q.value.trim().toLowerCase(); let n = 0;
      cards.forEach((c) => { const ok = (!text || c.dataset.text.includes(text)) && (!kind.value || c.dataset.kind === kind.value) && (!region.value || c.dataset.region.split(" ").includes(region.value)); c.hidden = !ok; if (ok) n++; });
      count.textContent = n ? `${n} of ${cards.length} shown` : "Nothing matches yet. Clear a filter, or tell us what you need and we will look for it.";
    };
    const fromHash = () => { const h = location.hash.slice(1); if ([...region.options].some((o) => o.value === h)) region.value = h; else if ([...kind.options].some((o) => o.value === h)) kind.value = h; apply(); };
    [q, kind, region].forEach((el) => el.addEventListener("input", apply)); addEventListener("hashchange", fromHash); fromHash();
  }

  // Enquiry form: says "received" only when the dashboard has confirmed the lead
  $$("form[data-enquiry]").forEach((form) => {
    const started = Date.now(), note = $(".note", form), send = $("button", form);
    const today = new Date(), iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    $$("input[type=date]", form).forEach((d) => { d.min = iso; });
    const say = (kind, text, link) => { note.hidden = false; note.className = "note " + kind; note.textContent = text; if (link) { const a = document.createElement("a"); a.href = link; a.textContent = " Send it on WhatsApp"; a.className = "more"; a.target = "_blank"; a.rel = "noopener"; note.append(a); } note.focus(); };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form)), digits = (v.phone || "").replace(/\D/g, "");
      if (!v.name.trim()) { say("bad", "Please add your name."); form.elements.name.focus(); return; }
      if (digits.length < 10 || digits.length > 15) { say("bad", "Please check the phone number. We need at least 10 digits, with the country code if you are outside India."); form.elements.phone.focus(); return; }
      if (v.from && v.to && v.to < v.from) { say("bad", "The return date is before the travel date."); form.elements.to.focus(); return; }
      const text = `Namaste, I am ${v.name.trim()}. I would like to ask about ${v.about || "a trip"}${v.from ? `, from ${v.from}` : ""}${v.to ? ` to ${v.to}` : ""}${v.guests ? `, for ${v.guests} people` : ""}. ${v.message || ""}`.trim();
      const wa = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`;
      send.disabled = true; send.textContent = "Sending…";
      let done = false;
      try {
        const res = await fetch(form.dataset.enquiry, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, started, page: location.href.slice(0, 500), from_campaign: from }) });
        const data = await res.json(); done = res.ok && data.delivered === true;
      } catch {}
      send.disabled = false; send.textContent = "Send enquiry";
      if (done) { track("generate_lead", { about: v.about || "", form_page: location.pathname }); form.reset(); say("ok", "Thank you. We have your enquiry and will call or WhatsApp you within one working day. Nothing to pay until you approve a plan."); }
      else { track("lead_not_delivered"); say("bad", "We could not save this just now, so please don't wait for a call. Your message is ready to go:", wa); }
    });
  });

  document.addEventListener("click", (e) => { const a = e.target.closest("a"); if (!a) return; if (a.href.startsWith("tel:")) track("click_call"); else if (a.href.includes("wa.me")) track("click_whatsapp"); });
})();
