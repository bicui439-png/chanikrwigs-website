// POST /api/pay - the "Pay online" page (/pay/?l=...). A customer pays a fixed amount the salon sent her.
//   {action:"check", link}                         -> who / how much / card fee / already paid?
//   {action:"card", link, card:{num,exp,zip}}       -> saves the card at Sola (no charge): credit or debit -> {cardRef, bin}
//   {action:"pay", link, cardRef, cvv, email, turnstile}   -> 3% card fee only if it's a credit card
// Uses the same Cloudflare settings as the shop: SOLA_KEY, TEST_MODE, ORDERS (KV), TURNSTILE_SITEKEY/_SECRET,
// plus SYSTEM_PAYMENT_URL + WEBSITE_ORDER_KEY to put the payment into the salon system.
import { SETTINGS } from "../_catalog.js";
import { readLink, solaCharge, sendPayment, clean, revTime, checkCard, readCard, dropCard, feeApplies, chargeId, lockCharge, isDuplicate, ALREADY } from "../_pay.js";

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fee = a => Math.round(a * (SETTINGS.cardFee || 0));

async function humanCheck(env, token, ip) {
  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITEKEY) return true;
  if (!token) return false;
  const f = new FormData();
  f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(token).slice(0, 2048));
  if (ip) f.append("remoteip", ip);
  try { return !!(await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f })).json()).success; }
  catch { return false; }
}

async function tooMany(env, ip) {
  if (!env.ORDERS || !ip) return false;
  const k = "rl:" + ip, n = +(await env.ORDERS.get(k)) || 0;
  if (n >= 6) return true;
  await env.ORDERS.put(k, String(n + 1), { expirationTtl: 1800 });
  return false;
}

export async function onRequestPost({ request, env, waitUntil }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Bad request." }, 400); }
  const test = !env.SOLA_KEY || env.TEST_MODE === "1";
  const l = await readLink(env, body.link);
  if (!l) return json({ ok: false, error: "This payment link isn't valid. Please ask the salon for a new one." }, 400);
  if (l.expired) return json({ ok: false, error: "This payment link has expired. Please ask the salon for a new one." }, 410);
  const paidKey = "paidlink:" + l.sig;
  const paid = env.ORDERS ? await env.ORDERS.get(paidKey) : null;
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (body.action === "card") {
    if (test) return json({ ok: false, error: "Card payments aren't switched on yet." }, 503);
    if (paid) return json({ ok: false, error: "This link was already paid. Thank you!" }, 409);
    const c = await checkCard(env, body.card, ip);
    if (c.error) return json({ ok: false, error: c.error }, 400);
    const f = feeApplies(c.bin) ? fee(l.a) : 0;
    return json({ ok: true, cardRef: c.ref, bin: c.bin, masked: c.masked, type: c.type, amount: l.a, cardFee: f, total: l.a + f });
  }
  const card = !test && body.cardRef ? await readCard(env, body.cardRef) : null;
  const f = card && !feeApplies(card.bin) ? 0 : fee(l.a);       // no card checked yet = the credit-card price
  const t = { amount: l.a, cardFee: f, total: l.a + f, cardFeeRate: SETTINGS.cardFee || 0, debitTotal: l.a };

  if (body.action === "check") {
    const captcha = env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY ? env.TURNSTILE_SITEKEY : null;
    return json({ ok: true, test, captcha, name: l.n, for: l.f, invoice: l.i || "", paid: !!paid, ...t });
  }
  if (body.action !== "pay") return json({ ok: false, error: "Bad request." }, 400);
  if (paid) return json({ ok: false, error: "This link was already paid. Thank you!" }, 409);
  if (await tooMany(env, ip)) return json({ ok: false, error: "Too many tries. Please wait a while, or call the salon at 718-676-6003." }, 429);
  if (!(await humanCheck(env, body.turnstile, ip))) return json({ ok: false, error: "Please complete the quick security check above the Pay button and try again." }, 403);
  const email = clean(body.email, 120);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ ok: false, error: "Please check the email address." }, 400);

  const id = card ? chargeId("P", body.cardRef)                 // same checked card = same number at Sola (no double charge)
    : "P" + new Date(Date.now() - 5 * 3600e3).toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  let payment = null;
  if (!test) {
    if (!card) return json({ ok: false, error: "Please enter your card again.", cardAgain: true }, 400);
    if (!body.cvv) return json({ ok: false, error: "Please enter the card's CVV.", cardAgain: true }, 400);
    if (body.expectedTotal != null && body.expectedTotal !== t.total) return json({ ok: false, error: "The total changed. Please check it and try again.", cardAgain: true }, 409);
    if (env.ORDERS) {                                            // one payment at a time per link (stops a double tap paying twice)
      if (await env.ORDERS.get("paying:" + l.sig)) return json({ ok: false, error: "This payment is already being processed. Please wait a minute and refresh." }, 409);
      await env.ORDERS.put("paying:" + l.sig, "1", { expirationTtl: 120 });
    }
    if (!(await lockCharge(env, body.cardRef))) return json({ ok: false, error: ALREADY, already: true }, 409);
    const [first, ...rest] = String(l.n || "").split(" ");
    let r;
    try {
      r = await solaCharge(env, {
        xAmount: (t.total / 100).toFixed(2), xToken: card.token, xCVV: body.cvv, xBillZip: card.zip,
        xInvoice: l.i || id, xDescription: clean("Pay link " + id + ": " + l.f, 250), xOrderID: id, xAllowDuplicate: "False",
        xBillFirstName: first || undefined, xBillLastName: rest.join(" ") || undefined, xBillPhone: l.p || undefined,
        xEmail: email || undefined, xIP: ip || undefined, xCustom01: "paylink", xCustom02: id,
      });
    } catch { return json({ ok: false, error: "We couldn't reach the card processor. You were not charged. Please try again." }, 502); }
    await dropCard(env, body.cardRef);                           // one card check = one try
    if (r.xResult !== "A" && isDuplicate(r)) return json({ ok: false, error: ALREADY, already: true }, 409);
    if (r.xResult !== "A") { if (env.ORDERS) await env.ORDERS.delete("paying:" + l.sig); return json({ ok: false, cardAgain: true, error: r.xResult === "D" ? "The card was declined: " + (r.xError || "please try another card.") : (r.xError || "The payment didn't go through. You were not charged.") }, 402); }
    payment = { ref: r.xRefNum, auth: r.xAuthCode, card: r.xMaskedCardNumber || card.masked, type: r.xCardType || card.type, bin: card.bin };
  } else if (body.card) {
    return json({ ok: false, error: "Card payments aren't switched on yet." }, 503);
  }

  const p = { id, kind: "paylink", created: new Date().toISOString(), test, name: l.n, phone: l.p, email, for: l.f, invoice: l.i || "",
    amount: t.amount, cardFee: t.cardFee, total: t.total, payment, link: l.sig };
  if (env.ORDERS) {
    const key = "pay:" + revTime() + ":" + id;
    try {
      await env.ORDERS.put(key, JSON.stringify(p));
      await env.ORDERS.put(paidKey, key, { expirationTtl: 90 * 86400 });
      if (payment) await env.ORDERS.put("ref:" + payment.ref, key, { expirationTtl: 400 * 86400 });
      if (!test) {
        const job = sendPayment(env, p).then(n => env.ORDERS.put(key, JSON.stringify(n))).catch(() => {});
        if (waitUntil) waitUntil(job); else await job;
      }
    } catch {}
  }
  return json({ ok: true, id, test, total: t.total, name: l.n, for: l.f });
}
