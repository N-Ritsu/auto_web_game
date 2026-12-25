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
export const UP = { // 波を越えるたびに選ぶ力。数字の増加ではなく、できることを足す
  crack: { ja: '雪崩', d: '押すと、輪の中の雪と氷が一気に溶けて、鉄砲水になる' }, second: { ja: '2つ目の輪', d: '右ボタン（長押し）で、小さな輪を1つ置ける' }, wind: { ja: '北風', d: '輪を速く振ると風が吹き、水と火を押し動かす' }, freeze: { ja: '凍てつき', d: '輪の中に1秒いた火は、4秒のあいだ凍って止まる' }, keep: { ja: '根雪', d: '輪を離しても、雪が6秒のあいだ溶けない。せきを残して離れられる' }, steam: { ja: '湯気', d: '火が水で消えると湯気が出て、近くの火も弱る' },
};
// 火の入口：谷の上と、北の沢
export const ENTRY = [{ ja: '西の谷', p: [[0, 15], [1, 15]] }, { ja: '北の沢', p: [[31, 0], [31, 5], [33, 12]] }, { ja: '南の沢', p: [[22, 29], [22, 25], [22, 18]] }];
export function make(seed = 1) {
  return { h: terrain(), w: new Float32Array(N), ice: new Float32Array(N), snow: new Float32Array(N), warm: new Float32Array(N), fx: new Float32Array(N), fy: new Float32Array(N), t: 0, ring: { x: 9, y: 4, r: 4 }, pin: null, foes: [], village: 10, wave: 0, spawn: [], rest: 8, up: {}, killed: 0, rand: rng(seed), choose: null, over: false, lost: 0, best: 0, flash: 0, ev: [] };
}
// k：0 小さい火（流される）、1 大きい火（流されない。深い水が要る）、2 跳ぶ火（水の上を跳ぶ。凍えさせて弱らせる）。[入口, 種類, 数, 間隔, 遅れ]
const WAVES = [[[0, 0, 6, .35, 0]], [[0, 0, 14, .3, 0]], [[0, 0, 8, .35, 0], [2, 0, 9, .3, 5]], [[0, 1, 2, 3, 0], [1, 0, 12, .35, 3]], [[2, 0, 13, .3, 0], [0, 2, 5, 1, 6], [0, 0, 10, .3, 9]], [[0, 1, 3, 3, 0], [1, 0, 14, .3, 4], [2, 0, 12, .3, 10], [0, 0, 18, .3, 7], [0, 2, 4, 1, 12]]];
export const total = WAVES.length, EVERY = 24;
export const coming = (g) => g.wave < WAVES.length ? [...new Set(WAVES[g.wave].map((q) => q[0]))] : [];
function startWave(g) { for (const [e, k, n, gap, d] of WAVES[g.wave]) for (let i = 0; i < n; i++) g.spawn.push([g.t + d + i * gap, e, k]); g.spawn.sort((a, b) => a[0] - b[0]); g.wave++; g.rest = EVERY; if (g.wave > 1) { const k = Object.keys(UP).filter((n) => !g.up[n]); g.choose = []; while (g.choose.length < Math.min(3, k.length + g.choose.length)) g.choose.push(k.splice(Math.floor(g.rand() * k.length), 1)[0]); } }
const KIND = [{ hp: 2, sp: 2.3, melt: .75 }, { hp: 10, sp: 1.5, melt: 2.4 }, { hp: 2.2, sp: 2.5, melt: .6 }];
// これより浅い水では、火は消えない。ためて、深く速い水にする必要がある
const DEEP = .42;
export function step(g, dt) {
  if (g.over || g.choose) return; g.t += dt; g.ev.length = 0;
  const { h, w, ice, snow, warm, fx, fy, ring } = g, u = g.up, R = ring.r, grow = .36, hold = u.keep ? 6 : .8, cap = 2.4;
  const sx = (ring.x - (g.px ?? ring.x)) / dt, sy = (ring.y - (g.py ?? ring.y)) / dt, gust = u.wind ? Math.min(30, Math.hypot(sx, sy)) : 0; g.px = ring.x; g.py = ring.y;
  if (g.crack) { g.crack = false; if (u.crack && g.t - (g.cr ?? -9) > 5) { g.cr = g.t; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); if (Math.hypot(x - ring.x, y - ring.y) < R) { w[i] += snow[i] * .75 + ice[i]; snow[i] = ice[i] = 0; } } g.thaw = g.t + 1.2; } }
  const active = g.t > (g.thaw || 0);
  // 寒さ：水は凍り、地面には雪が積もる。離れると溶けて水に戻る
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), c = (active && Math.hypot(x - ring.x, y - ring.y) < R) || (g.pin && Math.hypot(x - g.pin.x, y - g.pin.y) < R * .7);
    if (c) { warm[i] = 0; if (w[i] > .02) { const m = Math.min(w[i], dt * 3); w[i] -= m; ice[i] += m; } if (snow[i] < cap) snow[i] += grow * dt; }
    else { warm[i] += dt; if (warm[i] > hold) { const a = Math.min(snow[i], dt * 1.5), b = Math.min(ice[i], dt * 2.2); snow[i] -= a; ice[i] -= b; w[i] += a * .55 + b; } } }
  // 水：面の高さの差で隣へ流れる（管の計算）。雪と氷は地面として扱う
  const g0 = 14, wall = 1;
  for (let k = 0; k < 2; k++) { const d = dt / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), s = h[i] + snow[i] + ice[i] * wall + w[i];
      if (x < W - 1) { const j = i + 1, q = h[j] + snow[j] + ice[j] * wall + w[j]; fx[i] = fx[i] * .985 + (s - q) * g0 * d; }
      if (y < H - 1) { const j = i + W, q = h[j] + snow[j] + ice[j] * wall + w[j]; fy[i] = fy[i] * .985 + (s - q) * g0 * d; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); let o = Math.max(0, x < W - 1 ? fx[i] : 0) + Math.max(0, y < H - 1 ? fy[i] : 0) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - W]) : 0); if (o * d > w[i]) { const z = w[i] / (o * d || 1); if (x < W - 1 && fx[i] > 0) fx[i] *= z; if (y < H - 1 && fy[i] > 0) fy[i] *= z; if (x && fx[i - 1] < 0) fx[i - 1] *= z; if (y && fy[i - W] < 0) fy[i - W] *= z; } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); if (x < W - 1) { const m = fx[i] * d; w[i] -= m; w[i + 1] += m; } if (y < H - 1) { const m = fy[i] * d; w[i] -= m; w[i + W] += m; } }
    for (let y = 0; y < H; y++) w[I(W - 1, y)] *= .7; }
  for (let i = 0; i < N; i++) w[i] = Math.max(0, w[i] - dt * .03);
  // せきの限界：水の重さが壁を削る。深くためるほど早く切れ、切れた所から一気に流れ出す
  g.strain = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = I(x, y), b = snow[i] + ice[i]; if (b < .5 || w[i] > .3) continue; const p = Math.max(w[i - 1], w[i - W], w[i + W]) - .55; if (p > 0) { const m = dt * p * 1.5, a = Math.min(snow[i], m); snow[i] -= a; ice[i] = Math.max(0, ice[i] - (m - a)); g.strain = Math.max(g.strain, p); g.crackAt = [x, y]; } }
  // 火の群れ：谷底を下る。雪の壁は、触れている火の数だけ速く溶ける
  while (g.spawn.length && g.spawn[0][0] <= g.t) { const [, e, k] = g.spawn.shift(), p = ENTRY[e].p[0]; g.foes.push({ e, k, leg: 1, x: p[0] + (e ? (g.rand() - .5) * 1.5 : 0), y: e ? p[1] : valley(0) + (g.rand() - .5) * 3, vx: 0, vy: 0, off: (g.rand() - .5) * 3.2, hp: KIND[k].hp, max: KIND[k].hp, big: k === 1, cold: 0, ice: 0 }); }
  const cell = (x, y) => I(Math.max(0, Math.min(W - 1, Math.round(x))), Math.max(0, Math.min(H - 1, Math.round(y)))); const k0 = g.killed;
  for (const f of g.foes) { const K = KIND[f.k], i = cell(f.x, f.y); let tx = f.x + 1.5, ty = valley(f.x + 1.5) + f.off;
    if (f.e && f.leg < 3) { [tx, ty] = ENTRY[f.e].p[f.leg]; if (Math.hypot(tx - f.x, ty - f.y) < 1.2) f.leg++; }
    const dx = tx - f.x, dy = ty - f.y, l = Math.hypot(dx, dy) || 1; let vx = dx / l * K.sp, vy = dy / l * K.sp;
    const n = cell(f.x + dx / l * .9, f.y + dy / l * .9), rise = snow[n] + ice[n] - snow[i] - ice[i];
    if (rise > .45) { const m = dt * K.melt; for (const c of [n, n + W, n - W]) if (c >= 0 && c < N) { snow[c] = Math.max(0, snow[c] - m); ice[c] = Math.max(0, ice[c] - m); } vx = vy = 0; }
    const c = active && Math.hypot(f.x - ring.x, f.y - ring.y) < R; if (c) { vx *= .6; vy *= .6; f.cold += dt; if (f.k === 2) f.hp -= dt * 1.1; if (u.freeze && f.cold > 1 && f.ice <= 0) { f.ice = 4; f.cold = -1e9; } } else if (f.cold > 0) f.cold = Math.max(0, f.cold - dt);
    if (f.ice > 0) { f.ice -= dt; vx = vy = 0; }
    if (gust > 14 && Math.hypot(f.x - ring.x, f.y - ring.y) < R + 1) { vx += sx * .18; vy += sy * .18; }
    const xi = i % W, cu = (fx[i] + (xi ? fx[i - 1] : 0)) / 2, cv = (fy[i] + (i >= W ? fy[i - W] : 0)) / 2, sp2 = Math.hypot(cu, cv);
    if (w[i] > .12 && f.k !== 2) { const z = Math.max(0, w[i] - (f.big ? .7 : DEEP)); f.hp -= dt * (z * 2.4 + Math.min(4, sp2) * z * 4); const p = Math.min(1, w[i] * (f.big ? .15 : 1.4)); vx = vx * (1 - p) + cu / Math.max(.2, w[i]) * p * .8; vy = vy * (1 - p) + cv / Math.max(.2, w[i]) * p * .8; const m = Math.hypot(vx, vy); if (m > 9) { vx *= 9 / m; vy *= 9 / m; } if (f.hp <= 0 && u.steam) for (const o of g.foes) if (o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 2.5) o.hp -= .8; }
    f.vx += (vx - f.vx) * Math.min(1, dt * 8); f.vy += (vy - f.vy) * Math.min(1, dt * 8); f.x = Math.max(0, f.x + f.vx * dt); f.y = Math.max(0, Math.min(H - 1, f.y + f.vy * dt));
    if (f.hp <= 0) { g.killed++; g.ev.push(['out', f.x, f.y, f.big]); } else if (f.x > W - 3) { f.hp = 0; g.village -= f.big ? 3 : 1; g.lost++; g.ev.push(['burn', f.x, f.y]); } }
  if (gust > 14) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - ring.x, y - ring.y) < R + 1) { const i = I(x, y); if (w[i] > .05) { fx[i] += sx * dt * .7 * w[i]; fy[i] += sy * dt * .7 * w[i]; } }
  g.foes = g.foes.filter((f) => f.hp > 0); if (g.killed > k0) { g.combo = (g.t - (g.lastKill ?? -9) < .8 ? g.combo : 0) + g.killed - k0; g.lastKill = g.t; g.best = Math.max(g.best, g.combo); }
  if (g.village <= 0) { g.over = 'lose'; return; }
  if (g.wave < WAVES.length) { g.rest -= dt; if (g.rest <= 0) startWave(g); } else if (!g.spawn.length && !g.foes.length) g.over = 'win';
}
// 今の輪をどけた時に、水が流れていく道（目安）
export function trace(g) { let x = Math.round(g.ring.x), y = Math.round(g.ring.y); const o = [[x, y]], seen = new Set(); for (let n = 0; n < 40; n++) { let b = null, bz = g.h[I(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y)))]; seen.add(x + ',' + y); for (let r = 1; r < 5 && !b; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = x + i, q = y + j; if (p < 0 || q < 0 || p >= W || q >= H || seen.has(p + ',' + q)) continue; const c = I(p, q), out = Math.hypot(p - g.ring.x, q - g.ring.y) > g.ring.r, z = g.h[c] + (out ? g.snow[c] + g.ice[c] : 0); if (z < bz - .02) { bz = z; b = [p, q]; } } if (!b) break; [x, y] = b; o.push(b); } return o; }
export function pick(g, n) { g.up[n] = (g.up[n] || 0) + 1; g.choose = null; }
