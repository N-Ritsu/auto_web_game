// 「熱を運ぶ」水の版。計算だけ。高くなれるのは水だけ：溶かす → ためる → 凍らせて歩く
// 熱はなくならず、移るだけ。水を凍らせると、その熱が体に入る。氷を溶かすと、同じだけ体から出る
export const GW = 84, GH = 44, N = GW * GH, SEA = -1;
export const at = (x, y) => Math.max(0, Math.min(GH - 1, y | 0)) * GW + Math.max(0, Math.min(GW - 1, x | 0));
export const R = {
  r: 2.3, wide: 2.9, reach: 9, step: 1.2, grav: 9, max: 20,
  ground: .3, regrow: .03,           // 明るい地面1升が持つ熱と、戻る速さ
  cSnow: .25, cIce: .5, cSteam: 1.5, cOld: .45, cSea: .45,
  freeze: .85, melt: 1.8,            // 1秒に凍る・溶ける厚み
  thick: .12,                        // これより厚い氷に乗れる
  snowMelt: .05, iceMelt: .1,       // 明るい土地で溶ける速さ
  lift: [0, 2.3, 3, 5.2],          // 温める強さごとの、湯気が持ち上げる高さの上限
  flow: [0, 2.5, 9, 99],               // 冷やす強さごとの、凍らせられる流れの強さ
  seaIce: [0, .03, .05, .32],
  puff: 10,                          // 水1から立つ湯気の高さ
  drain: .2, swim: 2.5,              // 暗い土地で・冷たい水の中で、体から逃げる熱（毎秒）
};
export const FLOE = -.28;
const sea = (w, i) => w.G[i] <= SEA, held = (w, i) => sea(w, i) && w.I[i] > .06;
// 氷には2つの形がある。浮く氷（B=0）：水面に張り、水位といっしょに上下する。底まで凍った氷（B=1）：動かず、せきになる
const bed = (w, i) => w.G[i] + w.P[i] + (w.B[i] ? w.I[i] : 0);       // 水が通れる一番低い高さ
const head = (w, i) => w.G[i] <= SEA ? SEA : w.G[i] + w.P[i] + w.I[i] + w.W[i]; // 水（か氷）の上の面
export const floats = (w, i) => !w.B[i] && w.I[i] > .01 && w.W[i] > .01;
export const solid = (w, i) => sea(w, i) ? (held(w, i) ? FLOE : SEA) : (floats(w, i) ? (w.I[i] > R.thick ? head(w, i) : w.G[i] + w.P[i]) : w.G[i] + w.P[i] + w.I[i]) + Math.min(.25, w.S[i]); // 雪には沈むので、足場にならない
export const open = (w, i) => floats(w, i) && w.I[i] > R.thick ? 0 : w.W[i]; // 体がつかる水の深さ
// 絵のための値：浮く氷は、下の水ごと1つの氷のかたまりとして見せる。I＝氷の厚み、W＝氷のない水の深さ
export function show(w) { const o = (w.show ??= { I: f32(), W: f32() }); for (let i = 0; i < N; i++) { const f = floats(w, i) && w.I[i] > .04; o.I[i] = f ? w.I[i] + w.W[i] : w.I[i]; o.W[i] = f ? 0 : w.W[i]; } return o; }
const f32 = () => new Float32Array(N);

export function make(map) {
  const w = {
    map, t: 0, G: map.G.slice(), P: map.P.slice(), S: map.S.slice(), I: map.I.slice(), W: map.W.slice(), B: new Uint8Array(N), V: f32(), M: map.M.slice(), T: f32(), A: f32(), melt: f32(),
    fx: f32(), fy: f32(), springs: map.springs, pow: { cold: 1, warm: 1 }, heat: 0, max: R.max, falls: 0, hurt: 0, chill: 0, choice: null, won: false, events: [], used: { snow: 0, steam: 0, burn: 0, ice: 0, melt: 0, dam: 0 },
    ring: { x: map.start[0], y: map.start[1] - 3, on: 0, r: R.r },
    me: { x: map.start[0], y: map.start[1], vx: 0, vy: 0, h: 0, safe: [...map.start] },
    things: map.things.map((t) => ({ vx: 0, vy: 0, h: 0, fire: 0, burn: 0, gone: 0, home: [t.x, t.y], ...t })),
    lamps: map.lamps.map((l) => ({ grow: 0, given: false, fire: 0, ...l, got: !!l.fire })),
  };
  for (let i = 0; i < N; i++) if (w.I[i] > .01 && w.W[i] < .01) w.B[i] = 1;
  for (const l of w.lamps) if (l.got) l.grow = l.R;
  warmth(w, 0); for (let i = 0; i < (map.settle ?? 600); i++) water(w, 1 / 30);
  w.me.h = stand(w, w.me.x, w.me.y); for (const t of w.things) t.h = base(w, t);
  w.L = w.A; w.t = .01; w.events.length = 0; return w;
}
const say = (w, kind, i, k = 1) => { if (w.events.length < 60) w.events.push({ kind, i, k }); };

