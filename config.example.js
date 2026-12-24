// 配信背景の設定。ふだん書き換える文章やシーンの対応は content.yml にある。
// このファイルを変更したら、OBSのブラウザソースで「現在のページのキャッシュを更新」を押す。
window.OVERLAY_CONFIG = {
  // true にするとキー操作が有効になる
  // T：時間帯 / W：天気 / M：月の形 を順に切り替え
  // 1〜9：最下行のシーンを選ぶ / C：ダミーコメント
  debug: false,

  // ── モード ────────────────────────────────
  // 開いた直後のモード。"game" / "work" / "break" / "standby"。そのあとはOBSのシーンに合わせて変わる
  defaultMode: 'game',

  // ── 時間帯 ────────────────────────────────
  // 各時間帯が始まる時（0〜23）。force に "morning" / "noon" / "evening" / "night" で固定
  time: {
    morning: 5,
    noon: 10,
    evening: 16,
    night: 19,
    force: null,
  },

  // ── 天気 ─────────────────────────────────
  // 15分ごとに Open-Meteo から取得する（登録・キー不要、非商用のみ無料）。
  // 利用条件により、配信の概要欄などに「Weather data by Open-Meteo.com」と書くこと。
  // 注意：自宅の近くを指定すると、住んでいる地域が推測される
  weather: {
    enabled: true,
    place: '東京', // 画面に出す地点名。地点を変えるときは、下の緯度・経度も一緒に変える
    latitude: 35.68, // 東京
    longitude: 139.77,
    showText: true, // 時計の下に天気のアイコン・地点名・気温を出す
    // "clear" / "partly" / "cloudy" / "fog" / "rain" / "snow" / "thunder" で固定
    force: null,
  },

  // ── お知らせ ──────────────────────────────
  notices: {
    intervalSec: 15, // 1件を出す秒数
  },

  // ── 背景の動き ────────────────────────────
  particles: {
    count: 45, // 光の粒の数。0 で出さない
    fps: 12, // 背景のコマ数。1〜30。低いほど軽く、ドット絵らしく動く
  },

  // ── Twitch（匿名・読み取り専用）─────────────────
  twitch: {
    channel: '', // 例: twitch.tv/abc なら "abc"。空なら接続しない
    showInfo: true, // 最下行に配信のカテゴリーとタイトルを出す。取得のため、チャンネル名を decapi.me に送る
    infoIntervalMin: 10, // カテゴリーとタイトルを取り直す間隔（分）。1以上
    hideAfterSec: 120, // 最後のコメントからこの秒数で欄を隠す
    maxLength: 120, // これより長いコメントは省略する
    ignoreCommands: true, // "!" で始まるコメントを出さない
    ignoreUsers: ['nightbot', 'streamelements', 'streamlabs', 'moobot'],
  },

  // ── クレジット ────────────────────────────
  credits: {
    intervalMin: 5, // 使っているサービスや素材の名前を、最下行に出す間隔（分）。0 で出さない
  },
};
