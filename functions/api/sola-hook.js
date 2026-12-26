// POST /api/sola-hook - Sola's webhook. Sola calls it once for every card transaction on the account
// (terminal, website, pay links), set in Sola Portal > Settings > Gateway Settings > Webhook > "Postback URL":
//   https://chanikrwigs.com/api/sola-hook
// Security: set the same PIN in Sola (letters+numbers, 15+ characters) and in Cloudflare as SOLA_HOOK_PIN.
// Sola then signs each call (ck-signature = MD5 of the sorted field values + PIN) and anything unsigned is refused.
// Each payment is saved once (by Sola ref number) and shows on the Website orders page under "Card payments".
// Sola tries only once and waits 10 seconds, so this answers right away.
import { revTime } from "../_pay.js";

// Fields ticked in Sola (Dec 16): billing name/email/phone, xCommand, xMaskedAccountNum, xCardLastFour, xCardType,
// xEntryMethod, xStatus, xResponseError, xResponseRefnum, xResponseAuthCode, xSoftwareName, xUsername, xDescription,
// xInvoice, xOrderID, xTax, xCustom01-02, xGatewayRefNum, xGatewayResult, xStatusReason (+ system fields like xAmount).
// Everything Sola sends is kept except anything that looks like a key or card data.
const DROP = /key|cardnum|cvv|token|track|exp$/i;
async function md5Hex(s) {
  const b = await crypto.subtle.digest("MD5", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase();
}

// Sola's recipe: lowercase the names, sort by name, join the values, add the PIN, non-ASCII -> "?", MD5, uppercase hex.
async function signatureOk(fields, pin, sig) {
  if (!sig) return false;
  const vals = Object.keys(fields).map(k => [k.toLowerCase(), fields[k]]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(x => x[1]).join("");
  const want = await md5Hex((vals + pin).replace(/[^\x00-\x7F]/g, "?"));
  return want === String(sig).trim().toUpperCase();
}

export async function onRequestPost({ request, env }) {
  if (!env.ORDERS) return new Response("not set up", { status: 503 });
  const fields = {};
  try {
    const raw = await request.text();
    for (const [k, v] of new URLSearchParams(raw)) fields[k] = v;
  } catch { return new Response("bad request", { status: 400 }); }
  if (!env.SOLA_HOOK_PIN) return new Response("not set up", { status: 503 });          // never accept unsigned calls
  if (!(await signatureOk(fields, env.SOLA_HOOK_PIN, request.headers.get("ck-signature")))) return new Response("bad signature", { status: 401 });

  const ref = fields.xRefNum || fields.xResponseRefnum || fields.xGatewayRefNum;
  if (!ref) return new Response("ok");
  const seen = await env.ORDERS.get("ref:" + ref);
  if (seen) {                                                    // our own pay link / shop order: just mark it confirmed by Sola
    if (seen.startsWith("pay:") || seen.startsWith("order:")) {
      const o = JSON.parse((await env.ORDERS.get(seen)) || "null");
      if (o && !o.solaConfirmed) {
        o.solaConfirmed = new Date().toISOString();
        // the amount Sola actually charged must match what we saved; a difference is flagged on the staff page
        const sola = Math.round(parseFloat(fields.xAuthAmount || fields.xAmount || "") * 100);
        if (Number.isFinite(sola) && o.total != null && sola !== o.total) o.solaAmountMismatch = { sola, ours: o.total };
        await env.ORDERS.put(seen, JSON.stringify(o));
      }
    }
    return new Response("ok");
  }
  const keep = { xRefNum: ref };
  for (const [k, v] of Object.entries(fields)) if (v && !DROP.test(k) && Object.keys(keep).length < 60) keep[k.slice(0, 40)] = String(v).slice(0, 200);
  const key = "card:" + revTime() + ":" + ref;
  await env.ORDERS.put(key, JSON.stringify({ kind: "sola", received: new Date().toISOString(), ...keep }), { expirationTtl: 400 * 86400 });
  await env.ORDERS.put("ref:" + ref, key, { expirationTtl: 400 * 86400 });
  return new Response("ok");
}
