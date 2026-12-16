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
