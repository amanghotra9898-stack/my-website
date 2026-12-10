// GET /api/ratings -> {"<game>": {avg, count}} for every game (used on game cards)
import { json } from "../_lib/site.js";
export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: "not configured" }, 503);
  const rows = (await env.DB.prepare("SELECT game, COUNT(*) AS n, AVG(stars) AS a FROM reviews WHERE hidden = 0 GROUP BY game").all()).results || [];
  const out = {};
  for (const r of rows) out[r.game] = { count: r.n, avg: Math.round(r.a * 10) / 10 };
  return json(out);
}
