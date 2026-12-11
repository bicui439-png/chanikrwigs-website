// Shared behaviour for every page.
// SITE.live = false while the site is a preview: forms show a notice instead of sending.
window.SITE = window.SITE || {
  // forms only send for real on the hosted site; everywhere else (previews) they show a notice
  live: /(^|\.)chanikrwigs\.com$|\.netlify\.app$|\.github\.io$|\.pages\.dev$/.test(location.hostname),
  // Web3Forms access key (free form service, emails submissions to chani@chanikrwigs.com).
  // It is meant to be public: it can only send to that inbox.
  formKey: "9c1c3763-f723-499a-b4b8-b6514724948c",
};

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // year
  $$("[data-year]").forEach(e => (e.textContent = new Date().getFullYear()));

  // mobile menu
  const toggle = $(".menu-toggle"), nav = $("#nav");
  if (toggle) toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  // visit popup
  const modal = $("#visit");
  const openModal = e => { e && e.preventDefault(); modal.classList.add("open"); nav && nav.classList.remove("open"); };
  const closeModal = () => modal.classList.remove("open");
  $$("[data-open-visit]").forEach(a => a.addEventListener("click", openModal));
  if (modal) {
    $(".close", modal).addEventListener("click", closeModal);
    modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  }

  // looks carousel
  $$("[data-carousel]").forEach(c => {
    const strip = $(".strip", c), items = $$(".look", c);
    let i = 0;
    const perView = () => (innerWidth <= 560 ? 2 : innerWidth <= 1000 ? 3 : 5);
    const go = n => {
      const max = Math.max(0, items.length - perView());
      i = n < 0 ? max : n > max ? 0 : n;
      const w = items[0].getBoundingClientRect().width + 12;
      strip.style.transform = `translateX(${-i * w}px)`;
    };
    $(".prev", c).addEventListener("click", () => go(i - 1));
    $(".next", c).addEventListener("click", () => go(i + 1));
    addEventListener("resize", () => go(i));
    let t = setInterval(() => go(i + 1), 4000);
    c.addEventListener("mouseenter", () => clearInterval(t));
    c.addEventListener("mouseleave", () => (t = setInterval(() => go(i + 1), 4000)));
  });

  // testimonials
  $$("[data-testimonials]").forEach(s => {
    const items = $$(".testimonial", s);
    let i = 0;
    const show = n => { items[i].classList.remove("on"); i = (n + items.length) % items.length; items[i].classList.add("on"); };
    $(".prev", s).addEventListener("click", () => show(i - 1));
    $(".next", s).addEventListener("click", () => show(i + 1));
    setInterval(() => show(i + 1), 7000);
  });

  // counters
  const counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now();
      const step = now => {
        const p = Math.min(1, (now - t0) / 1600), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = v.toLocaleString("en-US") + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.4 });
    counters.forEach(c => io.observe(c));
  } else counters.forEach(c => (c.textContent = (+c.dataset.count).toLocaleString("en-US") + (c.dataset.suffix || "")));

  // contact forms
  window.sendForm = async function (name, data) {
    if (!SITE.live) return { preview: true };
    const subject = { "contact": "Website message - Chani Kramer Wigs", "booking-request": "New booking request - Chani Kramer Wigs", "subscribe": "New promotions subscriber - Chani Kramer Wigs" }[name];
    const { website, ...fields } = data;            // honeypot: bots fill "website"
    if (website) return { ok: true };
    let r;
    if (SITE.formKey) {
      r = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: SITE.formKey, subject, from_name: "chanikrwigs.com", form: name, ...fields }),
      });
    } else { // Netlify Forms (only works while the site is hosted on Netlify)
      const body = new URLSearchParams({ "form-name": name, subject, ...fields }).toString();
      r = await fetch("/__forms.html", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
    }
    if (!r.ok) throw new Error("send failed");
    return { ok: true };
  };

  SITE.newForms = true; // new contact form + booking retry, live for everyone since Dec 4, 2026
  if (SITE.newForms) {
  // Contact form -> the salon system. She confirms her mobile with a texted 6-digit code
  // (same check as the chat bubble, and the same saved token), then the message goes to
  // POST /website/chat: the system finds or creates her customer profile, files the message
  // there and in the Inbox, and texts her the assistant's first answer. An email copy still
  // goes to chani@ (Web3Forms) as a safety net. If the system can't be reached, email only.
  const cleanPhone = v => (v || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const chatWho = () => { try { return JSON.parse(localStorage.getItem("chat_who") || "null"); } catch { return null; } };
  const tokenFor = phone => { const w = chatWho(); return w && w.phone === phone && w.token && w.exp > Date.now() ? w.token : null; };
  const saveToken = (data, r) => { try { localStorage.setItem("chat_who", JSON.stringify({ first_name: data.first, phone: data.phoneDigits, email: data.email || null,
    token: r.token, exp: Date.now() + (r.expires_in_hours || 24) * 3600e3 - 60e3, pending: false })); } catch {} };

  async function fileInSystem(data, token) {
    const r = await salonApi("/chat", { timeout: 30000, body: {
      message: (`[Website contact form] ${data.message}`).slice(0, 790), session_id: "contact-" + Date.now(), history: [],
      first_name: data.first, phone: data.phoneDigits, email: data.email || null, verify_token: token, website: null } });
    return r && r.reply;
  }
  async function emailCopy(data, filed) {
    try { await sendForm("contact", { name: data.name, email: data.email || "", phone: data.phone, message: data.message,
      filed_in_salon_system: filed ? "YES (customer profile + Inbox)" : "NO - please add her by hand" }); } catch {}
  }

  $$('[data-form="contact"]').forEach(f => {
    const note = $(".note", f), sendBtn = $('button[type="submit"]', f);
    // the code row is added here so every page's form gets it without touching the page HTML
    const codeRow = document.createElement("div");
    codeRow.className = "row"; codeRow.hidden = true;
    codeRow.innerHTML = '<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code we texted you">';
    $(".actions", f).before(codeRow);
    let pending = null; // the message waiting for its code
    if (f.message) f.message.maxLength = 760; // the salon system takes up to 800 characters

    const done = async (data, token) => {
      let filed = false, reply = null;
      try { reply = await fileInSystem(data, token); filed = true; } catch {}
      await emailCopy(data, filed);
      note.textContent = filed ? "Thank you! Your message is with the salon. We've texted you our first answer."
                               : "Thank you! We'll get back to you soon.";
      f.reset(); codeRow.hidden = true; pending = null; sendBtn.textContent = "Send";
    };

    f.addEventListener("submit", async e => {
      e.preventDefault();
      sendBtn.disabled = true;
      try {
        if (pending) { // step 2: check the code
          const code = (f.code.value || "").trim();
          if (!/^\d{6}$/.test(code)) { note.textContent = "Please enter the 6-digit code we texted you."; return; }
          let r;
          try { r = await salonApi("/chat/verify-check", { body: { phone: pending.phoneDigits, code } }); }
          catch (ex) { note.textContent = (ex && ex.message && !/^HTTP/.test(ex.message)) ? ex.message : "That code didn't work. Please try again."; return; }
          saveToken(pending, r); await done(pending, r.token); return;
        }
        const data = Object.fromEntries(new FormData(f));
        if (!data.name || !data.phone || !data.message) { note.textContent = "Please fill in your name, phone and message."; return; }
        data.phoneDigits = cleanPhone(data.phone);
        if (data.phoneDigits.length !== 10) { note.textContent = "Please enter a 10-digit US mobile number."; return; }
        data.first = data.name.trim().split(/\s+/)[0];
        if (!SITE.live) { note.textContent = "Preview only: this message was not sent. On the live site it goes into the salon system."; return; }
        const token = tokenFor(data.phoneDigits);
        if (token) { await done(data, token); return; } // already confirmed this mobile in the last 24 h
        try {
          await salonApi("/chat/verify-start", { body: { phone: data.phoneDigits, first_name: data.first, website: null } });
        } catch (ex) {
          if (ex && ex.status === 400) { note.textContent = ex.message; return; }
          // salon system unreachable: email only, as before
          await emailCopy(data, false);
          note.textContent = "Thank you! We'll get back to you soon."; f.reset(); return;
        }
        pending = data; codeRow.hidden = false; f.code.value = ""; f.code.focus();
        sendBtn.textContent = "Confirm & send";
        note.textContent = `To make sure we reach you, we texted a 6-digit code to (${data.phoneDigits.slice(0,3)}) ${data.phoneDigits.slice(3,6)}-${data.phoneDigits.slice(6)}. Enter it above.`;
      } finally { sendBtn.disabled = false; }
    });
  });
  }
})();

