// 「雪解けの谷・天気の版」を、景色として見せて遊ぶ。決まりは監修の sim.js（読むだけ）
// 使い方：<canvas id="c"> を置き、ui.css と weather.css を読み、start({ S, say, seed }) を呼ぶ。say(g, S) は下に出す文（なくてもよい）
import { createTerra } from './terra.js';
const HUD = `<div id="top"><div id="clock"><div id="lvl"></div><b id="sec"></b></div><div id="info"><div id="year"></div><div id="waves"></div></div><div id="homes"><i></i><b></b></div></div><div id="combo"></div><div id="say"></div><div id="end" hidden><div><p></p><button>同じ谷で、もう一度守る</button></div></div>`;
export async function start({ S, say = SAY, seed = 3 }) {
  for (const i of ['top', 'say', 'combo', 'end']) document.getElementById(i)?.remove(); document.getElementById('c').insertAdjacentHTML('afterend', HUD);
  const { W, H, N, C } = S, K = 24 / W, Z = .36, $ = (i) => document.getElementById(i), c = $('c'), f32 = () => new Float32Array(N), F = Object.fromEntries(['H', 'S', 'W', 'I', 'VX', 'VY', 'G', 'L', 'D', 'C', 'MK'].map((k) => [k, f32()])), char = f32(), fcast = f32(), mark = f32(), bare = f32();
  const T = await createTerra(c, { w: W * K, h: H * K, nx: W, ny: H, crisp: 0, cam: { x: 12.2, y: 7.0, z: 2.3, dist: 27, pitch: 44, fov: 30, light: 'valley', ash: 1 } });
  const h2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ix = (x, y) => clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1), X = (x) => (x + .5) * K, zt = (x, y) => T.top(X(x), X(y));
  let g = S.make(seed), t = 0, ptr = null, manual = false, parts = [], fcT = -9, risk = [], over = 0, slow = 0, warmup = 90, cutK = 0;
  // 林と草の苗。計算の草木の濃さ P が増えると、その場所の木が育つ
  const trees = [], tufts = []; for (let y = 0; y < H; y += 1.15) for (let x = 0; x < W; x += 1.15) { const k = Math.round(x * 97 + y * 1013), u = x + (h2(k, 1) - .5) * .95, v = y + (h2(k, 2) - .5) * .95; if (u < .5 || v < .5 || u > W - 1.5 || v > H - 1.5) continue; const q = h2(k, 3); trees.push({ i: ix(u, v), x: X(u), y: X(v), th: .30 + .42 * h2(k, 4), k: q < .62 ? 'pine' : q < .93 ? 'round' : 'cherry', s: .34 + .20 * h2(k, 5), g: 0 }); if (h2(k, 6) < .8) tufts.push({ i: ix(u + .5, v + .4), x: X(u + .5), y: X(v + .4), v: h2(k, 7), s: .30 + .22 * h2(k, 8), low: 1, th: .12 + .3 * h2(k, 9) }); }
  // 手前の、地図の外の林。画面の下を額縁のように締める
  const frame = []; for (let k = 0; k < 34; k++) { const u = k / 33; frame.push({ k: h2(k, 81) < .72 ? 'pine' : 'round', x: -1.5 + 27 * u + .5 * h2(k, 82), y: H * K + .9 + 1.7 * h2(k, 83) + 1.2 * Math.sin(u * Math.PI), s: .62 + .4 * h2(k, 84), low: 1, snow: 0 }); }
  function fields() {
    for (let i = 0; i < N; i++) { const w = g.w[i], d = Math.max(.25, w), dh = g.h[i] - g.h0[i], P = g.P[i];
      F.H[i] = g.h[i] * Z; F.S[i] = g.snow[i] * Z; F.I[i] = g.ice[i] * Z; F.W[i] = w < .03 ? 0 : w < .3 ? w * Z * .6 : (w - .3) * Z * 1.5 + .18 * Z + Math.min(.10, (w - .3) * .8); // 火を消せる深い水ほど濃く見せる
      F.VX[i] = clamp((g.fx[i] + (i % W ? g.fx[i - 1] : 0)) * .5 / d * K, -4, 4); F.VY[i] = clamp((g.fy[i] + (i >= W ? g.fy[i - W] : 0)) * .5 / d * K, -4, 4);
      F.G[i] = clamp(.22 + g.M[i] * 1.25); if (g.B[i] > 0) char[i] = 1; else char[i] = Math.max(0, char[i] - .0006 - (P > .2 ? .004 : 0)); F.L[i] = 1 - char[i];
      const thin = sm(.14, .02, P) * .34; F.C[i] = clamp(Math.max(sm(.08, .9, -dh) * (1 - .5 * sm(.25, .55, P)), thin)); F.D[i] = sm(.06, .5, dh) * (1 - .7 * sm(.2, .5, P)); F.MK[i] = mark[i]; }
  }
  const aim = () => { if (!ptr) return; const p = T.toGround(...ptr); g.ring.x = clamp(p[0] / K - .5, 0, W - 1); g.ring.y = clamp(p[1] / K - .5, 0, H - 1); };
  c.addEventListener('pointermove', (e) => { ptr = [e.clientX, e.clientY]; }); c.addEventListener('pointerdown', (e) => { ptr = [e.clientX, e.clientY]; if (!g.over) { aim(); g.ring.sun = 1; } }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { g.ring.sun = 0; }); c.addEventListener('contextmenu', (e) => e.preventDefault());
  $('end').querySelector('button').onclick = () => { S.again(g); over = 0; parts = []; };

  function draw() {
    const R = g.ring.r, rx = g.ring.x, ry = g.ring.y, props = [...frame], fires = [], dots = [], lights = [], dot = (x, y, z, r, a, b, d, k = 0) => dots.push({ x, y, z, r, c: [a, b, d, k] });
    // 先読み：いま日を当てたら、水がどこへ行くか。年の始めは、去年に削れた谷を光らせる
    const show = g.cut && !g.wave && g.rest > C.calm - 7; cutK += ((show ? 1 : 0) - cutK) * .08; T.cam.markC = cutK > .3 ? [1, .52, .18] : [.42, .80, 1];
    const can = !g.ring.sun && !g.over && g.snow[ix(rx, ry)] > .15; if (can && Math.abs(g.t - fcT) > .3) { fcT = g.t; risk = S.forecast(g, fcast); } else if (!can) { risk = []; }
    for (let i = 0; i < N; i++) { const q = cutK > .3 ? (g.cut[i] < -.12 ? sm(.12, .7, -g.cut[i]) * cutK * (.75 + .25 * Math.sin(t * 3.5)) : 0) : can ? fcast[i] : 0; mark[i] += (q - mark[i]) * .16; }
    fields(); T.set(F);
    for (const q of trees) { const P = g.P[q.i], on = P > q.th && g.w[q.i] < .5 ? clamp((P - q.th) / .30) : 0; q.g += (on - q.g) * .06; if (q.g > .04) props.push({ k: q.k, x: q.x, y: q.y, s: q.s * (.45 + .6 * q.g), snow: Math.min(1, g.snow[q.i] * 3) }); }
    for (const q of tufts) { const P = g.P[q.i]; if (P > q.th && g.w[q.i] < .08 && g.snow[q.i] < .1 && g.B[q.i] <= 0 && P < .62 && (g.M[q.i] > .42 || q.v < .4)) props.push({ ...q, k: g.M[q.i] > .42 ? (q.v < .22 ? 'bloom' : q.v < .8 ? 'lush' : 'shrub') : 'straw', snow: 0 }); }
    // 燃える草木
    for (let i = 0; i < N; i++) if (g.B[i] > 0 && h2(i, 31) < .8) { const x = i % W, y = i / W | 0; fires.push({ x: X(x + h2(i, 32) - .5), y: X(y + h2(i, 33) - .5), s: .34 + .22 * h2(i, 34), unlit: h2(i, 35) > .25 }); }
    // 家。水のそばの家には井戸が立つ。流されそうな家は、赤い輪で知らせる
    g.homes.forEach((o, j) => { const x = X(o.x), y = X(o.y), age = clamp((g.t - (o.born || -9)) * 1.4), pop = o.born ? age * (1 + .25 * Math.sin(age * Math.PI)) : 1, z = zt(o.x, o.y); props.push({ k: ['hut', 'hut3', 'hut2'][Math.floor(h2(Math.round(o.x * 7 + o.y * 31), 41) * 3)], x, y, z: z - .02, s: .46 * pop, snow: Math.min(1, g.snow[ix(o.x, o.y)] * 3), noshadow: 0 }); if (o.hp < .99) { fires.push({ x: x + .05, y: y + .03, z: z + .28, s: .25 + .5 * (1 - o.hp) }); }
      if (S.bucket(g, o) >= 0) { props.push({ k: 'well', x: x + .52, y: y + .12, s: .34 }); if ((o.cool || 0) <= g.t) dot(x + .52, y + .14, z + .22, .05, .5, .85, 1, .8); }
      if (risk.includes(o)) for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, b = .7 + .3 * Math.sin(t * 9); dot(x + Math.cos(a) * .62, y + Math.sin(a) * .62, zt(o.x, o.y) + .12, .055, b, .16 * b, .10 * b, b); }
      if (g.grew?.includes(o) && g.rest > 4 && !g.wave) for (let k = 0; k < 8; k++) { const u = (t * .5 + k * .13) % 1, a = k * 2.4 + t, b = 1 - u; dot(x + Math.cos(a) * .45, y + Math.sin(a) * .3, z + .1 + u * 1.1, .035, b, .85 * b, .45 * b, .2 * b); } });
    for (const f of g.foes) { const z = zt(f.x, f.y), s = (f.k ? 1.15 : .56) * (.65 + .35 * f.hp / f.max); fires.push({ x: X(f.x), y: X(f.y), s }); if (f.hp < f.max * .95) for (let k = 0; k < 10; k++) if (k / 10 < f.hp / f.max) { const q = Math.PI / 2 - k / 10 * 6.283, rr = f.k ? .55 : .32; dot(X(f.x) + Math.cos(q) * rr, X(f.y) + .05, z + .3 + Math.sin(q) * rr, .034, 1, 1, 1, 1); } }
    // 火の通り道：橙の点が、火の来る方へ流れていく
    if (!g.over) { const src = g.foes.length ? [[g.foes[0].x, g.foes[0].y]] : S.coming(g).map((e) => S.ENTRY[e].at); for (const [u, v] of src) { const way = S.track(g, u, v); for (let i = 1; i < way.length; i++) for (let e = 0; e < 2; e++) { const q = e / 2, x = way[i - 1][0] + (way[i][0] - way[i - 1][0]) * q, y = way[i - 1][1] + (way[i][1] - way[i - 1][1]) * q, b = .30 + .70 * Math.max(0, Math.sin((i + q) * .7 - t * 5)) ** 2; dot(X(x), X(y), zt(x, y) + g.w[ix(x, y)] * Z + .09, .052, 1 * b, .42 * b, .10 * b, .55 * b); } } }
    if (!g.over) for (const e of S.coming(g)) if (g.rest < 14) { const [u, v] = S.ENTRY[e].at, q = .6 + .4 * Math.sin(t * 6), z = zt(u, v), k = 1 - g.rest / 16; dot(X(u), X(v), z + .5, 1.1 + .5 * q, .75 * k, .20 * k, .03 * k); fires.push({ x: X(u), y: X(v), s: .25 + .5 * k, unlit: 1 }); }
    // 輪：止めると粉雪、押すと日ざし、速く振ると風
    const x0 = X(rx), y0 = X(ry), Rk = R * K; if (!g.over) { if (g.ring.sun) { for (let k = 0; k < 5; k++) dot(x0 + (k - 2) * .30, y0 - k * .1, zt(rx, ry) + 1 + k * .5, 1.1 + .15 * k, .15, .10, .035); lights.push({ x: x0, y: y0, z: zt(rx, ry) + 1.6, w: 5.5 }); for (let k = 0; k < 40; k++) { const u = (k * .377 + t * .9) % 1, r = Rk * Math.sqrt((k + .5) / 40), q = k * 2.4, b = .8 * Math.sin(u * Math.PI); dot(x0 + Math.cos(q) * r, y0 + Math.sin(q) * r, zt(rx + Math.cos(q) * r / K, ry + Math.sin(q) * r / K) + u * 1.5, .028, b, .75 * b, .3 * b); } }
      else if (g.gust) { const L = Math.hypot(...g.wind) || 1, vx = g.wind[0] / L, vy = g.wind[1] / L; for (let k = 0; k < 26; k++) { const u = (k * .377 + t * 2.4) % 1, off = (h2(k, 71) * 2 - 1) * Rk; for (let j = 0; j < 7; j++) { const s = (u * 2.4 - 1.2) * Rk - j * .09, b = Math.sin(u * Math.PI) * (1 - j / 7) * .8, px = x0 + vx * s - vy * off, py = y0 + vy * s + vx * off; dot(px, py, T.top(px, py) + .25 + .2 * h2(k, 72), .03, .8 * b, .95 * b, b, .4 * b); } } }
      else for (let k = 0; k < 64; k++) { const u = (k * .377 + t * (.30 + (k % 5) * .05)) % 1, r = Rk * Math.sqrt((k + .5) / 64), q = k * 2.4, x = x0 + Math.cos(q) * r + .08 * Math.sin(t * 2 + k), y = y0 + Math.sin(q) * r, e = .85 * Math.min(1, u * 5, (1 - u) * 6); dot(x, y, T.top(x, y) + (1 - u) * 1.5, .024 + .012 * (k % 3), e, e, e, e); } }
    for (const p of parts) if (p.steam) fires.push({ x: p.x, y: p.y, z: p.z, s: p.r, steam: Math.max(0, p.l) * .62 }); else dot(p.x, p.y, p.z, .05 * p.l, p.l, .5 * p.l, .12 * p.l);
    T.render(t, { props, fires, dots, lights, ring: g.over ? null : { x: x0, y: y0, r: Rk, a: .9, hot: !!g.ring.sun } }); hud();
  }
  const txt = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  function hud() {
    const last = g.wave >= C.year, q = last ? 0 : clamp(g.rest / (g.wave ? C.every : C.calm)); $('clock').style.setProperty('--f', (1 - q).toFixed(3)); $('clock').classList.toggle('near', !last && g.rest < 6); txt($('sec'), last ? '' : String(Math.ceil(Math.max(0, g.rest)))); txt($('year'), `${g.year}年目`); const wv = $('waves'); if (wv.dataset.n !== String(g.wave)) { wv.dataset.n = g.wave; wv.replaceChildren(...Array.from({ length: C.year }, (_, i) => { const e = document.createElement('i'); if (i < g.wave) e.className = 'on'; return e; })); } txt($('homes').lastChild, String(g.homes.length));
    const s = g.over ? '' : say(g, S); if ($('say').textContent !== s) { $('say').textContent = s; } const cb = $('combo'); if (g.combo > 2 && g.t - g.kt < 1.6 && !g.over) { txt(cb, `${g.combo}つの火を一度に消した`); cb.className = 'on'; } else cb.className = '';
    const end = $('end'); if (end.hidden === !!(g.over && over > .8)) { end.hidden = !end.hidden; end.querySelector('p').textContent = `${g.year}年目に、里が燃えた。谷の形と林は、そのまま残る`; }
  }
  function tick(dt = 1 / 30) { t += dt; S.step(g, dt); if (g.over) over += dt; for (const e of g.ev) { const x = X(e[1]), y = X(e[2]); if (e.length < 3) continue; const z = T.top(x, y); if (e[0] === 'out' || e[0] === 'save') for (let i = 0; i < (e[3] ? 5 : 2); i++) parts.push({ steam: 1, x: x + (Math.random() - .5) * .4, y: y + (Math.random() - .5) * .3, z: z + .1, vz: .9 + Math.random() * .5, vx: (Math.random() - .5) * .7, r: (e[3] ? 1.2 : .55) + Math.random() * .35, l: 1 }); else for (let i = 0; i < 16; i++) parts.push({ x, y, z: z + .3, vz: 1.5 + Math.random() * 2, vx: (Math.random() - .5) * 2.6, r: 1, l: 1 }); }
    for (const p of parts) { p.x += p.vx * dt; p.z += p.vz * dt; if (p.steam) p.r += .6 * dt; else p.vz -= 3.6 * dt; p.l -= dt * (p.steam ? .7 : 1.15); } parts = parts.filter((p) => p.l > 0); }
  let last = 0; const loop = (n) => { requestAnimationFrame(loop); const real = (n - last) / 1000, d = Math.min(.05, real); last = n; if (manual) return; if (warmup > 0) warmup--; else slow = slow * .95 + Math.min(.2, real) * .05; if (slow > .024 && T.quality > .4) { T.quality -= .12; slow = .014; } aim(); const m = Math.max(1, Math.round(d * 30)); for (let i = 0; i < m; i++) tick(d / m); draw(); };
  window.G = window.P = { get w() { return g; }, set w(v) { g = v; }, S, T, K, draw, tick, pick: (x, y) => { const p = T.toGround(x, y); return [p[0] / K - .5, p[1] / K - .5]; }, set manual(v) { manual = v; } }; window.READY = true; requestAnimationFrame(loop);
}
const SAY = (g, S) => g.year === 1 ? (g.wave ? '橙の点が、火の通る道。地面の水色は、いま押した時に水が流れる所。明るい所が火に重なったら、押す' : '輪を止めると雪が積もる。押すと日が照り、雪が一気に溶けて流れる') : g.rest > S.C.calm - 7 && !g.wave ? `光っている所が、去年の水で削れた谷。${g.grew.length ? `水のそばに、家が${g.grew.length}つ増えた` : '水のそばに空いた土地がなく、家は増えなかった'}` : !g.wave ? `火も水も、低い所を通る。谷を掘れば、火の道も変わる${g.year === 2 ? '。輪を速く振ると、風が吹く' : ''}` : '';
