// OBSとのやりとり。ブラウザソースの「ページ権限」が足りないと値が返らない
import { log } from './util.js';
import { startStream, resumeStream, stopStream } from './clock.js';
import { applyScene, setSceneNames } from './scenes.js';

const obs = window.obsstudio; // OBSの外では undefined

function ask(name, callback) {
  try {
    obs[name](callback);
  } catch (e) {
    log(name + ':', e);
  }
}
function fetchScenes() {
  ask('getScenes', (names) => {
    if (Array.isArray(names)) setSceneNames(names);
    else log('シーン一覧を取得できない。ページ権限を確認');
  });
  ask('getCurrentScene', applyScene);
}

export function startObs() {
  if (!obs) {
    document.documentElement.style.background = '#3a3d55'; // OBS外では、透明の部分に仮の色を敷く
    return;
  }
  window.addEventListener('obsStreamingStarted', startStream);
  window.addEventListener('obsStreamingStopped', stopStream);
  window.addEventListener('obsSceneChanged', (e) => applyScene(e.detail));
  window.addEventListener('obsSceneListChanged', fetchScenes);
  ask('getStatus', (status) => {
    if (!status) return;
    if (status.streaming) resumeStream();
    else stopStream();
  });
  fetchScenes();
}
