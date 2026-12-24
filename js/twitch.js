// Twitchチャット（匿名・読み取り専用のIRC）
import { $, C, log, setText } from './util.js';
import { connectForever } from './socket.js';
import { addComment, removeComments } from './side.js';
import { startStreamInfo } from './stream-info.js';

const TAG_ESCAPES = { ':': ';', s: ' ', '\\': '\\', r: '\r', n: '\n' };
function parseIrc(line) {
  const tags = {};
  let rest = line;
  if (rest[0] === '@') {
    const end = rest.indexOf(' ');
    for (const pair of rest.slice(1, end).split(';')) {
      const eq = pair.indexOf('=');
      if (eq > 0)
        tags[pair.slice(0, eq)] = pair
          .slice(eq + 1)
          .replace(/\\(.)/g, (_, c) => TAG_ESCAPES[c] ?? c);
    }
    rest = rest.slice(end + 1);
  }
  let prefix = '';
  if (rest[0] === ':') {
    const end = rest.indexOf(' ');
    prefix = rest.slice(1, end);
    rest = rest.slice(end + 1);
  }
  const at = rest.indexOf(' :');
  const text = at < 0 ? '' : rest.slice(at + 2);
  const [command, ...params] = (at < 0 ? rest : rest.slice(0, at)).split(' ');
  return { tags, login: prefix.split('!')[0], command, params, text };
}
function onIrcLine(line, ws, reconnect) {
  if (!line) return;
  const m = parseIrc(line);
  switch (m.command) {
    case 'PING':
      ws.send('PONG :' + m.text);
      break;
    case 'RECONNECT':
      reconnect('サーバーからの再接続要求');
      break;
    case 'CLEARCHAT':
      removeComments((d) => !m.text || d.login === m.text.toLowerCase());
      break;
    case 'CLEARMSG':
      removeComments((d) => d.id === m.tags['target-msg-id']);
      break;
    case 'PRIVMSG': {
      const login = m.login.toLowerCase();
      const text = m.text.replace(/^\u0001ACTION (.*)\u0001$/, '$1').trim();
      if (!text || C.twitch.ignoreUsers.includes(login)) break;
      if (C.twitch.ignoreCommands && text.startsWith('!')) break;
      addComment({
        name: m.tags['display-name'] || login,
        text,
        color: m.tags.color,
        id: m.tags.id,
        login,
      });
      break;
    }
  }
}
const channel = String(C.twitch.channel || '')
  .trim()
  .replace(/^#/, '')
  .toLowerCase();
export function connectTwitch() {
  setText($('channel'), channel && 'twitch.tv/' + channel);
  if (!channel) {
    log('twitch.channel が空のため、チャットには接続しない');
    return;
  }
  if (!/^\w{1,25}$/.test(channel)) {
    console.warn('[overlay] twitch.channel が正しくありません:', channel);
    return;
  }
  if (C.twitch.showInfo !== false) startStreamInfo(channel);
  connectForever({
    label: 'twitch',
    url: 'wss://irc-ws.chat.twitch.tv:443',
    keepAlive: 'PING :overlay',
    onOpen(ws) {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000)));
      ws.send('JOIN #' + channel);
    },
    onMessage(data, ws, reconnect) {
      for (const line of String(data).split('\r\n'))
        onIrcLine(line, ws, reconnect);
    },
  });
}
