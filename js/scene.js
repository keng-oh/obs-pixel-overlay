import { createTrain } from './train.js';

// 背景の街をドット絵で描く。state() で、時間帯・天気・月などの今の値を受け取る
export function createScene({ canvas, fps, count, state }) {
const W = canvas.width, H = canvas.height;
const STREET = 258; // これより下は最下行に隠れる

const LOOKS = {
  night: {
    fuji: ["#30296a", "#7d76b4"], tower: ["#ff9a5c", "#ffdca6"], tree: ["#7f82d8", "#bfe9ff"], train: "#8f93bd",
    gloom: "#1b1d3a", snow: "#a9aedb",
    sky: ["#080a22", "#0d1033", "#151645", "#231f5a", "#392b70", "#573a80"], disc: "#f3ecff", shade: "#cfc6ea",
    cloud: ["#3a357c", "#2a2866"], far: "#2b2963", mid: "#1c1b49", near: "#10112f", rim: "#38367c", lit: 1, stars: 1,
  },
  evening: {
    fuji: ["#7b3f7d", "#dc93a4"], tower: ["#ff8a55", "#ffd49a"], tree: ["#a06aa8", "#ffd9c4"], train: "#a08aae",
    gloom: "#574a68", snow: "#e6cfe0",
    sky: ["#1c1a4c", "#352565", "#5a3076", "#8a417e", "#bd5f78", "#e08f72"], disc: "#ffd9a0", shade: "#ffb988",
    cloud: ["#c86a86", "#8c4680"], far: "#6b3c78", mid: "#40275f", near: "#201a45", rim: "#8a4f86", lit: .8, stars: .35,
  },
  morning: {
    fuji: ["#8794bd", "#e6e4ee"], tower: ["#cf6a5c", "#efe2e0"], tree: ["#8f9cc6", "#dfe6f4"], train: "#c3cbe0",
    gloom: "#8791a8", snow: "#f1f3fa",
    sky: ["#2f4a88", "#45639f", "#6480b2", "#8d9cc2", "#b9b3c8", "#dcc3bd"], disc: "#fff0cf", shade: "#ffdca8",
    cloud: ["#dfd6e2", "#a9b0d0"], far: "#7d89b8", mid: "#53639a", near: "#2c3a6b", rim: "#93a0cc", lit: .22, stars: 0,
  },
  noon: {
    fuji: ["#76a0c9", "#f0f6fb"], tower: ["#d8604c", "#f6ece8"], tree: ["#86aed0", "#e6f2fa"], train: "#d5deea",
    gloom: "#8395aa", snow: "#f4f8fc",
    sky: ["#265a9c", "#3570b0", "#4a88c2", "#68a0cf", "#8ab8da", "#a9cbe0"], disc: "#fff8dc", shade: "#ffeeb0",
    cloud: ["#e6f0f6", "#aacbe2"], far: "#79a2c6", mid: "#4d78a8", near: "#2a4c7c", rim: "#8db4d4", lit: .06, stars: 0,
  },
};
const LIGHTS = ["#ffd98f", "#ffd98f", "#ffc070", "#ffe9bd", "#9fd6f5", "#f5a3c8"];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const layer = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// ── 街の形（時間帯によらず同じ。起動時に1度だけ作る）────────────
const rnd = seeded(20261);
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));
function buildRow({ w: [w0, w1], h: [h0, h1], win: [ww, wh], step: [sx, sy], gap, roofs }) {
  const row = [];
  for (let x = -int(0, 8); x < W;) {
    const w = int(w0, w1), h = int(h0, h1), top = STREET - h;
    const lively = rnd() < .18 ? .05 : .2 + rnd() * .5; // 建物ごとの明かりの多さ
    const wins = [];
    const cols = Math.floor((w - 4 + sx - ww) / sx), left = x + Math.floor((w - (cols * sx - (sx - ww))) / 2);
    for (let wy = top + 4; wy < STREET - wh; wy += sy) for (let c = 0; c < cols; c++) {
      wins.push({ x: left + c * sx, y: wy, w: ww, h: wh, on: rnd() / lively, color: LIGHTS[int(0, LIGHTS.length - 1)] });
    }
    row.push({ x, w, top, wins, roof: roofs ? int(0, 5) : 0 });
    x += w + int(0, gap);
  }
  return row;
}
const far  = buildRow({ w: [14, 30], h: [66, 108], win: [1, 1], step: [4, 5], gap: 0 });
const mid  = buildRow({ w: [18, 34], h: [44, 84], win: [2, 2], step: [5, 5], gap: 6, roofs: true });
const near = buildRow({ w: [26, 46], h: [14, 48], win: [2, 3], step: [6, 7], gap: 4, roofs: true });

// 手前の建物の高さ。奥の窓や看板が隠れるかどうかの判定に使う
const skyline = new Array(W).fill(STREET);
for (const b of near) for (let x = Math.max(0, b.x); x < Math.min(W, b.x + b.w); x++) skyline[x] = b.top - (b.roof ? 14 : 0);
const seen = (x, y, w, h) => { for (let i = x; i < x + w; i++) if (i < 0 || i >= W || y + h >= skyline[i]) return false; return true; };

const blinkers = [...near.flatMap((b) => b.wins), ...mid.flatMap((b) => b.wins).filter((w) => seen(w.x, w.y, w.w, w.h))]
  .filter(() => rnd() < .07).map((win) => ({ win, period: 24 + rnd() * 70, offset: rnd() * 90, share: .3 + rnd() * .5 }));
