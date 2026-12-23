// 最下行のシーン一覧と、シーン名に応じたモードの切り替え
import { $, log } from './util.js';
import { state, on } from './state.js';
import { setMode } from './mode.js';
import { content } from './content.js';

let obsNames = null; // OBSのシーン一覧。届くまで、または届かないときは content.yml の名前を出す
let obsScene = null; // OBSで今選ばれているシーン

export function visibleScenes() {
  const names = obsNames || Object.keys(content.scenes);
  return names.filter((name) => !content.hideScenes.includes(name));
}
function renderScenes() {
  const names = visibleScenes();
  // OBSから届くまでは、今のモードに対応するシーンを光らせておく
  const current =
    obsScene ?? names.find((name) => content.scenes[name] === state.mode);
  const box = $('tabs');
  box.replaceChildren(
    ...names.map((name) => {
      const tab = document.createElement('span');
      tab.className = 'tab';
      tab.classList.toggle('on', name === current);
      tab.textContent = name;
      return tab;
    }),
  );
  // 入りきらないときは、現在のシーンが見える位置までずらす
  const active = box.querySelector('.on');
  if (active)
    box.scrollLeft =
      active.offsetLeft + active.offsetWidth / 2 - box.clientWidth / 2;
}
function followScene() {
  if (obsScene !== null && Object.hasOwn(content.scenes, obsScene))
    setMode(content.scenes[obsScene]);
  renderScenes();
}

export function setSceneNames(names) {
  obsNames = names;
  renderScenes();
}
export function applyScene(scene) {
  if (typeof scene?.name !== 'string') return;
  obsScene = scene.name;
  followScene();
  log('シーン:', obsScene);
}
export function startScenes() {
  on('content', followScene); // 対応を書き換えたら、今のシーンにもすぐ反映する
}
