// 「熱を運ぶ」を、谷の景色の描き方で見せて遊ぶ。決まりは制作の sim.js / map.js（読むだけ）
// 使い方：<canvas id="c"> と #n（右上の数）、#say（案内）を置き、start({ S, island }) を呼ぶ
import { createTerra } from './terra.js';
export async function start({ S, island }) {
  const { GW, GH, N, SEA } = S, K = 24 / GW, Z = .50, $ = (i) => document.getElementById(i), c = $('c'), U = 2, NX = GW * U, NY = GH * U, a = () => new Float32Array(NX * NY), F = { H: a(), S: a(), W: a(), I: a(), VX: a(), VY: a(), G: a() }, cold = new Float32Array(N), one = { S: new Float32Array(N), VX: new Float32Array(N), VY: new Float32Array(N), G: new Float32Array(N) };
  const T = await createTerra(c, { w: GW * K, h: GH * K, nx: NX, ny: NY, sea: true, shore: 0, cam: { x: 12, y: 7.2, z: .6, dist: 26.5, pitch: 41, fov: 30, light: 'frost', to: 'dawn', mix: 0, clear: 0 } });
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  let w, ptr = [640, 420], btn = 0, last = 0, acc = 0, t = 0, face = 0, look = [0, -1], manual = false, lit = 0, shown = {}, slow = 0; const load = () => { w = S.make(island()); w.t = .01; lit = 0; cold.fill(0); shown = {}; }; load();
  const trees = [], tufts = []; { const G = w.map.G, m = w.map, keep = [m.start, m.goal, ...m.lamps, ...m.things.map((q) => [q.x, q.y]), [9, 17], [9, 20], [21, 19], [21, 17], [23.5, 13], [23.5, 11], [23, 11], [26, 10], [26, 18], [27.5, 19], [27.5, 17], [22, 8], [23, 6], [19, 9]]; // 木は飾り。歩く所・崖・水を避ける
    for (let k = 0; k < 4000 && trees.length < 60; k++) { const x = h2(k, 1) * GW, y = h2(k, 2) * GH, g = G[S.at(x, y)]; if (g <= SEA || (g < .3 && h2(k, 6) < .7)) continue; let ok = true; for (let e = -2; e <= 2 && ok; e++) for (let f = -2; f <= 2; f++) { const j = S.at(x + e, y + f); if (Math.abs(G[j] - g) > .25 || w.W[j] > .02) { ok = false; break; } } if (!ok || keep.some((q) => Math.hypot(q[0] - x, q[1] - y) < 2.4) || trees.some((q) => Math.hypot(q.gx - x, q.gy - y) < 1.4)) continue; const v = h2(k, 3); trees.push({ k: v < .62 ? 'pine' : v < .85 ? 'round' : 'cherry', gx: x, gy: y, x: x * K, y: y * K, s: .38 + .26 * h2(k, 4) }); } }
  const keys = new Set(); addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'KeyR') load(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  c.onpointermove = (e) => { ptr = [e.clientX, e.clientY]; }; c.onpointerdown = (e) => { ptr = [e.clientX, e.clientY]; btn = e.button === 2 || e.shiftKey ? 2 : 1; c.setPointerCapture(e.pointerId); }; c.onpointerup = c.onpointercancel = () => { btn = 0; }; c.oncontextmenu = (e) => e.preventDefault();
  const dir = () => { const k = (...q) => q.some((v) => keys.has(v)); return [(k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0)]; };
  // 旅人の近くでは、足元の高さの面で狙う（崖の上へ飛ばないように）
  const pick = (x, y) => { const p = T.toPlane(x, y, w.me.h * Z).map((v) => v / K); if (Math.hypot(p[0] - w.me.x, p[1] - w.me.y) < 4) return p; const q = T.toGround(x, y); return [q[0] / K, q[1] / K]; };
  // 斜めの岸や崖が階段に見えないように、角の升目は隣の高さを借りる（Scale2x の考え方）
  const src = new Int32Array(NX * NY); { const G = w.map.G, eq = (p, q) => Math.abs(p - q) < .12; for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) { const X = x >> 1, Y = y >> 1, i = Y * GW + X, at = (p, q) => Math.max(0, Math.min(GH - 1, q)) * GW + Math.max(0, Math.min(GW - 1, p)), sx = x & 1 ? 1 : -1, sy = y & 1 ? 1 : -1, h = at(X + sx, Y), v = at(X, Y + sy), h0 = at(X - sx, Y), v0 = at(X, Y - sy); src[k] = eq(G[h], G[v]) && !eq(G[h], G[v0]) && !eq(G[v], G[h0]) ? h : i; } }
  // 段の縁をくっきり見せるため、升目を縦横2倍に細かくして渡す。高さ・水・氷はそのまま、雪・流れ・色はなめらかに
  function fields() {
    for (let i = 0; i < N; i++) {
      const s = w.G[i] <= SEA, d = Math.max(.3, w.W[i]), g = w.G[i], r = Math.hypot(i % GW + .5 - w.ring.x, (i / GW | 0) + .5 - w.ring.y) < w.ring.r; one.S[i] = w.S[i] * Z;
      one.VX[i] = s ? .12 : ((w.fx[i] || 0) + (w.fx[i - 1] || 0)) * .5 / d * K; one.VY[i] = s ? .08 : ((w.fy[i] || 0) + (w.fy[i - GW] || 0)) * .5 / d * K;
      cold[i] = clamp(cold[i] + (r && w.ring.on === 1 && w.heat < w.max - .01 ? .02 : r && w.ring.on === 2 && w.heat > .05 ? -.05 : -.0005)); one.G[i] = (g < .2 ? .35 : g > 5 ? .75 : 1) * (1 - cold[i]) - cold[i]; // 熱を奪った地面は、色が抜けて青く静かになる
    }
    for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++, k++) {
      const X = x >> 1, Y = y >> 1; let i = Y * GW + X; const i2 = Math.max(0, Math.min(GW - 1, X + (x & 1 ? 1 : -1))) - X, j2 = (Math.max(0, Math.min(GH - 1, Y + (y & 1 ? 1 : -1))) - Y) * GW; for (const q in one) { const A = one[q]; F[q][k] = A[i] * .5625 + (A[i + i2] + A[i + j2]) * .1875 + A[i + i2 + j2] * .0625; }
      i = src[k]; const s = w.G[i] <= SEA; F.H[k] = s ? -1 : w.G[i] * Z; F.I[k] = s ? Math.min(.3, w.I[i] * 1.6) : w.I[i] * Z; F.W[k] = !s && w.W[i] > .015 ? w.W[i] * Z : 0;
      if (s) F.S[k] = 0;
    }
  }
  const stand = (x, y, h) => { const s = T.smooth(x * K, y * K); return Math.abs(s - h * Z) < .4 ? s : h * Z; }; // 絵の地面はなめらかなので、足をそこに合わせる
  function draw() {
    fields(); T.set(F); const m = w.me, sp = Math.hypot(m.vx, m.vy), f = w.heat / w.max, fl = 1 + .06 * Math.sin(t * 9) + .04 * Math.sin(t * 23), V = w.V || []; if (sp > .4) face = Math.round(Math.atan2(m.vx, m.vy) / (Math.PI / 4));
    const mx = m.x * K, my = m.y * K, mz = stand(m.x, m.y, m.h) - (w.W[S.at(m.x, m.y)] > .55 ? .18 : 0) + (sp > .5 ? Math.abs(Math.sin(t * 10)) * .05 : 0), e = lit * lit * (3 - 2 * lit), props = trees.filter((q) => w.W[S.at(q.gx, q.gy)] < .8), fires = [], lights = [], dots = [], glow = (x, y, z, r, k) => dots.push({ x, y, z, r, c: [.50 * k, .24 * k, .06 * k, 0] }, { x, y, z, r: r * .25, c: [k, .74 * k, .36 * k, .9 * k] });
    props.push({ k: 'walker', x: mx, y: my, z: mz, s: .96, f: face, warm: .05 + .36 * f, snow: 0 }, ...w.things.map((q) => ({ k: q.heavy ? 'stone' : 'crate', x: q.x * K, y: q.y * K, z: stand(q.x, q.y, q.h), s: q.heavy ? .56 : .62 })));
    // 体が持つ熱：外套が光り、まわりの地面が照る
    lights.push({ x: mx, y: my + .1, z: mz + .55, w: (.25 + 3.2 * f) * fl }); dots.push({ x: mx, y: my + .02, z: mz + .42, r: .5 + .7 * f, c: [.26 * f, .085 * f, .015 * f, 0] });
    for (let k = 0; k < 14 * f; k++) { const u = (t * .7 + k * .137) % 1, q = k * 2.4 + t; dots.push({ x: mx + Math.cos(q) * .22, y: my + .05, z: mz + .2 + u * 1.1, r: .026, c: [1 - u, .5 * (1 - u), .12 * (1 - u), 0] }); }
    // 火の台：たき火・灯籠・灯台。たまった熱の分だけ明るい
    w.lamps.forEach((l, i) => { const x = l.x * K, y = l.y * K, g = stand(l.x, l.y, w.G[S.at(l.x, l.y)]), k = l.fire / l.need; shown[i] = (shown[i] || 0) + ((l.got ? 1 : k * .55) - (shown[i] || 0)) * .08; const q = shown[i];
      if (l.camp) { props.push({ k: 'camp', x, y, z: g, s: .72 }); if (q > .03) { fires.push({ x, y: y + .02, z: g + .06, s: .25 + .55 * q, unlit: 1 }); lights.push({ x, y, z: g + .5, w: 3.0 * q * fl }); } }
      else if (l.need > 15) { props.push({ k: 'tower', x, y: y - .45, z: g, s: .92 }); if (q > .02) { glow(x, y - .45, g + 2.05, .8 + .9 * q * (l.got ? 1 : .4), Math.min(1, q * 1.1)); lights.push({ x, y, z: g + 2.6, w: (l.got ? 6 + 3 * e : 2 * q) * fl }); } }
      else { props.push({ k: 'lantern', x, y, z: g - .02, s: .62, warm: .10 * q }); if (q > .02) { glow(x, y + .03, g + .62, .25 + .55 * q, q); lights.push({ x, y: y + .2, z: g + .7, w: 2.6 * q * fl }); } else dots.push({ x, y: y + .02, z: g + .62, r: .5, c: [.05, .07, .10, 0] }); } });
    lights.sort((p, q) => q.w - p.w).splice(9);
    // 熱が、地面と体のあいだを移る
    const flow = w.ring.on === 1 ? w.heat < w.max - .05 : w.ring.on === 2 && w.heat > .05; if (flow) for (let k = 0; k < 30; k++) { const u = (t * 1.6 + k * .083) % 1, v = w.ring.on === 1 ? u : 1 - u, q = k * 2.4, rr = w.ring.r * K * (.3 + .7 * ((k * 7 % 10) / 10)), x0 = w.ring.x * K + Math.cos(q) * rr, y0 = w.ring.y * K + Math.sin(q) * rr, x = x0 + (mx - x0) * v, y = y0 + (my - y0) * v, k1 = Math.sin(u * Math.PI); dots.push({ x, y, z: T.top(x0, y0) * (1 - v) + (mz + .4) * v + .3 + .7 * Math.sin(v * Math.PI), r: .05, c: [k1, .55 * k1, .15 * k1, .2 * k1] }); }
    if (w.ring.on === 1 && flow) for (let k = 0; k < 36; k++) { const u = (k * .377 + t * (.35 + (k % 5) * .05)) % 1, r = w.ring.r * K * Math.sqrt((k + .5) / 36), q = k * 2.4, x = w.ring.x * K + Math.cos(q) * r, y = w.ring.y * K + Math.sin(q) * r, k1 = .85 * Math.min(1, u * 5, (1 - u) * 6); dots.push({ x, y, z: T.top(x, y) + (1 - u) * 1.3, r: .026 + .012 * (k % 3), c: [k1, k1, k1, k1] }); }
    // 湯気の柱
    let nv = 0; for (let i = 0; i < N && nv < 90; i++) if (V[i] > .2 && (i % GW + (i / GW | 0)) % 2 === 0) for (let j = 0; j < 2; j++, nv++) { const x = (i % GW + .5) * K, y = ((i / GW | 0) + .5) * K, u = (t * .55 + h2(i, 3 + j)) % 1; fires.push({ x: x + .12 * Math.sin(t * 2 + i), y, z: T.top(x, y) + u * (.4 + Math.min(3.5, V[i])) * Z, s: .42 + u * .45, steam: .55 * Math.min(1, V[i]) * Math.sin(Math.min(1, u * 1.15) * Math.PI) }); }
    // 前の段の高さ：いま登れる高さまでは明るい点、足りない分は赤い点
    { const d = dir(); if (d[0] || d[1]) look = d; const L = Math.hypot(...look) || 1, tx = m.x + look[0] / L * .8, ty = m.y + look[1] / L * .8, need = S.stand(w, tx, ty) - m.h, st = S.R.step; if (need > .35 && need < 6 && !w.won) for (let h = .2; h <= need + .01; h += .25) { const ok = h <= st + .05; dots.push({ x: tx * K - look[0] * .18 + .30, y: (ty) * K + .35, z: (m.h + h) * Z + .05, r: ok ? .05 : .065, c: ok ? (need <= st ? [.75, 1, .7, 1] : [.9, .88, .8, .8]) : [1, .22, .12, 1] }); } }
    const done = w.won; lit = done ? Math.min(1, lit + 1 / 240) : 0; T.cam.mix = e * .55; T.cam.clear = e; T.cam.pitch = 41 - 17 * e; T.cam.z = .6 + 2.3 * e; T.cam.y = 7.2 - 2.4 * e; // 全部ともると、夜が明けはじめ、霧が晴れて、次の島が見える
    props.push({ k: 'tower', x: 3.4, y: -13.6, z: T.isleTop(), s: 1.25 });
    T.render(t, { props, dots, fires, lights, ring: { x: w.ring.x * K, y: w.ring.y * K, r: w.ring.r * K, a: (w.ring.on ? 1 : .45) * (1 - e), hot: w.ring.on === 2 } });
    const left = w.lamps.filter((l) => !l.camp); $('n').textContent = `ともした火 ${left.filter((l) => l.got).length} / ${left.length}`;
    $('say').textContent = w.won ? (lit > .6 ? '霧の向こうに、次の島が見えた' : '') : w.t < 9 ? 'WASDか矢印で歩く。島の3つの灯籠と、山の上の灯台に火をともそう' : w.t < 20 ? '左を押すと、輪の中の熱を吸う（水は凍り、雪が積もる）。浜のたき火からも吸える' : w.t < 32 ? '右を押すと、熱を吐く（雪は溶け、水は湯気になって体を持ち上げる）。灯籠のそばで吐くと、火がともる' : '';
  }
  const loop = (n) => { requestAnimationFrame(loop); const real = (n - last) / 1000, d = Math.min(.05, real); last = n; if (manual) return; slow = slow * .95 + Math.min(.2, real) * .05; if (slow > .028 && T.quality > .4) { T.quality -= .15; slow = .016; } t += d; acc += d; [w.ring.x, w.ring.y] = pick(...ptr); w.ring.on = btn; while (acc > 1 / 60) { if (!w.won) S.step(w, 1 / 60, dir()); acc -= 1 / 60; } draw(); };
  window.G = { get w() { return w; }, S, T, load, draw, pick, K, set lit(v) { lit = v; }, tick: (d = [0, 0]) => { t += 1 / 60; if (!w.won) S.step(w, 1 / 60, d); }, set manual(v) { manual = v; } }; window.READY = true; requestAnimationFrame(loop);
}
