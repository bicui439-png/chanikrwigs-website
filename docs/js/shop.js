// Website orders (shop page + /checkout/, and Tzipora's /web-orders/). window.SHOP_BASE = the shop page's folder
// ("shop-test/" on the test pages, "shop/" once the shop is live).
// Cart lives in the browser (localStorage). The server (functions/api/shop.js) prices every order
// from its own price list and charges the card through Sola; the browser's totals are only for display.
window.SHOP = window.SHOP || {
  // Sola iFields key: PUBLIC by design (it can only turn a card into a one-time token).
  // While the server has no SOLA_KEY it runs in TEST MODE: nothing is charged, orders are marked test.
  ifieldsKey: "ifields_chanikrwigsa562abd6de394155b5867f9533",
  ifieldsVersion: "3.5.2607.1401",
};

(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = c => "$" + (c / 100).toFixed(2);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const KEY = "ckw_cart";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
  const save = c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} count(); };
  const same = (a, b) => a.id === b.id && JSON.stringify(a.options || {}) === JSON.stringify(b.options || {});
  const count = () => {
    const n = load().reduce((n, l) => n + l.qty, 0);
    $$("[data-cart-count]").forEach(e => (e.textContent = n));
    $$("[data-cart-link]").forEach(a => a.classList.toggle("sc-empty", !n));   // the cart button shows once something is in it
  };
  const api = async (path, body) => {
    const r = await fetch("/api/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    let d = {}; try { d = await r.json(); } catch {}
    if (!r.ok && !d.error) d.error = "Something went wrong. Please try again, or order on WhatsApp.";
    return d;
  };
  const BASE = window.SHOP_BASE || "shop-test/";
  // photo gallery per product (window.SHOP_GALLERY from build.py): main photo + small thumbnails under it;
  // picking a size/colour shows that version (Wig Bag small/large, black/gray; lace band nude/brown)
  const GAL = window.SHOP_GALLERY || {}, GOPTS = window.SHOP_GALLERY_OPTS || {};
  const galFor = (id, opts) => { const g = GAL[id]; if (!g) return null; const k = (GOPTS[id] || []).map(o => (opts || {})[o]).join("|"); return g[k] || null; };
  const imgFor = (id, opts) => { const g = galFor(id, opts); return (g && g[0]) || `img/shop-${id}.webp`; };
  $$("article.sh-card").forEach(card => {
    const box = card.querySelector(".sc-add[data-id]"), main = card.querySelector("img");
    if (!box || !main || !GAL[box.dataset.id]) return;
    const id = box.dataset.id, name = (card.querySelector("h3") || {}).textContent || "";
    const strip = document.createElement("div"); strip.className = "sh-thumbs"; main.after(strip);
    const opts = () => { const o = {}; $$("select[data-opt]", box).forEach(s => (o[s.dataset.opt] = s.value)); return o; };
    // a gallery entry ending in .mp4 is a short silent video: plays in place of the photo, on a loop
    const vid = document.createElement("video"); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.setAttribute("playsinline", "");
    vid.className = "sh-vid"; vid.hidden = true; main.after(vid);
    const isVid = src => /\.mp4(\?|$)/.test(src), poster = src => src.replace(/\.mp4(\?|$)/, ".webp$1");
    const show = (src, alt) => {
      if (isVid(src)) { vid.poster = poster(src); vid.src = src; vid.hidden = false; main.hidden = true; vid.play().catch(() => {}); }
      else { vid.pause(); vid.hidden = true; main.hidden = false; main.src = src; main.alt = alt; }
      $$("button", strip).forEach(b => b.classList.toggle("on", b.dataset.src === src));
    };
    const draw = () => {
      const o = opts(), g = galFor(id, o) || [], alt = [name, ...Object.values(o)].join(", ");
      strip.innerHTML = g.length > 1 ? g.map((src, i) => `<button type="button" data-src="${esc(src)}" aria-label="${isVid(src) ? "Video" : "Photo " + (i + 1)} of ${g.length}"${isVid(src) ? ' class="v"' : ""}><img src="${esc(isVid(src) ? poster(src) : src)}" alt="" loading="lazy"></button>`).join("") : "";
      if (g[0]) show(g[0], alt);
      $$("button", strip).forEach(b => b.addEventListener("click", () => show(b.dataset.src, alt)));
    };
    $$("select[data-opt]", box).forEach(s => s.addEventListener("change", draw));
    draw();
  });
  const LIVE = BASE === "shop/";                       // the real /shop/ (not the hidden test copy)
  // live site while TEST_MODE is on: no card is taken; the order comes in and the salon calls her to pay
  const callToPay = d => LIVE && d && d.test;
  count();

  // ---------- shop page: Add to cart ----------
  $$("[data-add]").forEach(btn => btn.addEventListener("click", () => {
    const box = btn.closest(".sc-add"), options = {};
    $$("select[data-opt]", box).forEach(s => (options[s.dataset.opt] = s.value));
    const cart = load(), line = { id: box.dataset.id, options, qty: 1 };
    const hit = cart.find(l => same(l, line));
    if (hit) hit.qty = Math.min(10, hit.qty + 1); else cart.push(line);
    save(cart);
    const t = btn.textContent; btn.textContent = "Added ✓"; btn.classList.add("sc-added");
    setTimeout(() => { btn.textContent = t; btn.classList.remove("sc-added"); }, 1400);
  }));

  // ---------- checkout page ----------
  const co = $("[data-checkout]");
  if (co) checkoutPage(co);
  async function checkoutPage(co) {
    const form = $("[data-pay]", co), msg = $("[data-msg]", co), payBtn = $("[data-paybtn]", co);
    let cat = {};
    try { cat = await (await fetch("js/shop-catalog.json", { cache: "no-store" })).json(); } catch {}
    const v = n => (form.elements[n] ? form.elements[n].value.trim() : "");
    const fulfilment = () => form.querySelector("input[name=fulfilment]:checked").value;
    let quote = null, cardReady = false, card = null, cvvTok = "";   // card = checked card {cardRef, bin, masked}

    function drawLines() {
      const cart = load().filter(l => cat[l.id]);
      const box = $("[data-lines]", co);
      if (!cart.length) { box.innerHTML = `<p>Your cart is empty. <a href="${BASE}">Back to the shop</a></p>`; payBtn.disabled = true; $("[data-totals]", co).innerHTML = ""; return; }
      box.innerHTML = cart.map((l, i) => {
        const c = cat[l.id], opts = Object.entries(l.options || {}).map(([k, x]) => `${esc(k)}: ${esc(x)}`).join(" &middot; ");
        let unit = c.price;
        (c.options || []).forEach(o => { const ch = o.choices.find(x => x.label === (l.options || {})[o.name]); if (ch && ch.price != null) unit = ch.price; });
        return `<div class="sc-line"><img src="${esc(imgFor(l.id, l.options))}" alt="" onerror="this.style.visibility='hidden'">
          <div>${esc(c.name)}${opts ? `<small>${opts}</small>` : ""}
            <div class="sc-qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One less">&minus;</button>${l.qty}<button type="button" data-q="${i}" data-d="1" aria-label="One more">+</button>
            <button type="button" class="sc-rm" data-rm="${i}">Remove</button></div></div>
          <div>$${(unit * l.qty).toFixed(2)}</div></div>`;
      }).join("") + `<p><a href="${BASE}">&larr; Keep shopping</a></p>`;
      $$("[data-q]", box).forEach(b => b.addEventListener("click", () => {
        const c = load().filter(l => cat[l.id]), l = c[+b.dataset.q]; l.qty = Math.max(1, Math.min(10, l.qty + +b.dataset.d)); save(c); refresh();
      }));
      $$("[data-rm]", box).forEach(b => b.addEventListener("click", () => { const c = load().filter(l => cat[l.id]); c.splice(+b.dataset.rm, 1); save(c); refresh(); }));
    }

    let qTimer;
    async function getQuote() {
      const cart = load().filter(l => cat[l.id]);
      if (!cart.length) return;
      const d = await api("shop", { action: "quote", items: cart, fulfilment: fulfilment(), address: { street: v("street"), city: v("city"), state: v("state"), zip: v("zip") }, cardRef: card ? card.cardRef : undefined });
      if (d.ok && d.cardExpired) { forgetCard(); msg.textContent = "Please enter your card again."; }
      const t = $("[data-totals]", co);
      if (!d.ok) { t.innerHTML = ""; quote = null; msg.textContent = d.error || ""; payBtn.disabled = true; return; }
      quote = d; msg.textContent = "";
      t.innerHTML = `<div><span>Items</span><span>${money(d.subtotal)}</span></div>
        <div><span>${d.ship ? (d.shipping ? (d.shipReal ? "Shipping (USPS, from the salon)" : /^\d{5}$/.test(v("zip").trim()) ? "Shipping (items sent from the salon)" : "Shipping (enter your ZIP for the exact price)") : "Shipping, free") : "Pickup at the salon"}</span><span>${money(d.shipping)}</span></div>
        ${d.cardFee ? `<div><span>Card processing (${+(d.cardFeeRate * 100).toFixed(2)}%${card ? "" : ", credit cards only"})</span><span>${money(d.cardFee)}</span></div>` : ""}
        <div><span>Sales tax${d.taxRate ? " (NY " + (d.taxRate * 100).toFixed(3).replace(/0+$/, "") + "%)" : ""}</span><span>${money(d.tax)}</span></div>
        <div class="grand"><span>${card || d.creditTotal === d.debitTotal ? "Total" : "Total with a credit card"}</span><span>${money(d.total)}</span></div>
        ${!card && d.debitTotal < d.creditTotal ? `<div class="sc-debit"><span>Total with a debit card (no card fee)</span><span>${money(d.debitTotal)}</span></div>` : ""}
        ${card ? `<div class="sc-cardline"><span>${card.bin === "credit" ? "Credit" : card.bin === "debit" ? "Debit" : ""} card ${esc(card.masked.slice(-8))}${card.bin === "credit" ? "" : ": no card fee"} &middot; <a href="#" data-newcard>use a different card</a></span></div>` : ""}`;
      const nc = $("[data-newcard]", t);
      if (nc) nc.addEventListener("click", e => { e.preventDefault(); forgetCard(); refresh(); });
      if (d.captcha) human(d.captcha);
      if (callToPay(d)) {
        cardBox.innerHTML = '<p class="sc-testnote"><b>Online card payment is opening soon.</b> Place your order now and we\'ll call you to take payment, and we\'ll get it ready as soon as it\'s paid.</p>';
      }
      payBtn.textContent = callToPay(d) ? "Place order: " + money(d.total) : d.test ? "Place TEST order: " + money(d.total) : card ? "Pay " + money(d.total) : "Continue";
      payBtn.disabled = !(cardReady || d.test);
    }
    // Cloudflare Turnstile (bot check) - only when the server has it switched on (quote.captcha = site key)
    let tsToken = "", tsId = null, tsLoading = false;
    function human(sitekey) {
      if (tsId !== null || tsLoading) return;
      const go = () => { tsId = turnstile.render($("[data-turnstile]", co), { sitekey, theme: "light", callback: t => (tsToken = t), "expired-callback": () => (tsToken = ""), "error-callback": () => (tsToken = "") }); };
      if (window.turnstile) return go();
      tsLoading = true;
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true;
      sc.onload = () => { tsLoading = false; go(); };
      document.head.appendChild(sc);
    }
    const humanReset = () => { tsToken = ""; if (tsId !== null && window.turnstile) try { turnstile.reset(tsId); } catch {} };

    function forgetCard() {
      card = null; cvvTok = "";
      if (window.clearIfield) { try { clearIfield("card-number"); clearIfield("cvv"); } catch {} }
      const row = $(".sc-card-row", co); if (row) row.hidden = false;
    }
    function refresh() { drawLines(); clearTimeout(qTimer); qTimer = setTimeout(getQuote, 250); }

    $$("input[name=fulfilment]", form).forEach(r => r.addEventListener("change", () => { $("[data-ship]", form).hidden = fulfilment() !== "ship"; refresh(); }));
    form.elements.state.addEventListener("input", refresh);
    // real postage depends on the ZIP: ask again once a full 5-digit ZIP is typed
    form.elements.zip.addEventListener("input", () => { if (/^\d{5}$/.test(v("zip").trim())) refresh(); });

    // card fields (Sola iFields) or test-mode note
    const cardBox = $("[data-card]", co);
    if (SHOP.ifieldsKey) {
      const base = `https://cdn.cardknox.com/ifields/${SHOP.ifieldsVersion}/`;
      const y = new Date().getFullYear() % 100;
      cardBox.innerHTML = `<div class="sc-card-row">
        <iframe data-ifields-id="card-number" data-ifields-placeholder="Card number" src="${base}ifield.htm" title="Card number" scrolling="no"></iframe>
        <select name="expm" aria-label="Expiry month"><option value="">MM</option>${[...Array(12)].map((_, i) => `<option>${String(i + 1).padStart(2, "0")}</option>`).join("")}</select>
        <select name="expy" aria-label="Expiry year"><option value="">YY</option>${[...Array(12)].map((_, i) => `<option>${y + i}</option>`).join("")}</select>
        <iframe data-ifields-id="cvv" data-ifields-placeholder="CVV" src="${base}ifield.htm" title="CVV" scrolling="no"></iframe>
        <input name="billzip" inputmode="numeric" maxlength="5" placeholder="Card ZIP" aria-label="Billing ZIP code of the card" autocomplete="billing postal-code"></div>
        <input data-ifields-id="card-number-token" name="xCardNum" type="hidden"><input data-ifields-id="cvv-token" name="xCVV" type="hidden">`;
      const s = document.createElement("script");
      s.src = base + "ifields.min.js";
      s.onload = () => {
        try {
          setAccount(SHOP.ifieldsKey, "chanikrwigs.com", "1.0");
          const st = { border: "0", outline: "none", "font-size": "16px", padding: "0 12px", margin: "0", height: "44px", width: "100%", "box-sizing": "border-box", "font-family": "Helvetica Neue, Arial, sans-serif", "color": "#3B2E29" };
          setIfieldStyle("card-number", st); setIfieldStyle("cvv", st);
          if (window.enableAutoFormatting) enableAutoFormatting();
          cardReady = true; refresh();
        } catch (e) { if (!callToPay(quote)) msg.textContent = "Card payment isn't available right now. Please order on WhatsApp."; }
      };
      s.onerror = () => { if (!callToPay(quote)) msg.textContent = "Card payment isn't available right now. Please order on WhatsApp."; };
      document.head.appendChild(s);
    } else {
      cardBox.innerHTML = '<p class="sc-testnote"><b>TEST MODE:</b> card payments aren\'t switched on yet. Placing an order records a test order and charges nothing.</p>';
    }

    const tokens = () => new Promise((ok, bad) => getTokens(() => ok(), () => bad(new Error("card")), 30000));

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!quote) return;
      msg.textContent = "";
      const need = ["first", "last", "phone", "email"].concat(fulfilment() === "ship" ? ["street", "city", "state", "zip"] : []);
      const miss = need.find(n => !v(n));
      if (miss) { msg.textContent = "Please fill in all the details above."; form.elements[miss].focus(); return; }
      const body = {
        action: "pay", items: load().filter(l => cat[l.id]), fulfilment: fulfilment(), website: v("website"), note: v("note"),
        customer: { first: v("first"), last: v("last"), phone: v("phone"), email: v("email") },
        address: { street: v("street"), street2: v("street2"), city: v("city"), state: v("state"), zip: v("zip") },
        expectedTotal: quote.total, turnstile: tsToken,
      };
      payBtn.disabled = true; const label = payBtn.textContent; payBtn.textContent = "Processing…";
      try {
        if (!quote.test && !card) {
          // step 1: check the card (nothing is charged) - Sola says credit or debit, then she sees her exact total
          if (!v("expm") || !v("expy")) throw new Error("Please choose the card's expiry month and year.");
          if (!/^\d{5}$/.test(v("billzip"))) throw new Error("Please enter the 5-digit ZIP code of your card's billing address.");
          payBtn.textContent = "Checking card…";
          await tokens().catch(() => { throw new Error("Please check the card number and CVV."); });
          const c = await api("shop", { action: "card", card: { num: v("xCardNum"), exp: v("expm") + v("expy"), zip: v("billzip") } });
          if (!c.ok) throw new Error(c.error);
          card = c; cvvTok = v("xCVV");
          const row = $(".sc-card-row", co); if (row) row.hidden = true;
          await getQuote();
          msg.textContent = "";
          payBtn.disabled = false;
          return;
        }
        if (!quote.test) { body.cardRef = card.cardRef; body.cvv = cvvTok; }
        const d = await api("shop", body);
        if (!d.ok) { if (d.cardAgain) forgetCard(); throw new Error(d.error); }
        done(d, body);
      } catch (err) {
        msg.textContent = err.message || "Something went wrong.";
        humanReset();
        if (!card && SHOP.ifieldsKey && window.clearIfield) { try { clearIfield("cvv"); } catch {} }
        payBtn.disabled = false; getQuote();
      }
    });

    function done(d, body) {
      save([]);
      form.hidden = true; $("[data-lines]", co).closest(".sc-box").hidden = true;
      const box = $("[data-done]", co); box.hidden = false;
      box.innerHTML = `<h2>${callToPay(d) ? "Thank you! We got your order." : d.test ? "Test order recorded" : "Thank you! Your order is placed."}</h2>
        <p>Order number <b>${esc(d.orderId)}</b> &middot; ${callToPay(d) ? "we'll call you to take payment (" + money(d.total) + ")" : d.test ? "nothing was charged" : "paid " + money(d.total)}</p>
        <p>${body.fulfilment === "ship" ? "We'll send it to you and text you when it's on its way." : "We'll text you when it's ready to pick up at 1474 60th St, Brooklyn."}
        Questions? <a href="https://wa.me/17186766003" target="_blank" rel="noopener">WhatsApp us</a> or call 718-676-6003.</p>
        <p><a class="btn" href="${BASE}">Back to the shop</a></p>`;
      // email heads-up to the salon (no Amazon links in it; the full order is on the Website orders page)
      if (window.SITE && SITE.live && SITE.formKey) {
        fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: SITE.formKey, subject: `${callToPay(d) ? "CALL TO TAKE PAYMENT: " : d.test ? "[TEST] " : ""}New website order ${d.orderId} - ${money(d.total)}`,
            from_name: "chanikrwigs.com", form: "web-order", order: d.orderId, total: money(d.total), customer: `${body.customer.first} ${body.customer.last}`,
            phone: body.customer.phone, email: body.customer.email, delivery: d.shipTo, items: d.summary,
            details: "Full order (address + what to order on Amazon): https://chanikrwigs.com/web-orders/" }) }).catch(() => {});
      }
      scrollTo({ top: 0, behavior: "smooth" });
    }
    refresh();
  }

  // ---------- Website orders page (Tzipora) ----------
  const pinForm = $("[data-pin]");
  if (pinForm) {
    const list = $("[data-orders]"), m = $("[data-msg]", pinForm);
    let pin = sessionStorage.getItem("wo_pin") || "";
    const STATUS = [["new", "New"], ["ordered", "Ordered on Amazon"], ["ready", "Ready for pickup"], ["shipped", "Shipped"], ["done", "Picked up / delivered"]];
    function sysLine(o, on) {
      const s = o.system || {};
      if (o.test || s.status === "test") return "Test order &ndash; not sent to the salon system.";
      if (s.status === "sent") return `<b>In the salon system</b> &middot; invoice ${esc(s.invoice)}`;
      const why = s.status === "failed" ? `Not in the salon system yet (${esc(s.error || "error")}).` : "Not in the salon system yet &ndash; enter it in the POS by hand.";
      return why + (on ? ` <button type="button" data-resend="${esc(o.key)}">Send to the system</button>` : "");
    }
    async function show() {
      const d = await api("orders", { pin, action: "list" });
      if (!d.ok) { m.textContent = d.error; pinForm.hidden = false; return; }
      sessionStorage.setItem("wo_pin", pin); pinForm.hidden = true;
      const staff = $("[data-staff]"); if (staff) staff.hidden = false;
      api("orders", { pin, action: "health" }).then(h => {
        const el = $("[data-health]"); if (!el || !h.ok) return;
        const y = (ok, t) => `<span class="${ok ? "hk-ok" : "hk-no"}">${ok ? "✓" : "✗"} ${t}</span>`;
        el.innerHTML = [y(h.sola === "ok", "Sola key" + (h.sola === "ok" ? "" : " (" + esc(h.sola) + ")")), y(h.hookPin, "Sola webhook PIN"),
          y(!h.testMode, h.testMode ? "Test mode (no cards charged)" : "Live card payments"), y(h.system, "Salon system link")].join(" ");
      });
      list.innerHTML = d.orders.length ? d.orders.map(o => `<section class="sc-box wo-order">
        <h3><span>${esc(o.id)} &middot; ${esc(new Date(o.created).toLocaleString("en-US"))}</span><span>${money(o.total)} ${o.test ? '<span class="wo-tag test">test</span>' : ""}</span></h3>
        <p><b>${esc(o.customer.first)} ${esc(o.customer.last)}</b> &middot; <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a> &middot; ${esc(o.customer.email)}</p>
        <p>${o.fulfilment === "ship" ? `Ship to: ${esc(o.address.street)}${o.address.street2 ? ", " + esc(o.address.street2) : ""}, ${esc(o.address.city)}, ${esc(o.address.state)} ${esc(o.address.zip)}` : "Pickup at the salon"}</p>
        ${o.note ? `<p>Note: ${esc(o.note)}</p>` : ""}
        <table>${o.lines.map(l => `<tr><td>${l.qty} &times; ${esc(l.name)}${Object.keys(l.options || {}).length ? " (" + Object.entries(l.options).map(([k, x]) => esc(k) + ": " + esc(x)).join(", ") + ")" : ""}</td>
          <td>${money(l.total)}</td><td><span class="wo-tag ${l.source}">${l.source === "amazon" ? "Amazon" : "from salon"}</span>
          ${l.amazon ? ` <a href="${esc(l.amazon)}" target="_blank" rel="noopener">Order on Amazon</a>` : ""}</td></tr>`).join("")}
          <tr><td>Shipping ${money(o.shipping)}${o.cardFee ? " &middot; Card fee " + money(o.cardFee) : ""} &middot; Tax ${money(o.tax)}</td><td><b>${money(o.total)}</b></td><td>${o.payment ? (o.payment.bin && o.payment.bin !== "unknown" ? esc(o.payment.bin) + " " : "") + "card " + esc(o.payment.card) + " &middot; Sola ref " + esc(o.payment.ref) : ""}</td></tr></table>
        ${o.solaAmountMismatch ? `<p class="wo-warn"><b>Check this order:</b> Sola reported ${money(o.solaAmountMismatch.sola)}, the order says ${money(o.solaAmountMismatch.ours)}.</p>` : ""}
        <p class="wo-sys">${sysLine(o, d.system)}</p>
        <div class="wo-actions">${STATUS.map(([k, label]) => `<button type="button" data-k="${esc(o.key)}" data-s="${k}" class="${o.status === k ? "on" : ""}">${label}</button>`).join("")}</div>
      </section>`).join("") : "<p>No website orders yet.</p>";
      $$("[data-resend]", list).forEach(b => b.addEventListener("click", async () => {
        b.disabled = true; b.textContent = "Sending…";
        const r = await api("orders", { pin, action: "resend", key: b.dataset.resend });
        if (r.ok) show(); else { b.textContent = "Not sent: " + (r.error || "try again"); b.disabled = false; }
      }));
      $$("[data-s]", list).forEach(b => b.addEventListener("click", async () => {
        const r = await api("orders", { pin, action: "status", key: b.dataset.k, status: b.dataset.s });
        if (r.ok) show(); else b.textContent = r.error;
      }));
    }
    // tabs: Shop orders / Make a pay link / Card payments
    $$("[data-tab]").forEach(t => t.addEventListener("click", () => {
      $$("[data-tab]").forEach(x => x.classList.toggle("on", x === t));
      $$("[data-panel]").forEach(p => (p.hidden = p.dataset.panel !== t.dataset.tab));
      if (t.dataset.tab === "payments") payments();
    }));
    const lf = $("[data-linkform]");
    if (lf) lf.addEventListener("submit", async e => {
      e.preventDefault();
      const f = n => lf.elements[n].value.trim(), lm = $("[data-msg]", lf), out = $("[data-linkout]", lf);
      lm.textContent = ""; out.innerHTML = "";
      const r = await api("orders", { pin, action: "link", name: f("name"), phone: f("phone"), amount: f("amount"), for: f("for"), invoice: f("invoice") });
      if (!r.ok) { lm.textContent = r.error; return; }
      const text = `Hi ${f("name").split(" ")[0]}, here is your secure link to pay Chani Kramer Wigs for ${f("for")}: ${r.url}`;
      out.innerHTML = `<p class="wo-url">${esc(r.url)}</p><textarea rows="3" readonly>${esc(text)}</textarea>
        <p><button type="button" class="btn" data-copy>Copy message</button> <a href="${esc(r.url)}" target="_blank" rel="noopener">Open the pay page</a></p>`;
      $("[data-copy]", out).addEventListener("click", async ev => {
        try { await navigator.clipboard.writeText(text); ev.target.textContent = "Copied ✓"; } catch { $("textarea", out).select(); }
      });
    });
    async function payments() {
      const box = $("[data-payments]"); if (!box) return;
      box.innerHTML = "<p>Loading…</p>";
      const d = await api("orders", { pin, action: "payments" });
      if (!d.ok) { box.innerHTML = `<p>${esc(d.error)}</p>`; return; }
      const sysP = p => {
        const s = p.system || {};
        if (p.test || s.status === "test") return "Test &ndash; not sent to the system";
        if (s.status === "sent") return "<b>In the salon system</b>" + (s.invoice ? " &middot; " + esc(s.invoice) : "");
        return (s.status === "failed" ? "Not in the system (" + esc(s.error) + ")" : "Not in the system yet &ndash; enter it in the POS")
          + (d.system ? ` <button type="button" data-presend="${esc(p.key)}">Send to the system</button>` : "");
      };
      const rows = d.payments.map(p => p.kind === "paylink"
        ? `<tr><td>${esc(new Date(p.when).toLocaleString("en-US"))}</td><td><b>${esc(p.name)}</b><br>${esc(p.for)}${p.invoice ? " &middot; " + esc(p.invoice) : ""}</td>
            <td>${money(p.amount)}${p.cardFee ? "<br><small>+ fee " + money(p.cardFee) + "</small>" : ""}${p.solaAmountMismatch ? '<br><b class="wo-warn">Sola: ' + money(p.solaAmountMismatch.sola) + "</b>" : ""}</td><td>Pay link ${p.test ? '<span class="wo-tag test">test</span>' : ""}${p.payment ? "<br><small>" + esc(p.payment.card) + " &middot; ref " + esc(p.payment.ref) + "</small>" : ""}</td><td>${sysP(p)}</td></tr>`
        : `<tr><td>${esc(new Date(p.when).toLocaleString("en-US"))}</td><td><b>${esc(p.xName || [p.xBillFirstName, p.xBillLastName].filter(Boolean).join(" ") || "-")}</b><br>${esc(p.xDescription || p.xInvoice || "")}</td>
            <td>${esc(p.xAuthAmount || p.xAmount || "")}</td><td>${esc(p.xCommand || "")} &middot; ${esc(p.xResponseResult || p.xGatewayResult || p.xStatus || "")}${p.xEntryMethod ? " &middot; " + esc(p.xEntryMethod) : ""}<br><small>${esc(p.xMaskedAccountNum || p.xMaskedCardNumber || (p.xCardLastFour ? "…" + p.xCardLastFour : ""))} &middot; ref ${esc(p.xRefNum)}</small></td><td>From Sola${p.xSoftwareName ? " (" + esc(p.xSoftwareName) + ")" : ""}</td></tr>`).join("");
      box.innerHTML = `${d.hook ? "" : '<p class="wo-note">Sola\'s webhook isn\'t switched on yet, so only pay-link payments show here.</p>'}
        ${rows ? `<table class="wo-pay"><tr><th>When</th><th>Who / for</th><th>Amount</th><th>How</th><th>Salon system</th></tr>${rows}</table>` : "<p>No card payments yet.</p>"}`;
      $$("[data-presend]", box).forEach(b => b.addEventListener("click", async () => {
        b.disabled = true; b.textContent = "Sending…";
        const r = await api("orders", { pin, action: "payresend", key: b.dataset.presend });
        if (r.ok) payments(); else { b.textContent = "Not sent: " + (r.error || "try again"); b.disabled = false; }
      }));
    }
    pinForm.addEventListener("submit", e => { e.preventDefault(); pin = pinForm.elements.pin.value; m.textContent = ""; show(); });
    if (pin) show();
  }
})();
