// POST /api/orders  — Tzipora's Website orders page.
//   {pin, action:"list"}                  -> the latest 100 orders (with the Amazon links)
//   {pin, action:"status", key, status}   -> new / ordered / ready / shipped / done
// Needs ORDERS_PIN (secret) and the ORDERS KV binding (Cloudflare Pages > Settings).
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
    return json({ ok: true, orders });
  }
  if (body.action === "status") {
    if (!String(body.key || "").startsWith("order:") || !STATUSES.includes(body.status)) return json({ ok: false, error: "Bad request." }, 400);
    const o = JSON.parse((await env.ORDERS.get(body.key)) || "null");
    if (!o) return json({ ok: false, error: "Order not found." }, 404);
    o.status = body.status; o.updated = new Date().toISOString();
    await env.ORDERS.put(body.key, JSON.stringify(o));
    return json({ ok: true });
  }
  return json({ ok: false, error: "Bad request." }, 400);
}
