// Shared helpers for "Pay online" links and card payments that are not shop orders.
//
// A pay link carries who pays, how much and what for, signed so nobody can change the amount:
//   https://chanikrwigs.com/pay/?l=<data>.<signature>
// Signing key: LINK_SECRET if set, else SOLA_KEY (both are server-side secrets; the key never leaves Cloudflare).
// The salon system gets each paid link through SYSTEM_PAYMENT_URL (+ WEBSITE_ORDER_KEY), see sendPayment().

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
const utf8b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const LINK_DAYS = 30;
export const linkKey = env => env.LINK_SECRET || env.SOLA_KEY || "";

async function hmac(key, data) {
  const k = await crypto.subtle.importKey("raw", enc.encode("paylink:" + key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(data))).slice(0, 24);
}

// link = {n: name, p: phone, a: amount in cents, f: what it's for, i: salon invoice number (optional), t: created (ms)}
export async function makeLink(env, link) {
  const data = utf8b64u(JSON.stringify(link));
  return data + "." + (await hmac(linkKey(env), data));
}

export async function readLink(env, token) {
  const [data, sig] = String(token || "").split(".");
  if (!data || !sig || !linkKey(env)) return null;
  if ((await hmac(linkKey(env), data)) !== sig) return null;
  let l; try { l = JSON.parse(unb64u(data)); } catch { return null; }
  if (!(l.a > 0) || Date.now() - l.t > LINK_DAYS * 864e5) return { ...l, sig, expired: true };
  return { ...l, sig };
}

export const clean = (s, n = 120) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);

