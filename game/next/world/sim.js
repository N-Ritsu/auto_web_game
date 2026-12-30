// 「熱を運ぶ」地続きの土地。計算だけ（描画は main.js）
// 熱はなくならず、移るだけ。明るい土地には熱があるが、作った氷と雪は溶ける。暗い土地には熱がないが、作った物は残る
export const GW = 80, GH = 44, N = GW * GH, SEA = -1;
export const at = (x, y) => Math.max(0, Math.min(GH - 1, y | 0)) * GW + Math.max(0, Math.min(GW - 1, x | 0));
export const R = {
  r: 2.3, wide: 2.9, reach: 9, step: .94, grav: 9, max: 20,
  ground: .5,                        // 明るい地面1升が持つ熱
  regrow: .035,                      // 明るい地面に熱が戻る速さ（毎秒）
  cSnow: .18, cIce: .5, cSteam: 1.5, cOld: .22, cSea: .45,
  snowMelt: .05, iceMelt: .07,       // 明るい土地で溶ける速さ
  snowCap: [0, 1.2, 2.4, 3.6],       // 冷やす強さごとの、積もる雪の高さ
  lift: [0, 2.3, 3.8, 5.2],          // 温める強さごとの、湯気が持ち上げる高さ
  flow: [0, .9, 9, 99],              // 冷やす強さごとの、凍らせられる流れの強さ
  seaIce: [0, .03, .05, .32],        // 冷やす強さごとの、海の氷の厚み（.06 より厚いと乗れる）
  drain: .2,                         // 暗い土地で体から逃げる熱（毎秒）
};
export const FLOE = -.28;
const sea = (w, i) => w.G[i] <= SEA, held = (w, i) => sea(w, i) && w.I[i] > .06;
export const solid = (w, i) => sea(w, i) ? (held(w, i) ? FLOE : SEA) : w.G[i] + w.S[i] + w.I[i] + w.P[i];
const f32 = () => new Float32Array(N);

export function make(map) {
  const w = {
    map, t: 0, G: map.G.slice(), P: map.P.slice(), S: map.S.slice(), I: map.I.slice(), W: f32(), V: f32(), M: map.M.slice(), T: f32(), A: f32(),
    fx: f32(), fy: f32(), springs: map.springs, pow: { cold: 1, warm: 1 }, heat: 0, max: R.max, falls: 0, hurt: 0, chill: 0, choice: null, won: false, events: [], used: { snow: 0, steam: 0, burn: 0 },
    ring: { x: map.start[0], y: map.start[1] - 3, on: 0, r: R.r },
    me: { x: map.start[0], y: map.start[1], vx: 0, vy: 0, h: 0, safe: [...map.start] },
    things: map.things.map((t) => ({ vx: 0, vy: 0, h: 0, fire: 0, burn: 0, gone: 0, home: [t.x, t.y], ...t })),
    lamps: map.lamps.map((l) => ({ grow: 0, given: false, fire: 0, ...l, got: !!l.fire })),
  };
  for (const l of w.lamps) if (l.got) l.grow = l.R;
  warmth(w, 0);
  for (let i = 0; i < 3000; i++) water(w, 1 / 30);
  w.M.set(map.M); w.me.h = stand(w, w.me.x, w.me.y); for (const t of w.things) t.h = base(w, t);
  w.L = w.A; // 絵の係が読む名前
  w.t = .01; w.events.length = 0;
  return w;
}
const say = (w, kind, i, k = 1) => { if (w.events.length < 60) w.events.push({ kind, i, k }); };

