// Shared helpers for the public SDX PLAYS APIs (ratings, reviews, downloads).
export const GAMES = new Set(["medieval-life", "mito-box", "drone-life-simulator", "oggy-escape", "chai-wala"]);

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Robots-Tag": "noindex",
};
export function json(data, status = 200, cache = "no-store") {
  return new Response(JSON.stringify(data), { status, headers: { ...HEADERS, "Cache-Control": cache } });
}
export async function sha256Hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function sameOrigin(request) {
  const self = new URL(request.url).origin;
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("Origin");
  return origin ? origin === self : site === "same-origin";
}
export const BOT_UA = /bot\b|bot\/|crawl|spider|slurp|headless|curl\/|wget|python-|httpclient|java\/|go-http|okhttp|node-fetch|axios|phantomjs|selenium|puppeteer|playwright/i;
