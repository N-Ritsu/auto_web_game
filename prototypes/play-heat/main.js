import * as S from './sim.js'; import { island } from './map.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), { GW, GH, SEA } = S; let W, H, U, ox, oy, w, manual = false, walkTo = null; const Z = .62, YS = .8;
const size = () => { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; g.setTransform(d, 0, 0, d, 0, 0); U = Math.min(W / (GW + 1), (H - 30) / (GH * YS + 5)); ox = (W - GW * U) / 2; oy = H - GH * YS * U - 6; }; addEventListener('resize', size); size();
const load = () => { w = S.make(island()); w.t = .01; walkTo = null; }; document.getElementById('r').onclick = load;
const keys = new Set(); addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'KeyR') load(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', (e) => keys.delete(e.code));
const X = (x) => ox + x * U, Y = (y, h) => oy + y * YS * U - h * Z * U; let ptr = [0, 0], btn = 0;
// 画面の位置から、いちばん手前に見えている升目を探す
const pick = (px, py) => { const x = (px - ox) / U; for (let y = GH - .05; y > 0; y -= .12) { const i = S.at(x, y), h = Math.max(0, S.solid(w, i) + w.W[i]); if (Y(y, h) <= py) return [x, y]; } return [x, (py - oy) / U / YS]; };
cv.onpointermove = (e) => { ptr = [e.clientX, e.clientY]; }; cv.onpointerdown = (e) => { ptr = [e.clientX, e.clientY]; btn = e.button === 2 || e.shiftKey ? 2 : 1; cv.setPointerCapture(e.pointerId); }; cv.onpointerup = () => { btn = 0; }; cv.oncontextmenu = (e) => e.preventDefault();
const dir = () => { const k = (...c) => c.some((v) => keys.has(v)); return [(k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), (k('KeyS', 'ArrowDown') ? 1 : 0) - (k('KeyW', 'ArrowUp') ? 1 : 0)]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = (c, l = 1) => `rgb(${c.map((v) => Math.max(0, Math.min(255, v * l)) | 0)})`;
function draw() {
  g.fillStyle = '#16303d'; g.fillRect(0, 0, W, H); const a = w.ring, m = w.me;
  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x, G = w.G[i]; if (G <= SEA) { if ((x * 7 + y * 13 + (w.t * 2 | 0)) % 23 === 0) { g.fillStyle = '#2a4b5a'; g.fillRect(X(x), Y(y, -.4), U * .7, 2); } continue; }
      const s = w.S[i], c = w.I[i], q = w.W[i], h = G + s + c, top = h + q; let col = G < .3 ? [214, 196, 150] : mix([98, 142, 84], [150, 150, 120], Math.max(0, Math.min(1, (G - 2) / 6))); const rock = [118, 104, 92];
      if (c > .03) col = mix(col, [150, 205, 232], Math.min(1, .5 + c)); if (s > .03) col = mix(col, [244, 248, 255], Math.min(1, s * 2.2)); const up = y ? S.solid(w, i - GW) : h, li = x ? S.solid(w, i - 1) : h, shade = .93 + Math.max(-.14, Math.min(.14, (h - li) * .16)) - (up - h > .8 ? .12 : 0);
      g.fillStyle = css(col, shade); const T = Y(y, h); g.fillRect(X(x), T, U + .7, YS * U + .7);
      const dn = y < GH - 1 ? (w.G[i + GW] <= SEA ? -1 : S.solid(w, i + GW)) : -1; if (h - dn > .02) { const f = (h - dn) * Z * U; g.fillStyle = css(s + c > .25 ? mix([150, 205, 232], [225, 235, 248], s / (s + c)) : rock, .78); g.fillRect(X(x), T + YS * U, U + .7, f + .7); }
      if (q > .02) { const sp = Math.hypot(w.fx[i], w.fy[i]); g.globalAlpha = Math.min(.88, .35 + q * .7); g.fillStyle = css(mix([44, 120, 150], [190, 232, 240], Math.min(1, sp * .13))); const T2 = Y(y, top), ld = y < GH - 1 ? Math.max(dn, dn + w.W[i + GW]) : -1; g.fillRect(X(x), T2, U + .7, YS * U + .7); if (top - ld > .25) { g.fillStyle = '#d5eef4'; g.fillRect(X(x), T2 + YS * U, U + .7, (top - ld) * Z * U); } g.globalAlpha = 1; }
    }
    // この列にある物
    for (const t of w.things) if ((t.y | 0) === y) { const s = U * 1.15, z = t.size * Z * U; g.fillStyle = '#0004'; g.fillRect(X(t.x) - s / 2, Y(t.y, t.h) + s * .25, s, s * .25); g.fillStyle = t.heavy ? '#7d7a80' : '#a9743e'; g.fillRect(X(t.x) - s / 2, Y(t.y, t.h) - z - s * .35, s, z + s * .75); g.fillStyle = t.heavy ? '#a09da4' : '#cf9a5c'; g.fillRect(X(t.x) - s / 2, Y(t.y, t.h) - z - s * .35, s, s * .75); }
    for (const l of w.lamps) if (!l.got && (l.y | 0) === y) { const h = S.stand(w, l.x, l.y); g.fillStyle = '#ffd76a'; g.shadowColor = '#ffb52e'; g.shadowBlur = 18; g.beginPath(); g.arc(X(l.x), Y(l.y, h) - U * .6 - Math.sin(w.t * 3) * 3, U * .34, 0, 7); g.fill(); g.shadowBlur = 0; }
    const e = w.map.goal; if ((e[1] | 0) === y) { const b = Y(e[1], w.G[S.at(...e)]); g.fillStyle = '#f4efe4'; g.fillRect(X(e[0]) - U * .55, b - U * 4, U * 1.1, U * 4); g.fillStyle = '#c4483a'; g.fillRect(X(e[0]) - U * .55, b - U * 2.8, U * 1.1, U * .8); g.fillStyle = '#ffe9a0'; g.shadowColor = '#ffd76a'; g.shadowBlur = 30; g.fillRect(X(e[0]) - U * .4, b - U * 4.7, U * .8, U * .8); g.shadowBlur = 0; }
    if ((m.y | 0) === y) { const b = Y(m.y, m.h); g.fillStyle = '#0005'; g.beginPath(); g.ellipse(X(m.x), b, U * .4, U * .2, 0, 0, 7); g.fill(); g.fillStyle = '#e8792d'; g.beginPath(); g.arc(X(m.x), b - U * .5, U * .45, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(m.x) + m.vx * 1.2, b - U * .55 + m.vy * .8, U * .16, 0, 7); g.fill(); }
  }
  for (let i = 0; i < S.N; i++) if (w.V[i] > .2) { const x = i % GW, y = i / GW | 0, h = S.solid(w, i) + w.W[i]; g.fillStyle = `rgba(255,255,255,${Math.min(.5, w.V[i] * .16)})`; g.fillRect(X(x) - 2, Y(y, h + w.V[i]) - 4 * Math.sin(w.t * 9 + i), U + 4, w.V[i] * Z * U + U * .6); }
  { const cx = X(m.x), cy = Y(m.y, m.h) - U * .5; g.lineWidth = 5; g.strokeStyle = '#0006'; g.beginPath(); g.arc(cx, cy, U * .95, 0, 7); g.stroke(); g.strokeStyle = '#ff8a3c'; g.beginPath(); g.arc(cx, cy, U * .95, -1.57, -1.57 + 6.283 * w.heat / w.max); g.stroke(); }
  g.lineWidth = a.on ? 3 : 1.5; g.strokeStyle = a.on === 2 ? '#ffb04a' : a.on ? '#dff4ff' : '#ffffff88'; g.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40 * 6.283, x = a.x + Math.cos(t) * a.r, y = a.y + Math.sin(t) * a.r, i = S.at(x, y), h = Math.max(0, S.solid(w, i) + w.W[i]); k ? g.lineTo(X(x), Y(y, h)) : g.moveTo(X(x), Y(y, h)); } g.stroke();
  document.getElementById('m').innerHTML = w.won ? `灯台に着いた（${w.t.toFixed(0)}秒）` : `灯台まで歩こう。　WASD・矢印：歩く<br>左を押す：熱を吸う（雪が積もり、水は凍る）／右を押す：吸った熱を吐く（雪と氷は溶け、水は湯気になって、上にあるものを持ち上げる）<br>体のまわりの橙の輪が、持っている熱。いっぱいになると吸えない　灯り ${w.lamps.filter((l) => l.got).length} / ${w.lamps.length}`;
}
let last = 0, acc = 0; const loop = (t) => { requestAnimationFrame(loop); const d = Math.min(.05, (t - last) / 1000); last = t; if (manual) return; acc += d; [w.ring.x, w.ring.y] = pick(...ptr); w.ring.on = btn; while (acc > 1 / 60) { if (!w.won) S.step(w, 1 / 60, dir()); acc -= 1 / 60; } draw(); };
load(); requestAnimationFrame(loop); window.G = { pick, get w() { return w; }, S, load, draw, set manual(v) { manual = v; }, X, Y };