// 灯籠がともると、明るい土地が輪になって広がる。消えると縮む
function warmth(w, dt) {
  const { A, T, G } = w, on = [];
  for (const l of w.lamps) { if (l.camp) l.fire = Math.min(l.need, l.fire + .5 * dt); l.grow = l.got ? Math.min(l.R, l.grow + dt * 3.2) : Math.max(0, l.grow - dt * 3.2); if (l.grow > .1) on.push([l.x, l.y, l.grow]); }
  for (const t of w.things) if (t.burn > 0) on.push([t.x, t.y, 3.2]);
  for (let i = 0; i < N; i++) {
    const x = i % GW + .5, y = (i / GW | 0) + .5; let a = 0;
    for (const o of on) a = Math.max(a, Math.min(1, (o[2] - Math.hypot(x - o[0], y - o[1])) / 1.6));
    if (a > A[i] + .001 || !dt) T[i] = Math.max(T[i], a);
    A[i] = Math.max(0, a); if (G[i] <= SEA) { T[i] = 0; continue; }
    T[i] = T[i] < A[i] ? Math.min(A[i], T[i] + R.regrow * dt) : Math.max(A[i], T[i] - .02 * dt);
  }
}
const C = f32(), B = f32();
// 地面の湿り気は、水のある所からとなりへしみていく
function moisture(w, dt) {
  const { M, W, G } = w; C.set(M);
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
    const i = y * GW + x; if (G[i] <= SEA) continue; if (W[i] > .008) { C[i] = Math.min(1, M[i] + dt * 1.2); continue; }
    let a = 0; for (const j of [i - 1, i + 1, i - GW, i + GW]) if (G[j] > SEA && Math.abs(G[j] - G[i]) < .9) a += Math.max(0, M[j] - M[i]);
    const b = w.map.M[i]; C[i] = Math.min(1, M[i] + a * dt * .09 + dt * (M[i] > b ? -.004 : b > .85 ? .06 : .012));
  }
  M.set(C);
}
const near4 = [GW, -GW, 1, -1];
const flux = (w, i) => (Math.abs(w.fx[i]) + Math.abs(w.fx[i - 1] || 0) + Math.abs(w.fy[i]) + Math.abs(w.fy[i - GW] || 0)) / 2;