const inFront = new Set(near.flatMap((b) => b.wins));
blinkers.forEach((b) => { b.win.blink = true; b.front = inFront.has(b.win); });
const beacons = [], signs = [];
for (const b of [...mid, ...near]) if (b.roof === 1) beacons.push([b.x + (b.w >> 1), b.top - 13, rnd() * 3, near.includes(b)]);
for (const b of mid) if (b.x + b.w < W - 2 && seen(b.x + b.w - 8, b.top + 6, 6, 22) && signs.length < 6) signs.push([b.x + b.w - 8, b.top + 6, signs.length]);

// ── 街の細部。建物の並びが変わらないよう、乱数は別に用意する ───────────
const ROAD = 250, SHOP = 240, RAIL = 215; // 車道の上端、店の上端、高架の上端
const pick = seeded(777), choose = (list) => list[Math.floor(pick() * list.length)];
const AWNINGS = ["#d9667a", "#5fa8c9", "#e0a65a", "#7d79c9", "#62b08c"];
for (const b of near) {
  b.style = Math.floor(pick() * 4);
  b.wins = b.wins.filter((w) => w.y + w.h < SHOP - 2);
  b.shops = [];
  for (let x = b.x + 2; x + 9 < b.x + b.w;) {
    const w = Math.min(10 + Math.floor(pick() * 7), b.x + b.w - 2 - x);
    if (w < 8) break;
    b.shops.push({ x, w, awning: choose(AWNINGS), open: pick() < .75, light: choose(["#ffd98f", "#ffe9bd", "#ffc070", "#bfe6f5"]) });
    x += w + 1;
  }
  b.top0 = b.roof ? "" : choose(["garden", "laundry", "fence", "garden"]);
}
// 屋上が広くて物のない建物に、猫を置く
const flat = near.filter((b) => !b.roof && b.x > 20 && b.x + b.w < 400).sort((a, b) => b.w - a.w);
const catAt = flat[1] || near[2];
catAt.top0 = "";
const vents = near.filter((b) => b.roof === 4 || b.roof === 3).slice(0, 3).map((b) => [b.x + 6, b.top - 5]);
const lamps = Array.from({ length: 9 }, (_, i) => 22 + i * 56);
const walkers = Array.from({ length: 9 }, (_, i) => ({ x: pick() * 520, v: (pick() < .5 ? -1 : 1) * (3 + pick() * 3), coat: choose(["#c9566b", "#5d8fc4", "#d9a35b", "#8d86c9", "#5e9c83"]), o: i * 1.7 }));
const cars = [["#d9667a", 26, 0], ["#e8e6f5", 21, 170], ["#5fa8c9", -24, 60], ["#e0a65a", -19, 300], ["#7d79c9", 30, 380]];

const stars = Array.from({ length: 130 }, () => ({ x: int(0, W - 1), y: int(0, 150), a: .25 + rnd() * .7, t: rnd() * 6.28, big: rnd() < .07 }));

