// 最下行の配信タイトルとカテゴリー。ログイン不要の公開サービス DecAPI から取得する
import { $, C, log, setText } from './util.js';

// 取得の間隔（分）。config.js に無いときは10分、短くしても1分まで
const minutes = Math.max(1, Number(C.twitch.infoIntervalMin) || 10);

async function ask(kind, channel) {
  const res = await fetch(`https://decapi.me/twitch/${kind}/${channel}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  const text = (await res.text()).trim();
  // 失敗の知らせも、ふつうの文章として返ってくることがある
  if (!res.ok || /^(User not found|\[?Error\b)/i.test(text))
    throw new Error(`HTTP ${res.status} ${text.slice(0, 80)}`);
  return text;
}
async function update(channel) {
  try {
    const [game, title] = await Promise.all([
      ask('game', channel),
      ask('title', channel),
    ]);
    setText($('stream-game'), game);
    setText($('stream-title'), title);
  } catch (e) {
    log('配信情報を取得できない。前の表示のまま続ける:', e.message);
  }
}
export function startStreamInfo(channel) {
  update(channel);
  setInterval(update, minutes * 60000, channel);
}
