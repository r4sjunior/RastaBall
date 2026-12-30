// Ícones: bitmaps 8x8 no espírito do Rastetris, transformados em sprites sombreados.
var ICONS = (function () {
  const I = {
    dmg: "...XX.....XXXX...XXXXXX.XXXXXXXX...XX......XX......XX......XX...",
    speed: "XX..XX...XX..XX...XX..XX...XX..XX..XX..XX.XX..XX.XX..XX.........",
    crit: "...XX.....X..X...X....X.X..XX..XX..XX..X.X....X...X..X.....XX...",
    vibes: "..XXXXXX..X....X..XXXXXX..X....X..X....X.XX...XXXXX..XXX.X....X.",
    impact: "X..XX..X.X.XX.X...XXXX..XXXXXXXXXXXXXXXX..XXXX...X.XX.X.X..XX..X",
    jah: "....XXX....XXX....XXX....XXXXXX....XXX....XXX....XXX....XX......",
    vinyl: "..XXXX...X....X.X..XX..XX.X..X.XX.X..X.XX..XX..X.X....X...XXXX..",
    laser: "...XX......XX......XX......XX......XX....X.XX.X...XXXX.....XX...",
    nova: "..XXXX...X....X.X..XX..XX.XXXX.XX.XXXX.XX..XX..X.X....X...XXXX..",
    drone: "..X..X.....XX.....XXXX...XX..XX.XXXXXXXXX.XXXX.XX.X..X.X...XX...",
    smoke: "...XX....XXXXX..XXX.XXX.XX...XXXXXXXXXX..XX.XXX...XXXX.....XX...",
    hole: "..XXXX...X....X.X..XXX.XX.X...XXXX...X.XX.XXX..X.X....X...XXXX..",
    leaf: "...XX...X..XX..XXX.XX.XX.XXXXXX..XXXXXX..XXXXXX....XX......XX...",
    tetro: "...XX......XX......XX....XXXXXX.XXXXXXXX.XXXXXX...XXXX.....XX...",
    fyah: "...X......XX.X...XXX.XX..XXXXXX.XXX.XXXXXX...XXX.XX.XXX...XXXX..",
    quake: "XXXXXXXXX..XX..XX.X..X.XX..XX..XX.XXXX.XX.X..X.XX.XXXX.XXXXXXXXX",
    dub: ".....XX.....X.....XXXX...XXXXXX.XX.XXXXXXXXXXXXX.XXXXXX...XXXX..",
    harvest: "...XX....X.XX.X..XXXXXX....XX....X.XX.X..XXXXXX....XX......XX...",
    auto: "..XXXX...X....X.X..XX..XX..XXX.XX......X.X....X...XXXX..........",
    pdmg: "X......XXX....XX.XX..XX...XXXX.....XX.....XXXX..XXX..XXXX......X",
    pvibes: "...XX.....XXXX...XX..XX.XX.XX.XXXX.XX.XX.XX..XX...XXXX.....XX...",
    balls: ".XXX.....XXX.....XXX..........XX.XX..XXXXXXX.XXXXXXX..XX.XX.....",
    slots: "XXX..XXXX.X..X.XXXX..XXX................XXX..XXXX.X..XXXXXX..XXX",
    pcrit: "...XX......XX....XXXXXX.XXXXXXXX..XXXX...XXXXXX..XX..XX.X......X",
    penergy: "..XXXX...XX..XX.XX.XX.XXXX.XX.XXXX.XX.XXXX....XX.XX..XX...XXXX..",
    offt: "XXXXXXXX.X....X...XXXX.....XX......XX.....X..X...XXXXXX.XXXXXXXX",
    offe: "..XXX....XXX....XXX.....XXX.....XXX....XXXXX..XX.XXXXXX...XXXX..",
    zion: "X..XX..XX..XX..XXX.XX.XXXXXXXXXXXXXXXXXXXXXXXXXX........XXXXXXXX",
    chest: ".XXXXXX.XXXXXXXXX......XXXXXXXXXXXX..XXXXXX..XXXXXXXXXXXXXXXXXXX",
    gear: "...XX....X.XX.X...XXXX..XXX..XXXXXX..XXX..XXXX...X.XX.X....XX...",
    zoom: ".XXXX...X....X..X.XX.X..X.XX.X..X....X...XXXXX......XXX......XX.",
    boost: "...XX.....XXXX...XX..XX.XX.XX.XX..XXXX...XX..XX.XX....XX........",
    mission: ".XXXXXX.X......XX.XXXX.XX......XX.XXXX.XX......XX.XX...X.XXXXXX.",
    lock: "..XXXX...X....X..X....X.XXXXXXXXXXX..XXXXXX..XXXXXXXXXXXXXXXXXXX",
  };
  // O bitmap 8x8 dobra para 16x16 com cantos suavizados (EPX) e ganha contorno, luz em cima e sombra embaixo.
  const cache = {}, urls = {};
  function sprite(k, color) {
    const id = k + color; if (cache[id]) return cache[id]; const s = I[k] || I.vibes, at = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8 && s[y * 8 + x] === "X", N = 18, m = new Uint8Array(N * N);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const P = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1), o = (y * 2 + 1) * N + x * 2 + 1; m[o] = C === A && C !== D && A !== B ? A : P; m[o + 1] = A === B && A !== C && B !== D ? B : P; m[o + N] = D === C && D !== B && C !== A ? C : P; m[o + N + 1] = B === D && B !== A && D !== C ? D : P; }
    if (k === "gear") for (let y = 1; y < 17; y++) for (let x = 1; x < 17; x++) { const a = x - 8.5, b = y - 8.5, d = Math.hypot(a, b); m[y * N + x] = d > 2.6 && d < (Math.cos(Math.atan2(b, a) * 8) > 0.1 ? 8.3 : 6) ? 1 : 0; }
    const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y * N + x];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (on(x, y)) g.fillStyle = !on(x, y - 1) ? SKIN.claro(color, 0.7) : !on(x, y + 1) ? SKIN.escuro(color, 0.45) : y < 7 ? SKIN.claro(color, 0.22) : y > 12 ? SKIN.escuro(color, 0.2) : color; else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1) || on(x + 1, y - 1)) g.fillStyle = "#0b0705"; else continue; g.fillRect(x, y, 1, 1); }
    return (cache[id] = c);
  }
  const url = (k, color) => urls[k + color] || (urls[k + color] = sprite(k, color).toDataURL());
  return { url, sprite, img: (k, color, size = 36) => `<img class="px" alt="" width="${size}" height="${size}" src="${url(k, color || "#FFD700")}">` };
})();
