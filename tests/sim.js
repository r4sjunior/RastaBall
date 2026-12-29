// Balanceamento: joga sozinho e mostra o ritmo. Uso: node tests/sim.js [horas] [--formas]
const C = require("../js/core.js");
if (process.argv.includes("--formas")) { for (const n of [0,1,2,3,5,6,7,8,10,11,12,13,15]) { const c = C.buildColony(n); console.log(n, c.name, c.total); for (let y = 0; y < c.H; y++) { let l = ""; for (let x = 0; x < c.W; x++) { const i = y * c.W + x; l += c.max[i] ? "#%o"[C.PALETTES[c.sector % 7].indexOf(c.color[i])].repeat(2) : "  "; } console.log(l); } } process.exit(); }
const hours = +process.argv[2] || 2, g = new C.Game(null, 42), s = g.s; let last = 0, run = 0, lastClear = 0, bad = 0, buy = 0;
const hm = (t) => `${Math.floor(t / 3600)}h${String(Math.floor(t / 60) % 60).padStart(2, 0)}m${String(Math.floor(t % 60)).padStart(2, 0)}`;
while (g.t < hours * 3600) {
  g.step(1 / 60); buy -= 1 / 60; if (buy <= 0) { buy = 0.5; g.autoBuy(); if (s.offer) g.pick(s.offer[0]); s.missions.forEach((m, i) => m.p >= m.g && g.claimMission(i)); while (s.chests) g.openChest(); }
  for (const b of g.balls) if (!isFinite(b.x + b.y + b.vx) || b.x < -12 || b.y < -12 || b.x > g.c.W + 12 || b.y > g.c.H + 12) bad++;
  for (const e of g.ev) if (e.type === "clear") { console.log(hm(g.t), `P${s.prestiges} colônia ${e.n}${e.boss ? "*" : ""} em ${(g.t - lastClear).toFixed(0)}s  vibes/s ${C.fmt(s.rate)} dmg L${s.ups.dmg} armas ${JSON.stringify(s.weapons)}`); lastClear = g.t; }
  g.ev.length = 0;
  if (g.t - lastClear > 200 && g.zionGain()) { const z = g.prestige(); lastClear = g.t; const ord = ["auto", "pdmg", "pvibes", "balls", "slots", "pcrit", "penergy"]; let ok = true; while (ok) { ok = false; for (const k of ord.sort((a, b) => g.pCost(a) - g.pCost(b))) if (g.buyP(k)) { ok = true; break; } } console.log("=== PRESTÍGIO +" + z, JSON.stringify(s.perm)); }
}
console.log("bola fora da arena:", bad, "| melhor", s.best, "| prestígios", s.prestiges, "| cartas", JSON.stringify(s.cards));
