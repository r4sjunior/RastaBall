// Teste no navegador real, em 5 partes independentes (podem rodar ao mesmo tempo).
// Uso: node tests/shots.js <pasta de saída> <caminho do playwright> <inicio|chefe|telas|responsivo|parado>
const http = require("http"), fs = require("fs"), path = require("path"), [, , out, pw, part] = process.argv, { chromium } = require(pw), root = path.join(__dirname, "..");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf", ".png": "image/png", ".webmanifest": "application/json" };
const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html")); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": mime[path.extname(f)] || "text/plain" }); r.end(d); }); }).listen(0);
const errs = [], log = (...a) => console.log(`[${part}]`, ...a), shot = (p, n) => p.screenshot({ path: path.join(out, n + ".png") });
let br; const page = async (w, h, touch, dpr = 2) => { const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, locale: "pt-BR" }); c.setDefaultTimeout(6000); await c.route(/audius/, (r) => r.abort()); const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.stack)); p.on("console", (m) => m.type() === "error" && !/ERR_FAILED/.test(m.text()) && errs.push(m.text())); await p.goto(`http://localhost:${srv.address().port}/`); return p; };
const PARTS = {
  async inicio() {
    const p = await page(390, 844, true); await p.waitForTimeout(400); await shot(p, "1-inicio"); await p.click("#modal .big"); await p.waitForTimeout(600); await shot(p, "2-abertura"); await p.waitForTimeout(1800);
    await p.touchscreen.tap(200, 215); await p.waitForTimeout(200); await shot(p, "3-oferta"); await p.click("#offer button"); await p.waitForTimeout(6000); await p.evaluate(() => { G.s.vibes += 500; }); await p.waitForTimeout(500); await shot(p, "3b-tela-cheia"); await p.click("[data-t=arsenal]"); await p.click('[data-k="u:dmg"] .buy'); log("nível de dano:", await p.evaluate(() => G.s.ups.dmg)); await shot(p, "4-jogo");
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
  async parado() { // 1 minuto sem tocar: visão distante; um toque: volta a seguir a bola
    const p = await page(390, 844, true, 1), v = () => p.evaluate(() => { const a = RENDER.toWorld(0, 0), b = RENDER.toWorld(innerWidth, 0); return +(b[0] - a[0]).toFixed(1); }); await p.click("#modal .big"); await p.waitForTimeout(3000); const perto = await v(); await p.waitForTimeout(53000); const antes = await v(); await p.waitForTimeout(8500); const longe = await v(); await shot(p, "16-parado");
    await p.touchscreen.tap(200, 330); await p.waitForTimeout(3000); const volta = await v(); await p.waitForTimeout(100); log("largura vista em blocos (perto, 56 s, 64 s, depois do toque):", perto, antes, longe, volta); if (Math.abs(antes - perto) > 1 || longe < perto * 1.8 || Math.abs(volta - perto) > 1 || !(await p.evaluate(() => G.s.opt.zoom))) throw new Error("visão distante");
  },
  async responsivo() { // o jogo ocupa a janela toda e nada da interface sai dela, com o painel aberto e fechado
    const T = [[320, 568], [360, 740], [412, 915], [844, 390], [667, 375], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]]; let ruins = 0;
    const fila = [...T], um = async ([w, h]) => { const p = await page(w, h, w < 1100, 1); await p.click("#modal .big"); await p.waitForTimeout(1800);
      for (const ab of [0, 1]) { if ((await p.evaluate(() => !document.querySelector("#dock").classList.contains("shut"))) !== !!ab) await p.click(ab ? "[data-t=arsenal]" : "#b-fold"); await p.waitForTimeout(900); await shot(p, `r-${w}x${h}-${ab ? "aberto" : "fechado"}`);
        const f = await p.evaluate(() => { const r = (e) => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, c = r(document.querySelector("#game")), out = []; if (c.width !== W || c.height !== H) out.push("canvas " + c.width + "x" + c.height); if (document.documentElement.scrollWidth > W) out.push("rolagem lateral");
          for (const e of document.querySelectorAll("#hud .ib, #vibes, #mini, #where, #riddims button, #nav button, #b-fold, #offer, #offer button")) { const b = r(e); if (b.width && (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1)) out.push("fora: " + (e.id || e.textContent)); if (e.matches("button") && b.width && e.scrollWidth > e.clientWidth + 1) out.push("texto cortado: " + e.textContent); }
          const o = r(document.querySelector("#offer")), d = r(document.querySelector("#dock")); if (o.width && o.right > d.left + 1 && o.left < d.right - 1 && o.bottom > d.top + 1) out.push("oferta sob o painel"); return out; });
        if (f.length) { ruins++; log(w + "x" + h, ab ? "aberto" : "fechado", f.join(" | ")); } } await p.close(); };
    await Promise.all([0, 1, 2].map(async () => { while (fila.length) await um(fila.shift()); })); // 3 por vez, para não afogar a placa de vídeo
    log("telas com problema:", ruins, "de", T.length * 2); if (ruins) throw new Error("layout");
  },
};
(async () => { let bad = 0; try { br = await chromium.launch({ channel: "chrome", headless: true }); await PARTS[part](); } catch (e) { bad = 1; log("FALHOU", e.message.slice(0, 900)); } log("erros de console:", errs.length, errs.slice(0, 4).join("\n")); if (br) await br.close(); srv.close(); process.exit(bad || errs.length ? 1 : 0); })();
