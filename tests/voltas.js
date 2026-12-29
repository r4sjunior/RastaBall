// Ritmo de longo prazo: tempo de cada fase por volta. Uso: node tests/voltas.js <semente> [horas]
const C = require("../js/core.js"), g = new C.Game(null, +process.argv[2] || 1), s = g.s, H = +process.argv[3] || 12, wall = Date.now(); let n = -1, L = 0, t0 = 0, buy = 0, row = [], all = [], bad = 0, dt = 1 / 30, win = 0;
const end = () => console.log(`volta ${L + 1}: ${row.map((x) => x.toFixed(1)).join(" ")} min | armas ${Object.keys(s.weapons).length} bola nv ${s.ups.dmg} | ${(g.t / 3600).toFixed(1)}h`);
while (g.t < H * 3600 && Date.now() - wall < 50000 && !win) {
  if (s.n !== n) { if (n >= 0 && s.n === n + 1) { const m = (g.t - t0) / 60; row.push(m); all.push(m); if (n + 1 >= C.B.LAST) win = L + 1; } n = s.n; t0 = g.t; }
  g.step(dt); g.ev.length = 0; if ((buy -= dt) <= 0) { buy = 1; let q = 0; while (g.autoBuy() && q++ < 30); if (s.offer) g.pick(s.offer[0]); s.missions.forEach((m, i) => m.p >= m.g && g.claimMission(i)); while (s.chests) g.openChest(); }
  // recomeça quando a fase passa de 16 min (25 no chefe)
  if (g.zionGain() && (g.t - t0) / 60 > (g.c.boss ? 25 : 16)) { end(); g.prestige(); L++; row = []; n = -1; let ok = 1; while (ok) { ok = 0; for (const k of ["auto", "pdmg", "slots", "balls", "pvibes", "pcrit", "penergy"].sort((a, b) => g.pCost(a) - g.pCost(b))) if (g.buyP(k)) { ok = 1; break; } } }
}
end(); all.sort((a, b) => a - b); console.log(`semente ${process.argv[2]}: ${all.length} fases, mínima ${all[0].toFixed(1)} min, mediana ${all[all.length >> 1].toFixed(1)}, máxima ${all[all.length - 1].toFixed(1)} | melhor fase ${s.best} | ${win ? "terminou na volta " + win : "não terminou"} | ${JSON.stringify(s.perm)}`);
