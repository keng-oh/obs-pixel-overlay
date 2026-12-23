// どの部品からも使う小物
export const C = window.OVERLAY_CONFIG;
export const $ = (id) => document.getElementById(id);

export const log = (...args) => {
  if (C.debug) console.log('[overlay]', ...args);
};
export const pad = (n) => String(n).padStart(2, '0');
// 数字の幅が違うフォントでも、毎秒の更新で揺れないように1文字ずつ固定幅で並べる
export const setDigits = (el, text) => {
  if (el.textContent === text) return;
  el.replaceChildren(
    ...Array.from(text, (ch) => {
      const b = document.createElement('b');
      if (ch === ':') b.className = 'colon';
      b.textContent = ch;
      return b;
    }),
  );
};
export const setText = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};

// localStorage は環境によって例外を投げるため、失敗しても動くようにする
export const store = {
  get(key) {
    try {
      return Number(localStorage.getItem('overlay.' + key)) || 0;
    } catch {
      return 0;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('overlay.' + key, String(value));
    } catch {
      /* 保存なしで続行 */
    }
  },
  del(key) {
    try {
      localStorage.removeItem('overlay.' + key);
    } catch {
      /* 同上 */
    }
  },
};