// 灯籠がともると、明るい土地が輪になって広がる。消えると縮む
function warmth(w, dt) {
  const { A, T, G } = w, on = [];
  for (const l of w.lamps) { if (l.camp) l.fire = Math.min(l.need, l.fire + .5 * dt); l.grow = l.got ? Math.min(l.R, l.grow + dt * 3.2) : Math.max(0, l.grow - dt * 3.2); if (l.grow > .1 && !l.tower) on.push([l.x, l.y, l.grow]); }
  for (const t of w.things) if (t.burn > 0) on.push([t.x, t.y, 3.2]);
  for (let i = 0; i < N; i++) {
    const x = i % GW + .5, y = (i / GW | 0) + .5; let a = 0;
    for (const o of on) a = Math.max(a, Math.min(1, (o[2] - Math.hypot(x - o[0], y - o[1])) / 1.6)); w.melt[i] = a; if (w.won) a = Math.max(a, Math.min(1, (w.t - w.wonAt) / 8));
    if (a > A[i] + .001 || !dt) T[i] = Math.max(T[i], a);
    A[i] = Math.max(0, a); if (G[i] <= SEA) { T[i] = 0; continue; }
    T[i] = T[i] < A[i] ? Math.min(A[i], T[i] + R.regrow * dt) : Math.max(A[i], T[i] - .02 * dt);
  }
}
const C = f32();
const near4 = [GW, -GW, 1, -1];
const flux = (w, i) => (Math.abs(w.fx[i]) + Math.abs(w.fx[i - 1] || 0) + Math.abs(w.fy[i]) + Math.abs(w.fy[i - GW] || 0)) / 2;