// ── 時間帯ごとの絵 ─────────────────────────────
function drawSky(look) {
  const c = layer(W, H), g = c.getContext("2d"), n = look.sky.length - 1;
  for (let y = 0; y < H; y++) {
    const v = Math.min(n, (y / 205) * n), i = Math.min(n - 1, Math.floor(v));
    // 色の境目の近くだけを網点で混ぜる。全面に敷くと、配信の圧縮で荒れる
    const mix = Math.min(1, Math.max(0, (v - i - .62) / .38));
    g.fillStyle = look.sky[i]; g.fillRect(0, y, W, 1);
    if (!mix) continue;
    g.fillStyle = look.sky[i + 1];
    if (mix >= 1) { g.fillRect(0, y, W, 1); continue; }
    for (let x = 0; x < W; x++) if (BAYER[(y % 4) * 4 + (x % 4)] / 16 < mix) g.fillRect(x, y, 1, 1);
  }
  // 富士山
  for (let d = 0; d < 80; d++) {
    const half = Math.round(4 + d * 1.15 + d * d * .016), y = 118 + d, cx = 116;
    g.fillStyle = look.fuji[0]; g.fillRect(cx - half, y, half * 2, 1);
    g.fillStyle = look.fuji[1];
    for (let x = -Math.min(half, 17); x < Math.min(half, 17); x++) if (d < 11 + [0, 3, 6, 4, 1, 5, 8, 3, 0, 2][((x >> 1) + 60) % 10]) g.fillRect(cx + x, y, 1, 1);
  }
  return c;
}
function drawRoof(g, b, color) {
  const m = b.x + (b.w >> 1);
  g.fillStyle = color;
  if (b.roof === 1) { g.fillRect(m, b.top - 12, 1, 12); g.fillRect(m - 2, b.top - 8, 5, 1); g.fillRect(m - 1, b.top - 5, 3, 1); }
  if (b.roof === 2) { g.fillRect(m - 5, b.top - 10, 9, 7); g.fillRect(m - 3, b.top - 12, 5, 2); g.fillRect(m - 4, b.top - 3, 1, 3); g.fillRect(m + 2, b.top - 3, 1, 3); }
  if (b.roof === 3) { g.fillRect(b.x + 4, b.top - 4, b.w - 8, 4); g.fillRect(b.x + 8, b.top - 7, Math.max(2, b.w - 16), 3); }
  if (b.roof === 4) { g.fillRect(b.x + 3, b.top - 3, 6, 3); g.fillRect(b.x + b.w - 9, b.top - 5, 5, 5); }
}
// 東京タワーとスカイツリー
function drawTowers(g, look) {
  const night = look.lit > .5;
  const lattice = (cx, top, base, spread, curve, [color, light], decks) => {
    for (let y = top; y < base; y++) {
      const k = (y - top) / (base - top), half = Math.round(1 + spread * k ** curve);
      if (night) { g.globalAlpha = .1; g.fillStyle = color; g.fillRect(cx - half - 2, y, half * 2 + 5, 1); g.globalAlpha = 1; }
      g.fillStyle = color;
      g.fillRect(cx - half, y, half > 4 ? 2 : 1, 1); g.fillRect(cx + half - (half > 4 ? 1 : 0), y, half > 4 ? 2 : 1, 1);
      if (half < 4) g.fillRect(cx - half, y, half * 2 + 1, 1);
      else { const v = (y % 8) / 8 * half * 2; g.fillRect(Math.round(cx - half + v), y, 1, 1); g.fillRect(Math.round(cx + half - v), y, 1, 1); }
      if (y % 8 === 0) g.fillRect(cx - half, y, half * 2 + 1, 1);
    }
    for (const [y, w, h] of decks) { g.fillStyle = color; g.fillRect(cx - w, y, w * 2 + 1, h); g.fillStyle = light; g.fillRect(cx - w, y + 1, w * 2 + 1, 1); }
  };
  g.fillStyle = look.tower[1]; g.fillRect(262, 100, 1, 14);
  lattice(262, 113, 216, 13, 2.1, look.tower, [[140, 3, 3], [168, 7, 5]]);
  g.fillStyle = look.tree[1]; g.fillRect(414, 112, 1, 16);
  lattice(414, 127, 210, 5, 1.2, look.tree, [[138, 2, 3], [150, 4, 4]]);
}
// 高架の線路
function drawRail(g, look) {
  g.fillStyle = look.near;
  for (let x = 10; x < W; x += 36) g.fillRect(x, RAIL + 3, 4, STREET - RAIL);
  g.fillRect(0, RAIL, W, 4);
  g.fillStyle = look.rim; g.fillRect(0, RAIL, W, 1);
  g.globalAlpha = .7; for (let x = 28; x < W; x += 54) { g.fillRect(x, RAIL - 16, 1, 16); g.fillRect(x - 3, RAIL - 15, 7, 1); }
  g.globalAlpha = .4; g.fillRect(0, RAIL - 13, W, 1); g.globalAlpha = 1;
}
// 手前の建物の細部と、1階の店、道路
function drawStreet(g, look, snowy) {
  const night = look.lit > .5;
  for (const b of near) {
    g.fillStyle = look.rim;
    if (b.style === 1) for (let y = b.top + 8; y < SHOP - 3; y += 7) { g.globalAlpha = .8; g.fillRect(b.x + 2, y, b.w - 4, 1); g.globalAlpha = .35; g.fillRect(b.x + 2, y - 2, b.w - 4, 1); } // ベランダ
    if (b.style === 2) { g.globalAlpha = .45; for (let x = b.x + 5; x < b.x + b.w - 3; x += 12) g.fillRect(x, b.top + 2, 1, SHOP - b.top - 3); } // 柱
    if (b.style === 3) { g.globalAlpha = .8; for (let y = b.top + 4; y < SHOP - 7; y += 7) { g.fillRect(b.x + b.w - 7, y, 6, 1); for (let k = 0; k < 6; k++) g.fillRect(b.x + b.w - 2 - k, y + 1 + k, 1, 1); } } // 非常階段
    g.globalAlpha = 1;
    b.wins.forEach((w, i) => { if (i % 9 === 4 && b.style !== 1) { g.globalAlpha = .75; g.fillRect(w.x, w.y + 4, 3, 2); g.globalAlpha = 1; } }); // 室外機
    if (b.top0 === "fence") { g.globalAlpha = .8; g.fillRect(b.x + 2, b.top - 4, b.w - 4, 1); for (let x = b.x + 2; x < b.x + b.w - 1; x += 3) g.fillRect(x, b.top - 4, 1, 4); g.globalAlpha = 1; }
    if (b.top0 === "garden") for (let x = b.x + 4, i = 0; x < b.x + b.w - 6; x += 7, i++) { // 屋上の植木
      const h = 3 + (i * 5) % 4;
      g.fillStyle = night ? "#1f4a4a" : "#3f7d62"; g.fillRect(x, b.top - 2 - h, 5, h); g.fillRect(x + 1, b.top - 3 - h, 3, 1);
      g.fillStyle = night ? "#2f6b5e" : "#5da37b"; g.fillRect(x + 1, b.top - 2 - h, 2, 1); g.fillStyle = look.rim; g.fillRect(x, b.top - 2, 5, 2);
    }
    if (b.top0 === "laundry") { // 洗濯物
      const x0 = b.x + 5, x1 = b.x + b.w - 6;
      g.fillRect(x0, b.top - 8, 1, 8); g.fillRect(x1, b.top - 8, 1, 8); g.globalAlpha = .7; g.fillRect(x0, b.top - 8, x1 - x0, 1); g.globalAlpha = night ? .6 : 1;
      ["#d9667a", "#e8e6f5", "#5fa8c9", "#e0a65a", "#e8e6f5"].forEach((c, i) => { const x = x0 + 3 + i * 5; if (x + 3 < x1) { g.fillStyle = c; g.fillRect(x, b.top - 7, 3, 3 + i % 2); } }); g.globalAlpha = 1;
    }
    for (const s of b.shops) { // 店
      const on = s.open && night;
      g.fillStyle = on ? s.light : look.rim; g.globalAlpha = on ? .92 : .45; g.fillRect(s.x, SHOP + 3, s.w, ROAD - SHOP - 3); g.globalAlpha = 1;
      g.fillStyle = look.near; g.fillRect(s.x + s.w - 4, SHOP + 4, 1, 6); g.fillRect(s.x + 3, SHOP + 7, s.w - 8, 1);
      if (on) { g.fillStyle = "#a8683f"; g.fillRect(s.x + 1, SHOP + 8, 2, 2); g.fillRect(s.x + 4, SHOP + 5, 1, 2); }
      if (!s.open) { g.fillStyle = look.near; for (let y = SHOP + 4; y < ROAD; y += 2) g.fillRect(s.x, y, s.w, 1); } // シャッター
      for (let x = 0; x < s.w; x++) { g.fillStyle = (x >> 1) % 2 ? s.awning : "#efeaf5"; g.globalAlpha = night && !on ? .4 : .9; g.fillRect(s.x + x, SHOP + 1, 1, (x >> 1) % 2 ? 3 : 2); }
      g.globalAlpha = 1;
    }
  }
  g.fillStyle = look.near; g.fillRect(0, ROAD, W, H - ROAD); g.fillStyle = "#05061a"; g.globalAlpha = night ? .5 : .25; g.fillRect(0, ROAD + 1, W, H); g.globalAlpha = 1;
  g.fillStyle = snowy ? look.snow : look.rim; g.fillRect(0, ROAD, W, 1);
  g.globalAlpha = .6; for (let x = 6; x < W; x += 16) g.fillRect(x, ROAD + 4, 7, 1); g.globalAlpha = 1;
  for (const x of lamps) { // 街灯
    if (night) { g.fillStyle = "#ffd98f"; for (let y = 0; y < 13; y++) { g.globalAlpha = .13 * (1 - y / 16); g.fillRect(x - 2 - (y >> 1), ROAD - 12 + y, 7 + (y >> 1) * 2, 1); } [7, 11, 12, 9, 5].forEach((w, y) => { g.globalAlpha = .1; g.fillRect(x + 1 - w, ROAD + 1 + y, w * 2 + 1, 1); }); g.globalAlpha = 1; }
    g.fillStyle = night ? "#4a4b86" : look.near; g.fillRect(x + 1, ROAD - 13, 1, 13); g.fillRect(x - 1, ROAD - 14, 5, 1);
    g.fillStyle = night ? "#fff0c4" : "#e8e6f5"; g.fillRect(x - 1, ROAD - 13, 2, 1); g.fillRect(x + 2, ROAD - 13, 2, 1);
  }
}
function drawTown(look, snowy) {
  let c = layer(W, H), g = c.getContext("2d");
  const paint = (row, color, alpha, rim) => {
    for (const b of row) {
      drawRoof(g, b, color);
      g.fillStyle = color; g.fillRect(b.x, b.top, b.w, H - b.top);
      g.globalAlpha = rim; g.fillStyle = look.rim;
      g.fillRect(b.x, b.top, b.w, 1); g.fillRect(b.x, b.top, 1, H - b.top);
      for (const w of b.wins) {
        const on = !w.blink && w.on < look.lit;
        g.globalAlpha = on ? alpha : rim * .35;
        g.fillStyle = on ? w.color : look.rim;
        g.fillRect(w.x, w.y, w.w, w.h);
      }
      g.globalAlpha = 1;
      if (snowy) { // 屋根に積もった雪
        g.fillStyle = look.snow; g.globalAlpha = alpha;
        for (let x = b.x; x < b.x + b.w; x++) g.fillRect(x, b.top - 1, 1, 2 + ((x * 7) % 5 === 0 ? 1 : 0));
        const m = b.x + (b.w >> 1);
        if (b.roof === 2) g.fillRect(m - 3, b.top - 13, 5, 2);
        if (b.roof === 3) g.fillRect(b.x + 8, b.top - 8, Math.max(2, b.w - 16), 2);
        g.globalAlpha = 1;
      }
    }
  };
  const haze = (from, strength) => { // 奥の列ほど、足元が空気にかすむ
    g.globalCompositeOperation = "source-atop"; g.fillStyle = look.sky[5];
    for (let y = from; y < STREET; y += 4) { g.globalAlpha = strength * (y - from) / (STREET - from); g.fillRect(0, y, W, 4); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  };
  paint(far, look.far, .45, .25); haze(160, .5);
  drawTowers(g, look);
  paint(mid, look.mid, .8, .5); haze(180, .3);
  drawRail(g, look);
  const back = c; // 電車は、奥の街（back）と手前の街（front）の間を走る
  c = layer(W, H); g = c.getContext("2d");
  paint(near, look.near, 1, .7);
  drawStreet(g, look, snowy);
  return { back, front: c };
}
function drawClouds(look, seed, amount) { // 横につながる帯として作り、流す
  const w = 960, c = layer(w, 60), g = c.getContext("2d"), r = seeded(seed);
  for (let i = 0; i < amount; i++) {
    const cx = Math.floor((i + r() * .6) * w / amount), base = 24 + Math.floor(r() * 30), len = 34 + Math.floor(r() * 50);
    // もくもくした丸を並べる。中央ほど大きくする
    const n = 4 + Math.floor(len / 18);
    const puffs = Array.from({ length: n }, (_, k) => { const v = (k + .5) / n; return [v * len, 4 + Math.sin(v * Math.PI) * 7 + r() * 4]; });
    for (let x = 0; x < len; x++) {
      let h = 0;
      for (const [p, s] of puffs) { const d = x - p; if (Math.abs(d) < s) h = Math.max(h, Math.sqrt(s * s - d * d)); }
      h = Math.round(h * Math.sqrt(Math.min(1, (x + 1) / 14, (len - x) / 14))); // 両端を丸める
      const px = (cx + x) % w;
      g.fillStyle = look.cloud[1]; g.fillRect(px, base - h, 1, h + 1);
      g.fillStyle = look.cloud[0]; g.fillRect(px, base - h, 1, Math.ceil(h * .45));
    }
  }
  return c;
}
const cache = {};
const art = (phase) => cache[phase] ||= {
  look: LOOKS[phase], sky: drawSky(LOOKS[phase]), town: drawTown(LOOKS[phase]), snowTown: drawTown(LOOKS[phase], true),
  clouds: [drawClouds(LOOKS[phase], 77, 6), drawClouds(LOOKS[phase], 4242, 4)],
  overcast: [drawClouds(LOOKS[phase], 991, 17), drawClouds(LOOKS[phase], 5150, 15)],
};

// ── 光の粒。メイン枠に隠れない、右側と下側に多く置く ──────────────
const place = (dot) => {
  if (Math.random() < .6) { dot.x = 406 + Math.random() * 74; dot.y = Math.random() * STREET; }
  else { dot.x = Math.random() * W; dot.y = 231 + Math.random() * 27; }
  return dot;
};
const dots = Array.from({ length: count }, () => place({ age: Math.random() * 14, life: 9 + Math.random() * 8, vx: (Math.random() - .5) * 2, vy: -1 - Math.random() * 2 }));

// ── 1コマ ──────────────────────────────────
const g = canvas.getContext("2d");
if (!g) return;
let phase = null, from = null, fadeAt = 0, meteorAt = 40;

// 太陽と月の絵。月は満ち欠けに合わせて欠けさせる（moon: 0＝新月、0.5＝満月）
let discKey = "", discCanvas = null;
function discArt(look, moon) {
  const key = look.disc + (moon === null ? "" : Math.round(moon * 60));
  if (key === discKey) return discCanvas;
  discKey = key; discCanvas = layer(57, 57);
  const g = discCanvas.getContext("2d"), c = 28, R = 12;
  const glow = moon === null ? 1 : .25 + .75 * (1 - Math.cos(moon * 2 * Math.PI)) / 2;
  g.fillStyle = look.disc;
  for (const [r, a] of [[26, .05], [19, .08]]) { g.globalAlpha = a * glow; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(c - w, c + y, w * 2 + 1, 1); } }
  g.globalAlpha = 1;
  const half = (y) => Math.floor(Math.sqrt(R * R + 4 - y * y));
  for (let y = -R; y <= R; y++) {
    const w = half(y), in2 = (R - 1) ** 2 - (y + 2) ** 2;
    g.fillStyle = look.shade; g.fillRect(c - w, c + y, w * 2 + 1, 1);
    if (in2 > 0) { const v = Math.floor(Math.sqrt(in2)), a = Math.max(-w, -v - 2), b = Math.min(w, v - 2); g.fillStyle = look.disc; g.fillRect(c + a, c + y, b - a + 1, 1); }
  }
  if (moon === null) return discCanvas;
  g.fillStyle = look.shade; for (const [x, y, w, h] of [[-6, -5, 4, 3], [-5, -6, 2, 5], [1, 2, 5, 3], [2, 1, 3, 5], [-7, 4, 2, 2], [3, -7, 2, 2]]) g.fillRect(c + x, c + y, w, h);
  // 満ちるときは右から、欠けるときも右から影になる（北半球の見え方）
  g.fillStyle = "#1f2050";
  const cos = Math.cos(moon * 2 * Math.PI);
  for (let y = -R; y <= R; y++) {
    const w = half(y), edge = Math.round(w * cos);
    for (let x = -w; x <= w; x++) if (moon < .5 ? x < edge : x > -edge) g.fillRect(c + x, c + y, 1, 1);
  }
  return discCanvas;
}

