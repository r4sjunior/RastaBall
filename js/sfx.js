// Efeitos sintetizados (mesma técnica do Rastetris) + playlist CryptoRastas no Audius.
var SFX = (function () {
  let ctx, master, noiseBuf, last = {}; const api = { on: true, vol: 0.5 };
  api.unlock = function () {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 7; master = ctx.createGain(); master.gain.value = api.vol; master.connect(comp).connect(ctx.destination); const len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, len); const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === "suspended") ctx.resume();
  };
  api.setVol = (v) => { api.vol = v; if (master) master.gain.value = v; };
  const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
  function tone(f, dur, type, vol, slide, delay = 0) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02); }
  function noise(dur, vol, cut, delay = 0, type = "lowpass") { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(type === "lowpass" ? 160 : cut * 1.5, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02); }
  const arp = (n, step, type, vol, len = 0.16, d = 0) => n.forEach((f, i) => tone(f, len, type, vol, 0, d + i * step));
  const PENTA = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5]; // lá menor pentatônica
  const F = {
    break: (e) => { if (!gate("break", 62)) return; const f = PENTA[Math.min(11, Math.floor(e.combo / 6) + Math.floor(Math.random() * 3))]; tone(f, 0.1, "square", 0.045); tone(f / 2, 0.07, "triangle", 0.09, f / 4); noise(0.045, 0.07, 5200, 0, "highpass"); if (e.ty === 2) arp([1319, 1760, 2093], 0.05, "square", 0.05, 0.12); if (e.ty === 3) tone(500, 0.25, "sine", 0.09, 1500); },
    hit: () => gate("hit", 80) && tone(150, 0.05, "square", 0.025, 90),
    bounce: (e) => { if (gate("bounce", 70)) { tone(130, 0.09, "sine", 0.16, 60); if (e.dashing) { noise(0.2, 0.25, 2600); tone(90, 0.3, "sine", 0.3, 32); } } },
    boom: (e) => { if (!gate("boom", 95)) return; const s = Math.min(1, e.r / 2.4); noise(0.28 * s + 0.1, 0.24 * s, 3400); tone(100, 0.4 * s, "sine", 0.3 * s, 28); },
    bolt: () => gate("bolt", 150) && (noise(0.12, 0.1, 5000, 0, "highpass"), tone(1300, 0.12, "sawtooth", 0.03, 200)),
    laser: () => gate("laser", 150) && (tone(1500, 0.18, "sawtooth", 0.05, 220), tone(740, 0.14, "square", 0.03, 160)),
    nova: () => gate("nova", 200) && (tone(70, 0.6, "sine", 0.3, 34), tone(220, 0.3, "triangle", 0.06, 60)),
    hole: () => gate("hole", 300) && tone(60, 1.4, "sine", 0.16, 180),
    tetro: () => gate("tetro", 200) && (tone(420, 0.3, "square", 0.04, 110), noise(0.25, 0.1, 1800, 0.1)),
    dash: () => tone(260, 0.2, "sawtooth", 0.06, 900),
    buy: (e) => { if (!gate("buy", 70)) return; tone(660, 0.05, "square", 0.04); tone(988, 0.09, "square", 0.04, 0, 0.05); if (e.mile) arp([523, 659, 784, 1047], 0.06, "square", 0.05, 0.15, 0.1); },
    combo: () => arp([784, 988, 1175, 1568], 0.05, "square", 0.05, 0.14),
    riddim: () => { tone(55, 0.9, "sine", 0.32, 40); arp([220, 277, 330, 440], 0.05, "sawtooth", 0.045, 0.2); [0.12, 0.36, 0.6].forEach((d) => tone(440, 0.07, "square", 0.03, 0, d + 0.2)); }, // cauda de eco dub
    clear: (e) => { arp(e.boss ? [392, 523, 659, 784, 1047, 1319, 1568] : [523, 659, 784, 1047], 0.08, "square", 0.07, 0.24); tone(70, 0.9, "sine", 0.3, 30); noise(0.5, 0.2, 4000); },
    mission: () => arp([880, 1175, 1568], 0.07, "triangle", 0.09, 0.2),
    chest: () => arp([523, 784, 1047, 1568, 2093], 0.07, "square", 0.05, 0.2), weapon: () => arp([330, 440, 554, 659, 880], 0.06, "sawtooth", 0.045, 0.2),
    offer: () => arp([659, 880], 0.1, "triangle", 0.1, 0.2), prestige: () => { arp([262, 330, 392, 523, 659, 784, 1047, 1319], 0.09, "square", 0.07, 0.35); tone(50, 1.6, "sine", 0.35, 28); },
  };
  api.play = (e) => { if (!api.on || !ctx || ctx.state !== "running" || !F[e.type]) return; F[e.type](e); };
  return api;
})();

var MUSIC = (function () {
  const API = "https://discoveryprovider.audius.co/v1", APP = "Rastaball", LIST = "https://audius.co/digitaldubs/playlist/cryptorastas-family-playlist";
  const a = new Audio(); a.preload = "none"; let tracks = null, i = 0, want = false, fails = 0; const api = { title: "", onchange() {} };
  async function load() { try { const r = await (await fetch(`${API}/resolve?url=${encodeURIComponent(LIST)}&app_name=${APP}`)).json(); const p = Array.isArray(r.data) ? r.data[0] : r.data; const t = await (await fetch(`${API}/playlists/${p.id}/tracks?app_name=${APP}`)).json(); tracks = (t.data || []).map((x) => ({ t: x.title, a: x.user && x.user.name, u: `${API}/tracks/${x.id}/stream?app_name=${APP}` })); i = Math.floor(Math.random() * tracks.length); } catch (e) { tracks = null; } }
  async function play() { want = true; if (!tracks) { await load(); if (!tracks || !tracks.length) { api.title = ""; api.onchange(); return; } } if (!want) return; const t = tracks[i % tracks.length]; if (a.src !== t.u) a.src = t.u; api.title = `${t.t} — ${t.a || ""}`; a.play().then(() => (fails = 0)).catch(() => {}); api.onchange(); }
  api.play = play; api.stop = () => { want = false; a.pause(); api.onchange(); }; api.next = () => { i++; if (tracks) play(); }; api.setVol = (v) => (a.volume = v); api.playing = () => want;
  a.onended = () => api.next(); a.onerror = () => { if (want && ++fails < 4) api.next(); };
  document.addEventListener("visibilitychange", () => { if (!want) return; if (document.hidden) a.pause(); else a.play().catch(() => {}); });
  return api;
})();
