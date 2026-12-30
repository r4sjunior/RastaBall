// Pele do jogo: molduras, botões e placas em pixel art, pintados por código e usados como 9 fatias.
var SKIN = (function () {
  const ESC = 4, tex = {}; // cada textura é ampliada 4x para ficar nítida em qualquer tela
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const claro = (c, t) => mix(c, "#fff4cf", t), escuro = (c, t) => mix(c, "#070406", t);
  function rr(g, x, y, w, h, r, col) { // retângulo de cantos redondos, pixel a pixel
    g.fillStyle = col; for (let i = 0; i < h; i++) { const d = Math.min(i, h - 1 - i); let k = 0; if (d < r) { const t = r - d - 0.5; k = Math.round(r - Math.sqrt(r * r - t * t)); } g.fillRect(x + k, y + i, w - k * 2, 1); }
  }
  // f = fatias [topo, direita, base, esquerda] em pixels de arte
  function make(k, w, h, f, draw) {
    if (tex[k]) return tex[k]; const a = document.createElement("canvas"); a.width = w; a.height = h; draw(a.getContext("2d")); const c = document.createElement("canvas"); c.width = w * ESC; c.height = h * ESC; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(a, 0, 0, c.width, c.height);
    return (tex[k] = { c: a, f, url: `url(${c.toDataURL()})` });
  }
  const botao = (col, down) => make("b" + col + (down ? 1 : 0), 24, 24, [7, 7, 10, 7], (g) => {
    const y = down ? 3 : 0; rr(g, 0, y, 24, 24 - y, 5, "#0b0705"); rr(g, 1, y + 1, 22, 22 - y, 4, escuro(col, 0.55)); const h = down ? 18 : 17;
    rr(g, 1, y + 1, 22, h, 4, claro(col, 0.35)); rr(g, 2, y + 2, 20, h - 2, 3, col); rr(g, 2, y + 9, 20, h - 9, 3, escuro(col, 0.16)); g.fillStyle = escuro(col, 0.16); g.fillRect(2, y + 9, 20, 3);
    g.fillStyle = claro(col, 0.75); g.fillRect(5, y + 2, 10, 1); g.fillRect(3, y + 4, 1, 3); g.fillRect(17, y + 2, 2, 1);
  });
  const rebite = (g, x, y, c) => { g.fillStyle = "#0b0705"; g.fillRect(x, y, 3, 3); g.fillStyle = c; g.fillRect(x, y, 2, 2); g.fillStyle = claro(c, 0.8); g.fillRect(x, y, 1, 1); };
  const madeira = (k, w, borda, miolo) => make(k, w, w, [borda + 5, borda + 5, borda + 5, borda + 5], (g) => {
    rr(g, 0, 0, w, w, 4, "#0b0705"); rr(g, 1, 1, w - 2, w - 2, 3, "#8a4f22"); g.fillStyle = "#b8733a"; g.fillRect(3, 1, w - 6, 1); g.fillRect(1, 3, 1, w - 6); g.fillStyle = "#4a2610"; g.fillRect(3, w - 2, w - 6, 1); g.fillRect(w - 2, 3, 1, w - 6);
    g.fillStyle = "#6f3c18"; for (let q = 3; q < borda; q += 2) { g.fillRect(q, q, w - q * 2, 1); g.fillRect(q, w - 1 - q, w - q * 2, 1); g.fillRect(q, q, 1, w - q * 2); g.fillRect(w - 1 - q, q, 1, w - q * 2); }
    const b = borda; g.fillStyle = "#0b0705"; g.fillRect(b, b, w - b * 2, w - b * 2); g.fillStyle = miolo; g.fillRect(b + 1, b + 1, w - b * 2 - 2, w - b * 2 - 2); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(b + 1, b + 1, w - b * 2 - 2, 2);
    const m = borda + 3; for (const [X, Y] of [[0, 0], [w - m, 0], [0, w - m], [w - m, w - m]]) { rr(g, X, Y, m, m, 3, "#0b0705"); rr(g, X + 1, Y + 1, m - 2, m - 2, 2, "#e0a326"); g.fillStyle = "#ffe08a"; g.fillRect(X + 2, Y + 1, m - 5, 1); g.fillStyle = "#94600f"; g.fillRect(X + 2, Y + m - 2, m - 4, 1); rebite(g, X + ((m - 3) >> 1), Y + ((m - 3) >> 1), "#fff0b8"); }
  });
  const placa = (k, col, r = 3) => make(k, 24, 24, [6, 6, 6, 6], (g) => { rr(g, 0, 0, 24, 24, r + 1, "#0b0705"); rr(g, 1, 1, 22, 22, r, escuro(col, 0.45)); rr(g, 1, 1, 22, 20, r, claro(col, 0.22)); rr(g, 2, 2, 20, 19, r - 1, col); });
  const cava = (k, col) => make(k, 16, 16, [5, 5, 5, 5], (g) => { rr(g, 0, 0, 16, 16, 3, "#4d6b52"); rr(g, 0, 0, 16, 15, 3, "#050805"); rr(g, 1, 2, 14, 12, 2, col); });
  const carta = (col, viva) => make("c" + col + viva, 28, 28, [8, 8, 8, 8], (g) => { const c = viva ? col : "#3a4540"; rr(g, 0, 0, 28, 28, 5, "#0b0705"); rr(g, 1, 1, 26, 26, 4, escuro(c, 0.5)); rr(g, 1, 1, 26, 24, 4, claro(c, 0.45)); rr(g, 2, 2, 24, 23, 3, c); rr(g, 4, 4, 20, 20, 2, "#0b0705"); rr(g, 5, 5, 18, 18, 1, mix("#101a14", c, 0.16)); });
  const fita = make("fita", 32, 18, [5, 9, 6, 9], (g) => { g.fillStyle = "#0b0705"; g.fillRect(0, 4, 32, 14); g.fillStyle = "#7d1717"; g.fillRect(1, 5, 30, 12); g.fillStyle = "#0b0705"; for (const [x, s] of [[0, 1], [31, -1]]) for (let i = 0; i < 4; i++) { g.clearRect(s > 0 ? 0 : 32 - (4 - i), 9 + i - 2, 4 - i, 1); g.clearRect(s > 0 ? 0 : 32 - (4 - i), 14 - i, 4 - i, 1); } g.fillRect(4, 0, 24, 16); g.fillStyle = "#d92f2f"; g.fillRect(5, 1, 22, 14); g.fillStyle = "#ff7a63"; g.fillRect(5, 1, 22, 1); g.fillStyle = "#a01d1d"; g.fillRect(5, 13, 22, 2); g.fillStyle = "#ffd23c"; g.fillRect(5, 3, 22, 1); g.fillRect(5, 12, 22, 1); });
  const tela = make("tela", 6, 6, [0, 0, 0, 0], (g) => { g.fillStyle = "#15100d"; g.fillRect(0, 0, 6, 6); g.fillStyle = "#221a15"; g.fillRect(0, 0, 2, 2); g.fillRect(3, 3, 2, 2); g.fillStyle = "#0c0907"; g.fillRect(1, 1, 1, 1); g.fillRect(4, 4, 1, 1); });
  const T = { cab: madeira("cab", 40, 6, "#15100d"), sign: madeira("sign", 32, 4, "#0d1410"), row: placa("row", "#27402f"), rowb: placa("rowb", "#4a3a17"), slot: cava("slot", "#0b130e"), fita, tela };
  const CORES = { verde: "#2fb14f", ouro: "#eda41c", pau: "#96572a", cinza: "#47544b", verm: "#d8362f", noite: "#2f4a3a" };
  const st = document.documentElement.style; for (const k in T) st.setProperty("--t-" + k, T[k].url); for (const k in CORES) { st.setProperty("--b-" + k, botao(CORES[k]).url); st.setProperty("--p-" + k, botao(CORES[k], 1).url); }
  // desenha uma moldura de 9 fatias no canvas
  function nove(g, t, x, y, w, h, u = 2) {
    const { c, f } = typeof t === "string" ? T[t] : t, [a, b, d, e] = f, X = [0, e, c.width - b, c.width], Y = [0, a, c.height - d, c.height], P = [x, x + e * u, x + w - b * u, x + w], Q = [y, y + a * u, y + h - d * u, y + h]; g.imageSmoothingEnabled = false;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.drawImage(c, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], P[i], Q[j], P[i + 1] - P[i], Q[j + 1] - Q[j]);
  }
  return { botao, carta, nove, mix, claro, escuro, rr };
})();
