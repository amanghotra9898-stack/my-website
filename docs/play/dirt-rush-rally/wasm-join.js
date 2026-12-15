// Joins the engine (.wasm), shipped in parts to stay under the host's 25 MB per-file limit.
(function () {
  var PARTS = ["index.wasm.part0","index.wasm.part1","index.wasm.part2"];
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.split("?")[0].endsWith("index.wasm")) {
      return Promise.all(PARTS.map(function (p) {
        return origFetch(p).then(function (r) { if (!r.ok) throw new Error("Could not load " + p); return r.arrayBuffer(); });
      })).then(function (bufs) {
        var blob = new Blob(bufs, { type: "application/wasm" });
        return new Response(blob, { status: 200, headers: { "Content-Type": "application/wasm", "Content-Length": String(blob.size) } });
      });
    }
    return origFetch(input, init);
  };
})();
