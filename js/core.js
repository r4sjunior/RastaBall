// RASTABALL — núcleo do jogo (física, armas, economia). Sem DOM: roda também no Node (tests/).
(function (root) {
  "use strict";
  const AV = root.AVATARS || (typeof require !== "undefined" ? require("./avatars.js") : []);
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ─── Tipos de bloco ───────────────────────────────────────────────────────
  const T = { NORMAL: 0, BOMB: 1, GOLD: 2, ENERGY: 3 };

  // ─── Balanceamento ────────────────────────────────────────────────────────
  const B = {
    U: 2,                      // blocos por "metro": 2 = metade do tamanho original
    BOSSES: 7,
    SECTOR: 5,                 // a cada 5 colônias, um CryptoRasta gigante
    DMG: 10,                   // dano da bola no nível 0
    HITS: 6,                   // batidas para quebrar um bloco no começo
    MIN_HITS: 5,               // por mais forte que o jogador fique, um bloco nunca cai com menos que isso
    BALL: 0.25,                // raio em blocos: diâmetro = metade de um quadradinho
    SPLASH: 0.4,               // parte do dano que passa aos blocos encostados
    EXTRA: 0.5,                // peso das bolas extras em relação à principal
    LAST: 35,                  // fases até libertar os 7 Rastas gigantes
    hp: (n) => B.DMG * 1.1 * B.HITS * Math.pow(1.87, n),
    vibes: (n) => Math.pow(1.35, n),
    blocks: (n) => Math.min(1800, 1100 + 80 * n), // toda forma cresce até ter pelo menos isto,
    milestone: 20,
    zion: (n) => (n < 5 ? 0 : Math.floor(0.35 * Math.pow(n, 1.6))),
    ENERGY_MAX: 100,
  };

  // ─── Melhorias compradas com VIBES ────────────────────────────────────────
  const UPS = {
    dmg:   { base: 20, g: 1.12, max: Infinity },
    speed: { base: 60, g: 1.25, max: 25 },
    crit:  { base: 60, g: 1.22, max: 25 },
    vibes: { base: 80, g: 1.16, max: Infinity },
  };
  // k = dano relativo ao da bola; cd = recarga (s)
  const WEAPONS = {
    impact: { k: 0.12, cd: 0,   color: "#f59e0b" },
    jah:    { k: 0.36,  cd: 1.9, color: "#22d3ee" },
    vinyl:  { k: 0.8,  cd: 0,   color: "#a855f7" },
    laser:  { k: 0.075,  cd: 2.4, color: "#ef4444" },
    nova:   { k: 0.85,  cd: 3.8, color: "#FFD700" },
    drone:  { k: 0.8,  cd: 1.9, color: "#f472b6" },
    smoke:  { k: 3.0,  cd: 5.0, color: "#a3e635" },
    hole:   { k: 0.08,  cd: 8.0, color: "#818cf8" },
    leaf:   { k: 1.0,  cd: 2.0, color: "#22c55e" },
    tetro:  { k: 0.036,  cd: 3.4, color: "#3b82f6" },
  };
  const WKEYS = Object.keys(WEAPONS);

  // ─── Melhorias permanentes, compradas com ZION ────────────────────────────
  const PERM = {
    auto:    { base: 3,  g: 1,    max: 1 },
    pdmg:    { base: 3,  g: 1.22, max: 60 },
    pvibes:  { base: 3,  g: 1.28, max: 60 },
    balls:   { base: 40, g: 4,    max: 2 },
    slots:   { base: 12, g: 1.9,  max: 5 },
    pcrit:   { base: 6,  g: 1.7,  max: 15 },
    penergy: { base: 5,  g: 1.7,  max: 12 },
    offt:    { base: 5,  g: 1.8,  max: 10 },
    offe:    { base: 5,  g: 1.8,  max: 10 },
  };

  // ─── RASTAS (cartas). fx = [atributo, base, por nível] ────────────────────
  const RASTAS = [
    { id: "gold",   name: "GOLDEN DREAD", color: "#f59e0b", fx: ["dmg", 0.1, 0.03] },
    { id: "fedora", name: "SELECTA",      color: "#94a3b8", fx: ["crit", 0.03, 0.01] },
    { id: "tam",    name: "ROOTS ELDER",  color: "#22d3ee", fx: ["boss", 0.15, 0.05] },
    { id: "purple", name: "PURPLE CAP",   color: "#c084fc", fx: ["speed", 0.08, 0.02] },
    { id: "red",    name: "RED FYAH",     color: "#ef4444", fx: ["bomb", 0.3, 0.1] },
    { id: "bones",  name: "BONES",        color: "#e5e7eb", fx: ["weapon", 0.08, 0.03] },
    { id: "lion",   name: "LION MANE",    color: "#FFD700", fx: ["vibes", 0.12, 0.05] },
  ];
  const cardNeed = (lv) => lv + 1; // cópias para subir de nível

  // ─── RIDDIMS (protocolos) ─────────────────────────────────────────────────
  const RIDDIMS = {
    fyah:    { cost: 30, dur: 8,  cd: 16, need: 1, color: "#ef4444" },
    quake:   { cost: 25, dur: 9,  cd: 14, need: 2, color: "#a855f7" },
    dub:     { cost: 35, dur: 0,  cd: 12, need: 3, color: "#f59e0b" },
    harvest: { cost: 40, dur: 10, cd: 22, need: 4, color: "#22c55e" },
  };

  const MISSIONS = {
    blocks:  (k) => 600 + k * 400,
    bombs:   (k) => 8 + k * 5,
    colonies:(k) => 1 + Math.floor(k * 0.5),
    ups:     (k) => 15 + k * 10,
    dash:    (k) => 10 + k * 5,
    riddims: (k) => 6 + k * 4,
    bosses:  (k) => 1 + Math.floor(k / 4),
    combo:   (k) => 25 + k * 10,
  };
  const MKEYS = Object.keys(MISSIONS);

  // ─── Formas das colônias. Coordenadas -1..1; devolvem 0 (vazio) ou cor 1..3
  const inv = (rows) => (x, y) => { const c = Math.floor((x + 1) * 4), r = Math.floor((y + 1) * 4); return (rows[r] || "")[c] === "X" ? 1 + (r > 4 ? 2 : r > 2 ? 1 : 0) : 0; };
  const band = (y) => (y < -0.33 ? 1 : y < 0.33 ? 2 : 3);
  const seg = (px, py, ax, ay, bx, by) => { const t = clamp(((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); return [Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)), t]; };
  const SHAPES = [
    ["heart", (x, y) => { const X = x * 1.2, Y = -y * 1.2 + 0.12, a = X * X + Y * Y - 1; return a * a * a - X * X * Y * Y * Y < 0 ? band(y + (x * 0.25)) : 0; }],
    ["invader", inv(["..X..X..", "...XX...", "..XXXX..", ".XX..XX.", "XXXXXXXX", "X.XXXX.X", "X.X..X.X", "...XX..."])],
    ["vinyl", (x, y) => { const r = Math.hypot(x, y); return r > 1.02 || r < 0.12 ? 0 : r < 0.42 ? 1 : Math.floor(r * 9) % 2 ? 2 : 3; }],
    ["leaf", (x, y) => { // folha: 7 pontas
      const oy = 0.42; if (Math.abs(x) < 0.07 && y >= oy) return 1; let best = 0;
      [[0, 1.4], [0.62, 1.22], [-0.62, 1.22], [1.2, 0.98], [-1.2, 0.98], [1.85, 0.62], [-1.85, 0.62]].forEach(([a, L]) => { const dx = x * Math.cos(a) + (y - oy) * Math.sin(a), dy = -(y - oy) * Math.cos(a) + x * Math.sin(a); const t = dy / L; if (t > -0.02 && t < 1 && Math.abs(dx) < 0.19 * Math.sin(Math.PI * Math.pow(clamp(t, 0, 1), 0.8)) + 0.02) best = Math.abs(dx) < 0.05 ? 2 : best || 3; });
      return best; }],
    ["speaker", (x, y) => { if (Math.abs(x) > 0.72) return 0; const a = Math.hypot(x, y - 0.38), b = Math.hypot(x, y + 0.52); if (a < 0.2 || b < 0.1) return 1; if (a < 0.5 || b < 0.3) return 2; return 3; }],
    ["note", (x, y) => { const e = (cx, cy) => ((x - cx) / 0.36) ** 2 + ((y - cy) / 0.27) ** 2 < 1; if (e(-0.55, 0.7) || e(0.45, 0.5)) return 1; if ((Math.abs(x + 0.27) < 0.1 && y < 0.7 && y > -0.75) || (Math.abs(x - 0.72) < 0.1 && y < 0.5 && y > -0.95)) return 2; const l = -0.75 - (x + 0.27) * 0.2; return x > -0.36 && x < 0.82 && y > l - 0.08 && y < l + 0.32 ? 3 : 0; }],
    ["octopus", inv(["..XXXX..", ".XXXXXX.", "XXXXXXXX", "XX.XX.XX", "XXXXXXXX", "..X..X..", ".X.XX.X.", "X.X..X.X"])],
    ["star", (x, y) => { const a = Math.atan2(x, -y - 0.05), r = Math.hypot(x, y + 0.05), s = TAU / 5, m = Math.abs((((a % s) + s) % s) - s / 2) / (s / 2); const R = 0.44 + 0.62 * m; return r > R ? 0 : r < R * 0.45 ? 1 : r < R * 0.75 ? 2 : 3; }],
    ["drum", (x, y) => { const w = y < 0.1 ? 0.78 - (y + 1) * 0.36 : 0.38 + (y - 0.1) * 0.3; if (Math.abs(x) > w) return 0; if (y < -0.72) return 2; if (y < 0.1) return (Math.floor((x / w) * 3 + 9 + (y > -0.3 ? 1 : 0)) % 2) ? 1 : 3; return y < 0.22 ? 2 : 1; }],
    ["palm", (x, y) => { const tx = 0.12 * Math.cos((y + 0.3) * 2); if (y > -0.3 && Math.abs(x - tx + 0.05) < 0.1) return 1; if (y > 0.82 && Math.abs(x) < 0.7) return 2; let v = 0; [[-0.95, -0.1], [-0.85, -0.6], [-0.3, -0.98], [0.42, -0.95], [0.9, -0.5], [0.95, 0]].forEach(([bx, by]) => { const [d, t] = seg(x, y, 0.08, -0.35, bx, by); if (d < 0.17 * (1 - t * 0.6)) v = 3; }); return v; }],
    ["skull", inv(["..XXXX..", ".XXXXXX.", "XXXXXXXX", "X..XX..X", "XXXXXXXX", ".XX..XX.", ".X.XX.X.", "X......X"])],
    ["crown", (x, y) => { if (y > 0.35) return y < 0.8 && Math.abs(x) < 0.9 ? (y > 0.5 && Math.abs(((x + 2) % 0.6) - 0.3) < 0.12 ? 1 : 2) : 0; const p = Math.abs((((x + 0.9) % 0.6) + 0.6) % 0.6 - 0.3) / 0.3; return Math.abs(x) < 0.9 && y > -0.65 + (1 - p) * -0 + p * 0.75 ? (y < -0.3 ? 1 : 2) : 0; }],
  ];
  // paletas por setor: sempre a trinca rasta + neons do Rastetris
  const PALETTES = [
    ["#ef4444", "#FFD700", "#22c55e"], ["#f472b6", "#a855f7", "#3b82f6"], ["#FFD700", "#f59e0b", "#ef4444"],
    ["#22d3ee", "#3b82f6", "#a855f7"], ["#a3e635", "#22c55e", "#15803d"], ["#ffffff", "#22d3ee", "#22c55e"], ["#ef4444", "#f472b6", "#FFD700"],
  ];
  // a primeira passada é escolhida a dedo; depois segue em ciclo
  const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // arsenal = quanto o jogador rende hoje em relação ao kit inicial (1 bola, 3 armas); sobe só o piso de batidas
function buildColony(n, arsenal = 1) {
    const R = rng(n * 7919 + 13), boss = n % B.SECTOR === B.SECTOR - 1, sector = Math.floor(n / B.SECTOR);
    let W, H, cells = [], name, rasta = -1, glyph;
    if (boss) {
      rasta = sector % B.BOSSES; const a = AV[rasta]; W = H = 48; name = "boss";
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const i = (y >> 1) * 24 + (x >> 1); cells.push({ color: a.pal[a.px.charCodeAt(i) - 48], bg: a.bg[i] === "1" }); }
    } else {
      const s = SHAPES[ORDER[(n - sector) % ORDER.length]]; name = s[0]; const pal = PALETTES[sector % PALETTES.length];
      const step = /invader|octopus|skull/.test(name) ? 8 : 2;
      for (let q = step === 8 ? 32 : 30; q <= 64; q += step) { W = H = q; cells = []; let tot = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = s[1](((x + 0.5) / W) * 2 - 1, ((y + 0.5) / H) * 2 - 1); if (v) tot++; cells.push(v ? { color: pal[v - 1] } : null); } if (tot >= B.blocks(n)) break; }
    }
    const hp = B.hp(n), c = { n, W, H, name, boss, rasta, sector, hp: new Float64Array(W * H), max: new Float64Array(W * H), cap: new Float64Array(W * H), type: new Uint8Array(W * H), color: new Array(W * H), weak: new Float64Array(W * H), total: 0, alive: 0 };
    cells.forEach((k, i) => {
      if (!k) return; const jitter = 0.9 + R() * 0.09;
      c.max[i] = c.hp[i] = hp * jitter * (boss ? (k.bg ? 0.6 : 1) : 1); c.cap[i] = hp / (B.MIN_HITS * arsenal * (n ? 1.15 : 1)) * (boss && k.bg ? 0.6 : 1); c.color[i] = k.color; c.total++;
      const r = R(); c.type[i] = r < 0.011 ? T.BOMB : r < 0.017 ? T.GOLD : r < 0.024 ? T.ENERGY : 0;
    });
    c.alive = c.total; return c;
  }

  const fresh = () => ({
    v: 2, vibes: 0, zion: 0, n: 0, best: 0, ups: { dmg: 0, speed: 0, crit: 0, vibes: 0 }, weapons: {}, offer: null,
    perm: {}, cards: { gold: { lv: 1, c: 0 } }, team: ["gold"], energy: 40, autoR: true, autoU: true, boostAt: 0, boostEnd: 0,
    missions: [], mk: 0, chests: 0, prestiges: 0, runClears: 0, broken: "", rate: 0, last: 0,
    stats: { blocks: 0, bosses: 0, maxCombo: 0, time: 0 }, opt: { music: true, sfx: true, vol: 0.5, zoom: true, lang: null, shake: true },
  });

  class Game {
    constructor(save, seed) {
      const f = fresh(); if (save && save.v === 1) save = { v: 2, cards: save.cards, team: save.team.slice(0, 1), opt: save.opt }; // economia nova: ficam os Rastas e os ajustes
      this.s = save ? Object.assign(f, save, { ups: Object.assign(f.ups, save.ups), stats: Object.assign(f.stats, save.stats), opt: Object.assign(f.opt, save.opt) }) : f;
      this.R = rng(seed || Date.now()); this.t = 0; this.ev = [];
      this.act = {}; this.cd = {}; this.wcd = {}; this.combo = 0; this.comboT = 0; this.autoT = 0; this.offerT = 0; this.rateAcc = 0; this.rateT = 0;
      while (this.s.missions.length < 3) this.addMission();
      this.load(this.s.n, this.s.broken);
      if (!Object.keys(this.s.weapons).length) this.checkOffer();
    }
    emit(type, o) { if (type !== "hit" || this.ev.length < 1500) this.ev.push(Object.assign({ type }, o)); }

    // ─── Atributos derivados ───────────────────────────────────────────────
    fx(key) { let v = 0; for (const id of this.s.team) { const c = this.s.cards[id], d = RASTAS.find((r) => r.id === id); if (c && d.fx[0] === key) v += d.fx[1] + d.fx[2] * (c.lv - 1); } return v; }
    P(k) { return this.s.perm[k] || 0; }
    // Curvas suaves: +7% por nível da bola, +4% por nível de arma. Sem dobras.
    dmg(lv = this.s.ups.dmg) { return B.DMG * Math.pow(1.07, lv) * Math.pow(1.15, this.P("pdmg")) * (1 + this.fx("dmg")) * (this.act.fyah > 0 ? 1.5 : 1); }
    wmul(k, lv = this.s.weapons[k]) { return Math.pow(1.04, lv - 1); }
    wpow(k, lv = this.s.weapons[k]) { return WEAPONS[k].k * this.wmul(k, lv); }
    wtier(k) { return Math.min(3, Math.floor((this.s.weapons[k] || 0) / 20)); }
    crit() { return Math.min(0.5, 0.05 + this.s.ups.crit * 0.01 + this.P("pcrit") * 0.01 + this.fx("crit")); }
    speed() { return 30 * (1 + this.s.ups.speed * 0.015 + this.fx("speed")); }
    vmul(lv = this.s.ups.vibes) { return Math.pow(1.05, lv) * Math.pow(1.15, this.P("pvibes")) * (1 + this.fx("vibes")); }
    boosted() { return this.s.boostEnd > Date.now(); }
    arsenal() { return Math.max(1, (5 + 1.8 * Object.keys(this.s.weapons).length + 3 * (this.s.team.length - 1)) / 9.8); }
    slots() { return 3 + this.P("slots"); }
    maxTeam() { return 1 + this.P("balls"); }
    offlineCap() { return (2 + this.P("offt")) * 3600; }
    offlineEff() { return 0.25 + 0.05 * this.P("offe"); }

    // ─── Loja ──────────────────────────────────────────────────────────────
    upCost(k, lv = this.s.ups[k]) { return Math.ceil(UPS[k].base * Math.pow(UPS[k].g, lv)); }
    wCost(k, lv = this.s.weapons[k]) { return Math.ceil(30 * Math.pow(1.12, lv - 1)); }
    pCost(k) { return Math.ceil(PERM[k].base * Math.pow(PERM[k].g, this.P(k))); }
    buyUp(k) { const c = this.upCost(k); if (this.s.ups[k] >= UPS[k].max || this.s.vibes < c) return false; this.s.vibes -= c; this.s.ups[k]++; this.mission("ups", 1); this.emit("buy", { mile: this.s.ups[k] % B.milestone === 0 && k === "dmg" }); return true; }
    buyW(k) { const c = this.wCost(k); if (!this.s.weapons[k] || this.s.vibes < c) return false; this.s.vibes -= c; this.s.weapons[k]++; this.mission("ups", 1); this.emit("buy", { mile: this.s.weapons[k] % B.milestone === 0 }); return true; }
    buyP(k) { const c = this.pCost(k); if (this.P(k) >= PERM[k].max || this.s.zion < c) return false; this.s.zion -= c; this.s.perm[k] = this.P(k) + 1; this.emit("buy", { mile: true }); if (k === "balls") { const free = RASTAS.find((r) => this.s.cards[r.id] && !this.s.team.includes(r.id)); if (free) this.s.team.push(free.id); this.syncBalls(); } if (k === "slots") this.checkOffer(); return true; }

    checkOffer() {
      const own = Object.keys(this.s.weapons); if (this.s.offer || own.length >= Math.min(this.slots(), 1 + this.s.runClears, WKEYS.length)) return;
      const pool = WKEYS.filter((k) => !own.includes(k)); const a = pool.splice(Math.floor(this.R() * pool.length), 1)[0], b = pool[Math.floor(this.R() * pool.length)];
      this.s.offer = b ? [a, b] : [a]; this.offerT = 0; this.emit("offer");
    }
    pick(k) { if (!this.s.offer || !this.s.offer.includes(k)) return; this.s.weapons[k] = 1; this.s.offer = null; this.wcd[k] = 0.5; this.emit("weapon", { k }); this.checkOffer(); }

    addMission() { const used = this.s.missions.map((m) => m.k), pool = MKEYS.filter((k) => !used.includes(k)); const k = pool[Math.floor(this.R() * pool.length)]; this.s.missions.push({ k, p: 0, g: MISSIONS[k](Math.floor(this.s.mk / 3)) }); }
    mission(k, n) { for (const m of this.s.missions) if (m.k === k && m.p < m.g) { m.p = k === "combo" ? Math.max(m.p, n) : m.p + n; if (m.p >= m.g) { m.p = m.g; this.emit("mission"); } } }
    claimMission(i) { const m = this.s.missions[i]; if (!m || m.p < m.g) return false; this.s.missions.splice(i, 1); this.s.mk++; this.addMission(); this.s.chests++; this.emit("chest"); return true; }
    giveCard(id) { const c = this.s.cards[id]; if (!c) { this.s.cards[id] = { lv: 1, c: 0 }; if (this.s.team.length < this.maxTeam()) { this.s.team.push(id); this.syncBalls(); } return { id, isNew: true, lv: 1 }; } c.c++; let up = false; if (c.c >= cardNeed(c.lv)) { c.c -= cardNeed(c.lv); c.lv++; up = true; } return { id, up, lv: c.lv }; }
    openChest() { if (this.s.chests < 1) return null; this.s.chests--; return this.giveCard(RASTAS[Math.floor(this.R() * RASTAS.length)].id); }
    toggleTeam(id) { const t = this.s.team, i = t.indexOf(id); if (!this.s.cards[id]) return; if (i >= 0) { if (t.length > 1) t.splice(i, 1); } else { if (t.length >= this.maxTeam()) t.pop(); t.push(id); } this.syncBalls(); }

    zionGain() { return B.zion(this.s.runClears); }
    prestige() {
      const g = this.zionGain(); if (!g) return 0; const s = this.s, f = fresh();
      s.zion += g; s.prestiges++; s.vibes = 0; s.n = 0; s.runClears = 0; s.ups = f.ups; s.weapons = {}; s.offer = null; s.broken = ""; s.rate = 0; s.energy = 60;
      this.rateAcc = 0; this.rateT = 0; this.act = {}; this.cd = {}; this.wcd = {}; this.load(0); this.checkOffer(); this.emit("prestige", { g }); return g;
    }
    useBoost() { const now = Date.now(); if (now < this.s.boostAt) return false; this.s.boostEnd = now + 180e3; this.s.boostAt = now + 600e3; this.emit("riddim", { k: "boost" }); return true; }

    // ─── Colônia ───────────────────────────────────────────────────────────
    load(n, broken) {
      const c = (this.c = buildColony(n, this.arsenal())); this.later = []; this.clouds = []; this.holes = []; this.shots = []; this.tetros = []; this.done = 0; this.orbit = this.orbit || 0;
      if (broken && broken.length === c.hp.length) { for (let i = 0; i < broken.length; i++) if (broken[i] === "1" && c.max[i]) { c.hp[i] = 0; c.alive--; } if (!c.alive) { for (let i = 0; i < c.hp.length; i++) c.hp[i] = c.max[i]; c.alive = c.total; } }
      this.balls = []; this.syncBalls(); this.drone = { x: c.W / 2, y: -6 }; this.emit("colony", { n });
    }
    syncBalls() {
      const c = this.c; this.balls = this.s.team.map((id, i) => { const o = this.balls[i]; if (o) { o.id = id; return o; } return { id, x: c.W / 2 + (i - 0.5) * 6, y: -8 - i * 4, vx: this.R() * 12 - 6, vy: 12, r: B.BALL, free: 0, tgt: -1, dash: 0, sq: 0 }; });
    }
    saveData() { let b = ""; const c = this.c; for (let i = 0; i < c.hp.length; i++) b += c.max[i] && !(c.hp[i] > 0) ? "1" : "0"; this.s.broken = this.done ? "" : b; this.s.last = Date.now(); return this.s; }

    nearest(x, y, maxd = 1e9, skip) { const c = this.c; let b = -1, bd = maxd * maxd; for (let i = 0; i < c.hp.length; i++) if (c.hp[i] > 0 && !(skip && skip.has(i))) { const dx = (i % c.W) + 0.5 - x, dy = ((i / c.W) | 0) + 0.5 - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; } } return b; }
    randomBlock(x, y, r) { const l = this.inR(x, y, r); return l.length ? l[Math.floor(this.R() * l.length)] : this.nearest(x, y); }
    inR(x, y, r) { const c = this.c, out = []; for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(c.H - 1, Math.floor(y + r)); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(c.W - 1, Math.floor(x + r)); i++) { const k = j * c.W + i; if (c.hp[k] > 0 && (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= r * r) out.push(k); } return out; }
    pos(i) { return [(i % this.c.W) + 0.5, ((i / this.c.W) | 0) + 0.5]; }
    area(x, y, r, d, src, delayPer = 0, k = 1) { for (const i of this.inR(x, y, r)) { if (delayPer) { const [a, b] = this.pos(i); this.later.push({ t: Math.hypot(a - x, b - y) * delayPer, i, d, src, k }); } else this.hit(i, d, src, k); } }

    // d = força do golpe (limitada pelo teto do bloco); k = peso da fonte (bola 1, armas menos)
    hit(i, d, src, k = 1) {
      const c = this.c; if (!(c.hp[i] > 0)) return; let crit = false;
      if (c.boss) d *= 1 + this.fx("boss"); d = Math.min(d, c.cap[i]) * k * (c.weak[i] > this.t ? 1.4 : 1);
      if (this.R() < this.crit()) { d *= 2; crit = true; } if (this.dealt) this.dealt[src] = (this.dealt[src] || 0) + Math.min(d, c.hp[i]) / c.cap[i];
      c.hp[i] -= d; const [x, y] = this.pos(i);
      if (c.hp[i] > c.max[i] * 1e-9) { this.emit("hit", { i, x, y, crit, src }); return; }
      c.hp[i] = 0; c.alive--; this.combo++; this.comboT = 2; const s = this.s;
      s.stats.blocks++; if (this.combo > s.stats.maxCombo) s.stats.maxCombo = this.combo; this.mission("blocks", 1); this.mission("combo", this.combo);
      let v = B.vibes(c.n) * this.vmul() * (1 + Math.min(0.5, this.combo / 400)) * (this.act.harvest > 0 ? 3 : 1) * (this.boosted() ? 2 : 1);
      const ty = c.type[i]; if (ty === T.GOLD) v *= 12; if (c.boss) v *= 1.3;
      s.vibes += v; this.rateAcc += v;
      if (ty === T.ENERGY) s.energy = Math.min(B.ENERGY_MAX, s.energy + 11);
      this.emit("break", { i, x, y, color: c.color[i], ty, v, crit, combo: this.combo });
      if ([25, 50, 100, 200, 300].includes(this.combo) || this.combo % 500 === 0) this.emit("combo", { n: this.combo });
      if (ty === T.BOMB) { this.mission("bombs", 1); this.later.push({ t: 0.09, boom: [x, y] }); }
      if (c.alive <= 0 && !this.done) this.clear();
    }
    clear() {
      const c = this.c, s = this.s; this.done = 2.4; s.runClears++; const bonus = B.vibes(c.n) * this.vmul() * c.total * 0.2; s.vibes += bonus; this.mission("colonies", 1);
      let card = null; if (c.boss) { s.stats.bosses++; this.mission("bosses", 1); card = this.giveCard(RASTAS[c.rasta].id); }
      s.best = Math.max(s.best, c.n + 1); this.emit("clear", { boss: c.boss, bonus, card, n: c.n, x: c.W / 2, y: c.H / 2 }); this.checkOffer();
    }

    dash(x, y) { const b = this.balls[0]; if (!b || this.dashCd > 0) return false; const d = Math.hypot(x - b.x, y - b.y) || 1; b.vx = ((x - b.x) / d) * this.speed() * 2.4; b.vy = ((y - b.y) / d) * this.speed() * 2.4; b.dash = 0.55; b.free = 0.55; this.dashCd = 0.9; this.mission("dash", 1); this.emit("dash", { x, y }); return true; }

    riddimReady(k) { return this.s.best >= RIDDIMS[k].need && !(this.cd[k] > 0) && this.s.energy >= RIDDIMS[k].cost && !this.done; }
    riddim(k) {
      if (!this.riddimReady(k)) return false; const r = RIDDIMS[k], b = this.balls[0]; this.s.energy -= r.cost; this.cd[k] = r.cd; if (r.dur) this.act[k] = r.dur; this.mission("riddims", 1);
      if (k === "quake") for (const i of this.inR(b.x, b.y, 8)) this.c.weak[i] = this.t + r.dur;
      if (k === "dub") for (let n = 0; n < 6; n++) { const i = this.randomBlock(b.x, b.y, 12); if (i >= 0) { this.c.type[i] = T.BOMB; this.emit("dirty", { i }); } }
      this.emit("riddim", { k, x: b.x, y: b.y }); return true;
    }

    autoBuy() {
      const s = this.s; let best = null, bc = Infinity; // compra o que tiver o melhor custo relativo
      for (const k in UPS) { if (s.ups[k] >= UPS[k].max) continue; const c = this.upCost(k), w = c * (k === "dmg" ? 0.6 : 1.2); if (w < bc) { bc = w; best = ["u", k, c]; } }
      for (const k in s.weapons) { const c = this.wCost(k); if (c < bc) { bc = c; best = ["w", k, c]; } }
      if (best && s.vibes >= best[2]) return best[0] === "u" ? this.buyUp(best[1]) : this.buyW(best[1]); return false;
    }

    // ─── Passo da simulação ────────────────────────────────────────────────
    step(dt) {
      const s = this.s, c = this.c; this.t += dt; s.stats.time += dt; this.dashCd = Math.max(0, (this.dashCd || 0) - dt);
      s.energy = Math.min(B.ENERGY_MAX, s.energy + dt * 1.6 * (1 + 0.12 * this.P("penergy")));
      for (const k in this.act) this.act[k] = Math.max(0, this.act[k] - dt); for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
      if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
      this.rateT += dt; if (this.rateT >= 5) { const r = this.rateAcc / this.rateT; s.rate = s.rate ? s.rate * 0.8 + r * 0.2 : r; this.rateAcc = 0; this.rateT = 0; }
      if (s.autoU && this.P("auto")) { this.autoT -= dt; if (this.autoT <= 0) { this.autoT = 0.12; this.autoBuy(); } }
      if (s.offer && this.P("auto") && s.autoU && (this.offerT += dt) > 15) this.pick(s.offer[Math.floor(this.R() * s.offer.length)]);
      if (this.done) { this.moveBalls(dt, true); if ((this.done -= dt) <= 0) { this.done = 0; s.n++; this.load(s.n); } return; }
      if (s.autoR) for (const k in RIDDIMS) if (this.riddimReady(k)) { this.riddim(k); break; }
      this.moveBalls(dt, false); this.runWeapons(dt);
      for (let q = this.later.length - 1; q >= 0; q--) { const l = this.later[q]; if ((l.t -= dt) > 0) continue; this.later.splice(q, 1); if (l.boom) { const r = 2.2 + 0.2 * Math.min(4, this.fx("bomb")); this.emit("boom", { x: l.boom[0], y: l.boom[1], r }); this.area(l.boom[0], l.boom[1], r, Infinity, "bomb", 0, 1.2 * (1 + this.fx("bomb"))); } else this.hit(l.i, l.d, l.src, l.k); }
    }

    moveBalls(dt, idle) {
      const c = this.c, S = this.speed();
      for (const b of this.balls) {
        b.sq = Math.max(0, b.sq - dt * 5); b.dash = Math.max(0, b.dash - dt); b.free -= dt;
        if (idle) { // festeja em volta do centro
          const a = this.t * 3 + this.balls.indexOf(b) * 2, tx = c.W / 2 + Math.cos(a) * 8, ty = c.H / 2 + Math.sin(a) * 8; b.vx += ((tx - b.x) * 6 - b.vx) * dt * 4; b.vy += ((ty - b.y) * 6 - b.vy) * dt * 4; b.x += b.vx * dt; b.y += b.vy * dt; continue;
        }
        if (b.free <= 0) {
          if (!(c.hp[b.tgt] > 0)) b.tgt = this.R() < 0.3 ? this.randomBlock(b.x, b.y, 10) : this.nearest(b.x, b.y);
          if (b.tgt >= 0) { const [tx, ty] = this.pos(b.tgt), d = Math.hypot(tx - b.x, ty - b.y) || 1, k = Math.min(1, dt * 11); b.vx += (((tx - b.x) / d) * S - b.vx) * k; b.vy += (((ty - b.y) / d) * S - b.vy) * k; }
        } else if (b.dash <= 0) b.vy += 60 * dt; // o "pulo": sobe e volta em arco
        const v = Math.hypot(b.vx, b.vy) || 1, cap = b.dash > 0 ? S * 2.4 : S * 1.15; if (v > cap) { b.vx *= cap / v; b.vy *= cap / v; }
        const n = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 0.2)); for (let q = 0; q < n; q++) { b.x += (b.vx * dt) / n; b.y += (b.vy * dt) / n; if (this.collide(b)) break; }
      }
    }
    collide(b) {
      const c = this.c, r = b.r; let best = -1, pen = 0, nx = 0, ny = 0;
      for (let j = Math.max(0, Math.floor(b.y - r)); j <= Math.min(c.H - 1, Math.floor(b.y + r)); j++) for (let i = Math.max(0, Math.floor(b.x - r)); i <= Math.min(c.W - 1, Math.floor(b.x + r)); i++) {
        const k = j * c.W + i; if (!(c.hp[k] > 0)) continue; const px = clamp(b.x, i, i + 1), py = clamp(b.y, j, j + 1); let dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
        if (d < 1e-6) { dx = b.x - i - 0.5; dy = b.y - j - 0.5; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; if (r + 0.5 > pen) { pen = r + 0.5; best = k; nx = dx || 0; ny = dy || -1; } continue; }
        if (r - d > pen) { pen = r - d; best = k; nx = dx / d; ny = dy / d; }
      }
      if (best < 0) return false;
      b.x += nx * pen; b.y += ny * pen; const dot = b.vx * nx + b.vy * ny, S = this.speed(); if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
      const a = (this.R() - 0.5) * 0.7, vx = b.vx * Math.cos(a) - b.vy * Math.sin(a), vy = b.vx * Math.sin(a) + b.vy * Math.cos(a), m = Math.hypot(vx, vy) || 1; b.vx = (vx / m) * S; b.vy = (vy / m) * S - 9;
      const dashing = b.dash > 0; b.dash = 0; b.free = (0.06 + this.R() * 0.1) * (30 / S); b.tgt = -1; b.sq = 1; const [hx, hy] = this.pos(best);
      this.emit("bounce", { x: hx, y: hy, dashing }); const wt = (b === this.balls[0] ? 1 : B.EXTRA) * (dashing ? 2 : 1); this.hit(best, this.dmg(), "ball", wt); for (const i of this.inR(hx, hy, dashing ? 1.6 : 1.05)) if (i !== best) this.hit(i, this.dmg(), "ball", B.SPLASH * wt);
      if (this.s.weapons.impact) { const R = 1.6 + this.wtier("impact") * 0.3; this.emit("impact", { x: hx, y: hy, r: R }); this.area(hx, hy, R, this.dmg() * this.wmul("impact"), "impact", 0, WEAPONS.impact.k); }
      return true;
    }

    runWeapons(dt) {
      const c = this.c, w = this.s.weapons, D = this.dmg(), b = this.balls[0], haste = 1 + this.fx("weapon");
      const fire = (k) => { if (!w[k]) return false; this.wcd[k] = (this.wcd[k] === undefined ? 0.6 : this.wcd[k]) - dt * haste; if (this.wcd[k] > 0) return false; this.wcd[k] = WEAPONS[k].cd; return true; };
      if (fire("jah")) { const seen = new Set(), pts = [[b.x, b.y]]; let x = b.x, y = b.y; for (let q = 0; q < 8 + this.wtier("jah"); q++) { const i = this.nearest(x, y, 6, seen); if (i < 0) break; seen.add(i); [x, y] = this.pos(i); pts.push([x, y]); this.later.push({ t: q * 0.015, i, d: D * this.wmul("jah"), src: "jah", k: WEAPONS.jah.k }); } if (pts.length > 1) this.emit("bolt", { pts }); }
      if (w.vinyl) { this.orbit += dt * 4.2; this.wcd.vinyl = (this.wcd.vinyl || 0) - dt * haste; if (this.wcd.vinyl <= 0) { this.wcd.vinyl = 0.14; const n = 2 + this.wtier("vinyl"); for (let q = 0; q < n; q++) { const a = this.orbit + (q * TAU) / n; this.area(b.x + Math.cos(a) * 1.5, b.y + Math.sin(a) * 1.5, 0.75, D * this.wmul("vinyl"), "vinyl", 0, WEAPONS.vinyl.k); } } }
      if (fire("laser")) { const n = 1 + Math.floor(this.wtier("laser") / 2), x = clamp(Math.floor(b.x), 0, c.W - 1), y = clamp(Math.floor(b.y), 0, c.H - 1); let col = 0, row = 0; for (let j = 0; j < c.H; j++) if (c.hp[j * c.W + x] > 0) col++; for (let i = 0; i < c.W; i++) if (c.hp[y * c.W + i] > 0) row++;
        const vert = col >= row; for (let q = 0; q < n; q++) { const o = (q % 2 ? 1 : -1) * Math.ceil(q / 2), p = (vert ? x : y) + o; if (p < 0 || p >= (vert ? c.W : c.H)) continue; this.emit("laser", { vert, p: p + 0.5 }); for (let k = 0; k < (vert ? c.H : c.W); k++) this.hit(vert ? k * c.W + p : p * c.W + k, D * this.wmul("laser"), "laser", WEAPONS.laser.k); } }
      if (fire("nova")) { const r = 4 + this.wtier("nova") * 0.4; this.emit("nova", { x: b.x, y: b.y, r }); this.area(b.x, b.y, r, D * this.wmul("nova"), "nova", 0.06, WEAPONS.nova.k); }
      if (w.drone) { const d = this.drone, a = this.t * 0.9; d.x += (b.x + Math.cos(a) * 3 - d.x) * dt * 2; d.y += (b.y - 2.5 + Math.sin(a * 1.7) * 0.8 - d.y) * dt * 2; if (fire("drone")) for (let q = 0; q <= Math.floor(this.wtier("drone") / 2); q++) { const i = this.randomBlock(d.x, d.y, 7); if (i >= 0) { const [x, y] = this.pos(i); this.shots.push({ k: "bomb", x: d.x, y: d.y, tx: x, ty: y, t: 0, T: 0.35 + Math.hypot(x - d.x, y - d.y) * 0.015, x0: d.x, y0: d.y }); this.emit("drone", { x: d.x, y: d.y }); } } }
      if (fire("leaf")) for (let q = 0; q < 3 + Math.floor(this.wtier("leaf") / 2); q++) { const i = this.randomBlock(b.x, b.y, 8); if (i >= 0) { const [x, y] = this.pos(i); this.shots.push({ k: "leaf", x: b.x, y: b.y, tx: x, ty: y, t: -q * 0.07, T: 0.55, x0: b.x, y0: b.y, bend: (this.R() - 0.5) * 7 }); } }
      if (fire("smoke")) this.clouds.push({ x: b.x, y: b.y, t: 4, r: 2 + this.wtier("smoke") * 0.2, k: 0 });
      if (fire("hole")) { const i = this.randomBlock(b.x, b.y, 8); if (i >= 0) { const [x, y] = this.pos(i); this.holes.push({ x, y, t: 2.6, r: 2.2 + this.wtier("hole") * 0.2, k: 0 }); this.emit("hole", { x, y }); } }
      if (fire("tetro")) for (let q = 0; q <= Math.floor(this.wtier("tetro") / 2); q++) { const i = this.randomBlock(b.x, b.y, 8); const col = i >= 0 ? Math.floor(this.pos(i)[0]) : 0; this.tetros.push({ s: Math.floor(this.R() * 7), x: clamp(col - 1, 0, c.W - 3), y: -6 - q * 8, hit: new Set() }); this.emit("tetro"); }
      for (let q = this.shots.length - 1; q >= 0; q--) { const p = this.shots[q]; p.t += dt; const u = clamp(p.t / p.T, 0, 1), arc = Math.sin(u * Math.PI); p.x = p.x0 + (p.tx - p.x0) * u + (p.bend || 0) * arc * 0.4; p.y = p.y0 + (p.ty - p.y0) * u - arc * (p.k === "bomb" ? 1.5 : Math.abs(p.bend) * 0.2); if (u < 1) continue; this.shots.splice(q, 1); const bomb = p.k === "bomb"; this.emit(bomb ? "boom" : "leafhit", { x: p.tx, y: p.ty, r: bomb ? 1.4 : 0.8 }); this.area(p.tx, p.ty, bomb ? 1.4 : 0.8, D * this.wmul(bomb ? "drone" : "leaf"), bomb ? "drone" : "leaf", 0, WEAPONS[bomb ? "drone" : "leaf"].k); }
      for (let q = this.clouds.length - 1; q >= 0; q--) { const p = this.clouds[q]; p.t -= dt; p.k -= dt; if (p.k <= 0) { p.k = 0.25; this.area(p.x, p.y, p.r, D * this.wmul("smoke"), "smoke", 0, WEAPONS.smoke.k); } if (p.t <= 0) this.clouds.splice(q, 1); }
      for (let q = this.holes.length - 1; q >= 0; q--) { const p = this.holes[q]; p.t -= dt; p.k -= dt; if (p.k <= 0) { p.k = 0.2; this.area(p.x, p.y, p.r, D * this.wmul("hole"), "hole", 0, WEAPONS.hole.k); } if (p.t <= 0) this.holes.splice(q, 1); }
      for (let q = this.tetros.length - 1; q >= 0; q--) { const p = this.tetros[q]; const y0 = p.y; p.y += dt * 34; for (const [a, e] of TETRO[p.s]) for (let j = Math.floor(y0 + e); j <= Math.floor(p.y + e); j++) { const i = p.x + a; if (i < 0 || i >= c.W || j < 0 || j >= c.H) continue; const k = j * c.W + i; if (!p.hit.has(k)) { p.hit.add(k); this.hit(k, D * this.wmul("tetro"), "tetro", WEAPONS.tetro.k); } } if (p.y > c.H + 6) this.tetros.splice(q, 1); }
    }
  }
  const TETRO = [ [[0,0],[1,0],[2,0],[3,0]], [[0,0],[0,1],[1,1],[2,1]], [[2,0],[0,1],[1,1],[2,1]], [[0,0],[1,0],[0,1],[1,1]], [[1,0],[2,0],[0,1],[1,1]], [[1,0],[0,1],[1,1],[2,1]], [[0,0],[1,0],[1,1],[2,1]] ];

  const SUF = ["", "K", "M", "B", "T"];
  function fmt(n) { if (!isFinite(n)) return "∞"; if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n)); let e = Math.floor(Math.log10(n) / 3); let m = n / Math.pow(1000, e); if (m >= 999.5) { m /= 1000; e++; } const s = e < SUF.length ? SUF[e] : String.fromCharCode(97 + Math.floor((e - 5) / 26) % 26, 97 + ((e - 5) % 26)); return m.toFixed(m < 10 ? 2 : m < 100 ? 1 : 0) + s; }

  const api = { Game, B, T, UPS, WEAPONS, PERM, RASTAS, RIDDIMS, SHAPES, TETRO, PALETTES, buildColony, fmt, cardNeed, fresh, TAU, clamp };
  root.CORE = api; if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
