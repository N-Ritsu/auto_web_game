// 冬の輪の決まり。画面とは関係なく、960×540 の庭の座標で計算する
export const W = 960, H = 540, CS = 8, GW = W / CS, GH = H / CS;
// 決まりの違いを比べる。A：輪を離すとすぐ溶ける。B：氷は少し残るが、旅人は寒いと眠って動かない
export const RULES = { A: { melt: .25, sleep: false }, B: { melt: 3.2, sleep: true }, C: { melt: 1.6, sleep: false } };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
export const nearLine = (pl, p) => { let d = 1e9; for (let i = 1; i < pl.length; i++) d = Math.min(d, segD(p, pl[i - 1], pl[i])); return d; };
export const along = (pl, s) => { for (let i = 1; i < pl.length; i++) { const L = Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]); if (s <= L || i === pl.length - 1) { const t = Math.min(1, s / L); return [pl[i - 1][0] + (pl[i][0] - pl[i - 1][0]) * t, pl[i - 1][1] + (pl[i][1] - pl[i - 1][1]) * t, Math.atan2(pl[i][1] - pl[i - 1][1], pl[i][0] - pl[i - 1][0])]; } s -= L; } };
export const len = (pl) => pl.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pl[i][0], p[1] - pl[i][1]), 0);
export function make(lv, rule) {
  const R = RULES[rule], w = { lv, R, t: 0, ring: { x: 480, y: 60, r: lv.r || 78, tx: 480, ty: 60 }, ice: new Float32Array(GW * GH), drift: lv.drift.map((d) => ({ ...d })), walkers: lv.starts.map((s, i) => ({ s, i, safe: s, state: 'walk', wait: 0 })), falls: 0, done: false, wither: lv.bridges.map(() => 0) };
  w.L = len(lv.path); return w;
}
export const river = (lv, p) => lv.rivers.findIndex((r) => nearLine(r.line, p) < r.w / 2);
export const iceAt = (w, p) => { const x = p[0] / CS | 0, y = p[1] / CS | 0; return x >= 0 && y >= 0 && x < GW && y < GH ? w.ice[y * GW + x] : 0; };
const onBridge = (w, p) => w.lv.bridges.findIndex((b) => segD(p, b.a, b.b) < b.w / 2);
const onDrift = (w, p) => w.drift.find((d) => { const q = along(w.lv.rivers[d.river].line, d.s); return Math.hypot(p[0] - q[0], p[1] - q[1]) < d.r; });
export function footing(w, p) {
  if (river(w.lv, p) < 0) return 'land';
  const b = onBridge(w, p); if (b >= 0 && w.wither[b] < .5) return 'bridge';
  if (iceAt(w, p) > 0) return 'ice'; const d = onDrift(w, p); if (d) return d; return null;
}
export function step(w, dt) {
  const { ring: g, lv, R } = w; w.t += dt; const k = Math.min(1, dt * 16); g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (Math.hypot(x * CS + 4 - g.x, y * CS + 4 - g.y) < g.r) w.ice[i] = R.melt; else if (w.ice[i] > 0) w.ice[i] -= dt; }
  lv.bridges.forEach((b, i) => { const c = segD([g.x, g.y], b.a, b.b) < g.r - 6; w.wither[i] += ((c ? 1 : 0) - w.wither[i]) * Math.min(1, dt * 9); });
  for (const d of w.drift) { const r = lv.rivers[d.river], q = along(r.line, d.s); d.frozen = iceAt(w, q) > 0; if (!d.frozen) { const v = r.v * dt; d.s += v; for (const o of w.walkers) if (o.on === d) { o.off = o.off; } const L = len(r.line); if (d.s > L + 60) { d.s = -60; } } }
  for (const o of w.walkers) {
    if (o.state === 'home') continue;
    if (o.state === 'swim') { o.wait -= dt; if (o.wait <= 0) { o.state = 'walk'; o.s = o.safe; } continue; }
    const p = along(lv.path, o.s), f = footing(w, p);
    if (!f) { o.state = 'swim'; o.wait = 1.4; w.falls++; o.at = p; continue; } if (f === 'land') o.safe = o.s;
    o.cold = Math.hypot(p[0] - g.x, p[1] - g.y) < g.r; if (R.sleep && o.cold && f === 'land') { o.state = 'sleep'; continue; }
    const n = o.s + 46 * dt, ah = along(lv.path, o.s + 9), fr = w.walkers.some((q) => q !== o && q.state !== 'home' && q.s > o.s && q.s - o.s < 24);
    if (!fr && footing(w, ah)) { o.s = n; o.state = 'walk'; } else o.state = 'wait';
    if (o.s >= w.L - 2) o.state = 'home';
  }
  if (w.walkers.every((o) => o.state === 'home')) w.done = true;
}
export const LEVELS = [
  { t: '川を輪で凍らせて、旅人を家まで渡らせる', path: [[60, 300], [900, 280]], rivers: [{ line: [[470, -20], [500, 280], [450, 560]], w: 210, v: 60 }], bridges: [], drift: [], starts: [40] },
  { t: '輪が花の橋にかかると、橋は枯れて消える', path: [[50, 300], [430, 300], [520, 200], [910, 200]], rivers: [{ line: [[300, -20], [300, 560]], w: 120, v: 60 }, { line: [[540, -20], [540, 560]], w: 170, v: 60 }], bridges: [{ a: [440, 290], b: [640, 200], w: 60 }], drift: [], starts: [40] },
  { t: '旅人は3人。先頭と後ろで、必要な季節が違う', path: [[40, 380], [330, 330], [600, 260], [920, 240]], rivers: [{ line: [[300, -20], [330, 560]], w: 130, v: 60 }, { line: [[560, -20], [590, 560]], w: 120, v: 60 }], bridges: [{ a: [505, 285], b: [655, 252], w: 60 }], drift: [], starts: [150, 90, 30] },
  { t: '丸太は、凍らせるとその場で止まる', path: [[50, 290], [910, 290]], rivers: [{ line: [[480, -20], [480, 560]], w: 260, v: 70 }], bridges: [], drift: [{ river: 0, s: 40, r: 52 }, { river: 0, s: 300, r: 52 }], starts: [60] },
];
