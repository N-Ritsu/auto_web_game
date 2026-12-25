import { GW, GH, N, SEA } from './sim.js';
// 島。0：海辺　2：中の段（池と小川）　4.4：上の段　6.2：灯台の丘。段は、そのままでは登れない高さ
export function island() {
  const G = new Float32Array(N), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < GW && y < GH) G[y * GW + x] = v; };
  const box = (x0, y0, x1, y1, v, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = Math.max(x0 + r - x, x - x1 + r, 0), dy = Math.max(y0 + r - y, y - y1 + r, 0); if (Math.hypot(dx, dy) <= r + .3) set(x, y, v); } };
  G.fill(SEA); box(2, 2, 34, 25, 0, 6);
  box(4, 3, 36, 18, 1.8, 5);              // 中の段：崖1.8（雪の山だけで登れる）
  box(6, 3, 35, 10, 4.4, 4);              // 上の段：崖2.6（雪だけでは足りない）
  box(24, 3, 34, 7, 6.2, 2);              // 灯台の丘：崖1.8
  box(12, 10, 21, 16, 4.4, 1);             // 滝の落ちる谷：まわりは高い壁。出口は南に1つ
  box(14, 11, 19, 14, .5, 1); for (let y = 15; y <= 18; y++) { set(16, y, .5 - (y - 14) * .1); set(17, y, .5 - (y - 14) * .1); }
  for (let y = 19; y < 26; y++) { set(16, y, G[y * GW + 16] > SEA ? -.35 : SEA); set(17, y, G[y * GW + 17] > SEA ? -.35 : SEA); } // 海辺の川
  box(15, 5, 18, 8, 3.9, 1); box(16, 9, 17, 10, 3.9); // 上の段の泉と、滝の口（滝は池に落ちる）
  box(29, 12, 34, 16, 1.2, 2);            // 東の浅いくぼ地
  box(38, 23, 40, 25, .05, 1);              // 沖の岩
  box(31, 13, 32, 14, 4.2);               // 東のくぼ地に立つ高い岩
  for (let i = 0; i < N; i++) if (G[i] > .2) G[i] += .02 * Math.sin(i * 12.9898); // わずかなでこぼこ
  return { G, springs: [[16.5, 6.5, 4.2]], start: [9, 22.5], goal: [30, 5], lamps: [[39.2, 24.6, 6], [18.5, 12.5, 6], [31.5, 14, 8], [30, 5, 18], [6.5, 21.5, 14, 14]],
    things: [{ kind: 'crate', x: 23.5, y: 15, size: .75, float: true }, { kind: 'stone', x: 25.5, y: 13.5, size: 1.75, heavy: true }, { kind: 'crate', x: 24.5, y: 21.5, size: .75, float: true }] };
}
