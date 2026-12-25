// 冬の輪の決まり。画面とは無関係に、横12×縦10の庭の座標で計算する（絵の係と共通の座標）
export const CELL = 0.25;
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const along = (pl, s) => { for (let i = 1; i < pl.length; i++) { const L = D(pl[i], pl[i - 1]); if (s <= L || i === pl.length - 1) { const t = Math.max(0, Math.min(1, s / L)); return [pl[i - 1][0] + (pl[i][0] - pl[i - 1][0]) * t, pl[i - 1][1] + (pl[i][1] - pl[i - 1][1]) * t, Math.atan2(pl[i][1] - pl[i - 1][1], pl[i][0] - pl[i - 1][0])]; } s -= L; } };
export const len = (pl) => pl.slice(1).reduce((a, p, i) => a + D(p, pl[i]), 0);
export const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };

// 折れ線をなめらかな曲線にする（面のデータは少ない点で書ける）
export const smooth = (pl, n = 8) => { if (pl.length < 3) return pl; const o = []; for (let i = 0; i < pl.length - 1; i++) { const a = pl[Math.max(0, i - 1)], b = pl[i], c = pl[i + 1], d = pl[Math.min(pl.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(pl.at(-1)); return o; };
const bend = (r) => r.pts ? { ...r, pts: smooth(r.pts) } : r;
export const prepare = (l) => l.ready ? l : { ...l, ready: true, river: l.river.map((r) => ({ ...r, pts: smooth(r.pts) })), gaps: (l.gaps || []).map((r) => ({ ...r, pts: smooth(r.pts) })), path: l.path.map(bend), path2: l.path2 && l.path2.map(bend) };
// 面のデータ → 計算用の状態
const turning = (w, h) => { const c = cellAt(w, h.river, h.s); return !c.frozen && c.wet > .5 && c.q >= h.need - .05; };
export function make(lv0) {
  const lv = prepare(lv0);
  const cells = [], rv = lv.river.map((r) => { const L = len(r.pts), n = Math.max(2, Math.round(L / CELL)), ids = []; for (let i = 0; i < n; i++) { const s = (i + .5) * L / n, q = along(r.pts, s), k = cells.length; cells.push({ r, s, x: q[0], y: q[1], a: q[2], up: i ? k - 1 : -1, down: [], wet: 1, q: 1, frozen: false }); ids.push(k); if (i) cells[k - 1].down.push(k); } return { r, L, n, ids }; });
  lv.river.forEach((r, i) => { if (r.from != null) { const up = rv[r.from].ids.at(-1); cells[rv[i].ids[0]].up = up; cells[up].down.push(rv[i].ids[0]); } });
  // 上流から順に並べる
  const order = [], go = (k) => { order.push(k); cells[k].down.forEach(go); }; lv.river.forEach((r, i) => { if (r.from == null) go(rv[i].ids[0]); });
  const w = { lv, cells, rv, order, t: 0, ring: { x: 6, y: 1, tx: 6, ty: 1, r: lv.ringR || 1.35, on: false }, wither: (lv.bridges || []).map(() => 0), wheels: (lv.wheels || []).map((h) => ({ ...h, spin: 0, a: 0 })), gates: (lv.gates || []).map((h) => ({ ...h, open: 0 })), rafts: (lv.rafts || []).map((f) => ({ ...f, s: f.dock })), falls: 0, done: false, bush: (lv.bushes || []).map(() => 0), snow: (lv.snow || []).map(() => false),
    walkers: (lv.walkers || [0]).map((v) => Array.isArray(v) ? v : [0, v]).map(([k, s]) => ({ path: k ? lv.path2 : lv.path, seen: [], look: 0, leg: 0, s, safe: [0, s], state: 'walk', wait: 0 })) };
  for (let i = 0; i < 400; i++) water(w, .05);
  for (const h of w.wheels) h.spin = turning(w, h) ? 1 : 0; for (const q of w.gates) q.open = w.wheels[q.wheel].spin; return w;
}
const inRing = (w, x, y, m = 0) => w.ring.on && Math.hypot(x - w.ring.x, y - w.ring.y) < w.ring.r + m;
// 枯れた茂みが元に戻る速さ。輪を離して約1.2秒で、また道をふさぐ（どの庭でも同じ）
const REGROW = .42;
// fast の川（急流）は凍らない。上流を止めて干上がらせるしかない
// 水の先頭が進む速さ。小さいほど、干上がるのも戻るのも遅い（7 で、1秒に約3.2マス）
const FLOW = 7;
function water(w, dt) {
  const { cells: C } = w; const k = Math.min(1, dt * FLOW), kq = Math.min(1, dt * 9);
  for (const c of C) { const nx = -Math.sin(c.a) * c.r.width * .38, ny = Math.cos(c.a) * c.r.width * .38; c.frozen = !c.r.fast && inRing(w, c.x, c.y) && inRing(w, c.x + nx, c.y + ny) && inRing(w, c.x - nx, c.y - ny); }
  for (let i = w.order.length - 1; i >= 0; i--) { const c = C[w.order[i]]; c.pass = !c.frozen && (!c.down.length || c.down.some((d) => C[d].pass)); }
  for (const i of w.order) {
    const c = C[i], u = c.up < 0 ? null : C[c.up]; let wet, q;
    if (!u) { wet = 1; q = c.pass ? 1 : 0; } else { const sib = u.down, fork = sib.length > 1;
      // over：ふだんは枯れている川。本流がすべて止まったときだけ、あふれた水が流れ込む
      const main = fork ? sib.filter((d) => !C[d].r.over && C[d].pass) : sib, use = !fork ? sib : main.length ? main : sib.filter((d) => C[d].r.over && C[d].pass), head = fork && c.r !== u.r;
      const dry = head && c.r.over && main.length > 0;
      wet = u.frozen || dry ? 0 : u.wet > .55 ? 1 : 0; q = c.pass && u.q > .02 && (!fork || use.includes(i)) ? u.q / (fork ? use.length : 1) : 0; }
    if (!c.frozen) { const d = wet - c.wet; c.wet += Math.sign(d) * Math.min(Math.abs(d), k); } c.q += (q - c.q) * (q > c.q ? Math.min(1, dt * 26) : kq);
  }
}
// 見えている水の幅の半分。絵もこの値で描く
export const shown = (c) => c.r.width / 2 * (.35 + .65 * c.wet) * (.6 + .4 * Math.min(1, c.q));
export const riverAt = (w, p) => { let b = null, bd = 1e9; for (const c of w.cells) { const d = Math.hypot(c.x - p[0], c.y - p[1]); if (d < c.r.width / 2 + .02 && d < bd) { bd = d; b = c; } } return b; };
export const cellAt = (w, r, s) => { const v = w.rv[r]; return w.cells[v.ids[Math.max(0, Math.min(v.n - 1, Math.floor(s / v.L * v.n)))]]; };
export function footing(w, p) {
  const { lv } = w; const bi = (lv.bridges || []).findIndex((b) => segD(p, b.a, b.b) < b.width / 2);
  const gap = (lv.gaps || []).some((b) => { let d = 9; for (let i = 1; i < b.pts.length; i++) d = Math.min(d, segD(p, b.pts[i - 1], b.pts[i])); return d < b.width / 2; });
  const c = riverAt(w, p); if (!c && !gap) return 'land'; if (bi >= 0 && (lv.bridges[bi].kind === 'stone' || w.wither[bi] < .5)) return 'bridge'; if (gap) return null;
  if (!c.r.fast && inRing(w, p[0], p[1], -.03)) return 'ice'; if (c.wet < .45 || Math.abs((p[0] - c.x) * -Math.sin(c.a) + (p[1] - c.y) * Math.cos(c.a)) > shown(c)) return 'dry'; return null;
}
const SPEED = 1.35, LOOK = .9;
export function step(w, dt) {
  const { ring: g, lv } = w; w.t += dt; const k = Math.min(1, dt * 18); g.x += (g.tx - g.x) * k; g.y += (g.ty - g.y) * k; water(w, dt);
  (lv.bridges || []).forEach((b, i) => { const c = b.kind !== 'stone' && g.on && segD([g.x, g.y], b.a, b.b) < g.r - .3; w.wither[i] += ((c ? 1 : 0) - w.wither[i]) * Math.min(1, dt * 9); });
  // 茂み：春は道をふさぎ、輪が重なると枯れて通れる
  (lv.bushes || []).forEach((b, i) => { const c = inRing(w, b[0], b[1], -.05); w.bush[i] += ((c ? 1 : 0) - w.bush[i]) * Math.min(1, dt * (c ? 9 : REGROW)); });
  for (const h of w.wheels) { const v = turning(w, h) ? 1 : 0; h.spin += (v - h.spin) * Math.min(1, dt * 4); h.a += h.spin * dt * 3; }
  for (const q of w.gates) { const up = w.wheels[q.wheel].spin > .5; q.open += ((up ? 1 : 0) - q.open) * Math.min(1, dt * (up ? 6 : q.linger ? .75 : 5)); }
  for (const f of w.rafts) {
    const c = cellAt(w, f.river, f.s), rider = w.walkers.find((o) => o.on === f && o.state === 'ride'); f.dry = !c.frozen && c.wet < .5; f.still = c.frozen || inRing(w, c.x, c.y) || f.dry || c.q < .05;
    f.stuck = (lv.bushes || []).some((b, i) => w.bush[i] < .5 && (() => { const n = along(w.rv[f.river].r.pts, f.s + .75); return D(n, b) < .45; })());
    if (rider && !f.still && !f.stuck) f.s += dt * f.v * (.5 + .5 * c.q);
    if (f.s > w.rv[f.river].L - .3) { if (rider) wash(w, rider, along(w.rv[f.river].r.pts, f.s)); f.s = f.dock; }
  }
  for (const o of w.walkers) {
    if (o.state === 'home') continue; if (o.state === 'swim') { if ((o.wait -= dt) <= 0) { [o.leg, o.s] = o.safe; o.state = 'walk'; o.on = null; o.seen = []; o.look = 0; o.p = along(o.path[o.leg].pts, o.s); } continue; }
    // 岸といかだの間は、ぴょんと跳ぶ。z は地面からの高さ（絵のため）
    if (o.state === 'hop') { o.u += dt / .38; const u = Math.min(1, o.u), to = o.on ? along(w.rv[o.on.river].r.pts, o.on.s) : o.to; o.p = [o.from[0] + (to[0] - o.from[0]) * u, o.from[1] + (to[1] - o.from[1]) * u, Math.atan2(to[1] - o.from[1], to[0] - o.from[0])]; o.z = Math.sin(u * Math.PI) * .7; if (u >= 1) { o.z = 0; o.state = o.on ? 'ride' : 'walk'; } continue; }
    const leg = o.path[o.leg];
    if (leg.raft != null) { const f = w.rafts[leg.raft]; if (!o.on) { o.state = 'wait'; if (Math.abs(f.s - f.dock) < .35) { o.on = f; o.from = o.p; o.u = 0; o.state = 'hop'; } continue; } o.state = 'ride'; o.p = along(w.rv[f.river].r.pts, f.s); if (f.still && f.s > leg.off - 1 && f.s < leg.off + 1.5) { o.leg++; o.s = 0; o.on = null; o.from = o.p; o.to = o.path[o.leg].pts[0]; o.u = 0; o.state = 'hop'; } continue; }
    const p = along(leg.pts, o.s), f = footing(w, p); if (!f) { wash(w, o, p); continue; } if (f === 'land') o.safe = [o.leg, o.s];
    // つぼみのすぐ手前で、一度だけ足を止めて見上げる。咲けば摘んで、すぐ歩き出す
    (lv.snow || []).forEach((q, i) => { if (!w.snow[i] && !o.seen[i] && D(p, q) < .38) { o.seen[i] = true; o.look = lv.look ?? LOOK; } });
    if (o.look > 0) { o.look = w.snow.every(Boolean) ? 0 : o.look - dt; o.state = 'look'; o.p = p; o.dir = p[2]; o.f = f; continue; }
    const a = along(leg.pts, o.s + .3); const shut = w.gates.some((q) => q.open < .6 && D(a, q.at) < .3 && D(p, q.at) > D(a, q.at)) || (lv.bushes || []).some((b, i) => w.bush[i] < .6 && D(a, b) < .45 && D(p, b) > D(a, b));
    const queue = w.walkers.some((q) => q !== o && q.state !== 'home' && q.state !== 'swim' && q.path === o.path && q.leg === o.leg && q.s > o.s && q.s - o.s < (lv.apart || .7)); o.run = clear(w, o); if (footing(w, a) && !shut && !queue) { o.s += SPEED * (o.run ? 1.9 : 1) * dt; o.state = 'walk'; } else o.state = 'wait'; o.p = p; o.dir = p[2]; o.f = f;
    if (o.s >= len(leg.pts) - .02) { if (o.leg === o.path.length - 1) o.state = 'home'; else { o.leg++; o.s = 0; } }
  }
  for (const o of w.walkers) if (o.p && o.state !== 'swim') (lv.snow || []).forEach((q, i) => { if (!w.snow[i] && D(o.p, q) < .42 && inRing(w, q[0], q[1])) { w.snow[i] = true; o.carry = true; } });
  if (w.walkers.every((o) => o.state === 'home')) w.done = true;
}
// 家が見えたら走る：この先に、川も谷も門も茂みも、まだ摘んでいない花もないとき
function clear(w, o) {
  const { lv } = w; if (o.leg !== o.path.length - 1) return false; const pl = o.path[o.leg].pts, L = len(pl);
  for (let s = o.s; s < L; s += .15) { const p = along(pl, s); if (footing(w, p) !== 'land' || w.gates.some((q) => D(p, q.at) < .3) || (lv.bushes || []).some((b) => D(p, b) < .4) || (lv.snow || []).some((q, i) => !w.snow[i] && D(p, q) < .4)) return false; }
  return true;
}
const wash = (w, o, p) => { o.state = 'swim'; o.wait = 1.1; o.p = p; w.falls++; if (o.on) o.on.s = o.on.dock; if (o.carry) { w.snow.fill(false); o.carry = false; } };
