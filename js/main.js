// RASTABALL — laço principal, salvamento e ganho offline.
(function () {
  "use strict";
  const KEY = "rastaball.v1"; let save = null, wiped = false; try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const g = new CORE.Game(save), first = !save; window.G = g; RENDER.bind(g); UI.init(g);
  const store = () => { if (wiped) return; try { localStorage.setItem(KEY, JSON.stringify(g.saveData())); } catch (e) {} };
  UI.onwipe = () => { wiped = true; localStorage.removeItem(KEY); location.reload(); };

  function away(sec) { if (sec < 60 || !g.s.rate) return; const t = Math.min(sec, g.offlineCap()); const v = g.s.rate * t * g.offlineEff(); if (v >= 1) { g.s.vibes += v; UI.offline(v, t); } }
  if (save && save.last) away((Date.now() - save.last) / 1000);

  // A tela do jogo é a janela toda; a interface flutua por cima e a câmera centraliza no que sobra.
  const app = document.getElementById("app"), dock = document.getElementById("dock"), hud = document.getElementById("hud");
  const pad = () => {
    const H = app.clientHeight, lado = getComputedStyle(dock).getPropertyValue("--lado").trim() === "1", P = RENDER.pad;
    P.r = lado ? dock.offsetWidth : 0; P.b = lado ? 12 : dock.offsetHeight; app.style.setProperty("--side", P.r + "px"); app.style.setProperty("--dock", (lado ? 0 : P.b) + "px");
    P.t = Math.min(hud.getBoundingClientRect().bottom - 18, H * 0.19); RENDER.resize();
  };
  const ro = new ResizeObserver(pad); [app, dock, hud].forEach((e) => ro.observe(e)); pad(); if (document.fonts) document.fonts.ready.then(pad);

  let started = false; const start = () => { SFX.unlock(); if (!started) { started = true; if (g.s.opt.music) MUSIC.play(); } };
  addEventListener("pointerdown", start, { capture: true }); addEventListener("keydown", start, { capture: true });
  // 1 minuto sem tocar em nada: a câmera se afasta e mostra a fase inteira; qualquer toque traz de volta.
  const PARADO = 60000; let toque = performance.now(); const acorda = () => { toque = performance.now(); UI.acordou = !!RENDER.pad.longe; RENDER.pad.longe = false; };
  addEventListener("pointerdown", acorda, { capture: true }); addEventListener("keydown", acorda, { capture: true }); addEventListener("wheel", acorda, { capture: true, passive: true });
  RENDER.cv.addEventListener("pointerdown", (e) => { const r = RENDER.cv.getBoundingClientRect(); g.dash(...RENDER.toWorld(e.clientX - r.left, e.clientY - r.top)); });
  if (first) UI.start(() => { toque = performance.now(); RENDER.event({ type: "colony" }); });

  function drain() {
    const ev = g.ev.splice(0); for (const e of ev) { RENDER.event(e); SFX.play(e); if (e.type === "clear" && e.card) { const r = CORE.RASTAS.find((q) => q.id === e.card.id); if (e.card.isNew) setTimeout(() => UI.card(e.card), 1500); else UI.toast(r.name + (e.card.up ? L(" subiu para o nível ", " reached level ") + e.card.lv : L(": +1 carta", ": +1 card")), r.color); }; if (e.type === "mission") UI.toast(L("Tarefa completa! Pegue sua caixa", "Mission done! Claim your box"), "#22c55e"); if (e.type === "weapon") UI.toast(TXT.weapons[e.k]()[0] + L(" na bola!", " equipped!"), CORE.WEAPONS[e.k].color); if (e.type === "clear" || e.type === "prestige") { store(); } if (e.type === "boom" && navigator.vibrate && g.s.opt.shake && e.r > 2 && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(8); }
  }
  let last = performance.now(), acc = 0, uiT = 0, svT = 0;
  function loop(t) {
    requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000); last = t; acc += dt; let n = 0; if (RENDER.pad.titulo) acc = 0; while (acc >= 1 / 60 && n++ < 6) { g.step(1 / 60); acc -= 1 / 60; } if (n >= 6) acc = 0;
    drain(); if (t - toque > PARADO) RENDER.pad.longe = true; RENDER.frame(g, dt); if ((uiT += dt) > 0.16) { uiT = 0; UI.tick(); } if ((svT += dt) > 5) { svT = 0; store(); }
  }
  let hid = 0; document.addEventListener("visibilitychange", () => { if (document.hidden) { hid = Date.now(); store(); } else if (hid) { away((Date.now() - hid) / 1000); hid = 0; last = performance.now(); } });
  addEventListener("pagehide", store); requestAnimationFrame(loop);
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