// ── 天気。急に変わらないよう、いまの値を目標へ少しずつ近づける ────────────
const air = { cloud: .3, gloom: 0, rain: 0, snow: 0, fog: 0, cover: 0, wind: 5, flash: 0 };
const GLOOM = { cloudy: .8, fog: .6, rain: .9, snow: .75, thunder: 1 };
const drops = Array.from({ length: 260 }, () => ({ x: Math.random(), y: Math.random(), v: .8 + Math.random() * .5, r: Math.random() * 6.28 }));
let strikeAt = 0, bolt = [];
function updateAir(t, dt, w) {
  const heavy = Object.hasOwn(GLOOM, w.kind), k = 1 - Math.exp(-dt / 2.5);
  const goal = {
    cloud: heavy ? 1 : w.cloud, gloom: GLOOM[w.kind] || 0, wind: Math.min(40, w.wind),
    rain: w.kind === "rain" || w.kind === "thunder" ? w.amount : 0, snow: w.kind === "snow" ? w.amount : 0, fog: w.kind === "fog" ? 1 : 0,
  };
  for (const name in goal) { air[name] += (goal[name] - air[name]) * k; if (Math.abs(goal[name] - air[name]) < .004) air[name] = goal[name]; }
  air.cover = Math.min(1, Math.max(0, air.cover + (w.kind === "snow" ? dt / 40 : -dt / 120))); // 雪は40秒で積もり、2分で溶ける
  if (w.kind !== "thunder") strikeAt = 0;
  else if (!strikeAt) strikeAt = t + 6;
  else if (t > strikeAt + .8) {
    strikeAt = t + 15 + Math.random() * 30;
    let x = 414 + Math.random() * 56; bolt = [];
    for (let y = 60; y < 170; y += 3) { x += Math.floor(Math.random() * 5) - 2; bolt.push([Math.round(x), y]); }
  }
  // まぶしくならないよう、点滅させずに1度だけ弱く光らせる
  air.flash = strikeAt && t > strikeAt ? Math.max(0, 1 - (t - strikeAt) / .8) : 0;
}
function paintAir(look, t) {
  if (air.fog > .01) for (let y = 96; y < STREET; y += 6) {
    g.globalAlpha = air.fog * (.3 + .12 * Math.sin(y * .21 + t * .15)) * Math.min(1, (y - 90) / 50);
    g.fillStyle = look === LOOKS.night ? "#5a5c8c" : "#d3d8e6"; g.fillRect(0, y, W, 6);
  }
  if (air.rain > .01) {
    const slant = air.wind / 40, n = Math.round(drops.length * Math.min(1, .15 + air.rain * .85));
    g.fillStyle = look.lit > .5 ? "#a9bdf0" : "#eef4ff";
    for (let i = 0; i < n; i++) {
      const p = drops[i], fall = p.y * 300 + t * 210 * p.v, y = fall % 300 - 20, turn = Math.floor(fall / 300);
      const x = (p.x * W + turn * 97 + y * slant) % W, len = 3 + Math.round(p.v * 3);
      g.globalAlpha = Math.min(1, air.rain * 4) * (.16 + p.v * .22);
      for (let k = 0; k < len; k++) g.fillRect(Math.round(x + k * slant), Math.round(y + k), 1, 1);
      // 手前の屋上ではねるしぶき
      const sx = Math.floor((p.x * W + Math.floor(t * 6 + p.r) * 61) % W);
      if (i % 4 === 0 && skyline[sx] < STREET) g.fillRect(sx, skyline[sx] - 1, 1, 1);
    }
  }
  if (air.snow > .01) {
    const n = Math.round(drops.length * Math.min(1, .2 + air.snow * .8));
    g.fillStyle = "#f4f6ff";
    for (let i = 0; i < n; i++) {
      const p = drops[i], y = (p.y * 280 + t * 15 * p.v) % 280 - 10;
      const x = ((p.x * W + t * air.wind * .3 * p.v + Math.sin(t * .7 + p.r) * 5) % W + W) % W;
      g.globalAlpha = Math.min(1, air.snow * 4) * (p.v - .45);
      g.fillRect(Math.round(x), Math.round(y), p.v > 1.15 ? 2 : 1, p.v > 1.15 ? 2 : 1);
    }
  }
  g.globalAlpha = 1;
}

