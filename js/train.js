// 待機画面。走る電車の車内と、窓の外を流れる街
const LEN = 960; // 流れる街の横幅。端がつながるように作る
const PANES = [ // 窓 [左, 上, 幅, 高さ]。左の2つは座席の窓、右の2つはドアの窓
  [16, 26, 158, 150], [188, 26, 158, 150], [380, 68, 36, 122], [430, 68, 36, 122],
];
const FLOOR = 236, SEAT = 190, SEAT_END = 354;
const CABIN = {
  night:   { wall: "#5a5684", light: "#7d78a8", dark: "#3f3c68", line: "#2a2850", seat: "#2f7a70", seatLit: "#469a8a", seatDark: "#205852", floor: "#35335c", metal: "#aaa8cc", lamp: "#fff0cc" },
  evening: { wall: "#8a6484", light: "#b48a9c", dark: "#634668", line: "#412d50", seat: "#3b7d74", seatLit: "#62a08c", seatDark: "#285a5a", floor: "#54395c", metal: "#d8b8bc", lamp: "#ffe6bc" },
  morning: { wall: "#a5a8c2", light: "#c8cadc", dark: "#7f83a4", line: "#585c82", seat: "#4b9486", seatLit: "#6fb3a0", seatDark: "#37736c", floor: "#747894", metal: "#e4e6f0", lamp: "#fff8e6" },
  noon:    { wall: "#b3c0cf", light: "#d6dfe8", dark: "#8b9cb0", line: "#5d7089", seat: "#4b9a8a", seatLit: "#74bba6", seatDark: "#387a70", floor: "#7f8fa3", metal: "#eef3f7", lamp: "#ffffff" },
};

