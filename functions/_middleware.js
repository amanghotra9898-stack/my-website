// Serve the site only on https://sdxplays.online.
// Requests to sdx-plays.pages.dev and www.sdxplays.online get a permanent
// redirect to the same path on sdxplays.online. Preview deployments
// (<hash>.sdx-plays.pages.dev) are left alone so they can still be tested.
const CANONICAL = "sdxplays.online";
const REDIRECT_HOSTS = new Set(["sdx-plays.pages.dev", "www.sdxplays.online"]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (REDIRECT_HOSTS.has(url.hostname)) {
    url.hostname = CANONICAL;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  const response = await next();
  if (url.hostname !== CANONICAL || request.method !== "GET" ||
      response.status !== 200 || !response.headers.get("Content-Type")?.includes("text/html") ||
      !/^\/(?:(?:index|games|medieval-life|mito-box|drone-life-simulator|chai-wala|dirt-rush-rally)(?:\.html|\/)?)?$/.test(url.pathname)) {
    return response;
  }

  // Only the site's own scripts and the publisher tag receive a per-response nonce.
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const page = new Response(response.body, response);
  page.headers.set("Cache-Control", "private, no-store");
  page.headers.delete("ETag");
  page.headers.delete("Last-Modified");
  page.headers.set("Content-Security-Policy", [
    "default-src 'none'",
    "script-src 'nonce-" + nonce + "' 'strict-dynamic'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "connect-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com https://*.googleapis.com https://*.gstatic.com",
    "frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com",
    "manifest-src 'self'", "base-uri 'self'", "form-action 'none'",
    "frame-ancestors 'none'", "object-src 'none'", "upgrade-insecure-requests"
  ].join("; "));
  const tag = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8879332956480902";
  return new HTMLRewriter()
    .on("script[src]", {
      element(el) {
        const src = el.getAttribute("src");
        if (/^assets\/js\/(main|site-data)\.js(\?|$)/.test(src) || src === tag) {
          el.setAttribute("nonce", nonce);
        }
      }
    })
    .transform(page);
}