// ── 街を行き交うもの。すべて時刻から位置を決める ──────────────────
function paintTrain(look, t) {
  const span = 38, k = t % span, dir = Math.floor(t / span) % 2 ? -1 : 1, cars = 6, len = 24, total = cars * len;
  const x0 = Math.round(dir > 0 ? -total + k * 52 : W - k * 52);
  if (x0 > W || x0 < -total) return;
  const night = look.lit > .5, y = RAIL - 10;
  for (let c = 0; c < cars; c++) {
    const x = x0 + c * len;
    g.fillStyle = look.train; g.fillRect(x, y, len - 1, 9); g.fillStyle = "#15163a"; g.fillRect(x + 3, y + 9, 4, 1); g.fillRect(x + len - 8, y + 9, 4, 1);
    g.fillStyle = "#86c94a"; g.fillRect(x, y + 6, len - 1, 1);
    g.fillStyle = night ? "#ffe9bd" : "#3a4a78"; for (const w of [2, 7, 12, 17]) g.fillRect(x + w, y + 2, 4, 3);
    g.fillStyle = night ? "#c9a86b" : "#2a3560"; if (night) for (const w of [3, 9, 18]) g.fillRect(x + w, y + 3, 1, 2);
    g.fillStyle = "#15163a"; g.globalAlpha = .4; g.fillRect(x + 11, y + 1, 1, 7); g.globalAlpha = 1;
  }
  if (night) { // 前照灯
    const hx = dir > 0 ? x0 + total - 1 : x0 - 1;
    for (let i = 0; i < 26; i++) { g.globalAlpha = .28 * (1 - i / 26); g.fillStyle = "#fff0c4"; g.fillRect(hx + i * dir, y + 5 - (i >> 3), 1, 2 + (i >> 2)); }
    g.globalAlpha = 1;
  }
}
function paintSkyLife(look, t) {
  if (air.gloom > .5) return;
  const night = look === LOOKS.night;
  if (look === LOOKS.night || look === LOOKS.evening) {
    const k = (t + 60) % 80, x = Math.round(W + 20 - k * 17), y = Math.round(72 - k * .5);
    if (x > -8) { g.fillStyle = "#aab0dc"; g.fillRect(x, y, 6, 1); g.fillRect(x + 2, y - 1, 2, 3); g.fillRect(x + 5, y - 1, 1, 1); if (t % 1.2 < .25) { g.fillStyle = "#ff5b6e"; g.fillRect(x + 3, y + 2, 1, 1); } else if (t % 1.2 > .6 && t % 1.2 < .8) { g.fillStyle = "#fff"; g.fillRect(x, y, 1, 1); } }
  }
  if (!night) { // 鳥の群れ
    const k = (t + 30) % 50;
    g.fillStyle = look === LOOKS.evening ? "#2a1c48" : "#33476f";
    [[0, 0], [9, 4], [10, -5], [19, 8], [20, -9], [30, 3]].forEach(([dx, dy], i) => {
      const x = Math.round(k * 14 - 40 - dx), y = Math.round(92 + dy + Math.sin(k * .5 + i) * 2), up = Math.floor(t * 4 + i * .7) % 3 === 0;
      if (up) { g.fillRect(x - 2, y - 1, 1, 1); g.fillRect(x + 2, y - 1, 1, 1); g.fillRect(x - 1, y, 3, 1); } else { g.fillRect(x - 2, y + 1, 1, 1); g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x - 1, y, 3, 1); }
    });
  }
}
function paintLife(look, t) {
  const night = look.lit > .5, wrap = (x, m) => ((x % m) + m) % m;
  for (const [i, [x, y]] of vents.entries()) for (let n = 0; n < 4; n++) { // 屋上の湯気
    const k = wrap(t * .22 + n / 4 + i * .3, 1);
    g.globalAlpha = .22 * (1 - k); g.fillStyle = "#e8e6f5"; const w = 2 + Math.floor(k * 4); g.fillRect(Math.round(x + k * (3 + air.wind * .2)), Math.round(y - k * 14), w, 2);
  }
  g.globalAlpha = 1;
  { // 猫
    const x = catAt.x + catAt.w - 12, y = catAt.top, tail = Math.floor(t * .9) % 4;
    g.fillStyle = night ? "#6a5f94" : "#3a3456"; g.fillRect(x, y - 4, 4, 4); g.fillRect(x + 3, y - 7, 4, 4); g.fillRect(x + 3, y - 8, 1, 1); g.fillRect(x + 6, y - 8, 1, 1); g.fillRect(x + 4, y - 3, 2, 3);
    g.fillRect(x - 1 - (tail === 1 ? 1 : 0), y - 4 - (tail > 1 ? 1 : 0), 1, 4); if (tail > 1) g.fillRect(x - 2, y - 5, 1, 1);
    if (t % 5 > .2) { g.fillStyle = "#ffe08a"; g.fillRect(x + 4, y - 6, 1, 1); g.fillRect(x + 6, y - 6, 1, 1); }
  }
  for (const p of walkers) { // 歩く人。雨なら傘を差す
    const x = Math.round(wrap(p.x + p.v * t, W + 20) - 10), y = ROAD - 6, leg = Math.floor(t * 3 + p.o) % 2;
    g.fillStyle = "#f0c9a8"; g.fillRect(x, y, 2, 1); g.fillStyle = "#2a2038"; g.fillRect(x, y - 1, 2, 1);
    g.fillStyle = p.coat; g.fillRect(x, y + 1, 2, 3); g.fillStyle = "#1a1b40"; g.fillRect(x + (leg ? 0 : 1), y + 4, 1, 2); if (leg) g.fillRect(x + 1, y + 4, 1, 1);
    if (air.rain > .08) { g.fillStyle = p.coat; g.fillRect(x - 2, y - 3, 6, 1); g.fillRect(x - 1, y - 4, 4, 1); g.fillStyle = "#e8e6f5"; g.fillRect(x + 1, y - 5, 1, 1); }
  }
  for (const [color, v, o] of cars) { // 車
    const d = Math.sign(v), x = Math.round(wrap(o + v * t, W + 160) - 80), y = d > 0 ? ROAD + 4 : ROAD;
    g.fillStyle = color; g.fillRect(x, y + 1, 13, 2); g.fillRect(x + 3, y - 2, 7, 3); g.fillStyle = night ? "#4d568f" : "#1a1f45"; g.fillRect(x + 4, y - 1, 2, 2); g.fillRect(x + 7, y - 1, 2, 2);
    g.fillStyle = "#05061a"; g.fillRect(x + 2, y + 3, 2, 1); g.fillRect(x + 9, y + 3, 2, 1);
    const front = d > 0 ? x + 12 : x, rear = d > 0 ? x : x + 12;
    g.fillStyle = "#ff5b6e"; g.fillRect(rear, y + 1, 1, 1); g.fillStyle = "#fff0c4"; g.fillRect(front, y + 1, 1, 1);
    if (night) for (let i = 1; i < 16; i++) { g.globalAlpha = .3 * (1 - i / 16); g.fillRect(front + i * d, y + 1, 1, 1 + (i >> 2 ? 1 : 0)); }
    g.globalAlpha = 1;
  }
  if (air.rain > .05 && night) for (const x of lamps) { // ぬれた路面の照り返し
    g.fillStyle = "#ffd98f"; for (let i = 0; i < 5; i++) { g.globalAlpha = .3 * Math.min(1, air.rain * 2) * (Math.sin(t * 5 + i * 2 + x) > -.3 ? 1 : .4); g.fillRect(x - 1 + (i % 2), ROAD + 2 + i, 3, 1); } g.globalAlpha = 1;
  }
}