// 何もしなくても進む変化：明るい土地では雪と氷が溶ける。湯気は冷えて、雪か水に戻る
function nature(w, dt) {
  const { S, I, W, G, V, A, M, P, B } = w;
  for (let i = 0; i < N; i++) {
    if (G[i] <= SEA) { S[i] = W[i] = 0; I[i] = Math.max(0, I[i] - .011 * dt); V[i] = Math.max(0, V[i] - .9 * dt); continue; }
    if (V[i] > 0) { const v = Math.min(V[i], .9 * dt); V[i] -= v; if (W[i] > .05 || A[i] > .3) W[i] += v / R.puff; else S[i] += v / R.puff * 2; }
    if (A[i] > .3) { const s = Math.min(S[i], R.snowMelt * dt * A[i]), c = w.melt[i] > .3 ? Math.min(I[i], R.iceMelt * dt * w.melt[i]) : 0; S[i] -= s; I[i] -= c; W[i] += s * .5 + c; }
    if (W[i] > 0 && W[i] < .05 && flux(w, i) < .06) W[i] = Math.max(0, W[i] - .012 * dt); // 浅い水たまりは、しみこんで消える
    if (B[i] && I[i] < .02) B[i] = 0;
    M[i] += (Math.max(w.map.M[i], W[i] > .03 ? 1 : 0, A[i] > .4 ? .55 : 0) - M[i]) * dt * .4;
  }
  // 湯気は横へ広がる。届くのは、湯気の上の面より低い所だけ（崖の上へ、水を運べる）
  C.set(V); for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x; if (V[i] < .15) continue; const a = Math.max(-.3, head(w, i)); for (const o of near4) { const j = i + o, top = a + V[i], b = Math.max(-.3, head(w, j)); if (b + V[j] >= top || b > top - .3) continue; const q = Math.min(V[i], top - b - V[j]) * .5 * dt; C[i] -= q; C[j] += q; } } V.set(C);
}
// 輪：1＝吸う（冷やす）、2＝吐く（温める）。したいことを先に全部足し、手持ちの熱に合わせて一律に縮める
function season(w, dt) {
  const { ring: g, S, I, W, G, V, P, T, B } = w, mode = g.on, c = w.pow.cold, h = w.pow.warm, list = []; if (!mode) return; let use = 0, icy = 0;
  for (let y = Math.max(1, g.y - g.r - 1 | 0); y < Math.min(GH - 1, g.y + g.r + 1); y++) for (let x = Math.max(1, g.x - g.r - 1 | 0); x < Math.min(GW - 1, g.x + g.r + 1); x++) {
    const i = y * GW + x, d = Math.hypot(x + .5 - g.x, y + .5 - g.y) / g.r; if (d >= 1) continue;
    if (mode === 1) {
      if (G[i] <= SEA) { const cap = R.seaIce[c], f = Math.min(cap - I[i], .9 * dt); if (c < 3) { if (I[i] > cap - .006) { I[i] = 0; say(w, 'crack', i); w.weak = 'sea'; } else if (f > 0) I[i] += f * .25; } else if (f > 0) { list.push([i, 1, f]); use += f * R.cSea; } continue; }
      const q = Math.min(T[i], 1.2 * dt); if (q > 0) { list.push([i, 2, q]); use += q * R.ground; }
      if (W[i] > .003) { if (flux(w, i) > R.flow[c]) { w.weak = 'flow'; if (Math.random() < dt * 1.5) say(w, 'crack', i); } else { const f = Math.min(W[i], R.freeze * dt); list.push([i, 3, f]); use += f * R.cIce; } }
    } else {
      if (G[i] <= SEA) { const f = Math.min(I[i], 3 * dt); if (f > 0) { list.push([i, 1, f]); use += f * .6; } else if (h > 2 && V[i] < R.lift[h]) { const e = .2 * dt; list.push([i, 6, e]); use += e * R.cSteam; } continue; }
      const s = Math.min(S[i], 5 * dt), k = Math.min(I[i], R.melt * dt); if (s) { list.push([i, 2, s]); use += s * R.cSnow; if (S[i] > .3) continue; } if (k) { list.push([i, 3, k]); use += k * R.cIce; if (I[i] > .1) icy++; continue; }
      if (P[i] > 0) { if (h < 2) { w.weak = 'old'; if (Math.random() < dt * 2) say(w, 'sweat', i); use += .25 * dt; } else { const p = Math.min(P[i], 1.3 * (h - 1) * dt); list.push([i, 5, p]); use += p * R.cOld; } continue; }
      if (W[i] > .05) { if (V[i] < Math.min(R.lift[h], .4 + 1.8 * W[i])) { const e = Math.min(W[i], .9 * dt); list.push([i, 6, e]); use += e * R.cSteam; } continue; } // 深い水ほど、湯気が高く立つ
      if (T[i] < 1 && W[i] < .02) { const q = Math.min(1 - T[i], .15 * dt); list.push([i, 4, q]); use += q * R.ground; }
    }
  }
  if (icy > 1) for (let n = list.length - 1; n >= 0; n--) if (list[n][1] === 6 && G[list[n][0]] > SEA) { use -= list[n][2] * R.cSteam; list.splice(n, 1); } // 氷が残っているうちは、熱は氷を溶かすのに使われ、湯気にならない
  if (use <= 0) return; const room = mode === 1 ? w.max - w.heat : w.heat, k = Math.min(1, room / use); if (k <= .0001 && mode === 2) { w.weak = 'empty'; return; }
  w.heat = Math.max(0, Math.min(w.max, w.heat + (mode === 1 ? use : -use) * k)); if (mode === 2 && !icy && rise(w) > 0 && rise(w) < 1.1 && Math.hypot(g.x - w.me.x, g.y - w.me.y) < g.r) w.weak = 'shallow';
  if (mode === 1 && k < 1 && !w.weak) { w.spill = w.t; if ((w.fullFor = (w.fullFor || 0) + dt) < 3) w.weak = 'full'; }
  for (const [i, kind, q0] of list) { const q = mode === 1 && kind !== 2 ? q0 : q0 * k;
    if (mode === 1) { if (kind === 1) I[i] += q; else if (kind === 2) T[i] -= q; else { W[i] -= q; I[i] += q; w.used.ice += q; if (W[i] < .015) { if (!B[i] && G[i] > SEA) w.used.dam++; B[i] = 1; I[i] += W[i]; W[i] = 0; } } }
    else if (kind === 1) I[i] -= q; else if (kind === 2) { S[i] -= q; W[i] += q * .5; } else if (kind === 3) { I[i] -= q; W[i] += q; w.used.melt += q; if (I[i] < .02) B[i] = 0; } else if (kind === 4) T[i] += q; else if (kind === 5) { P[i] -= q; W[i] += q * .45; } else { if (G[i] > SEA) W[i] -= q; w.used.steam += q; V[i] = Math.min(R.lift[h] + .3, V[i] + q * (G[i] > SEA ? R.puff * 1.6 : 50)); }
  }
}
const HD = f32(), BD = f32();
export function water(w, dt) {
  const { W, fx, fy, G, A } = w;
  for (const s of w.springs) { const i = at(s.x, s.y); if ((s.always || A[i] > .5) && head(w, i) < (s.top ?? 99)) W[i] += s.q * dt; }
  for (let i = 0; i < N; i++) { HD[i] = head(w, i); BD[i] = G[i] <= SEA ? -9 : bed(w, i); }
  const damp = Math.max(0, 1 - .25 * dt), pipe = (i, j, f) => { const a = HD[i], b = HD[j]; f = f * damp + (a - b) * R.grav * dt; if (f > 0 && BD[j] >= a - .001) f = 0; if (f < 0 && BD[i] >= b - .001) f = 0; return Math.max(-7, Math.min(7, f)); };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (x < GW - 1) fx[i] = pipe(i, i + 1, fx[i]); if (y < GH - 1) fy[i] = pipe(i, i + GW, fy[i]); }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; let o = Math.max(0, fx[i]) + Math.max(0, fy[i]) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - GW]) : 0); o *= dt; if (o > W[i] && o > 0) { const k = W[i] / o; if (fx[i] > 0) fx[i] *= k; if (fy[i] > 0) fy[i] *= k; if (x && fx[i - 1] < 0) fx[i - 1] *= k; if (y && fy[i - GW] < 0) fy[i - GW] *= k; } }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (G[i] <= SEA) { W[i] = 0; continue; } W[i] += dt * ((x ? fx[i - 1] : 0) - fx[i] + (y ? fy[i - GW] : 0) - fy[i]); if (W[i] < 0) W[i] = 0; }
}

