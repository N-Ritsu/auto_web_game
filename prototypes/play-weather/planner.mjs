// 備えてから放つ遊び手：年の始めに、火の道へ水が落ちる山を選んで雪をためておき、火が通る時に放つ。上手な人の代わり
//   node prototypes/play-weather/planner.mjs [年] [種] [ためる山の数の上限] [詳しく]
import * as S from './sim.js'; const { W, H, N, I } = S, dt = 1 / 30;
export function run(years = 9, seed = 3, most = 9, talk = 0) {
  const g = S.make(seed), used = []; const st = (n = 1) => { for (let i = 0; i < n && !g.over; i++) S.step(g, dt); }, move = (x, y) => { g.ring.sun = 0; const n = Math.max(1, Math.ceil(Math.hypot(x - g.ring.x, y - g.ring.y) / 1.2)), a = g.ring.x, b = g.ring.y; for (let i = 1; i <= n; i++) { g.ring.x = a + (x - a) * i / n; g.ring.y = b + (y - b) * i / n; st(); } };
  const look = (x, y) => { const o = [g.ring.x, g.ring.y, g.rich], f = new Float32Array(N); g.ring.x = x; g.ring.y = y; let s = 0, n = 0; for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const X = Math.round(x + u), Y = Math.round(y + v); if (u * u + v * v < 30 && X >= 0 && Y >= 0 && X < W && Y < H && g.h[I(X, Y)] > g.line) { s += g.K[I(X, Y)]; n++; } } g.rich = n > 6 ? s / n : 0; const risk = S.forecast(g, f); const full = g.rich; [g.ring.x, g.ring.y, g.rich] = o; return { f, risk: risk.length, full }; };
  while (!g.over && g.year <= years && g.t < 1500) {
    const year = g.year, stock = []; S.route(g);
    // 備え
    const road = new Float32Array(N); for (const e of S.coming(g)) { const w = S.track(g, ...S.ENTRY[e].at); w.forEach(([x, y], k) => { road[I(x, y)] += k > w.length - 5 ? .4 : 1; }); }
    while (g.wave === 0 && g.rest > 6 && !g.over && stock.length < most) {
      let best = null; for (let k = 0; k < 40; k++) { const x = 2 + g.rand() * (W - 4), y = 2 + g.rand() * (H - 4); if (g.h[I(Math.round(x), Math.round(y))] < g.line || stock.some((q) => Math.hypot(q.x - x, q.y - y) < 6)) continue; const q = look(x, y); if (q.full < .5) continue; let v = 0; for (let i = 0; i < N; i++) if (q.f[i] > S.KILL) { v += road[i]; for (const l of g.lands) if (!l.done && Math.hypot(i % W - l.x, (i / W | 0) - l.y) < 1.6) v += 1.2; } v -= q.risk * 8; if (!best || v > best.v) best = { v, x, y, f: q.f, t: g.t }; }
      if (!best || best.v < 2) break; move(best.x, best.y); st(135); stock.push(best); // 4.5秒ためる
      const dry = g.lands.findIndex((l) => !l.done && Math.hypot(l.x - best.x, l.y - best.y) < 14); if (dry >= 0 && g.rest > 14 && stock.length < 4) { g.ring.sun = 1; st(30); g.ring.sun = 0; stock.pop(); st(20); }
    }
    if (talk > 1 || process.env.V) console.log('  備え', stock.map((q) => q.x.toFixed(0) + ',' + q.y.toFixed(0) + ' v' + q.v.toFixed(0)).join(' | '), '残り時間', g.rest.toFixed(0), '山', g.piles.length); S.hurry(g);
    // 放つ
    while (g.year === year && !g.over) {
      S.route(g); let best = null; for (const q of stock) { let n = 0; for (const f of g.foes) { const w = S.track(g, f.x, f.y), p = w[Math.min(w.length - 1, Math.round((f.k ? 1.35 : 2.1) * 1.3))]; if (!p) continue; let hit = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = p[0] + u, Y = p[1] + v; if (X >= 0 && Y >= 0 && X < W && Y < H && q.f[I(X, Y)] > S.KILL) hit++; } if (hit > 2) n += w.length < 8 ? 2 : 1; } if (!best || n > best.n) best = { n, q }; }
      if (best && best.n >= (stock.length > 2 ? 4 : 5)) { move(best.q.x, best.q.y); g.ring.sun = 1; st(28); g.ring.sun = 0; stock.splice(stock.indexOf(best.q), 1); continue; }
      if (!stock.length || (stock.length < 3 && g.foes.length > 3)) { const f = g.foes[0]; if (f) { let b = null; for (let k = 0; k < 14; k++) { const x = f.x + 3 + (g.rand() - .3) * 14, y = f.y + (g.rand() - .5) * 20; if (x < 2 || y < 2 || x > W - 3 || y > H - 3 || g.h[I(Math.round(x), Math.round(y))] < g.line) continue; const q = look(x, y); if (q.full < .25) continue; let v = 0; for (let i = 0; i < N; i++) if (q.f[i] > S.KILL) v += road[i]; v -= q.risk * 8; if (!b || v > b.v) b = { v, x, y, f: q.f }; } if (b && b.v > 1) { move(b.x, b.y); st(75); stock.push(b); continue; } } }
      st(8);
    }
    used.push(`${year}:${stock.length}残`); if (talk) console.log(year, 'の年 家', g.homes.length, '地', g.lands.filter((l) => l.got).length, '消', g.killed, '最多', g.best, '雪', (g.K.reduce((a, b, i) => a + (g.h[i] > g.line ? b : 0), 0) / g.h.reduce((a, b) => a + (b > g.line ? 1 : 0), 0)).toFixed(2), g.t.toFixed(0) + '秒');
  } return g; }
if (process.argv[1].endsWith('planner.mjs')) { const g = run(+process.argv[2] || 9, +process.argv[3] || 3, +process.argv[4] || 9, 1); console.log(g.over || '続き', g.year, '年 家', g.homes.length, '消', g.killed, '一度に', g.best, g.t.toFixed(0) + '秒'); }