const train = createTrain({ g, W, H, layer, seeded, LIGHTS, drawRoof, drawTowers });
function paintSky({ look, sky, clouds, overcast }, t, s) {
  g.drawImage(sky, 0, 0);
  if (look.stars) {
    for (const p of stars) {
      g.globalAlpha = look.stars * p.a * (Math.sin(t * .9 + p.t) > .75 ? .35 : 1) * Math.min(1, (165 - p.y) / 60);
      g.fillStyle = "#e8e4ff"; g.fillRect(p.x, p.y, 1, 1);
      if (p.big) { g.globalAlpha *= .45; g.fillRect(p.x - 1, p.y, 3, 1); g.fillRect(p.x, p.y - 1, 1, 3); }
    }
    g.globalAlpha = 1;
  }
  // 太陽と月。いつも見える右の列の中を、左から右へ動く
  const cx = Math.round(423 + s.disc * 40), cy = Math.round(104 - Math.sin(s.disc * Math.PI) * 20);
  const night = look === LOOKS.night;
  g.globalAlpha = 1 - air.gloom;
  g.drawImage(discArt(look, night ? s.moon : null), cx - 28, cy - 28);
  g.globalAlpha = air.gloom * .75; g.fillStyle = look.gloom; g.fillRect(0, 0, W, H); // 厚い雲で空が灰色になる
  if (air.flash > 0) { g.globalAlpha = air.flash * .3; g.fillStyle = "#cfd6ff"; g.fillRect(0, 0, W, H); }
  g.globalAlpha = 1;

  if (night && t > meteorAt && air.gloom < .3) {
    const k = (t - meteorAt) / .9;
    if (k > 1) meteorAt = t + 50 + Math.random() * 80;
    else for (let i = 0; i < 9; i++) { g.globalAlpha = (1 - i / 9) * (1 - k * .6); g.fillStyle = "#fff"; g.fillRect(Math.round(466 - k * 60 + i * 2), Math.round(62 + k * 30 - i), 2, 1); }
    g.globalAlpha = 1;
  }
  paintSkyLife(look, t);
  clouds.forEach((c, i) => {
    const x = -Math.floor((t * (.7 + i * .8)) % c.width), y = i ? 104 : 66;
    g.globalAlpha = (i ? .75 : .5) * Math.min(1, .3 + air.cloud * 1.4);
    g.drawImage(c, x, y); g.drawImage(c, x + c.width, y);
  });
  const thick = Math.min(1, Math.max(0, (air.cloud - .5) / .4));
  if (thick) overcast.forEach((c, i) => {
    const x = -Math.floor((t * (1.1 + i * .7) + 300) % c.width), y = i ? 76 : 34;
    g.globalAlpha = thick * (i ? .55 : .45);
    g.drawImage(c, x, y); g.drawImage(c, x + c.width, y);
  });
  if (air.flash > .55) { g.globalAlpha = 1; g.fillStyle = "#f2f0ff"; for (const [x, y] of bolt) g.fillRect(x, y, 1, 3); }
  g.globalAlpha = 1;
}
function paintScene(scene, t, s) {
  const { look, town, snowTown } = scene;
  paintSky(scene, t, s);
  if (s.ride) { train.paintOutside(look === LOOKS[phase] ? phase : from, look, air.cover, t); return; }
  const put = (side) => {
    g.drawImage(town[side], 0, 0);
    if (air.cover) { g.globalAlpha = air.cover; g.drawImage(snowTown[side], 0, 0); g.globalAlpha = 1; }
    for (const { win, period, offset, share, front } of blinkers) {
      if (front !== (side === "front") || (front && win.y + win.h >= SHOP - 2)) continue;
      if ((t + offset) % period / period < share * Math.min(1, look.lit + .1)) { g.fillStyle = win.color; g.fillRect(win.x, win.y, win.w, win.h); }
    }
  };
  put("back");
  if (look.lit > .5) {
    for (const [x, y, i] of signs) { // 看板はモードの色
      const off = i === 1 && Math.sin(t * 2.3) > .96;
      g.fillStyle = "#0e0f2b"; g.fillRect(x, y, 6, 20);
      g.globalAlpha = off ? .2 : .14; g.fillStyle = s.accent; g.fillRect(x - 2, y - 2, 10, 24);
      g.globalAlpha = off ? .3 : .95;
      for (let k = 0; k < 3; k++) { g.fillRect(x + 1, y + 2 + k * 6, 4, 1); g.fillRect(x + 1 + (k + i) % 3, y + 3 + k * 6, 1, 3); g.fillRect(x + 1, y + 5 + k * 6, 4, 1); }
      g.globalAlpha = 1;
    }
    if (t % 2.4 < 1.2) { g.fillStyle = "#ff5b6e"; g.fillRect(262, 99, 1, 2); g.fillRect(414, 111, 1, 2); }
  }
  paintTrain(look, t);
  put("front");
  if (look.lit > .5) {
    for (const [x, y, o, front] of beacons) if ((t + o) % 3 < 1.4 && (front || seen(x, y, 1, 1))) { g.fillStyle = "#ff5b6e"; g.fillRect(x, y, 1, 2); g.globalAlpha = .2; g.fillRect(x - 1, y - 1, 3, 4); g.globalAlpha = 1; }
  }
  paintLife(look, t);
}