// 何もしなくても進む変化：明るい土地では溶け、暗い土地では静かな水が凍る
function nature(w, dt) {
  const { S, I, W, G, V, P, A } = w;
  for (let i = 0; i < N; i++) {
    if (V[i] > 0) { const v = Math.min(V[i], .9 * dt); V[i] -= v; if (A[i] < .2 && G[i] > SEA && S[i] < 1.4) S[i] += v * .03; } // 暗い土地では、湯気が冷えて雪になる
    if (G[i] <= SEA) { S[i] = W[i] = 0; I[i] = Math.max(0, I[i] - .011 * dt); continue; }
    if (A[i] > .3) { const s = Math.min(S[i], R.snowMelt * dt * A[i]), c = Math.min(I[i], R.iceMelt * dt * A[i]); S[i] -= s; I[i] -= c; W[i] += s * .7 + c; if (W[i] < .08) W[i] = Math.max(0, W[i] - .02 * dt); } // 浅い水たまりは、しみこんで消える
    else if (W[i] > .01 && flux(w, i) < .25 && I[i] < .5) { const f = Math.min(W[i], .05 * dt); W[i] -= f; I[i] += f; }
  }
  // 積もりすぎた雪は、くずれて広がる。だから雪の山は、いつも歩いて登れる坂になる
  for (let i = GW; i < N - GW; i++) if (S[i] > .3) { const a = G[i] + P[i] + I[i] + S[i]; for (const o of near4) { const j = i + o; if (P[j] > .1) continue; const wave = G[j] <= SEA, q = Math.min(S[i] - .1, (a - (wave ? -.35 : G[j] + I[j] + S[j]) - .8) * .2); if (q > 0) { S[i] -= q; if (!wave) S[j] += q; } } }
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x, m = Math.max(V[i], V[i - 1], V[i + 1], V[i - GW], V[i + GW]); B[i] = m > .1 ? V[i] + ((V[i - 1] + V[i + 1] + V[i - GW] + V[i + GW]) / 4 - V[i]) * Math.min(1, dt * 3) : 0; }
  V.set(B);
}
// 輪：1＝吸う、2＝吐く。したいことを先に全部足し、持てる余り（または手持ち）に合わせて一律に縮める
function season(w, dt) {
  const { ring: g, S, I, W, G, V, M, P, T, A } = w, mode = g.on, c = w.pow.cold, h = w.pow.warm, list = []; if (!mode) return; let use = 0; w.weak = '';
  for (let y = Math.max(1, g.y - g.r - 1 | 0); y < Math.min(GH - 1, g.y + g.r + 1); y++) for (let x = Math.max(1, g.x - g.r - 1 | 0); x < Math.min(GW - 1, g.x + g.r + 1); x++) {
    const i = y * GW + x, d = Math.hypot(x + .5 - g.x, y + .5 - g.y) / g.r; if (d >= 1) continue;
    if (mode === 1) {
      if (G[i] <= SEA) { const cap = R.seaIce[c], f = Math.min(cap - I[i], .9 * dt); if (c < 3) { if (I[i] > cap - .006) { I[i] = 0; say(w, 'crack', i); w.weak = 'sea'; } else if (f > 0) I[i] += f * .25; } else if (f > 0) { list.push([i, 1, f]); use += f * R.cSea; } continue; }
      // 地面の熱
      const q = Math.min(T[i], 1.6 * dt); if (q > 0) { list.push([i, 2, q]); use += q * R.ground; }
      // 水は凍る。流れが強すぎると、薄い氷が張っては割れる
      if (W[i] > .02) { if (flux(w, i) > R.flow[c]) { w.weak = 'flow'; if (Math.random() < dt * 1.5) say(w, 'crack', i); } else { const f = Math.min(W[i], 9 * dt, flux(w, i) > .3 ? Math.max(0, 1.1 - I[i]) : 9); if (f > 0) { list.push([i, 3, f]); use += f * R.cIce; } } /* 流れる水の氷は、厚くなりすぎない */ }
      // 雪は湿り気からできる。崖の縁を囲んだ時は、崖の下に積もる
      if (W[i] < .05 && !P[i]) {
        const up = G[i] - w.me.h; let j = i, lo = G[i] - .9; for (const o of near4) if (G[i + o] > SEA && G[i + o] < lo) { lo = G[i + o]; j = i + o; } if (up > 1.1 && j === i) continue;
        const cap = R.snowCap[c] * (j === i ? Math.max(0, 1.05 - d) : 1), top = Math.min(G[j] + cap, w.me.h + .91 - .3 * Math.max(0, d - .3)), sn = G[j] + S[j] + I[j] < top ? Math.min(M[j] * 1.4 * c, 2.2 * dt * (j === i ? Math.max(0, 1 - d) : .5)) : 0; if (sn > 0) { S[j] += sn; M[j] = Math.max(0, M[j] - sn / (1.4 * c)); w.used.snow += sn; use += sn * R.cSnow; } // 雪は、体が熱でいっぱいでも積もる
      }
    } else {
      if (G[i] <= SEA) { const f = Math.min(I[i], 3 * dt); if (f > 0) { list.push([i, 1, f]); use += f * .6; } else if (h > 2 && V[i] < R.lift[h]) { const e = .2 * dt; list.push([i, 6, e]); use += e * R.cSteam; } continue; }
      const s = Math.min(S[i], 5 * dt), k = S[i] > .05 ? 0 : Math.min(I[i], 1.6 * dt); if (s) { list.push([i, 2, s]); use += s * R.cSnow; if (W[i] < .15 && S[i] > .05) continue; } if (k) { list.push([i, 3, k]); use += k * R.cIce; if (W[i] < .05) continue; }
      if (P[i] > 0) { if (h < 2) { w.weak = 'old'; if (Math.random() < dt * 2) say(w, 'sweat', i); use += .25 * dt; } else { const p = Math.min(P[i], 3.2 * (h - 1) * dt); list.push([i, 5, p]); use += p * R.cOld; } continue; }
      if (W[i] > .02 && V[i] < R.lift[h]) { const e = Math.min(W[i], .7 * dt); list.push([i, 6, e]); use += e * R.cSteam; continue; }
      if (T[i] < 1 && W[i] < .02) { const q = Math.min(1 - T[i], .15 * dt); list.push([i, 4, q]); use += q * R.ground; } // 地面に熱を置く
    }
  }
  if (!use) return; const room = mode === 1 ? w.max - w.heat : w.heat, k = Math.min(1, room / use); if (k <= .0001 && mode === 2) { w.weak = 'empty'; return; }
  w.heat = Math.max(0, Math.min(w.max, w.heat + (mode === 1 ? use : -use) * k)); w.spill = mode === 1 && k < 1 ? w.t : w.spill; // 体がいっぱいでも、水は凍る。あふれた熱は白い息になって消える
  for (const [i, kind, q0] of list) { const q = mode === 1 && kind !== 2 ? q0 : q0 * k;
    if (mode === 1) { if (kind === 1) I[i] += q; else if (kind === 2) T[i] -= q; else if (kind === 3) { W[i] -= q; I[i] += q; } }
    else if (kind === 1) I[i] -= q; else if (kind === 2) { S[i] -= q; W[i] += q * .7; } else if (kind === 3) { I[i] -= q; W[i] += q; } else if (kind === 4) T[i] += q; else if (kind === 5) { P[i] -= q; W[i] += q * .45; } else { if (G[i] > SEA) W[i] -= q; w.used.steam += q; V[i] = Math.min(R.lift[h] + .3, V[i] + q * (G[i] > SEA ? 24 : 50)); }
  }
}
export function water(w, dt) {
  const { W, fx, fy, G, A } = w;
  for (const s of w.springs) { const i = at(s.x, s.y); if (s.always || A[i] > .5) W[i] += s.q * dt; }
  const lv = (i) => G[i] <= SEA ? SEA : solid(w, i) + W[i], damp = Math.max(0, 1 - .6 * dt);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x, a = lv(i); if (x < GW - 1) fx[i] = pipe(w, i, i + 1, a, lv(i + 1), fx[i], dt, damp); if (y < GH - 1) fy[i] = pipe(w, i, i + GW, a, lv(i + GW), fy[i], dt, damp); }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; let o = Math.max(0, fx[i]) + Math.max(0, fy[i]) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - GW]) : 0); o *= dt; if (o > W[i] && o > 0) { const k = W[i] / o; if (fx[i] > 0) fx[i] *= k; if (fy[i] > 0) fy[i] *= k; if (x && fx[i - 1] < 0) fx[i - 1] *= k; if (y && fy[i - GW] < 0) fy[i - GW] *= k; } }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; W[i] += dt * ((x ? fx[i - 1] : 0) - fx[i] + (y ? fy[i - GW] : 0) - fy[i]); if (W[i] < 0) W[i] = 0; if (W[i] < .004) W[i] *= .97; }
}
function pipe(w, i, j, a, b, f, dt, damp) { f = f * damp + (a - b) * R.grav * dt; if (f > 0 && solid(w, j) >= a && w.G[j] > SEA) f = 0; if (f < 0 && solid(w, i) >= b) f = 0; return Math.max(-7, Math.min(7, f)); }