// 道具は scene.js から受け取り、街と同じ描き方にそろえる
export function createTrain({ g, W, H, layer, seeded, LIGHTS, drawRoof, drawTowers }) {
  const rnd = seeded(4649), int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const makeRow = ([w0, w1], [t0, t1], [ww, wh], [sx, sy], roofs) => {
    const row = [];
    for (let x = 0; x < LEN;) {
      let w = int(w0, w1);
      if (LEN - x - w < w0) w = LEN - x;
      const top = int(t0, t1), lively = .2 + rnd() * .55, wins = [];
      const cols = Math.floor((w - 4 + sx - ww) / sx), left = x + ((w - (cols * sx - (sx - ww))) >> 1);
      for (let y = top + 4; y < 192; y += sy) for (let c = 0; c < cols; c++)
        wins.push([left + c * sx, y, ww, wh, rnd() / lively, LIGHTS[int(0, LIGHTS.length - 1)]]);
      row.push({ x, w, top, wins, roof: roofs ? int(0, 5) : 0 });
      x += w;
    }
    return row;
  };
  const rows = [
    { list: makeRow([14, 30], [128, 150], [1, 1], [4, 5]), color: "far", glow: .5, rim: .25, speed: 3, towers: true },
    { list: makeRow([20, 38], [140, 166], [2, 2], [5, 5], true), color: "mid", glow: .8, rim: .5, speed: 11 },
    { list: makeRow([30, 56], [156, 180], [3, 3], [7, 7], true), color: "near", glow: 1, rim: .7, speed: 34 },
  ];
  function drawRow(row, look, snowy) {
    const c = layer(LEN, H), p = c.getContext("2d");
    if (row.towers) drawTowers(p, look);
    for (const b of row.list) {
      drawRoof(p, b, look[row.color]);
      p.fillStyle = look[row.color]; p.fillRect(b.x, b.top, b.w, H - b.top);
      p.globalAlpha = row.rim; p.fillStyle = look.rim; p.fillRect(b.x, b.top, b.w, 1); p.fillRect(b.x, b.top, 1, H - b.top);
      for (const [x, y, w, h, on, color] of b.wins) {
        const lit = on < look.lit;
        p.globalAlpha = lit ? row.glow : row.rim * .35; p.fillStyle = lit ? color : look.rim; p.fillRect(x, y, w, h);
      }
      p.globalAlpha = 1;
      if (snowy) { p.fillStyle = look.snow; p.fillRect(b.x, b.top - 1, b.w, 2); }
    }
    return c;
  }
  const cache = {};
  const rowArt = (phase, look, i, snowy) => cache[phase + i + snowy] ||= drawRow(rows[i], look, snowy);

  function paintOutside(phase, look, cover, t) {
    rows.forEach((row, i) => {
      const x = -Math.floor((t * row.speed) % LEN);
      const put = (c) => { g.drawImage(c, x, 0); if (x + LEN < W) g.drawImage(c, x + LEN, 0); };
      put(rowArt(phase, look, i, false));
      if (cover) { g.globalAlpha = cover; put(rowArt(phase, look, i, true)); g.globalAlpha = 1; }
    });
    // 線路ぎわの架線柱と電線
    const x = Math.round(W + 20 - (t * 150) % 1300);
    g.fillStyle = look.near; g.fillRect(x, 20, 5, 180); g.fillRect(x - 14, 46, 34, 2);
    g.globalAlpha = .55; g.fillRect(0, 48 + Math.round(Math.sin(t * .8) * 2), W, 1); g.globalAlpha = 1;
  }

  // ── 車内。窓のところだけ透明にした1枚の絵 ─────────────
  function drawCabin(k, night) {
    const c = layer(W, H), p = c.getContext("2d");
    const box = (color, x, y, w, h) => { p.fillStyle = color; p.fillRect(x, y, w, h); };
    box(k.wall, 0, 0, W, H);
    // 天井と蛍光灯
    box(k.dark, 0, 0, W, 7); box(k.line, 0, 7, W, 1); box(k.light, 0, 8, W, 1);
    for (let x = 14; x < W; x += 120) { box(k.lamp, x, 2, 92, 3); box(k.metal, x - 2, 2, 2, 3); box(k.metal, x + 92, 2, 2, 3); }
    // ドア
    box(k.line, 364, 58, 116, FLOOR - 58);
    for (const x of [368, 424]) {
      box(k.light, x, 60, 54, FLOOR - 60); box(k.wall, x + 2, 62, 52, FLOOR - 62);
      box(k.dark, x + 4, 200, 46, 1); box(k.light, x + 4, 201, 46, 1);
    }
    box(k.line, 422, 60, 2, FLOOR - 60);
    box("#e8c65a", 419, 200, 2, 30); box("#e8c65a", 425, 200, 2, 30);
    // 座席。背もたれ・座面・足元のヒーター
    box(k.line, 6, SEAT - 1, SEAT_END - 6, FLOOR - SEAT + 1);
    box(k.seat, 7, SEAT, SEAT_END - 8, 28); box(k.seatLit, 7, SEAT, SEAT_END - 8, 2);
    for (let x = 7, i = 0; x < SEAT_END - 1; x += 43, i++) {
      if (i) box(k.seatDark, x, SEAT + 1, 1, 34);
      for (let y = SEAT + 6; y < SEAT + 25; y += 5) for (let d = 5 + (y % 2) * 4; d < 40; d += 8) if (x + d < SEAT_END - 3) box(k.seatDark, x + d, y, 2, 1);
    }
    box(k.seatDark, 7, SEAT + 26, SEAT_END - 8, 2);
    box(k.seatLit, 5, SEAT + 28, SEAT_END - 4, 3); box(k.seat, 5, SEAT + 31, SEAT_END - 4, 5);
    box(k.line, 7, SEAT + 36, SEAT_END - 8, FLOOR - SEAT - 36);
    // 床
    box(k.floor, 0, FLOOR, W, H - FLOOR); box(k.dark, 0, FLOOR, W, 1);
    p.globalAlpha = .35; box(k.light, 0, FLOOR + 10, W, 1);
    for (let x = 14; x < W; x += 120) box(k.lamp, x + 8, FLOOR + 5, 76, 2); // 蛍光灯の映りこみ
    p.globalAlpha = 1;
    // 窓。枠を描いてから、ガラスの部分を抜く
    for (const [x, y, w, h] of PANES) {
      box(k.line, x - 4, y - 4, w + 8, h + 8); box(k.metal, x - 3, y - 3, w + 6, h + 6); box(k.dark, x - 1, y - 1, w + 2, h + 2);
      p.clearRect(x, y, w, h);
      p.fillStyle = "#fff"; p.globalAlpha = night ? .05 : .1; // ガラスの光
      for (let i = 0; i < h; i++) {
        const gx = x + Math.round(w * .62 - i * .5);
        for (const [a, b] of [[gx, 12], [gx + 17, 4]]) { const l = Math.max(x, a), r = Math.min(x + w, a + b); if (r > l) p.fillRect(l, y + i, r - l, 1); }
      }
      p.globalAlpha = 1;
      for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) box(k.dark, cx, cy, 1, 1);
    }
    box(k.light, 10, 181, 342, 2); box(k.dark, 10, 183, 342, 1); // 窓台
    // ドア横の仕切りと手すり
    box(k.line, 353, 150, 7, FLOOR - 150); box(k.light, 354, 151, 5, FLOOR - 151);
    box(k.metal, 356, 8, 2, FLOOR - 8); box("#fff", 356, 8, 1, FLOOR - 8);
    return c;
  }
  const cabins = {};

  function paintCat(t, night) { // 窓台にすわって外を見る、うしろ姿の猫
    const x = 300, y = 181, fur = night ? "#6f66a0" : "#3a3456", edge = night ? "#a79fd6" : "#6d6496";
    const look = t % 17 > 13 ? 1 : 0; // ときどき首をかしげる
    g.fillStyle = fur;
    g.fillRect(x + 1, y - 12, 14, 12); g.fillRect(x, y - 8, 16, 8); g.fillRect(x + 3, y - 15, 10, 4);
    const hx = x + 2 + look;
    g.fillRect(hx, y - 24, 12, 10); g.fillRect(hx + 1, y - 25, 10, 1);
    const ear = t % 7 < .25 ? 1 : 0;
    g.fillRect(hx, y - 27 + ear, 3, 4); g.fillRect(hx, y - 28 + ear, 1, 1); g.fillRect(hx + 9, y - 27, 3, 4); g.fillRect(hx + 11, y - 28, 1, 1);
    g.fillStyle = edge; g.fillRect(hx + 1, y - 25, 10, 1); g.fillRect(x, y - 8, 1, 7); g.fillRect(x + 15, y - 8, 1, 7);
    g.fillStyle = "#e0604f"; g.fillRect(x + 3, y - 14, 10, 1); // 首輪
    g.fillStyle = fur; // 窓台からたれたしっぽ
    for (let i = 0; i < 17; i++) g.fillRect(x + 11 + Math.round(Math.sin(t * 1.3 - i * .16) * i * .22), y - 2 + i, 3, 1);
  }
  function paintStraps(k, t) { // つり革。電車の揺れで傾く
    g.fillStyle = k.metal; g.fillRect(0, 14, 356, 1);
    for (let i = 0; i < 11; i++) {
      const x = 20 + i * 32, lean = Math.sin(t * 1.7 + i * .35) * 1.6 + Math.sin(t * .6) * 1.2;
      const at = (n) => x + Math.round(lean * n / 14);
      g.fillStyle = k.line; for (let n = 0; n < 16; n++) g.fillRect(at(n * .75), 15 + n, 2, 1);
      const r = at(12);
      g.fillStyle = "#f4f1ff"; g.fillRect(r - 2, 31, 6, 1); g.fillRect(r - 3, 32, 1, 5); g.fillRect(r + 4, 32, 1, 5); g.fillRect(r - 2, 37, 6, 1);
    }
  }
  function paintCabin(phase, look, air, t) {
    const k = CABIN[phase], night = look.lit > .5, alpha = g.globalAlpha;
    if (air.rain > .05) { // ガラスを斜めに流れる雨粒
      g.fillStyle = "#dfe6ff"; g.globalAlpha = alpha * .4;
      for (let i = 0; i < 70 * Math.min(1, air.rain + .3); i++) {
        const v = (t * (.25 + (i % 5) * .08) + i * .37) % 1;
        g.fillRect(Math.round((i * 97) % (W + 60) + 30 - v * 60), Math.round(24 + ((i * 53) % 130) + v * 36), 2, 1);
      }
      g.globalAlpha = alpha;
    }
    g.drawImage(cabins[phase] ||= drawCabin(k, night), 0, 0);
    if (!night && air.gloom < .4) { // 窓から座席と床にさす日ざし
      g.fillStyle = look.disc; g.globalAlpha = alpha * .16 * (1 - air.gloom);
      for (const [x, , w] of PANES.slice(0, 2)) for (let y = SEAT; y < H; y++) g.fillRect(x - 6 - ((y - SEAT) >> 1), y, w - 20, 1);
      g.globalAlpha = alpha;
    }
    paintCat(t, night);
    paintStraps(k, t);
  }
  return { paintOutside, paintCabin };
}
