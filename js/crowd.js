// Multidão: a coleção CryptoRastas original, sem alterar nenhum pixel dos avatares.
// A folha sai da pasta avatares/ (python tools/avatares.py).
var CROWD = (function () {
  const S = 24, { n: N, cols: COLS, bandeira } = COLECAO, PASSO = 1800, img = new Image();
  const gcd = (a, b) => (b ? gcd(b, a % b) : a); let P = Math.floor(N * 0.618); while (gcd(P, N) > 1) P++; // salto que embaralha sem repetir
  let base = 0, ordem = new Int32Array(0), ready = false;
  const both = new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = "assets/colecao.png"; }).then(() => { ready = true; });
  const flag = document.createElement("canvas"); flag.width = flag.height = S; const fg = flag.getContext("2d"); bandeira.forEach((c, y) => { fg.fillStyle = c; fg.fillRect(0, y, S, 1); }); // o fundo original, igual em todos
  // Cada fase começa onde a anterior parou: ao longo do jogo passa a coleção inteira.
  function start(fase, c) { base = (fase * PASSO) % N; ordem = new Int32Array(c.max.length); let k = 0; for (let i = 0; i < ordem.length; i++) if (c.max[i]) ordem[i] = k++; }
  const who = (i) => (((base + (ordem[i] || 0)) % N) * P) % N;
  // recorte = true: só o personagem, sem a bandeira do fundo (retrato dos chefes)
  function draw(g, i, x, y, s, recorte) { if (!ready) return; const n = who(i); if (!recorte) g.drawImage(flag, x, y, s, s); g.drawImage(img, (n % COLS) * S, Math.floor(n / COLS) * S, S, S, x, y, s, s); }
  // um pedaço do avatar (para os estilhaços)
  function piece(g, i, cx, cy, k, x, y, s) { if (!ready) return; const n = who(i); g.drawImage(flag, cx, cy, k, k, x, y, s, s); g.drawImage(img, (n % COLS) * S + cx, Math.floor(n / COLS) * S + cy, k, k, x, y, s, s); }
  return { start, who, draw, piece, both, N, S };
})();
