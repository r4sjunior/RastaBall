// Teste no navegador real, em 3 partes independentes (podem rodar ao mesmo tempo).
// Uso: node tests/shots.js <pasta de saída> <caminho do playwright> <inicio|chefe|telas>
const http = require("http"), fs = require("fs"), path = require("path"), [, , out, pw, part] = process.argv, { chromium } = require(pw), root = path.join(__dirname, "..");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf", ".png": "image/png", ".webmanifest": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": mime[path.extname(f)] || "text/plain" }); r.end(d); }); }).listen(0);
const errs = [], log = (...a) => console.log(`[${part}]`, ...a), shot = (p, n) => p.screenshot({ path: path.join(out, n + ".png") });
let br; const page = async (w, h, touch) => { const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch, locale: "pt-BR" }); c.setDefaultTimeout(6000); await c.route(/audius/, (r) => r.abort()); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.stack)); p.on("console", (m) => m.type() === "error" && !/ERR_FAILED/.test(m.text()) && errs.push(m.text())); await p.goto(`http://localhost:${srv.address().port}/`); return p; };
const PARTS = {
  async inicio() {
    const p = await page(390, 844, true); await p.waitForTimeout(400); await shot(p, "1-inicio"); await p.click("#modal .big"); await p.waitForTimeout(600); await shot(p, "2-abertura"); await p.waitForTimeout(1800);
    await p.touchscreen.tap(200, 215); await p.waitForTimeout(200); await shot(p, "3-oferta"); await p.click("#offer button"); await p.waitForTimeout(6000); await p.evaluate(() => { G.s.vibes += 500; }); await p.waitForTimeout(500); await p.click('[data-k="u:dmg"] .buy'); log("nível de dano:", await p.evaluate(() => G.s.ups.dmg)); await shot(p, "4-jogo");
  },
  async chefe() {
    const p = await page(390, 844, true); await p.click("#modal .big");
    await p.evaluate(() => { const s = G.s; s.perm = { auto: 1, balls: 2, slots: 5, pdmg: 3 }; s.autoU = false; s.cards.red = { lv: 2, c: 1 }; s.cards.lion = { lv: 1, c: 0 }; s.team = ["gold", "red", "lion"]; s.weapons = { impact: 12, jah: 12, vinyl: 12, laser: 12, nova: 8, drone: 11, leaf: 11, hole: 11 }; s.offer = null; s.ups.dmg = 14; s.vibes = 5e6; s.zion = 40; s.best = 9; s.n = 9; s.runClears = 9; s.chests = 2; G.load(9); });
    await p.waitForTimeout(500); await shot(p, "5-chefe-abertura"); await p.waitForTimeout(2600); await shot(p, "6-chefe"); await p.click("#b-zoom"); await p.waitForTimeout(1500); await shot(p, "7-chefe-geral");
    for (const t of ["rastas", "mission", "zion"]) { await p.click(`[data-t=${t}]`); await p.waitForTimeout(250); await shot(p, "8-" + t); }
    await p.click("[data-t=rastas]"); await p.click("#chest"); await p.waitForTimeout(700); await shot(p, "9-caixa"); await p.click("#modal .big"); await p.click("#b-gear"); await p.waitForTimeout(300); await shot(p, "10-ajustes"); await p.click("#modal .big");
    log("caixa deu:", await p.evaluate(() => Object.keys(G.s.cards).join())); await p.evaluate(() => { delete G.s.cards.fedora; G.s.team = G.s.team.filter((k) => k !== "fedora"); }); // o chefe precisa dar carta inédita
    log("blocos vivos:", await p.evaluate(() => G.c.alive + "/" + G.c.total));
    await p.evaluate(() => { for (let i = 0; i < G.c.hp.length; i++) for (let q = 0; q < 60 && G.c.hp[i] > 0; q++) G.hit(i, 1e12, "t"); }); await p.waitForTimeout(500); await shot(p, "11-limpa"); await p.waitForTimeout(1500); log("carta do chefe:", await p.isVisible("#modal")); await shot(p, "12-carta"); await p.click("#modal .big");
    await p.click("[data-t=zion]"); await p.click("#z-go"); await p.click("#modal .big.gold"); await p.waitForTimeout(300); log("prestígio [vezes, colônia, zion]:", await p.evaluate(() => [G.s.prestiges, G.s.n, G.s.zion]));
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("rastaball.v1")); s.last -= 72e5; s.rate = 1234; localStorage.setItem("rastaball.v1", JSON.stringify(s)); Storage.prototype.setItem = () => {}; }); await p.reload(); await p.waitForTimeout(500); await shot(p, "13-offline"); log("prestígios após recarregar:", await p.evaluate(() => G.s.prestiges));
  },
  async telas() {
    const d = await page(1366, 768, false); await d.click("#modal .big"); await d.evaluate(() => { G.s.weapons = { tetro: 9, smoke: 10, vinyl: 4 }; G.s.offer = null; G.s.ups.dmg = 10; G.s.n = 5; G.load(5); G.s.opt.zoom = false; }); await d.waitForTimeout(4000); await shot(d, "14-desktop");
    log("fps:", (await d.evaluate(() => new Promise((r) => { let n = 0, t = performance.now(); const f = () => (++n, performance.now() - t > 3000 ? r(n / 3) : requestAnimationFrame(f)); f(); }))).toFixed(0));
    const s = await page(360, 640, true); await s.click("#modal .big"); await s.waitForTimeout(2200); await shot(s, "15-pequeno"); log("rolagem lateral:", await s.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  },
};
(async () => { let bad = 0; try { br = await chromium.launch({ channel: "chrome", headless: true }); await PARTS[part](); } catch (e) { bad = 1; log("FALHOU", e.message.slice(0, 900)); } log("erros de console:", errs.length, errs.slice(0, 4).join("\n")); if (br) await br.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0); })();
