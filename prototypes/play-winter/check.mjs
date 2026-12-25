// 面の調べ：①輪を置きっぱなしで解ける場所の割合 ②旅人に付き添うだけで解けるか ③途中で置き直す遊び方を探して、解けるか
import * as S from '../../game/src/sim.js'; import { LEVELS } from '../../game/src/levels.js';
const copy = (w) => ({ ...w, ring: { ...w.ring }, cells: w.cells.map((c) => ({ ...c })), wheels: w.wheels.map((c) => ({ ...c })), gates: w.gates.map((c) => ({ ...c })), rafts: w.rafts.map((c) => ({ ...c })), walkers: w.walkers.map((c) => ({ ...c, seen: [...c.seen] })), wither: [...w.wither], snow: [...w.snow], bush: [...w.bush] });
// rafts と walker.on のつながりを保つ
const clone = (w) => { const c = copy(w); c.walkers.forEach((o) => { if (o.on) o.on = c.rafts[w.rafts.indexOf(o.on)]; }); return c; };
const prog = (w) => { let p = 0; for (const o of w.walkers) { if (o.state === 'home') { p += 100; continue; } if (o.state === 'swim') { p -= 3; } let s = 0; for (let i = 0; i < o.leg; i++) s += o.path[i].pts ? S.len(o.path[i].pts) : 5; s += o.path[o.leg].pts ? o.s : o.on ? 1 + Math.min(4, Math.abs(o.on.s - o.on.dock)) : 0; p += s; } return p + w.gates.reduce((a, g) => a + g.open * .5, 0) - w.falls * .3; };
const hold = (w, q, T) => { w.ring.on = true; w.ring.x = w.ring.tx = q[0]; w.ring.y = w.ring.ty = q[1]; for (let t = 0; t < T && !w.done; t += 1 / 30) S.step(w, 1 / 30); return w; };
const SNOW = process.argv[3] === 'snow';
const only = +process.argv[2] ? [+process.argv[2] - 1] : LEVELS.map((_, i) => i);
for (const i of only) {
  const l = S.prepare(LEVELS[i]); const st = []; let n = 0; for (let x = .5; x < 12; x += .5) for (let y = .5; y < 10; y += .5) { n++; if (hold(S.make(l), [x, y], 22).done) st.push([x, y]); if (SNOW) break; }
  const e = S.make(l); e.ring.on = true; while (!e.done && e.t < 40) { const o = e.walkers[0], pa = o.path[o.leg] || o.path.at(-1); const q = pa.pts && o.state !== 'swim' ? S.along(pa.pts, o.s + .3) : o.p || l.start; e.ring.tx = q[0]; e.ring.ty = q[1]; S.step(e, 1 / 60); }
  let beam = [{ w: S.make(l), h: [] }], best = null; const cand = [[.3, 9.8]]; for (let x = .8; x < 12; x += .8) for (let y = .6; y < 10; y += .8) if (l.river.some((r) => r.pts.some((p, k) => k && S.segD([x, y], r.pts[k - 1], p) < .9))) cand.push([x, y]);
  for (const q of [...l.path, ...(l.path2 || [])]) if (q.pts) for (let a = .4; a < S.len(q.pts); a += .9) cand.push(S.along(q.pts, a).slice(0, 2)); if (SNOW) cand.push(...l.snow);
  for (let d = 0; d < 26 && !best; d++) { const nx = new Map(); for (const b of beam) for (const c of cand) { const w = hold(clone(b.w), c, .8), o = w.walkers[0], h = [...b.h, c]; if (w.done && (!SNOW || w.snow.every(Boolean))) { best = { w, h }; break; } if (w.done) continue; const mv = h.filter((q, k) => k && (q[0] !== h[k - 1][0] || q[1] !== h[k - 1][1])).length, v = prog(w) - mv * .12 + (SNOW ? w.snow.filter(Boolean).length * 6 : 0); const key = [w.walkers.map((o) => [o.leg, Math.round(o.s * 2), o.state]), w.rafts.map((r) => Math.round(r.s)), w.gates.map((g) => g.open > .5), w.snow, w.bush.map((b) => b > .5), Math.round(w.cells.reduce((a, c) => a + c.wet, 0) / 8)].join(); if (!nx.has(key) || nx.get(key).v < v) nx.set(key, { w, h, v }); } beam = [...nx.values()].sort((a, b) => b.v - a.v).slice(0, 24); }
  const seq = best && best.h.filter((q, k, a) => !k || q[0] !== a[k - 1][0] || q[1] !== a[k - 1][1]);
  console.log(`${i + 1}面 置きっぱなし ${st.length}/${n}`, JSON.stringify(st[0] || ''), ` 付き添い ${e.done ? '○' + e.t.toFixed(0) + '秒' : '×'}  探索 ${best ? `○${best.w.t.toFixed(0)}秒 置いた場所${seq.length} 落ちた${best.w.falls}` : '×'}`, seq ? JSON.stringify(seq.map((q) => q.map((v) => +v.toFixed(1)))) : '');
}
