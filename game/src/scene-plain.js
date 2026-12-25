// 絵がまだない庭を、色だけで描く。絵の係の scene.js と同じ呼び方にそろえてある
import * as S from './sim.js';
const YS = .8;
export async function createScene(cv) {
  const g = cv.getContext('2d'); let W, H, sc, ox, oy;
  const line = (p, wd, c) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.lineWidth = wd; g.strokeStyle = c; g.stroke(); };
  function ground(w, win) {
    const lv = w.lv; g.lineJoin = 'round'; g.lineCap = 'butt'; g.fillStyle = win ? '#e8eef2' : '#86b35f'; g.fillRect(0, 0, 12, 10);
    [...lv.path, ...(lv.path2 || [])].forEach((q) => q.pts && line(q.pts, .5, win ? '#cfd8de' : '#d0b985')); lv.gaps.forEach((q) => line(q.pts, q.width, '#2a2320')); lv.river.forEach((r) => line(r.pts, r.width + .16, win ? '#c5ced6' : '#7a6243')); lv.river.forEach((r) => line(r.pts, r.width, win ? '#b5bcc6' : '#9c8058'));
    for (const c of w.cells) if (c.wet > .02) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); const wd = 2 * S.shown(c); g.globalAlpha = Math.min(1, c.wet * 1.5); const fast = c.r.fast; g.fillStyle = fast ? '#6fb4dc' : win ? '#a5d5ea' : '#3b8fc4'; g.fillRect(-.16, -wd / 2, .34, wd); if ((fast || !win) && c.q > .05) { g.fillStyle = fast ? '#fff' : '#9ed3ee'; const u = (c.s - w.t * (fast ? 4 : 1.6) * (.5 + c.q)) * 1.7; if (u - Math.floor(u) < .3) g.fillRect(-.12, -wd * .28 + ((c.s * 7) % 1) * wd * .5, .24, .05); } g.restore(); }
    (lv.bridges || []).forEach((b, i) => { if (win) line([b.a, b.b], .1, '#8a7560'); else { line([b.a, b.b], b.width * (1 - w.wither[i]), '#e07aa6'); line([b.a, b.b], .1, '#a34b70'); } });
  }
  return {
    async load() {},
    resize() { const d = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); sc = Math.min((W - 16) / 12, (H - 130) / 8); ox = (W - 12 * sc) / 2; oy = (H - 8 * sc) / 2; },
    toGround: (x, y) => [(x - ox) / sc, (y - oy) / sc / YS], toScreen: (x, y) => [x * sc + ox, y * sc * YS + oy],
    render(w, t, ghost) {
      g.fillStyle = '#2b2f2a'; g.fillRect(0, 0, W, H); g.save(); g.translate(ox, oy); g.scale(sc, sc * YS); g.beginPath(); g.rect(0, 0, 12, 10); g.clip(); ground(w, false);
      g.save(); g.beginPath(); g.arc(w.ring.x, w.ring.y, w.ring.r, 0, 7); g.clip(); ground(w, true); g.restore();
      (w.lv.snow || []).forEach((q, i) => { if (w.snow[i]) return; const on = Math.hypot(q[0] - w.ring.x, q[1] - w.ring.y) < w.ring.r; g.fillStyle = on ? '#4aa3ff' : '#2a4a7a66'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(q[0] + .16 * Math.cos(k * 1.257), q[1] + .16 * Math.sin(k * 1.257), on ? .13 : .06, 0, 7); g.fill(); } });
      (w.lv.bushes || []).forEach((q, i) => { g.fillStyle = w.bush[i] > .5 ? '#9a8a78' : '#2f6b34'; const k = 1 - .6 * w.bush[i]; for (let a = 0; a < 7; a++) { g.beginPath(); g.arc(q[0] + .3 * Math.cos(a * .9), q[1] + .45 * Math.sin(a * .9), .24 * k, 0, 7); g.fill(); } });
      w.wheels.forEach((h) => { const c = S.cellAt(w, h.river, h.s); g.save(); g.translate(c.x, c.y); g.rotate(h.a); g.strokeStyle = h.spin > .5 ? '#ffd35c' : '#6b4a2a'; g.lineWidth = .13; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-.75, 0); g.lineTo(.75, 0); g.stroke(); } g.beginPath(); g.arc(0, 0, .55, 0, 7); g.stroke(); g.restore(); });
      w.gates.forEach((q) => { const h = w.wheels[q.wheel], c = S.cellAt(w, h.river, h.s); g.setLineDash([.12, .12]); line([[c.x, c.y], q.at], .05, h.spin > .5 ? '#ffd35c' : '#0006'); g.setLineDash([]); g.fillStyle = '#6b4a2a'; const o = q.open * .55; g.fillRect(q.at[0] - .1, q.at[1] - .8 - o, .2, .8); g.fillRect(q.at[0] - .1, q.at[1] + o, .2, .8); });
      w.rafts.forEach((f) => { const q = S.along(w.rv[f.river].r.pts, f.s); g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); g.fillStyle = f.still ? '#b9a58c' : '#a06a3a'; g.fillRect(-.45, -.4, .9, .8); g.restore(); w.lv.path.forEach((l) => { if (l.raft != null) { const z = S.along(w.rv[f.river].r.pts, l.off); g.strokeStyle = '#fff'; g.lineWidth = .05; g.setLineDash([.12, .1]); g.beginPath(); g.arc(z[0], z[1], .95, 0, 7); g.stroke(); g.setLineDash([]); const b = w.lv.path[w.lv.path.indexOf(l) + 1].pts[0]; g.fillStyle = '#5a4028'; g.fillRect(b[0] + .1, b[1] - 1.2, .07, 1.2); g.fillStyle = '#ff7a3c'; g.beginPath(); g.moveTo(b[0] + .17, b[1] - 1.2); g.lineTo(b[0] + .75, b[1] - 1); g.lineTo(b[0] + .17, b[1] - .75); g.fill(); } }); });
      g.scale(1, 1 / YS); const e = w.lv.goal; g.fillStyle = '#b4483a'; g.fillRect(e[0] - .4, e[1] * YS - .7, .8, .6); g.beginPath(); g.moveTo(e[0] - .55, e[1] * YS - .65); g.lineTo(e[0], e[1] * YS - 1.2); g.lineTo(e[0] + .55, e[1] * YS - .65); g.fill();
      for (const o of w.walkers) { if (o.state === 'home' || !o.p) continue; const p = o.p; g.globalAlpha = o.state === 'swim' ? .4 : 1; g.fillStyle = '#ffcf4a'; g.strokeStyle = '#5a3d10'; g.lineWidth = .05; g.beginPath(); g.arc(p[0], p[1] * YS - .22 - (o.z || 0) * .6 - (o.state === 'walk' ? Math.abs(Math.sin(w.t * 9)) * .1 : 0), .25, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; if (o.carry) { g.fillStyle = '#4aa3ff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(p[0] + .12 * Math.cos(k * 1.257), p[1] * YS - .75 + .12 * Math.sin(k * 1.257), .1, 0, 7); g.fill(); } } }
      for (const q of [[w.ring.x, w.ring.y, 1], ...(ghost ? [[ghost[0], ghost[1], ghost[2]]] : [])]) { g.globalAlpha = q[2]; g.strokeStyle = '#fff'; g.lineWidth = .06; g.beginPath(); g.ellipse(q[0], q[1] * YS, w.ring.r, w.ring.r * YS, 0, 0, 7); g.stroke(); }
      g.globalAlpha = 1; g.restore();
    },
  };
}
