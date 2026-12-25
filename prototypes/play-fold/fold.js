// 紙を折る計算。紙は「面（facet）」の重なりで表す。
// facet = { poly: 折る前の紙での形, m: 折る前の座標 → 今の座標 への変換 }。配列の後ろほど上の層
export const ID = [1, 0, 0, 1, 0, 0];
export const ap = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export const mul = (a, b) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
export const inv = (m) => {
  const d = m[0] * m[3] - m[1] * m[2];
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d,
    (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d];
};
export const flipped = (m) => m[0] * m[3] - m[1] * m[2] < 0;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// 点 P を点 Q に重ねる折り目。n の向き（P の側）が動く
export function crease(P, Q) {
  const L = dist(P, Q);
  const n = [(P[0] - Q[0]) / L, (P[1] - Q[1]) / L];
  const c = n[0] * (P[0] + Q[0]) / 2 + n[1] * (P[1] + Q[1]) / 2;
  return { n, c };
}
export const side = (l, p) => l.n[0] * p[0] + l.n[1] * p[1] - l.c;
export const mirror = ({ n, c }) => [1 - 2 * n[0] * n[0], -2 * n[0] * n[1], -2 * n[0] * n[1], 1 - 2 * n[1] * n[1], 2 * c * n[0], 2 * c * n[1]];

export function clip(poly, f) { // f(p) >= 0 を残す
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
export const area = (p) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; }
  return Math.abs(s / 2);
};
export const rect = (w, h) => [{ poly: [[0, 0], [w, 0], [w, h], [0, h]], m: ID }];

// すべての層をまとめて折る
export function fold(facets, line) {
  const R = mirror(line), stay = [], move = [];
  for (const f of facets) {
    const a = clip(f.poly, (p) => -side(line, ap(f.m, p)));
    const b = clip(f.poly, (p) => side(line, ap(f.m, p)));
    if (a.length > 2 && area(a) > 0.5) stay.push({ poly: a, m: f.m });
    if (b.length > 2 && area(b) > 0.5) move.push({ poly: b, m: mul(R, f.m), moved: true });
  }
  return [...stay.map((f) => ({ poly: f.poly, m: f.m })), ...move.reverse()];
}
export function inside(poly, p, eps = 0.01) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], L = dist(a, b) || 1;
    const c = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L;
    if (Math.abs(c) <= eps) continue;
    if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false;
  }
  return true;
}
// 折る前の紙の点が、今どこにあるか
export function now(facets, p) {
  for (let i = facets.length - 1; i >= 0; i--) if (inside(facets[i].poly, p)) return ap(facets[i].m, p);
  return null;
}
// 今の場所 X に穴をあけると、折る前の紙のどこに穴があくか
export function punch(facets, X) {
  const out = [];
  for (const f of facets) {
    const p = ap(inv(f.m), X);
    if (inside(f.poly, p) && !out.some((q) => dist(p, q) < 1)) out.push(p);
  }
  return out;
}
// 解き方を探す：星を別の星に重ねる折り方だけを試し、maxFold 回以内で全部を重ねられるか
export function solve(w, h, stars, avoid, maxFold, r = 12, limit = 50) {
  const sols = [];
  let nodes = 0;
  const go = (fs, seq) => {
    nodes++;
    const pos = stars.map((s) => now(fs, s));
    if (pos.every((p) => dist(p, pos[0]) < r * 0.5)) {
      const holes = punch(fs, pos[0]);
      if (avoid.every((a) => holes.every((q) => dist(q, a) > r * 2))) sols.push({ seq, holes, extra: holes.length - stars.length });
      return;
    }
    if (seq.length >= maxFold || sols.length >= limit) return;
    // 残りの折りで 2^k 個までしか重ねられない
    const groups = [];
    pos.forEach((p, i) => { const g = groups.find((g) => dist(g.p, p) < r * 0.5); if (g) g.i.push(i); else groups.push({ p, i: [i] }); });
    if (groups.length > 2 ** (maxFold - seq.length)) return;
    for (const a of groups) for (const b of groups) if (a !== b) go(fold(fs, crease(a.p, b.p)), [...seq, [a.i[0], b.i[0]]]);
  };
  go(rect(w, h), []);
  sols.sort((a, b) => a.seq.length - b.seq.length);
  return { sols, nodes };
}
