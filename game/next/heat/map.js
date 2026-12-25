import { GW, GH, N, SEA } from './sim.js';
// 島。0：海辺　2：中の段（池と小川）　4.4：上の段　6.2：灯台の丘。段は、そのままでは登れない高さ
export function island() {
  const G = new Float32Array(N), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) G[y * GW + x] = v; };
  const box = (x0, y0, x1, y1, v, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0); if (Math.hypot(dx, dy) <= r + .3) set(x, y, v); } };
  G.fill(SEA); box(2, 2, 34, 25, 0, 6);
  box(4, 3, 36, 18, 1.8, 5);              // 中の段：崖1.8（雪の山だけで登れる）
  box(6, 3, 35, 10, 4.4, 4);              // 上の段：崖2.6（雪だけでは足りない）
  box(24, 3, 34, 7, 6.2, 2);              // 灯台の丘：崖1.8
  box(12, 3, 13, 9, 5.6); box(14, 3, 22, 3, 5.6); box(19, 7, 27, 9, 4.1);                 // 泉の口をせき止めると、あふれた水が東へ流れる浅いみぞ
  box(12, 10, 21, 16, 4, 1);             // 滝の落ちる谷：まわりは高い壁。出口は南に1つ
  box(14, 11, 19, 14, .5, 1); for (let y = 15; y <= 18; y++) { set(16, y, .5 - (y - 14) * .1); set(17, y, .5 - (y - 14) * .1); }
  for (let y = 19; y < 26; y++) { set(16, y, G[y * GW + 16] > SEA ? -.35 : SEA); set(17, y, G[y * GW + 17] > SEA ? -.35 : SEA); } // 海辺の川
  box(15, 5, 18, 8, 3.4, 1); box(16, 9, 17, 10, 3.3); // 上の段の泉と、滝の口（滝は池に落ちる）
  box(29, 12, 34, 16, 1.2, 2);            // 東の浅いくぼ地
  box(38, 23, 40, 25, .05, 1);              // 沖の岩
  box(31, 13, 32, 14, 4.2);               // 東のくぼ地に立つ高い岩
  for (let i = 0; i < N; i++) if (G[i] > .2) G[i] += .02 * Math.sin(i * 12.9898); // わずかなでこぼこ
  // 地面の湿り気。海と川と泉のそばは湿り、段の上は乾いている
  const M = new Float32Array(N); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (G[i] <= SEA) continue; let d = 9; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const g = G[Y * GW + X], near = (g <= SEA && G[i] < .4) || ((X === 16 || X === 17) && Y > 17 && G[i] < 2) || (Math.abs(X - 16.5) < 2 && Math.abs(Y - 6.5) < 3 && G[i] > 3.5); if (near) d = Math.min(d, Math.hypot(u, v)); } M[i] = d < 9 ? Math.max(.08, 1 - d * .16) : .08; if (G[i] < .4) M[i] = Math.max(M[i], .6); }
  return { G, M, springs: [[16.5, 6.5, 4.2]], start: [31, 22.4], goal: [30, 5], lamps: [[39.2, 24.6, 6], [18.5, 12.5, 6], [31.5, 14, 8], [30, 5, 18], [27.6, 23.4, 14, 14]],
    things: [{ kind: 'crate', x: 23.5, y: 15, size: .75, float: true }, { kind: 'stone', x: 25.5, y: 13.5, size: 1.75, heavy: true }, { kind: 'crate', x: 11.5, y: 21.5, size: .75, float: true }] };
}
