// モード（ゲーム・作業・休憩）
import { $, log } from './util.js';
import { state, emit } from './state.js';

export const MODES = ['game', 'work', 'break'];
export const ACCENTS = { game: '#ff9dbb', work: '#7fd6ee', break: '#ffcb8c' }; // style.css の --accent と同じ

export function setMode(next) {
  if (!MODES.includes(next) || next === state.mode) return;
  state.mode = next;
  $('stage').dataset.mode = next;
  emit('mode');
  log('mode:', next);
}
