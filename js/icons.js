// Ícones 8x8 em bitmap, no mesmo espírito dos sprites do Rastetris.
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
  const cache = {};
  function url(k, color) { const id = k + color; if (cache[id]) return cache[id]; const c = document.createElement("canvas"); c.width = c.height = 8; const x = c.getContext("2d"); x.fillStyle = color; const s = I[k] || I.vibes; for (let i = 0; i < 64; i++) if (s[i] === "X") x.fillRect(i % 8, i >> 3, 1, 1); return (cache[id] = c.toDataURL()); }
  return { url, img: (k, color, size = 24) => `<img class="px" alt="" width="${size}" height="${size}" src="${url(k, color || "#FFD700")}">`, raw: I };
})();