// 立てる高さ：深い水では浮く。湯気は持ち上げる。物の上にも乗れる
export function stand(w, x, y, skip, dry) { // dry：湯気を数えない
  const i = at(x, y); let h = solid(w, i); if (sea(w, i) && !(w.V[i] > .25)) return h; const q = open(w, i); if (q > .55) h += q - .35; if (!dry && w.V[i] > .25) h += Math.min(R.lift[w.pow.warm], w.V[i]);
  for (const t of w.things) if (t !== skip && !t.gone && Math.abs(t.x - x) < .62 && Math.abs(t.y - y) < .62) h = Math.max(h, t.h + t.size); return h;
}
const current = (w, x, y) => { const i = at(x, y), d = Math.max(.3, w.W[i]); return [((w.fx[i] || 0) + (w.fx[i - 1] || 0)) / 2 / d, ((w.fy[i] || 0) + (w.fy[i - GW] || 0)) / 2 / d]; };
const base = (w, t) => { const i = at(t.x, t.y), q = open(w, i); return solid(w, i) + (w.V[i] > .25 ? Math.min(3.5, w.V[i]) : 0) + (q > .3 ? q - .25 : 0); };
// いまの足もとの水から湯気を立てると、どこまで上がれるか（氷の上なら、溶かした後の高さ）。水がなければ0
export function rise(w) { const i = at(w.me.x, w.me.y), d = sea(w, i) ? 0 : w.W[i] + (w.P[i] ? 0 : w.I[i]); return d > .05 ? Math.min(R.lift[w.pow.warm], .4 + 1.8 * d) : 0; }
export function whyNot(w, l) { const i = at(l.x, l.y), m = w.me; return w.W[i] + w.I[i] > .5 && !l.given ? 'sunk' : flux(w, i) > 1.5 && !l.camp ? 'fall' : Math.hypot(l.x - m.x, l.y - m.y) > 4.5 ? 'far' : w.G[i] - m.h > 1.25 ? 'low' : w.heat <= 0 ? 'cold' : ''; }
export const can = (w, kind) => w.pow[kind] < (w.ring.r > R.r ? 3 : 2);
function gift(w, l) { if (!l.gift) return; const c = can(w, 'cold'), h = can(w, 'warm'); if (c && h) w.choice = l; else if (c || h) grow(w, c ? 'cold' : 'warm'); else if (w.ring.r === R.r) { w.ring.r = R.wide; w.gift = { kind: 'wide', t: w.t }; } }
function grow(w, kind) { w.pow[kind]++; w.gift = { kind, t: w.t }; say(w, 'power', at(w.me.x, w.me.y)); }
export function choose(w, kind) { if (!w.choice || !can(w, kind)) return; w.choice = null; grow(w, kind); }

