import { GW, GH, N, SEA } from './sim.js';
// 水の版の土地。北（上）ほど高い。0.1：浜　1.5：からの池のふち　2.3：里の段　5：高台　7.8：大灯台の丘
// 高台の湖の水は、南の口（氷でふさがっている）か、東の口（少し高い）のどちらかから出る。南から出せば池へ、東から出せば縦穴へ落ちる
export function land() {
  const f = () => new Float32Array(N), G = f(), P = f(), S = f(), I = f(), M = f(), W = f(), H = 5, T = 2.3;
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) G[y * GW + x] = v; };
  const box = (x0, y0, x1, y1, v, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0); if (Math.hypot(dx, dy) <= r + .3) set(x, y, typeof v === 'function' ? v(x, y) : v); } };
  G.fill(SEA);
  box(3, 20, 72, 41, .1, 6);                 // 浜
  box(20, 9, 44, 30, T, 4);                  // 里の段
  box(3, 1, 70, 12, H, 4); box(3, 5, 23, 30, H, 4); box(18, 27, 23, 30, T); // 高台（北と西）
  box(20, 20, 23, 26, H); box(17, 27, 17, 30, H);
  box(11, 8, 19, 18, 3, 3);                   // 湖
  box(17, 16, 21, 18, 3.7); box(20, 19, 21, 26, (x, y) => 3.68 - (y - 18) * .04); // 南の口
  box(17, 7, 19, 10, 3); box(20, 6, 21, 8, 4.36); box(22, 5, 31, 6, (x) => 4.36 - (x - 19) * .03); box(29, 7, 30, 7, 3.9);      // 東の口（高い）
  box(27, 8, 31, 11, T); box(28, 12, 30, 12, T - .1);                          // 縦穴と、その出口
  box(28, 13, 30, 13, T - .2); box(29, 14, 34, 15, (x) => T - .22 - (x - 29) * .02); box(33, 16, 34, 30, (x, y) => T - .34 - (y - 16) * .015); // 縦穴の水が、里の段を通って、浜へ落ちるみぞ
  for (let y = 31; y < 41; y++) for (let x = 33; x <= 35; x++) if (G[y * GW + x] > SEA) set(x, y, .1 - (y - 30) * .035);
  box(18, 27, 29, 29, .2); box(18, 30, 29, 30, .85);                           // からの池
  box(18, 31, 29, 32, 1.64); box(18, 33, 29, 33, .88); box(18, 31, 19, 32, 1.5); box(18, 33, 19, 33, .7); // 南のふちと、あふれ口
  // 東：川が高台を西へ流れ、滝つぼ（灯籠）を通って、谷へ落ちる。谷の口は、青い古い氷がふさぎ、谷は湖になっている
  box(45, 1, 78, 10, 6, 4); box(45, 1, 61, 10, H); box(45, 10, 62, 30, H, 2); box(62, 11, 81, 29, 7.8, 4); box(62, 11, 64, 30, 7.8, 1);
  box(56, 3, 72, 5, (x) => 4.3 + (x - 56) * .045, 0); box(56, 6, 58, 6, 4.3);  // 川
  box(55, 7, 59, 11, 3.3); box(56, 12, 58, 14, 3.2);                            // 滝つぼ（深さ2）と、谷への落ち口
  box(65, 6, 66, 7, 5.12); box(61, 8, 66, 9, (x) => 5.08 - (66 - x) * .04); box(60, 8, 61, 14, (x, y) => 4.7 - (y - 8) * .1);   // 川があふれた時に流れる、古い水路
  box(51, 15, 61, 26, .6, 2);                                                  // 谷
  box(62, 18, 64, 22, 1.4);                                                    // 丘に食いこんだ入り江。北の崖の高さが見える
  box(48, 14, 50, 16, 3.9); box(51, 15, 52, 17, 2.8); box(51, 18, 52, 19, 1.85); box(51, 20, 52, 21, 1.1); // 北西の岸の段。水の底まで続く
  box(56, 19, 58, 21, 2.35);                                                    // 谷の灯籠の岩
                                                     // 東の丘へ上がる所
  box(55, 27, 57, 31, .5); for (let y = 28; y <= 29; y++) for (let x = 55; x <= 57; x++) P[y * GW + x] = 2.1;
  for (let y = 32; y < 41; y++) for (let x = 55; x <= 57; x++) if (G[y * GW + x] > SEA) set(x, y, .1 - (y - 30) * .035);
  for (let y = 34; y < 41; y++) for (let x = 17; x <= 19; x++) if (G[y * GW + x] > SEA) set(x, y, .1 - (y - 33) * .04);
  for (let i = 0; i < N; i++) if (G[i] > .2) G[i] += .015 * Math.sin(i * 12.9898);
  const lamps = [
    { id: 'camp', x: 24.5, y: 37, need: 14, fire: 14, camp: true, R: 6 },
    { id: 'home', x: 38.5, y: 21.5, need: 10, R: 7.5 },
    { id: 'view', x: 37, y: 6, need: 10, R: 9, gift: true },
    { id: 'vale', x: 57.5, y: 20.4, need: 10, R: 10, gift: true },
    { id: 'river', x: 57.5, y: 9.4, need: 10, R: 6, gift: true, hold: 12 },
    { id: 'tower', x: 70, y: 17, need: 14, tower: true, last: true, R: 99 },
  ];
  const springs = [{ x: 15.5, y: 11.5, q: 3.4, always: true, top: 4.8 }, { x: 71.5, y: 3.5, q: 3.7, always: true }, { x: 71.5, y: 4.5, q: 3.7, always: true }, { x: 70.5, y: 5.5, q: 3.7, always: true }];
  for (let i = 0; i < N; i++) if (G[i] > SEA) M[i] = G[i] < .5 ? .45 : .25;
  for (let y = 7; y <= 24; y++) for (let x = 9; x <= 21; x++) { const i = y * GW + x; if (G[i] < 3.75 && G[i] > 2.7) W[i] = 4.6 - G[i]; }
  for (let y = 24; y <= 26; y++) for (let x = 20; x <= 21; x++) { const i = y * GW + x; I[i] = 4.95 - G[i]; W[i] = 0; } // 南の口をふさぐ氷
  for (let y = 15; y <= 27; y++) for (let x = 51; x <= 61; x++) { const i = y * GW + x; W[i] = Math.max(0, 2.8 - G[i]); }
  for (let y = 3; y <= 6; y++) for (let x = 56; x <= 72; x++) if (G[y * GW + x] < 5.1) W[y * GW + x] = .5; // 川
  for (let i = 0; i < N; i++) if (G[i] > .3 && !P[i] && !W[i] && !I[i]) S[i] = .1;
  for (const [x, y, r] of [[41, 13, 2.5], [40, 27, 2], [8, 16, 3], [33, 3, 2], [44, 4, 2.5], [75, 12, 3], [66, 24, 2.5]]) for (let i = 0; i < N; i++) if (G[i] > SEA) S[i] = Math.max(S[i], 1.3 - Math.hypot(i % GW + .5 - x, (i / GW | 0) + .5 - y) / r * 1.2);
  return { G, P, S, I, W, M, lamps, springs, start: [27, 38], things: [{ kind: 'crate', x: 27.5, y: 31.6, size: .9 }, { kind: 'crate', x: 29.3, y: 18.5, size: .9 }, { kind: 'crate', x: 66.5, y: 19.5, size: .9 }] };
}
