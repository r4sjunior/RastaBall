// RASTABALL — desenho em canvas. Blocos chanfrados, neon e fita rasta vindos do Rastetris.
var RENDER = (function () {
  "use strict";
  const { T, TAU, RASTAS, WEAPONS, TETRO, fmt, clamp } = CORE;
  const FONT = "'Press Start 2P', monospace", RGB = ["#ef4444", "#FFD700", "#22c55e"], TCOL = ["#22d3ee", "#3b82f6", "#f59e0b", "#FFD700", "#22c55e", "#a855f7", "#ef4444"];
  const CP = 27; // bloco na camada em cache: avatar de 24 px exatos + moldura de 1 + vão de 1
  const cv = document.getElementById("game"), x = cv.getContext("2d"), layer = document.createElement("canvas"), lx = layer.getContext("2d"), sil = document.createElement("canvas"), sx = sil.getContext("2d"), scene = document.createElement("canvas"), tint = document.createElement("canvas"), tx2 = tint.getContext("2d"), b1 = document.createElement("canvas"), b2 = document.createElement("canvas");
  let W = 0, H = 0, D = 1, cam = { x: 0, y: 0, z: 20 }, intro = 0, shake = 0, flash = 0, beat = 0, now = 0, G = null, banner = null, comboFx = null, pad = { t: 90, b: 20 };
  let blasts = [], parts = [], rings = [], bolts = [], lasers = [], floats = [], flashes = new Map(), steps = new Uint8Array(0), pendV = 0, pendT = 0, pendP = null, trails = [], debris = [], sceneKey = "";
  const eq = new Float32Array(24);
  const STARS = Array.from({ length: 90 }, (_, i) => { const f = (k) => { const a = Math.sin(i * k) * 43758.5453; return a - Math.floor(a); }; return { x: f(12.9898), y: f(78.233), s: 1 + ((i * 7) % 3), v: 0.004 + ((i * 13) % 9) * 0.0016 }; });

  const cards = AVATARS.map((a) => { const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d"); for (let i = 0; i < 576; i++) { g.fillStyle = a.pal[a.px.charCodeAt(i) - 48]; g.fillRect(i % 24, (i / 24) | 0, 1, 1); } return c.toDataURL(); });
  const glowC = {}; function glow(col) { if (glowC[col]) return glowC[col]; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(0.35, col + "66"); r.addColorStop(1, col + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (glowC[col] = c); }
  function lit(col, px, py, r, a) { x.globalAlpha = a; x.globalCompositeOperation = "lighter"; x.drawImage(glow(col), px - r, py - r, r * 2, r * 2); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; }

  function text(s, px, py, size, col, align = "center", a = 1) { x.globalAlpha = a; x.font = `${size}px ${FONT}`; x.textAlign = align; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = Math.max(3, size / 3.2); x.strokeStyle = "rgba(0,0,0,0.88)"; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); x.globalAlpha = 1; }
  function bmp(g, s, px, py, sz, col) { g.fillStyle = col; const u = sz / 8; for (let i = 0; i < 64; i++) if (s[i] === "X") g.fillRect(px + (i % 8) * u, py + (i >> 3) * u, Math.ceil(u), Math.ceil(u)); }
  function tile(g, px, py, s, col) { // block() do Rastetris
    g.fillStyle = col; g.fillRect(px + 1, py + 1, s - 2, s - 2); const b = Math.max(2, s * 0.14);
    g.fillStyle = "rgba(255,255,255,0.38)"; g.fillRect(px + 1, py + 1, s - 2, b); g.fillRect(px + 1, py + 1, b, s - 2);
    g.fillStyle = "rgba(0,0,0,0.32)"; g.fillRect(px + 1, py + s - 1 - b, s - 2, b); g.fillRect(px + s - 1 - b, py + 1, b, s - 2);
    g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(px + s * 0.3, py + s * 0.3, s * 0.4, s * 0.4);
  }
  const SPEC = { 1: ["dub", "#ff5a4d", "#3a0808"], 2: ["vibes", "#ffe14d", "#4a3500"], 3: ["jah", "#4ade80", "#063318"] };
  const lift = (h) => { const v = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)), m = Math.max(...v); return m > 62 ? h : "#" + v.map((q) => Math.round(q * 0.6 + 30).toString(16).padStart(2, "0")).join(""); }; // preto vira grafite: o bloco continua legível
  // Um bloco = um CryptoRasta original (24x24 px intactos) dentro de uma moldura fina na cor da fase.
  function face(g, px, py, s, i, col, boss) {
    const b = s / 26; g.fillStyle = col; g.fillRect(px, py, s, s); CROWD.draw(g, i, px + b, py + b, s - b * 2, boss);
  }
  function drawCell(i) {
    const c = G.c, px = (i % c.W) * CP, py = ((i / c.W) | 0) * CP; lx.clearRect(px, py, CP, CP); sx.clearRect((i % c.W) * 4, ((i / c.W) | 0) * 4, 4, 4); tx2.clearRect(i % c.W, (i / c.W) | 0, 1, 1); if (!(c.hp[i] > 0)) return; if (!c.type[i]) { tx2.fillStyle = c.color[i]; tx2.fillRect(i % c.W, (i / c.W) | 0, 1, 1); }
    sx.fillStyle = "#010402"; sx.fillRect((i % c.W) * 4, ((i / c.W) | 0) * 4, 4, 4);
    const st = steps[i], ty = c.type[i], q = CP - 1;
    if (ty) { const s = SPEC[ty]; lx.fillStyle = s[2]; lx.fillRect(px, py, q, q); lx.strokeStyle = s[1]; lx.lineWidth = 2; lx.strokeRect(px + 1.5, py + 1.5, q - 3, q - 3); bmp(lx, ICONS.raw[s[0]], px + 5, py + 5, 16, s[1]); } else face(lx, px, py, q, i, c.boss ? lift(c.color[i]) : c.color[i], c.boss);
    if (st) { lx.fillStyle = `rgba(0,0,0,${st * 0.09})`; lx.fillRect(px, py, q, q); lx.fillStyle = "rgba(0,0,0,0.75)"; const k = i % 4; [[3, 4], [6, 7], [10, 6], [12, 11], [8, 14], [16, 16]].slice(0, st + 1).forEach(([a, b], z) => lx.fillRect(px + (k & 1 ? 23 - a : a + 1), py + (k & 2 ? 23 - b : b + 1), 3 + (z % 2) * 2, 2)); }
  }
  function build() { const c = G.c; CROWD.start(c.n + G.s.prestiges * 35, c); layer.width = c.W * CP; layer.height = c.H * CP; sil.width = c.W * 4; sil.height = c.H * 4; tint.width = c.W; tint.height = c.H; lx.imageSmoothingEnabled = false; steps = new Uint8Array(c.hp.length); for (let i = 0; i < c.hp.length; i++) if (c.max[i]) drawCell(i); flashes.clear(); debris = []; }

  // ─── Bola: esfera reggae calculada pixel a pixel, rolando de verdade ─────
  const BS = 32, spheres = [];
  const NORM = []; for (let j = 0; j < BS; j++) for (let i = 0; i < BS; i++) { const a = ((i + 0.5) / BS) * 2 - 1, b = ((j + 0.5) / BS) * 2 - 1, d = a * a + b * b; if (d > 1) { NORM.push(null); continue; } const z = Math.sqrt(1 - d), hx = Math.max(0, a * -0.27 + b * -0.38 + z * 0.885), rim = Math.pow(1 - z, 3), sp = Math.pow(hx, 46) * 235 + Math.pow(hx, 9) * 26; // luz fixa: calculada uma vez
    NORM.push([a, b, z, Math.min(1, (1 - Math.sqrt(d)) * BS * 0.5) * 255, 0.24 + Math.max(0, a * -0.45 + b * -0.62 + z * 0.64) * 0.95, sp + rim * 70, sp + rim * 80, sp + rim * 55]); }
  function sphere(i, b, dt) {
    let s = spheres[i]; if (!s) { const c = document.createElement("canvas"); c.width = c.height = BS; const g = c.getContext("2d"); s = spheres[i] = { c, g, im: g.createImageData(BS, BS), ax: [0.35, 0.9, 0.25], v: [0, 0] }; }
    // gira o eixo das faixas em torno da perpendicular ao movimento
    s.v[0] += (b.vx - s.v[0]) * Math.min(1, dt * 7); s.v[1] += (b.vy - s.v[1]) * Math.min(1, dt * 7); const sp = Math.hypot(s.v[0], s.v[1]) || 1, w = Math.min(9, sp * 0.4) * dt, kx = -s.v[1] / sp, ky = s.v[0] / sp, C = Math.cos(w), Sn = Math.sin(w), [x0, y0, z0] = s.ax, dot = (kx * x0 + ky * y0) * (1 - C);
    const nx = x0 * C + ky * z0 * Sn + kx * dot, ny = y0 * C - kx * z0 * Sn + ky * dot, nz = z0 * C + (kx * y0 - ky * x0) * Sn, m = Math.hypot(nx, ny, nz); s.ax = [nx / m, ny / m, nz / m];
    const [X, Y, Z] = s.ax, D = s.im.data; let p = 0;
    for (const n of NORM) {
      if (!n) { D[p + 3] = 0; p += 4; continue; } const h = n[0] * X + n[1] * Y + n[2] * Z, ah = Math.abs(h); let r, g, l;
      if (Math.abs(ah - 0.33) < 0.035 || Math.abs(ah - 0.86) < 0.025) { r = 18; g = 16; l = 14; } else if (ah > 0.86) { r = 250; g = 245; l = 225; } else if (h > 0.33) { r = 236; g = 38; l = 40; } else if (h < -0.33) { r = 18; g = 168; l = 72; } else { r = 255; g = 206; l = 16; }
      const sh = n[4]; D[p] = r * sh + n[5]; D[p + 1] = g * sh + n[6]; D[p + 2] = l * sh + n[7]; D[p + 3] = n[3]; p += 4;
    }
    s.g.putImageData(s.im, 0, 0); return s.c;
  }

  function resize() { const r = cv.parentElement.getBoundingClientRect(); D = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
  function burst(px, py, col, n, sp) { for (let i = 0; i < n && parts.length < 420; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, l: 0.35 + Math.random() * 0.45, m: 0.8, c: col, s: 0.2 + Math.random() * 0.3 }); } }
  const ring = (px, py, r, col, d = 0.35, w = 3) => rings.length < 60 && rings.push({ x: px, y: py, r, c: col, t: 0, d, w });
  const say = (a, b, col, d = 1.8) => (banner = { a, b, col, t: 0, d });

  function event(e) {
    switch (e.type) {
      case "colony": build(); intro = 1.5; parts = []; bolts = []; lasers = []; trails = []; sceneKey = ""; break;
      case "dirty": drawCell(e.i); break;
      case "hit": { const c = G.c, st = Math.min(5, Math.ceil((1 - c.hp[e.i] / c.max[e.i]) * 6 - 0.35)); if (st !== steps[e.i]) { steps[e.i] = st; drawCell(e.i); } flashes.set(e.i, 0.1); break; }
      case "break": drawCell(e.i); flashes.delete(e.i); burst(e.x, e.y, e.color, 2, 12); if (!e.ty && debris.length < 130 && (debris.length < 50 || Math.random() < 0.5)) { const b = G.balls[0], a = Math.atan2(e.y - b.y, e.x - b.x) + Math.random() - 0.5, v = 8 + Math.random() * 16; debris.push({ i: e.i, x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, r: 0, w: (Math.random() - 0.5) * 16, l: 1.1, c: e.color }); } beat = Math.min(1, beat + 0.03); eq[(Math.random() * 24) | 0] = 1; pendV += e.v; pendP = e; if (e.crit && floats.length < 14 && Math.random() < 0.08) floats.push({ s: "CRIT!", x: e.x, y: e.y, c: "#ef4444", z: 9, t: 0, d: 0.7 }); if (e.ty === 2) { ring(e.x, e.y, 4, "#FFD700"); burst(e.x, e.y, "#FFD700", 16, 18); } if (e.ty === 3) { ring(e.x, e.y, 4, "#22c55e"); floats.push({ s: "+RIDDIM", x: e.x, y: e.y, c: "#22c55e", z: 9, t: 0, d: 0.9 }); } break;
      case "bounce": ring(e.x, e.y, e.dashing ? 1.8 : 0.7, e.dashing ? "#ffffff" : "#FFD700", 0.22, 2); if (e.dashing) kick(0.6); break;
      case "impact": ring(e.x, e.y, e.r, "#f59e0b", 0.25, 2); break;
      case "boom": ring(e.x, e.y, e.r + 0.4, "#ef4444", 0.35, 4); ring(e.x, e.y, e.r * 0.6, "#FFD700", 0.25, 3); burst(e.x, e.y, "#f59e0b", 12, 22); blasts.push({ x: e.x, y: e.y, r: e.r, t: 0 }); kick(0.32); break;
      case "leafhit": ring(e.x, e.y, 0.8, "#22c55e", 0.2, 2); break;
      case "bolt": bolts.push({ p: e.pts, t: 0.22 }); break;
      case "laser": lasers.push({ v: e.vert, p: e.p, t: 0.28 }); kick(0.15); break;
      case "nova": for (let i = 0; i < 3; i++) rings.push({ x: e.x, y: e.y, r: e.r, c: RGB[i], t: -i * 0.07, d: e.r * 0.03 + 0.1, w: 4 }); break;
      case "hole": ring(e.x, e.y, 2.4, "#818cf8", 0.4, 3); break;
      case "dash": ring(e.x, e.y, 2.4, "#ffffff", 0.3, 2); break;
      case "combo": comboFx = { n: e.n, t: 0 }; break;
      case "riddim": { const n = { fyah: ["FYAH BURN", "#ef4444"], quake: ["BASS QUAKE", "#a855f7"], dub: ["BOMB DUB", "#f59e0b"], harvest: ["HARVEST", "#22c55e"], boost: ["SOUND BOOST", "#FFD700"] }[e.k]; say(n[0], "", n[1], 1.1); if (e.x !== undefined) { ring(e.x, e.y, 14, n[1], 0.5, 5); kick(0.3); } break; }
      case "clear": flash = 0.7; kick(1); { const c = G.c; for (let i = 0; i < 12; i++) ring(e.x, e.y, 10 + i * 2, RGB[i % 3], 0.5 + i * 0.06, 5); for (let i = 0; i < 130; i++) burst(Math.random() * c.W, Math.random() * c.H, c.boss ? RGB[i % 3] : TCOL[i % 7], 1, 24); } say(e.boss ? L("RASTA LIBERTADO!", "RASTA FREED!") : L("FASE LIMPA!", "STAGE CLEAR!"), "+" + fmt(e.bonus) + " VIBES", e.boss ? "#FFD700" : "#22c55e", 2.2); break;
      case "prestige": flash = 1; kick(1); break;
    }
  }
  function kick(v) { if (G.s.opt.shake) shake = Math.min(1, Math.max(shake, v)); }

  function frame(g, dt) {
    G = g; now += dt; const c = g.c, b0 = g.balls[0];
    // câmera: visão geral na abertura, depois segue a bola
    const top = pad.t, availH = Math.max(120, H - top - pad.b), fit = Math.min((W - 24) / (c.W + 1), availH / (c.H + 1)); intro = Math.max(0, intro - dt);
    const follow = g.s.opt.zoom && intro <= 0 && !g.done, px1 = CP / D, tz = follow ? Math.max(fit, px1 * Math.max(1, Math.round(Math.min(W, availH * 1.2) / 16 / px1))) : Math.min(fit, 40); // ~16 blocos na tela, em múltiplo exato do pixel do avatar
    const vw = W / tz, vh = availH / tz, lim = (p, size, v) => (v >= size + 1 ? size / 2 : clamp(p, v / 2 - 1, size - v / 2 + 1));
    const tx = follow ? lim(b0.x, c.W, vw) : c.W / 2, ty = follow ? lim(b0.y, c.H, vh) : c.H / 2, k = 1 - Math.exp(-dt * 3.2);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k; if (!isFinite(cam.x) || intro > 1.45) { cam.x = c.W / 2; cam.y = c.H / 2; cam.z = Math.min(fit, 40); }
    if (Math.abs(cam.z - tz) < 0.02) cam.z = tz; const Z = cam.z, snap = (v) => Math.round(v * D) / D, ox = snap(W / 2 - cam.x * Z), oy = snap(top + availH / 2 - cam.y * Z);
    beat *= Math.exp(-dt * 3); shake = Math.max(0, shake - dt * 2.6); flash = Math.max(0, flash - dt * 1.8);

    x.setTransform(D, 0, 0, D, 0, 0); background(dt, c);
    const sh = shake * shake * 9; x.save(); x.translate(ox + (Math.random() - 0.5) * sh, oy + (Math.random() - 0.5) * sh);
    const X = (v) => v * Z;

    const inv = CORE.PALETTES[c.sector % 7];
    lit(c.boss ? "#FFD700" : inv[1], X(c.W / 2), X(c.H / 2), X(c.W * 0.95), 0.2 + beat * 0.2);
    // relevo: a silhueta escura empilhada dá espessura ao painel de blocos
    x.imageSmoothingEnabled = false; const dep = Math.max(3, Z * 0.42); x.globalAlpha = 0.35; x.drawImage(sil, dep * 1.7, dep * 2.6, X(c.W), X(c.H)); x.globalAlpha = 1; for (let q = 3; q > 0; q--) x.drawImage(sil, (dep * q) / 6, (dep * q) / 3, X(c.W), X(c.H));
    x.imageSmoothingEnabled = Math.abs(Z * D - CP) > 0.1; x.drawImage(layer, 0, 0, X(c.W), X(c.H)); x.imageSmoothingEnabled = false;
    const far = clamp((22 - Z * D) / 8, 0, 1); if (far > 0) { x.globalAlpha = far * (c.boss ? 0.55 : 0.45); x.drawImage(tint, 0, 0, X(c.W), X(c.H)); x.globalAlpha = 1; }
    // luz: penumbra longe da bola, brilho colorido perto dela
    { const px = X(b0.x), py = X(b0.y), R1 = Math.max(W, H) * 0.62, g2 = x.createRadialGradient(px, py, X(5), px, py, R1), dk = follow ? 0.4 : 0.22; g2.addColorStop(0, "rgba(1,5,3,0)"); g2.addColorStop(0.5, `rgba(1,5,3,${dk * 0.55})`); g2.addColorStop(1, `rgba(1,5,3,${dk})`); x.fillStyle = g2; x.fillRect(-ox - 20, -oy - 20, W + 40, H + 40); for (const b of g.balls) lit(g.act.fyah > 0 ? "#ef4444" : "#ffb347", X(b.x), X(b.y), X(9), 0.34 + beat * 0.2); }
    for (const [i, t] of flashes) { x.fillStyle = `rgba(255,255,255,${t * 5})`; x.fillRect(X(i % c.W) + 1, X((i / c.W) | 0) + 1, Z - 2, Z - 2); if (t - dt <= 0) flashes.delete(i); else flashes.set(i, t - dt); }
    if (g.act.quake > 0) { x.fillStyle = `rgba(168,85,247,${0.26 + 0.14 * Math.sin(now * 14)})`; for (let i = 0; i < c.weak.length; i++) if (c.weak[i] > g.t && c.hp[i] > 0) x.fillRect(X(i % c.W), X((i / c.W) | 0), Z, Z); }

    // buracos do dub e fumaça
    for (const h of g.holes) { const px = X(h.x), py = X(h.y), r = X(h.r) * Math.min(1, h.t * 2, (2.6 - h.t) * 4 + 0.1); lit("#818cf8", px, py, r * 1.5, 0.7); x.fillStyle = "#05030f"; x.beginPath(); x.arc(px, py, r * 0.45, 0, TAU); x.fill(); x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? "#818cf8" : "#22d3ee"; const a = -now * 7 + i * 1.05; x.beginPath(); x.arc(px, py, r * (0.5 + i * 0.09), a, a + 1.5); x.stroke(); } }
    for (const p of g.clouds) { const a = Math.min(1, p.t, (4 - p.t) * 3); for (let i = 0; i < 26; i++) { const an = i * 2.4 + now * (i % 2 ? 0.5 : -0.4), rr = p.r * Math.sqrt(((i * 37) % 26) / 26), s = Z * (0.4 + ((i * 13) % 5) * 0.12); x.globalAlpha = a * (0.16 + (i % 4) * 0.05); x.fillStyle = ["#d9f99d", "#a3e635", "#e5e7eb", "#86efac"][i % 4]; x.fillRect(Math.round(X(p.x + Math.cos(an) * rr) - s / 2), Math.round(X(p.y + Math.sin(an) * rr) - s / 2), s, s); } x.globalAlpha = 1; }

    for (const p of g.tetros) { const col = TCOL[p.s], z2 = Z; for (const [a, e] of TETRO[p.s]) { const px = X(p.x + a), py = X(p.y + e); lit(col, px + Z * 0.5, py, Z * 1.5, 0.6); const g3 = x.createLinearGradient(0, py - Z * 4, 0, py); g3.addColorStop(0, col + "00"); g3.addColorStop(1, col + "77"); x.fillStyle = g3; x.fillRect(px + 2, py - Z * 4, z2 - 4, Z * 4); face(x, px, py, z2 - 1, p.s * 40 + a * 7 + e, col); } }
    for (const l of lasers) { const k2 = l.t / 0.28, w = Z * 0.3 * k2 + 1, L0 = X(-3), L1 = X(c.W + 6); x.globalCompositeOperation = "lighter"; for (const [ww, col, a] of [[w * 2.6, "#ef4444", 0.35], [w, "#ff6b6b", 0.9], [w * 0.4, "#ffffff", 1]]) { x.globalAlpha = a * k2; x.fillStyle = col; if (l.v) x.fillRect(X(l.p) - ww / 2, L0, ww, L1); else x.fillRect(L0, X(l.p) - ww / 2, L1, ww); } x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; l.t -= dt; } lasers = lasers.filter((l) => l.t > 0);
    for (const b of bolts) { for (const [w, col] of [[Z * 0.25, "rgba(34,211,238,0.35)"], [Math.max(1, Z * 0.1), "#cffafe"]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); b.p.forEach(([a, e], i) => { if (!i) return x.moveTo(X(a), X(e)); const [pa, pe] = b.p[i - 1]; for (let q = 1; q < 4; q++) x.lineTo(X(pa + ((a - pa) * q) / 4 + (Math.random() - 0.5) * 0.7), X(pe + ((e - pe) * q) / 4 + (Math.random() - 0.5) * 0.7)); x.lineTo(X(a), X(e)); }); x.stroke(); } for (const [a, e] of b.p.slice(1)) lit("#22d3ee", X(a), X(e), Z * 1.6, 0.5 * (b.t / 0.22)); b.t -= dt; } bolts = bolts.filter((b) => b.t > 0);

    rings = rings.filter((r) => (r.t += dt) < r.d); for (const r of rings) { if (r.t < 0) continue; const q = r.t / r.d; x.globalAlpha = 1 - q; x.strokeStyle = r.c; x.lineWidth = r.w * (1 - q) + 1; x.beginPath(); x.arc(X(r.x), X(r.y), X(r.r) * q + 2, 0, TAU); x.stroke(); } x.globalAlpha = 1;
    blasts = blasts.filter((q) => (q.t += dt) < 0.3); for (const q of blasts) { const k3 = 1 - q.t / 0.3; lit("#ffb020", X(q.x), X(q.y), X(q.r * (1.2 + q.t * 3)), k3); lit("#ffffff", X(q.x), X(q.y), X(q.r * 0.7), k3 * k3); }
    // avatares arrancados do painel
    debris = debris.filter((p) => (p.l -= dt) > 0); for (const p of debris) { p.vy += 58 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; x.save(); x.globalAlpha = Math.min(1, p.l * 2.5); x.translate(X(p.x), X(p.y)); x.rotate(p.r); x.scale(Math.cos(p.r * 1.7) * 0.5 + 0.7, 1); const z = Z * (1 + (1.1 - p.l) * 0.7); face(x, -z / 2, -z / 2, z, p.i, p.c); x.restore(); }
    parts = parts.filter((p) => (p.l -= dt) > 0); for (const p of parts) { p.vy += 44 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, (p.l / p.m) * 1.6); x.fillStyle = p.c; const s = Math.max(2, p.s * Z); x.fillRect(X(p.x) - s / 2, X(p.y) - s / 2, s, s); } x.globalAlpha = 1;

    for (const p of g.shots) { if (p.t < 0) continue; if (p.k === "leaf") { lit("#22c55e", X(p.x), X(p.y), Z * 0.8, 0.6); x.save(); x.translate(X(p.x), X(p.y)); x.rotate(now * 9); bmp(x, ICONS.raw.leaf, -Z * 0.32, -Z * 0.32, Z * 0.64, "#4ade80"); x.restore(); } else { lit("#f472b6", X(p.x), X(p.y), Z * 0.8, 0.7); bmp(x, ICONS.raw.dub, X(p.x) - Z * 0.3, X(p.y) - Z * 0.3, Z * 0.6, "#f472b6"); } }
    if (g.s.weapons.drone) { const d = g.drone; lit("#f472b6", X(d.x), X(d.y), Z * 1.1, 0.45); bmp(x, ICONS.raw.drone, X(d.x) - Z * 0.45, X(d.y) - Z * 0.45, Z * 0.9, "#f472b6"); }
    if (g.s.weapons.vinyl) { const n = 2 + g.wtier("vinyl"); for (let i = 0; i < n; i++) { const a = g.orbit + (i * TAU) / n, px = X(b0.x + Math.cos(a) * 1.5), py = X(b0.y + Math.sin(a) * 1.5), r = Z * 0.27; lit("#a855f7", px, py, r * 1.9, 0.5); x.fillStyle = "#0b0b12"; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.strokeStyle = "#a855f7"; x.lineWidth = Math.max(1, Z * 0.06); x.stroke(); x.strokeStyle = "rgba(255,255,255,0.35)"; x.lineWidth = 1; x.beginPath(); x.arc(px, py, r * 0.68, now * 12, now * 12 + 1.6); x.stroke(); x.fillStyle = RGB[i % 3]; x.beginPath(); x.arc(px, py, r * 0.36, 0, TAU); x.fill(); } }

    // rastro: três fitas de luz
    x.lineCap = "round"; x.globalCompositeOperation = "lighter"; g.balls.forEach((b, i) => { const t = (trails[i] = trails[i] || []); t.push([b.x, b.y]); if (t.length > 26) t.shift(); for (let q = 0; q < 3; q++) { x.strokeStyle = ["#c81e1e", "#c79a00", "#0f8a3c"][q]; for (let j = 1; j < t.length; j++) { const dx = t[j][0] - t[j - 1][0], dy = t[j][1] - t[j - 1][1], m = Math.hypot(dx, dy) || 1, f = j / t.length, o = (q - 1) * 0.2 * f; x.globalAlpha = f * f * 0.7; x.lineWidth = Math.max(1, Z * 0.24 * f); x.beginPath(); x.moveTo(X(t[j - 1][0] - (dy / m) * o), X(t[j - 1][1] + (dx / m) * o)); x.lineTo(X(t[j][0] - (dy / m) * o), X(t[j][1] + (dx / m) * o)); x.stroke(); } } }); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.lineCap = "butt";
    trails.length = g.balls.length; for (let i = g.balls.length - 1; i >= 0; i--) ball(g, g.balls[i], i, Z, dt);

    // vibes ganhas: agrupa para não virar chuva de números
    pendT += dt; if (pendT > 0.28 && pendP) { floats.push({ s: "+" + fmt(pendV), x: pendP.x, y: pendP.y, c: pendP.ty === 2 ? "#FFD700" : "#bbf7d0", z: 11, t: 0, d: 0.95 }); pendV = 0; pendT = 0; pendP = null; }
    floats = floats.filter((f) => (f.t += dt) < f.d); for (const f of floats) { const q = f.t / f.d; text(f.s, X(f.x), X(f.y) - q * 38, f.z * (q < 0.15 ? 1 + (0.15 - q) * 3 : 1), f.c, "center", Math.min(1, (1 - q) * 2.4)); }
    x.restore(); bloom(dt); overlay(dt, g, top, availH);
  }

  function ball(g, b, i, Z, dt) {
    const px = b.x * Z, py = b.y * Z, R = b.r * Z, fy = g.act.fyah > 0, col = fy ? "#ef4444" : i ? RASTAS.find((r) => r.id === b.id).color : "#FFD700";
    lit(col, px, py, Z * (1.5 + beat * 0.5), 0.8); x.save(); x.translate(px, py); const a = Math.atan2(b.vy, b.vx), s = b.sq * 0.15; x.rotate(a); x.scale(1 - s, 1 + s); x.rotate(-a); x.imageSmoothingEnabled = true;
    x.fillStyle = "#050a06"; x.beginPath(); x.arc(0, 0, R + Math.max(0.75, R * 0.12), 0, TAU); x.fill(); x.drawImage(sphere(i, b, dt), -R, -R, R * 2, R * 2); x.restore(); x.imageSmoothingEnabled = false;
    if (fy) for (let q = 0; q < 2; q++) if (parts.length < 400) parts.push({ x: b.x + (Math.random() - 0.5) * 0.5, y: b.y - 0.2, vx: (Math.random() - 0.5) * 4, vy: -16 - Math.random() * 10, l: 0.35, m: 0.4, c: Math.random() < 0.5 ? "#f59e0b" : "#ef4444", s: 0.22 });
  }

  // Brilho: reduz o quadro, realça as luzes (multiplica por si) e soma de volta desfocado
  let slow = 0, lite = false; // aparelho lento: desliga o brilho sozinho
  function bloom(dt) {
    slow = Math.max(0, slow + (dt > 0.026 ? dt : -dt * 0.5)); if (slow > 3) lite = true; if (lite) return;
    const w = Math.max(2, Math.round(cv.width / 6)), h = Math.max(2, Math.round(cv.height / 6)); if (b1.width !== w || b1.height !== h) { b1.width = w; b1.height = h; b2.width = Math.round(w / 3); b2.height = Math.round(h / 3); }
    const g = b1.getContext("2d"), g2 = b2.getContext("2d"); g.globalCompositeOperation = "copy"; g.drawImage(cv, 0, 0, w, h); g.globalCompositeOperation = "multiply"; g.drawImage(b1, 0, 0); g2.globalCompositeOperation = "copy"; g2.drawImage(b1, 0, 0, b2.width, b2.height);
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.22; x.drawImage(b1, 0, 0, W, H); x.globalAlpha = 0.34; x.drawImage(b2, 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    const v = x.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.4, W / 2, H * 0.48, Math.max(W, H) * 0.72); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.6)"); x.fillStyle = v; x.fillRect(0, 0, W, H);
  }

  // ─── Cenário: baile ao ar livre em pixel art, pintado uma vez por fase ───
  const SKY = [["#1a0b2e", "#7a1f3d", "#f08a24"], ["#0b1030", "#4b1d6b", "#e0528d"], ["#1c0f08", "#8a3a10", "#ffc23d"], ["#04142c", "#0d4a78", "#3fc4c9"], ["#04190f", "#0e5a3a", "#b7d94a"], ["#0a1622", "#2a5f73", "#bfe8d0"], ["#220817", "#8c1c2e", "#ffa23d"]];
  function paintScene(c) {
    const P = 3, w = Math.ceil(W / P), h = Math.ceil(H / P); scene.width = w; scene.height = h; const g = scene.getContext("2d"), p = SKY[c.sector % 7], hz = Math.round(h * 0.74); let sd = c.n * 97 + 5; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const mix = (a, b, t) => { const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; };
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // degradê com pontilhado ordenado
    const col = (t) => (t < 0.55 ? mix(p[0], p[1], t / 0.55) : mix(p[1], p[2], (t - 0.55) / 0.45)), L0 = 16; for (let y = 0; y < hz; y++) for (let X4 = 0; X4 < 4; X4++) { const t = (y / hz) * L0, f = Math.floor(t) + (t % 1 > (BAY[(y % 4) * 4 + X4] + 0.5) / 16 ? 1 : 0); g.fillStyle = col(Math.min(1, f / L0)); for (let q = X4; q < w; q += 4) g.fillRect(q, y, 1, 1); }
    const sr = Math.round(Math.min(w, h) * 0.3), sxx = Math.round(w / 2), sy = hz - Math.round(sr * 0.35); for (let y = -sr; y < sr; y++) { if (sy + y >= hz) break; if (y > -sr * 0.1 && (y + sr) % 9 < 1 + (y / sr) * 4) continue; const l = Math.floor(Math.sqrt(sr * sr - y * y)); g.fillStyle = mix("#fff0a8", p[2], (y + sr) / (sr * 1.4) > 1 ? 1 : (y + sr) / (sr * 1.4)); g.fillRect(sxx - l, sy + y, l * 2, 1); }
    for (const [amp, base, t] of [[0.16, 0.05, 0.35], [0.1, 0.01, 0.12]]) { const a = R() * 9, b = R() * 9; g.fillStyle = mix("#030805", p[1], t); for (let q = 0; q < w; q++) { const m = Math.abs(Math.sin(q * 0.021 + a) * 0.6 + Math.sin(q * 0.047 + b) * 0.3 + Math.sin(q * 0.13 + a) * 0.1), y = Math.round(hz - h * (base + amp * m)); g.fillRect(q, y, 1, hz - y); } }
    g.fillStyle = "#040a06"; g.fillRect(0, hz, w, h - hz); for (let q = 0; q < 70; q++) { g.fillStyle = mix("#040a06", p[2], R() * 0.16); g.fillRect(R() * w, hz + R() * (h - hz), 4 + R() * 16, 1); }
    const palm = (bx, by, s) => { g.fillStyle = "#020604"; for (let q = 0; q < s; q++) g.fillRect(Math.round(bx + Math.sin(q / s * 1.4) * s * 0.18), by - q, Math.max(2, Math.round(3 - q / s)), 1); const tx = bx + Math.sin(1.4) * s * 0.18, ty = by - s; for (let f = 0; f < 8; f++) { const an = -Math.PI * (f / 7), L2 = s * (0.3 + (f % 3) * 0.05); for (let q = 0; q < L2; q++) { const u = q / L2, X5 = tx + Math.cos(an) * q, Y5 = ty + Math.sin(an) * q * 0.55 + u * u * s * 0.2; g.fillRect(Math.round(X5), Math.round(Y5), 1, Math.max(1, Math.round((1 - u) * 4 + 1))); } } };
    palm(w * 0.12, hz + 4, h * 0.34); palm(w * 0.9, hz + 6, h * 0.42); if (w > 220) { palm(w * 0.25, hz + 2, h * 0.24); palm(w * 0.76, hz + 2, h * 0.28); }
    const stack = (X6) => { const u = Math.max(15, Math.round(Math.min(w * 0.13, 34))); for (let q = 0; q < 4; q++) { const y = h - (q + 1) * u; g.fillStyle = "#0b120d"; g.fillRect(X6, y, u, u); g.fillStyle = RGB[q % 3]; g.globalAlpha = 0.5; g.fillRect(X6, y, u, 1); g.globalAlpha = 1; g.fillStyle = "#1d2a21"; g.beginPath(); g.arc(X6 + u / 2, y + u / 2, u * 0.4, 0, TAU); g.fill(); g.fillStyle = "#050806"; g.beginPath(); g.arc(X6 + u / 2, y + u / 2, u * 0.29, 0, TAU); g.fill(); g.fillStyle = "#33463a"; g.beginPath(); g.arc(X6 + u / 2, y + u / 2, u * 0.11, 0, TAU); g.fill(); } }; const u0 = Math.max(15, Math.round(Math.min(w * 0.13, 34))); stack(1); stack(w - u0 - 1); if (w > 220) { stack(u0 + 2); stack(w - u0 * 2 - 2); }
    g.fillStyle = "rgba(2,7,4,0.5)"; g.fillRect(0, 0, w, h); // recua o fundo para os blocos mandarem
  }
  function background(dt, c) {
    const key = c.n + "|" + W + "|" + H; if (key !== sceneKey) { sceneKey = key; paintScene(c); } x.imageSmoothingEnabled = false; x.drawImage(scene, 0, 0, scene.width * 3, scene.height * 3);
    for (const s of STARS) { const y = ((s.y + now * s.v) % 1) * H * 0.7; x.globalAlpha = (0.16 + s.s * 0.12) * (1 - y / (H * 0.7)); x.fillStyle = "#fff"; x.fillRect((((s.x * W - cam.x * s.s * 0.6) % W) + W) % W, y, s.s, s.s); }
    x.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const left = i < 3, bx = left ? W * 0.04 : W * 0.96, a = (left ? 1 : -1) * (0.35 + 0.3 * Math.sin(now * 0.5 + i * 1.9) + i % 3 * 0.12), len = H * 1.25, tx = bx + Math.sin(a) * len, ty = H - Math.cos(a) * len, g = x.createLinearGradient(bx, H, tx, ty), col = RGB[i % 3]; g.addColorStop(0, col + "55"); g.addColorStop(1, col + "00"); x.globalAlpha = 0.26 + beat * 0.45; x.fillStyle = g; const px = Math.cos(a) * len * 0.09, py = Math.sin(a) * len * 0.09; x.beginPath(); x.moveTo(bx, H); x.lineTo(tx - px, ty - py); x.lineTo(tx + px, ty + py); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    const n = 32, bw = W / n; for (let i = 0; i < n; i++) { const k = i % 24; if (i < 24) eq[k] = Math.max(0.05 + 0.05 * Math.sin(now * 2 + i * 0.7), eq[k] - dt * 1.5); const segs = Math.round(eq[k] * 13); for (let j = 0; j < segs; j++) { x.globalAlpha = 0.34; x.fillStyle = j < 6 ? RGB[2] : j < 10 ? RGB[1] : RGB[0]; x.fillRect(i * bw + 1, H - 14 - (j + 1) * 6, bw - 2, 4); } } x.globalAlpha = 1;
  }

  function overlay(dt, g, top, availH) {
    const c = g.c, cx = W / 2;
    if (g.act.harvest > 0 || g.boosted()) { x.strokeStyle = g.act.harvest > 0 ? "#22c55e" : "#FFD700"; x.globalAlpha = 0.35 + 0.25 * Math.sin(now * 6); x.lineWidth = 5; x.strokeRect(2.5, 2.5, W - 5, H - 5); x.globalAlpha = 1; }
    if (intro > 0) { const a = Math.min(1, intro / 0.3, (1.5 - intro) / 0.15 + 0.01), y = top + availH * 0.5; x.globalAlpha = a * 0.72; x.fillStyle = "#020a04"; x.fillRect(0, y - 38, W, 76); ["#ef4444", "#FFD700", "#22c55e"].forEach((q, i) => { x.fillStyle = q; x.fillRect((W / 3) * i, y - 38, W / 3, 3); x.fillRect((W / 3) * i, y + 35, W / 3, 3); }); const name = c.boss ? RASTAS[c.rasta].name : L("FASE ", "STAGE ") + ((c.n % 5) + 1); text(name, cx, y - 8, c.boss ? 18 : 16, c.boss ? "#FFD700" : "#fff", "center", a); text(c.boss ? L("CHEFE DO SETOR ", "SECTOR BOSS ") + (c.sector + 1) : L("SETOR ", "SECTOR ") + (c.sector + 1) + " · " + c.total + L(" BLOCOS", " BLOCKS"), cx, y + 17, 8, "#a3c4a3", "center", a); }
    if (banner) { banner.t += dt; const q = banner.t / banner.d; if (q >= 1) banner = null; else { const a = Math.min(1, (1 - q) * 4), pop = q < 0.12 ? 0.5 + (q / 0.12) * 0.6 : 1, y = top + availH * 0.24; const sz = Math.min(19, (W - 30) / banner.a.length); x.save(); x.translate(cx, y); x.scale(pop, pop); text(banner.a, 0, 0, sz, banner.col, "center", a); if (banner.b) text(banner.b, 0, 28, 11, "#fff", "center", a); x.restore(); } }
    if (comboFx) { const f = comboFx; f.t += dt; const q = f.t / 1.1; if (q >= 1) comboFx = null; else { const col = f.n >= 600 ? "#ef4444" : f.n >= 300 ? "#f472b6" : f.n >= 150 ? "#f59e0b" : "#FFD700", a = q < 0.65 ? 1 : (1 - q) / 0.35, y = top + availH * 0.76; x.save(); x.translate(cx, y); x.globalAlpha = a * 0.4; x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 16; i++) { const an = (i / 16) * TAU + q; x.moveTo(Math.cos(an) * (34 + q * 40), Math.sin(an) * (34 + q * 40)); x.lineTo(Math.cos(an) * (58 + q * 90), Math.sin(an) * (58 + q * 90)); } x.stroke(); const s = q < 0.12 ? 0.4 + q * 7 : 1.2 - Math.min(0.2, q); x.scale(s, s); text(f.n + "X", 0, 0, 30, col, "center", a); text("COMBO", 0, 27, 9, "#fff", "center", a); x.restore(); } }
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash * 0.55})`; x.fillRect(0, 0, W, H); }
  }
  function minimap(m) { const c = G.c, g = m.getContext("2d"); if (m.width !== c.W) { m.width = c.W; m.height = c.H; } g.clearRect(0, 0, c.W, c.H); for (let i = 0; i < c.hp.length; i++) if (c.max[i]) { g.fillStyle = c.hp[i] > 0 ? c.color[i] : "rgba(255,255,255,0.07)"; g.fillRect(i % c.W, (i / c.W) | 0, 1, 1); } g.fillStyle = "#fff"; for (const b of G.balls) g.fillRect(Math.round(b.x - 1), Math.round(b.y - 1), 2, 2); }
  const toWorld = (px, py) => [(px - W / 2) / cam.z + cam.x, (py - pad.t - Math.max(120, H - pad.t - pad.b) / 2) / cam.z + cam.y];
  return { frame, event, resize, minimap, toWorld, cards, pad, bind: (g) => { G = g; CROWD.both.then(() => { for (let i = 0; i < G.c.hp.length; i++) if (G.c.hp[i] > 0) drawCell(i); }, () => say(L("FALTAM OS AVATARES", "AVATARS MISSING"), "assets/colecao.png", "#ef4444", 6)); }, cv };
})();
