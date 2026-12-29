// Custo por quadro no pior caso (chefe, 8 armas, 3 bolas). Uso: node tests/perf.js <caminho do playwright>
const { chromium } = require(process.argv[2]), path = require("path");
(async () => {
  const br = await chromium.launch({ channel: "chrome", headless: true }); const c = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await c.route(/audius/, (r) => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(8000);
  await p.goto("file:///" + path.join(__dirname, "../index.html").replace(/\\/g, "/")); await p.click("#modal .big");
  await p.evaluate(() => { const s = G.s; s.perm = { balls: 2, slots: 5 }; s.team = ["gold"]; ["red", "lion"].forEach((k) => { s.cards[k] = { lv: 1, c: 0 }; s.team.push(k); }); s.weapons = { impact: 12, jah: 12, vinyl: 12, laser: 12, nova: 8, drone: 11, leaf: 11, hole: 11 }; s.offer = null; s.ups.dmg = 9; s.best = 9; s.n = 9; G.load(9); });
  await p.waitForTimeout(2500); const cd = await c.newCDPSession(p); await cd.send("Profiler.enable"); await cd.send("Profiler.start");
  const f = await p.evaluate(() => new Promise((r) => { const d = []; let l = performance.now(), t0 = l; const k = (t) => { d.push(t - l); l = t; if (t - t0 > 4000) { d.sort((a, b) => a - b); r({ fps: (d.length / 4).toFixed(0), mediana: d[d.length >> 1].toFixed(1), p95: d[Math.floor(d.length * 0.95)].toFixed(1) }); } else requestAnimationFrame(k); }; requestAnimationFrame(k); }));
  const { profile: P } = await cd.send("Profiler.stop"), T = {}, dt = P.timeDeltas; P.samples.forEach((s, i) => (T[s] = (T[s] || 0) + dt[i])); const F = {}; P.nodes.forEach((n) => { const k = n.callFrame.functionName || "(anon)"; F[k] = (F[k] || 0) + (T[n.id] || 0) / 1000; });
  console.log(f, "GPU:", await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl"), e = g && g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; })); console.log(Object.entries(F).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + " " + v.toFixed(0) + "ms").join(" | ")); await br.close();
})();
