// 「熱を運ぶ」地続きの土地を、景色として見せて遊ぶ。決まりは制作の sim.js / map.js / guide.js（読むだけ）
// 使い方：world.html の要素を置き、start({ S, land, guide, WHY, POWER, goal }) を呼ぶ
import { createTerra } from './terra.js';
export async function start({ S, land, guide, WHY, POWER, goal, save }) {
  const { GW, GH, N, SEA } = S, K = 24 / 44, Z = .50, U = 2, NX = GW * U, NY = GH * U, MW = GW * K, MH = GH * K, $ = (i) => document.getElementById(i), c = $('c'), f32 = (n) => new Float32Array(n);
  const F = Object.fromEntries(['H', 'S', 'W', 'I', 'VX', 'VY', 'G', 'L'].map((k) => [k, f32(NX * NY)])), one = Object.fromEntries(['S', 'VX', 'VY', 'G', 'L'].map((k) => [k, f32(N)])), cold = f32(N);
  const T = await createTerra(c, { w: MW, h: MH, nx: NX, ny: NY, sea: true, isle: false, shore: 0, cam: { x: MW / 2, y: MH / 2, z: .6, dist: 24.5, pitch: 41, fov: 30, light: 'frost', to: 'dawn', warm: 'spring', edge: .5, mix: 0, clear: 0 } });
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let w, t = 0, ptr = [innerWidth / 2, innerHeight * .4], btn = 0, face = 0, look = [0, -1], manual = false, dawn = 0, tipS = {}, fx = [], shown = [], slow = 0, touch = matchMedia('(pointer: coarse)').matches, stick = null, mode = 1;
  const trees = [], tufts = [];
  const load = () => { w = S.make(land()); cold.fill(0); tipS = {}; fx = []; shown = []; dawn = 0; const m = w.me; T.cam.x = m.x * K; T.cam.y = m.y * K; plant(); follow(1); };

  // 木と草。木は林にまとめる。歩く所・灯籠・崖・水のそばには置かない
  function plant() {
    trees.length = tufts.length = 0; const G = w.map.G, m = w.map, P = w.map.P, keep = [[...m.start, 4], ...m.lamps.map((q) => [q.x, q.y, q.camp ? 4.2 : q.tower ? 4 : 3.2]), ...m.things.map((q) => [q.x, q.y, 2.6])];
    const flat = (x, y, r, tol = .25) => { const g = G[S.at(x, y)]; for (let e = -r; e <= r; e++) for (let f = -r; f <= r; f++) { const j = S.at(x + e, y + f); if (Math.abs(G[j] - g) > tol || w.W[j] > .02 || P[j] > 0 || w.I[j] > .1) return false; } return true; };
    const grove = (x, y) => Math.sin(x * .33 + 1.7 * Math.sin(y * .21)) * Math.sin(y * .39 + 2.1 * Math.sin(x * .17 + 1)) + .35 * Math.sin(x * .9 + y * 1.1);
    for (let k = 0; k < 9000 && trees.length < 150; k++) { const x = 1 + h2(k, 1) * (GW - 2), y = 1 + h2(k, 2) * (GH - 2), g = G[S.at(x, y)]; if (g <= SEA || g < .3 && h2(k, 6) < .8) continue; if (grove(x, y) < .25 && h2(k, 7) < .97) continue; if (!flat(x, y, 2) || keep.some((q) => Math.hypot(q[0] - x, q[1] - y) < q[2]) || trees.some((q) => Math.hypot(q.gx - x, q.gy - y) < 1.25)) continue;
      const v = h2(k, 3), hi = g > 4; trees.push({ k: v < (hi ? .95 : .62) ? 'pine' : v < .86 ? 'round' : 'cherry', gx: x, gy: y, i: S.at(x, y), x: x * K, y: y * K, s: .62 + .42 * h2(k, 4), a: 1 }); }
    for (let k = 0; k < 16000 && tufts.length < 560; k++) { const x = h2(k, 11) * GW, y = h2(k, 12) * GH, i = S.at(x, y), g = G[i]; if (g <= SEA || g < .2 && h2(k, 15) < .75 || w.W[i] > .02 || !flat(x, y, 1, .3)) continue; if (m.lamps.some((q) => Math.hypot(q.x - x, q.y - y) < 1.1) || tufts.some((q) => Math.abs(q.gx - x) < .5 && Math.abs(q.gy - y) < .5)) continue; tufts.push({ gx: x, gy: y, i, x: x * K, y: y * K, s: .44 + .36 * h2(k, 13), v: h2(k, 14), low: 1 }); }
  }
  // 斜めの岸や崖が階段に見えないように、角の升目は隣の値を借りる（Scale2x の考え方）
  const src = new Int32Array(NX * NY), mapSrc = () => { const G = w.map.G, P = w.map.P, eq = (p, q) => Math.abs(G[p] + P[p] - G[q] - P[q]) < .12; for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) { const X = x >> 1, Y = y >> 1, i = Y * GW + X, at = (p, q) => Math.max(0, Math.min(GH - 1, q)) * GW + Math.max(0, Math.min(GW - 1, p)), sx = x & 1 ? 1 : -1, sy = y & 1 ? 1 : -1, h = at(X + sx, Y), v = at(X, Y + sy), h0 = at(X - sx, Y), v0 = at(X, Y - sy); src[k] = eq(h, v) && !eq(h, v0) && !eq(v, h0) ? h : i; } };

  function follow(k) { const m = w.me, asp = innerWidth / innerHeight, tall = asp < 1, a = T.cam, e = smooth(0, 1, dawn); a.dist = tall ? 15.5 : 24.5 + 3 * e; const vw = tall ? 5.2 : Math.min(MW / 2, 12.2 * Math.min(1.25, asp / 1.78)), cl = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi), lead = [look[0] * .7, look[1] * .5];
    a.x += (cl(m.x * K + lead[0], vw, MW - vw) - a.x) * k; a.y += (cl(m.y * K - 1.1 + lead[1], 6.6, MH - 4.2) - a.y) * k; a.z += (.5 + Math.max(0, m.h) * Z * .8 - a.z) * k; }

  // ── 操作
  const keys = new Set(); addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'KeyR') load(); if (w.choice && (e.code === 'Digit1' || e.code === 'Digit2')) pickPower(e.code === 'Digit1' ? 'cold' : 'warm'); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); btn = 0; });
  // 指：左下を押すと、その場が歩くための丸い棒になる。ほかの所を押すと、そこに輪が出る。吸う・吐くは右下の丸で切り替える
  const modeB = $('mode'), put = () => { modeB.hidden = !touch; modeB.className = mode === 1 ? '' : 'hot'; modeB.querySelector('span').textContent = mode === 1 ? '吸う' : '吐く'; }; modeB.onpointerdown = (e) => { e.stopPropagation(); mode = 3 - mode; put(); }; put();
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') { if (!touch) { touch = true; put(); } if (e.clientX < innerWidth * .42 && e.clientY > innerHeight * .5 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, d: [0, 0] }; $('stick').hidden = false; $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; return; } ptr = [e.clientX, e.clientY - 46]; btn = mode; } else { ptr = [e.clientX, e.clientY]; btn = e.button === 2 || e.shiftKey ? 2 : 1; } };
  c.onpointermove = (e) => { if (stick && stick.id === e.pointerId) { const d = [e.clientX - stick.x, e.clientY - stick.y], L = Math.hypot(...d); stick.d = L > 12 ? d : [0, 0]; const q = Math.min(1, 42 / (L || 1)); $('stick').firstElementChild.style.transform = `translate(${d[0] * q}px,${d[1] * q}px)`; } else ptr = [e.clientX, e.clientY - (e.pointerType === 'touch' ? 46 : 0)]; };
  c.onpointerup = c.onpointercancel = (e) => { if (stick && stick.id === e.pointerId) { stick = null; $('stick').hidden = true; $('stick').firstElementChild.style.transform = ''; } else btn = 0; }; c.oncontextmenu = (e) => e.preventDefault();
  const dir = () => { if (stick) return stick.d; const k = (...q) => q.some((v) => keys.has(v)); return [(k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0)]; };
  // 旅人の近くでは、足元の高さの面で狙う（崖の上へ飛ばないように）
  const pick = (x, y) => { const p = T.toPlane(x, y, w.me.h * Z).map((v) => v / K); if (Math.hypot(p[0] - w.me.x, p[1] - w.me.y) < 4) return p; const q = T.toGround(x, y); return [q[0] / K, q[1] / K]; };
  const pickPower = (k) => { btn = 0; S.choose(w, k); }; for (const k of ['cold', 'warm']) $(k).onclick = () => pickPower(k);

  // ── 計算の値 → 描く値。高さ・水・氷は段のまま、雪・流れ・色はなめらかに
  function fields() {
    const { G, M, A, W, I, P, fx: qx, fy: qy } = w, TT = w.T;
    for (let i = 0; i < N; i++) { const s = G[i] <= SEA, d = Math.max(.3, W[i]), a = A[i]; one.S[i] = w.S[i] * Z; one.VX[i] = s ? .12 : ((qx[i] || 0) + (qx[i - 1] || 0)) * .5 / d * K; one.VY[i] = s ? .08 : ((qy[i] || 0) + (qy[i - GW] || 0)) * .5 / d * K; const q = a > .05 ? clamp((a - TT[i]) / a) : 0; cold[i] += (q - cold[i]) * .1; one.G[i] = (G[i] < .2 ? .35 : M[i]) * (1 - cold[i]) - cold[i] * .8; one.L[i] = s ? a : a * (1 - .35 * cold[i]); }
    for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) { const X = x >> 1, Y = y >> 1; let i = Y * GW + X; const i2 = Math.max(0, Math.min(GW - 1, X + (x & 1 ? 1 : -1))) - X, j2 = (Math.max(0, Math.min(GH - 1, Y + (y & 1 ? 1 : -1))) - Y) * GW; for (const q in one) { const A1 = one[q]; F[q][k] = A1[i] * .5625 + (A1[i + i2] + A1[i + j2]) * .1875 + A1[i + i2 + j2] * .0625; }
      i = src[k]; const s = G[i] <= SEA; F.H[k] = s ? -1 : G[i] * Z; F.I[k] = s ? Math.min(.3, I[i] * 1.6) : (I[i] + P[i]) * Z; F.W[k] = !s && W[i] > .015 ? W[i] * Z : 0; if (s || P[i] > .1) F.S[k] = 0; }
  }
  const stand = (x, y, h) => { const s = T.smooth(x * K, y * K); return Math.abs(s - h * Z) < .4 ? s : h * Z; }; // 絵の地面に足を合わせる

  function draw() {
    fields(); T.set(F); const m = w.me, sp = Math.hypot(m.vx, m.vy), f = w.heat / w.max, fl = 1 + .06 * Math.sin(t * 9) + .04 * Math.sin(t * 23), V = w.V, e = smooth(0, 1, dawn); if (sp > .4) face = Math.round(Math.atan2(m.vx, m.vy) / (Math.PI / 4));
    const cx = T.cam.x, cy = T.cam.y, near = (x, y, r = 16) => Math.abs(x - cx) < r + 3 && y > cy - r && y < cy + 9, props = [], fires = [], lights = [], dots = [], dot = (x, y, z, r, a, b, d, k = 0) => dots.push({ x, y, z, r, c: [a, b, d, k] }), glow = (x, y, z, r, k) => { dot(x, y, z, r, .46 * k, .21 * k, .055 * k); dot(x, y, z, r * .22, k, .74 * k, .36 * k, .9 * k); };
    const mx = m.x * K, my = m.y * K, mi = S.at(m.x, m.y), mz = stand(m.x, m.y, m.h) - (w.W[mi] > .55 ? .18 : 0) + (sp > .5 ? Math.abs(Math.sin(t * 10)) * .05 : 0);
    // 木：凍えた土地では雪をかぶり、あたたまると葉が出る。旅人を隠す木は、すける
    for (const q of trees) { if (!near(q.x, q.y) || w.W[q.i] > .8) continue; const dy = q.y - my, hide = dy > .1 && dy < 2.9 * q.s && Math.abs(q.x - mx) < 1.0 * q.s + .35; q.a += ((hide ? .28 : 1) - q.a) * .12; q.sn ??= 1; q.sn += (1 - smooth(.25, .8, w.A[q.i]) - q.sn) * .04; props.push({ k: q.k, x: q.x, y: q.y, s: q.s, snow: q.sn, alpha: q.a }); }
    for (const q of tufts) if (near(q.x, q.y) && (q.v < .30 || q.v > .97 || w.A[q.i] > .4) && w.W[q.i] < .12 && w.S[q.i] < .3 && w.I[q.i] < .05) { const a = w.A[q.i], wet = w.M[q.i]; props.push({ x: q.x, y: q.y, s: q.s, low: 1, k: a > .4 && wet > .42 ? (q.v < .45 ? 'bloom' : q.v < .85 ? 'lush' : 'shrub') : a > .4 && q.v > .7 ? 'lush' : 'straw', snow: a > .4 ? 0 : .8 }); }
    props.push({ k: 'walker', x: mx, y: my, z: mz, s: 1.28, f: face, warm: .03 + .13 * f, snow: 0, sway: 0 });
    for (const q of w.things) { if (q.gone) continue; const x = q.x * K, y = q.y * K, z = stand(q.x, q.y, q.h), hot = q.heavy ? q.fire / 12 : 0; props.push({ k: q.heavy ? 'stone' : 'crate', x, y, z, s: q.heavy ? .62 : .74, snow: q.heavy ? hot : q.burn > 0 ? 1 : 0, warm: 0 }); if (q.burn > 0) { fires.push({ x, y: y + .05, z: z + .2, s: .95, unlit: 1 }); lights.push({ x, y, z: z + .7, w: 4.5 * fl }); } else if (hot > .02) { lights.push({ x, y, z: z + .6, w: 3 * hot * fl }); dot(x, y + .05, z + .5, .9, .3 * hot, .11 * hot, .02 * hot); } }
    // 体が持つ熱：外套が光り、まわりの地面が照る
    lights.push({ x: mx, y: my + .1, z: mz + .55, w: (.3 + 3.0 * f) * fl }); dot(mx, my + .02, mz + .42, .5 + .7 * f, .24 * f, .078 * f, .014 * f);
    for (let k = 0; k < 14 * f; k++) { const u = (t * .7 + k * .137) % 1, q = k * 2.4 + t; dot(mx + Math.cos(q) * .22, my + .05, mz + .2 + u * 1.1, .026, 1 - u, .5 * (1 - u), .12 * (1 - u)); }
    // 火の台
    w.lamps.forEach((l, i) => { const x = l.x * K, y = l.y * K, k = l.fire / l.need; shown[i] = (shown[i] || 0) + ((l.got ? 1 : k * .55) - (shown[i] || 0)) * .08; const q = shown[i]; if (!near(x, y, 24)) return; const g = stand(l.x, l.y, w.G[S.at(l.x, l.y)]), s = l.tower ? 1.0 : l.camp ? .9 : 1.0, hz = l.tower ? 3.85 : l.camp ? .4 : 1.24;
      if (l.camp) { props.push({ k: 'camp', x, y, z: g, s, snow: 0 }); if (q > .03) { fires.push({ x, y: y + .02, z: g + .06, s: .3 + .7 * k, unlit: 1 }); lights.push({ x, y, z: g + .6, w: 3.2 * k * fl }); } }
      else { { const p = { x, y: y - (l.tower ? .5 : 0), z: g - .02, s, snow: 1 - w.A[S.at(l.x, l.y)] }; props.push({ ...p, k: l.tower ? 'light' : 'lantern' }); if (q > .02) props.push({ ...p, k: l.tower ? 'lightlit' : 'lanternlit', y: p.y + .004, alpha: Math.min(1, q * 1.1), noshadow: 1 }); } if (q > .02) { glow(x, y + (l.tower ? -.5 : .03), g + hz, (l.tower ? 1.0 : .3) + (l.tower ? 1.4 : .6) * q, Math.min(1, q * .8)); lights.push({ x, y: y + .2, z: g + hz + .1, w: (l.tower ? 5 + 4 * e : 3.0) * q * fl }); } else dot(x, y + .02, g + hz, .6, .05, .08, .12); }
      // たまった熱の量を、火の台のまわりの粒で見せる
      if (!l.camp && !l.got) { const n = Math.round(l.need), rr = l.tower ? 1.0 : .62, b = Math.hypot(l.x - m.x, l.y - m.y) < 6 ? 1 : .4; for (let j = 0; j < n; j++) { const q2 = Math.PI / 2 - (j + .5) / n * 6.2832, on = j < k * n - .01; if (on) dot(x + Math.cos(q2) * rr, y + .06, g + hz + Math.sin(q2) * rr, .06, b, .55 * b, .14 * b, b); else dot(x + Math.cos(q2) * rr, y + .06, g + hz + Math.sin(q2) * rr, .044, .55 * b, .62 * b, .72 * b, .7 * b); } } });
    lights.sort((p, q) => q.w - p.w);
    // 熱が、地面と体のあいだを移る
    const g = w.ring, moving = g.on === 1 ? w.heat < w.max - .05 : g.on === 2 && w.heat > .05; if (moving) for (let k = 0; k < 30; k++) { const u = (t * 1.6 + k * .083) % 1, v = g.on === 1 ? u : 1 - u, q = k * 2.4, rr = g.r * K * (.3 + .7 * ((k * 7 % 10) / 10)), x0 = g.x * K + Math.cos(q) * rr, y0 = g.y * K + Math.sin(q) * rr, k1 = Math.sin(u * Math.PI); dot(x0 + (mx - x0) * v, y0 + (my - y0) * v, T.top(x0, y0) * (1 - v) + (mz + .4) * v + .3 + .7 * Math.sin(v * Math.PI), .05, k1, .55 * k1, .15 * k1, .2 * k1); }
    if (g.on === 1 && moving) for (let k = 0; k < 36; k++) { const u = (k * .377 + t * (.35 + (k % 5) * .05)) % 1, r = g.r * K * Math.sqrt((k + .5) / 36), q = k * 2.4, x = g.x * K + Math.cos(q) * r, y = g.y * K + Math.sin(q) * r, k1 = .85 * Math.min(1, u * 5, (1 - u) * 6); dot(x, y, T.top(x, y) + (1 - u) * 1.3, .026 + .012 * (k % 3), k1, k1, k1, k1); }
    // 輪が届く限りの円。近づいた時だけ、薄く見える
    { const R0 = S.R.reach, q = clamp((Math.hypot(g.x - m.x, g.y - m.y) - R0 + 1.2) / 1.2) * (1 - e); if (q > .02) for (let k = 0; k < 96; k++) { const a = k / 96 * 6.2832, x = (m.x + Math.cos(a) * R0) * K, y = (m.y + Math.sin(a) * R0) * K; if (x < 0 || y < 0 || x > MW || y > MH) continue; dot(x, y, Math.max(-.1, T.top(x, y)) + .06, .038, .55 * q, .66 * q, .76 * q, .5 * q); } }
    // 明るい土地には光る綿毛、暗い土地には粉雪が舞う
    for (let k = 0; k < 90; k++) { const x = ((k * 7.31 + t * (.12 + .1 * h2(k, 51))) % 30 + 30) % 30 + Math.floor((cx - 15) / 30) * 30, x1 = x < cx - 15 ? x + 30 : x, y1 = cy - 13 + h2(k, 52) * 19, i = S.at(x1 / K, y1 / K); if (x1 < 0 || x1 > MW || y1 < 0 || y1 > MH) continue; const a = w.A[i], z0 = Math.max(0, T.top(x1, y1)); if (a > .5) { if (k % 3) continue; const u = (t * .08 + h2(k, 53)) % 1, b = .8 * Math.sin(u * Math.PI); dot(x1 + .3 * Math.sin(t + k), y1, z0 + .3 + 1.6 * u, .030, b, .82 * b, .45 * b, .15 * b); } else { const u = (t * (.10 + .06 * h2(k, 54)) + h2(k, 55)) % 1, b = .55 * Math.min(1, u * 5, (1 - u) * 5); dot(x1 + .2 * Math.sin(t * .8 + k), y1, z0 + 2.8 * (1 - u), .028, b, b, b, b); } }
    // 湯気
    let nv = 0; for (let i = 0; i < N && nv < 90; i++) if (V[i] > .2 && (i % GW + (i / GW | 0)) % 2 === 0) for (let j = 0; j < 2; j++, nv++) { const x = (i % GW + .5) * K, y = ((i / GW | 0) + .5) * K, u = (t * .55 + h2(i, 3 + j)) % 1; fires.push({ x: x + .12 * Math.sin(t * 2 + i), y, z: Math.max(-.1, T.top(x, y)) + u * (.4 + Math.min(5, V[i])) * Z, s: .46 + u * .5, steam: .7 * Math.min(1, V[i]) * Math.sin(Math.min(1, u * 1.15) * Math.PI) }); }
    // 前の段の高さ：いま登れる高さまでは明るい点、足りない分は赤い点
    { const d = dir(); if (d[0] || d[1]) { const L = Math.hypot(...d); look = [d[0] / L, d[1] / L]; } const tx = m.x + look[0] * .8, ty = m.y + look[1] * .8, need = S.stand(w, tx, ty) - m.h, st = S.R.step; if (need > .35 && need < 7 && !w.won) for (let h = .2; h <= need + .01; h += .25) { const ok = h <= st + .05, r = ok ? .05 : .065; dot(tx * K - look[0] * .18 + .30, ty * K + .35, (m.h + h) * Z + .05, r, ...(ok ? need <= st ? [.75, 1, .7, 1] : [.9, .88, .8, .8] : [1, .22, .12, 1])); } }
    // 出来事：氷が割れる・古い氷が濡れる・灯籠がともる
    for (const q of w.events.splice(0)) fx.push({ ...q, t }); fx = fx.filter((q) => t - q.t < 1.6); for (const q of fx) { const x = (q.i % GW + .5) * K, y = ((q.i / GW | 0) + .5) * K, k = (t - q.t), z = Math.max(-.12, T.top(x, y) + (F.W ? w.W[q.i] * Z : 0)) + .08; if (q.kind === 'crack' && k < .8) { const b = 1 - k / .8; for (let n = 0; n < 5; n++) { const a = n * 1.26 + q.i; for (let j = 1; j < 6; j++) { const r = j * .09 * (.5 + k); dot(x + Math.cos(a + .2 * Math.sin(j * 2 + n)) * r, y + Math.sin(a) * r, z + .25 * k * (1 - k) * j * .3, .035 * (1.2 - j * .12), .9 * b, .97 * b, b, b); } } } else if (q.kind === 'sweat' && k < 1) { const b = 1 - k; dot(x, y + .2, z + (w.P[q.i] + w.I[q.i]) * Z * (1 - k), .05, .5 * b, .85 * b, b, .9 * b); } else if (q.kind === 'lit') for (let j = 0; j < 40; j++) { const a = j / 40 * 6.283, r = k * 3.6, b = 1 - k / 1.6, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; dot(X, Y, Math.max(0, T.top(X, Y)) + .25, .07, b, .6 * b, .2 * b, .4 * b); } }
    dawn = w.won ? Math.min(1, dawn + 1 / 300) : 0; T.cam.mix = e * .55; T.cam.clear = e;
    T.render(t, { props, dots, fires, lights: lights.slice(0, 11), ring: { x: g.x * K, y: g.y * K, r: g.r * K, a: (g.on ? 1 : .45) * (1 - e), hot: g.on === 2 } });
    hud();
  }
  const txt = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  let sayNow = '';
  function hud() {
    txt($('goal'), goal(w)); const f = w.heat / w.max; $('ember').style.setProperty('--f', f.toFixed(3)); txt($('heatn'), `${Math.floor(w.heat + .01)}`); $('ember').classList.toggle('low', w.heat < 3 && w.A[S.at(w.me.x, w.me.y)] < .4); $('ember').classList.toggle('full', w.heat > w.max - .3);
    for (const k of ['cold', 'warm']) { const el = $('p' + k); if (el.dataset.n !== String(w.pow[k])) { el.dataset.n = w.pow[k]; el.replaceChildren(...[1, 2, 3].map((n) => { const s = document.createElement('i'); if (n <= w.pow[k]) s.className = 'on'; return s; })); } }
    document.body.style.setProperty('--chill', smooth(2, 12, w.chill).toFixed(2));
    let s = guide(w, tipS, look); if (touch) s = s.replace('WASD か矢印キーで歩く', '画面の左下に指を置き、動かすと歩く').replace(/左ボタンを押し続ける/g, '「吸う」のまま押し続ける').replace(/右ボタンを押し続ける/g, '「吐く」に替えて押し続ける').replace('右ボタンで少し吐く', '「吐く」に替えて少し吐く').replace('左ボタンで冷やす', '「吸う」のまま押して冷やす'); if (s !== sayNow) { sayNow = s; $('say').textContent = s; $('say').classList.toggle('on', !!s); }
    const l = w.aim, y = l && l.need && !l.got ? WHY[w.why] || `あと ${Math.ceil(l.need - l.fire)}` : w.ring.on ? WHY[w.weak] || '' : ''; $('why').hidden = !y; if (y) { txt($('why'), y); $('why').style.left = clamp(ptr[0], 90, innerWidth - 90) + 'px'; $('why').style.top = ptr[1] + 'px'; }
    const p = $('pick'); if (p.hidden === !!w.choice) { p.hidden = !w.choice; if (w.choice) for (const k of ['cold', 'warm']) { $(k).querySelector('div').innerHTML = POWER[k][w.pow[k]] || ''; $(k).querySelector('img').src = new URL(`../ui/pow_${k}${w.pow[k] + 1}.webp`, import.meta.url).href; $(k).hidden = w.pow[k] >= 3; } }
  }
  let last = 0, acc = 0; const loop = (n) => { requestAnimationFrame(loop); const real = (n - last) / 1000, d = Math.min(.05, real); last = n; if (manual) return; slow = slow * .95 + Math.min(.2, real) * .05; if (slow > .024 && T.quality > .4) { T.quality -= .12; slow = .014; } t += d; acc += d; [w.ring.x, w.ring.y] = pick(...ptr); w.ring.on = btn; while (acc > 1 / 60) { S.step(w, 1 / 60, dir()); acc -= 1 / 60; } follow(Math.min(1, d * 3.5)); draw(); };
  const load0 = load; load0(); mapSrc();
  window.G = { get w() { return w; }, S, T, load, draw, pick, K, follow, get cam() { return T.cam; }, set dawn(v) { dawn = v; }, set look(v) { look = v; }, tick: (d = [0, 0], x, y, b = 0) => { t += 1 / 60; if (x !== undefined) { w.ring.x = x; w.ring.y = y; w.ring.on = b; } else w.ring.on = 0; if (d[0] || d[1]) look = d; S.step(w, 1 / 60, d); follow(1 / 16); }, set manual(v) { manual = v; } }; window.READY = true; requestAnimationFrame(loop);
}
