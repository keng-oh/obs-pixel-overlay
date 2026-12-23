// 右上の時計・日付・配信の経過時間
import { $, pad, setDigits, setText, store } from './util.js';

// ── 文字セルの数字（3×5マス）──────────────────────
const GLYPHS = {
  0: '111101101101111',
  1: '010110010010111',
  2: '111001111100111',
  3: '111001111001111',
  4: '101101111001001',
  5: '111100111001111',
  6: '111100111101111',
  7: '111001001001001',
  8: '111101111101111',
  9: '111101111001111',
};
const CELL = 21;
function drawDigits(svg, text) {
  if (svg.dataset.text === text) return;
  svg.dataset.text = text;
  let d = '',
    x = 0;
  const cell = (cx, cy) => {
    d += `M${cx * CELL} ${cy * CELL}h21v21h-21z`;
  };
  for (const ch of text) {
    if (ch === ':') {
      cell(x, 1);
      cell(x, 3);
      x += 2;
      continue;
    }
    [...GLYPHS[ch]].forEach((on, i) => {
      if (on === '1') cell(x + (i % 3), Math.floor(i / 3));
    });
    x += 4;
  }
  svg.firstElementChild.setAttribute('d', d);
}

// ── 配信の経過時間 ─────────────────────────────
let streamStart = window.obsstudio ? 0 : Date.now(); // OBS外では、ページを開いてからの時間を出す
export function startStream() {
  streamStart = Date.now();
  store.set('streamStart', streamStart);
  showClock();
}
// 配信中にページを再読み込みしたときは、保存した開始時刻から続ける
export function resumeStream() {
  if (streamStart) return;
  streamStart = store.get('streamStart') || Date.now();
  store.set('streamStart', streamStart);
  showClock();
}
export function stopStream() {
  streamStart = 0;
  store.del('streamStart');
  showClock();
}

export function showClock() {
  const now = Date.now();
  const d = new Date(now);
  $('elapsed').classList.toggle('live', Boolean(streamStart));
  drawDigits(
    $('clock-digits'),
    pad(d.getHours()) + ':' + pad(d.getMinutes()),
  );
  setText($('date'), `${d.getMonth() + 1}月${d.getDate()}日`);
  setText($('weekday'), '日月火水木金土'[d.getDay()] + '曜日');
  if (streamStart) {
    const s = Math.max(0, Math.floor((now - streamStart) / 1000));
    setText($('elapsed-label'), '配信中');
    setDigits(
      $('elapsed-time'),
      `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`,
    );
  } else {
    setText($('elapsed-label'), '配信準備中');
    setText($('elapsed-time'), '');
  }
}
