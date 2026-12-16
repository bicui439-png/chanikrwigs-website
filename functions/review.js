// chanikrwigs.com/review -> the salon's Google review page.
// Used in the day-after review texts so we can count how many people tap the link.
// Each tap is logged (time, source tag, phone type only - no names or numbers) by the
// review-counter worker; the visitor is sent on to Google right away either way.
const GOOGLE_REVIEW = "https://search.google.com/local/writereview?placeid=ChIJKUENyyhFwokRjgSSzbqeTJ4";
const COUNTER = "https://review-counter.chanikrwigs.workers.dev/hit";
// Link-preview robots (iMessage/WhatsApp/etc. fetch links on their own) are logged as bots.
const BOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|discord|skype|curl|wget|python|headless/i;

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const ua = request.headers.get("user-agent") || "";
  const hit = {
    s: (url.searchParams.get("s") || "").slice(0, 20),
    bot: BOT.test(ua) || request.method === "HEAD",
    ua,
    country: (request.cf && request.cf.country) || "",
  };
  context.waitUntil(
    fetch(COUNTER, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(hit) }).catch(() => {})
  );
  return new Response(null, { status: 302, headers: { Location: GOOGLE_REVIEW, "Cache-Control": "no-store" } });
}
