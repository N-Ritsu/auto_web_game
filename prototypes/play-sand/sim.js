// 鳴る板と砂。板は 0〜1 の正方形。震えない線（u=0）に砂が集まる
export const wave = (n, m, x, y) => { const p = Math.PI; return [Math.cos(n * p * x) * Math.cos(m * p * y), Math.cos(m * p * x) * Math.cos(n * p * y)]; };
export const NOTES = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]];
export function make(lv, N = 5000, rnd = Math.random) {
  const s = { lv, N, x: new Float32Array(N), y: new Float32Array(N), st: new Uint8Array(N), // 0 板の上 / 1 くぼみ / 2 失った
    a: 1, b: 0, note: lv.notes[0], on: 0, p: [.5, .5], t: 0, got: lv.cups.map(() => 0), lost: 0 };
  for (let i = 0; i < N; i++) { for (let k = 0; k < 50; k++) { const c = lv.sand ? lv.sand[i % lv.sand.length] : null; let x, y; if (c) { const r = Math.sqrt(rnd()) * c[2], t = rnd() * 6.283; x = c[0] + r * Math.cos(t); y = c[1] + r * Math.sin(t); } else { x = .03 + .94 * rnd(); y = .03 + .94 * rnd(); } s.x[i] = x; s.y[i] = y; if ([...lv.cups, ...lv.pits].every((q) => Math.hypot(q[0] - x, q[1] - y) > q[2] + .01)) break; } }
  return s;
}
// 指で押さえた所 p で u=0 になるように、同じ高さの2つの震え方を混ぜる
export function mix(s, dt) {
  const [n, m] = NOTES[s.note], [A, B] = wave(n, m, s.p[0], s.p[1]), L = Math.hypot(A, B); if (L < .02) return;
  let a = B / L, b = -A / L; if (a * s.a + b * s.b < 0) { a = -a; b = -b; }
  const k = Math.min(1, dt * 14); s.a += (a - s.a) * k; s.b += (b - s.b) * k; const q = Math.hypot(s.a, s.b) || 1; s.a /= q; s.b /= q;
}
export function field(s, x, y) { const [A, B] = wave(...NOTES[s.note], x, y); return s.a * A + s.b * B; }
export function step(s, dt, rnd = Math.random) {
  s.t += dt; s.on += ((s.hold ? 1 : 0) - s.on) * Math.min(1, dt * 12); if (s.hold) mix(s, dt); if (s.on < .02) return;
  const [n, m] = NOTES[s.note], P = Math.PI, { a, b, lv } = s, V = .42 * s.on;
  for (let i = 0; i < s.N; i++) {
    if (s.st[i]) continue; const x = s.x[i], y = s.y[i];
    const cnx = Math.cos(n * P * x), cmx = Math.cos(m * P * x), cny = Math.cos(n * P * y), cmy = Math.cos(m * P * y);
    const u = a * cnx * cmy + b * cmx * cny;
    const gx = -P * (a * n * Math.sin(n * P * x) * cmy + b * m * Math.sin(m * P * x) * cny), gy = -P * (a * m * cnx * Math.sin(m * P * y) + b * n * cmx * Math.sin(n * P * y));
    const g2 = gx * gx + gy * gy + .8, k = -u / g2; let dx = k * gx * 9, dy = k * gy * 9; const d = Math.hypot(dx, dy); if (d > V) { dx *= V / d; dy *= V / d; }
    const j = (.05 + .5 * Math.min(1, Math.abs(u))) * s.on * Math.sqrt(dt) * .055;
    let X = x + dx * dt * s.on + (rnd() - .5) * j, Y = y + dy * dt * s.on + (rnd() - .5) * j;
    X = X < .012 ? .012 : X > .988 ? .988 : X; Y = Y < .012 ? .012 : Y > .988 ? .988 : Y;
    s.x[i] = X; s.y[i] = Y;
    for (let c = 0; c < lv.cups.length; c++) { const q = lv.cups[c]; if ((X - q[0]) ** 2 + (Y - q[1]) ** 2 < q[2] * q[2]) { s.st[i] = 1; s.got[c]++; } }
    for (const q of lv.pits) if ((X - q[0]) ** 2 + (Y - q[1]) ** 2 < q[2] * q[2]) { s.st[i] = 2; s.lost++; }
  }
}
export const LEVELS = [
  { t: '板を押さえて鳴らす。指の下を砂の線が通る。光るくぼみに砂を集める', notes: [0], cups: [[.5, .5, .06]], pits: [], sand: null, need: .7 },
  { t: 'くぼみは2つ。どちらも満たす', notes: [0, 2], cups: [[.25, .3, .05], [.75, .7, .05]], pits: [], sand: null, need: .7 },
  { t: '黒い穴に落とさない', notes: [0, 2], cups: [[.5, .2, .055]], pits: [[.5, .62, .06]], sand: null, need: .6 },
  { t: '音は3つ', notes: [1, 2, 3], cups: [[.2, .2, .05], [.8, .8, .05]], pits: [[.8, .2, .05], [.2, .8, .05]], sand: null, need: .6 },
];
