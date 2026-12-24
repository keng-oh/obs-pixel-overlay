// 下の段。「今やっていること」と「お知らせ」
import { $, C, setText } from './util.js';
import { state, on } from './state.js';
import { content } from './content.js';

function showNow() {
  if (state.mode === 'break' || state.mode === 'standby') return; // 枠ごと隠れる
  setText($('now-text'), content[state.mode][0] || '');
}

let noticeText = '';
function showNotice(text) {
  const el = $('notice-text');
  const changed = text !== noticeText;
  noticeText = text;
  $('notice').classList.toggle('empty', !text);
  if (!changed) return;
  el.classList.add('out');
  setTimeout(() => {
    el.textContent = noticeText;
    el.classList.remove('out');
  }, 850);
}
function nextNotice() {
  const items = content.notices;
  showNotice(items[(items.indexOf(noticeText) + 1) % items.length] || '');
}
function refreshNotice() {
  // 表示中の文が消されたり直されたりしたら、待たずに差し替える
  if (!content.notices.includes(noticeText)) nextNotice();
}

export function startBottom() {
  on('mode', showNow);
  on('content', () => {
    showNow();
    refreshNotice();
  });
  setInterval(nextNotice, Math.max(4, C.notices.intervalSec) * 1000);
}
