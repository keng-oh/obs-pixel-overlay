// 天気のアイコン（9×8ドット）。y＝太陽、w＝雲・月・雪、s＝雲の影、b＝雨
const ICONS = {
  sun: [
    '....y....',
    '.y.....y.',
    '...yyy...',
    '..yyyyy..',
    'y.yyyyy.y',
    '..yyyyy..',
    '...yyy...',
    '.y..y..y.',
  ],
  moon: [
    '...www...',
    '..www....',
    '.www.....',
    '.www.....',
    '.wwww...w',
    '..wwwwww.',
    '...wwww..',
    '.........',
  ],
  partly: [
    '.....yyy.',
    '....yyyyy',
    '..wwwyyyy',
    '.wwwwwyyy',
    'wwwwwwwy.',
    'wwwwwwww.',
    '.ssssss..',
    '.........',
  ],
  partlyN: [
    '.....ww..',
    '....ww...',
    '..wwwww.w',
    '.wwwwwww.',
    'wwwwwwww.',
    'wwwwwwww.',
    '.ssssss..',
    '.........',
  ],
  cloudy: [
    '.........',
    '...www...',
    '..wwwwww.',
    '.wwwwwwww',
    'wwwwwwwww',
    'wwwwwwwww',
    '.sssssss.',
    '.........',
  ],
  fog: [
    '.........',
    '.wwwwww..',
    '.........',
    'wwwwwwwww',
    '.........',
    '..sssssss',
    '.........',
    '.wwwww...',
  ],
  rain: [
    '...www...',
    '.wwwwwww.',
    'wwwwwwwww',
    '.sssssss.',
    '.........',
    '.b..b..b.',
    'b..b..b..',
    '.........',
  ],
  snow: [
    '...www...',
    '.wwwwwww.',
    'wwwwwwwww',
    '.sssssss.',
    '.........',
    '.w..w..w.',
    '.........',
    '...w..w..',
  ],
  thunder: [
    '...www...',
    '.wwwwwww.',
    'wwwwwwwww',
    '.sssyyss.',
    '...yy....',
    '...yyy...',
    '....yy...',
    '....y....',
  ],
};
const ICON_COLORS = {
  y: '#ffd98f',
  w: '#eceaff',
  s: '#8c8ec4',
  b: '#7fc4ee',
};

export function drawWeatherIcon(canvas, name) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, 9, 8);
  ICONS[name].forEach((line, y) =>
    [...line].forEach((ch, x) => {
      if (ch !== '.') {
        g.fillStyle = ICON_COLORS[ch];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
}
