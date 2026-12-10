// GET  /api/reviews?game=<id>  -> rating summary + latest reviews for one game
// POST /api/reviews            -> add or update this browser's review {game, stars, name, text, device}
import { GAMES, json, sha256Hex, sameOrigin, BOT_UA } from "../_lib/site.js";

const MAX_BODY = 2048;
const MAX_PER_IP_HOUR = 6;
const LIST = 30;
// Very small block list (spam / abuse). Reviews are still shown instantly; admin can hide any review.
const BLOCK = /(https?:\/\/|www\.|\.com\b|\.in\b|\.xyz\b|t\.me\/|wa\.me\/|whatsapp|telegram|\bbc\b|\bmc\b|bhenchod|madarchod|chutiya|chutiye|bhosd|randi|gaand|lund|lauda|lavda|fuck|bitch|cunt|porn|sex)/i;

function clean(s, max) {
  if (typeof s !== "string") return "";
  return s.replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

async function summary(db, game) {
  const rows = (await db.prepare("SELECT stars, COUNT(*) AS n FROM reviews WHERE game = ? AND hidden = 0 GROUP BY stars").bind(game).all()).results || [];
  const dist = [0, 0, 0, 0, 0]; let count = 0, sum = 0;
  for (const r of rows) { dist[r.stars - 1] = r.n; count += r.n; sum += r.n * r.stars; }
  return { count, avg: count ? Math.round((sum / count) * 10) / 10 : 0, dist };
}

export async function onRequestGet({ request, env }) {
  const game = new URL(request.url).searchParams.get("game");
  if (!GAMES.has(game)) return json({ error: "unknown game" }, 400);
  if (!env.DB) return json({ error: "not configured" }, 503);
  const s = await summary(env.DB, game);
  const list = (await env.DB.prepare(
    "SELECT id, stars, name, body, updated_at FROM reviews WHERE game = ? AND hidden = 0 AND body != '' ORDER BY updated_at DESC LIMIT ?"
  ).bind(game, LIST).all()).results || [];
  return json({ game, ...s, reviews: list.map((r) => ({ id: r.id, stars: r.stars, name: r.name, text: r.body, at: r.updated_at })) });
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || BOT_UA.test(ua)) return json({ error: "forbidden" }, 403);
  if (!env.DB) return json({ error: "not configured" }, 503);
  let b;
  try { const t = await request.text(); if (t.length > MAX_BODY) return json({ error: "too long" }, 413); b = JSON.parse(t); }
  catch { return json({ error: "bad request" }, 400); }
  if (!b || typeof b !== "object") return json({ error: "bad request" }, 400);

  const game = b.game, stars = Number(b.stars);
  if (!GAMES.has(game)) return json({ error: "unknown game" }, 400);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return json({ error: "Please choose 1 to 5 stars." }, 400);
  const device = typeof b.device === "string" && /^[a-f0-9-]{16,64}$/i.test(b.device) ? b.device.toLowerCase() : null;
  if (!device) return json({ error: "bad request" }, 400);
  const name = clean(b.name, 40) || "Player";
  const text = clean(b.text, 500);
  if (BLOCK.test(name) || BLOCK.test(text)) return json({ error: "Links and bad words are not allowed in reviews." }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "0";
  const src = (await sha256Hex("sdx-reviews|" + ip)).slice(0, 32);
  const now = Date.now();
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM reviews WHERE src = ? AND updated_at > ?").bind(src, now - 3600000).first();
  if (recent && recent.n >= MAX_PER_IP_HOUR) return json({ error: "Too many reviews. Please try again later." }, 429);

  await env.DB.prepare(
    `INSERT INTO reviews (game, stars, name, body, device, src, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (game, device) DO UPDATE SET stars = excluded.stars, name = excluded.name, body = excluded.body, src = excluded.src, updated_at = excluded.updated_at`
  ).bind(game, stars, name, text, device, src, now, now).run();
  return json({ ok: true, ...(await summary(env.DB, game)) });
}