// 立てる高さ：深い水では浮く。湯気は持ち上げる。物の上にも乗れる
export function stand(w, x, y, skip, dry) { // dry：湯気を数えない
  const i = at(x, y); let h = solid(w, i); if (sea(w, i) && !(w.V[i] > .25)) return h; if (w.W[i] > .55) h += w.W[i] - .5; if (!dry && w.V[i] > .25) h += Math.min(R.lift[w.pow.warm], w.V[i]);
  for (const t of w.things) if (t !== skip && !t.gone && Math.abs(t.x - x) < .62 && Math.abs(t.y - y) < .62) h = Math.max(h, t.h + t.size); return h;
}
const current = (w, x, y) => { const i = at(x, y), d = Math.max(.3, w.W[i]); return [((w.fx[i] || 0) + (w.fx[i - 1] || 0)) / 2 / d, ((w.fy[i] || 0) + (w.fy[i - GW] || 0)) / 2 / d]; };
const base = (w, t) => { const i = at(t.x, t.y); return solid(w, i) + (!t.heavy && w.V[i] > .25 ? Math.min(3.5, w.V[i]) : 0) + (w.W[i] > .3 && !t.heavy ? w.W[i] - .25 : 0); };
// 火の台に熱が届かない理由。届くなら空
export function whyNot(w, l) { const i = at(l.x, l.y), m = w.me; return w.W[i] > 1.8 || w.I[i] > 1.8 ? 'sunk' : flux(w, i) > .9 && !l.camp ? 'fall' : Math.hypot(l.x - m.x, l.y - m.y) > 4.5 ? 'far' : w.G[i] - m.h > 2.2 ? 'low' : w.heat <= 0 ? 'cold' : ''; }
// 灯籠がくれる力。両方が2になると、次は輪が大きくなり、その次に強さ3を選べる。選びようがない時は、そのまま受け取る
export const can = (w, kind) => w.pow[kind] < (w.ring.r > R.r ? 3 : 2);
function gift(w, l) { if (l.id === 'home' || l.id === 'isle') return; const c = can(w, 'cold'), h = can(w, 'warm'); if (c && h) w.choice = l; else if (c || h) grow(w, c ? 'cold' : 'warm'); else if (w.ring.r === R.r) { w.ring.r = R.wide; w.gift = { kind: 'wide', t: w.t }; } }
function grow(w, kind) { w.pow[kind]++; w.gift = { kind, t: w.t }; say(w, 'power', at(w.me.x, w.me.y)); }
export function choose(w, kind) { if (!w.choice || !can(w, kind)) return; w.choice = null; grow(w, kind); }

