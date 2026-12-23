// One address for the whole site: www.chanikrwigs.com and chanikrwigs.pages.dev forward to chanikrwigs.com,
// so Google sees one site, not three copies. Branch previews (<branch>.chanikrwigs.pages.dev) are NOT touched.
const FORWARD = new Set(["www.chanikrwigs.com", "chanikrwigs.pages.dev"]);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (FORWARD.has(url.hostname)) {
    url.hostname = "chanikrwigs.com";
    url.protocol = "https:";
    url.port = "";
    // 301 for normal page visits; 308 keeps a POST a POST (forms, webhooks) if anything ever calls the old address.
    const code = ["GET", "HEAD"].includes(context.request.method) ? 301 : 308;
    return Response.redirect(url.toString(), code);
  }
  return context.next();
}