const step = 1000 / fps;
let last = -Infinity;
let ride = null, rideAt = -Infinity; // 街と車内の切り替え。直前の絵を残して溶かす
const before = layer(W, H);
const frame = (now) => {
  requestAnimationFrame(frame);
  if (now - last < step - 1) return;
  const dt = Math.min(.2, (now - last) / 1000), t = now / 1000, s = state();
  last = now;
  updateAir(t, dt, s.weather);
  if (s.phase !== phase) { from = phase; phase = s.phase; fadeAt = t; }
  if (s.ride !== ride) {
    if (ride !== null) { before.getContext("2d").drawImage(canvas, 0, 0); rideAt = t; }
    ride = s.ride;
  }
  g.globalAlpha = 1;
  const k = (t - fadeAt) / 8;
  if (from && k < 1) { // 時間帯の変わり目は8秒かけて溶かす
    paintScene(art(phase), t, s);
    const mixed = (frame.buffer ||= layer(W, H)).getContext("2d");
    mixed.drawImage(canvas, 0, 0);
    paintScene(art(from), t, s);
    g.globalAlpha = k; g.drawImage(frame.buffer, 0, 0); g.globalAlpha = 1;
  } else paintScene(art(phase), t, s);
  paintAir(LOOKS[phase], t);
  if (ride) {
    if (from && k < 1) train.paintCabin(from, LOOKS[from], air, t);
    g.globalAlpha = from ? Math.min(1, k) : 1;
    train.paintCabin(phase, LOOKS[phase], air, t);
    g.globalAlpha = 1;
  }
  for (const p of dots) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.age > p.life) { p.age = 0; place(p); }
    g.globalAlpha = Math.sin(p.age / p.life * Math.PI) * .6; g.fillStyle = "#ffe9bd"; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  const mix = 1 - (t - rideAt) / .8;
  if (mix > 0) { g.globalAlpha = mix; g.drawImage(before, 0, 0); }
  g.globalAlpha = 1;
};
requestAnimationFrame(frame);
}
