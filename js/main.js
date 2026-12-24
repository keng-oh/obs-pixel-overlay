// 起動。各部品を順に動かし、1秒ごとに時計などを更新する
import { $, C } from './util.js';
import { state } from './state.js';
import { ACCENTS, MODES, setMode } from './mode.js';
import { discAt, moonAt, updatePhase } from './sky.js';
import { currentWeather, startWeather } from './weather.js';
import { showClock } from './clock.js';
import { startScenes } from './scenes.js';
import { startObs } from './obs.js';
import { hideOldComments, startSide } from './side.js';
import { startBottom } from './bottom.js';
import { loadContent } from './content.js';
import { connectTwitch } from './twitch.js';
import { startCredits } from './credits.js';
import { createScene } from './scene.js';
import { moonForce, startDebug } from './debug.js';

const within = (value, min, max) =>
  Math.min(max, Math.max(min, Math.floor(value) || 0));

function everySecond() {
  showClock();
  updatePhase(new Date());
  hideOldComments();
  setTimeout(everySecond, 1000 - (Date.now() % 1000) + 5);
}

startSide();
startBottom();
startWeather();
setMode(MODES.includes(C.defaultMode) ? C.defaultMode : 'work');
startScenes();
startObs();
everySecond();
loadContent();
setInterval(loadContent, 30000);
createScene({
  canvas: $('scene'),
  fps: within(C.particles.fps, 1, 30),
  count: within(C.particles.count, 0, 300),
  state: () => ({
    phase: state.phase,
    ride: state.mode === 'standby', // 待機中は電車の中
    disc: discAt(new Date()),
    accent: ACCENTS[state.mode],
    weather: currentWeather(),
    moon: moonForce ?? moonAt(Date.now()),
  }),
});
connectTwitch();
startCredits();
startDebug();
