// Converte os avatares CryptoRastas (24x24 px) em dados para js/avatars.js.
// Uso: node tools/avatars.js <pasta com 11.jpeg...19.jpeg>   (precisa do ffmpeg)
const { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const dir = process.argv[2], N = 24, out = [];
for (const id of [11, 12, 13, 14, 15, 16, 19, 10, 17, 20, 21, 22, 23]) {
  const S = 480;
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", path.join(dir, id + ".jpeg"), "-vf", `scale=${S}:${S}:flags=area`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1e8 });
  const k = S / N, px = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = [0, 0, 0]; let n = 0; // média só do miolo do pixel: foge do borrão do JPEG
    for (let j = 7; j < 13; j++) for (let i = 7; i < 13; i++) { const o = ((y * k + j) * S + x * k + i) * 3; for (let q = 0; q < 3; q++) c[q] += raw[o + q]; n++; }
    px.push(c.map((v) => Math.round(v / n)));
  }
  // paleta reduzida
  const pal = [], idx = px.map((c) => {
    let i = pal.findIndex((p) => Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) < 30);
    if (i < 0) i = pal.push(c) - 1; return i;
  });
  // fundo: flood fill a partir das bordas nas 3 cores da bandeira
  const isBg = (c, x, y) => { const [r, g, b] = c; if ((x < 2 || x > 21) && (y < 2 || y > 21) && r + g + b < 60) return true; return (r > 215 && g > 150 && g < 200 && b < 50) || (r > 225 && g > 25 && g < 75 && b < 50) || (r > 225 && g > 150 && g < 200 && b < 50) || (r < 80 && g > 140 && b < 50); };
  const bg = new Array(N * N).fill(0), st = [];
  for (let i = 0; i < N; i++) st.push([i, 0], [0, i], [N - 1, i]);
  while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= N || y >= N) continue; const o = y * N + x; if (bg[o] || !isBg(px[o], x, y)) continue; bg[o] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  out.push({ pal: pal.map((c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("")), px: idx.map((i) => String.fromCharCode(48 + i)).join(""), bg: bg.join("") });
  console.log(id, "cores", pal.length); if (process.argv[3]) for (let y = 0; y < N; y++) console.log(bg.slice(y * N, y * N + N).map((b) => (b ? "." : "#")).join(""));
}
fs.writeFileSync(path.join(__dirname, "../js/avatars.js"), "// Gerado por tools/avatars.js — não editar à mão.\nvar AVATARS = " + JSON.stringify(out) + ";\nif (typeof module !== 'undefined') module.exports = AVATARS;\n");
