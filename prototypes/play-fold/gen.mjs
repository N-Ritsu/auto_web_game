// 面を作る：紙をでたらめに k 回折って穴をあけ、開いた跡を「抜く印」にする。解き方の数で難しさを測る
import { rect, fold, punch, crease, solve, dist, area, ap } from './fold.js';
export function rng(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function make(seed, { w = 600, h = 600, k = 2, n = 4, avoid = 0, snap = 0 }) {
  const r = rng(seed);
  for (let t = 0; t < 400; t++) {
    let fs = rect(w, h);
    for (let i = 0; i < k; i++) {
      let a = r() * Math.PI * 2; if (snap) a = Math.round(a / snap) * snap;
      const cx = w * (0.25 + 0.5 * r()), cy = h * (0.25 + 0.5 * r()), nn = [Math.cos(a), Math.sin(a)];
      fs = fold(fs, { n: nn, c: nn[0] * cx + nn[1] * cy });
    }
    for (let q = 0; q < 60; q++) {
      const X = [r() * w, r() * h], st = punch(fs, X).map((p) => p.map(Math.round));
      if (st.length !== n) continue;
      if (st.some((p) => p[0] < 45 || p[1] < 45 || p[0] > w - 45 || p[1] > h - 45)) continue;
      if (st.some((p, i) => st.some((o, j) => j > i && dist(p, o) < 90))) continue;
      const base = solve(w, h, st, [], k).sols;
      if (!base.length) continue;
      if (solve(w, h, st, [], k - 1).sols.length) continue;
      return { stars: st, avoid: [], k, sols: base.length, perfect: base.filter((s) => !s.extra).length };
    }
  }
  return null;
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('gen.mjs')) for (const [k, n] of [[2, 3], [2, 4], [3, 5], [3, 6], [3, 8]]) for (let s = 1; s < 4; s++) { const t = Date.now(); console.log(k, n, JSON.stringify(make(s, { k, n })), Date.now() - t); }
