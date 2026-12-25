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
// 印（mark）= { x, y, rot, flip }。形の向きまで含めて行列で表す
export const markM = (k) => { const c = Math.cos(k.rot || 0), s = Math.sin(k.rot || 0), f = k.flip ? -1 : 1; return [c * f, s * f, -s, c, k.x, k.y]; };
// 今の紙での印の行列（折り目の上など、複数の面にかかる場合は一番上の面）
export function nowM(facets, k) {
  for (let i = facets.length - 1; i >= 0; i--) if (inside(facets[i].poly, [k.x, k.y])) return mul(facets[i].m, markM(k));
  return null;
}
// 2つの行列で、形がぴったり重なるか。sym: 'round'（向きなし）, 'mirror'（左右対称）, 'none'
export function same(a, b, sym, tol = 5) {
  if (Math.hypot(a[4] - b[4], a[5] - b[5]) > tol) return false;
  if (sym === 'round') return true;
  const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) + Math.abs(p[3] - q[3]) < 0.35;
  return near(a, b) || (sym === 'mirror' && near([-a[0], -a[1], a[2], a[3]], b));
}
// 今の紙に、行列 X の形の穴をあける → 折る前の紙での穴の行列の一覧
export function punchM(facets, X) {
  const out = [];
  for (const f of facets) {
    const q = mul(inv(f.m), X);
    if (inside(f.poly, [q[4], q[5]]) && !out.some((o) => dist([o[4], o[5]], [q[4], q[5]]) < 1)) out.push(q);
  }
  return out;
}
export function judge(facets, X, lv) {
  const holes = punchM(facets, X);
  const hit = lv.marks.map((k) => holes.some((h) => same(h, markM(k), lv.sym)));
  const bad = (lv.avoid || []).filter((a) => holes.some((h) => dist([h[4], h[5]], a) < (a[2] || 30)));
  const extra = holes.filter((h) => !lv.marks.some((k) => same(h, markM(k), lv.sym)));
  return { holes, hit, bad, extra, ok: hit.every(Boolean) && !bad.length };
}
// 折って作る：折り目の並びと、折った後の印の場所から、開いた紙での印の並びを求める
export function unfoldMarks(w, h, creases, X) {
  let fs = rect(w, h);
  for (const l of creases) fs = fold(fs, l);
  return punchM(fs, X).map((m) => ({ x: +m[4].toFixed(1), y: +m[5].toFixed(1), rot: +Math.atan2(-m[2], m[3]).toFixed(4), flip: m[0] * m[3] - m[1] * m[2] < 0 }));
}
export const lineAt = (deg, x, y) => { const a = deg * Math.PI / 180, n = [Math.cos(a), Math.sin(a)]; return { n, c: n[0] * x + n[1] * y }; };
// 解き方をすべて数える（印を印に重ねる折り方だけ）。tries は最後まで折った場合の総数
export function solve(w, h, lv, limit = 1e9) {
  const sols = []; let tries = 0;
  const go = (fs, seq) => {
    const ms = lv.marks.map((k) => nowM(fs, k));
    if (ms.every((m) => same(m, ms[0], lv.sym))) { tries++; const j = judge(fs, ms[0], lv); if (j.ok) sols.push({ seq, extra: j.extra.length }); return; }
    if (seq.length >= lv.k) { tries++; return; }
    if (sols.length >= limit) return;
    const g = [];
    ms.forEach((m, i) => { if (!g.some((o) => dist([o.m[4], o.m[5]], [m[4], m[5]]) < 5)) g.push({ m, i }); });
    // どちらを動かしても鏡写しで同じ結果になるので、片方だけ調べる
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) go(fold(fs, crease([g[i].m[4], g[i].m[5]], [g[j].m[4], g[j].m[5]])), [...seq, [g[i].i, g[j].i]]);
  };
  go(rect(w, h), []);
  return { sols, tries, luck: sols.length / Math.max(1, tries) };
}
