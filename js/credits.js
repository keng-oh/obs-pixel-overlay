// 使わせてもらっているサービスや素材の名前を、最下行に数分おきに1つずつ出す
import { $, C } from './util.js';

const SHOW_MS = 6000; // 1つを出す時間
const FADE_MS = 600; // style.css の #stream の transition と同じ

function creditList() {
  const { weather, twitch } = C;
  return [
    weather.enabled && ['天気', 'Weather data by Open-Meteo.com'],
    twitch.channel && twitch.showInfo !== false && ['配信情報', 'DecAPI'],
    ['フォント', 'LINE Seed JP'],
    ['ライブラリ', 'js-yaml'],
  ].filter(Boolean);
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 消えている間に中身を入れ替える。credit が null なら配信情報に戻す
async function swap(credit) {
  const box = $('stream');
  box.classList.add('out');
  await wait(FADE_MS);
  box.classList.toggle('credit', Boolean(credit));
  if (credit) {
    $('credit-kind').textContent = credit[0];
    $('credit-name').textContent = credit[1];
  }
  box.classList.remove('out');
}
export async function startCredits() {
  const minutes = Number(C.credits?.intervalMin ?? 5);
  if (!(minutes > 0)) return;
  for (;;) {
    await wait(minutes * 60000);
    for (const credit of creditList()) {
      await swap(credit);
      await wait(SHOW_MS);
    }
    await swap(null);
  }
}
