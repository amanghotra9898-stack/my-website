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
  return next();
}
