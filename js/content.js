// 画面の文章（content.yml）の読み込み
import { log } from './util.js';
import { emit } from './state.js';

const MODE_NAMES = { ゲーム: 'game', 作業: 'work', 休憩: 'break', 待機: 'standby' };
const PHASE_NAMES = { morning: '朝', noon: '昼', evening: '夕方', night: '夜' };

export let content = parseContent('');
let contentSource = null;
function parseContent(source) {
  // FAILSAFE_SCHEMA：数字や日付も、書いたとおりの文字として読む
  const data = jsyaml.load(source, { schema: jsyaml.FAILSAFE_SCHEMA }) || {};
  // 「- 予定: 23時まで」は YAML では項目名と値に分かれるので、元の文に戻す
  const text = (v) =>
    v && typeof v === 'object'
      ? Object.entries(v)
          .map(([k, x]) => `${k}: ${text(x)}`)
          .join(' ')
      : String(v ?? '').trim();
  const list = (v) => (Array.isArray(v) ? v : [v]).map(text).filter(Boolean);
  const map = (v) => (v && typeof v === 'object' ? v : {});
  const idle = map(data['コメント待ち']);
  const scenes = {};
  for (const [name, kind] of Object.entries(map(data['シーン']))) {
    if (Object.hasOwn(MODE_NAMES, text(kind)))
      scenes[name] = MODE_NAMES[text(kind)];
    else console.warn('[overlay] content.yml のシーンの種類が不明:', name, kind);
  }
  const now = data['今やっていること'];
  const nowFor = (name) =>
    list(now && typeof now === 'object' ? now[name] : now); // モードで分けずに1つだけ書いてもよい
  return {
    game: nowFor('ゲーム'),
    work: nowFor('作業'),
    todo: list(data['作業リスト']),
    notices: list(data['お知らせ']),
    idleTitle: text(idle['見出し']),
    idleText: Object.fromEntries(
      Object.entries(PHASE_NAMES).map(([id, name]) => [id, text(idle[name])]),
    ),
    scenes, // OBSのシーン名 → モード
    hideScenes: list(data['一覧に出さないシーン']),
  };
}

// 読み込んで反映する。書きかけで壊れているときは、前の文章のまま続ける
export async function loadContent() {
  try {
    const res = await fetch('content.yml?' + Date.now(), {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const source = await res.text();
    if (source === contentSource) return;
    content = parseContent(source);
    contentSource = source;
    log('content.yml を反映');
  } catch (e) {
    console.warn(
      '[overlay] content.yml を読み込めません。前の文章のまま続けます:',
      e.message,
    );
    if (contentSource !== null) return;
    // 一度も読めていないときだけ、画面で知らせる
    content.notices = [
      e.mark
        ? `content.yml の${e.mark.line + 1}行目あたりを確認してください`
        : 'content.yml を読めません。見本をコピーして作ってください',
    ];
  }
  emit('content');
}