// ---------- December Rina Special pop-up (Dec 11-31, 2026) ----------
// Shown once per visitor, a few seconds after the page opens. Stops by itself after Dec 31
// (New York time). Not shown on the special's own page or on the booking page.
// To remove after the sale: delete this block and the ".promo-pop" lines in css/site.css.
(function () {
  const ENDS = "2026-12-31";
  const KEY = "promo-dec-rina-2026";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  if (today > ENDS) return;
  const path = location.pathname.replace(/index\.html$/, "");
  if (/^\/(special\/?|book(\.html)?)$/.test(path)) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}
  setTimeout(() => {
    const box = document.createElement("div");
    box.className = "promo-pop";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "December Special on the Rina collection");
    box.innerHTML =
      '<div class="promo-card">' +
        '<button class="promo-x" type="button" aria-label="Close">&times;</button>' +
        '<a href="/special/" aria-label="December Special on the Rina collection: $300 off Rina Lace Top, Skin Top and Feather, $200 off Rina Custom, $700 off Rina Elite or $900 off each with a friend. Through December 31.">' +
          '<video src="/video/december-special.mp4" poster="/img/december-special-poster.jpg" width="576" height="1024" autoplay muted loop playsinline preload="auto"></video>' +
        '</a>' +
        '<div class="promo-btns">' +
          '<a class="btn" href="/special/">See the special</a>' +
          '<a class="btn btn-light" href="/book.html#consultation">Book a consultation</a>' +
        '</div>' +
      '</div>';
    const close = () => {
      box.remove();
      document.removeEventListener("keydown", onKey);
      try { localStorage.setItem(KEY, today); } catch (e) {}
    };
    const onKey = e => { if (e.key === "Escape") close(); };
    box.addEventListener("click", e => { if (e.target === box || e.target.closest(".promo-x")) close(); });
    box.querySelectorAll(".promo-btns a, .promo-card > a").forEach(a => a.addEventListener("click", () => {
      try { localStorage.setItem(KEY, today); } catch (e) {}
    }));
    document.addEventListener("keydown", onKey);
    document.body.appendChild(box);
    box.querySelector(".promo-x").focus();
  }, 2500);
})();
