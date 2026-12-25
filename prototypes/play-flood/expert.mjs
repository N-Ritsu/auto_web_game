// 先読みする上手な遊び手：いくつかの動かし方を先まで計算して、一番良いものを選ぶ。上限を知るため（遅い）
import * as S from './sim.js';
const base = [[9, 4], [31, 5], [22, 26], [14, 16], [20, 15], [26, 13], [33, 13], [39, 14], [44, 3]], seed = +process.argv[2] || 1, want = (process.argv[3] || '').split(',');
const clone = (g) => { const r = g.rand; g.rand = null; const c = structuredClone(g); g.rand = r; c.rand = S.rng(5); return c; };
const value = (g) => { let v = g.village * 30 + g.killed * 8; for (const f of g.foes) v -= (f.big ? 3 : 1) * f.x * .12 - (f.max - f.hp) * 2; let sn = 0; for (let i = 0; i < S.N; i++) sn += (g.snow[i] + g.w[i] * 1.2) * (g.h[i] - 3) * .004; return v + sn; };
const g = S.make(seed), log = []; let R = S.rng(seed + 9); const far = [44, 3];
while (!g.over && g.t < 200) {
  if (g.choose) S.pick(g, g.choose.find((n) => want.includes(n)) || g.choose[0]);
  const lead = g.foes.reduce((a, f) => !a || f.x > a.x ? f : a, null), P = [[g.ring.x, g.ring.y], ...base]; if (lead) P.push([lead.x + 3, lead.y], [lead.x, lead.y]);
  let best = null, bv = -1e9; for (let n = 0; n < 16; n++) { const a = n < P.length ? P[n] : P[Math.floor(R() * P.length)], b = P[Math.floor(R() * P.length)], T = n < P.length ? 9 : 1 + R() * 4, c = clone(g); for (let i = 0; i < 120 && !c.over; i++) { if (c.choose) c.choose = null; [c.ring.x, c.ring.y] = i / 15 < T ? a : b; S.step(c, 1 / 15); } const v = value(c); if (v > bv) { bv = v; best = a; } }
  [g.ring.x, g.ring.y] = best; for (let i = 0; i < 30 && !g.choose && !g.over; i++) S.step(g, 1 / 30); log.push(best.map(Math.round).join('/'));
}
console.log(seed, want.join(), g.over, '波', g.wave, '倒', g.killed, '村', g.village, '同時', g.best, g.t | 0, '秒', Object.keys(g.up).join()); console.log(log.join(' '));
