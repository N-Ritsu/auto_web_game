// 雪解けの谷：高さのある地面・量のある水・積もる雪。画面とは無関係に計算する（監修の試作）
export const W = 48, H = 30, N = W * H, I = (x, y) => y * W + x;
export function rng(s) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// 谷：左の高い所から右の村へ下る。真ん中に谷底、上に2つの沢と水たまりになるくぼ地
export function terrain() {
  const h = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 15 + 3.5 * Math.sin(x * .16) - 1.5 * Math.sin(x * .33), d = Math.abs(y - v); // 谷底からの距離
    let z = 9 - x * .15 + Math.max(0, d - 2.2) * .62;
    for (const [cx, cy, r, k] of [[9, 4, 4, 2.6], [22, 26, 4, 2.4], [31, 5, 3.6, 2.2]]) { const q = Math.hypot(x - cx, y - cy); if (q < r) z -= k * (1 - (q / r) ** 2); }
    for (const [ax, ay, bx, by] of [[9, 4, 12, 13], [22, 26, 22, 18], [31, 5, 33, 13]]) { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))), q = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t); if (q < 1.3) z -= .9; }
    h[I(x, y)] = z;
  } return h;
}
export const valley = (x) => 15 + 3.5 * Math.sin(x * .16) - 1.5 * Math.sin(x * .33);
export const UP = { // 波を越えるたびに選ぶ力
  wide: { ja: '大きな輪', d: '輪が2割大きくなる' }, cold: { ja: '厳しい寒さ', d: '雪が5割速く積もる' }, keep: { ja: '根雪', d: '輪を離しても、雪が溶けはじめるまで長くかかる' }, ice: { ja: '氷の壁', d: '凍った水が、より高い水をせき止める' }, second: { ja: '2つ目の輪', d: 'クリックした所に、輪がもう1つ残る' }, frost: { ja: '霜焼け', d: '輪の中の火は、ずっと遅くなり、弱る' },
};
export function make(seed = 1) {
  return { h: terrain(), w: new Float32Array(N), ice: new Float32Array(N), snow: new Float32Array(N), warm: new Float32Array(N), fx: new Float32Array(N), fy: new Float32Array(N), t: 0, ring: { x: 9, y: 4, r: 4 }, pin: null, foes: [], village: 10, wave: 0, spawn: [], rest: 8, up: {}, killed: 0, rand: rng(seed), choose: null, over: false, lost: 0, best: 0, flash: 0, ev: [] };
}
const WAVES = [{ n: 5, gap: .5 }, { n: 12, gap: .4 }, { n: 14, gap: 1.1, big: 1 }, { n: 26, gap: .3 }, { n: 24, gap: .7, big: 3 }, { n: 44, gap: .4, big: 5 }];
export const total = WAVES.length;
function startWave(g) { const q = WAVES[g.wave]; g.wave++; g.spawn = []; for (let i = 0; i < q.n; i++) g.spawn.push([g.t + i * q.gap, 0]); for (let i = 0; i < (q.big || 0); i++) g.spawn.push([g.t + 3 + i * 3, 1]); g.spawn.sort((a, b) => a[0] - b[0]); g.active = true; }
// これより浅い水では、火は消えない。ためて、深く速い水にする必要がある
const DEEP = .42;
export function step(g, dt) {
  if (g.over || g.choose) return; g.t += dt; g.ev.length = 0;
  const { h, w, ice, snow, warm, fx, fy, ring } = g, u = g.up, R = ring.r * (1 + .2 * (u.wide || 0)), grow = .34 * (1 + .5 * (u.cold || 0)), hold = 1.2 + 4 * (u.keep || 0), cap = 2.6;
  // 寒さ：水は凍り、地面には雪が積もる。離れると溶けて水に戻る
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), c = Math.hypot(x - ring.x, y - ring.y) < R || (g.pin && Math.hypot(x - g.pin.x, y - g.pin.y) < R * .8);
    if (c) { warm[i] = 0; if (w[i] > .02) { const m = Math.min(w[i], dt * 3); w[i] -= m; ice[i] += m; } if (snow[i] < cap) snow[i] += grow * dt; }
    else { warm[i] += dt; if (warm[i] > hold) { const a = Math.min(snow[i], dt * 1.5), b = Math.min(ice[i], dt * 2.2); snow[i] -= a; ice[i] -= b; w[i] += a * .55 + b; } } }
  // 水：面の高さの差で隣へ流れる（管の計算）。雪と氷は地面として扱う
  const g0 = 14, wall = 1 + .5 * (u.ice || 0);
  for (let k = 0; k < 2; k++) { const d = dt / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), s = h[i] + snow[i] + ice[i] * wall + w[i];
      if (x < W - 1) { const j = i + 1, q = h[j] + snow[j] + ice[j] * wall + w[j]; fx[i] = fx[i] * .985 + (s - q) * g0 * d; }
      if (y < H - 1) { const j = i + W, q = h[j] + snow[j] + ice[j] * wall + w[j]; fy[i] = fy[i] * .985 + (s - q) * g0 * d; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); let o = Math.max(0, x < W - 1 ? fx[i] : 0) + Math.max(0, y < H - 1 ? fy[i] : 0) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - W]) : 0); if (o * d > w[i]) { const z = w[i] / (o * d || 1); if (x < W - 1 && fx[i] > 0) fx[i] *= z; if (y < H - 1 && fy[i] > 0) fy[i] *= z; if (x && fx[i - 1] < 0) fx[i - 1] *= z; if (y && fy[i - W] < 0) fy[i - W] *= z; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); if (x < W - 1) { const m = fx[i] * d; w[i] -= m; w[i + 1] += m; } if (y < H - 1) { const m = fy[i] * d; w[i] -= m; w[i + W] += m; } }
    for (let y = 0; y < H; y++) w[I(W - 1, y)] *= .7; }
  for (let i = 0; i < N; i++) w[i] = Math.max(0, w[i] - dt * .03);
  // 火の群れ：谷底を下る。雪と氷の段は越えられず、溶かしながら進む
  while (g.spawn.length && g.spawn[0][0] <= g.t) { const [, big] = g.spawn.shift(); const y = valley(0) + (g.rand() - .5) * 3; g.foes.push({ x: 0, y, vx: 0, vy: 0, off: (g.rand() - .5) * 3.2, hp: big ? 11 : 2, max: big ? 11 : 2, big, wet: 0 }); }
  const cell = (x, y) => I(Math.max(0, Math.min(W - 1, Math.round(x))), Math.max(0, Math.min(H - 1, Math.round(y)))); let k0 = g.killed;
  for (const f of g.foes) { const i = cell(f.x, f.y), sp = f.big ? 1.5 : 2.1, a = valley(f.x + 1.5) + f.off, dx = 1.5, dy = a - f.y, l = Math.hypot(dx, dy) || 1; let vx = dx / l * sp, vy = dy / l * sp;
    const n = cell(f.x + vx / sp * .7, f.y + vy / sp * .7), rise = snow[n] + ice[n] - snow[i] - ice[i]; // 雪の壁
    if (rise > .5) { snow[n] = Math.max(0, snow[n] - dt * (f.big ? .9 : .28)); ice[n] = Math.max(0, ice[n] - dt * (f.big ? .5 : .12)); w[n] += dt * .1; vx = vy = 0; f.hp -= dt * .05; f.blocked = true; } else f.blocked = false;
    const cold = Math.hypot(f.x - ring.x, f.y - ring.y) < R; if (cold) { const s = u.frost ? .3 : .7; vx *= s; vy *= s; f.hp -= dt * (u.frost ? .5 : .08); }
    const xi = i % W, cu = (fx[i] + (xi ? fx[i - 1] : 0)) / 2, cv = (fy[i] + (i >= W ? fy[i - W] : 0)) / 2, sp2 = Math.hypot(cu, cv); f.wet = w[i];
    // 深さと勢いの両方で消える。浅い水では、ほとんど減らない
    if (w[i] > .12) { const z = Math.max(0, w[i] - DEEP); f.hp -= dt * (z * 2.4 + Math.min(4, sp2) * z * 4); const p = Math.min(1, w[i] * (f.big ? .5 : 1.4)); vx = vx * (1 - p) + cu / Math.max(.2, w[i]) * p * .8; vy = vy * (1 - p) + cv / Math.max(.2, w[i]) * p * .8; const m = Math.hypot(vx, vy); if (m > 9) { vx *= 9 / m; vy *= 9 / m; } }
    f.vx += (vx - f.vx) * Math.min(1, dt * 8); f.vy += (vy - f.vy) * Math.min(1, dt * 8); f.x = Math.max(0, f.x + f.vx * dt); f.y = Math.max(0, Math.min(H - 1, f.y + f.vy * dt));
    if (f.hp <= 0) { g.killed++; g.ev.push(['out', f.x, f.y, f.big]); } else if (f.x > W - 3) { f.hp = 0; g.village -= f.big ? 3 : 1; g.lost++; g.ev.push(['burn', f.x, f.y]); } }
  g.foes = g.foes.filter((f) => f.hp > 0); if (g.killed > k0) { g.combo = (g.t - (g.lastKill ?? -9) < .8 ? g.combo : 0) + g.killed - k0; g.lastKill = g.t; g.best = Math.max(g.best, g.combo); }
  if (g.village <= 0) { g.over = 'lose'; return; }
  if (!g.active) { g.rest -= dt; if (g.rest <= 0) startWave(g); } else if (!g.spawn.length && !g.foes.length) { g.active = false; g.rest = 7; if (g.wave >= WAVES.length) g.over = 'win'; else { const k = Object.keys(UP).filter((n) => !(n === 'second' && u.second) && !(n === 'frost' && u.frost) && !(n === 'second' && g.wave < 2)); g.choose = []; while (g.choose.length < 3) { const c = k.splice(Math.floor(g.rand() * k.length), 1)[0]; g.choose.push(c); } } }
}
export function pick(g, n) { g.up[n] = (g.up[n] || 0) + 1; g.choose = null; }
