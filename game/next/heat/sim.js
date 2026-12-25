// 案A2「熱を運ぶ」：冬は熱を吸い、夏は吸った熱を吐く。持てる熱には限りがある。
// 地面の高さ G、雪 S、氷 I、水 W を升目で計算する。決まった川の道は無い
export const GW = 44, GH = 28, N = GW * GH, SEA = -1;
export const at = (x, y) => Math.max(0, Math.min(GH - 1, y | 0)) * GW + Math.max(0, Math.min(GW - 1, x | 0));
export const R = { snow: 2.2, snowCap: 1.7, melt: .035, iceMelt: .05, summer: 5, freeze: 9, cSnow: .5, cIce: .6, cSteam: 1.6, reach: 9, step: .8, grav: 9, r: 2.3 };
export function make(map) {
  const w = { G: map.G.slice(), S: new Float32Array(N), I: new Float32Array(N), W: new Float32Array(N), fx: new Float32Array(N), fy: new Float32Array(N), t: 0, map, springs: map.springs, ring: { x: 10, y: 20, on: 0, r: R.r },
    me: { x: map.start[0], y: map.start[1], vx: 0, vy: 0, h: 0, safe: [...map.start], wet: 0 }, V: new Float32Array(N), M: map.M.slice(), heat: 0, max: 20, hurt: 0, things: map.things.map((t) => ({ ...t, vx: 0, vy: 0, h: 0 })), lamps: map.lamps.map((l) => ({ x: l[0], y: l[1], need: l[2] || 8, fire: l[3] || 0, camp: !!l[3], got: !!l[3] })), won: false, falls: 0 };
  for (let i = 0; i < 2400; i++) water(w, 1 / 30); w.M.set(map.M); w.t = 0; settle(w); return w;
}
export const FLOE = -.28, sea = (w, i) => w.G[i] <= SEA, held = (w, i) => sea(w, i) && w.I[i] > .06;
export const solid = (w, i) => sea(w, i) ? (held(w, i) ? FLOE : SEA) : w.G[i] + w.S[i] + w.I[i];
const B = new Float32Array(N), C = new Float32Array(N);
function wet(w, dt) { const { M, W, G } = w; C.set(M); for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x; if (G[i] <= SEA) continue; if (W[i] > .008) { C[i] = Math.min(1, M[i] + dt * 1.2); continue; } let a = 0; for (const j of [i - 1, i + 1, i - GW, i + GW]) if (G[j] > SEA && Math.abs(G[j] - G[i]) < .9) a += Math.max(0, M[j] - M[i]); C[i] = Math.min(1, M[i] + a * dt * .09 - dt * .004 * (M[i] > w.map.M[i] ? 1 : -1)); } M.set(C); }
function season(w, dt) {
  const { ring: g, S, I, W, G, V, M } = w; let use = 0; const mode = g.on, room = w.max - w.heat, list = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x; if (V[i] > 0) V[i] = Math.max(0, V[i] - .9 * dt); const d = Math.hypot(x + .5 - g.x, y + .5 - g.y) / g.r;
    if (G[i] <= SEA) { S[i] = W[i] = 0; if (mode === 1 && d < 1) { const f = Math.min(.3 - I[i], .9 * dt); if (f > 0) { list.push([i, i, f, 0, 1]); use += f * 1.1; } } else if (mode === 2 && d < 1 && I[i] > 0) { list.push([i, 0, 0, Math.min(I[i], 3 * dt), 0]); use += Math.min(I[i], 3 * dt) * .6; } else I[i] = Math.max(0, I[i] - .035 * dt); continue; }
    if (!mode || d >= 1) { const s = Math.min(S[i], R.melt * dt), c = Math.min(I[i], R.iceMelt * (G[i] <= SEA ? .5 : 1) * dt); /* 海の氷は、案内を読む間くらいは持つ */ S[i] -= s; I[i] -= c; W[i] += s * .7 + c; continue; }
    // したいことを先に全部足し、熱の余り（または手持ち）に合わせて一律に縮める
    if (mode === 1) { const f = Math.min(W[i], R.freeze * dt); let j = i, lo = G[i] - .9, sn = 0; if (W[i] < .05 && G[i] - w.me.h < 1.1 + 9 * (G[i] - w.me.h > 1.1 && [i + GW, i - GW, i + 1, i - 1].some((k) => G[k] < G[i] - .9))) { for (const k of [i + GW, i - GW, i + 1, i - 1]) if (k >= 0 && k < N && G[k] > SEA && G[k] < lo) { lo = G[k]; j = k; } if (S[j] < R.snowCap * (j === i ? Math.max(0, 1.05 - d) : 1)) sn = Math.min(M[j] * 1.7, R.snow * dt * (j === i ? Math.max(0, 1 - d) : .5)); } if (f || sn) { list.push([i, j, f, sn]); use += f * R.cIce + sn * R.cSnow; } }
    else { const s = Math.min(S[i], R.summer * dt), c = s > 0 ? 0 : Math.min(I[i], R.summer * dt), e = !s && !c && W[i] > .02 ? Math.min(W[i], 1.4 * dt) : 0, air = !s && !c && !e ? .12 * dt : 0; list.push([i, 0, s, c, e]); use += s * R.cSnow + c * R.cIce + e * R.cSteam + air; }
  }
  wet(w, dt);
  // 湯気はまわりへ広がる
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x, m = Math.max(V[i], V[i - 1], V[i + 1], V[i - GW], V[i + GW]); if (m > .1) B[i] = V[i] + ((V[i - 1] + V[i + 1] + V[i - GW] + V[i + GW]) / 4 - V[i]) * Math.min(1, dt * 3); else B[i] = 0; } V.set(B);
  if (!mode || !use) return; const k = Math.min(1, (mode === 1 ? room : w.heat) / use); if (k <= 0) return; w.heat = Math.max(0, Math.min(w.max, w.heat + (mode === 1 ? use : -use) * k));
  for (const q of list) if (mode === 1) { if (!q[4]) W[q[0]] -= q[2] * k; I[q[0]] += q[2] * k; S[q[1]] += q[3] * k; M[q[1]] = Math.max(0, M[q[1]] - q[3] * k / 1.7); } else { S[q[0]] -= q[2] * k; I[q[0]] -= q[3] * k; if (G[q[0]] > SEA) W[q[0]] += (q[2] * .7 + q[3] - q[4]) * k; V[q[0]] = Math.min(3.8, V[q[0]] + q[4] * k * 24); }
}
export function water(w, dt) {
  const { W, fx, fy, G } = w; for (const s of w.springs) W[at(s[0], s[1])] += s[2] * dt;
  const lv = (i) => G[i] <= SEA ? SEA : solid(w, i) + W[i], damp = Math.max(0, 1 - 1.1 * dt);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x, a = lv(i); if (x < GW - 1) { const j = i + 1, b = lv(j); fx[i] = pipe(w, i, j, a, b, fx[i], dt, damp); } if (y < GH - 1) { const j = i + GW, b = lv(j); fy[i] = pipe(w, i, j, a, b, fy[i], dt, damp); } }
  // 出ていく量が、ある水より多くならないようにする
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; let o = Math.max(0, fx[i]) + Math.max(0, fy[i]) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - GW]) : 0); o *= dt; if (o > W[i] && o > 0) { const k = W[i] / o; if (fx[i] > 0) fx[i] *= k; if (fy[i] > 0) fy[i] *= k; if (x && fx[i - 1] < 0) fx[i - 1] *= k; if (y && fy[i - GW] < 0) fy[i - GW] *= k; } }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; W[i] += dt * ((x ? fx[i - 1] : 0) - fx[i] + (y ? fy[i - GW] : 0) - fy[i]); if (W[i] < 0) W[i] = 0; if (W[i] < .004 && w.t > 0) W[i] *= .97; }
}
function pipe(w, i, j, a, b, f, dt, damp) { f = f * damp + (a - b) * R.grav * dt; if (f > 0 && (solid(w, j) >= a && w.G[j] > SEA)) f = 0; if (f < 0 && (solid(w, i) >= b)) f = 0; return Math.max(-7, Math.min(7, f)); }
// 立てる高さ：深い水では浮く。上に載っている箱も足場になる
export function stand(w, x, y, skip) {
  const i = at(x, y); if (sea(w, i)) return solid(w, i); let h = solid(w, i); if (w.W[i] > .55) h += w.W[i] - .5; if (w.V[i] > .25) h += Math.min(3.5, w.V[i]);
  for (const t of w.things) if (t !== skip && Math.abs(t.x - x) < .62 && Math.abs(t.y - y) < .62) h = Math.max(h, t.h + t.size); return h;
}
const flow = (w, x, y) => { const i = at(x, y), d = Math.max(.3, w.W[i]); return [((w.fx[i] || 0) + (w.fx[i - 1] || 0)) / 2 / d, ((w.fy[i] || 0) + (w.fy[i - GW] || 0)) / 2 / d]; };
const settle = (w) => { w.me.h = stand(w, w.me.x, w.me.y); for (const t of w.things) t.h = base(w, t); };
const base = (w, t) => { const i = at(t.x, t.y); return solid(w, i) + (t.heavy ? 0 : Math.min(3.5, w.V[i] > .25 ? w.V[i] : 0)) + (w.W[i] > .3 && t.float ? w.W[i] - .25 : 0); };
export function step(w, dt, dir) {
  w.t += dt; if (w.hurt > 0) { w.hurt -= dt; dir = [0, 0]; }
  { const g = w.ring, dx = g.x - w.me.x, dy = g.y - w.me.y, d = Math.hypot(dx, dy); if (d > R.reach) { g.x = w.me.x + dx / d * R.reach; g.y = w.me.y + dy / d * R.reach; } } { w.aim = w.lamps.find((l) => Math.hypot(l.x - w.ring.x, l.y - w.ring.y) < w.ring.r + (w.ring.on === 2 ? .9 : 0) && (w.ring.on !== 1 || !l.got || l.camp || Math.hypot(l.x - w.ring.x, l.y - w.ring.y) < 1)) || null; const l = w.aim; w.why = l && l.fire < l.need ? whyNot(w, l) : ''; const on = w.ring.on, hold = l && (on === 2 ? l.fire < l.need : on === 1 && l.fire > .02); if (hold) w.ring.on = 0; season(w, dt); w.ring.on = on; /* 火の台を囲んでいる間は、熱は台とだけ行き来する */ } water(w, dt / 2); water(w, dt / 2); const m = w.me, i = at(m.x, m.y), ice = w.I[i] > .05 && w.S[i] < .15, deep = w.W[i] > .55;
  const sp = deep ? 2.1 : w.S[i] > .3 ? 3.2 : 4.2, L = Math.hypot(...dir) || 1, k = Math.min(1, dt * (ice ? 1.6 : deep ? 3 : 14)); m.vx += (dir[0] / L * sp - m.vx) * k; m.vy += (dir[1] / L * sp - m.vy) * k;
  const [fx, fy] = w.W[i] > .12 ? flow(w, m.x, m.y) : [0, 0], fk = deep ? 1.15 : Math.min(1, w.W[i] * 2.2); move(w, m, (m.vx + fx * fk) * dt, (m.vy + fy * fk) * dt);
  const h = stand(w, m.x, m.y); m.h += Math.max(-9 * dt, Math.min(6 * dt, h - m.h));
  if (sea(w, at(m.x, m.y)) && !held(w, at(m.x, m.y))) { w.falls++; m.x = m.safe[0]; m.y = m.safe[1]; m.vx = m.vy = 0; m.h = stand(w, m.x, m.y); w.hurt = .7; w.heat *= .5; } else if (w.W[at(m.x, m.y)] < .1 && [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every((o) => w.G[at(m.x + o[0], m.y + o[1])] > SEA && Math.abs(w.G[at(m.x + o[0], m.y + o[1])] - w.G[at(m.x, m.y)]) < .5)) m.safe = [m.x, m.y];
  for (const t of w.things) { const j = at(t.x, t.y), sl = w.I[j] > .05 && w.S[j] < .2, f = t.float && w.W[j] > .3; if (f) { const q = flow(w, t.x, t.y); t.vx += (q[0] * .9 - t.vx) * Math.min(1, dt * 3); t.vy += (q[1] * .9 - t.vy) * Math.min(1, dt * 3); } else { const u = Math.max(0, 1 - dt * (sl ? .35 : 9)); t.vx *= u; t.vy *= u; } slide(w, t, t.vx * dt, t.vy * dt); const b = base(w, t); t.h += Math.max(-9 * dt, Math.min(5 * dt, b - t.h)); if (w.G[at(t.x, t.y)] <= SEA) { t.x = t.x0 ??= t.x; } }
  // 火の台（たき火・灯籠・灯台）は、熱をためる物。輪で囲んで吐けばたまり、いっぱいでともる。吸えば奪えて、消える
  const l = w.aim; if (l) { if (w.ring.on === 1 && l.fire > 0) { const f = Math.min(w.max - w.heat, 10 * dt, l.fire); l.fire -= f; w.heat += f; if (l.got && l.fire < l.need * .5) { l.got = false; if (!l.camp) w.max -= 4; } }
    if (w.ring.on === 2 && !w.why && w.heat > 0 && l.fire < l.need) { const f = Math.min(w.heat, 9 * dt, l.need - l.fire); l.fire += f; w.heat -= f; if (!l.got && l.fire >= l.need - .01) { l.got = true; if (!l.camp) w.max += 4; } } }
  if (w.lamps.every((l) => l.camp || l.got)) w.won = true;
}
// 火の台に熱が届かない理由。届くなら空
export function whyNot(w, l) { const i = at(l.x, l.y), m = w.me; return w.W[i] > 1.3 ? 'sunk' : Math.hypot(l.x - m.x, l.y - m.y) > 4 ? 'far' : w.G[i] - m.h > 2.2 ? 'low' : w.heat <= 0 ? 'cold' : ''; }
function move(w, m, dx, dy) {
  for (const [ax, ay] of [[dx, 0], [0, dy]]) { if (!ax && !ay) continue; const nx = m.x + ax + Math.sign(ax) * .25, ny = m.y + ay + Math.sign(ay) * .25; if (nx < .3 || ny < .3 || nx > GW - .3 || ny > GH - .3) continue;
    const t = w.things.find((t) => Math.abs(t.x - nx) < .62 && Math.abs(t.y - ny) < .62 && t.h + t.size - m.h > .12 && t.h < m.h + .6);
    const free = t && canSlide(w, t, Math.sign(ax) * .1, Math.sign(ay) * .1);
    if (t && (free || t.h + t.size - m.h > R.step)) { const j = at(t.x, t.y), easy = (w.I[j] > .05 && w.S[j] < .2) || (t.float && w.W[j] > .3); if (t.heavy && !easy) continue; const v = easy ? 3.4 : 2; t.vx = Math.sign(ax) * v || t.vx * .5; t.vy = Math.sign(ay) * v || t.vy * .5; continue; }
    const wetSea = sea(w, at(nx, ny)) && !held(w, at(nx, ny)); if (!wetSea && stand(w, nx, ny) - m.h <= R.step + .14) { m.x += ax; m.y += ay; } else if (ax) m.vx = 0; else m.vy = 0; }
}
function canSlide(w, t, ax, ay) { const nx = t.x + ax + Math.sign(ax) * .5, ny = t.y + ay + Math.sign(ay) * .5, i = at(nx, ny); if (w.G[i] <= SEA) return false; const j = at(t.x, t.y); if (t.heavy && !((w.I[j] > .05 && w.S[j] < .2))) return false; return solid(w, i) + (t.float && w.W[i] > .3 ? w.W[i] - .25 : 0) - t.h <= .3; }
function slide(w, t, dx, dy) { for (const [ax, ay] of [[dx, 0], [0, dy]]) { if (Math.abs(ax) + Math.abs(ay) < 1e-5) continue; const nx = t.x + ax + Math.sign(ax) * .5, ny = t.y + ay + Math.sign(ay) * .5, i = at(nx, ny); if (w.G[i] <= SEA) { t.vx = t.vy = 0; continue; } const top = solid(w, i) + (t.float && w.W[i] > .3 ? w.W[i] - .25 : 0); if (top - t.h <= .3 && !w.things.some((o) => o !== t && Math.abs(o.x - nx) < .6 && Math.abs(o.y - ny) < .6 && Math.abs(o.h - t.h) < .8)) { t.x += ax; t.y += ay; } else if (ax) t.vx = 0; else t.vy = 0; } }
