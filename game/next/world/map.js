import { GW, GH, N, SEA } from './sim.js';
// 1つの地続きの土地。北（上）ほど高い。0：浜　1.8：里の段　4.8：上の段
// 西：川の谷と大きな滝（冷やす強さ2）　中央奥：古い氷の壁（温める強さ2）　東：海峡の向こうの大灯台
export function land() {
  const G = new Float32Array(N), P = new Float32Array(N), S = new Float32Array(N), I = new Float32Array(N), M = new Float32Array(N);
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) G[y * GW + x] = v; };
  const box = (x0, y0, x1, y1, v, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0); if (Math.hypot(dx, dy) <= r + .3) set(x, y, typeof v === 'function' ? v(x, y) : v); } };
  const bed = (x, y) => y < 28 ? 1.5 - (y - 7) * .068 : -.12 - (y - 28) * .05; // 川の底
  G.fill(SEA);
  box(4, 5, 52, 40, .12, 7);                      // 浜
  box(4, 3, 52, 31, 1.8, 6);                     // 里の段：崖1.8
  box(4, 2, 50, 18, 7.2, 5);                     // 上の段：力がないうちは上がれない
  box(21, 14, 29, 18, 4.3, 1); box(23, 19, 26, 20, 1.35);  // 見晴らし台：崖2.5。下の池の湯気で上がる
  // 西の谷：奥の広間に大きな滝が落ち、細い谷を川がいっぱいに流れて海へ
  box(9, 7, 21, 13, 2.7, 3); box(13, 7, 16, 13, bed); box(13, 14, 16, 19, bed); box(13, 20, 16, 31, bed); box(13, 32, 16, 41, bed);
  box(9, 2, 20, 5, 9.2, 1); box(11, 3, 18, 4, 7.8); box(13, 5, 16, 6, 7.7);   // 滝の上の湖。口は南
  // 中央奥の盆地と、氷の壁でふさがれた通り道
  box(30, 5, 45, 12, 2.7, 3); box(36, 12, 39, 20, (x, y) => 2.7 - Math.max(0, y - 12) * .11); box(31, 6, 40, 9, 1.9, 1);
  for (let y = 14; y <= 17; y++) for (let x = 36; x <= 39; x++) P[y * GW + x] = 4.6 - Math.abs(15.5 - y) * .5;
  // 西の灯籠がともると泉がとけ、上の段のみぞを東へ流れて、氷の壁の奥の盆地にたまる
  box(22, 10, 30, 12, (x) => 4.3 - (x - 22) * .13); box(35, 6, 36, 7, 6.1); box(18, 1, 23, 6, 9.2); box(17, 3, 18, 4, 7.8); box(18, 2, 22, 5, (x) => 7.95 - (x - 18) * .25); box(23, 3, 30, 4, (x) => 6.4 - (x - 23) * .12); // 滝の口をふさぐと、上の湖が東へあふれ、奥の盆地へ落ちる
 
  // 里の段の東のくぼ地。盆地の氷がとけると湖になる
  box(34, 21, 45, 28, .92, 2); box(46, 23, 52, 30, 5.4, 2);         // 東の岬（海峡を見下ろす）。湖ができて初めて、湯気で上がれる
  // 海峡：途中に岩が2つ。向こうに大灯台の島
  box(55, 25, 56, 26, .3); box(59, 23, 60, 24, .3);
  box(63, 15, 70, 30, .1, 3); box(64, 15, 70, 25, 1.8, 2); box(66, 15, 70, 20, 4.5); box(66, 21, 68, 22, 1.3);
  for (let i = 0; i < N; i++) if (G[i] > .2) G[i] += .02 * Math.sin(i * 12.9898);
  const lamps = [
    { id: 'camp', x: 27.5, y: 35.5, need: 14, fire: 14, camp: true, R: 7.5 },
    { id: 'home', x: 27.5, y: 25.5, need: 8, R: 9.5 },
    { id: 'view', x: 24.5, y: 16.4, need: 8, R: 7 },
    { id: 'west', x: 15, y: 8.3, need: 7, R: 9 },
    { id: 'north', x: 36, y: 7, need: 10, R: 10 },
    { id: 'cape', x: 49.2, y: 25.6, need: 10, R: 7 },
    { id: 'isle', x: 66.6, y: 28.3, need: 5, R: 5.5 },
    { id: 'tower', x: 68.4, y: 17.4, need: 18, tower: true, R: 90 },
  ];
  const springs = [{ x: 14, y: 3.5, q: 2.6, always: true }, { x: 15.5, y: 3.5, q: 2.6, always: true }, { x: 33, y: 7, q: 3 }, { x: 23, y: 11, q: 4 }, { x: 67, y: 21.5, q: .25, always: true }];
  // 湿り気：水と海のそばは湿り、高い所は乾いている。里の崖の下にしみ出しがある
  const wet = (x, y, r) => { for (let v = 0; v < GH; v++) for (let u = 0; u < GW; u++) { const i = v * GW + u; if (G[i] > SEA) M[i] = Math.max(M[i], Math.min(1, 1.5 - Math.hypot(u + .5 - x, v + .5 - y) / r)); } };
  for (let i = 0; i < N; i++) if (G[i] > SEA) M[i] = G[i] < .5 ? .45 : G[i] < 3 ? .3 : .1;
  wet(27.5, 32.5, 3); for (let y = 8; y < 40; y += 3) wet(15, y, 3); wet(34, 8, 4); wet(20, 22, 3); wet(49, 32, 3); wet(65.5, 26, 3); wet(67, 21, 2.5);
  // 暗い土地は、はじめから薄く雪をかぶり、くぼ地の水は凍っている
  for (let i = 0; i < N; i++) if (G[i] > .3 && !P[i]) S[i] = .1;
  for (let y = 6; y <= 9; y++) for (let x = 31; x <= 40; x++) { const i = y * GW + x; if (G[i] < 2.4) { I[i] = .7; S[i] = 0; } }
  for (const [x0, y0, x1, y1] of [[23, 19, 26, 20], [66, 21, 68, 22]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { I[y * GW + x] = .5; S[y * GW + x] = 0; } // 凍った池
  return { G, P, S, I, M, lamps, springs, start: [30.5, 36.5], things: [{ kind: 'crate', x: 33.5, y: 36.5, size: .95 }, { kind: 'crate', x: 34.5, y: 19.5, size: .95 }, { kind: 'crate', x: 50.5, y: 26.5, size: .95 }, { kind: 'crate', x: 64.6, y: 26.6, size: .95 }] };
}
