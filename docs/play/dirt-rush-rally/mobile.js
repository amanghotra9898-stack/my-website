// Mobile helpers: landscape hint in portrait, fullscreen + landscape lock on first tap.
(function () {
  var isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  var hint = document.getElementById("rotate-hint");
  function check() {
    var portrait = window.innerHeight > window.innerWidth;
    if (hint) hint.hidden = !(isTouch && portrait);
  }
  window.addEventListener("resize", check);
  window.addEventListener("orientationchange", check);
  check();
  if (!isTouch) return;
  var done = false;
  function goFull() {
    if (done) return; done = true;
    var el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      var p = req.call(el, { navigationUI: "hide" });
      var lock = function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {}); };
      if (p && p.then) p.then(lock).catch(function () {}); else lock();
    } catch (e) {}
  }
  document.addEventListener("touchend", goFull, { once: true, passive: true });
})();
