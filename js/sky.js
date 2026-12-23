// 時間帯と、太陽・月の位置、月の満ち欠け
import { C } from './util.js';
import { state, emit } from './state.js';

export const PHASES = ['morning', 'noon', 'evening', 'night'];
function phaseAt(date) {
  if (C.time.force) return C.time.force;
  const h = date.getHours();
  const list = PHASES
    .map((name) => ({ name, from: C.time[name] }))
    .sort((a, b) => a.from - b.from);
  // どの開始時刻よりも前なら、前日から続く最後の時間帯
  return (list.filter((p) => p.from <= h).pop() || list[list.length - 1])
    .name;
}
export function updatePhase(date) {
  const next = phaseAt(date);
  if (next === state.phase) return;
  state.phase = next;
  emit('phase');
}
// 太陽と月の位置。昇ってから沈むまでを 0〜1 で返す
export function discAt(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  const T = C.time;
  const p =
    state.phase === 'night'
      ? ((h - T.night + 24) % 24) / ((T.morning - T.night + 24) % 24 || 1)
      : (h - T.morning) / (T.night - T.morning || 1);
  return Math.min(1, Math.max(0, p));
}

// 月の満ち欠け。0＝新月、0.25＝上弦、0.5＝満月、0.75＝下弦。2000年1月6日の新月から平均周期で数える
export function moonAt(ms) {
  const days = (ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return (((days / 29.530588853) % 1) + 1) % 1;
}
