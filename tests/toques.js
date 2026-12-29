// Batidas médias por bloco ao COMEÇAR cada fase, jogando sozinho. Uso: node tests/toques.js <semente>
const C = require("../js/core.js"), g = new C.Game(null, +process.argv[2] || 1), out = []; let buy = 0, n = -1, t0 = 0;
while (g.t < 1500 && g.s.n < 21) { if (g.s.n !== n) { if (n >= 0) out[out.length - 1] += ` ${(g.t - t0).toFixed(0)}s`; n = g.s.n; t0 = g.t; out.push(`f${n + 1}:${(C.B.hp(n) / g.dmg()).toFixed(1)}`); } g.step(1 / 60); g.ev.length = 0; if ((buy -= 1 / 60) <= 0) { buy = 0.5; g.autoBuy(); if (g.s.offer) g.pick(g.s.offer[0]); } }
console.log("semente", process.argv[2], out.join(" | "));
