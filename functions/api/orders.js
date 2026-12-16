// POST /api/orders  — Tzipora's Website orders page.
//   {pin, action:"list"}                  -> the latest 100 orders (with the Amazon links)
//   {pin, action:"status", key, status}   -> new / ordered / ready / shipped / done
//   {pin, action:"resend", key}           -> send a paid order to the salon system again (if it failed or wasn't on yet)
//   {pin, action:"link", name, phone, amount, for, invoice} -> a signed "Pay online" link to text a customer
//   {pin, action:"payments"}              -> paid links + every card payment Sola reported (webhook)
//   {pin, action:"payresend", key}        -> send a paid link to the salon system again
//   {pin, action:"health"}                -> is the Sola key accepted? (read-only report call, never charges) + which settings are set
// Needs ORDERS_PIN (secret) and the ORDERS KV binding (Cloudflare Pages > Settings).
import { sendToSystem, systemReady } from "../_system.js";
import { makeLink, linkKey, sendPayment, clean } from "../_pay.js";
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const STATUSES = ["new", "ordered", "ready", "shipped", "done"];

function samePin(a, b) {                       // compare without leaking timing
  a = String(a || ""); b = String(b || "");
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!env.ORDERS || !env.ORDERS_PIN) return json({ ok: false, error: "The orders page isn't set up yet." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Bad request." }, 400); }
  const ip = request.headers.get("CF-Connecting-IP") || "x", rk = "pinfail:" + ip;
  if ((+(await env.ORDERS.get(rk)) || 0) >= 8) return json({ ok: false, error: "Too many wrong PINs. Try again in an hour." }, 429);
  if (!samePin(body.pin, env.ORDERS_PIN)) {
    await env.ORDERS.put(rk, String((+(await env.ORDERS.get(rk)) || 0) + 1), { expirationTtl: 3600 });
    return json({ ok: false, error: "Wrong PIN." }, 401);
  }
  if (body.action === "list") {
    const { keys } = await env.ORDERS.list({ prefix: "order:", limit: 100 });
    const orders = (await Promise.all(keys.map(async k => {
      const o = JSON.parse((await env.ORDERS.get(k.name)) || "null");
      return o && { ...o, key: k.name };
    }))).filter(Boolean);
    return json({ ok: true, orders, system: systemReady(env) });
  }
  if (body.action === "status") {
    if (!String(body.key || "").startsWith("order:") || !STATUSES.includes(body.status)) return json({ ok: false, error: "Bad request." }, 400);
    const o = JSON.parse((await env.ORDERS.get(body.key)) || "null");
    if (!o) return json({ ok: false, error: "Order not found." }, 404);
    o.status = body.status; o.updated = new Date().toISOString();
    await env.ORDERS.put(body.key, JSON.stringify(o));
    return json({ ok: true });
  }
  if (body.action === "resend") {
    if (!String(body.key || "").startsWith("order:")) return json({ ok: false, error: "Bad request." }, 400);
    const o = JSON.parse((await env.ORDERS.get(body.key)) || "null");
    if (!o) return json({ ok: false, error: "Order not found." }, 404);
    if (o.system && o.system.status === "sent") return json({ ok: true, system: o.system });   // never twice
    const n = await sendToSystem(env, o);
    await env.ORDERS.put(body.key, JSON.stringify(n));
    return json({ ok: n.system.status === "sent", system: n.system, error: n.system.status === "sent" ? undefined : (n.system.error || n.system.note || "Not sent.") });
  }
  if (body.action === "link") {
    if (!linkKey(env)) return json({ ok: false, error: "Pay links need the Sola key (or LINK_SECRET) in Cloudflare first." }, 503);
    const amount = Math.round(parseFloat(String(body.amount).replace(/[$,]/g, "")) * 100);
    if (!(amount >= 100 && amount <= 2000000)) return json({ ok: false, error: "Amount must be between $1 and $20,000." }, 400);
    const name = clean(body.name, 60), what = clean(body.for, 80);
    if (!name || !what) return json({ ok: false, error: "Please fill in the name and what it's for." }, 400);
    const token = await makeLink(env, { n: name, p: clean(body.phone, 20), a: amount, f: what, i: clean(body.invoice, 30), t: Date.now() });
    const origin = new URL(request.url).origin;
    return json({ ok: true, url: origin + "/pay/?l=" + token });
  }
  if (body.action === "payments") {
    const lists = await Promise.all(["pay:", "card:"].map(prefix => env.ORDERS.list({ prefix, limit: 100 })));
    const rows = (await Promise.all(lists.flatMap(l => l.keys).map(async k => {
      const o = JSON.parse((await env.ORDERS.get(k.name)) || "null");
      return o && { ...o, key: k.name, when: o.created || o.received };
    }))).filter(Boolean).sort((a, b) => (a.when < b.when ? 1 : -1));
    return json({ ok: true, payments: rows, system: !!(env.SYSTEM_PAYMENT_URL && env.WEBSITE_ORDER_KEY), hook: !!env.SOLA_HOOK_PIN });
  }
  if (body.action === "health") {
    let sola = "missing";
    if (env.SOLA_KEY) {
      try {
        const now = new Date(), from = new Date(now - 3600e3), f = d => d.toISOString().slice(0, 19).replace("T", " ");
        const r = await fetch("https://x1.cardknox.com/reportjson", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ xKey: env.SOLA_KEY, xVersion: "5.0.0", xSoftwareName: "chanikrwigs.com", xSoftwareVersion: "1.0",
            xCommand: "Report:Transactions", xBeginDate: f(from), xEndDate: f(now), xMaxRecords: "1" }) });
        const d = await r.json();
        sola = d.xResult === "S" || d.xResult === "A" ? "ok" : "rejected: " + String(d.xError || d.xResult || "unknown").slice(0, 120);
      } catch { sola = "couldn't reach Sola"; }
    }
    return json({ ok: true, sola, testMode: !env.SOLA_KEY || env.TEST_MODE === "1", hookPin: !!env.SOLA_HOOK_PIN,
      system: !!(env.SYSTEM_ORDER_URL && env.WEBSITE_ORDER_KEY), turnstile: !!(env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY) });
  }
  if (body.action === "payresend") {
    if (!String(body.key || "").startsWith("pay:")) return json({ ok: false, error: "Bad request." }, 400);
    const p = JSON.parse((await env.ORDERS.get(body.key)) || "null");
    if (!p) return json({ ok: false, error: "Payment not found." }, 404);
    if (p.system && p.system.status === "sent") return json({ ok: true, system: p.system });
    const n = await sendPayment(env, p);
    await env.ORDERS.put(body.key, JSON.stringify(n));
    return json({ ok: n.system.status === "sent", system: n.system, error: n.system.status === "sent" ? undefined : (n.system.error || n.system.note || "Not sent.") });
  }
  return json({ ok: false, error: "Bad request." }, 400);
}
