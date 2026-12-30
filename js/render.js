// RASTABALL — desenho em canvas. Vazio preto e blocos na penumbra: só acende o que a bola e as armas tocam.
var RENDER = (function () {
  "use strict";
  const { T, TAU, RASTAS, WEAPONS, TETRO, fmt, clamp } = CORE;
  const FONT = "'Press Start 2P', monospace", RGB = ["#ef4444", "#FFD700", "#22c55e"], TCOL = ["#22d3ee", "#3b82f6", "#f59e0b", "#FFD700", "#22c55e", "#a855f7", "#ef4444"];
  const LIT = 0.8; // segundos que um bloco atingido fica aceso
  const CP = 27; // bloco na camada em cache: avatar de 24 px exatos + moldura de 1 + vão de 1
  const cv = document.getElementById("game"), x = cv.getContext("2d"), layer = document.createElement("canvas"), lx = layer.getContext("2d"), dark = document.createElement("canvas"), dx2 = dark.getContext("2d"), sil = document.createElement("canvas"), sx = sil.getContext("2d"), cena = document.createElement("canvas"), light = document.createElement("canvas"), lg = light.getContext("2d"), tint = document.createElement("canvas"), tx2 = tint.getContext("2d"), b1 = document.createElement("canvas"), b2 = document.createElement("canvas");
  let W = 0, H = 0, D = 1, cam = { x: 0, y: 0, z: 20 }, intro = 0, shake = 0, flash = 0, beat = 0, now = 0, G = null, banner = null, comboFx = null, pad = { t: 90, b: 20, r: 0, o: 0, longe: false, titulo: false }, vp = { t: 90, b: 20, r: 0 }; // pad: espaço coberto pela interface; vp: o mesmo, animado
  let blasts = [], parts = [], rings = [], bolts = [], lasers = [], floats = [], flashes = new Map(), steps = new Uint8Array(0), pendV = 0, pendT = 0, pendP = null, trails = [], debris = [];

  const cards = AVATARS.map((a) => { const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d"); for (let i = 0; i < 576; i++) { g.fillStyle = a.pal[a.px.charCodeAt(i) - 48]; g.fillRect(i % 24, (i / 24) | 0, 1, 1); } return c.toDataURL(); });
  const glowC = {}; function glow(col) { if (glowC[col]) return glowC[col]; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(0.35, col + "66"); r.addColorStop(1, col + "00"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (glowC[col] = c); }
  function lit(col, px, py, r, a) { x.globalAlpha = a; x.globalCompositeOperation = "lighter"; x.drawImage(glow(col), px - r, py - r, r * 2, r * 2); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; }

  function text(s, px, py, size, col, align = "center", a = 1) { x.globalAlpha = a; x.font = `${size}px ${FONT}`; x.textAlign = align; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = Math.max(3, size / 3.2); x.strokeStyle = "rgba(0,0,0,0.88)"; x.strokeText(s, px, py); x.fillStyle = col; x.fillText(s, px, py); x.globalAlpha = 1; }
  const bmp = (g, k, px, py, sz, col) => g.drawImage(ICONS.sprite(k, col), px, py, sz, sz);
  function gain(s, px, py, col, a) { x.globalAlpha = a; x.font = "24px VT323, monospace"; x.textAlign = "left"; x.textBaseline = "middle"; const w = x.measureText(s).width + 20, l = Math.round(px - w / 2); x.lineWidth = 3; x.strokeStyle = "rgba(0,0,0,0.75)"; x.strokeText(s, l + 20, py); x.fillStyle = col; x.fillText(s, l + 20, py); bmp(x, "vibes", l, Math.round(py - 8), 16, "#22c55e"); x.globalAlpha = 1; } // símbolo + valor
  const SPEC = { 1: ["dub", "#ff5a4d", "#3a0808"], 2: ["vibes", "#ffe14d", "#4a3500"], 3: ["jah", "#4ade80", "#063318"] };
  const lift = (h) => { const v = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)), m = Math.max(...v); return m > 62 ? h : "#" + v.map((q) => Math.round(q * 0.6 + 30).toString(16).padStart(2, "0")).join(""); }; // preto vira grafite: o bloco continua legível
  // Um bloco = um CryptoRasta original (24x24 px intactos) dentro de uma moldura fina na cor da fase.
  function face(g, px, py, s, i, col, boss) {
    const b = s / 26; g.fillStyle = SKIN.claro(col, 0.45); g.fillRect(px, py, s, s); g.fillStyle = SKIN.escuro(col, 0.45); g.fillRect(px + b, py + b, s - b, s - b); CROWD.draw(g, i, px + b, py + b, s - b * 2, boss);
  }
  function brackets(g, a, b, w, h, k) { g.beginPath(); g.moveTo(a, b + k); g.lineTo(a, b); g.lineTo(a + k, b); g.moveTo(a + w - k, b); g.lineTo(a + w, b); g.lineTo(a + w, b + k); g.moveTo(a + w, b + h - k); g.lineTo(a + w, b + h); g.lineTo(a + w - k, b + h); g.moveTo(a + k, b + h); g.lineTo(a, b + h); g.lineTo(a, b + h - k); g.stroke(); }
  function drawCell(i) {
    const c = G.c, px = (i % c.W) * CP, py = ((i / c.W) | 0) * CP; lx.clearRect(px, py, CP, CP); dx2.clearRect(i % c.W, (i / c.W) | 0, 1, 1); sx.clearRect(i % c.W, (i / c.W) | 0, 1, 1); tx2.clearRect(i % c.W, (i / c.W) | 0, 1, 1); if (!(c.hp[i] > 0)) return; if (!c.type[i]) { tx2.fillStyle = c.color[i]; tx2.fillRect(i % c.W, (i / c.W) | 0, 1, 1); }
    const st = steps[i], ty = c.type[i], q = CP - 1;
    sx.fillStyle = SKIN.escuro(ty ? SPEC[ty][1] : c.color[i], 0.72); sx.fillRect(i % c.W, (i / c.W) | 0, 1, 1);
    dx2.fillStyle = `rgba(1,3,2,${ty ? 0.12 : (c.boss ? 0.36 : 0.4) * (1 - st * 0.13)})`; dx2.fillRect(i % c.W, (i / c.W) | 0, 1, 1); // penumbra: quanto mais ferido, mais aceso
    if (ty) { const s = SPEC[ty]; lx.drawImage(SKIN.carta(s[1], 1).c, px, py, q, q); lx.fillStyle = s[2]; lx.fillRect(px + 4, py + 4, q - 8, q - 8); bmp(lx, s[0], px + 4, py + 4, 18, s[1]); } else face(lx, px, py, q, i, c.boss ? lift(c.color[i]) : c.color[i], c.boss);
    if (st) { lx.fillStyle = "rgba(0,0,0,0.75)"; const k = i % 4; [[3, 4], [6, 7], [10, 6], [12, 11], [8, 14], [16, 16]].slice(0, st + 1).forEach(([a, b], z) => lx.fillRect(px + (k & 1 ? 23 - a : a + 1), py + (k & 2 ? 23 - b : b + 1), 3 + (z % 2) * 2, 2)); }
  }
  function build() { const c = G.c; CROWD.start(c.n + G.s.prestiges * 35, c); layer.width = c.W * CP; layer.height = c.H * CP; sil.width = dark.width = light.width = c.W; sil.height = dark.height = light.height = c.H; tint.width = c.W; tint.height = c.H; lx.imageSmoothingEnabled = false; steps = new Uint8Array(c.hp.length); for (let i = 0; i < c.hp.length; i++) if (c.max[i]) drawCell(i); flashes.clear(); debris = []; }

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

  function resize() { const r = cv.parentElement.getBoundingClientRect(); D = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; const w = Math.round(W * D), h = Math.round(H * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function burst(px, py, col, n, sp) { for (let i = 0; i < n && parts.length < 420; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random()); parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, l: 0.35 + Math.random() * 0.45, m: 0.8, c: col, s: 0.2 + Math.random() * 0.3 }); } }
  // o bloco quebra em pedaços do próprio avatar
  function shards(e) { const b = G.balls[0], a0 = Math.atan2(e.y - b.y, e.x - b.x), n = debris.length > 140 ? 2 : 6; for (let k = 0; k < n && debris.length < 220; k++) { const cx = (Math.random() * 4) | 0, cy = (Math.random() * 4) | 0, a = a0 + (Math.random() - 0.5) * 2.2, v = 5 + Math.random() * 15; debris.push({ i: e.i, cx: cx * 6, cy: cy * 6, x: e.x + (cx - 1.5) / 4, y: e.y + (cy - 1.5) / 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 0, w: (Math.random() - 0.5) * 22, l: 0.45 + Math.random() * 0.4 }); } }
  const ring = (px, py, r, col, d = 0.35, w = 3) => rings.length < 60 && rings.push({ x: px, y: py, r, c: col, t: 0, d, w });
  const say = (a, b, col, d = 1.8) => (banner = { a, b, col, t: 0, d });

  function event(e) {
    switch (e.type) {
      case "colony": build(); intro = 1.5; parts = []; bolts = []; lasers = []; trails = []; break;
      case "dirty": drawCell(e.i); break;
      case "hit": { const c = G.c, st = Math.min(5, Math.ceil((1 - c.hp[e.i] / c.max[e.i]) * 6 - 0.35)); if (st !== steps[e.i]) { steps[e.i] = st; drawCell(e.i); } if (!(flashes.get(e.i) > LIT * 0.55)) flashes.set(e.i, LIT); break; }
      case "break": drawCell(e.i); flashes.delete(e.i); burst(e.x, e.y, e.color, 3, 12); if (!e.ty) shards(e); beat = Math.min(1, beat + 0.03); pendV += e.v; pendP = e; if (e.crit && floats.length < 14 && Math.random() < 0.08) floats.push({ s: "CRIT!", x: e.x, y: e.y, c: "#ef4444", z: 9, t: 0, d: 0.7 }); if (e.ty === 2) { ring(e.x, e.y, 4, "#FFD700"); burst(e.x, e.y, "#FFD700", 16, 18); } if (e.ty === 3) { ring(e.x, e.y, 4, "#22c55e"); floats.push({ s: "+RIDDIM", x: e.x, y: e.y, c: "#22c55e", z: 9, t: 0, d: 0.9 }); } break;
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
    const kp = intro > 1.45 ? 1 : 1 - Math.exp(-dt * 9); vp.t += (pad.t - vp.t) * kp; vp.b += (pad.b + pad.o - vp.b) * kp; vp.r += (pad.r - vp.r) * kp;
    const top = vp.t, VW = W - vp.r, availH = Math.max(90, H - top - vp.b), fit = Math.min((VW - 24) / (c.W + 1), availH / (c.H + 1)); intro = Math.max(0, intro - dt);
    const follow = g.s.opt.zoom && !pad.longe && intro <= 0 && !g.done, px1 = CP / D, tz = follow ? Math.max(fit, px1 * Math.max(1, Math.round(Math.min(W - pad.r, H * 0.95) / 16 / px1))) : Math.min(fit, 40); // ~16 blocos na tela, em múltiplo exato do pixel do avatar
    const vw = VW / tz, vh = availH / tz, lim = (p, size, v) => (v >= size + 1 ? size / 2 : clamp(p, v / 2 - 1, size - v / 2 + 1));
    const tx = follow ? lim(b0.x, c.W, vw) : c.W / 2, ty = follow ? lim(b0.y, c.H, vh) : c.H / 2, k = 1 - Math.exp(-dt * (pad.longe ? 1.4 : 3.2));
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k; if (!isFinite(cam.x) || intro > 1.45) { cam.x = c.W / 2; cam.y = c.H / 2; cam.z = Math.min(fit, 40); }
    if (Math.abs(cam.z - tz) < 0.02) cam.z = tz; const Z = cam.z, snap = (v) => Math.round(v * D) / D, ox = snap(VW / 2 - cam.x * Z), oy = snap(top + availH / 2 - cam.y * Z);
    beat *= Math.exp(-dt * 3); shake = Math.max(0, shake - dt * 2.6); flash = Math.max(0, flash - dt * 1.8);

    x.setTransform(D, 0, 0, D, 0, 0); background(dt, c);
    const sh = shake * shake * 9; x.save(); x.translate(ox + (Math.random() - 0.5) * sh, oy + (Math.random() - 0.5) * sh);
    const X = (v) => v * Z;

    const inv = CORE.PALETTES[c.sector % 7];
    // sombra e lateral: os blocos têm espessura
    x.imageSmoothingEnabled = false; const prof = Math.max(2, Z * 0.32); x.globalAlpha = 0.4; x.drawImage(sil, 0, prof * 2.6, X(c.W), X(c.H)); x.globalAlpha = 1; x.drawImage(sil, 0, prof, X(c.W), X(c.H)); x.drawImage(sil, 0, prof / 2, X(c.W), X(c.H));
    x.imageSmoothingEnabled = Math.abs(Z * D - CP) > 0.1; x.drawImage(layer, 0, 0, X(c.W), X(c.H)); x.imageSmoothingEnabled = false;
    const far = clamp((22 - Z * D) / 8, 0, 1); if (far > 0) { x.globalAlpha = far * (c.boss ? 0.6 : 0.55); x.drawImage(tint, 0, 0, X(c.W), X(c.H)); x.globalAlpha = 1; }
    // luz: a penumbra é um pixel por bloco, então a claridade anda de bloco em bloco
    { lg.globalCompositeOperation = "copy"; lg.drawImage(dark, 0, 0); lg.globalCompositeOperation = "destination-out"; const spot = (px, py, r, a) => { const g2 = lg.createRadialGradient(px, py, 0, px, py, r); g2.addColorStop(0, `rgba(0,0,0,${a})`); g2.addColorStop(0.35, `rgba(0,0,0,${a * 0.6})`); g2.addColorStop(1, "rgba(0,0,0,0)"); lg.fillStyle = g2; lg.fillRect(px - r, py - r, r * 2, r * 2); };
      for (const b of g.balls) spot(b.x, b.y, 5.5, 0.8); for (const q of blasts) spot(q.x, q.y, q.r * 2, 1 - q.t / 0.3); for (const [i, t] of flashes) { lg.fillStyle = `rgba(0,0,0,${Math.min(1, t / (LIT * 0.6))})`; lg.fillRect(i % c.W, (i / c.W) | 0, 1, 1); }
      x.globalAlpha = 1 - far * (c.boss ? 0.75 : 0.5); x.drawImage(light, 0, 0, X(c.W), X(c.H)); x.globalAlpha = 1; }
    let gl = 0; for (const [i, t] of flashes) { // bloco atingido: clarão, contorno aceso e mira
      const px = X(i % c.W), py = X((i / c.W) | 0), q = t / LIT, s = Z - 1; if (gl++ < 40) lit(inv[1], px + Z / 2, py + Z / 2, Z * 1.2, q * 0.26);
      if (t > LIT - 0.09) { x.fillStyle = `rgba(255,255,255,${flashes.size > 8 ? 0.22 : 0.45})`; x.fillRect(px, py, s, s); } x.globalAlpha = q; x.strokeStyle = "#fff6cf"; x.lineWidth = Math.max(1, Z * 0.05); x.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1); if (q > 0.5 && flashes.size < 9) brackets(x, px - Z * 0.18, py - Z * 0.18, s + Z * 0.36, s + Z * 0.36, Z * 0.25); x.globalAlpha = 1;
      if (t - dt <= 0) flashes.delete(i); else flashes.set(i, t - dt); }
    for (const b of g.balls) lit(g.act.fyah > 0 ? "#ef4444" : "#ffb347", X(b.x), X(b.y), X(4), 0.16 + beat * 0.1);
    if (g.act.quake > 0) { x.fillStyle = `rgba(168,85,247,${0.26 + 0.14 * Math.sin(now * 14)})`; for (let i = 0; i < c.weak.length; i++) if (c.weak[i] > g.t && c.hp[i] > 0) x.fillRect(X(i % c.W), X((i / c.W) | 0), Z, Z); }

    // buracos do dub e fumaça
    for (const h of g.holes) { const px = X(h.x), py = X(h.y), r = X(h.r) * Math.min(1, h.t * 2, (2.6 - h.t) * 4 + 0.1); lit("#818cf8", px, py, r * 1.5, 0.7); x.fillStyle = "#05030f"; x.beginPath(); x.arc(px, py, r * 0.45, 0, TAU); x.fill(); x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.strokeStyle = i % 2 ? "#818cf8" : "#22d3ee"; const a = -now * 7 + i * 1.05; x.beginPath(); x.arc(px, py, r * (0.5 + i * 0.09), a, a + 1.5); x.stroke(); } }
    for (const p of g.clouds) { const a = Math.min(1, p.t, (4 - p.t) * 3); for (let i = 0; i < 26; i++) { const an = i * 2.4 + now * (i % 2 ? 0.5 : -0.4), rr = p.r * Math.sqrt(((i * 37) % 26) / 26), s = Z * (0.4 + ((i * 13) % 5) * 0.12); x.globalAlpha = a * (0.16 + (i % 4) * 0.05); x.fillStyle = ["#d9f99d", "#a3e635", "#e5e7eb", "#86efac"][i % 4]; x.fillRect(Math.round(X(p.x + Math.cos(an) * rr) - s / 2), Math.round(X(p.y + Math.sin(an) * rr) - s / 2), s, s); } x.globalAlpha = 1; }

    for (const p of g.tetros) { const col = TCOL[p.s], z2 = Z; for (const [a, e] of TETRO[p.s]) { const px = X(p.x + a), py = X(p.y + e); lit(col, px + Z * 0.5, py, Z * 1.5, 0.6); const g3 = x.createLinearGradient(0, py - Z * 4, 0, py); g3.addColorStop(0, col + "00"); g3.addColorStop(1, col + "77"); x.fillStyle = g3; x.fillRect(px + 2, py - Z * 4, z2 - 4, Z * 4); face(x, px, py, z2 - 1, p.s * 40 + a * 7 + e, col); } }
    for (const l of lasers) { const k2 = l.t / 0.28, w = Z * 0.3 * k2 + 1, L0 = X(-3), L1 = X(c.W + 6); x.globalCompositeOperation = "lighter"; for (const [ww, col, a] of [[w * 2.6, "#ef4444", 0.35], [w, "#ff6b6b", 0.9], [w * 0.4, "#ffffff", 1]]) { x.globalAlpha = a * k2; x.fillStyle = col; if (l.v) x.fillRect(X(l.p) - ww / 2, L0, ww, L1); else x.fillRect(L0, X(l.p) - ww / 2, L1, ww); } x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; l.t -= dt; } lasers = lasers.filter((l) => l.t > 0);
    for (const b of bolts) { for (const [w, col] of [[Z * 0.25, "rgba(34,211,238,0.35)"], [Math.max(1, Z * 0.1), "#cffafe"]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); b.p.forEach(([a, e], i) => { if (!i) return x.moveTo(X(a), X(e)); const [pa, pe] = b.p[i - 1]; for (let q = 1; q < 4; q++) x.lineTo(X(pa + ((a - pa) * q) / 4 + (Math.random() - 0.5) * 0.7), X(pe + ((e - pe) * q) / 4 + (Math.random() - 0.5) * 0.7)); x.lineTo(X(a), X(e)); }); x.stroke(); } for (const [a, e] of b.p.slice(1)) lit("#22d3ee", X(a), X(e), Z * 1.6, 0.5 * (b.t / 0.22)); b.t -= dt; } bolts = bolts.filter((b) => b.t > 0);

    rings = rings.filter((r) => (r.t += dt) < r.d); for (const r of rings) { if (r.t < 0) continue; const q = r.t / r.d; x.globalAlpha = 1 - q; x.strokeStyle = r.c; x.lineWidth = r.w * (1 - q) + 1; x.beginPath(); x.arc(X(r.x), X(r.y), X(r.r) * q + 2, 0, TAU); x.stroke(); } x.globalAlpha = 1;
    blasts = blasts.filter((q) => (q.t += dt) < 0.3); for (const q of blasts) { const k3 = 1 - q.t / 0.3; lit("#ffb020", X(q.x), X(q.y), X(q.r * (1.2 + q.t * 3)), k3); lit("#ffffff", X(q.x), X(q.y), X(q.r * 0.7), k3 * k3); }
    debris = debris.filter((p) => (p.l -= dt) > 0); for (const p of debris) { p.vy += 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; x.save(); x.globalAlpha = Math.min(1, p.l * 3.5); x.translate(X(p.x), X(p.y)); x.rotate(p.r); const z = Z * 0.27; CROWD.piece(x, p.i, p.cx, p.cy, 6, -z / 2, -z / 2, z); x.restore(); }
    parts = parts.filter((p) => (p.l -= dt) > 0); for (const p of parts) { p.vy += 44 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, (p.l / p.m) * 1.6); x.fillStyle = p.c; const s = Math.max(2, p.s * Z); x.fillRect(X(p.x) - s / 2, X(p.y) - s / 2, s, s); } x.globalAlpha = 1;

    for (const p of g.shots) { if (p.t < 0) continue; if (p.k === "leaf") { lit("#22c55e", X(p.x), X(p.y), Z * 0.8, 0.6); x.save(); x.translate(X(p.x), X(p.y)); x.rotate(now * 9); bmp(x, "leaf", -Z * 0.32, -Z * 0.32, Z * 0.64, "#4ade80"); x.restore(); } else { lit("#f472b6", X(p.x), X(p.y), Z * 0.8, 0.7); bmp(x, "dub", X(p.x) - Z * 0.3, X(p.y) - Z * 0.3, Z * 0.6, "#f472b6"); } }
    if (g.s.weapons.drone) { const d = g.drone; lit("#f472b6", X(d.x), X(d.y), Z * 1.1, 0.45); bmp(x, "drone", X(d.x) - Z * 0.45, X(d.y) - Z * 0.45, Z * 0.9, "#f472b6"); }
    if (g.s.weapons.vinyl) { const n = 2 + g.wtier("vinyl"); for (let i = 0; i < n; i++) { const a = g.orbit + (i * TAU) / n, px = X(b0.x + Math.cos(a) * 1.5), py = X(b0.y + Math.sin(a) * 1.5), r = Z * 0.27; lit("#a855f7", px, py, r * 1.9, 0.5); x.fillStyle = "#0b0b12"; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.strokeStyle = "#a855f7"; x.lineWidth = Math.max(1, Z * 0.06); x.stroke(); x.strokeStyle = "rgba(255,255,255,0.35)"; x.lineWidth = 1; x.beginPath(); x.arc(px, py, r * 0.68, now * 12, now * 12 + 1.6); x.stroke(); x.fillStyle = RGB[i % 3]; x.beginPath(); x.arc(px, py, r * 0.36, 0, TAU); x.fill(); } }

    // rastro de cometa: vermelho, ouro e verde afinando até sumir
    g.balls.forEach((b, i) => { const t = (trails[i] = trails[i] || []); t.push([b.x, b.y, now]); while (t.length && now - t[0][2] > 0.15) t.shift(); if (t.length < 3) return;
      const n = t.length, e = t.map((p, j) => { const u = t[Math.max(0, j - 1)], v = t[Math.min(n - 1, j + 1)], ax = v[0] - u[0], ay = v[1] - u[1], m = Math.hypot(ax, ay) || 1, w = b.r * 1.8 * (j / (n - 1)); return [p[0], p[1], (-ay / m) * w, (ax / m) * w]; });
      for (let q = 0; q < 3; q++) { const gr = x.createLinearGradient(X(t[0][0]), X(t[0][1]), X(b.x), X(b.y) + 0.01); gr.addColorStop(0, RGB[q] + "00"); gr.addColorStop(1, RGB[q] + "ee"); x.fillStyle = gr; x.beginPath(); const o0 = q / 3 - 0.5, o1 = o0 + 0.34; for (let j = 0; j < n; j++) x.lineTo(X(e[j][0] + e[j][2] * o0), X(e[j][1] + e[j][3] * o0)); for (let j = n - 1; j >= 0; j--) x.lineTo(X(e[j][0] + e[j][2] * o1), X(e[j][1] + e[j][3] * o1)); x.fill(); } });
    trails.length = g.balls.length; for (let i = g.balls.length - 1; i >= 0; i--) ball(g, g.balls[i], i, Z, dt);

    // vibes ganhas: agrupa para não virar chuva de números
    pendT += dt; if (pendT > 0.16 && pendP) { floats.push({ s: "+" + fmt(pendV), x: pendP.x, y: pendP.y, c: pendP.ty === 2 ? "#FFD700" : "#f1f5ee", v: 1, t: 0, d: 0.95 }); pendV = 0; pendT = 0; pendP = null; }
    floats = floats.filter((f) => (f.t += dt) < f.d); for (const f of floats) { const q = f.t / f.d; if (f.v) { gain(f.s, X(f.x), X(f.y) - q * 30, f.c, Math.min(1, (1 - q) * 2)); continue; } text(f.s, X(f.x), X(f.y) - q * 38, f.z * (q < 0.15 ? 1 + (0.15 - q) * 3 : 1), f.c, "center", Math.min(1, (1 - q) * 2.4)); }
    x.restore(); bloom(dt); overlay(dt, g, top, availH);
  }

  function ball(g, b, i, Z, dt) {
    const px = b.x * Z, py = b.y * Z, R = Math.max(b.r * Z, 4.5), fy = g.act.fyah > 0, col = fy ? "#ef4444" : i ? RASTAS.find((r) => r.id === b.id).color : "#FFD700";
    lit(col, px, py, Z * (0.9 + beat * 0.3), 0.55); x.save(); x.translate(px, py); const a = Math.atan2(b.vy, b.vx), s = b.sq * 0.15; x.rotate(a); x.scale(1 - s, 1 + s); x.rotate(-a); x.imageSmoothingEnabled = true;
    x.fillStyle = "#050a06"; x.beginPath(); x.arc(0, 0, R + Math.max(0.75, R * 0.12), 0, TAU); x.fill(); x.drawImage(sphere(i, b, dt), -R, -R, R * 2, R * 2); x.restore(); x.imageSmoothingEnabled = false;
    if (fy) for (let q = 0; q < 2; q++) if (parts.length < 400) parts.push({ x: b.x + (Math.random() - 0.5) * 0.5, y: b.y - 0.2, vx: (Math.random() - 0.5) * 4, vy: -16 - Math.random() * 10, l: 0.35, m: 0.4, c: Math.random() < 0.5 ? "#f59e0b" : "#ef4444", s: 0.22 });
  }

  // Brilho: reduz o quadro, realça as luzes (multiplica por si) e soma de volta desfocado
  let slow = 0, lite = false; // aparelho lento: desliga o brilho sozinho
  function bloom(dt) {
    slow = Math.max(0, slow + (dt > 0.026 ? dt : -dt * 0.5)); if (slow > 3) lite = true; if (lite) return;
    const w = Math.max(2, Math.round(cv.width / 6)), h = Math.max(2, Math.round(cv.height / 6)); if (b1.width !== w || b1.height !== h) { b1.width = w; b1.height = h; b2.width = Math.round(w / 3); b2.height = Math.round(h / 3); }
    const g = b1.getContext("2d"), g2 = b2.getContext("2d"); g.globalCompositeOperation = "copy"; g.drawImage(cv, 0, 0, w, h); g.globalCompositeOperation = "multiply"; g.drawImage(b1, 0, 0); g2.globalCompositeOperation = "copy"; g2.drawImage(b1, 0, 0, b2.width, b2.height);
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.14; x.drawImage(b1, 0, 0, W, H); x.globalAlpha = 0.2; x.drawImage(b2, 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    const v = x.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.4, W / 2, H * 0.48, Math.max(W, H) * 0.72); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.35)"); x.fillStyle = v; x.fillRect(0, 0, W, H);
  }

  // ─── Fundo: vazio, com um sopro da cor da fase para dar profundidade ───
  // Um disco de vinil gigante na cor do setor, com degradê pontilhado e caixas de som em silhueta.
  let cenaK = "";
  function pintaCena(c) {
    const P = 3, w = Math.ceil(W / P), h = Math.ceil(H / P), cor = c.boss ? "#c98a12" : CORE.PALETTES[c.sector % 7][1], g = cena.getContext("2d"); cena.width = w; cena.height = h;
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], tons = Array.from({ length: 12 }, (_, i) => SKIN.mix("#07060d", cor, 0.02 + i * 0.022)), cx = w / 2, cy = h * 0.5, R0 = Math.min(Math.max(w, h) * 0.46, Math.min(w, h) * 0.85);
    const T = tons.map((t) => [1, 3, 5].map((k) => parseInt(t.slice(k, k + 2), 16))), im = g.createImageData(w, h), dd = im.data;
    for (let y = 0, p = 0; y < h; y++) for (let q = 0; q < w; q++, p += 4) { const dx = q - cx, dy = y - cy, d = Math.hypot(dx, dy); let v = 1 + (y / h) * 5; if (d < R0) { const an = Math.atan2(dy, dx), br = Math.pow(Math.abs(Math.cos(an - 0.8)), 10) * 3.2; v = d < R0 * 0.07 ? 0 : d < R0 * 0.3 ? 5.5 + br * 0.6 : 1.6 + ((d | 0) % 7 < 2 ? 1.3 : 0) + br; } else if (d < R0 + 2) v = 6; const t = Math.min(11, Math.max(0, Math.floor(v) + (v % 1 > (BAY[(y % 4) * 4 + (q % 4)] + 0.5) / 16 ? 1 : 0))), C = T[t]; dd[p] = C[0]; dd[p + 1] = C[1]; dd[p + 2] = C[2]; dd[p + 3] = 255; }
    g.putImageData(im, 0, 0);
    const u = Math.max(22, Math.min(46, Math.round(w * 0.16))), torre = (x0, n) => { for (let i = 0; i < n; i++) { const y = h - (i + 1) * u; g.fillStyle = "#050409"; g.fillRect(x0, y, u, u); g.fillStyle = tons[4]; g.fillRect(x0 + 1, y + 1, u - 2, 1); SKIN.rr(g, x0 + 3, y + 3, u - 6, u - 6, (u - 6) / 2, tons[3]); SKIN.rr(g, x0 + 5, y + 5, u - 10, u - 10, (u - 10) / 2, "#050409"); const k = Math.round(u * 0.3); SKIN.rr(g, x0 + ((u - k) >> 1), y + ((u - k) >> 1), k, k, k / 2, tons[6]); } };
    torre(0, 6); torre(w - u, 6); if (w > 260) { torre(u, 4); torre(w - u * 2, 4); }
  }
  function background(dt, c) {
    const k = c.n + "|" + W + "|" + H; if (k !== cenaK) { cenaK = k; pintaCena(c); } x.imageSmoothingEnabled = false; x.drawImage(cena, 0, 0, cena.width * 3, cena.height * 3);
    x.globalCompositeOperation = "lighter"; for (let i = 0; i < 4; i++) { const bx = i < 2 ? 0 : W, a = (i < 2 ? 1 : -1) * (0.45 + 0.28 * Math.sin(now * 0.35 + i * 1.9)), len = H * 1.2, tx = bx + Math.sin(a) * len, ty = H - Math.cos(a) * len, g = x.createLinearGradient(bx, H, tx, ty), col = RGB[i % 3]; g.addColorStop(0, col + "40"); g.addColorStop(1, col + "00"); x.globalAlpha = 0.3 + beat * 0.4; x.fillStyle = g; const ax = Math.cos(a) * len * 0.1, ay = Math.sin(a) * len * 0.1; x.beginPath(); x.moveTo(bx, H); x.lineTo(tx - ax, ty - ay); x.lineTo(tx + ax, ty + ay); x.fill(); }
    x.globalCompositeOperation = "source-over"; for (let i = 0; i < 26; i++) { const f = (now * (0.012 + (i % 5) * 0.004) + i * 0.137) % 1, px = ((i * 0.618) % 1) * W + Math.sin(now * 0.6 + i) * 14; x.globalAlpha = Math.sin(f * Math.PI) * 0.35; x.fillStyle = RGB[i % 3]; const z = 2 + (i % 2); x.fillRect(Math.round(px), Math.round(H * (1 - f)), z, z); } x.globalAlpha = 1;
  }
  // a bola grande da tela de título, girando
  function bolao() { const c = document.createElement("canvas"); c.width = c.height = BS; const g = c.getContext("2d"); let v = performance.now(); const f = (t) => { if (!c.isConnected && t - v > 500) return; if (c.isConnected) v = t; g.clearRect(0, 0, BS, BS); g.drawImage(sphere(9, { vx: 5, vy: 1.5 }, 1 / 60), 0, 0); requestAnimationFrame(f); }; requestAnimationFrame(f); return c; }

  function overlay(dt, g, top, availH) {
    const c = g.c, VW = W - vp.r, cx = VW / 2;
    if (g.act.harvest > 0 || g.boosted()) { x.strokeStyle = g.act.harvest > 0 ? "#22c55e" : "#FFD700"; x.globalAlpha = 0.35 + 0.25 * Math.sin(now * 6); x.lineWidth = 5; x.strokeRect(2.5, 2.5, W - 5, H - 5); x.globalAlpha = 1; }
    if (intro > 0 && !pad.titulo) { const a = Math.min(1, intro / 0.3, (1.5 - intro) / 0.15 + 0.01), y = top + availH * 0.5; const bw = Math.min(VW - 28, 330), bx = Math.round((VW - bw) / 2), by = Math.round(y - 46); x.globalAlpha = a; SKIN.nove(x, "cab", bx, by, bw, 92); const name = c.boss ? RASTAS[c.rasta].name : L("FASE ", "STAGE ") + ((c.n % 5) + 1); text(name, cx, y - 8, c.boss ? 18 : 16, c.boss ? "#FFD700" : "#fff", "center", a); text(c.boss ? L("CHEFE DO SETOR ", "SECTOR BOSS ") + (c.sector + 1) : L("SETOR ", "SECTOR ") + (c.sector + 1) + " · " + c.total + L(" BLOCOS", " BLOCKS"), cx, y + 17, 8, "#a3c4a3", "center", a); }
    if (banner) { banner.t += dt; const q = banner.t / banner.d; if (q >= 1) banner = null; else { const a = Math.min(1, (1 - q) * 4), pop = q < 0.12 ? 0.5 + (q / 0.12) * 0.6 : 1, y = top + availH * 0.24; const sz = Math.min(19, (VW - 30) / banner.a.length); x.save(); x.translate(cx, y); x.scale(pop, pop); text(banner.a, 0, 0, sz, banner.col, "center", a); if (banner.b) text(banner.b, 0, 28, 11, "#fff", "center", a); x.restore(); } }
    if (comboFx) { const f = comboFx; f.t += dt; const q = f.t / 1.1; if (q >= 1) comboFx = null; else { const col = f.n >= 600 ? "#ef4444" : f.n >= 300 ? "#f472b6" : f.n >= 150 ? "#f59e0b" : "#FFD700", a = q < 0.65 ? 1 : (1 - q) / 0.35, y = top + availH * 0.76; x.save(); x.translate(cx, y); x.globalAlpha = a * 0.4; x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 16; i++) { const an = (i / 16) * TAU + q; x.moveTo(Math.cos(an) * (34 + q * 40), Math.sin(an) * (34 + q * 40)); x.lineTo(Math.cos(an) * (58 + q * 90), Math.sin(an) * (58 + q * 90)); } x.stroke(); const s = q < 0.12 ? 0.4 + q * 7 : 1.2 - Math.min(0.2, q); x.scale(s, s); text(f.n + "X", 0, 0, 30, col, "center", a); text("COMBO", 0, 27, 9, "#fff", "center", a); x.restore(); } }
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash * 0.55})`; x.fillRect(0, 0, W, H); }
  }
  function minimap(m) { const c = G.c, g = m.getContext("2d"); if (m.width !== c.W) { m.width = c.W; m.height = c.H; } g.clearRect(0, 0, c.W, c.H); for (let i = 0; i < c.hp.length; i++) if (c.max[i]) { g.fillStyle = c.hp[i] > 0 ? c.color[i] : "rgba(255,255,255,0.07)"; g.fillRect(i % c.W, (i / c.W) | 0, 1, 1); } g.fillStyle = "#fff"; for (const b of G.balls) g.fillRect(Math.round(b.x - 1), Math.round(b.y - 1), 2, 2); }
  const toWorld = (px, py) => [(px - (W - vp.r) / 2) / cam.z + cam.x, (py - vp.t - Math.max(90, H - vp.t - vp.b) / 2) / cam.z + cam.y];
  return { bolao, frame, event, resize, minimap, toWorld, cards, pad, bind: (g) => { G = g; CROWD.both.then(() => { for (let i = 0; i < G.c.hp.length; i++) if (G.c.hp[i] > 0) drawCell(i); }, () => say(L("FALTAM OS AVATARES", "AVATARS MISSING"), "assets/colecao.png", "#ef4444", 6)); }, cv };
})();
