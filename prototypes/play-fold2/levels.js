import { unfoldMarks, markM, lineAt } from './fold.js';
const P = (d) => new Path2D(d);
export const SHAPES = {
  moon: { sym: 'round', path: P('M0 -26A26 26 0 1 1 0 26A26 26 0 1 1 0 -26Z') },
  window: { sym: 'mirror', path: P('M-15 22V-8A15 15 0 0 1 15 -8V22Z') },
  star: { sym: 'mirror', path: P('M0 -26L6 -8L25 -8L10 4L16 22L0 11L-16 22L-10 4L-25 -8L-6 -8Z') },
  // 飛ぶ鳥（左右対称。頭が上）
  bird: { sym: 'mirror', path: P('M0 -20C4 -16 5 -10 5 -5C14 -12 25 -10 34 0C24 -3 14 1 6 8L9 20L0 15L-9 20L-6 8C-14 1 -24 -3 -34 0C-25 -10 -14 -12 -5 -5C-5 -10 -4 -16 0 -20Z') },
};
const sky = (x, S, lit, a, b) => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, lit ? a[1] : a[0]); g.addColorStop(1, lit ? b[1] : b[0]); x.fillStyle = g; x.fillRect(0, 0, S, S); };
const hills = (x, S, y, col, seed) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, S); for (let i = 0; i <= S; i += 6) x.lineTo(i, y + 26 * Math.sin(i * .011 + seed) + 11 * Math.sin(i * .031 + seed * 3)); x.lineTo(S, S); x.fill(); };
const pics = {
  lake(x, S, lit) { sky(x, S, lit, ['#1b2b4d', '#38528a'], ['#2c4468', '#5f7fae']); hills(x, 330, 285, lit ? '#1c2b4c' : '#121d35', 1); x.fillStyle = lit ? '#2f4a7a' : '#1a2b4a'; x.fillRect(0, 330, S, S); x.strokeStyle = lit ? '#7f9ccb66' : '#6f8cbb33'; for (let i = 0; i < 60; i++) { const y = 336 + i * i * .075; x.lineWidth = 1 + i / 30; x.beginPath(); const q = (i * 137) % S; x.moveTo(q, y); x.lineTo(q + 40 + i, y); x.stroke(); } },
  town(x, S, lit) { sky(x, S, lit, ['#1f2747', '#3c4681'], ['#4b3a5e', '#a06a6e']); const c = lit ? ['#5a3f45', '#6b4a48', '#51434f'] : ['#2a2433', '#332a37', '#27273a']; [[60, 300, 150], [210, 240, 130], [340, 330, 110], [450, 270, 110]].forEach(([a, y, w], i) => { x.fillStyle = c[i % 3]; x.fillRect(a, y, w, S); x.beginPath(); x.moveTo(a - 12, y); x.lineTo(a + w / 2, y - 60); x.lineTo(a + w + 12, y); x.fill(); }); },
  dusk(x, S, lit) { sky(x, S, lit, ['#26355c', '#4d6db0'], ['#8a5a66', '#f0a878']); hills(x, S, 520, lit ? '#4a3550' : '#2b2138', 2); hills(x, S, 560, lit ? '#33263c' : '#1d1729', 5); },
};
const mk = (pic, shape, k, creases, X, t, avoid = []) => ({ pic: pics[pic], shape, sym: SHAPES[shape].sym, k, marks: unfoldMarks(600, 600, creases, markM(X)), t, avoid });
const A = lineAt;
export const LEVELS = [
  mk('lake', 'moon', 1, [A(90, 300, 330)], { x: 390, y: 170, rot: 0 }, '月をつまんで、水に映った月に重ねる'),
  mk('town', 'window', 2, [A(0, 300, 0), A(0, 150, 0)], { x: 95, y: 400, rot: 0 }, '4つの窓を重ねる'),
  mk('dusk', 'bird', 2, [A(337, 261, 247), A(295, 222, 294)], { x: 64, y: 306, rot: 4.7 }, '鳥の向きを見る。向かい合う鳥どうしが重なる'),
];
