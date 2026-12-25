import * as S from './sim.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), $ = (i) => document.getElementById(i); let W, H, sc, ox, oy, L = 0, rule = 'A', w, auto = true;
const size = () => { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; g.setTransform(d, 0, 0, d, 0, 0); sc = Math.min(W / S.W, (H - 50) / S.H); ox = (W - S.W * sc) / 2; oy = (H - S.H * sc) / 2 + 22; }; addEventListener('resize', size); size();
const load = (i = L) => { L = (i + S.LEVELS.length) % S.LEVELS.length; w = S.make(S.LEVELS[L], rule); $('msg').textContent = `${L + 1}. ${w.lv.t}`; $('rule').textContent = '決まり：' + ({ A: 'A すぐ溶ける', B: 'B 氷が残る・旅人は寒いと眠る', C: 'C 氷が少し残る' })[rule]; };
$('re').onclick = () => load(); $('next').onclick = () => load(L + 1); $('rule').onclick = () => { rule = { A: 'B', B: 'C', C: 'A' }[rule]; load(); };
cv.onpointermove = cv.onpointerdown = (e) => { if (e.type === 'pointerdown' && w.done) return load(L + 1); w.ring.tx = (e.clientX - ox) / sc; w.ring.ty = (e.clientY - oy) / sc; };
const line = (p, wd, c) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.lineWidth = wd; g.strokeStyle = c; g.stroke(); };
function world(win) { const lv = w.lv; g.fillStyle = win ? '#e8eef2' : '#7fae5c'; g.fillRect(0, 0, S.W, S.H); g.lineJoin = 'round'; line(lv.path, 22, win ? '#cfd8de' : '#c9b27c'); lv.rivers.forEach((r) => line(r.line, r.w, win ? '#a9d3e6' : '#3d86b8')); if (!win) { g.setLineDash([26, 40]); g.lineDashOffset = -w.t * 60; lv.rivers.forEach((r) => { line(r.line, 3, '#7fb8dc'); }); g.setLineDash([]); } lv.bridges.forEach((b, i) => { if (win) line([b.a, b.b], 6, '#8a7560'); else { line([b.a, b.b], b.w * (1 - w.wither[i]), '#d86f9a'); line([b.a, b.b], 4, '#a34b70'); } }); }
function draw() {
  g.fillStyle = '#2b2f2a'; g.fillRect(0, 0, W, H); g.save(); g.translate(ox, oy); g.scale(sc, sc); g.beginPath(); g.rect(0, 0, S.W, S.H); g.clip(); world(false);
  g.save(); g.beginPath(); for (let y = 0; y < S.GH; y++) for (let x = 0; x < S.GW; x++) if (w.ice[y * S.GW + x] > 0) g.rect(x * S.CS, y * S.CS, S.CS + .5, S.CS + .5); g.clip(); g.globalAlpha = .75; world(true); g.restore();
  g.save(); g.beginPath(); g.arc(w.ring.x, w.ring.y, w.ring.r, 0, 7); g.clip(); world(true); g.restore();
  for (const d of w.drift) { const q = S.along(w.lv.rivers[d.river].line, d.s); g.save(); g.translate(q[0], q[1]); g.fillStyle = d.frozen ? '#a08b76' : '#8a5a34'; g.beginPath(); g.roundRect(-d.r, -14, d.r * 2, 28, 12); g.fill(); g.restore(); }
  g.fillStyle = '#b4483a'; const e = S.along(w.lv.path, w.L); g.fillRect(e[0] - 18, e[1] - 34, 36, 30); g.beginPath(); g.moveTo(e[0] - 26, e[1] - 32); g.lineTo(e[0], e[1] - 58); g.lineTo(e[0] + 26, e[1] - 32); g.fill();
  for (const o of w.walkers) { if (o.state === 'home') continue; const p = o.state === 'swim' ? o.at : S.along(w.lv.path, o.s); g.globalAlpha = o.state === 'swim' ? .4 : 1; g.fillStyle = '#ffcf4a'; g.strokeStyle = '#5a3d10'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1] - 9 - (o.state === 'walk' ? Math.abs(Math.sin(w.t * 9)) * 4 : 0), 11, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; if (o.state === 'wait' || o.state === 'sleep') { g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(o.state === 'wait' ? '…' : 'zz', p[0] + 12, p[1] - 18); } }
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(w.ring.x, w.ring.y, w.ring.r, 0, 7); g.stroke();
  if (w.done) { g.fillStyle = '#000a'; g.fillRect(0, 230, S.W, 70); g.fillStyle = '#fff'; g.font = '26px sans-serif'; g.textAlign = 'center'; g.fillText(`全員、家に着いた（${w.t.toFixed(0)}秒・落ちた回数 ${w.falls}）　押すと次へ`, S.W / 2, 274); g.textAlign = 'left'; }
  g.restore();
}
let last = performance.now(); const loop = (t) => { const d = Math.min(.05, (t - last) / 1000); last = t; if (auto && !w.done) S.step(w, d); draw(); requestAnimationFrame(loop); }; load(+new URLSearchParams(location.search).get('l') || 0); requestAnimationFrame(loop);
window.G = { get w() { return w; }, S, load, set rule(r) { rule = r; }, set auto(v) { auto = v; }, draw };
