// config.js の debug が true のときだけ使うキー操作
import { C } from './util.js';
import { state } from './state.js';
import { PHASES, updatePhase } from './sky.js';
import { WEATHER, currentWeather, showWeather } from './weather.js';
import { applyScene, visibleScenes } from './scenes.js';
import { addComment } from './side.js';

const comments = [
  ['よるのひと', 'こんばんは！', '#0000FF'],
  ['sample_fan', 'その設定、あとで真似してみます', '#FF69B4'],
  ['tanuki', '<b>タグ</b>はそのまま文字で出ます', ''],
  [
    'long_text_user',
    '長めのコメントがきたときの折り返しを確認するための文章です。スマホでも読めますか？',
    '#1E90FF',
  ],
];

export let moonForce = null; // Mキーで選んだ月の形。null なら実際の月

function onKey(e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key >= '1' && key <= '9') applyScene({ name: visibleScenes()[key - 1] });
  if (key === 'c') {
    const [name, text, color] = comments[0];
    comments.push(comments.shift()); // 次は別のコメント
    addComment({ name, text, color });
  }
  if (key === 't') {
    C.time.force = PHASES[(PHASES.indexOf(state.phase) + 1) % PHASES.length];
    updatePhase(new Date());
  }
  if (key === 'w') {
    const next = WEATHER.indexOf(currentWeather().kind) + 1;
    C.weather.force = WEATHER[next % WEATHER.length];
    showWeather();
  }
  if (key === 'm') moonForce = ((moonForce ?? 0) + 0.125) % 1;
}

export function startDebug() {
  if (C.debug) window.addEventListener('keydown', onKey);
}
