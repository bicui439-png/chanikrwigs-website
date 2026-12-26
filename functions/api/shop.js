// POST /api/shop  — website orders (Cloudflare Pages Function).
//   {action:"quote", items, fulfilment, address:{state}}  -> prices from OUR price list (functions/_catalog.js)
//   {action:"card", card:{num,exp,zip}}  -> saves the card at Sola (no charge) and says credit or debit -> {cardRef, bin}
//   {action:"quote"|"pay", ..., cardRef}  -> with a checked card the total has the 3% fee only for a credit card
//   {action:"pay", ...quote fields, customer, address, cardRef, cvv}  -> charges that card through Sola, saves the order
// Settings (Cloudflare Pages > chanikrwigs > Settings > Variables and secrets):
//   SOLA_KEY      secret - Sola API (transaction) key. Missing = TEST MODE: nothing is charged, orders are marked test.
//   TEST_MODE     text - "1" = test mode even when SOLA_KEY is set (no card is charged).
//   AMAZON_LINKS  secret - JSON {"lace-band":"https://www.amazon.com/dp/...", ...}; only ever shown on /web-orders/.
//   ORDERS        KV namespace binding - where orders are saved (also used for the attempt limit).
//   TURNSTILE_SITEKEY (text) + TURNSTILE_SECRET (secret) - Cloudflare Turnstile bot check on "Pay". Both set = on.
//   SYSTEM_ORDER_URL (text) + WEBSITE_ORDER_KEY (secret) - hand each paid order to the salon system (see ../_system.js).
//   SHIPPO_KEY (secret) - Shippo live API token: real USPS postage for items sent from the salon. Missing = flat salonShipFee.
import { CATALOG, SETTINGS } from "../_catalog.js";
import { sendToSystem } from "../_system.js";
import { checkCard, readCard, dropCard, feeApplies, chargeId, lockCharge, isDuplicate, ALREADY } from "../_pay.js";

// Cloudflare Turnstile: the browser's token is checked with Cloudflare before any card is charged.
async function humanCheck(env, token, ip) {
  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITEKEY) return true;         // not switched on yet
  if (!token) return false;
  const f = new FormData();
  f.append("secret", env.TURNSTILE_SECRET); f.append("response", String(token).slice(0, 2048));
  if (ip) f.append("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: f });
    const d = await r.json();
    return !!d.success;
  } catch { return false; }
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const cents = n => Math.round(n * 100);
const clean = (s, n = 80) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

