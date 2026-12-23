// 右下の欄。コメントがあればチャット、なければ作業リストか一言を出す
import { $, C, setText } from './util.js';
import { state, on } from './state.js';
import { content } from './content.js';

let lastCommentAt = 0;
function updateSideTitle() {
  setText(
    $('side-title'),
    lastCommentAt
      ? 'チャット'
      : todoItems().length
        ? '作業リスト'
        : content.idleTitle,
  );
}
function todoItems() {
  return state.mode === 'work' ? content.todo.slice(0, 4) : [];
}
function renderTodo() {
  const todo = todoItems();
  $('todo').replaceChildren(
    ...todo.map((line) => {
      const [, mark, text] = /^(済[\s　]+)?(.*)$/.exec(line);
      const li = document.createElement('li');
      li.className = mark ? 'done' : '';
      li.textContent = text;
      return li;
    }),
  );
  $('idle-text').hidden = todo.length > 0;
  updateSideTitle();
  layoutSide();
}
function showIdleText() {
  setText($('idle-text'), content.idleText[state.phase] || '');
}
// 欄の高さを中身に合わせる
function layoutSide() {
  const body = lastCommentAt ? $('chat') : $('idle');
  $('side').style.height = 40 + body.offsetHeight + 14 + 'px';
}
function hideChat() {
  lastCommentAt = 0;
  $('side').classList.remove('has-chat');
  updateSideTitle();
  layoutSide();
  setTimeout(() => {
    if (!lastCommentAt) $('chat').replaceChildren();
  }, 1300);
}
function readableColor(hex) {
  // 暗い名前色を、濃紺の上で読める明るさまで上げる
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#a9c8ff';
  let rgb = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  const lum = (c) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  for (let i = 0; i < 12 && lum(rgb) < 165; i++)
    rgb = rgb.map((v) => Math.round(v + (255 - v) * 0.15));
  return `rgb(${rgb.join(',')})`;
}
function clip(text, max) {
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join('') + '…' : text;
}
export function addComment({ name, text, color, id = '', login = '' }) {
  const box = $('chat');
  if (!lastCommentAt) box.replaceChildren();
  const row = document.createElement('div');
  row.className = 'comment';
  row.dataset.id = id;
  row.dataset.login = login;
  const b = document.createElement('b');
  b.style.color = readableColor(color);
  b.textContent = name;
  const span = document.createElement('span');
  span.textContent = clip(text, C.twitch.maxLength);
  row.append(b, span);
  box.append(row);
  while (box.children.length > 1 && box.scrollHeight > box.clientHeight)
    box.firstElementChild.remove();
  lastCommentAt = Date.now();
  $('side').classList.add('has-chat');
  updateSideTitle();
  layoutSide();
}
export function removeComments(match) {
  // モデレーターが消したコメントは画面からも消す
  for (const row of [...$('chat').children])
    if (match(row.dataset)) row.remove();
  if (lastCommentAt && !$('chat').children.length) hideChat();
  else layoutSide();
}

export function hideOldComments() {
  if (lastCommentAt && Date.now() - lastCommentAt > C.twitch.hideAfterSec * 1000)
    hideChat();
}

export function startSide() {
  on('mode', renderTodo);
  on('content', () => {
    showIdleText();
    renderTodo();
  });
  on('phase', () => {
    showIdleText();
    layoutSide();
  });
  document.fonts.ready.then(layoutSide);
}
