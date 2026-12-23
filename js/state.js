// 部品どうしで共有する状態と、変化を知らせる合図
// 合図は 'mode'（モード）/ 'phase'（時間帯）/ 'content'（content.yml）の3つ
export const state = { mode: null, phase: null };

const listeners = {};
export function on(name, listener) {
  (listeners[name] ||= []).push(listener);
}
export function emit(name) {
  for (const listener of listeners[name] || []) listener();
}
