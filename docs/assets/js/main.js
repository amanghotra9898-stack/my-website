/* SDX PLAYS — main site script (no dependencies)
   Security notes:
   - All dynamic content (from site-data.js) is rendered with textContent / setAttribute.
     No innerHTML, document.write, eval or new Function with data values.
   - Every URL is validated by safeUrl()/safePath() before use; javascript:, data:, http: etc. are rejected.
   - External links always open with rel="noopener noreferrer". */
(function () {
  "use strict";
  var D = window.SDX || {};
  var SITE = D.site || {}, SOCIAL = D.social || {};
  var GAMES = Array.isArray(D.games) ? D.games : [];
  document.documentElement.classList.remove("no-js");

  /* ---------- URL validation ---------- */
  // Site-relative file path: letters, digits, . _ - / only; no "..", no leading slash/scheme.
  function safePath(u) {
    return typeof u === "string" && /^[a-z0-9][a-z0-9._\-\/]*$/i.test(u) && u.indexOf("..") === -1 && u.indexOf("//") === -1 ? u : null;
  }
  // External link: https only, valid URL, no credentials in it.
  function safeHttps(u) {
    if (typeof u !== "string") return null;
    u = u.trim();
    if (!/^https:\/\//i.test(u)) return null;
    try { var p = new URL(u); return p.protocol === "https:" && !p.username && !p.password ? p.href : null; } catch (e) { return null; }
  }
  function safeUrl(u) { return safeHttps(u) || safePath(typeof u === "string" ? u.trim() : u); }
  function str(v) { return typeof v === "string" ? v : ""; }

  /* ---------- Safe DOM helpers ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function setExternal(a, url) {
    a.setAttribute("href", url);
    if (/^https:/i.test(url)) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer"); }
  }

  /* Static, trusted SVG icons (constants written in this file — never user data).
     Parsed once with DOMParser as SVG, then cloned. */
  var SVG_NS = 'xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"';
  var ICONS = {
    youtube: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.7 3.1-5.7 3.1Z"/></svg>',
    discord: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="currentColor"><path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.5 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18.1A19.8 19.8 0 0 0 6.1 21l1.3-2.1a12.7 12.7 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.6ZM8.3 15.4c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm7.4 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>',
    instagram: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    telegram: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13 1.4 11.5c-1-.3-1-1 .2-1.5L20.5 2.8c.9-.3 1.6.2 1.4 1.5Z"/></svg>',
    arrow: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>',
    play: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
    download: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16"/></svg>',
    image: '<svg ' + SVG_NS + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-8 8"/></svg>'
  };
  var iconCache = {};
  function icon(name) {
    if (!iconCache[name]) iconCache[name] = new DOMParser().parseFromString(ICONS[name], "image/svg+xml").documentElement;
    return document.importNode(iconCache[name], true);
  }
  var NAMES = { youtube: "YouTube", discord: "Discord", instagram: "Instagram", telegram: "Telegram" };
  function gameById(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i] && GAMES[i].id === id) return GAMES[i]; return null; }
  function gamePage(g) { return safePath(g && g.page) || "games.html"; }

  /* ---------- Social links (only https links become clickable) ---------- */
  document.querySelectorAll("[data-socials]").forEach(function (box) {
    ["youtube", "discord", "instagram", "telegram"].forEach(function (k) {
      var u = safeHttps(SOCIAL[k]);
      if (u) { var a = el("a", { "aria-label": "SDX PLAYS on " + NAMES[k] }, [icon(k)]); setExternal(a, u); box.appendChild(a); }
      else box.appendChild(el("span", { title: NAMES[k] + " link coming soon", "aria-label": NAMES[k] + " (coming soon)", role: "img" }, [icon(k)]));
    });
  });

  /* ---------- Contact emails ---------- */
  document.querySelectorAll("[data-contact]").forEach(function (n) {
    var v = str(SITE[n.getAttribute("data-contact")]).trim();
    if (/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(v)) {
      n.textContent = "";
      n.appendChild(el("a", { href: "mailto:" + v, text: v }));
    }
  });

  /* ---------- Download buttons ----------
     <a data-download="game-id" data-platform="android|web|any">
     A button only appears when a valid https download URL exists; otherwise it (and any
     wrapper marked data-download-wrap) is hidden — never a broken or fake link. */
  function downloadUrl(g, p) {
    var dl = (g && g.downloads) || {};
    return p === "any" ? (safeHttps(dl.android) || safeHttps(dl.web)) : safeHttps(dl[p]);
  }
  function wireDownload(b) {
    var g = gameById(b.getAttribute("data-download"));
    var play = safePath(g && g.play);
    if (play) {
      // Browser game: open the game page in the same tab, no download
      b.setAttribute("href", play); b.removeAttribute("target"); b.removeAttribute("download");
      var lbl = b.querySelector("span"); if (lbl) lbl.textContent = "Play in Browser";
      var svg = b.querySelector("svg"); if (svg) b.replaceChild(icon("play"), svg);
      b.hidden = false; return;
    }
    var url = downloadUrl(g, b.getAttribute("data-platform") || "any");
    if (url && /\.apk(?:[?#]|$)/i.test(url)) {
      // Direct APK file: download in the same tab (no blank new tab, no extra page)
      b.setAttribute("href", url);
      b.removeAttribute("target");
      b.setAttribute("rel", "noopener");
      b.setAttribute("download", url.split("/").pop());
      b.hidden = false;
    } else if (url) { setExternal(b, url); b.hidden = false; }
    else { b.removeAttribute("href"); b.hidden = true; }
  }
  function wireDownloadWraps() {
    document.querySelectorAll("[data-download-wrap]").forEach(function (w) {
      var visible = w.querySelectorAll("[data-download]:not([hidden])").length > 0;
      w.hidden = !visible;
    });
    // APK version / size labels (only real values from site-data.js)
    document.querySelectorAll("[data-apk-meta]").forEach(function (n) {
      var g = gameById(n.getAttribute("data-apk-meta")), a = (g && g.apk) || {};
      if (g && g.play) { n.textContent = "Free \u2022 No download \u2022 Plays in your browser"; return; }
      var parts = [];
      if (str(a.version).trim()) parts.push("Version " + str(a.version).trim());
      if (str(a.size).trim()) parts.push(str(a.size).trim());
      parts.push("Android APK");
      n.textContent = parts.join(" \u2022 ");
    });
  }

  /* ---------- Shared helpers for store sections ---------- */
  var MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  function released(g) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(g && g.released)); return m ? m : null; }
  function releaseLabel(g) { var m = released(g); return m ? MONTHS[parseInt(m[2], 10) - 1] + " " + m[1] : ""; }
  var LIVE = GAMES.filter(function (g) { return g && !g.comingSoon; });
  var NEWEST = LIVE.slice().sort(function (a, b) { return str(b.released).localeCompare(str(a.released)); });
  var NEW_ID = NEWEST.length ? NEWEST[0].id : "";
  function metaLine(g) {
    var a = g.apk || {}, bits = [str(g.genre) || (Array.isArray(g.tags) ? str(g.tags[0]) : "")];
    if (g.comingSoon) bits.push("Coming soon");
    else if (g.play) bits.push("Play in browser");
    else if (str(a.size).trim()) bits.push(str(a.size).trim());
    return bits.filter(Boolean).join(" · ");
  }
  function coverEl(g, eager) {
    var cover = safePath(g.cover);
    if (cover) return el("img", { src: cover, alt: "", loading: eager ? "eager" : "lazy", decoding: "async", width: "960", height: "540" });
    return el("div", { class: "cover-placeholder" }, [el("strong", { text: str(g.title) }), el("small", { text: "Artwork coming soon" })]);
  }
  function downloadBtn(g, cls, label) {
    if (g.comingSoon) return el("span", { class: "btn btn-primary " + cls, "aria-disabled": "true", text: "Coming soon" });
    return el("a", { class: "btn btn-primary " + cls, "data-download": str(g.id), "data-platform": "android" }, [icon("download"), el("span", { text: label || "Download" })]);
  }
  function gameCard(g, i) {
    var page = safePath(g.page);
    var mediaKids = [coverEl(g, i < 4)];
    if (g.comingSoon) mediaKids.push(el("span", { class: "badge", text: "Coming soon" }));
    else if (g.id === NEW_ID) mediaKids.push(el("span", { class: "badge new", text: "New" }));
    var media = page ? el("a", { class: "media", href: page, tabindex: "-1", "aria-hidden": "true" }, mediaKids) : el("div", { class: "media" }, mediaKids);
    var title = page ? el("a", { href: page, class: "plain", text: str(g.title) }) : document.createTextNode(str(g.title));
    var actions = [downloadBtn(g, "btn-sm")];
    if (page) actions.push(el("a", { class: "btn btn-ghost btn-sm", href: page, text: "Details" }));
    return el("article", { class: "game-card", "data-cats": (Array.isArray(g.categories) ? g.categories : []).concat(g.comingSoon ? ["Coming soon"] : []).join("|"), "data-text": (str(g.title) + " " + str(g.short) + " " + (g.tags || []).join(" ")).toLowerCase() }, [
      media,
      el("div", { class: "body" }, [
        el("h3", {}, [title]),
        el("p", { class: "card-meta", text: metaLine(g) }),
        g.comingSoon ? null : el("p", { class: "card-stats", "data-stats": str(g.id), hidden: "" }),
        el("p", { class: "card-desc", text: str(g.short) }),
        el("div", { class: "actions" }, actions)
      ])
    ]);
  }

  /* ---------- Games grid + search + categories ---------- */
  document.querySelectorAll("[data-games-grid]").forEach(function (grid) {
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    if (!GAMES.length) { grid.appendChild(el("div", { class: "empty-state" }, [el("p", { text: "No games are published yet. Check back soon!" })])); return; }
    var cards = GAMES.map(function (g, i) { var c = gameCard(g, i); grid.appendChild(c); return c; });
    var empty = el("div", { class: "empty-state", hidden: "" }, [el("p", { text: "No games match your search." })]);
    grid.appendChild(empty);
    var scope = grid.closest("section") || document;
    var input = scope.querySelector("[data-catalog-search]"), chipBox = scope.querySelector("[data-catalog-chips]"), count = scope.querySelector("[data-catalog-count]");
    var cat = "All";
    function apply() {
      var q = input ? input.value.trim().toLowerCase().slice(0, 80) : "", shown = 0;
      cards.forEach(function (c) {
        var ok = (cat === "All" || c.getAttribute("data-cats").split("|").indexOf(cat) > -1) && (!q || c.getAttribute("data-text").indexOf(q) > -1);
        c.hidden = !ok; if (ok) shown++;
      });
      empty.hidden = shown > 0;
      if (count) count.textContent = shown + (shown === 1 ? " game" : " games");
    }
    if (chipBox) {
      var cats = ["All"];
      GAMES.forEach(function (g) { var c = str(g.genre); if (c && !g.comingSoon && cats.indexOf(c) < 0) cats.push(c); });
      GAMES.forEach(function (g) { var c = str(g.genre); if (c && g.comingSoon && cats.indexOf(c) < 0) cats.push(c); });
      if (GAMES.some(function (g) { return g.comingSoon; })) cats.push("Coming soon");
      cats.forEach(function (c) {
        var b = el("button", { type: "button", class: "chip", "aria-pressed": c === cat ? "true" : "false", text: c });
        b.addEventListener("click", function () { cat = c; chipBox.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); apply(); });
        chipBox.appendChild(b);
      });
    }
    if (input) input.addEventListener("input", apply);
    apply();
  });

  /* ---------- "New game" bar under the header (always the newest released game) ---------- */
  document.querySelectorAll("[data-new-game]").forEach(function (bar) {
    var g = NEWEST[0]; if (!g) return;
    var page = gamePage(g), ic = safePath(g.icon) || safePath(g.cover);
    var dl = downloadBtn(g, "btn-sm", "Download");
    bar.appendChild(el("div", { class: "container ng-inner" }, [
      el("span", { class: "ng-label", text: "New game" }),
      el("a", { class: "ng-game", href: page }, [
        ic ? el("img", { src: ic, alt: "", width: "40", height: "40" }) : null,
        el("span", { class: "ng-text" }, [el("strong", { text: str(g.title) }), el("span", { text: str(g.short) })])
      ]),
      el("div", { class: "ng-actions" }, [dl, el("a", { class: "btn btn-ghost btn-sm", href: page, text: "Details" })])
    ]));
    bar.hidden = false;
  });

  /* ---------- Ratings + download counts (from /api/ratings and /api/downloads) ---------- */
  var RATINGS = null, DLS = null;
  function fmtCount(n) {
    if (n >= 1e6) return (Math.round(n / 1e5) / 10) + "M";
    if (n >= 1e3) return (Math.round(n / 100) / 10) + "K";
    return String(n);
  }
  function dlCount(g) {
    if (!DLS || !g) return null;
    var u = safeHttps(g.downloads && g.downloads.android);
    return u && typeof DLS[u] === "number" ? DLS[u] : null;
  }
  function fillStats() {
    document.querySelectorAll("[data-stats]").forEach(function (n) {
      var g = gameById(n.getAttribute("data-stats")); if (!g) return;
      var r = RATINGS && RATINGS[g.id], d = dlCount(g), kids = [];
      if (r && r.count) kids.push(el("span", { class: "stars-inline", "aria-label": r.avg + " out of 5 stars from " + r.count + " ratings" }, [el("b", { text: "★ " + r.avg.toFixed(1) }), " (" + fmtCount(r.count) + ")"]));
      if (d !== null) kids.push(el("span", { text: fmtCount(d) + (d === 1 ? " download" : " downloads") }));
      while (n.firstChild) n.removeChild(n.firstChild);
      kids.forEach(function (k, i) { if (i) n.appendChild(document.createTextNode(" · ")); n.appendChild(k); });
      n.hidden = kids.length === 0;
    });
  }
  function getJSON(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  if (document.querySelector("[data-stats], [data-reviews]") || document.querySelector("[data-games-grid]")) {
    getJSON("/api/ratings").then(function (j) { if (j && typeof j === "object" && !j.error) { RATINGS = j; fillStats(); } });
    getJSON("/api/downloads").then(function (j) { if (j && typeof j === "object" && !j.error) { DLS = j; fillStats(); } });
  }

  /* ---------- Reviews section on game pages ---------- */
  document.querySelectorAll("[data-reviews]").forEach(function (box) {
    var g = gameById(box.getAttribute("data-reviews")); if (!g) return;
    var DEV_KEY = "sdx-device-id", device = "";
    try { device = localStorage.getItem(DEV_KEY) || ""; if (!/^[a-f0-9-]{16,64}$/.test(device)) { device = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(16).slice(2)).replace(/[^a-f0-9-]/gi, "").toLowerCase(); localStorage.setItem(DEV_KEY, device); } } catch (e) { device = ""; }
    var avgEl = el("div", { class: "rv-avg", text: "–" }), starsEl = el("div", { class: "rv-stars", "aria-hidden": "true" }), countEl = el("p", { class: "rv-count", text: "No ratings yet" });
    var bars = el("div", { class: "rv-bars" });
    var list = el("ol", { class: "rv-list" });
    var picked = 0, starBtns = [];
    var picker = el("div", { class: "rv-pick", role: "radiogroup", "aria-label": "Your rating" });
    var LABELS = ["Bad", "Okay", "Good", "Very good", "Excellent"];
    var pickLabel = el("span", { class: "rv-pick-label", text: "Tap a star to rate" });
    function paint(n) { starBtns.forEach(function (b, i) { b.classList.toggle("on", i < n); b.setAttribute("aria-checked", i + 1 === picked ? "true" : "false"); }); pickLabel.textContent = n ? LABELS[n - 1] : "Tap a star to rate"; }
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = el("button", { type: "button", class: "rv-star", role: "radio", "aria-checked": "false", "aria-label": n + (n === 1 ? " star" : " stars"), text: "★" });
      b.addEventListener("click", function () { picked = n; paint(n); msg.textContent = ""; });
      b.addEventListener("mouseenter", function () { paint(n); });
      b.addEventListener("mouseleave", function () { paint(picked); });
      starBtns.push(b); picker.appendChild(b);
    })(i);
    var nameIn = el("input", { id: "rv-name", type: "text", maxlength: "40", autocomplete: "nickname", placeholder: "Your name" });
    var textIn = el("textarea", { id: "rv-text", maxlength: "500", rows: "4", placeholder: "What did you like? What should we improve?" });
    var counter = el("span", { class: "rv-counter", text: "0 / 500" });
    textIn.addEventListener("input", function () { counter.textContent = textIn.value.length + " / 500"; });
    var msg = el("p", { class: "rv-msg", role: "status", "aria-live": "polite" });
    var submit = el("button", { type: "submit", class: "btn btn-primary", text: "Submit review" });
    var form = el("form", { class: "rv-form", novalidate: "" }, [
      el("h3", { text: "Rate this game" }),
      el("div", { class: "rv-pick-row" }, [picker, pickLabel]),
      el("label", { for: "rv-name", text: "Name" }), nameIn,
      el("label", { for: "rv-text", text: "Review (optional)" }), textIn, counter,
      el("div", { class: "rv-actions" }, [submit, msg])
    ]);
    function fmtDate(ms) { var d = new Date(ms); return isNaN(d) ? "" : d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
    function render(j) {
      avgEl.textContent = j.count ? j.avg.toFixed(1) : "–";
      starsEl.textContent = ""; var full = Math.round(j.avg || 0);
      for (var s = 1; s <= 5; s++) starsEl.appendChild(el("span", { class: s <= full ? "on" : "", text: "★" }));
      countEl.textContent = j.count ? fmtCount(j.count) + (j.count === 1 ? " rating" : " ratings") : "No ratings yet. Be the first!";
      while (bars.firstChild) bars.removeChild(bars.firstChild);
      for (var k = 5; k >= 1; k--) {
        var n = (j.dist && j.dist[k - 1]) || 0, pct = j.count ? Math.round(n / j.count * 100) : 0;
        var fill = el("span", { class: "rv-fill" }); fill.style.width = pct + "%";
        bars.appendChild(el("div", { class: "rv-bar" }, [el("span", { text: String(k) }), el("span", { class: "rv-track" }, [fill]), el("span", { class: "rv-n", text: fmtCount(n) })]));
      }
      if (j.reviews) {
        while (list.firstChild) list.removeChild(list.firstChild);
        if (!j.reviews.length) list.appendChild(el("li", { class: "rv-empty", text: "No written reviews yet." }));
        j.reviews.forEach(function (r) {
          var st = ""; for (var s = 1; s <= 5; s++) st += s <= r.stars ? "★" : "☆";
          list.appendChild(el("li", { class: "rv-item" }, [
            el("div", { class: "rv-head" }, [el("strong", { text: str(r.name) }), el("span", { class: "rv-item-stars", "aria-label": r.stars + " stars", text: st }), el("time", { text: fmtDate(r.at) })]),
            el("p", { text: str(r.text) })
          ]));
        });
      }
    }
    function load() { getJSON("/api/reviews?game=" + encodeURIComponent(g.id)).then(function (j) { if (j && !j.error) { box.hidden = false; render(j); } }); }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!picked) { msg.textContent = "Please choose 1 to 5 stars."; return; }
      if (!device) { msg.textContent = "Your browser blocked saving. Please allow site storage and try again."; return; }
      submit.disabled = true; msg.textContent = "Sending…";
      fetch("/api/reviews", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game: g.id, stars: picked, name: nameIn.value, text: textIn.value, device: device }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          submit.disabled = false;
          if (!res.ok) { msg.textContent = str(res.j.error) || "Could not send. Please try again."; return; }
          msg.textContent = "Thank you! Your review is live.";
          try { localStorage.setItem("sdx-reviewed-" + g.id, String(picked)); } catch (e2) {}
          load();
          if (RATINGS) { RATINGS[g.id] = { avg: res.j.avg, count: res.j.count }; fillStats(); }
        })
        .catch(function () { submit.disabled = false; msg.textContent = "Network error. Please try again."; });
    });
    try { var prev = parseInt(localStorage.getItem("sdx-reviewed-" + g.id) || "0", 10); if (prev >= 1 && prev <= 5) { picked = prev; paint(prev); submit.textContent = "Update review"; } } catch (e) {}
    box.appendChild(el("h2", { id: "rv-h", text: "Ratings & reviews" }));
    box.appendChild(el("div", { class: "rv-grid" }, [
      el("div", { class: "rv-summary panel" }, [el("div", { class: "rv-score" }, [avgEl, el("div", {}, [starsEl, countEl])]), bars]),
      form
    ]));
    box.appendChild(el("h3", { class: "rv-list-h", text: "Player reviews" }));
    box.appendChild(list);
    load();
  });

  /* ---------- Featured banner (home) ---------- */
  var feat = document.querySelector("[data-featured]");
  if (feat && NEWEST.length) {
    var fImg = feat.querySelector("[data-f-img]"), fMedia = feat.querySelector("[data-f-media]"), fIcon = feat.querySelector("[data-f-icon]"),
        fTitle = feat.querySelector("[data-f-title]"), fDesc = feat.querySelector("[data-f-desc]"), fFacts = feat.querySelector("[data-f-facts]"),
        fDl = feat.querySelector("[data-f-dl]"), fMore = feat.querySelector("[data-f-more]"), fLabel = feat.querySelector("[data-f-label]"), strip = feat.querySelector("[data-f-strip]");
    function fact(label, val) { return val ? el("li", {}, [el("span", { text: label }), document.createTextNode(val)]) : null; }
    function showFeat(g) {
      var page = gamePage(g), a = g.apk || {};
      fImg.src = safePath(g.hero) || safePath(g.cover) || fImg.src; fImg.alt = str(g.title) + " key art";
      fMedia.setAttribute("href", page); fMore.setAttribute("href", page);
      var ic = safePath(g.icon); if (ic) { fIcon.src = ic; fIcon.alt = str(g.title) + " icon"; fIcon.hidden = false; } else fIcon.hidden = true;
      fTitle.textContent = str(g.title); fDesc.textContent = str(g.short);
      fLabel.textContent = g.id === NEW_ID ? "New release" : "Featured";
      while (fFacts.firstChild) fFacts.removeChild(fFacts.firstChild);
      [fact("Genre", str(g.genre)), fact("Released", releaseLabel(g)), fact("Version", str(a.version) ? "v" + str(a.version) : ""), fact("Size", str(a.size))].forEach(function (n) { if (n) fFacts.appendChild(n); });
      var fs = feat.querySelector("[data-f-stats]"); if (fs) { fs.setAttribute("data-stats", str(g.id)); fillStats(); }
      fDl.setAttribute("data-download", str(g.id)); wireDownload(fDl);
      if (strip) strip.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-id") === g.id ? "true" : "false"); });
    }
    if (strip) NEWEST.forEach(function (g) {
      var b = el("button", { type: "button", "data-id": str(g.id), "aria-pressed": "false", "aria-label": "Feature " + str(g.title) }, [
        safePath(g.cover) ? el("img", { src: safePath(g.cover), alt: "", loading: "lazy", width: "960", height: "540" }) : null, el("span", { text: str(g.title) })]);
      b.addEventListener("click", function () { showFeat(g); });
      strip.appendChild(b);
    });
    showFeat(NEWEST[0]);
  }

  /* ---------- Latest releases ---------- */
  document.querySelectorAll("[data-latest]").forEach(function (list) {
    while (list.firstChild) list.removeChild(list.firstChild);
    NEWEST.slice(0, parseInt(list.getAttribute("data-latest") || "4", 10)).forEach(function (g) {
      var page = gamePage(g), a = g.apk || {}, bits = [str(g.genre)];
      if (str(a.version)) bits.push("v" + str(a.version));
      if (str(a.size)) bits.push(str(a.size));
      list.appendChild(el("li", { class: "release" }, [
        el("a", { class: "thumb", href: page, tabindex: "-1", "aria-hidden": "true" }, [coverEl(g, false)]),
        el("div", {}, [
          el("h3", {}, [el("a", { class: "plain", href: page, text: str(g.title) })]),
          el("p", { class: "r-meta", text: bits.filter(Boolean).join(" · ") }),
          el("p", { class: "card-stats", "data-stats": str(g.id), hidden: "" }),
          releaseLabel(g) ? el("span", { class: "r-date", text: "Released " + releaseLabel(g) }) : null
        ]),
        downloadBtn(g, "btn-sm")
      ]));
    });
  });
  document.querySelectorAll("[data-download]").forEach(wireDownload);
  wireDownloadWraps();

  /* ---------- Screenshot gallery + lightbox ---------- */
  var lb, lbImg, lbCap, lbList = [], lbIdx = 0, lbReturn;
  function normShot(x, title, i) {
    if (typeof x === "string") x = { src: x };
    if (!x || typeof x !== "object") return null;
    var src = safePath(x.src); if (!src) return null;
    return { src: src, thumb: safePath(x.thumb) || src, alt: str(x.alt) || (title + " gameplay screenshot " + (i + 1)) };
  }
  document.querySelectorAll("[data-gallery]").forEach(function (box) {
    var g = gameById(box.getAttribute("data-gallery")), title = str(g && g.title);
    var shots = ((g && Array.isArray(g.screenshots)) ? g.screenshots : []).map(function (x, i) { return normShot(x, title, i); }).filter(Boolean);
    var limit = parseInt(box.getAttribute("data-limit") || "0", 10);
    if (!shots.length) {
      var wrap = box.closest("[data-gallery-section]"); if (wrap) wrap.hidden = true; else box.hidden = true;
      return;
    }
    shots.forEach(function (sh, i) {
      if (limit && i >= limit) return;
      var b = el("button", { type: "button", class: "shot", "aria-label": "View larger: " + sh.alt },
        [el("img", { src: sh.thumb, alt: sh.alt, loading: "lazy", decoding: "async", width: "640", height: "360" }), el("span", { class: "zoom", "aria-hidden": "true", text: "\u2922" })]);
      b.addEventListener("click", function () { openLightbox(shots, i); });
      box.appendChild(b);
    });
  });
  function openLightbox(list, i) {
    if (!lb) {
      lbImg = el("img", { alt: "" });
      lbCap = el("p", { class: "lb-cap" });
      var close = el("button", { class: "icon-btn close", "aria-label": "Close", text: "\u00d7" });
      var prev = el("button", { class: "icon-btn nav-btn prev", "aria-label": "Previous screenshot", text: "\u2039" });
      var next = el("button", { class: "icon-btn nav-btn next", "aria-label": "Next screenshot", text: "\u203a" });
      lb = el("div", { class: "lightbox", role: "dialog", "aria-modal": "true", "aria-label": "Screenshot viewer" }, [close, prev, el("figure", { class: "lb-fig" }, [lbImg, lbCap]), next]);
      document.body.appendChild(lb);
      close.addEventListener("click", closeLightbox);
      prev.addEventListener("click", function () { showLb(lbIdx - 1); });
      next.addEventListener("click", function () { showLb(lbIdx + 1); });
      lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-fig")) closeLightbox(); });
      // swipe on touch screens
      var x0 = null;
      lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      lb.addEventListener("touchend", function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50) showLb(lbIdx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
    lbReturn = document.activeElement; lbList = list;
    lb.querySelector(".prev").hidden = lb.querySelector(".next").hidden = list.length < 2;
    showLb(i); lb.classList.add("open"); document.body.classList.add("no-scroll"); lb.querySelector(".close").focus();
  }
  function showLb(i) {
    lbIdx = (i + lbList.length) % lbList.length;
    lbImg.src = lbList[lbIdx].src; lbImg.alt = lbList[lbIdx].alt;
    lbCap.textContent = lbList[lbIdx].alt + "  (" + (lbIdx + 1) + " / " + lbList.length + ")";
  }
  function closeLightbox() { lb.classList.remove("open"); document.body.classList.remove("no-scroll"); if (lbReturn) lbReturn.focus(); }

  /* ---------- Mobile menu ---------- */
  var tog = document.querySelector(".menu-toggle"), links = document.getElementById("nav-links");
  function setMenu(open) {
    links.classList.toggle("open", open);
    tog.setAttribute("aria-expanded", open ? "true" : "false");
    tog.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (tog && links) {
    tog.addEventListener("click", function () { setMenu(!links.classList.contains("open")); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && links.classList.contains("open")) { setMenu(false); tog.focus(); } });
    window.addEventListener("resize", function () { if (window.innerWidth > 860 && links.classList.contains("open")) setMenu(false); });
  }

  /* ---------- Search (local, no network) ---------- */
  var so = document.getElementById("search-overlay");
  if (so) {
    var inp = so.querySelector("input"), res = so.querySelector(".search-results"), opener;
    var pages = [
      { title: "Games", url: "games.html", text: "games catalog all games" },
      { title: "About SDX PLAYS", url: "about.html", text: "about studio team independent game development" },
      { title: "Contact", url: "contact.html", text: "contact email social support" }
    ];
    var items = LIVE.map(function (g) {
      return { title: str(g.title), url: gamePage(g), img: safePath(g.cover), text: (str(g.title) + " " + str(g.short) + " " + (Array.isArray(g.tags) ? g.tags.join(" ") : "")).toLowerCase() };
    }).concat(pages);
    function render(q) {
      q = q.trim().toLowerCase().slice(0, 80);
      while (res.firstChild) res.removeChild(res.firstChild);
      var hits = q ? items.filter(function (it) { return (it.title + " " + it.text).toLowerCase().indexOf(q) > -1; }) : items.slice(0, LIVE.length);
      if (!hits.length) { res.appendChild(el("li", { class: "none", text: "No results for “" + q + "”." })); return; }
      hits.forEach(function (h) {
        res.appendChild(el("li", {}, [el("a", { href: h.url }, [h.img ? el("img", { src: h.img, alt: "" }) : null, el("strong", { text: h.title })])]));
      });
    }
    function openS() { opener = document.activeElement; so.classList.add("open"); inp.value = ""; render(""); inp.focus(); }
    function closeS() { so.classList.remove("open"); if (opener) opener.focus(); }
    document.querySelectorAll("[data-open-search]").forEach(function (b) { b.addEventListener("click", openS); });
    so.querySelector(".close").addEventListener("click", closeS);
    so.addEventListener("click", function (e) { if (e.target === so) closeS(); });
    inp.addEventListener("input", function () { render(inp.value); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (so.classList.contains("open")) closeS(); if (lb && lb.classList.contains("open")) closeLightbox(); }
      if (lb && lb.classList.contains("open")) { if (e.key === "ArrowRight") showLb(lbIdx + 1); if (e.key === "ArrowLeft") showLb(lbIdx - 1); }
      if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openS(); }
    });
  }

  /* ---------- Hero slider (pauses when hidden / reduced motion) ---------- */
  var hero = document.querySelector("[data-slider]");
  if (hero) {
    var slides = hero.querySelectorAll(".hero-slide"), dots = hero.querySelector(".hero-dots"), cur = 0, timer;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function go(i) {
      slides[cur].classList.remove("is-active"); slides[cur].setAttribute("aria-hidden", "true");
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add("is-active"); slides[cur].removeAttribute("aria-hidden");
      if (dots) dots.querySelectorAll("button").forEach(function (d, k) { d.setAttribute("aria-current", k === cur ? "true" : "false"); });
    }
    function stop() { clearInterval(timer); timer = null; }
    function auto() { stop(); if (!reduce && !document.hidden) timer = setInterval(function () { go(cur + 1); }, 8000); }
    if (slides.length > 1 && dots) {
      slides.forEach(function (_, k) {
        var d = el("button", { type: "button", "aria-label": "Show slide " + (k + 1) });
        d.addEventListener("click", function () { go(k); auto(); });
        dots.appendChild(d);
      });
      go(0); auto();
      hero.addEventListener("mouseenter", stop);
      hero.addEventListener("mouseleave", auto);
      hero.addEventListener("focusin", stop);
      document.addEventListener("visibilitychange", function () { document.hidden ? stop() : auto(); });
    }
  }

  /* ---------- Back to top ---------- */
  var tt = document.querySelector(".to-top"), ticking = false;
  if (tt) window.addEventListener("scroll", function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { tt.classList.toggle("show", window.scrollY > 600); ticking = false; });
  }, { passive: true });
  document.querySelectorAll(".to-top, .js-top").forEach(function (b) { b.addEventListener("click", function () { window.scrollTo({ top: 0 }); }); });
  var y = document.getElementById("year"); if (y) y.textContent = String(new Date().getFullYear());
})();
