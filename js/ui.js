// RASTABALL — HUD, painéis, modais.
var UI = (function () {
  "use strict";
  const { fmt, UPS, WEAPONS, PERM, RASTAS, RIDDIMS, B, cardNeed } = CORE, $ = (q) => document.querySelector(q), img = ICONS.img;
  const UPC = { dmg: "#f59e0b", speed: "#22d3ee", crit: "#ef4444", vibes: "#22c55e" };
  let g, tab = "arsenal", open = true, mult = 1, rows = [], sig = "", api = {};
  const set = (el, v) => { if (el && el._v !== v) { el._v = v; el.textContent = v; } }, cls = (el, c, on) => el && el.classList.toggle(c, !!on);
  const pct = (v) => Math.round(v * 100) + "%", clock = (s) => (s >= 3600 ? Math.floor(s / 3600) + "h" + String(Math.floor(s / 60) % 60).padStart(2, "0") : s >= 60 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : Math.ceil(s) + "s");

  function chrome() {
    $("#logo").innerHTML = "RASTABALL".split("").map((c, i) => `<span style="color:${["#ef4444", "#FFD700", "#22c55e"][i % 3]}">${c}</span>`).join("");
    $("#vibes-i").src = ICONS.url("vibes", "#22c55e"); $("#vibes-i").width = 27; document.documentElement.style.setProperty("--ico", `url(${ICONS.url("vibes", "#22c55e")})`);
    const ib = (id, ic, col, lab) => { const b = $(id); b.querySelector("img")?.remove(); b.insertAdjacentHTML("afterbegin", img(ic, col, 36)); b.setAttribute("aria-label", lab); b.title = lab; };
    ib("#b-gear", "gear", "#d9e4d6", L("Ajustes", "Settings")); ib("#b-zoom", "zoom", "#d9e4d6", L("Seguir a bola", "Follow the ball")); $("#zc").innerHTML = img("zion", "#FFD700", 18) + "<b></b>"; $("#zc").title = "ZION"; $("#b-fold").setAttribute("aria-label", L("Abrir ou fechar o painel", "Open or close the panel")); $("#b-fold").innerHTML = "<i></i>";
    $("#riddims").innerHTML = `<div id="energy">${img("jah", "#ffd23c", 18)}<div><i></i></div></div>` + Object.keys(RIDDIMS).map((k) => { const [n, d] = TXT.riddims[k](); return `<button class="rd bt" data-r="${k}" style="--c:${RIDDIMS[k].color};--on:${SKIN.botao(RIDDIMS[k].color).url};--dn:${SKIN.botao(RIDDIMS[k].color, 1).url}" title="${n}: ${d}" aria-label="${n}: ${d}"><i></i>${img(k, "#fff3d6", 36)}${img("lock", "#b9c4bb", 18)}<span></span></button>`; }).join("") + `<button class="rd auto bt" id="autoR">AUTO</button>`;
    $("#nav").innerHTML = [["arsenal", "dmg", "ARSENAL"], ["rastas", "crownless", "RASTAS"], ["boost"], ["mission", "mission", L("TAREFAS", "MISSIONS")], ["zion", "zion", "ZION"]].map(([k, i, t]) => k === "boost" ? `<button id="b-boost" aria-label="${L("Dobro de vibes por 3 minutos", "Double vibes for 3 minutes")}"><i></i>${img("boost", "#fff3d6", 36)}<span id="boost-t"></span></button>` : `<button class="bt" data-t="${k}">${k === "rastas" ? `<img class="px av" alt="" width="36" height="36" src="${RENDER.cards[0]}">` : img(i, { dmg: "#ff8a2b", mission: "#7fd4ff", zion: "#ffd23c" }[i], 36)}<span>${t}</span></button>`).join("");
    sig = "";
  }

  const row = (k, ic, col, name, extra = "") => `<div class="row" data-k="${k}" style="--c:${col}"><div class="ic">${img(ic, col, 36)}</div><div><h4>${name}</h4><p></p>${extra}</div><small class="lv"></small><button class="buy bt"></button></div>`;
  const pips = `<div class="pips"><i></i><i></i><i></i></div>`;
  const ml = `<div class="ml"><i></i></div>`;

  // quantos níveis cabem no bolso (×1, ×10 ou MÁX)
  function plan(costAt, lv, max, cash) { let n = 0, c = 0; const lim = mult === "max" ? 500 : mult; while (n < lim && lv + n < max) { const k = costAt(lv + n); if (n && mult === "max" && c + k > cash) break; c += k; n++; } return { n, c }; }

  const PANELS = {
    arsenal: { sig: () => Object.keys(g.s.weapons).join() + g.slots() + g.P("auto") + g.s.offer,
      html() {
        const own = Object.keys(g.s.weapons), free = g.slots() - own.length;
        return `<div class="bar">${[1, 10, "max"].map((m) => `<button class="chip bt ${m === mult ? "on" : ""}" data-m="${m}">${m === "max" ? "MAX" : "x" + m}</button>`).join("")}<span class="sp"></span>${g.P("auto") ? `<button class="chip bt" id="autoU">AUTO</button>` : ""}</div>` +
          ["dmg", "speed", "crit", "vibes"].map((k) => row("u:" + k, k, UPC[k], TXT.ups[k]()[0], "")).join("") + own.map((k) => row("w:" + k, k, WEAPONS[k].color, TXT.weapons[k]()[0], ml + pips)).join("") +
          (free > 0 ? `<div class="empty">${g.s.offer ? L("Escolha sua próxima arma na tela do jogo", "Pick your next weapon on the game screen") : L("Limpe a fase para ganhar outra arma", "Clear the stage to earn another weapon")}</div>` : `<p class="hint">${L("Espaços de arma cheios. Abra mais em ZION.", "Weapon slots full. Open more in ZION.")}</p>`);
      },
      upd() {
        cls($("#autoU"), "on", g.s.autoU);
        for (const r of rows) { const [t, k] = r.k.split(":"), w = t === "w", lv = w ? g.s.weapons[k] : g.s.ups[k], max = w ? Infinity : UPS[k].max, p = plan((l) => (w ? g.wCost(k, l) : g.upCost(k, l)), lv, max, g.s.vibes), to = lv + Math.max(1, p.n);
          set(r.lv, L("NV ", "LV ") + lv);
          const D = g.dmg(), d1 = (v) => (v < 1000 ? v.toFixed(1) : fmt(v)); let a, b; if (w) { a = d1(D * g.wpow(k)); b = d1(D * g.wpow(k, to)); } else if (k === "dmg") { a = d1(g.dmg()); b = d1(g.dmg(to)); } else if (k === "speed") { a = pct(g.speed() / 30); b = "+" + 1.5 * p.n + "%"; } else if (k === "crit") { a = pct(g.crit()); b = "+" + p.n + "%"; } else { a = "x" + g.vmul().toFixed(2); b = "x" + g.vmul(to).toFixed(2); }
          set(r.p, lv >= max ? a : `${a} > ${b}${w ? " " + L("dano", "damage") : ""}`);
          if (r.ml) r.ml.style.transform = `scaleX(${lv >= 60 ? 1 : (lv % 20) / 20})`; if (r.pi) r.pi.forEach((e, i) => cls(e, "on", lv >= (i + 1) * 20));
          const ok = g.s.vibes >= p.c && p.n > 0, mx = lv >= max; cls(r.b, "ok", ok); cls(r.b, "max", mx); set(r.b, mx ? "MAX" : fmt(p.c) + (p.n > 1 ? "  +" + p.n : "")); cls(r.b, "cost", !mx); }
      },
      buy(key) { const [t, k] = key.split(":"), w = t === "w", lv = w ? g.s.weapons[k] : g.s.ups[k], p = plan((l) => (w ? g.wCost(k, l) : g.upCost(k, l)), lv, w ? Infinity : UPS[k].max, g.s.vibes); if (g.s.vibes < p.c) return false; for (let i = 0; i < p.n; i++) if (!(w ? g.buyW(k) : g.buyUp(k))) break; return p.n > 0; } },

    zion: { sig: () => "z" + g.s.prestiges,
      html: () => `<div class="zbox"><div class="z">${img("zion", "#FFD700", 36)}<span id="z-n"></span></div><p id="z-t"></p><button class="big bt gold" id="z-go"></button></div>` + Object.keys(PERM).map((k) => row(k, k, "#FFD700", TXT.perm[k]()[0])).join(""),
      upd() {
        const gain = g.zionGain(); set($("#z-n"), fmt(g.s.zion) + " ZION"); set($("#z-t"), gain ? L("Recomece da primeira fase, mais forte para sempre. Rastas e melhorias de Zion ficam.", "Start over from the first stage, stronger forever. Rastas and Zion upgrades stay.") : L(`Limpe ${B.SECTOR} fases nesta jornada para poder voltar a Zion (${g.s.runClears}/${B.SECTOR}).`, `Clear ${B.SECTOR} stages this run to return to Zion (${g.s.runClears}/${B.SECTOR}).`));
        const go = $("#z-go"); set(go, gain ? L("VOLTAR A ZION +", "RETURN TO ZION +") + fmt(gain) : L("AINDA FALTA", "NOT YET")); go.disabled = !gain;
        for (const r of rows) { const k = r.k, lv = g.P(k), mx = lv >= PERM[k].max, c = g.pCost(k); set(r.lv, PERM[k].max > 1 ? lv + (PERM[k].max < 30 ? "/" + PERM[k].max : "") : ""); set(r.p, TXT.perm[k]()[1]); cls(r.b, "ok", !mx && g.s.zion >= c); cls(r.b, "max", mx); set(r.b, mx ? (PERM[k].max > 1 ? "MAX" : L("ATIVO", "ACTIVE")) : fmt(c) + " ZION"); }
      }, buy: (k) => g.buyP(k) },

    rastas: { sig: () => JSON.stringify(g.s.cards) + g.s.team + g.s.chests + g.maxTeam(),
      html: () => `<div style="padding:8px 0"><button class="big bt gold" id="chest" ${g.s.chests ? "" : "disabled"}>${g.s.chests ? L("ABRIR CAIXA DE SOM", "OPEN SPEAKER BOX") + " x" + g.s.chests : L("SEM CAIXAS: CUMPRA TAREFAS", "NO BOXES: DO MISSIONS")}</button></div><p class="hint">${L(`Em campo: ${g.s.team.length} de ${g.maxTeam()}. Toque para trocar.`, `In play: ${g.s.team.length} of ${g.maxTeam()}. Tap to swap.`)}</p><div class="cards">` + RASTAS.map((r, i) => { const c = g.s.cards[r.id], e = g.s.team.indexOf(r.id), v = c ? r.fx[1] + r.fx[2] * (c.lv - 1) : r.fx[1]; return `<button class="card ${c ? "" : "no"} ${e >= 0 ? "eq" : ""}" data-card="${r.id}" data-eq="${e === 0 ? L("TIME", "TEAM") : "+" + e}" style="--c:${r.color};--s:${SKIN.carta(r.color, c ? 1 : 0).url}" ${c ? "" : "disabled"}><img class="px" src="${RENDER.cards[i]}" alt=""><b>${c ? r.name : "???"}</b><span>+${pct(v)} ${TXT.fx[r.fx[0]]()}</span><span style="color:#a3c4a3">${c ? L("nv ", "lv ") + c.lv + " · " + c.c + "/" + cardNeed(c.lv) : L("setor ", "sector ") + (i + 1)}</span></button>`; }).join("") + "</div>", upd() {} },

    mission: { sig: () => g.s.missions.map((m) => m.k + m.g + (m.p >= m.g)).join() + g.s.mk,
      html: () => `<p class="hint" style="padding-top:8px">${L("Cada tarefa rende uma caixa de som com um Rasta dentro.", "Each mission earns a speaker box with a Rasta inside.")}</p>` + g.s.missions.map((m, i) => `<div class="row" data-k="${i}" style="--c:${m.p >= m.g ? "#22c55e" : "#FFD700"}"><div class="ic">${img("chest", "#f59e0b", 36)}</div><div><p>${TXT.missions[m.k](m.g)}</p>${ml}</div><button class="buy bt"></button></div>`).join("") + `<p class="hint">${L("Recordes", "Records")}: ${L("fase", "stage")} ${g.s.best} · combo ${g.s.stats.maxCombo} · ${fmt(g.s.stats.blocks)} ${L("blocos", "blocks")} · ${g.s.stats.bosses} ${L("chefes", "bosses")}</p>`,
      upd() { for (const r of rows) { const m = g.s.missions[+r.k]; if (!m) continue; r.ml.style.transform = `scaleX(${m.p / m.g})`; cls(r.b, "ok", m.p >= m.g); set(r.b, m.p >= m.g ? L("PEGAR", "CLAIM") : `${m.p}/${m.g}`); } },
      buy: (i) => g.claimMission(+i) },
  };

  function panel() {
    const P = PANELS[tab], s = tab + LANG + P.sig(); if (s !== sig) { const el = $("#panel"), keep = sig.startsWith(tab) ? el.scrollTop : 0; sig = s; el.innerHTML = P.html(); el.scrollTop = keep; rows = [...el.querySelectorAll(".row")].map((e) => ({ k: e.dataset.k, lv: e.querySelector(".lv"), p: e.querySelector("p"), ml: e.querySelector(".ml i"), pi: e.querySelectorAll(".pips i"), b: e.querySelector(".buy") })); } P.upd();
  }
  function offer() {
    const o = g.s.offer, el = $("#offer"), k = o ? o.join() + LANG : ""; if (el._k !== k) { el._k = k; el.hidden = !o;
      if (o) el.innerHTML = `<h3>${L("ESCOLHA UMA ARMA", "PICK A WEAPON")}</h3><div>${o.map((w) => { const [n, d] = TXT.weapons[w](), c = WEAPONS[w].color; return `<button class="bt" data-w="${w}" style="--c:${c};--s:${SKIN.carta(c, 1).url}">${img(w, c, 54)}<b>${n}</b><span>${d}</span></button>`; }).join("")}</div>`; }
    RENDER.pad.o = o ? el.offsetHeight + 8 : 0;
  }

  api.tick = function () {
    const s = g.s, c = g.c, now = Date.now(); set($("#vibes-n"), fmt(s.vibes)); set($("#rate"), fmt(s.rate) + "/s");
    set($("#where"), L("FASE ", "STAGE ") + (c.sector + 1) + "-" + ((c.n % B.SECTOR) + 1)); set($("#prog span"), (c.total - c.alive) + "/" + c.total); set($("#zc b"), fmt(s.zion)); set($("#ph span"), { arsenal: "ARSENAL", rastas: "RASTAS", mission: L("TAREFAS", "MISSIONS"), zion: "ZION" }[tab]); { const v = $("#vibes"); if (s.vibes > (v._n || 0) * 1.02 + 0.5) { v.classList.remove("pop"); void v.offsetWidth; v.classList.add("pop"); } v._n = s.vibes; } const q = 1 - c.alive / c.total; $("#prog i").style.transform = `scaleX(${q})`; RENDER.minimap($("#mini"));
    cls($("#b-zoom"), "on", s.opt.zoom && !RENDER.pad.longe); const bo = $("#b-boost"), on = g.boosted(), rdy = now >= s.boostAt; cls(bo, "ready", rdy); cls(bo, "on", on); cls(bo, "wait", !on && !rdy); set($("#boost-t"), on ? "x2 " + clock((s.boostEnd - now) / 1000) : rdy ? "x2 3min" : clock((s.boostAt - now) / 1000));
    $("#energy i").style.transform = `scaleX(${s.energy / B.ENERGY_MAX})`; cls($("#autoR"), "on", s.autoR);
    document.querySelectorAll("[data-r]").forEach((b) => { const k = b.dataset.r, r = RIDDIMS[k], un = s.best >= r.need, cd = g.cd[k] || 0, act = g.act[k] > 0; cls(b, "lock", !un); cls(b, "off", !un || (!act && !g.riddimReady(k))); cls(b, "act", act); b.disabled = !un; b.querySelector("i").style.transform = `scaleY(${un ? (cd > 0 ? 1 - cd / r.cd : Math.min(1, s.energy / r.cost)) : 0})`; set(b.querySelector("span"), un ? (cd > 0 && !act ? Math.ceil(cd) + "" : "") : L("FASE ", "ST ") + r.need); });
    const can = ["dmg", "speed", "crit", "vibes"].some((k) => s.ups[k] < UPS[k].max && g.upCost(k, s.ups[k]) <= s.vibes) || Object.keys(s.weapons).some((k) => g.wCost(k, s.weapons[k]) <= s.vibes);
    const badge = { arsenal: can && !(open && tab === "arsenal") ? "!" : 0, rastas: s.chests, mission: s.missions.filter((m) => m.p >= m.g).length, zion: Object.keys(PERM).filter((k) => g.P(k) < PERM[k].max && s.zion >= g.pCost(k)).length ? "!" : 0 };
    document.querySelectorAll("#nav [data-t]").forEach((b) => { const k = b.dataset.t; cls(b, "on", k === tab && open); let e = b.querySelector("em"); if (badge[k]) { if (!e) { e = document.createElement("em"); b.append(e); } set(e, String(badge[k])); } else if (e) e.remove(); });
    if (open) panel(); offer();
  };

  api.toast = (t, col) => { const p = document.createElement("p"); p.textContent = t; if (col) p.style.setProperty("--c", col); $("#toasts").append(p); while ($("#toasts").children.length > 3) $("#toasts").firstChild.remove(); setTimeout(() => p.remove(), 2600); };
  let queue = []; // modais esperam a vez
  const modal = (html, bind) => { queue.push([html, bind]); if (queue.length === 1) show(); };
  function show() { const m = $("#modal"); if (!queue.length) { m.hidden = true; m.innerHTML = ""; return; } m.hidden = false; m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${queue[0][0]}</div>`; queue[0][1] && queue[0][1](m); m.querySelector(".big")?.focus({ preventScroll: true }); }
  const close = () => { queue.shift(); show(); }; api.busy = () => queue.length > 0;

  api.card = (r) => { const i = RASTAS.findIndex((x) => x.id === r.id), d = RASTAS[i], c = g.s.cards[r.id]; modal(`<h2>${r.isNew ? L("NOVO RASTA!", "NEW RASTA!") : r.up ? L("LEVEL UP!", "LEVEL UP!") : L("CARTA REPETIDA", "ONE MORE COPY")}</h2><div class="raios" style="--c:${d.color}"></div><img class="px pic" style="--c:${d.color};--s:${SKIN.carta(d.color, 1).url}" src="${RENDER.cards[i]}" alt=""><p><b style="color:${d.color}">${d.name}</b> · ${L("nível", "level")} ${c.lv}<br>+${pct(d.fx[1] + d.fx[2] * (c.lv - 1))} ${TXT.fx[d.fx[0]]()}</p><button class="big bt">${L("BLESS UP", "BLESS UP")}</button>`, (m) => (m.querySelector(".big").onclick = close)); };
  api.offline = (v, t) => modal(`<h2>${L("O SOM SEGUIU ROLANDO", "THE SOUND NEVER STOPPED")}</h2><p>${L("Enquanto você estava fora", "While you were away")} (${clock(t)}):</p><div class="hero">${img("vibes", "#3fd467", 54)}+${fmt(v)}</div><button class="big bt">${L("RECOLHER", "COLLECT")}</button>`, (m) => (m.querySelector(".big").onclick = () => { SFX.play({ type: "mission" }); close(); }));
  api.start = (go) => modal(`<div class="logo">${$("#logo").innerHTML}</div><div class="bolao"></div><p>${L("A bola quebra tudo sozinha.<br>Junte vibes, escolha armas e liberte os Rastas gigantes.", "The ball smashes everything on its own.<br>Collect vibes, pick weapons and free the giant Rastas.")}</p><button class="big bt">${L("SOLTA O SOM", "DROP THE SOUND")}</button>`, (m) => { m.classList.add("title"); RENDER.pad.titulo = true; m.querySelector(".bolao").append(RENDER.bolao()); m.querySelector(".big").onclick = () => { m.classList.remove("title"); RENDER.pad.titulo = false; close(); go(); }; });
  function settings() {
    const o = g.s.opt, tg = (k, t) => `<div class="set"><span>${t}</span><button class="chip bt ${o[k] ? "on" : ""}" data-o="${k}">${o[k] ? "ON" : "OFF"}</button></div>`;
    modal(`<h2>${L("AJUSTES", "SETTINGS")}</h2>${tg("music", L("Música", "Music"))}${tg("sfx", L("Efeitos", "Effects"))}<div class="set"><label for="vol">Volume</label><input id="vol" type="range" min="0" max="1" step="0.05" value="${o.vol}"></div>${tg("shake", L("Tremor de tela", "Screen shake"))}${document.fullscreenEnabled ? `<div class="set"><span>${L("Tela cheia", "Full screen")}</span><button class="chip bt ${document.fullscreenElement ? "on" : ""}" id="full">${document.fullscreenElement ? "ON" : "OFF"}</button></div>` : ""}<div class="set"><span>${L("Idioma", "Language")}</span><button class="chip bt on" id="lang">${L("PT-BR", "ENGLISH")}</button></div><div class="now" id="now"></div><button class="chip bt" id="next">${L("TROCAR FAIXA", "NEXT TRACK")}</button><div style="height:14px"></div><button class="big bt">${L("VOLTAR AO JOGO", "BACK TO GAME")}</button><button class="danger" id="wipe">${L("Apagar todo o progresso", "Erase all progress")}</button>`, (m) => {
      const np = () => { const e = $("#now"); if (e) e.textContent = o.music ? MUSIC.title || L("Playlist CryptoRastas Family, no Audius", "CryptoRastas Family playlist, on Audius") : L("Música desligada", "Music off"); }; np(); MUSIC.onchange = np;
      m.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => { const k = b.dataset.o; o[k] = !o[k]; cls(b, "on", o[k]); b.textContent = o[k] ? "ON" : "OFF"; api.applyOpt(); if (k === "music") o.music ? MUSIC.play() : MUSIC.stop(); np(); }));
      $("#vol").oninput = (e) => { o.vol = +e.target.value; api.applyOpt(); }; $("#next").onclick = () => MUSIC.next();
      $("#lang").onclick = () => { o.lang = LANG = LANG === "pt" ? "en" : "pt"; api.applyOpt(); chrome(); $("#offer")._k = null; queue.shift(); settings(); };
      const fu = $("#full"); if (fu) fu.onclick = async () => { try { await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()); } catch (e) {} const on = !!document.fullscreenElement; cls(fu, "on", on); fu.textContent = on ? "ON" : "OFF"; };
      let sure = 0; $("#wipe").onclick = (e) => { if (!sure++) { e.target.textContent = L("Toque de novo para apagar tudo, sem volta", "Tap again to erase everything for good"); return; } api.onwipe(); }; m.querySelector(".big").onclick = close; });
  }
  api.applyOpt = () => { const o = g.s.opt; SFX.on = o.sfx; SFX.setVol(o.vol); MUSIC.setVol(o.vol * 0.7); document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; };

  api.init = function (game) {
    g = game; LANG = g.s.opt.lang || (/^pt/i.test(navigator.language) ? "pt" : "en"); chrome(); api.applyOpt();
    $("#b-gear").onclick = settings; $("#b-zoom").onclick = () => { g.s.opt.zoom = api.acordou ? true : !g.s.opt.zoom; api.acordou = false; api.tick(); }; $("#b-fold").onclick = () => { fold(!open); };
    const fold = (v) => { open = g.s.opt.open = v; cls($("#dock"), "shut", !open); api.tick(); };
    $("#riddims").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.id === "autoR") g.s.autoR = !g.s.autoR; else g.riddim(b.dataset.r); api.tick(); };
    $("#nav").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.id === "b-boost") { if (!g.useBoost()) api.toast(L("O boost ainda está carregando", "Boost is still charging")); return api.tick(); } const same = b.dataset.t === tab; tab = b.dataset.t; fold(!(same && open)); };
    $("#offer").onclick = (e) => { const b = e.target.closest("[data-w]"); if (b) { g.pick(b.dataset.w); api.tick(); } };
    const P = $("#panel"); let hold, held = false; const stop = () => { clearTimeout(hold); clearInterval(hold); };
    const act = (b) => { const k = b.closest(".row").dataset.k, ok = PANELS[tab].buy(k); api.tick(); if (ok) { const w = P.querySelector(`[data-k="${k}"]`); if (w) { w.classList.remove("up"); void w.offsetWidth; w.classList.add("up"); } } return ok; };
    P.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.classList.contains("buy")) { if (held) held = false; else act(b); } else if (b.dataset.m) { mult = b.dataset.m === "max" ? "max" : +b.dataset.m; P.querySelectorAll("[data-m]").forEach((q) => cls(q, "on", q === b)); api.tick(); } else if (b.id === "autoU") { g.s.autoU = !g.s.autoU; api.tick(); } else if (b.dataset.card) { g.toggleTeam(b.dataset.card); api.tick(); } else if (b.id === "chest") { const r = g.openChest(); if (r) { SFX.play({ type: "chest" }); api.card(r); api.tick(); } }
      else if (b.id === "z-go") modal(`<h2>${L("VOLTAR A ZION?", "RETURN TO ZION?")}</h2><div class="hero">+${fmt(g.zionGain())} ZION</div><p>${L("Você perde: vibes, armas, níveis e a fase atual.<br>Fica: Zion, Rastas e melhorias permanentes.", "You lose: vibes, weapons, levels and the current stage.<br>You keep: Zion, Rastas and permanent upgrades.")}</p><button class="big bt gold">${L("VOLTAR A ZION", "RETURN TO ZION")}</button><button class="big bt cinza">${L("CONTINUAR JOGANDO", "KEEP PLAYING")}</button>`, (m) => { const [a, c] = m.querySelectorAll(".big"); a.onclick = () => { g.prestige(); close(); P.scrollTop = 0; api.tick(); }; c.onclick = close; }); });
    // segurar o botão compra em sequência (sem atrapalhar a rolagem)
    P.addEventListener("pointerdown", (e) => { stop(); held = false; const b = e.target.closest(".buy"); if (!b || tab === "mission") return; hold = setTimeout(() => { held = true; hold = setInterval(() => { if (!b.isConnected || !act(b)) stop(); }, 70); }, 380); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => P.addEventListener(t, stop)); P.addEventListener("contextmenu", (e) => e.preventDefault());
    addEventListener("keydown", (e) => { if (e.repeat || api.busy()) return; const k = Object.keys(RIDDIMS)[+e.key - 1]; if (k) g.riddim(k); if (e.key === "z") $("#b-zoom").click(); });
    fold(g.s.opt.open ?? innerWidth >= 860);
  };
  return api;
})();
