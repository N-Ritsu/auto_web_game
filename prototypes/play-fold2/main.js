import * as F from './fold.js';
import { SHAPES, LEVELS } from './levels.js';
const S = 600, cv = document.getElementById('c'), g = cv.getContext('2d'), $ = (i) => document.getElementById(i);
let W, H, sc, ox, oy, L, lv, hist, st, drag, mode, t0, res, chips, shake = 0, clock = 0, tex;
const mk = (f) => { const c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d'); x.scale(2, 2); f(x); return c; };
const grain = (x, a) => { for (let i = 0; i < 5000; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${a * Math.random()})`; x.beginPath(); const px = Math.random() * S, py = Math.random() * S, r = Math.random() * 7; x.moveTo(px, py); x.lineTo(px + r, py + (Math.random() - .5) * 8); x.stroke(); } };
function load(i) {
  L = (i + LEVELS.length) % LEVELS.length; lv = LEVELS[L]; hist = [F.rect(S, S)]; st = hist[0]; drag = res = null; mode = 'play'; chips = [];
  const front = mk((x) => { lv.pic(x, S); grain(x, .05); }), back = mk((x) => { x.fillStyle = '#b9a98c'; x.fillRect(0, 0, S, S); grain(x, .12); });
  const lit = mk((x) => { lv.pic(x, S, true); grain(x, .05); });
  tex = { front, back, lit, glow: null }; msg(lv.t);
}
const msg = (t = '') => { $('msg').textContent = `${L + 1}枚目　折った回数 ${hist.length - 1}/${lv.k}　${t}`; };
function size() { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; g.setTransform(d, 0, 0, d, 0, 0); sc = Math.min((W - 30) / S, (H - 110) / S); ox = (W - S * sc) / 2; oy = (H - S * sc) / 2 + 22; }
addEventListener('resize', size); size();
// ---- 音（短い効果音だけ）
let ac; const noise = (dur, f, q, v, sweep = 1) => { if (!ac) return; const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; fl.frequency.exponentialRampToValueAtTime(f * sweep, ac.currentTime + dur); fl.Q.value = q; a.gain.value = v; s.connect(fl).connect(a).connect(ac.destination); s.start(); };
const bell = (f, at, v = .12) => { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .01); a.gain.exponentialRampToValueAtTime(.0005, t + 1.4); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + 1.5); };
// ---- 操作
const P = (e) => [(e.clientX - ox) / sc, (e.clientY - oy) / sc];
const spots = () => { const o = []; lv.marks.forEach((k) => { const m = F.nowM(st, k); const q = o.find((q) => F.dist(q.p, [m[4], m[5]]) < 5); if (q) q.ms.push(m); else o.push({ p: [m[4], m[5]], ms: [m] }); }); return o; };
const near = (p, r, not) => spots().filter((q) => !not || F.dist(q.p, not) > 8).map((q) => [F.dist(q.p, p), q]).sort((a, b) => a[0] - b[0]).filter((a) => a[0] < r)[0]?.[1];
const onPaper = (p) => st.some((f) => F.inside(f.poly, F.ap(F.inv(f.m), p)));
cv.onpointerdown = (e) => { ac ||= new AudioContext(); if (mode === 'done') { if (clock - t0 > hist.length * .55 + 1) res.ok ? load(L + 1) : (mode = 'play', st = hist.at(-1), res = null, msg()); return; } if (mode !== 'play') return; const p = P(e), s = near(p, 40); if (!s && !onPaper(p)) return; cv.setPointerCapture(e.pointerId); drag = { a: s ? s.p : p, off: s ? [s.p[0] - p[0], s.p[1] - p[1]] : [0, 0], s0: p, b: s ? s.p : p, v: s ? s.p : p, star: !!s, moved: false }; };
cv.onpointermove = (e) => { if (!drag) return; const p = P(e); if (F.dist(p, drag.s0) > 12) drag.moved = true; const q = [p[0] + drag.off[0], p[1] + drag.off[1]], s = drag.star && near(q, 26, drag.a); if (s && !drag.snap) noise(.05, 2400, 2, .15); drag.snap = !!s; drag.b = s ? s.p : q; };
cv.onpointerup = () => { if (!drag) return; const d = drag; drag = null; if (!d.moved) { if (near(d.s0, 40)) punch(near(d.s0, 40)); return; } if (F.dist(d.a, d.b) < 24) return; if (hist.length > lv.k) { msg('折れるのは' + lv.k + '回まで。「1つ開く」で戻せる'); return; } st = F.fold(st, F.crease(d.a, d.b)); hist.push(st); st.press = clock; noise(.22, 900, .7, .5, 2.2); msg(spots().length === 1 ? 'ぜんぶ重なった。押すと穴があく' : ''); };
$('undo').onclick = () => { if (mode !== 'play') return; if (hist.length > 1) hist.pop(); st = hist.at(-1); noise(.2, 1500, .7, .3, .5); msg(); }; $('next').onclick = () => load(L + 1);
function punch(s) {
  res = F.judge(st, s.ms[0], lv); res.X = s.ms[0]; mode = 'press'; t0 = clock;
}
function boom() { // 穴があく瞬間
  shake = 1; mode = 'done'; t0 = clock; noise(.12, 180, .8, 1.6, .4); noise(.06, 3000, 1, .5);
  st.forEach((f, i) => { if (F.inside(f.poly, F.ap(F.inv(f.m), [res.X[4], res.X[5]]))) chips.push({ x: res.X[4], y: res.X[5], vx: (Math.random() - .5) * 260, vy: -160 - Math.random() * 240, r: 0, vr: (Math.random() - .5) * 14, back: F.flipped(f.m), t: 0 }); });
  const holes = (x) => { for (const h of res.holes) { x.save(); x.transform(...h); x.fill(SHAPES[lv.shape].path); x.restore(); } };
  for (const k of ['front', 'back', 'lit']) { const x = tex[k].getContext('2d'); x.save(); x.globalCompositeOperation = 'destination-out'; holes(x); x.restore(); }
  tex.mask = mk((x) => { x.fillStyle = '#fff'; holes(x); });
  if (res.ok) res.hit.forEach((_, i) => bell([523, 659, 784, 988, 1175, 1318, 1568, 1760][i], hist.length * .5 + .15 * i));
  setTimeout(() => msg(res.bad.length ? '×の所にも穴があいた。押すと、折り直せる' : !res.hit.every(Boolean) ? `あと${res.hit.filter((h) => !h).length}つ、形が合っていない。押すと、折り直せる` : res.extra.length ? `ぜんぶ抜けた。余分な穴は${res.extra.length}つ` : 'ぴったり、ぜんぶ抜けた'), hist.length * 500);
}
// ---- 描画
const path = (poly, m) => { g.beginPath(); poly.forEach((p, i) => { const q = F.ap(m, p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); };
function facet(f, m, lit, shadow) {
  const back = F.flipped(m);
  if (shadow) { g.save(); g.shadowColor = `rgba(0,0,0,${.55 * shadow})`; g.shadowBlur = 26 * shadow; g.shadowOffsetY = 8 * shadow * sc; path(f.poly, m); g.fillStyle = '#222'; g.fill(); g.restore(); }
  g.save(); path(f.poly, m); g.clip(); g.transform(...m); g.drawImage(back ? tex.back : tex.front, 0, 0, S, S); if (lit > 0 && !back) { g.globalAlpha = lit; g.drawImage(tex.lit, 0, 0, S, S); } g.restore();
  path(f.poly, m); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; g.stroke();
}
// 折り目 line を軸に、動く側を角度 th（0＝開いている、π＝折れている）だけ起こして描く。真上から見るので、折り目に垂直な向きに cos 倍
function folding(base, line, th, press = 1) {
  const c = Math.cos(th), { n, c: k } = line, q = 1 - c;
  const T = [1 - q * n[0] * n[0], -q * n[0] * n[1], -q * n[0] * n[1], 1 - q * n[1] * n[1], q * k * n[0], q * k * n[1]];
  const stay = [], mv = [];
  for (const f of base) { const a = F.clip(f.poly, (p) => -F.side(line, F.ap(f.m, p))), b = F.clip(f.poly, (p) => F.side(line, F.ap(f.m, p))); if (a.length > 2) stay.push({ poly: a, m: f.m }); if (b.length > 2) mv.push({ poly: b, m: F.mul(T, f.m) }); }
  stay.forEach((f) => facet(f, f.m)); if (c < 0) mv.reverse();
  mv.forEach((f, i) => facet(f, f.m, 0, i ? 0 : .4 + Math.sin(th)));
  // 折り目のふくらみの光と影
  const w = 10 + 34 * (1 - press), ax = n[0] * k, ay = n[1] * k, sg = c < 0 ? -1 : 1, gr = g.createLinearGradient(ax, ay, ax + sg * n[0] * w, ay + sg * n[1] * w);
  const sh = Math.sin(th); gr.addColorStop(0, `rgba(0,0,0,${.35 + .2 * sh})`); gr.addColorStop(.35, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.save(); g.beginPath(); mv.forEach((f) => f.poly.forEach((p, i) => { const z = F.ap(f.m, p); i ? g.lineTo(...z) : g.moveTo(...z); })); g.clip(); g.fillStyle = gr; g.fillRect(-S, -S, 3 * S, 3 * S); if (sh > .02) { g.fillStyle = `rgba(0,0,0,${.35 * sh})`; g.fillRect(-S, -S, 3 * S, 3 * S); } g.restore();
}
function marks(fs, a = 1, live) {
  const sh = SHAPES[lv.shape].path, seen = [];
  lv.marks.forEach((k, i) => { const m = F.nowM(fs, k); if (!m) return; seen.push(m); g.save(); g.transform(...m); g.globalAlpha = a; g.lineWidth = 2.6; g.setLineDash([7, 5]); g.strokeStyle = live ? '#ffe9a8' : '#ffd36b'; g.shadowColor = '#000'; g.shadowBlur = 5; g.stroke(sh); g.fillStyle = 'rgba(255,211,107,.12)'; g.fill(sh); g.restore(); });
  (lv.avoid || []).forEach((p) => { const f = [...fs].reverse().find((f) => F.inside(f.poly, p)); const q = F.ap(f.m, p); g.strokeStyle = '#ff6a5a'; g.lineWidth = 4; g.globalAlpha = a; g.beginPath(); g.moveTo(q[0] - 9, q[1] - 9); g.lineTo(q[0] + 9, q[1] + 9); g.moveTo(q[0] + 9, q[1] - 9); g.lineTo(q[0] - 9, q[1] + 9); g.stroke(); g.globalAlpha = 1; });
  const o = []; seen.forEach((m) => { const q = o.find((q) => F.dist(q.p, [m[4], m[5]]) < 5); q ? q.n++ : o.push({ p: [m[4], m[5]], n: 1 }); });
  o.forEach((q) => { if (q.n > 1) { g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(q.p[0] + 30, q.p[1] - 30, 12, 0, 7); g.fill(); g.fillStyle = '#222'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText(q.n, q.p[0] + 30, q.p[1] - 25); } });
}
const ease = (u) => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
function draw(dt) {
  g.fillStyle = '#0d1019'; g.fillRect(0, 0, W, H); g.save(); shake *= .86; g.translate(ox + (Math.random() - .5) * shake * 10, oy + (Math.random() - .5) * shake * 10); g.scale(sc, sc);
  if (mode === 'play') {
    if (drag && drag.moved) { drag.v = [0, 1].map((i) => drag.v[i] + (drag.b[i] - drag.v[i]) * Math.min(1, dt * 22)); }
    if (drag && drag.moved && F.dist(drag.a, drag.v) > 3) { const l = F.crease(drag.a, drag.v), fs = F.fold(st, l); folding(st, l, Math.PI, .25); marks(fs, 1, true); if (drag.snap) { const pt = drag.b; g.strokeStyle = '#ffe9a8'; g.lineWidth = 2; g.beginPath(); g.arc(pt[0], pt[1], 36 + 3 * Math.sin(clock * 9), 0, 7); g.stroke(); } }
    else { st.forEach((f) => facet(f, f.m, 0, f.moved ? .5 : .25)); marks(st); if (spots().length === 1 && hist.length > 1) { const p = spots()[0].p; g.strokeStyle = `rgba(255,233,168,${.9 - (clock % 1.1) / 1.2})`; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], 26 + (clock % 1.1) * 26, 0, 7); g.stroke(); } }
  } else if (mode === 'press') { const u = (clock - t0) / .22; const s = 1 - .035 * Math.sin(Math.min(1, u) * Math.PI / 2), X = res.X; g.translate(X[4] * (1 - s), X[5] * (1 - s)); g.scale(s, s); st.forEach((f) => facet(f, f.m, 0, f.moved ? .5 : .25)); marks(st); if (u >= 1) boom(); }
  else {
    const n = hist.length - 1, u = (clock - t0 - .45) / .5, i = Math.floor(u);
    if (u < 0) st.forEach((f) => facet(f, f.m, 0, f.moved ? .5 : .25));
    else if (i < n) { const a = hist[n - i - 1]; folding(a, a.line || lineOf(n - i - 1), Math.PI * (1 - ease(u - i)), 1); if (i !== res.li) { res.li = i; noise(.25, 700, .7, .4, 2.5); } }
    else { // 開き終わり。裏から光が入る
      const v = Math.min(1, (u - n) / 1.2), e = 1 - (1 - v) ** 3;
      const gl = g.createRadialGradient(S / 2, S / 2, 50, S / 2, S / 2, S); gl.addColorStop(0, `rgba(255,190,90,${.35 * e})`); gl.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gl; g.fillRect(-S, -S, 3 * S, 3 * S);
      g.fillStyle = `rgb(${255 * e},${226 * e},${160 * e})`; g.fillRect(4, 4, S - 8, S - 8); facet(hist[0][0], F.ID, res.ok ? e : e * .5, .3);
      if (tex.mask) { g.save(); g.globalCompositeOperation = 'lighter'; const N = 14; for (let i = 0; i < N; i++) { const z = 1 + i * .028 * e; g.globalAlpha = .11 * e * (1 - i / N); g.filter = i ? 'none' : 'none'; g.translate(0, 0); g.drawImage(tint(), S / 2 - S / 2 * z, S / 2 - S / 2 * z, S * z, S * z); } g.globalAlpha = .8 * e; g.drawImage(tint(true), 0, 0, S, S); g.restore(); }
      if (!res.ok) { lv.marks.forEach((k, i) => { if (!res.hit[i]) { g.save(); g.transform(...F.markM(k)); g.strokeStyle = `rgba(255,110,90,${.6 + .4 * Math.sin(clock * 6)})`; g.lineWidth = 4; g.stroke(SHAPES[lv.shape].path); g.restore(); } }); }
    }
  }
  chips = chips.filter((c) => (c.t += dt) < 1.6); for (const c of chips) { c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.scale(1, Math.cos(c.t * 9)); g.globalAlpha = Math.min(1, 1.6 - c.t); g.fillStyle = c.back ? '#cdbd9d' : '#31456b'; g.fill(SHAPES[lv.shape].path); g.restore(); }
  g.restore();
}
const lineOf = (i) => lines[i]; let lines = [];
function tint(blur) { const k = blur ? 'tb' : 'tt'; if (tex[k]) return tex[k]; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); if (blur) x.filter = 'blur(14px)'; x.drawImage(tex.mask, 0, 0, S, S); if (blur) x.drawImage(tex.mask, 0, 0, S, S); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffc765'; x.fillRect(0, 0, S, S); return tex[k] = c; }
// 折るたびに折り目を覚えておく
const of = F.fold; const upd = cv.onpointerup; cv.onpointerup = () => { const d = drag, n = hist.length; upd(); if (hist.length > n) lines[n - 1] = F.crease(d.a, d.b); };
let last = performance.now(); function loop(t) { const d = Math.min(.05, (t - last) / 1000); last = t; clock += d; draw(d); requestAnimationFrame(loop); }
load(+new URLSearchParams(location.search).get('l') || 0); requestAnimationFrame(loop);
window.G = { get s() { return { L, mode, k: hist.length - 1, spots: spots().map((s) => [s.p, s.ms.length]), res: res && { ok: res.ok, extra: res.extra.length, bad: res.bad.length, holes: res.holes.length } }; }, get lv() { return lv; }, where: (i) => { const m = F.nowM(st, lv.marks[i]); return [m[4], m[5]]; }, load, scr: (p) => [p[0] * sc + ox, p[1] * sc + oy] };
