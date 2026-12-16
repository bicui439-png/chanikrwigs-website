// Hands a paid website order to the salon system (Ofir's route, see the "Sola integration guide for Ofir", Part 2).
// Switched on by two Cloudflare Pages settings:
//   SYSTEM_ORDER_URL   text   - e.g. https://chanikramersalon-production.up.railway.app/api/v1/website/order
//   WEBSITE_ORDER_KEY  secret - the shared key; the same value is on Railway. Sent in the X-Website-Key header.
// Until both are set nothing is sent and the order waits on the Website orders page ("not in the system yet").
// Test orders (nothing charged) are never sent.

const dollars = c => Math.round(c) / 100;

export const systemReady = env => !!(env.SYSTEM_ORDER_URL && env.WEBSITE_ORDER_KEY);

export function systemBody(o) {
  return {
    order_id: o.id,
    sola_ref: o.payment && o.payment.ref,
    total: dollars(o.total), subtotal: dollars(o.subtotal), shipping: dollars(o.shipping),
    card_fee: dollars(o.cardFee || 0), tax: dollars(o.tax), tax_rate: o.taxRate,
    fulfilment: o.fulfilment,
    customer: o.customer,
    address: o.address || null,
    lines: o.lines.map(l => ({ code: l.id, name: l.name, options: l.options || {}, qty: l.qty, unit: dollars(l.unit), source: l.source })),
    note: o.note || "",
  };
}

// Sends one order; returns the order with a fresh `system` field. Never throws.
export async function sendToSystem(env, o) {
  if (o.test || !o.payment) return { ...o, system: { status: "test" } };
  if (!systemReady(env)) return { ...o, system: { status: "waiting", note: "system link not switched on yet" } };
  const tries = ((o.system && o.system.tries) || 0) + 1;
  try {
    const r = await fetch(env.SYSTEM_ORDER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Website-Key": env.WEBSITE_ORDER_KEY },
      body: JSON.stringify(systemBody(o)),
    });
    let d = {};
    try { d = await r.json(); } catch {}
    if (!r.ok || !d.invoice_number) {
      return { ...o, system: { status: "failed", tries, at: new Date().toISOString(), error: String(d.detail || d.error || "HTTP " + r.status).slice(0, 200) } };
    }
    return { ...o, system: { status: "sent", tries, at: new Date().toISOString(), invoice: d.invoice_number, customer: d.customer_id || null } };
  } catch (e) {
    return { ...o, system: { status: "failed", tries, at: new Date().toISOString(), error: "couldn't reach the system" } };
  }
}
