// GET /api/downloads -> {"<apk download url>": count} from GitHub Releases (real APK downloads).
// Cached at Cloudflare for 15 minutes so GitHub's API limit is never hit.
import { json } from "../_lib/site.js";
const REPO = "amanghotra9898-stack/my-website";
export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL("/api/downloads", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const out = {};
  for (let page = 1; page <= 3; page++) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, {
      headers: { "User-Agent": "sdx-plays-site", Accept: "application/vnd.github+json" },
    });
    if (!r.ok) { if (page === 1) return json({ error: "github unavailable" }, 502); break; }
    const rels = await r.json();
    for (const rel of rels) if (!rel.draft) for (const a of rel.assets || []) out[a.browser_download_url] = (out[a.browser_download_url] || 0) + (a.download_count || 0);
    if (rels.length < 100) break;
  }
  const res = json(out, 200, "public, max-age=900");
  waitUntil(cache.put(key, res.clone()));
  return res;
}
