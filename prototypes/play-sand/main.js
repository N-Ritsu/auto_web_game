import * as S from './sim.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), $ = (i) => document.getElementById(i), R = 640, off = document.createElement('canvas'); off.width = off.height = R; const og = off.getContext('2d'), img = og.createImageData(R, R), acc = new Float32Array(R * R);
let W, H, sz, ox, oy, L = 0, s, auto = true;
const size = () => { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; g.setTransform(d, 0, 0, d, 0, 0); sz = Math.min(W - 24, H - 90); ox = (W - sz) / 2; oy = (H - sz) / 2 + 24; }; addEventListener('resize', size); size();
const NAMES = ['低い音', 'やや低い音', '中の音', '高い音', 'とても高い音'];
function load(i = L) { L = (i + S.LEVELS.length) % S.LEVELS.length; s = S.make(S.LEVELS[L]); $('notes').innerHTML = ''; s.lv.notes.forEach((n) => { const b = document.createElement('button'); b.textContent = NAMES[n]; b.onclick = () => { s.note = n; note(); }; b.dataset.n = n; $('notes').append(b); }); note(); }
const note = () => { [...$('notes').children].forEach((b) => b.classList.toggle('on', +b.dataset.n === s.note)); if (osc) osc.frequency.setTargetAtTime(F(), ac.currentTime, .03); };
let ac, osc, gain; const F = () => { const [n, m] = S.NOTES[s.note]; return 70 * Math.sqrt(n * n + m * m); };
const P = (e) => [Math.max(0, Math.min(1, (e.clientX - ox) / sz)), Math.max(0, Math.min(1, (e.clientY - oy) / sz))];
cv.onpointerdown = (e) => { if (!ac) { ac = new AudioContext(); osc = ac.createOscillator(); gain = ac.createGain(); gain.gain.value = 0; osc.frequency.value = F(); osc.connect(gain).connect(ac.destination); osc.start(); } s.p = P(e); s.hold = true; gain.gain.setTargetAtTime(.08, ac.currentTime, .05); cv.setPointerCapture(e.pointerId); };
cv.onpointermove = (e) => { if (s.hold) s.p = P(e); }; cv.onpointerup = () => { s.hold = false; gain.gain.setTargetAtTime(0, ac.currentTime, .25); };
$('re').onclick = () => load(); $('next').onclick = () => load(L + 1); addEventListener('keydown', (e) => { const n = s.lv.notes[+e.key - 1]; if (n != null) { s.note = n; note(); } });
function draw() {
  g.fillStyle = '#14110f'; g.fillRect(0, 0, W, H); g.save(); g.translate(ox, oy); g.scale(sz, sz);
  const gr = g.createLinearGradient(0, 0, 1, 1); gr.addColorStop(0, '#3a3029'); gr.addColorStop(.5, '#241d19'); gr.addColorStop(1, '#322821'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
  s.lv.cups.forEach((c, i) => { const f = s.got[i] / s.N; g.fillStyle = '#5b431f'; g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); g.fillStyle = '#ffd37a'; g.beginPath(); g.arc(c[0], c[1], c[2] * Math.min(1, Math.sqrt(f * s.lv.cups.length / s.lv.need)), 0, 7); g.fill(); g.strokeStyle = '#ffd37a'; g.lineWidth = .004; g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.stroke(); });
  s.lv.pits.forEach((c) => { g.fillStyle = '#000'; g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); g.strokeStyle = '#a33'; g.lineWidth = .003; g.stroke(); });
  acc.fill(0); for (let i = 0; i < s.N; i++) { if (s.st[i]) continue; const x = s.x[i] * R | 0, y = s.y[i] * R | 0, k = y * R + x; acc[k] += 1; acc[k + 1] += .5; acc[k + R] += .4; }
  const d = img.data; for (let i = 0; i < acc.length; i++) { const v = acc[i], j = i * 4; if (v) { d[j] = 255; d[j + 1] = 214 + Math.min(30, v * 8); d[j + 2] = 140 + Math.min(80, v * 20); d[j + 3] = Math.min(255, 110 + v * 60); } else d[j + 3] = 0; } og.putImageData(img, 0, 0); g.drawImage(off, 0, 0, 1, 1);
  if (s.hold) { g.strokeStyle = '#fff'; g.lineWidth = .003; g.beginPath(); g.arc(s.p[0], s.p[1], .022, 0, 7); g.stroke(); } g.restore();
  const got = s.got.reduce((a, b) => a + b, 0) / s.N; const ok = s.lv.cups.every((_, i) => s.got[i] / s.N * s.lv.cups.length >= s.lv.need);
  $('msg').textContent = `${L + 1}. ${s.lv.t}　集めた ${(got * 100).toFixed(0)}%　落とした ${(s.lost / s.N * 100).toFixed(0)}%${ok ? '　★できた' : ''}`;
}
let last = performance.now(); const loop = (t) => { const d = Math.min(.04, (t - last) / 1000); last = t; if (auto) S.step(s, d); draw(); requestAnimationFrame(loop); }; load(+new URLSearchParams(location.search).get('l') || 0); requestAnimationFrame(loop);
window.G = { get s() { return s; }, S, load, set auto(v) { auto = v; }, draw };