// One card sale through Sola (same gateway as the shop). Returns Sola's answer.
export async function solaCharge(env, req) {
  const body = { xKey: env.SOLA_KEY, xVersion: "5.0.0", xSoftwareName: "chanikrwigs.com", xSoftwareVersion: "1.0", xCommand: "cc:sale", ...req };
  let last;
  for (const host of ["x1", "x2"]) {                     // x2 is Sola's backup gateway
    try {
      const r = await fetch(`https://${host}.cardknox.com/gatewayjson`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      return await r.json();
    } catch (e) { last = e; }
  }
  throw last;
}

// ---- Credit or debit? (Sola, Dec 23-24) ----
// Step 1 "card": cc:save turns the iFields card-number token into a Sola token WITHOUT charging anything, and (once Sola
// switches the setting on for merchant 67097) says xBinType CREDIT or DEBIT. The 3% card fee is added for CREDIT only.
// Unknown type (setting not on yet, or not returned) = no fee, so a debit card is never charged a fee.
// The Sola token stays on the server (KV "cardtok:<ref>", 30 min); the browser only gets a random reference.
// Step 2 "pay": cc:sale with that token + the CVV token, for the total the customer saw.
const CARD_MIN = 30;
// NOT "card:" - that prefix holds the Sola webhook payments, which the staff page lists and sends to the browser.
const CARD_PREFIX = "cardtok:";
const binOf = r => { const b = String((r && r.xBinType) || "").toUpperCase(); return b === "CREDIT" ? "credit" : b === "DEBIT" ? "debit" : "unknown"; };
export const feeApplies = bin => bin === "credit";

export async function checkCard(env, card, ip) {
  const c = card || {};
  if (!c.num || !/^\d{4}$/.test(c.exp || "")) return { error: "Please enter your card number and expiry date." };
  if (!/^\d{5}$/.test(c.zip || "")) return { error: "Please enter the 5-digit ZIP code of your card's billing address." };
  if (env.ORDERS && ip) {                                    // max 8 card checks per 30 minutes per visitor
    const k = "rlc:" + ip, n = +(await env.ORDERS.get(k)) || 0;
    if (n >= 8) return { error: "Too many tries. Please wait a while, or call the salon at 718-676-6003." };
    await env.ORDERS.put(k, String(n + 1), { expirationTtl: 1800 });
  }
  let r;
  try { r = await solaCharge(env, { xCommand: "cc:save", xCardNum: c.num, xExp: c.exp, xZip: c.zip, xIP: ip || undefined }); }
  catch { return { error: "We couldn't reach the card processor. Nothing was charged. Please try again." }; }
  if (r.xResult !== "A" || !r.xToken) return { error: r.xError ? "Please check the card: " + r.xError : "Please check the card number and expiry date." };
  const ref = crypto.randomUUID().replace(/-/g, "");
  const saved = { token: r.xToken, bin: binOf(r), masked: r.xMaskedCardNumber || "", type: r.xCardType || "", zip: c.zip, at: Date.now() };
  if (!env.ORDERS) return { error: "Card payment isn't available right now. Please call the salon at 718-676-6003." };
  await env.ORDERS.put(CARD_PREFIX + ref, JSON.stringify(saved), { expirationTtl: CARD_MIN * 60 });
  return { ref, bin: saved.bin, masked: saved.masked, type: saved.type };
}

export async function readCard(env, ref) {
  if (!env.ORDERS || !/^[a-f0-9]{32}$/.test(String(ref || ""))) return null;
  try { const s = await env.ORDERS.get(CARD_PREFIX + ref); return s ? JSON.parse(s) : null; } catch { return null; }
}
export const dropCard = (env, ref) => env.ORDERS ? env.ORDERS.delete(CARD_PREFIX + ref).catch(() => {}) : null;

// ---- No double charge (security audit #6, Dec 26) ----
// 1) The order / payment number comes FROM the card check, not a new random number per click. Two "Pay" requests for the
//    same checked card reach Sola with the same number, card and amount, and Sola rejects the second one: by default Sola
//    "rejects duplicate transactions within 10 minutes" (we also send xAllowDuplicate=False so it can't be switched off).
// 2) A server-side lock per checked card stops the second request before it even reaches Sola (best effort: Cloudflare KV
//    can be a few seconds behind between locations, which is why 1) is the real guarantee).
export function chargeId(prefix, cardRef) {
  const ymd = new Date(Date.now() - 5 * 3600e3).toISOString().slice(2, 10).replace(/-/g, "");   // New York-ish date
  return prefix + ymd + "-" + String(cardRef).slice(0, 8).toUpperCase();
}
export async function lockCharge(env, cardRef) {
  if (!env.ORDERS) return true;
  const k = "charging:" + cardRef;
  if (await env.ORDERS.get(k)) return false;
  await env.ORDERS.put(k, "1", { expirationTtl: 600 });
  return true;
}
export const isDuplicate = r => /duplicate/i.test(String((r && (r.xError || r.xStatus)) || ""));
export const ALREADY = "This payment is already being processed. Please check your texts and email for a receipt before trying again, or call the salon at 718-676-6003.";

// Hands one paid link to the salon system (Ofir's route). Never throws; returns the payment with a fresh `system` field.
export async function sendPayment(env, p) {
  if (p.test) return { ...p, system: { status: "test" } };
  if (!(env.SYSTEM_PAYMENT_URL && env.WEBSITE_ORDER_KEY)) return { ...p, system: { status: "waiting", note: "system link not switched on yet" } };
  const tries = ((p.system && p.system.tries) || 0) + 1;
  try {
    const r = await fetch(env.SYSTEM_PAYMENT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Website-Key": env.WEBSITE_ORDER_KEY },
      body: JSON.stringify({
        payment_id: p.id, sola_ref: p.payment && p.payment.ref, source: "pay_link",
        amount: p.amount / 100, card_fee: p.cardFee / 100, total: p.total / 100,
        invoice_number: p.invoice || null, for: p.for,
        customer: { name: p.name, phone: p.phone, email: p.email || "" },
        card: p.payment ? { masked: p.payment.card, type: p.payment.type } : null,
      }),
    });
    let d = {}; try { d = await r.json(); } catch {}
    if (!r.ok || d.ok === false) return { ...p, system: { status: "failed", tries, at: new Date().toISOString(), error: String(d.detail || d.error || "HTTP " + r.status).slice(0, 200) } };
    return { ...p, system: { status: "sent", tries, at: new Date().toISOString(), invoice: d.invoice_number || p.invoice || "", customer: d.customer_id || null } };
  } catch {
    return { ...p, system: { status: "failed", tries, at: new Date().toISOString(), error: "couldn't reach the system" } };
  }
}

export const revTime = () => String(9e15 - Date.now()).padStart(16, "0");   // newest first when listed from KV