export function step(w, dt, dir) {
  if (w.choice) return; w.t += dt; if (w.hurt > 0) { w.hurt -= dt; dir = [0, 0]; }
  const g = w.ring, m = w.me; { const dx = g.x - m.x, dy = g.y - m.y, d = Math.hypot(dx, dy); if (d > R.reach) { g.x = m.x + dx / d * R.reach; g.y = m.y + dy / d * R.reach; } }
  // 輪が灯籠・燃える箱・熱をためる石を囲んでいる間は、熱はそれとだけ行き来する
  const to = (q) => { const up = q.tower ? 7 : q.need && !q.camp ? 1.6 : .4, dy = q.y - g.y; return Math.hypot(q.x - g.x, dy > up ? dy - up : Math.min(0, dy)); }; // 台の根もとから先までの、どこを囲んでもよい
  w.aim = w.lamps.find((l) => to(l) < g.r * .9 && (g.on !== 1 || l.camp || to(l) < .7)) || w.things.find((t) => !t.gone && to(t) < 1 && (t.heavy || g.on !== 1 || t.burn)) || null;
  const l = w.aim; w.why = l && l.need && !l.got ? whyNot(w, l) : ''; let hold = false;
  if (l && g.on) hold = l.need ? (g.on === 2 ? l.fire < l.need && (!w.why || w.why === 'far' && w.W[at(l.x, l.y)] < .05 && w.I[at(l.x, l.y)] < .05) : l.fire > .02) : l.heavy ? (g.on === 2 ? l.fire < 12 : l.fire > .02) : true;
  w.weak = ''; if (!hold || g.on !== 1) w.grab = 0; if (hold) store(w, l, g.on, dt); else season(w, dt);
  warmth(w, dt); moisture(w, dt); nature(w, dt); water(w, dt / 2); water(w, dt / 2); walk(w, dt, dir); body(w, dt); for (const t of w.things) thing(w, t, dt);
}
function store(w, l, on, dt) {
  if (l.need) {
    if (on === 1) { if (l.got && !l.camp && (w.grab = (w.grab || 0) + dt) < .9) { w.why = 'grab'; return; } const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; if (l.got && !l.camp && l.fire < l.need * .5) { l.got = false; say(w, 'out', at(l.x, l.y)); } }
    else if (!w.why) { const f = Math.min(w.heat, 9 * dt, l.need - l.fire); l.fire += f; w.heat -= f; if (!l.got && l.fire >= l.need - .01) { l.got = true; l.litAt = w.t; say(w, 'lit', at(l.x, l.y)); if (l.tower) w.won = true; else if (!l.camp && !l.given) { l.given = true; gift(w, l); } } }
  } else if (l.heavy) { if (on === 1) { const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; } else { const f = Math.min(w.heat, 9 * dt, 12 - l.fire); l.fire += f; w.heat -= f; } }
  else if (l.burn > 0) { if (on === 1) { const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; if (l.fire < .1) l.burn = Math.min(l.burn, .3); } }
  else if (on === 2) { const f = Math.min(w.heat, 5 * dt); w.heat -= f; l.fire += f; if (l.fire > 1.5) { l.burn = 40; l.fire = 13; w.used.burn++; say(w, 'burn', at(l.x, l.y)); } } // 木箱は、1.5 の熱で燃えだし、13 の熱を出す
}
function walk(w, dt, dir) {
  const m = w.me, i = at(m.x, m.y), ice = w.I[i] > .05 && w.S[i] < .1 && w.W[i] < .05, deep = w.W[i] > .55, sp = deep ? 2.1 : w.W[i] > .12 ? 3.5 : w.S[i] > .5 ? 3.4 : 4.6, L = Math.hypot(...dir) || 1, k = Math.min(1, dt * (ice ? (dir[0] || dir[1] ? 2.6 : 5) : deep ? 3 : 14));
  m.vx += (dir[0] / L * sp - m.vx) * k; m.vy += (dir[1] / L * sp - m.vy) * k;
  const [fx, fy] = w.W[i] > .12 ? current(w, m.x, m.y) : [0, 0], fk = deep ? 1.15 : (w.W[i] < .24 ? .25 : Math.min(1.1, w.W[i] * 1.2 + flux(w, i) * .5)); move(w, m, (m.vx + fx * fk) * dt, (m.vy + fy * fk) * dt);
  const h = stand(w, m.x, m.y); m.h += Math.max(-9 * dt, Math.min(6 * dt, h - m.h)); const j = at(m.x, m.y);
  if (sea(w, j) && !held(w, j) && m.h < -.5) { w.falls++; [m.x, m.y] = m.safe; m.vx = m.vy = 0; m.h = stand(w, m.x, m.y); w.hurt = .7; w.heat *= .5; say(w, 'splash', j); }
  else if (w.W[j] < .1 && [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every((o) => w.G[at(m.x + o[0], m.y + o[1])] > SEA && Math.abs(w.G[at(m.x + o[0], m.y + o[1])] - w.G[j]) < .5)) m.safe = [m.x, m.y];
}
// 暗い土地では体の熱が逃げる。なくなったまま凍えきると、一番近い、ともった灯籠へ戻る（土地の変化は残る）
function body(w, dt) {
  const m = w.me, i = at(m.x, m.y); if (w.A[i] > .4) { w.chill = Math.max(0, w.chill - dt); return; }
  w.heat = Math.max(0, w.heat - R.drain * dt); if (w.heat > .3) { w.chill = Math.max(0, w.chill - 2 * dt); return; }
w.chill += dt; if (w.chill > 8) { w.falls++; const l = w.lamps.filter((l) => l.got).sort((p, q) => Math.hypot(p.x - m.x, p.y - m.y) - Math.hypot(q.x - m.x, q.y - m.y))[0]; [m.x, m.y] = [l.x, l.y + 1.2]; m.vx = m.vy = 0; m.h = stand(w, m.x, m.y); w.chill = 0; w.hurt = 1; w.heat = 8; say(w, 'faint', at(m.x, m.y)); }
}
function thing(w, t, dt) {
  if (t.gone > 0) { t.gone -= dt; if (t.gone <= 0) { [t.x, t.y] = t.home; t.gone = 0; t.fire = t.burn = t.vx = t.vy = 0; t.h = base(w, t); } return; }
  if (t.burn > 0) { t.burn -= dt; if (t.burn <= 0) { t.gone = 45; return; } }
  const j = at(t.x, t.y), slick = w.I[j] > .05 && w.S[j] < .2, afloat = !t.heavy && w.W[j] > .3;
  if (afloat) { const q = current(w, t.x, t.y); t.vx += (q[0] * .9 - t.vx) * Math.min(1, dt * 3); t.vy += (q[1] * .9 - t.vy) * Math.min(1, dt * 3); if (t.burn > 0) t.burn = Math.min(t.burn, .3); } else { const u = Math.max(0, 1 - dt * (slick ? .35 : t.heavy ? 4 : 9)); t.vx *= u; t.vy *= u; }
  for (const [ax, ay] of [[t.vx * dt, 0], [0, t.vy * dt]]) { if (Math.abs(ax) + Math.abs(ay) < 1e-5) continue; if (fits(w, t, ax, ay, true)) { t.x += ax; t.y += ay; } else if (ax) t.vx = 0; else t.vy = 0; }
  t.h += Math.max(-9 * dt, Math.min(5 * dt, base(w, t) - t.h));
}
function fits(w, t, ax, ay, others) { const nx = t.x + ax + Math.sign(ax) * .5, ny = t.y + ay + Math.sign(ay) * .5, i = at(nx, ny); if (sea(w, i) && !held(w, i)) return false; return solid(w, i) + (!t.heavy && w.W[i] > .3 ? w.W[i] - .25 : 0) - t.h <= .3 && !(others && w.things.some((o) => o !== t && !o.gone && Math.abs(o.x - nx) < .6 && Math.abs(o.y - ny) < .6 && Math.abs(o.h - t.h) < .8)); }
// 重い石は、凍った地面（暗い土地か、氷の上）でだけ動く
const slides = (w, t) => { const j = at(t.x, t.y); return !t.heavy || w.A[j] < .3 || (w.I[j] > .05 && w.S[j] < .2); };
function move(w, m, dx, dy) {
  for (const [ax, ay] of [[dx, 0], [0, dy]]) {
    if (!ax && !ay) continue; const nx = m.x + ax + Math.sign(ax) * .25, ny = m.y + ay + Math.sign(ay) * .25; if (nx < .3 || ny < .3 || nx > GW - .3 || ny > GH - .3) continue;
    const t = w.things.find((t) => !t.gone && Math.abs(t.x - nx) < .62 && Math.abs(t.y - ny) < .62 && t.h + t.size - m.h > .12 && t.h < m.h + .6);
    if (t) { const free = slides(w, t) && fits(w, t, Math.sign(ax) * .1, Math.sign(ay) * .1); if (free || t.h + t.size - m.h > R.step) { if (free) { const v = w.I[at(t.x, t.y)] > .05 ? 3.6 : 2.2; if (ax) t.vx = Math.sign(ax) * v; else t.vy = Math.sign(ay) * v; } continue; } }
    const j = at(nx, ny), open = sea(w, j) && !held(w, j) && !(w.V[j] > .25) && !(m.h > .8 && w.V[at(m.x, m.y)] > .25);
    const up = stand(w, nx, ny, null, true) - m.h; if (!open && up <= R.step) { m.x += ax; m.y += ay; } else { if (!open) w.block = { t: w.t, up, x: nx, y: ny }; if (ax) m.vx = 0; else m.vy = 0; } // block：いま上がれずにいる段
  }
}

// 進み具合の保存と再開。土地の変化も、そのまま残す
const FIELDS = 'S I P W M T'.split(' ');
export function save(w) {
  const o = { v: 3, t: w.t, heat: w.heat, pow: w.pow, r: w.ring.r, won: w.won, me: [w.me.x, w.me.y], used: w.used, lamps: w.lamps.map((l) => [l.fire, l.got, l.given, l.grow, l.litAt || 0]), things: w.things.map((t) => [t.x, t.y, t.fire, t.burn, t.gone]), choice: w.choice ? w.lamps.indexOf(w.choice) : -1 };
  for (const k of FIELDS) { const q = new Uint16Array(N); for (let i = 0; i < N; i++) q[i] = Math.min(65535, w[k][i] * 6000); const b = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); o[k] = btoa(s); }
  return JSON.stringify(o);
}
export function restore(w, text) {
  const o = JSON.parse(text); if (o.v !== 3 || o.lamps.length !== w.lamps.length || o.things.length !== w.things.length) return false;
  for (const k of FIELDS) { const s = atob(o[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const q = new Uint16Array(b.buffer); if (q.length !== N) return false; for (let i = 0; i < N; i++) w[k][i] = q[i] / 6000; }
  o.lamps.forEach((a, i) => { const l = w.lamps[i]; [l.fire, l.got, l.given, l.grow, l.litAt] = a; }); o.things.forEach((a, i) => { const t = w.things[i]; [t.x, t.y, t.fire, t.burn, t.gone] = a; });
  Object.assign(w, { t: o.t, gift: null, heat: o.heat, pow: o.pow, won: o.won, used: o.used, choice: w.lamps[o.choice] || null }); [w.me.x, w.me.y] = o.me; w.me.safe = [...o.me]; w.ring.r = o.r; w.fx.fill(0); w.fy.fill(0); warmth(w, 0); w.me.h = stand(w, w.me.x, w.me.y); for (const t of w.things) t.h = base(w, t); return true;
}
