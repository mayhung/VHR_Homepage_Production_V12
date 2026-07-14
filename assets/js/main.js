(() => {
  "use strict";
  const config = window.VHR_CONFIG || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const panel = $("#menuPanel");
  const menuBtn = $("#menuBtn");
  const modal = $("#bookingModal");
  const backdrop = $("#bookingModalBackdrop");
  const mobileBookBtn = $("#mobileBookBtn");
  let lastFocused = null;

  const focusable = root => $$("a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1'])", root)
    .filter(el => !el.hidden && el.offsetParent !== null);
  function trapFocus(event, root) {
    if (event.key !== "Tab") return;
    const items = focusable(root); if (!items.length) return;
    const [first] = items, last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  function setMenu(open) {
    if (!panel || !menuBtn) return;
    if (open) lastFocused = document.activeElement;
    panel.classList.toggle("open", open); panel.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open)); document.body.classList.toggle("nav-open", open);
    if (open) (focusable(panel)[0] || panel).focus(); else lastFocused?.focus();
  }
  function setModal(open) {
    if (!modal || !backdrop) return;
    if (open) lastFocused = document.activeElement;
    modal.classList.toggle("open", open); backdrop.classList.toggle("open", open);
    modal.setAttribute("aria-hidden", String(!open)); backdrop.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("modal-open", open);
    if (open) { modal.focus(); setTimeout(() => $("select", modal)?.focus(), 0); } else lastFocused?.focus();
  }
  menuBtn?.addEventListener("click", () => setMenu(true));
  $(".close", panel)?.addEventListener("click", () => setMenu(false));
  $$("a", panel).forEach(a => a.addEventListener("click", () => setMenu(false)));
  mobileBookBtn?.addEventListener("click", () => setModal(true));
  $(".modal-close", modal)?.addEventListener("click", () => setModal(false));
  backdrop?.addEventListener("click", () => setModal(false));
  panel?.addEventListener("keydown", event => trapFocus(event, panel));
  modal?.addEventListener("keydown", event => trapFocus(event, modal));
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (modal?.classList.contains("open")) setModal(false); else if (panel?.classList.contains("open")) setMenu(false);
  });

  function togglePromo(button, field, mobileWrap) {
    if (!button) return;
    button.addEventListener("click", () => {
      const mobile = Boolean(mobileWrap);
      const show = mobile ? !mobileWrap.classList.contains("open") : field.hidden;
      if (mobile) mobileWrap.classList.toggle("open", show); else field.hidden = !show;
      button.setAttribute("aria-expanded", String(show));
      button.textContent = mobile ? (show ? "Remove promo code" : "+ Add promo code") : (show ? "Hide promo code" : "Have a promo code?");
      if (show) field?.focus();
    });
  }
  togglePromo($("#promoBtn"), $("#promoField"));
  togglePromo($("#mobilePromoBtn"), $("#mPromo"), $("#mobilePromo"));

  const today = new Date(); today.setHours(0,0,0,0);
  const iso = date => date.toISOString().slice(0,10);
  const addDays = (value, days) => { const date = new Date(`${value}T12:00:00`); date.setDate(date.getDate() + days); return iso(date); };
  $$("input[type='date']").forEach(input => input.min = iso(today));
  [["checkin","checkout"],["mCheckin","mCheckout"]].forEach(([a,b]) => {
    const arrival=$("#"+a), departure=$("#"+b); if (!arrival || !departure) return;
    arrival.addEventListener("change", () => {
      if (!arrival.value) return; departure.min = addDays(arrival.value,1);
      if (!departure.value || departure.value <= arrival.value) departure.value = addDays(arrival.value,1);
    });
  });

  function setStatus(el, message, type = "") {
    if (!el) return; el.textContent = message; el.classList.remove("is-error","is-success");
    if (type) el.classList.add(`is-${type}`);
  }
  function validateBooking(form, status) {
    const property=$("[name='property']",form), arrival=$("[name='arrival']",form), departure=$("[name='departure']",form);
    [property,arrival,departure].forEach(el => el?.classList.remove("field-error"));
    if (!property?.value || !arrival?.value || !departure?.value) {
      [property,arrival,departure].filter(el => !el?.value).forEach(el => el?.classList.add("field-error"));
      setStatus(status,"Please select a destination and valid travel dates.","error"); return false;
    }
    if (new Date(`${arrival.value}T12:00:00`) < today || departure.value <= arrival.value) {
      arrival.classList.add("field-error"); departure.classList.add("field-error");
      setStatus(status,"Check-out must be after check-in, and dates cannot be in the past.","error"); return false;
    }
    return true;
  }
  function bookingUrl(form) {
    const data = new FormData(form); const property = data.get("property");
    if (property === "cruise") return config.cruiseUrl;
    const [adults, children, rooms] = String(data.get("occupancy") || "2|0|1").split("|");
    const url = new URL(config.bookingBaseUrl);
    url.searchParams.set("group", config.bookingGroup); url.searchParams.set("locale", config.bookingLocale);
    url.searchParams.set("property", property); url.searchParams.set("s", "results");
    url.searchParams.set("adults1", adults); url.searchParams.set("children1", children);
    url.searchParams.set("arrival", data.get("arrival")); url.searchParams.set("departure", data.get("departure"));
    if (Number(rooms) > 1) url.searchParams.set("rooms", rooms);
    const promo=String(data.get("promo") || "").trim();
    if (promo) { url.searchParams.set("code", promo); url.searchParams.set("accessCode", promo); }
    return url.toString();
  }
  $$("[data-booking-form='true']").forEach(form => {
    const status = form.id === "mobileBooking" ? $("#mobileBookingStatus") : null;
    form.addEventListener("submit", event => {
      event.preventDefault(); if (!validateBooking(form,status)) return;
      const url=bookingUrl(form); const win=window.open(url,"_blank","noopener,noreferrer"); if (!win) window.location.assign(url);
      setStatus(status,"Opening secure availability results…","success");
    });
  });

  $$(".filter-tabs button").forEach(button => button.addEventListener("click", () => {
    const filter=button.dataset.filter;
    $$(".filter-tabs button").forEach(b => { b.classList.toggle("active",b===button); b.setAttribute("aria-selected",String(b===button)); });
    $$("#propertyGrid [data-filter-card='true']").forEach(card => {
      const hide=filter!=="all" && card.dataset.region!==filter; card.hidden=hide; card.setAttribute("aria-hidden",String(hide));
    });
    $("#propertyGrid")?.classList.toggle("filtered-view",filter!=="all");
  }));

  async function postJson(endpoint, payload) {
    const controller=new AbortController(); const timer=setTimeout(()=>controller.abort(),config.requestTimeoutMs || 12000);
    try {
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(payload),signal:controller.signal});
      if (!response.ok) throw new Error(`Request failed (${response.status})`); return response;
    } finally { clearTimeout(timer); }
  }
  function mailto(subject, lines) {
    return `mailto:${encodeURIComponent(config.reservationsEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
  }
  const newsletter=$("#newsletterForm");
  newsletter?.addEventListener("submit", async event => {
    event.preventDefault(); const status=$("#newsletterStatus"); const email=$("#newsletterEmail"); const consent=$("#newsletterConsent");
    email.classList.remove("field-error");
    if (!email.validity.valid || !consent.checked) { email.classList.toggle("field-error",!email.validity.valid); setStatus(status,"Enter a valid email and confirm your consent.","error"); return; }
    const payload={email:email.value.trim(),consent:true,source:"VHR homepage"};
    if (config.newsletterEndpoint) {
      try { setStatus(status,"Submitting…"); await postJson(config.newsletterEndpoint,payload); newsletter.reset(); setStatus(status,"Thank you. Your subscription has been received.","success"); }
      catch { setStatus(status,"We could not submit your request. Please try again or contact reservations.","error"); }
    } else {
      setStatus(status,"Your email app will open to complete the subscription request.","success");
      window.location.href=mailto("Victoria Journal subscription",[`Email: ${payload.email}`,"Consent: Yes"]);
    }
  });
  const journey=$("#journeyForm");
  journey?.addEventListener("submit", async event => {
    event.preventDefault(); const status=$("#journeyStatus"); const data=Object.fromEntries(new FormData(journey));
    const name=$("#journeyName"), email=$("#journeyEmail"); [name,email].forEach(el=>el.classList.remove("field-error"));
    if (!name.value.trim() || !email.validity.valid) { name.classList.toggle("field-error",!name.value.trim()); email.classList.toggle("field-error",!email.validity.valid); setStatus(status,"Please enter your name and a valid email address.","error"); return; }
    const payload={...data,source:"VHR homepage special journey enquiry"};
    if (config.enquiryEndpoint) {
      try { setStatus(status,"Sending…"); await postJson(config.enquiryEndpoint,payload); journey.reset(); setStatus(status,"Thank you. The reservations team has received your enquiry.","success"); }
      catch { setStatus(status,"We could not send your enquiry. Please email reservations directly.","error"); }
    } else {
      setStatus(status,"Your email app will open with the enquiry details.","success");
      window.location.href=mailto("Special Victoria journey enquiry",[
        `Name: ${data.name || ""}`,`Email: ${data.email || ""}`,`Phone: ${data.phone || ""}`,
        `Preferred destination: ${data.destination || "Not specified"}`,"",data.message || "No additional details provided."
      ]);
    }
  });

  const contactStrip=$(".contact-strip");
  if (contactStrip && "IntersectionObserver" in window) new IntersectionObserver(entries => mobileBookBtn?.classList.toggle("is-hidden",entries[0].isIntersecting),{threshold:.1}).observe(contactStrip);
})();
