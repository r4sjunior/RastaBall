// Gera assets/icon-*.png a partir do avatar. Uso: node tools/icons.js   (precisa do ffmpeg)
const { execFileSync } = require("child_process"), path = require("path"), A = require("../js/avatars.js")[0];
const N = 32, b = Buffer.alloc(N * N * 3); const put = (x, y, h) => { for (let q = 0; q < 3; q++) b[(y * N + x) * 3 + q] = parseInt(h.slice(1 + q * 2, 3 + q * 2), 16); };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x - 15.5, y - 15.5), a = (Math.atan2(y - 15.5, x - 15.5) + Math.PI) / (Math.PI * 2); put(x, y, r < 11.5 ? "#0a1c0f" : r < 14 ? ["#ef4444", "#FFD700", "#22c55e"][Math.min(2, Math.floor(a * 3))] : "#030805"); }
for (let i = 0; i < 576; i++) if (A.bg[i] === "0") put(4 + (i % 24), 3 + ((i / 24) | 0), A.pal[A.px.charCodeAt(i) - 48]);
for (const s of [192, 512]) execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "32x32", "-i", "-", "-vf", `scale=${s}:${s}:flags=neighbor`, "-frames:v", "1", path.join(__dirname, `../assets/icon-${s}.png`)], { input: b });
