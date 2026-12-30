import { GW, GH, N, SEA } from './sim.js';
// 水の版の、最初の2つの灯籠。北（上）ほど高い。0.1：浜　1.5：からの池のふち　2.3：里の段　5.2：高台
// 高台の湖の水は、南の口（氷でふさがっている）か、東の口（少し高い）のどちらかから出る。南から出せば池へ、東から出せば縦穴へ落ちる
export function land() {
  const f = () => new Float32Array(N), G = f(), P = f(), S = f(), I = f(), M = f(), W = f(), H = 5, T = 2.3;
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) G[y * GW + x] = v; };
  const box = (x0, y0, x1, y1, v, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0); if (Math.hypot(dx, dy) <= r + .3) set(x, y, typeof v === 'function' ? v(x, y) : v); } };
  G.fill(SEA);
  box(3, 20, 45, 41, .1, 6);                 // 浜
  box(20, 9, 44, 30, T, 4);                  // 里の段
  box(3, 1, 44, 12, H, 4); box(3, 5, 23, 30, H, 4); box(18, 27, 23, 30, T); // 高台（北と西）
  box(20, 20, 23, 26, H); box(17, 27, 17, 30, H);
  box(11, 8, 19, 18, 3, 3);                   // 湖
  box(17, 16, 21, 18, 3.05); box(20, 19, 21, 26, (x, y) => 3 - (y - 18) * .03); // 南の口
  box(17, 7, 19, 10, 3); box(20, 6, 21, 8, 4.36); box(22, 5, 31, 6, (x) => 4.36 - (x - 19) * .03); box(29, 7, 30, 7, 3.9);      // 東の口（高い）
  box(28, 8, 31, 11, T); box(29, 12, 30, 12, T - .1);                          // 縦穴と、その出口
  box(29, 13, 30, 13, T - .2); box(29, 14, 34, 15, (x) => T - .22 - (x - 29) * .02); box(33, 16, 34, 30, (x, y) => T - .34 - (y - 16) * .015); // 縦穴の水が、里の段を通って、浜へ落ちるみぞ
  for (let y = 31; y < 41; y++) for (let x = 33; x <= 35; x++) if (G[y * GW + x] > SEA) set(x, y, .1 - (y - 30) * .035);
  box(18, 27, 29, 29, .2); box(18, 30, 29, 30, .85);                           // からの池
  box(18, 31, 29, 32, 1.64); box(18, 33, 29, 33, .88); box(18, 31, 19, 32, 1.5); box(18, 33, 19, 33, .7); // 南のふちと、あふれ口
  for (let y = 34; y < 41; y++) for (let x = 17; x <= 19; x++) if (G[y * GW + x] > SEA) set(x, y, .1 - (y - 33) * .04);
  for (let i = 0; i < N; i++) if (G[i] > .2) G[i] += .015 * Math.sin(i * 12.9898);
  const lamps = [
    { id: 'camp', x: 24.5, y: 37, need: 14, fire: 14, camp: true, R: 6 },
    { id: 'home', x: 38.5, y: 21.5, need: 10, R: 7.5 },
    { id: 'view', x: 37, y: 6, need: 10, R: 9, gift: true, last: true },
  ];
  const springs = [{ x: 15.5, y: 11.5, q: 3.4, always: true, top: 4.8 }];
  for (let i = 0; i < N; i++) if (G[i] > SEA) M[i] = G[i] < .5 ? .45 : .25;
  for (let y = 7; y <= 24; y++) for (let x = 9; x <= 21; x++) { const i = y * GW + x; if (G[i] < 3.5 && G[i] > 2.7) W[i] = 4.6 - G[i]; }
  for (let y = 24; y <= 26; y++) for (let x = 20; x <= 21; x++) { const i = y * GW + x; I[i] = 4.95 - G[i]; W[i] = 0; } // 南の口をふさぐ氷
  for (let i = 0; i < N; i++) if (G[i] > .3 && !W[i] && !I[i]) S[i] = .1;
  for (const [x, y, r] of [[41, 13, 2.5], [40, 27, 2], [8, 16, 3], [33, 3, 2]]) for (let i = 0; i < N; i++) if (G[i] > SEA) S[i] = Math.max(S[i], 1.3 - Math.hypot(i % GW + .5 - x, (i / GW | 0) + .5 - y) / r * 1.2);
  return { G, P, S, I, W, M, lamps, springs, start: [27, 38], things: [{ kind: 'crate', x: 27.5, y: 31.6, size: .9 }, { kind: 'crate', x: 27.5, y: 17.5, size: .9 }] };
}
