// モード（ゲーム・作業・休憩・待機）
import { $, log } from './util.js';
import { state, emit } from './state.js';

export const MODES = ['game', 'work', 'break', 'standby'];
// style.css の --accent と同じ
export const ACCENTS = {
  game: '#ff9dbb',
  work: '#7fd6ee',
  break: '#ffcb8c',
  standby: '#a4ec86',
};

export function setMode(next) {
  if (!MODES.includes(next) || next === state.mode) return;
  state.mode = next;
  $('stage').dataset.mode = next;
  emit('mode');
  log('mode:', next);
}