// Real postage from Shippo (Abe, Dec 23): USPS Ground Advantage for one box holding all the salon items, + packFee.
// The price is cached for 6 hours per ZIP + box, so the "pay" step charges exactly what the customer saw.
function salonParcel(lines) {
  let lb = 0.3, box = null;
  for (const l of lines) {
    if (l.source !== "salon") continue;
    const b = SETTINGS.shipBox[l.id] || { lb: 1, l: 12, w: 9, h: 6 };
    lb += b.lb * l.qty;
    if (!box || b.l * b.w * b.h > box.l * box.w * box.h) box = b;
  }
  const big = lines.filter(l => l.source === "salon").reduce((n, l) => n + l.qty, 0) > 3;   // several items: one size up
  const L = box.l + (big ? 4 : 0), W = box.w + (big ? 2 : 0), H = box.h + (big ? 2 : 0);
  return { length: String(L), width: String(W), height: String(H), distance_unit: "in", weight: lb.toFixed(1), mass_unit: "lb" };
}
async function postage(env, lines, address) {
  const fallback = { amount: cents(SETTINGS.salonShipFee), real: false };
  const zip = String(address.zip || "").replace(/\D/g, "").slice(0, 5);
  if (!env.SHIPPO_KEY || zip.length !== 5) return fallback;
  const parcel = salonParcel(lines);
  const key = `ship:${zip}:${parcel.length}x${parcel.width}x${parcel.height}:${parcel.weight}`;
  try { const hit = env.ORDERS && await env.ORDERS.get(key); if (hit) return { amount: +hit, real: true }; } catch {}
  try {
    const r = await fetch("https://api.goshippo.com/shipments/", {
      method: "POST", headers: { Authorization: `ShippoToken ${env.SHIPPO_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ async: false, address_from: SETTINGS.shipFrom,
        address_to: { name: "Customer", street1: address.street || "Main St", city: address.city || "", state: address.state, zip, country: "US" },
        parcels: [parcel] }) });
    const d = await r.json();
    const rate = (d.rates || []).filter(x => x.servicelevel && x.servicelevel.token === SETTINGS.shipService)
      .sort((a, b) => +a.amount - +b.amount)[0];
    if (!rate) return fallback;
    const amount = cents(+rate.amount + (SETTINGS.packFee || 0));
    try { env.ORDERS && await env.ORDERS.put(key, String(amount), { expirationTtl: 6 * 3600 }); } catch {}
    return { amount, real: true };
  } catch { return fallback; }
}

async function priceOrder(body, allowTest, env = {}) {
  const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  if (!items.length) throw new Error("Your cart is empty.");
  const lines = [];
  for (const it of items) {
    const p = CATALOG[it && it.id];
    if (!p || (it.id === "test-dollar" && !allowTest)) throw new Error("An item in your cart is no longer available. Please remove it.");
    const qty = Math.max(1, Math.min(10, parseInt(it.qty, 10) || 1));
    let price = p.price;
    const options = {};
    for (const o of p.options || []) {
      const want = it.options && it.options[o.name];
      const ch = o.choices.find(c => c.label === want);
      if (!ch) throw new Error(`Please choose a ${o.name.toLowerCase()} for ${p.name.startsWith("The ") ? p.name : "the " + p.name}.`);
      options[o.name] = ch.label;
      if (ch.price != null) price = ch.price;
    }
    lines.push({ id: it.id, name: p.name, options, qty, unit: cents(price), total: cents(price) * qty, source: p.source });
  }
  const ship = body.fulfilment === "ship";
  const a = body.address || {};
  const state = ship ? clean(a.state, 2).toUpperCase() : "NY";
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  // Amazon items ship free; one salon postage charge (real USPS price from Shippo) if anything is sent from the salon
  let shipping = 0, shipReal = false;
  if (ship && lines.some(l => l.source === "salon")) {
    const p = await postage(env, lines, { street: clean(a.street), city: clean(a.city, 40), state, zip: clean(a.zip, 10) });
    shipping = p.amount; shipReal = p.real;
  }
  // NY sales tax on pickups and NY deliveries (shipping is taxable in NY); 0% outside NY
  const taxRate = state === "NY" ? SETTINGS.nyTax : 0;
  // separate card-processing charge (Abe, Dec 11) - on items + shipping, CREDIT cards only (Dec 24); NY taxes it like the sale
  const cardFeeRate = SETTINGS.cardFee || 0;
  const fee = Math.round((subtotal + shipping) * cardFeeRate);
  const way = f => { const tax = Math.round((subtotal + shipping + f) * taxRate); return { cardFee: f, tax, total: subtotal + shipping + f + tax }; };
  const credit = way(fee), debit = way(0);
  return { lines, subtotal, shipping, cardFeeRate, taxRate, ship, state, shipReal, credit, debit, ...credit, creditTotal: credit.total, debitTotal: debit.total };
}
// the totals for one card: fee only on a credit card. No card checked yet = the credit-card price (the highest).
const forCard = (q, bin) => (bin && !feeApplies(bin) ? { ...q, ...q.debit, cardBin: bin } : { ...q, ...q.credit, cardBin: bin || null });

function checkDetails(body, q) {
  const c = body.customer || {}, a = body.address || {};
  const customer = { first: clean(c.first, 40), last: clean(c.last, 40), phone: clean(c.phone, 20), email: clean(c.email, 120) };
  if (!customer.first || !customer.last) throw new Error("Please enter your first and last name.");
  if (customer.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "").length !== 10) throw new Error("Please enter a 10-digit US phone number.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) throw new Error("Please enter a valid email for your receipt.");
  const address = { street: clean(a.street), street2: clean(a.street2, 40), city: clean(a.city, 40), state: q.state, zip: clean(a.zip, 10) };
  if (q.ship) {
    if (!address.street || !address.city) throw new Error("Please enter the street and city to ship to.");
    if (!STATES.includes(address.state)) throw new Error("Please enter the 2-letter US state (for example NY or NJ).");
    if (!/^\d{5}(-\d{4})?$/.test(address.zip)) throw new Error("Please enter a valid 5-digit ZIP code.");
  }
  return { customer, address };
}

async function tooMany(env, ip) {
  if (!env.ORDERS || !ip) return false;
  const k = "rl:" + ip, n = +(await env.ORDERS.get(k)) || 0;
  if (n >= 6) return true;                                  // max 6 payment tries per 30 minutes per visitor
  await env.ORDERS.put(k, String(n + 1), { expirationTtl: 1800 });
  return false;
}

function orderId() {
  const d = new Date(Date.now() - 5 * 3600e3);               // New York-ish date for the number
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, "");
  return "W" + ymd + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

async function solaSale(env, q, det, card, id, ip) {
  const s = (n, v) => (v ? { [n]: v } : {});
  const req = {
    xKey: env.SOLA_KEY, xVersion: "5.0.0", xSoftwareName: "chanikrwigs.com", xSoftwareVersion: "1.0", xCommand: "cc:sale",
    xAmount: (q.total / 100).toFixed(2), xTax: (q.tax / 100).toFixed(2), xToken: card.token, xCVV: card.cvv,
    xInvoice: id, xDescription: "Website order " + id, xOrderID: id, xAllowDuplicate: "False", xCustom01: "shop", xEmail: det.customer.email, xIP: ip || undefined,
    xBillFirstName: det.customer.first, xBillLastName: det.customer.last, xBillPhone: det.customer.phone,
    ...(q.ship ? { xShipFirstName: det.customer.first, xShipLastName: det.customer.last, xShipStreet: det.address.street,
      ...s("xShipStreet2", det.address.street2), xShipCity: det.address.city, xShipState: det.address.state, xShipZip: det.address.zip } : {}),
    xBillZip: card.zip,                                         // the card's own billing ZIP (AVS check)
  };
  let last;
  for (const host of ["x1", "x2"]) {                          // x2 is Sola's backup gateway
    try {
      const r = await fetch(`https://${host}.cardknox.com/gatewayjson`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) });
      return await r.json();
    } catch (e) { last = e; }
  }
  throw last;
}

export async function onRequestPost({ request, env, waitUntil }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Bad request." }, 400); }
  const test = !env.SOLA_KEY || env.TEST_MODE === "1";        // TEST_MODE=1 switches charging off without removing the key
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (body.action === "card") {
    if (test) return json({ ok: false, error: "Card payments aren't switched on yet." }, 503);
    const c = await checkCard(env, body.card, ip);
    return c.error ? json({ ok: false, error: c.error }, 400) : json({ ok: true, cardRef: c.ref, bin: c.bin, masked: c.masked, type: c.type });
  }
  const card = !test && body.cardRef ? await readCard(env, body.cardRef) : null;
  let q;
  try { q = forCard(await priceOrder(body, env.ALLOW_TEST_ITEM === "1", env), card && card.bin); } catch (e) { return json({ ok: false, error: e.message }, 400); }

  if (body.action === "quote") {
    const { lines, credit, debit, ...t } = q;
    if (body.cardRef && !test && !card) t.cardExpired = true;     // checked card timed out: ask for the card again
    const captcha = env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY ? env.TURNSTILE_SITEKEY : null;
    return json({ ok: true, test, captcha, ...t, lines: lines.map(({ source, ...l }) => l) });
  }
  if (body.action !== "pay") return json({ ok: false, error: "Bad request." }, 400);
  if (body.website) return json({ ok: true, orderId: "W000000-0000", total: q.total, test: true });   // honeypot: bots fill "website"

  let det;
  try { det = checkDetails(body, q); } catch (e) { return json({ ok: false, error: e.message }, 400); }
  if (!test && !card) return json({ ok: false, error: "Please enter your card again.", cardAgain: true }, 400);
  if (body.expectedTotal !== q.total) return json({ ok: false, error: "Prices were updated. Please check the total and try again." }, 409);
  if (await tooMany(env, ip)) return json({ ok: false, error: "Too many tries. Please wait a while, or order on WhatsApp." }, 429);
  if (!(await humanCheck(env, body.turnstile, ip))) return json({ ok: false, error: "Please complete the quick security check above the Pay button and try again.", captchaFailed: true }, 403);

  const id = card ? chargeId("W", body.cardRef) : orderId();   // same checked card = same number at Sola (no double charge)
  let payment = null;
  if (!test) {
    if (!body.cvv) return json({ ok: false, error: "Please enter the card's CVV.", cardAgain: true }, 400);
    if (!(await lockCharge(env, body.cardRef))) return json({ ok: false, error: ALREADY, already: true }, 409);
    let r;
    try { r = await solaSale(env, q, det, { token: card.token, cvv: body.cvv, zip: card.zip }, id, ip); }
    catch { return json({ ok: false, error: "We couldn't reach the card processor. You were not charged. Please try again." }, 502); }
    await dropCard(env, body.cardRef);                          // one card check = one try
    if (r.xResult !== "A" && isDuplicate(r)) return json({ ok: false, error: ALREADY, already: true }, 409);
    if (r.xResult !== "A") return json({ ok: false, cardAgain: true, error: r.xResult === "D" ? "The card was declined: " + (r.xError || "please try another card.") : (r.xError || "The payment didn't go through. You were not charged.") }, 402);
    payment = { ref: r.xRefNum, auth: r.xAuthCode, card: r.xMaskedCardNumber || card.masked, type: r.xCardType || card.type, bin: card.bin };
  } else if (body.card) {
    return json({ ok: false, error: "Card payments aren't switched on yet." }, 503);
  }

  let amazon = {};
  try { amazon = JSON.parse(env.AMAZON_LINKS || "{}"); } catch {}
  const order = {
    id, created: new Date().toISOString(), status: "new", test, total: q.total, subtotal: q.subtotal, shipping: q.shipping, cardFee: q.cardFee, tax: q.tax,
    taxRate: q.taxRate, fulfilment: q.ship ? "ship" : "pickup", customer: det.customer, address: q.ship ? det.address : null,
    note: clean(body.note, 300), payment,
    lines: q.lines.map(l => ({ ...l, amazon: l.source === "amazon" ? amazon[l.id] || null : null })),
  };
  let saved = false;
  if (env.ORDERS) {
    const key = "order:" + String(9e15 - Date.now()).padStart(16, "0") + ":" + id;   // newest first when listed
    try { await env.ORDERS.put(key, JSON.stringify(order)); saved = true; } catch {}
    if (saved && payment) { try { await env.ORDERS.put("ref:" + payment.ref, key, { expirationTtl: 400 * 86400 }); } catch {} }   // so Sola's webhook doesn't list it twice
    // hand the paid order to the salon system in the background (the customer doesn't wait for it)
    if (saved && !order.test) {
      const job = sendToSystem(env, order).then(o => env.ORDERS.put(key, JSON.stringify(o))).catch(() => {});
      if (waitUntil) waitUntil(job); else await job;
    }
  }
  const summary = q.lines.map(l => `${l.qty} x ${l.name}${Object.keys(l.options).length ? " (" + Object.values(l.options).join(", ") + ")" : ""}`).join("; ");
  const shipTo = q.ship ? `${det.address.street}${det.address.street2 ? ", " + det.address.street2 : ""}, ${det.address.city}, ${det.address.state} ${det.address.zip}` : "pickup";
  return json({ ok: true, orderId: id, total: q.total, test, saved, summary, shipTo });
}