export function step(w, dt, dir) {
  if (w.choice) return; w.t += dt; if (w.hurt > 0) { w.hurt -= dt; dir = [0, 0]; }
  const g = w.ring, m = w.me; { const dx = g.x - m.x, dy = g.y - m.y, d = Math.hypot(dx, dy); w.out = d > R.reach + .6; if (d > R.reach) { g.x = m.x + dx / d * R.reach; g.y = m.y + dy / d * R.reach; } }
  // 輪が灯籠・燃える箱を囲んでいる間は、熱はそれとだけ行き来する
  const to = (q) => { const up = q.tower ? 7 : q.need && !q.camp ? 1.6 : .4, dy = q.y - g.y; return Math.hypot(q.x - g.x, dy > up ? dy - up : Math.min(0, dy)); };
  w.aim = w.lamps.find((l) => to(l) < g.r * .9 && (g.on !== 1 || l.camp)) || w.things.find((t) => !t.gone && to(t) < .8 && (g.on !== 1 || t.burn) && open(w, at(t.x, t.y)) < .3) || null;
  const l = w.aim; w.why = l && l.need && !l.got ? whyNot(w, l) : ''; let hold = false;
  if (l && g.on) hold = l.need ? (g.on === 2 ? l.fire < l.need && (!w.why || w.why === 'far' && w.W[at(l.x, l.y)] < .05 && w.I[at(l.x, l.y)] < .05) : l.fire > .02) : true;
  w.weak = ''; if (w.out && g.on) w.weak = 'reach'; else if (hold) store(w, l, g.on, dt); else season(w, dt);
  lamps(w, dt); warmth(w, dt); nature(w, dt); water(w, dt / 2); water(w, dt / 2); walk(w, dt, dir); body(w, dt); for (const t of w.things) thing(w, t, dt);
}
// 灯籠は、水に沈むか、強い流れをかぶると消える。光が広がりきると、力をくれる
function lamps(w, dt) {
  for (const l of w.lamps) { if (!l.got || l.camp) continue; const i = at(l.x, l.y), wet = w.W[i] + w.I[i] > .5 || flux(w, i) > 1.5;
    if (wet && !l.last && !l.given) { l.fire -= 5 * dt; if (l.fire <= 0) { l.fire = 0; l.got = false; w.doused = { id: l.id, t: w.t }; say(w, 'out', i); } continue; } l.fire = Math.min(l.need, l.fire + 3 * dt);
    if (!l.given && w.t - l.litAt > (l.hold || .8)) { l.given = true; gift(w, l); } }
}
function store(w, l, on, dt) {
  if (l.need) {
    if (on === 1) { const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; }
    else if (!w.why) { const f = Math.min(w.heat, 9 * dt, l.need - l.fire); l.fire += f; w.heat -= f; if (!l.got && l.fire >= l.need - .01) { l.got = true; l.litAt = w.t; say(w, 'lit', at(l.x, l.y)); if (l.last) { w.won = true; w.wonAt = w.t; } } }
  } else if (l.burn > 0) { if (on === 1) { const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; if (l.fire < .1) l.burn = Math.min(l.burn, .3); } }
  else if (on === 2) { const f = Math.min(w.heat, 5 * dt); w.heat -= f; l.fire += f; if (l.fire > 1.5) { l.burn = 40; l.fire = 13; w.used.burn++; say(w, 'burn', at(l.x, l.y)); } } // 木箱は、1.5 の熱で燃えだし、13 の熱を出す
}
function walk(w, dt, dir) {
  const m = w.me, i = at(m.x, m.y), q = open(w, i), ice = w.I[i] > .05 && w.S[i] < .1 && q < .05, deep = q > .55, sp = deep ? 2.1 : q > .12 ? 3.5 : w.S[i] > .5 ? 3.4 : 4.6, L = Math.hypot(...dir) || 1, k = Math.min(1, dt * (ice ? (dir[0] || dir[1] ? 3.5 : 6) : deep ? 3 : 14));
  m.vx += (dir[0] / L * sp - m.vx) * k; m.vy += (dir[1] / L * sp - m.vy) * k;
  const [fx, fy] = q > .12 ? current(w, m.x, m.y) : [0, 0], fk = deep ? 1.15 : (q < .24 ? .25 : Math.min(1.1, q * 1.2 + flux(w, i) * .3)); move(w, m, (m.vx + fx * fk) * dt, (m.vy + fy * fk) * dt);
  const h = stand(w, m.x, m.y); m.h += Math.max(-9 * dt, Math.min(6 * dt, h - m.h)); const j = at(m.x, m.y); w.swim = open(w, j) > .55 && m.h < head(w, j);
  if (sea(w, j) && !held(w, j) && m.h < -.5) { w.falls++; [m.x, m.y] = m.safe; m.vx = m.vy = 0; m.h = stand(w, m.x, m.y); w.hurt = .7; w.heat *= .5; say(w, 'splash', j); }
  else if (w.W[j] < .1 && [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every((o) => w.G[at(m.x + o[0], m.y + o[1])] > SEA && Math.abs(w.G[at(m.x + o[0], m.y + o[1])] - w.G[j]) < .5)) m.safe = [m.x, m.y];
}
// 暗い土地と冷たい水では、体の熱が逃げる。なくなったまま凍えきると、一番近い、ともった灯籠へ戻る（土地の変化は残る）
function body(w, dt) {
  const m = w.me, i = at(m.x, m.y); if (w.won || (w.A[i] > .4 && !w.swim)) { w.chill = Math.max(0, w.chill - dt); return; }
  w.heat = Math.max(0, w.heat - (w.swim ? R.swim : R.drain) * dt); if (w.heat > .3) { w.chill = Math.max(0, w.chill - 2 * dt); return; }
  w.chill += dt; if (w.chill > 10) { w.falls++; w.faint = w.t; const l = w.lamps.filter((l) => l.got).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0]; [m.x, m.y] = [l.x, l.y + 1.2]; m.vx = m.vy = 0; m.h = stand(w, m.x, m.y); w.chill = 0; w.hurt = 1; w.heat = 8; say(w, 'faint', at(m.x, m.y)); }
}
function thing(w, t, dt) {
  if (t.gone > 0) { t.gone -= dt; if (t.gone <= 0) { [t.x, t.y] = t.home; t.gone = 0; t.fire = t.burn = t.vx = t.vy = 0; t.h = base(w, t); } return; }
  if (t.burn > 0) { t.burn -= dt; if (t.burn <= 0) { t.gone = 45; return; } }
  const j = at(t.x, t.y), slick = w.I[j] > .05 && w.S[j] < .2, afloat = open(w, j) > .3;
  if (afloat) { const q = current(w, t.x, t.y); t.vx += (q[0] * .5 - t.vx) * Math.min(1, dt * 2); t.vy += (q[1] * .5 - t.vy) * Math.min(1, dt * 2); if (t.burn > 0) t.burn = Math.min(t.burn, .3); } else { const u = Math.max(0, 1 - dt * (slick ? .8 : 9)); t.vx *= u; t.vy *= u; }
  for (const [ax, ay] of [[t.vx * dt, 0], [0, t.vy * dt]]) { if (Math.abs(ax) + Math.abs(ay) < 1e-5) continue; if (fits(w, t, ax, ay, true)) { t.x += ax; t.y += ay; } else if (ax) t.vx = 0; else t.vy = 0; }
  const b = base(w, t), d = Math.max(-9 * dt, Math.min(5 * dt, b - t.h)); t.h += d;
}
const bottom = (w, i) => { const q = open(w, i); return solid(w, i) + (q > .3 ? q - .25 : 0); };
function fits(w, t, ax, ay, others) { const nx = t.x + ax + Math.sign(ax) * .5, ny = t.y + ay + Math.sign(ay) * .5, i = at(nx, ny); if (sea(w, i) && !held(w, i)) return false; return bottom(w, i) - t.h <= .3 && !(others && w.things.some((o) => o !== t && !o.gone && Math.abs(o.x - nx) < .6 && Math.abs(o.y - ny) < .6 && Math.abs(o.h - t.h) < .8)); }
function move(w, m, dx, dy) {
  for (const [ax, ay] of [[dx, 0], [0, dy]]) {
    if (!ax && !ay) continue; const nx = m.x + ax + Math.sign(ax) * .25, ny = m.y + ay + Math.sign(ay) * .25; if (nx < .3 || ny < .3 || nx > GW - .3 || ny > GH - .3) continue;
    const t = w.things.find((t) => !t.gone && Math.abs(t.x - nx) < .62 && Math.abs(t.y - ny) < .62 && t.h + t.size - m.h > .12 && t.h < m.h + .6);
    // 木箱：低ければ乗る。同じ高さにあれば押す
    if (t && t.h + t.size - m.h > (w.W[at(t.x, t.y)] > .3 ? .75 : .3)) { if (fits(w, t, Math.sign(ax) * .1, Math.sign(ay) * .1)) { const v = w.I[at(t.x, t.y)] > .05 ? 3.2 : 2.2; if (ax) { t.vx = Math.sign(ax) * v; m.y += (t.y - m.y) * .12; } else { t.vy = Math.sign(ay) * v; m.x += (t.x - m.x) * .12; } w.used.push = (w.used.push || 0) + 1; continue; } if (t.h + t.size - m.h > R.step + .02) continue; }
    const j = at(nx, ny), off = sea(w, j) && !held(w, j) && !(w.V[j] > .25) && !(m.h > .8 && w.V[at(m.x, m.y)] > .25);
    const up = stand(w, nx, ny, null, true) - m.h; if (!off && up <= R.step) { m.x += ax; m.y += ay; } else { if (!off) w.block = { t: w.t, up, x: nx, y: ny }; if (ax) m.vx = 0; else m.vy = 0; }
  }
}
// 進み具合の保存と再開。土地の変化も、そのまま残す
const FIELDS = 'S I P W M T'.split(' ');
export function save(w) {
  const o = { v: 6, t: w.t, heat: w.heat, pow: w.pow, r: w.ring.r, won: w.won, wonAt: w.wonAt, me: [w.me.x, w.me.y], used: w.used, lamps: w.lamps.map((l) => [l.fire, l.got, l.given, l.grow, l.litAt || 0]), things: w.things.map((t) => [t.x, t.y, t.fire, t.burn, t.gone]), choice: w.choice ? w.lamps.indexOf(w.choice) : -1, B: [...w.B].join('') };
  for (const k of FIELDS) { const q = new Uint16Array(N); for (let i = 0; i < N; i++) q[i] = Math.min(65535, w[k][i] * 6000); const b = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); o[k] = btoa(s); }
  return JSON.stringify(o);
}
export function restore(w, text) {
  const o = JSON.parse(text); if (o.v !== 6 || o.B.length !== N || o.lamps.length !== w.lamps.length || o.things.length !== w.things.length) return false;
  for (const k of FIELDS) { const s = atob(o[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const q = new Uint16Array(b.buffer); if (q.length !== N) return false; for (let i = 0; i < N; i++) w[k][i] = q[i] / 6000; }
  for (let i = 0; i < N; i++) w.B[i] = +o.B[i];
  o.lamps.forEach((a, i) => { const l = w.lamps[i]; [l.fire, l.got, l.given, l.grow, l.litAt] = a; }); o.things.forEach((a, i) => { const t = w.things[i]; [t.x, t.y, t.fire, t.burn, t.gone] = a; });
  Object.assign(w, { t: o.t, gift: null, heat: o.heat, pow: o.pow, won: o.won, wonAt: o.wonAt, used: o.used, choice: w.lamps[o.choice] || null }); [w.me.x, w.me.y] = o.me; w.me.safe = [...o.me]; w.ring.r = o.r; w.fx.fill(0); w.fy.fill(0); warmth(w, 0); w.me.h = stand(w, w.me.x, w.me.y); for (const t of w.things) t.h = base(w, t); return true;
}
