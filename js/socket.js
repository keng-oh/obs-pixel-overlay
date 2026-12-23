import { log } from './util.js';

// 再接続つきWebSocket
// 切断のたびに待ち時間を 1, 2, 4 … 最大60秒へ延ばす。10秒以上つながったら戻す
export function connectForever({ label, url, onOpen, onMessage, keepAlive }) {
  let attempt = 0;
  const open = () => {
    let ws,
      finished = false,
      openedAt = 0,
      heardAt = Date.now(),
      timer = 0;
    const finish = (why) => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      if (ws) {
        try {
          ws.close();
        } catch {
          /* すでに閉じている */
        }
      }
      if (openedAt && Date.now() - openedAt > 10000) attempt = 0;
      const wait =
        Math.min(60000, 1000 * 2 ** Math.min(attempt++, 6)) *
        (0.8 + Math.random() * 0.4);
      log(`${label}: ${why}。${Math.round(wait / 1000)}秒後に再接続`);
      setTimeout(open, wait);
    };
    try {
      ws = new WebSocket(url);
    } catch (e) {
      finish(e.message);
      return;
    }
    ws.onopen = () => {
      openedAt = heardAt = Date.now();
      log(label + ': 接続');
      if (onOpen) onOpen(ws);
    };
    ws.onmessage = (e) => {
      if (finished) return;
      heardAt = Date.now();
      try {
        onMessage(e.data, ws, finish);
      } catch (err) {
        log(label + ': 受信エラー', err);
      }
    };
    ws.onclose = () => finish('切断');
    if (keepAlive) {
      // 回線が無言で切れると onclose が来ないことがあるので、こちらから確かめる
      timer = setInterval(() => {
        if (Date.now() - heardAt > 130000) finish('応答なし');
        else if (ws.readyState === WebSocket.OPEN) ws.send(keepAlive);
      }, 60000);
    }
  };
  open();
}
