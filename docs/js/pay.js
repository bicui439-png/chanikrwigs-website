// "Pay online" page (/pay/?l=...). The link is signed by the salon; the server checks it and charges the card through Sola.
(function () {
  const IFIELDS_KEY = "ifields_chanikrwigsa562abd6de394155b5867f9533", IFIELDS_VER = "3.5.2607.1401";   // public by design
  const $ = (s, r = document) => r.querySelector(s);
  const money = c => "$" + (c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const box = $("[data-paypage]");
  if (!box) return;
  const link = new URLSearchParams(location.search).get("l") || "";
  const api = async body => {
    const r = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link, ...body }) });
    let d = {}; try { d = await r.json(); } catch {}
    if (!r.ok && !d.error) d.error = "Something went wrong. Please try again, or call the salon at 718-676-6003.";
    return d;
  };
  const say = html => (box.innerHTML = html);

  (async () => {
    if (!link) return say("<p>This page needs the payment link the salon sent you. Questions? Call 718-676-6003.</p>");
    const d = await api({ action: "check" });
    if (!d.ok) return say(`<p>${esc(d.error)}</p>`);
    if (d.paid) return say(`<h2>Already paid. Thank you!</h2><p>This payment (${esc(d.for)}) is already done.</p>`);
    say(`${d.test ? '<div class="sc-test">TEST: nothing will be charged</div>' : ""}
      <p class="pay-hi">Hi ${esc(d.name)},</p>
      <div class="sc-totals" data-paytotals></div>
      <form data-payform novalidate>
        <label>Email for your receipt (optional)<input name="email" type="email" autocomplete="email"></label>
        <div data-card></div>
        <div class="sc-human" data-turnstile></div>
        <p class="sc-msg" data-msg role="alert"></p>
        <button class="btn big sc-paybtn" data-paybtn disabled>${d.test ? "Place TEST payment" : "Continue"}</button>
        <p class="sc-fine">Secure card payment by Sola. Your card number goes straight to the card processor. The salon never sees it.</p>
      </form>`);
    const form = $("[data-payform]"), msg = $("[data-msg]"), btn = $("[data-paybtn]");
    let ready = d.test, tsToken = "", tsId = null, card = null, cvvTok = "";
    // totals: before the card is checked, both prices (3% card fee on credit cards only); after, the one for her card
    function totals(t) {
      $("[data-paytotals]").innerHTML = `<div><span>${esc(d.for)}${d.invoice ? " &middot; " + esc(d.invoice) : ""}</span><span>${money(d.amount)}</span></div>
        ${t.cardFee ? `<div><span>Card processing (${+(d.cardFeeRate * 100).toFixed(2)}%${card ? "" : ", credit cards only"})</span><span>${money(t.cardFee)}</span></div>` : ""}
        <div class="grand"><span>${card || !d.cardFee ? "Total" : "Total with a credit card"}</span><span>${money(t.total)}</span></div>
        ${!card && d.cardFee ? `<div class="sc-debit"><span>Total with a debit card (no card fee)</span><span>${money(d.amount)}</span></div>` : ""}
        ${card ? `<div class="sc-cardline"><span>${card.bin === "credit" ? "Credit" : card.bin === "debit" ? "Debit" : ""} card ${esc(String(card.masked).slice(-8))}${card.bin === "credit" ? "" : ": no card fee"} &middot; <a href="#" data-newcard>use a different card</a></span></div>` : ""}`;
      const nc = $("[data-newcard]"); if (nc) nc.addEventListener("click", e => { e.preventDefault(); forget(); });
      btn.textContent = d.test ? "Place TEST payment" : card ? "Pay " + money(t.total) : "Continue";
    }
    function forget() {
      card = null; cvvTok = "";
      if (window.clearIfield) try { clearIfield("card-number"); clearIfield("cvv"); } catch {}
      const row = $(".sc-card-row"); if (row) row.hidden = false;
      totals(d);
    }
    totals(d);

    if (d.captcha) {
      const sc = document.createElement("script");
      sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async = true;
      sc.onload = () => { tsId = turnstile.render($("[data-turnstile]"), { sitekey: d.captcha, theme: "light", callback: t => (tsToken = t), "expired-callback": () => (tsToken = "") }); };
      document.head.appendChild(sc);
    }
    if (!d.test) {
      const base = `https://cdn.cardknox.com/ifields/${IFIELDS_VER}/`, y = new Date().getFullYear() % 100;
      $("[data-card]").innerHTML = `<div class="sc-card-row">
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
          setAccount(IFIELDS_KEY, "chanikrwigs.com", "1.0");
          const st = { border: "0", outline: "none", "font-size": "16px", padding: "0 12px", margin: "0", height: "44px", width: "100%", "box-sizing": "border-box", "font-family": "Helvetica Neue, Arial, sans-serif", "color": "#3B2E29" };
          setIfieldStyle("card-number", st); setIfieldStyle("cvv", st);
          if (window.enableAutoFormatting) enableAutoFormatting();
          ready = true; btn.disabled = false;
        } catch { msg.textContent = "Card payment isn't available right now. Please call the salon at 718-676-6003."; }
      };
      s.onerror = () => (msg.textContent = "Card payment isn't available right now. Please call the salon at 718-676-6003.");
      document.head.appendChild(s);
    } else btn.disabled = false;

    const v = n => (form.elements[n] ? form.elements[n].value.trim() : "");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!ready) return;
      msg.textContent = ""; btn.disabled = true; btn.textContent = "Processing…";
      try {
        if (!d.test && !card) {
          // step 1: check the card (nothing is charged); Sola says credit or debit, then she sees her exact total
          if (!v("expm") || !v("expy")) throw new Error("Please choose the card's expiry month and year.");
          if (!/^\d{5}$/.test(v("billzip"))) throw new Error("Please enter the 5-digit ZIP code of your card's billing address.");
          btn.textContent = "Checking card…";
          await new Promise((ok, bad) => getTokens(() => ok(), () => bad(), 30000)).catch(() => { throw new Error("Please check the card number and CVV."); });
          const c = await api({ action: "card", card: { num: v("xCardNum"), exp: v("expm") + v("expy"), zip: v("billzip") } });
          if (!c.ok) throw new Error(c.error);
          card = c; cvvTok = v("xCVV");
          const row = $(".sc-card-row"); if (row) row.hidden = true;
          totals(c); btn.disabled = false;
          return;
        }
        const body = { action: "pay", email: v("email"), turnstile: tsToken };
        if (!d.test) { body.cardRef = card.cardRef; body.cvv = cvvTok; body.expectedTotal = card.total; }
        const r = await api(body);
        if (!r.ok) { if (r.cardAgain) forget(); throw new Error(r.error); }
        say(`<h2>${r.test ? "Test payment recorded" : "Thank you! Payment received."}</h2>
          <p>${esc(r.for)} &middot; ${r.test ? "nothing was charged" : "paid " + money(r.total)}</p>
          <p>Confirmation number <b>${esc(r.id)}</b>. Questions? Call 718-676-6003.</p>`);
        scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        msg.textContent = err.message || "Something went wrong.";
        tsToken = ""; if (tsId !== null && window.turnstile) try { turnstile.reset(tsId); } catch {}
        if (!card && window.clearIfield) try { clearIfield("cvv"); } catch {}
        totals(card || d); btn.disabled = false;
      }
    });
  })();
})();
