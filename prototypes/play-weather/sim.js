// 雪解けの谷・天気の版：流した水が谷を削り、残した水に里が広がる。画面とは無関係に計算する（監修の試作）
// 輪は1つ。止めると雪が積もる／押す（sun）と日が照り、雪が一気に溶ける／速く振ると風
export const W = 56, H = 34, N = W * H, I = (x, y) => y * W + x;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function rng(s) { return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const C = {
  rain: .014, snow: .55, cap: 2.6, melt: .1, flash: 7, r: 4.2,          // 雪：積もる速さ、上限、ひとりでに溶ける速さ、日照りで溶ける速さ
  dry: .16, evap: .006, soak: .5, parch: .012,              // 日照りで水が減る速さ、ふだんの蒸発、土が湿る速さ、乾く速さ
  cut: .014, drop: .5, depth: 3.2, root: .93,               // 削る強さ、積もる速さ、削れる深さの限り、根が守る割合
  line: 7.2, rise: .32, grow: .22, deep: .34, year: 3, every: 11, calm: 42,
  pack: 1.35, fall: 1 / 400, reach: 1.35, last: 6,           // 山の雪のもと：1升ぶんの量、もとに戻る速さ（毎秒）、輪が集める広さ、大火が来る年
};
export const valley = (x) => 17 + 4 * Math.sin(x * .13 + .3) - 1.6 * Math.sin(x * .3);
// 山の池（いつも水がわき、谷の外へこぼれている）と、谷の水を待つ土地（かれたくぼ地。水が来ると里ができる）
export const LAKES = [{ x: 12, y: 6, r: 4, k: 2.3, q: 1.5, out: -1 }, { x: 25, y: 29, r: 3.8, k: 2.1, q: 1.5, out: 1 }, { x: 38, y: 5.5, r: 3.6, k: 2.1, q: 1.4, out: -1 }];
export const LANDS = [{ x: 20, y: 18.4, r: 3.2, k: 1.2, gift: 'ice' }, { x: 31, y: 20.8, r: 3, k: 1.7, gift: 'wind' }, { x: 43, y: 10, r: 3, k: 1.6, gift: 'ring' }, { x: 49.5, y: 13, r: 2.7, k: 1.4, gift: 'cloud' }];
// 里ができると使える力。どの土地から水を引くかで、守り方が変わる
export const GIFT = { ring: { ja: '低い雪', d: '谷に近い、低い山にも雪をためられる' }, wind: { ja: '風', d: '山では、遠くの雪まで集まる。輪を速く振ると、火を押しもどす' }, ice: { ja: '長い氷', d: '凍らせた水が溶けない。池の出口をふさいで、水をためておける' }, cloud: { ja: '同時どけ', d: '押すと、1つ前に雪をためた山も、一緒にとける' } };
export const has = (g, k) => g.lands.some((l) => l.gift === k && l.got);
export const POND = { x: 48.5, y: 25.5 };
export function terrain() {
  const h = new Float32Array(N), base = (x, y) => { const d = Math.abs(y - valley(x)), side = y < valley(x) ? 1.08 : .92; let z = 8.6 - x * .15 + Math.max(0, d - 2.4) * .7 * side; if (d > 10) z -= (d - 10) * .45;
    const t = cl((x - 42) / 2.5, 0, 1) * cl((y - 20.2) / 1.2, 0, 1) * cl((30 - y) / 2, 0, 1); return z + (8.6 - 46 * .15 + 1.1 - (x - 46) * .05 - z) * t; }; // t：里の台地
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let z = base(x, y) + .12 * Math.sin(x * 1.7 + y * .9) * Math.sin(y * 1.3 - x * .4);
    for (const l of LAKES) { const q = Math.hypot(x - l.x, y - l.y), v = base(l.x, l.y); if (q < l.r + 1.6) z = q < l.r ? v - l.k * (1 - (q / l.r) ** 2) : Math.max(z, v + .1); if (Math.abs(x - l.x) < 1 && (y - l.y) * l.out > 0) z = Math.min(z, v - .3 - Math.max(0, Math.abs(y - l.y) - l.r) * .25); }
    for (const l of LANDS) { const q = Math.hypot(x - l.x, y - l.y), v = base(l.x, l.y); if (q < l.r) z = Math.min(z, v + .1 - l.k * (1 - (q / l.r) ** 2)); }
    { const q = Math.hypot(x - POND.x, y - POND.y); if (q < 2.8) z -= 1 * (1 - (q / 2.8) ** 2); }
    h[I(x, y)] = z;
  } return h;
}
// 削れる深さの限り。山の池と、かれ地のふちは岩で、深くは削れない
export const HARD = new Float32Array(N).fill(3.2); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { for (const l of LAKES) if (Math.hypot(x - l.x, y - l.y) < l.r + 1.8) HARD[I(x, y)] = 1; for (const l of LANDS) if (Math.hypot(x - l.x, y - l.y) < l.r + 1.8) HARD[I(x, y)] = .12; if (Math.hypot(x - POND.x, y - POND.y) < 4.5) HARD[I(x, y)] = .2; }
const HOME = [[45.5, 23], [49.5, 22], [52, 24.5]];
export const ENTRY = [{ ja: '西の谷', at: [1, Math.round(valley(1))] }, { ja: '北の尾根', at: [27, 1] }, { ja: '南の尾根', at: [34, 32] }, { ja: '北東の尾根', at: [52, 2] }];
export function make(seed = 1) {
  const f = () => new Float32Array(N), g = { h: terrain(), h0: terrain(), w: f(), ice: f(), snow: f(), sed: f(), M: f(), P: f(), B: f(), warm: f(), fx: f(), fy: f(), way: f(), low: f(), K: f().fill(1), piles: [], t: 0, ring: { x: 12, y: 8, r: C.r, sun: 0 }, foes: [], homes: HOME.map(([x, y]) => ({ x, y, hp: 1, born: 0 })), year: 1, wave: 0, spawn: [], rest: C.calm, rand: rng(seed), killed: 0, lost: 0, washed: 0, over: false, ev: [], log: [], wind: [0, 0], phase: 'prep', wayT: -9, line: C.line, sky: 'calm', year0: 0, lands: LANDS.map((l) => ({ ...l, wet: 0, done: 0 })), cap: 1 };
  // はじめの緑：谷底の草と、斜面の林。里のくぼ地には水が少し
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), d = Math.abs(y - valley(x)); g.M[i] = d < 3 ? .45 : .2; g.P[i] = cl(.32 + .3 * Math.sin(x * .55 + 1) * Math.sin(y * .7 + x * .2), 0, 1) * (d < 1.5 ? .4 : 1); if (Math.hypot(x - 48.5, y - 25.5) < 2) { g.w[i] = .5; g.P[i] = 0; } }
  for (const l of g.lands) l.done = 0; for (let i = 0; i < 1500; i++) { springs(g, 1 / 30); water(g, 1 / 30); } g.h.set(g.h0); g.sed.fill(0); return g;
}
// 年ごとの火。[入口, 大きい火か, 数, 間隔, 遅れ]
export function plan(year, sky) {
  if (sky === 'last') return [[[0, 0, 16, .3, 0], [1, 0, 14, .3, 2], [2, 1, 2, 2, 6]], [[2, 0, 18, .3, 0], [3, 0, 14, .3, 2], [0, 1, 3, 2, 5]], [[0, 0, 20, .25, 0], [1, 0, 16, .25, 2], [2, 0, 18, .25, 4], [3, 1, 2, 2, 8], [0, 1, 3, 2, 10]]];
  const n = Math.round(4 + Math.min(year, 6) * 1.9), big = Math.floor(year / 2), A = { 1: [[0], [0], [0]], 2: [[1], [0], [0, 1]], 3: [[2], [1, 2], [0, 3]], 4: [[3, 0], [2, 1], [0, 1, 3]] }[Math.min(4, year)];
  return A.map((es, k) => { const m = Math.ceil((n + k * 3) / es.length), o = es.map((e, i) => [e, 0, m, .4, i * 1.5]); if (big && k) o.push([es[0], 1, big, 2.5, 3]); return o; });
}
// この年に、まだ火が出てくる口
export const coming = (g) => g.wave < C.year ? [...new Set(plan(g.year, g.sky).slice(g.wave).flat().map((q) => q[0]))] : [];
// 備えを早く終える
export const hurry = (g) => { if (!g.wave && !g.over) g.rest = Math.min(g.rest, 2); };
// まわり（半径5升）の平均より、どれだけ低いか
function low(g) { const { h, snow, ice, low: L } = g, q = 5, sat = new Float64Array((W + 1) * (H + 1)), X = W + 1; for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { const i = I(x, y); r += h[i] + snow[i] + ice[i]; sat[(y + 1) * X + x + 1] = sat[y * X + x + 1] + r; } } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.max(0, x - q), b = Math.min(W, x + q + 1), c = Math.max(0, y - q), d = Math.min(H, y + q + 1), i = I(x, y); L[i] = h[i] + snow[i] + ice[i] - (sat[d * X + b] - sat[c * X + b] - sat[d * X + a] + sat[c * X + a]) / ((b - a) * (d - c)); } }
// 火の道しるべ：家まで、低い所を伝って進む。水で掘った谷が、次の火の道になる。水はよけない
const heap = [];
export function route(g) {
  low(g); const d = g.way.fill(1e9), L = g.low, { h, snow, ice, w, P, M } = g, q = heap; q.length = 0; const top = (i) => h[i] + snow[i] + ice[i];
  const push = (k, i) => { q.push([k, i]); let a = q.length - 1; while (a) { const b = (a - 1) >> 1; if (q[b][0] <= q[a][0]) break; [q[a], q[b]] = [q[b], q[a]]; a = b; } };
  const pop = () => { const r = q[0], l = q.pop(); if (q.length) { q[0] = l; let a = 0; for (;;) { let b = a * 2 + 1; if (b >= q.length) break; if (b + 1 < q.length && q[b + 1][0] < q[b][0]) b++; if (q[a][0] <= q[b][0]) break; [q[a], q[b]] = [q[b], q[a]]; a = b; } } return r; };
  for (const o of g.homes) { const i = I(Math.round(o.x), Math.round(o.y)); d[i] = 0; push(0, i); }
  while (q.length) { const [k, i] = pop(); if (k > d[i]) continue; const x = i % W, y = (i / W) | 0;
    for (const [u, v, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]]) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = I(X, Y), up = top(i) - top(j); // j から i へ進む
      const c = k + l * (1 + Math.max(0, up) * 7 + cl(L[i] + .9, 0, 3) * 2.2); if (c < d[j] - 1e-4) { d[j] = c; push(c, j); } } }
  g.wayT = g.t;
}
function weather(g, dt) {
  const { h, w, ice, snow, warm, M, P, B, ring, h0 } = g, R = ring.r, sun = ring.sun, vx = (ring.x - (g.px ?? ring.x)) / dt, vy = (ring.y - (g.py ?? ring.y)) / dt; g.px = ring.x; g.py = ring.y;
  const e = Math.min(1, dt * 10), lowS = has(g, 'ring'), hard = has(g, 'ice') ? .15 : 1; g.wind[0] += (vx - g.wind[0]) * e; g.wind[1] += (vy - g.wind[1]) * e; const sp = Math.hypot(...g.wind), gust = has(g, 'wind') && sp > 10 ? Math.min(28, sp) : 0; g.gust = gust; const ux = gust ? g.wind[0] / sp : 0, uy = gust ? g.wind[1] / sp : 0;
  if (g.K) { for (const q of g.piles) q.s = snow[cell(q.x, q.y)]; g.piles = g.piles.filter((q) => q.s > .5); if (!sun && snow[cell(ring.x, ring.y)] > 1.2 && !g.piles.some((q) => Math.hypot(q.x - ring.x, q.y - ring.y) < 4)) g.piles.push({ x: ring.x, y: ring.y, s: 1.2 }); }
  if (has(g, 'cloud') && sun) { if (!g.sun0) { const q = linked(g); g.both = q ? { x: q.x, y: q.y, t: 1.2 } : null; } if (g.both && g.both.t > 0) { g.both.t -= dt; disc(g.both.x, g.both.y, C.r, (i) => { const s = Math.min(snow[i], C.flash * dt); snow[i] -= s; w[i] += s * .8; }); } } g.sun0 = sun;
  const line = g.line - (lowS ? 1.2 : 0), K = g.K, rich = K && !sun && !gust ? gather(g, ring.x, ring.y, R * (has(g, 'wind') ? 1.8 : C.reach), line) : 0; let took = 0; g.rich = rich;
  if (K) { const up = dt * C.fall * (g.sky === 'dry' ? .5 : 1); for (let i = 0; i < N; i++) if (K[i] < 1) K[i] = Math.min(1, K[i] + up); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), q = Math.hypot(x - ring.x, y - ring.y) / R, on = q < 1;
    if (on && sun) { const s = Math.min(snow[i], C.flash * dt), c = Math.min(ice[i], C.flash * dt); snow[i] -= s; ice[i] -= c; w[i] += s * .8 + c; // 日照り：溶かす → 水を減らす → 湿った土なら育つ → 乾いた草なら火がつく
      if (snow[i] < .02) { w[i] = Math.max(0, w[i] - C.dry * dt); warm[i] += dt; if (w[i] < .12) { if (M[i] > .3) { P[i] = Math.min(1, P[i] + C.grow * dt * (1 - q * .4)); M[i] -= .05 * dt; } else { M[i] = Math.max(0, M[i] - .04 * dt); if (warm[i] > 3.2 && P[i] > .25 && M[i] < .14 && !B[i]) B[i] = 2; } } } }
    else if (on && !gust) { warm[i] = 0; if (w[i] > .03 && q < .9) { const m = Math.min(w[i], dt * 1.2); w[i] -= m; ice[i] += m; } const hi = cl((h[i] - g.line + (lowS ? 1.2 : 0)) * 2, 0, 1); if (hi && rich && snow[i] + ice[i] < C.cap * (1.25 - q * q)) { const m = C.snow * hi * dt * (1.15 - q * q * .7) * Math.min(1, rich * 4); snow[i] += m; took += m; } if (hi) B[i] = 0; } // 雪は、雪線より高い所にだけ積もる。低い所では、水が凍るだけ
    else { warm[i] = Math.max(0, warm[i] - dt); const s = Math.min(snow[i], (h[i] > line - .2 ? 0 : C.melt) * dt), c = Math.min(ice[i], C.melt * hard * .3 * dt); snow[i] -= s; ice[i] -= c; w[i] += s * .8 + c; }
    // 土の湿りと緑。湿りは水から移り、ゆっくり乾く
    if (w[i] > .03) { const m = Math.min(1 - M[i], C.soak * dt); M[i] += m; w[i] = Math.max(0, w[i] - m * .06); } else M[i] = Math.max(.02, M[i] - C.parch * (g.sky === 'dry' ? 3 : 1) * dt * (P[i] > .5 ? .6 : 1));
    if (M[i] > .35 && w[i] < .3 && snow[i] < .1) P[i] = Math.min(.55, Math.max(P[i], 0) + .004 * dt) > P[i] ? Math.min(.55, P[i] + .004 * dt) : P[i]; if (w[i] > .5) P[i] = Math.max(0, P[i] - .03 * dt);
    // 燃える草木：まわりの乾いた緑へ移り、燃えつきると裸の土になる
    if (B[i] > 0) { B[i] -= dt; P[i] = Math.max(0, P[i] - dt * .35); if (w[i] > .06 || snow[i] > .15 || P[i] <= .02) B[i] = 0; else if (g.rand() < dt * 1.1) { const a = g.rand() * 6.283, X = Math.round(x + Math.cos(a) * 1.2 + ux * 1.5), Y = Math.round(y + Math.sin(a) * 1.2 + uy * 1.5); if (X >= 0 && Y >= 0 && X < W && Y < H) { const j = I(X, Y); if (!B[j] && P[j] > .22 && M[j] < .3 && w[j] < .03 && snow[j] < .1) B[j] = 2.6; } } }
    // 風：乾いた裸の土と、雪と水を運ぶ
    if (on && gust) { const X = Math.round(x + ux * 1.4), Y = Math.round(y + uy * 1.4); if (X >= 0 && Y >= 0 && X < W && Y < H) { const j = I(X, Y), k = dt * gust * .06 * (1 - q * .5), l = snow[i] * Math.min(.6, k * 1.5); snow[i] -= l; snow[j] += l; if (P[i] < .3 && w[i] < .04 && snow[i] < .1) { const m = Math.min(k * .55 * (1 - M[i]) * (1 - P[i] * 3), Math.max(0, h[i] - h0[i] + C.depth)); if (h[j] - h0[j] < 2.6) { h[i] -= m; h[j] += m; } } if (w[i] > .04) { g.fx[i] += ux * k * 9 * w[i]; g.fy[i] += uy * k * 9 * w[i]; } } }
  }
  if (took) spend(g, took);
}
// 山の雪は、まわりから集めて積む。集めた所は岩が出て、しばらく積もらない（ためる場所を変えたくなる理由）
const zone = [];
// 同時どけ：いまの輪の山のほかで、一番新しくためた山
export const linked = (g) => has(g, 'cloud') && g.piles.some((q) => Math.hypot(q.x - g.ring.x, q.y - g.ring.y) < g.ring.r) ? g.piles.filter((q) => Math.hypot(q.x - g.ring.x, q.y - g.ring.y) >= g.ring.r).at(-1) : null;
function gather(g, x, y, r, line) { let s = 0; zone.length = 0; disc(x, y, r, (i) => { if (g.h[i] > line - .3) { zone.push(i); s += g.K[i]; } }); zone.sum = s; return zone.length > 6 ? s / zone.length : 0; }
function spend(g, m) { const k = Math.min(1, m / C.pack / (zone.sum || 1)); for (const i of zone) g.K[i] *= 1 - k; }
// 年ごとの空：静か → 大雨 → 日照り → 風 → 2つずつ
export const SKY = { calm: { ja: '静かな年', d: '' }, rain: { ja: '大雨の年', d: '備えの間に、どしゃ降りが来る。せきで受け止めれば、ためておける' }, dry: { ja: '日照りの年', d: '山の雪が少なく、かわいた草木がよく燃える' }, wind: { ja: '風の年', d: '西風が吹き、火が速くなる' }, last: { ja: '大火の年', d: '四方から大きな火が来る。守りきれば、もう火は来ない' } };
export const skyOf = (y) => y >= C.last ? 'last' : ['calm', 'rain', 'dry', 'wind'][(y - 1) % 4];
// どしゃ降り：2つ目と3つ目の火の前に、9秒ずつ
export const pour = (g) => g.sky === 'rain' && (!g.wave ? g.rest < 26 && g.rest > 14 : g.wave === 2 && g.rest > 4);
export const soon = (g) => g.sky === 'rain' && !g.wave && g.rest >= 26 && g.rest < 34;
const disc = (x, y, r, f) => { for (let v = Math.ceil(-r); v <= r; v++) for (let u = Math.ceil(-r); u <= r; u++) if (u * u + v * v <= r * r) { const X = Math.round(x) + u, Y = Math.round(y) + v; if (X >= 0 && Y >= 0 && X < W && Y < H) f(I(X, Y)); } };
function springs(g, dt) { for (const l of LAKES) g.w[I(Math.round(l.x), Math.round(l.y))] += l.q * (g.sky === 'dry' ? .3 : 1) * dt; if (pour(g)) for (let i = 0; i < N; i++) g.w[i] += C.rain * dt; disc(POND.x, POND.y, 1.5, (i) => { if (g.w[i] < .55) g.w[i] += .012 * dt; }); }
// 水が来て、5秒たまっていた土地には、里ができる。家が焼けても、水があれば次の年に建て直す
function lands(g, dt) { for (const l of g.lands) { let s = 0, n = 0; disc(l.x, l.y, 1.6, (i) => { if (!l.done) g.w[i] = Math.max(0, g.w[i] - .025 * dt); s += g.w[i]; n++; }); l.depth = s / n; l.wet = cl(l.wet + (l.depth > .36 ? dt : -dt * .08), 0, 5); if (l.wet >= 5 && !l.done) { l.done = 1; l.got = 1; l.alive = 1; settle(g, l); g.ev.push(['land', l.x, l.y]); g.news = { t: g.t, x: l.x, y: l.y, gift: l.gift }; if (g.lands.every((q) => q.done)) g.full ??= g.t; } } }
function settle(g, l, most = 3) { let n = g.homes.filter((o) => o.land === l).length; const c = []; for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const x = Math.round(l.x) + u, y = Math.round(l.y) + v, q = Math.hypot(x - l.x, y - l.y); if (q < l.r - .4 || q > l.r + 1.7 || x < 1 || y < 1 || x > W - 2 || y > H - 2) continue; const i = I(x, y); c.push([Math.abs(g.h[i] - (g.h0[i])) * 2 + (g.w[i] > .05 ? 9 : 0) + Math.abs(Math.abs(u) - 3) * .2, x, y]); } c.sort((a, b) => a[0] - b[0]); for (const [, x, y] of c) { if (n >= 3 || !most) break; if (g.homes.every((o) => Math.hypot(o.x - x, o.y - y) > 2)) { g.homes.push({ x, y, hp: 1, born: g.t, land: l }); n++; most--; } } ringSize(g); g.wayT = -9; }
function water(g, dt) {
  const { h, w, ice, snow, fx, fy, sed, P, h0 } = g, G0 = 14, top = (i) => h[i] + snow[i] + ice[i] + w[i];
  for (let k = 0; k < 2; k++) { const d = dt / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), s = top(i); if (x < W - 1) fx[i] = fx[i] * .985 + (s - top(i + 1)) * G0 * d; if (y < H - 1) fy[i] = fy[i] * .985 + (s - top(i + W)) * G0 * d; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y), o = (Math.max(0, fx[i]) + Math.max(0, fy[i]) + (x ? Math.max(0, -fx[i - 1]) : 0) + (y ? Math.max(0, -fy[i - W]) : 0)) * d; if (o > w[i]) { const z = w[i] / (o || 1); if (fx[i] > 0) fx[i] *= z; if (fy[i] > 0) fy[i] *= z; if (x && fx[i - 1] < 0) fx[i - 1] *= z; if (y && fy[i - W] < 0) fy[i - W] *= z; } }
    const mv = (i, j, f) => { const m = f * d; if (!m) return; const a = m > 0 ? i : j, s = w[a] > .001 ? sed[a] * Math.min(1, Math.abs(m) / w[a]) * Math.sign(m) : 0; w[i] -= m; w[j] += m; sed[i] -= s; sed[j] += s; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = I(x, y); if (x < W - 1) mv(i, i + 1, fx[i]); if (y < H - 1) mv(i, i + W, fy[i]); }
    for (let y = 0; y < H; y++) { w[I(W - 1, y)] *= .75; sed[I(W - 1, y)] *= .75; } for (let x = 0; x < W; x++) for (const y of [0, H - 1]) w[I(x, y)] *= .9;
  }
  // 削る・積もる：速く深い水ほど多くの土を運べる。遅くなると落とす
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = I(x, y); w[i] = Math.max(0, w[i] - dt * C.evap * (g.sky === 'dry' ? 2.5 : 1)); if (w[i] < .02 && sed[i] < 1e-4) continue;
    const u = (fx[i] + fx[i - 1]) / 2, v = (fy[i] + fy[i - W]) / 2, q = Math.hypot(u, v), can = w[i] > .02 ? Math.min(.5, Math.max(0, q - .35) * C.cut * 1.6) : 0, dif = can - sed[i];
    if (dif > 0) { if (snow[i] + ice[i] > .05) continue; const m = Math.min(dif * Math.min(1, dt * 4), Math.max(0, h[i] - h0[i] + HARD[i])) * (1 - P[i] * C.root); h[i] -= m; sed[i] += m; if (m > .003) P[i] = Math.max(0, P[i] - m * 1.5); } else { const m = Math.min(sed[i], -dif * Math.min(1, dt * C.drop * 4)); h[i] += m; sed[i] -= m; } }
}
const cell = (x, y) => I(cl(Math.round(x), 0, W - 1), cl(Math.round(y), 0, H - 1));
export function speed(g, i) { const x = i % W; return Math.hypot((g.fx[i] + (x ? g.fx[i - 1] : 0)) / 2, (g.fy[i] + (i >= W ? g.fy[i - W] : 0)) / 2); }
function fires(g, dt) {
  const { w, fx, fy, snow, ice, P, M, B, way, ring } = g; if (g.t - g.wayT > .5) route(g);
  while (g.spawn.length && g.spawn[0][0] <= g.t) { const [, e, k] = g.spawn.shift(), [x, y] = ENTRY[e].at; g.foes.push({ e, k, x: x + (g.rand() - .5) * 2, y: y + (g.rand() - .5) * 2, vx: 0, vy: 0, a: g.rand() * 6.28, hp: k ? 7 : 2, max: k ? 7 : 2, fed: 0 }); }
  for (const f of g.foes) { const i = cell(f.x, f.y), x0 = i % W, y0 = (i / W) | 0; let b = way[i], bx = 0, by = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x0 + u, Y = y0 + v; if ((!u && !v) || X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = way[I(X, Y)] + (g.rand() - .5) * .8; if (q < b) { b = q; bx = X - f.x; by = Y - f.y; } }
    const l = Math.hypot(bx, by) || 1, dryG = P[i] > .25 && M[i] < .3 && w[i] < .03, wetG = M[i] > .55; let sp = (f.k ? 1.35 : 2.1) * (dryG ? 1.45 : wetG ? .72 : 1) * (g.sky === 'wind' ? 1.18 : 1), vx = bx / l * sp, vy = by / l * sp;
    if (dryG) { if (!B[i]) B[i] = 2.6; f.fed += dt; if (f.hp < f.max * 1.8) f.hp += dt * .5; } // 乾いた緑は火を太らせる
    const n = cell(f.x + bx / l * .9, f.y + by / l * .9), rise = snow[n] + ice[n] - snow[i] - ice[i]; if (rise > .45) { const m = dt * (f.k ? 2.2 : .7); for (const c of [n, n + W, n - W]) if (c >= 0 && c < N) { const s = Math.min(snow[c], m); snow[c] -= s; w[c] += s * .5; ice[c] = Math.max(0, ice[c] - m); } vx = vy = 0; }
    const inR = Math.hypot(f.x - ring.x, f.y - ring.y) < ring.r; if (inR && !ring.sun && !g.gust) { vx *= .6; vy *= .6; }
    if (inR && g.gust && f.hp < f.max * .55) f.hp -= dt * 6; if (inR && g.gust) { vx += g.wind[0] * .3; vy += g.wind[1] * .3; }
    const cu = (fx[i] + (x0 ? fx[i - 1] : 0)) / 2, cv = (fy[i] + (i >= W ? fy[i - W] : 0)) / 2, q = Math.hypot(cu, cv);
    if (w[i] > .1) { f.hit = g.t; const z = Math.max(0, w[i] - (f.k ? .5 : C.deep)), hit = dt * (.16 + z * 2.2 + Math.min(4, q) * Math.max(0, w[i] - (f.k ? .35 : .22)) * (f.k ? 3.2 : 3.4)); f.hp -= hit; w[i] = Math.max(0, w[i] - hit * .18); g.steam = 1; const p = Math.min(1, w[i] * (f.k ? .15 : 1.5)); vx = vx * (1 - p) + cu / Math.max(.2, w[i]) * p * .8; vy = vy * (1 - p) + cv / Math.max(.2, w[i]) * p * .8; const m = Math.hypot(vx, vy); if (m > 9) { vx *= 9 / m; vy *= 9 / m; } }
    f.vx += (vx - f.vx) * Math.min(1, dt * 8); f.vy += (vy - f.vy) * Math.min(1, dt * 8); f.x = cl(f.x + f.vx * dt, 0, W - 1); f.y = cl(f.y + f.vy * dt, 0, H - 1);
    for (const o of g.homes) if (f.hp > 0 && Math.hypot(o.x - f.x, o.y - f.y) < 1) { f.hp = 0; const b = !f.k && (o.cool || 0) <= g.t ? bucket(g, o) : -1; if (b >= 0) { w[b] = Math.max(0, w[b] - .3); o.cool = g.t + 6; g.ev.push(['save', o.x, o.y]); continue; } f.home = 1; o.hp -= f.k ? .9 : .3; g.ev.push(['burn', o.x, o.y]); if (o.hp <= .01) g.lost++; }
    if (f.hp <= 0 && !f.home) { g.killed++; g.combo = g.t - (g.kt ?? -9) < .9 ? g.combo + 1 : 1; g.kt = g.t; g.best = Math.max(g.best || 0, g.combo); g.ev.push(['out', f.x, f.y, f.k]); } }
  g.foes = g.foes.filter((f) => f.hp > 0);
  for (const o of g.homes) { const i = cell(o.x, o.y); if (B[i] > 0) o.hp -= dt * .12; if (w[i] > .45 && speed(g, i) > .9) { o.flood = (o.flood || 0) + dt; if (o.flood > .8) { o.hp = 0; g.washed++; g.ev.push(['wash', o.x, o.y]); g.wash = g.t; } } else o.flood = Math.max(0, (o.flood || 0) - dt); }
  const n = g.homes.length; g.homes = g.homes.filter((o) => o.hp > .01); if (n !== g.homes.length) { for (const l of g.lands) if (l.done && l.alive && !g.homes.some((o) => o.land === l)) { l.alive = 0; g.bad = { t: g.t, x: l.x, y: l.y }; } ringSize(g); g.wayT = -9; }
}
// 水のそばの家は、6秒に1つ、小さい火を自分で消せる。その分、池の水が減る
export const bucket = (g, o) => { let b = -1, m = .2; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const j = cell(o.x + u, o.y + v); if (g.w[j] > m) { m = g.w[j]; b = j; } } return b; };
const ringSize = (g) => { g.ring.r = C.r + (g.lands.filter((l) => l.got).length > 1 ? .5 : 0); };
// 雪は、年の始めに1度だけ降る。日照りの年は少ない。年の始めの家を覚えておき、負けたらそこからやり直す
function snowfall(g) { g.K.fill(g.sky === 'dry' ? .7 : 1); }
function newYear(g) {
  for (const o of g.homes) o.hp = 1; g.cut = g.h.map((v, i) => v - (g.hy || g.h0)[i]); g.hy = g.h.slice(); // この1年で、どこが削れ、どこに積もったか
  g.log.push({ year: g.year, homes: g.homes.length, lands: g.lands.filter((l) => l.done).length, lost: g.lost, washed: g.washed }); g.year++; if (g.sky === 'last') { g.won = g.t; g.year--; g.over = 'win'; g.ev.push(['win']); return; } g.sky = skyOf(g.year); g.line = C.line + (g.year - 1) * C.rise; g.wave = 0; g.rest = C.calm; g.lost = g.washed = 0; g.phase = 'prep'; snowfall(g);
  const m = g.homes.filter((o) => !o.land); let built = 0; for (const [x, y] of HOME) if (m.length && m.length < 3 && !built && !m.some((o) => o.x === x && o.y === y)) { const o = { x, y, hp: 1, born: g.t }; g.homes.push(o); m.push(o); built = 1; }
  for (const l of g.lands) if (l.done) { if (l.wet > 2) { settle(g, l, 2); l.alive = 1; } else if (!g.homes.some((o) => o.land === l)) { l.done = 0; l.wet = 0; } } ringSize(g); g.wayT = -9; g.ev.push(['year', g.year]); g.keep = g.homes.map((o) => ({ ...o }));
}
export function step(g, dt) {
  if (g.over) return; g.t += dt; g.ev.length = 0; weather(g, dt); springs(g, dt); water(g, dt); lands(g, dt); fires(g, dt);
  if (!g.homes.length) { g.over = 'lose'; return; }
  if (g.wave < C.year) { g.rest -= dt; if (g.rest <= 0) { for (const [e, k, n, gap, d] of plan(g.year, g.sky)[g.wave]) for (let i = 0; i < n; i++) g.spawn.push([g.t + d + i * gap, e, k]); g.spawn.sort((a, b) => a[0] - b[0]); g.wave++; g.rest = C.every; g.phase = 'rush'; } } else { g.rest -= dt; if (!g.spawn.length && !g.foes.length) g.rest = Math.min(g.rest, 5); if (g.rest <= 0 && !g.spawn.length && (g.sky !== 'last' || !g.foes.length)) newYear(g); }
}
// 負けても、谷の形と林は残る。家3つから、同じ年をやり直す
export function again(g) { g.homes = (g.keep || HOME.map(([x, y]) => ({ x, y }))).map((o) => ({ ...o, hp: 1, born: g.t })); for (const [x, y] of HOME) if (!g.homes.some((o) => o.x === x && o.y === y)) g.homes.push({ x, y, hp: 1, born: g.t }); for (const l of g.lands) l.alive = l.done; snowfall(g); g.foes = []; g.spawn = []; g.wave = 0; g.rest = C.calm; g.over = false; g.won = 0; g.lost = g.washed = 0; ringSize(g); g.wayT = -9; g.phase = 'prep'; }
// 今の輪の雪を溶かした時に、水が流れていく道（目安）
export function trace(g) { let x = Math.round(g.ring.x), y = Math.round(g.ring.y); const o = [[x, y]], seen = new Set(), top = (c) => g.h[c] + g.w[c]; for (let n = 0; n < 60; n++) { let b = null, bz = top(I(cl(x, 0, W - 1), cl(y, 0, H - 1))); seen.add(x + ',' + y); for (let r = 1; r < 5 && !b; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const p = x + i, q = y + j; if (p < 0 || q < 0 || p >= W || q >= H || seen.has(p + ',' + q)) continue; const z = top(I(p, q)); if (z < bz - .02) { bz = z; b = [p, q]; } } if (!b) break; [x, y] = b; o.push(b); } return o; }

// 火がこれから通る道（目安）
export function track(g, x, y) { let i = cell(x, y); const o = []; for (let n = 0; n < 90; n++) { const a = i % W, b = (i / W) | 0; let m = g.way[i], j = -1; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = a + u, Y = b + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = g.way[I(X, Y)]; if (q < m) { m = q; j = I(X, Y); } } if (j < 0) break; i = j; o.push([i % W, (i / W) | 0]); } return o; }

// 先読み：いま押したら、水がどこへ、どれだけ深く行くか。谷の写しの上で3秒進め、各升の一番強い水と、流される家を返す
const FC = { h: 0, w: 0, ice: 0, snow: 0, sed: 0, M: 0, P: 0, B: 0, warm: 0, fx: 0, fy: 0 }; let fc = null;
export function forecast(g, out, cut, sec = 3.6) { if (!fc) { fc = {}; for (const k in FC) fc[k] = new Float32Array(N); } const q = { ...fc, h0: g.h0, ring: { ...g.ring, sun: 1 }, wind: [0, 0], px: g.ring.x, py: g.ring.y, year: 1, rand: () => 1, line: g.line, lands: g.lands, sky: 'calm', sun0: 1 }; for (const k in FC) q[k].set(g[k]); { const ln = g.line - (has(g, 'ring') ? 1.2 : 0); if (g.h[cell(g.ring.x, g.ring.y)] > ln - .5 && g.rich > .15) disc(g.ring.x, g.ring.y, g.ring.r, (i) => { if (g.h[i] > ln) q.snow[i] = Math.max(q.snow[i], C.cap * .85 * Math.min(1, g.rich * 1.3)); }); } out.fill(0); q.piles = []; q.K = null; q.both = null; const dt = 1 / 16, risk = new Map();
  for (let n = 0; n < sec * 16; n++) { q.ring.sun = n < 14 ? 1 : 0; if (n >= 14) { q.ring.x = -99; q.px = -99; } weather(q, dt); springs(q, dt); water(q, dt); for (let i = 0; i < N; i++) if (q.w[i] > .1) { out[i] = Math.max(out[i], .01) + dt * (Math.max(0, q.w[i] - C.deep) * 2.2 + Math.min(4, speed(q, i)) * Math.max(0, q.w[i] - .22) * 3.4); } for (const o of g.homes) { const i = cell(o.x, o.y); if (q.w[i] > .45 && speed(q, i) > .9) risk.set(o, (risk.get(o) || 0) + dt); } }
  if (cut) for (let i = 0; i < N; i++) cut[i] = g.h[i] - q.h[i]; return [...risk].filter(([, t]) => t > .5).map(([o]) => o); }
export const KILL = 1.7; // forecast の値がこれを超えた升では、小さい火が消える

// 画面の下に出す案内。1度に1つ、いま要ることだけ
export function say(g) {
  const near = (e, s) => e !== undefined && g.t - e < s, i = cell(g.ring.x, g.ring.y), low = g.h[i] < g.line - (has(g, 'ring') ? 1.2 : 0), left = C.last - g.year; if (g.snow[i] > 1.2) g.piled = 1; if (g.ring.sun && g.piled) g.freed ??= g.t;
  if (g.over === 'win') return '大火から、谷を守りきった';
  if (g.over) return '里が燃えた。押すと、同じ谷で、もう一度守る';
  if (g.news && near(g.news.t, 8)) return `水が来て、里ができた。${GIFT[g.news.gift].ja}：${GIFT[g.news.gift].d}`;
  if (near(g.wash, 5)) return '家が、速い水に流された。赤い印の家は、いま押すと流される';
  if (g.bad && near(g.bad.t, 6)) return '里が1つ焼けた。土地に水が残っていれば、次の年に建て直せる。力はなくならない';
  if (soon(g)) return 'もうすぐ、どしゃ降りが来る。削れた所に、水があふれる';
  if (pour(g)) return 'どしゃ降り。里へ向かう流れに輪を置くと、凍ってせきになる';
  if (g.year > 1 && !g.wave) return g.rest > C.calm - 5 ? '光っている所が、去年の水で削れた谷' : g.sky === 'last' ? '最後の年。四方から大火が来る。火の道のそばの山に、雪をためておく' : `${SKY[g.sky].ja}。${SKY[g.sky].d || '山の池の水を、ひび割れた土地へ引こう'}`;
  if (!g.ring.sun && !low && g.rich < .22 && g.snow[i] < 1.2) return 'この山の雪は、集め終わった。次の雪が降るのは、年が明けてから';
  if (g.foes.some((f) => Math.hypot(f.x - g.ring.x, f.y - g.ring.y) < g.ring.r * .8) && low && !g.ring.sun && g.year < 3 && g.w[i] < .15) return '輪を当てても、火は消えない。山の雪をとかして、水で消す';
  if (g.year > 1) { const l = g.lands.find((q) => q.got && !g.homes.some((o) => o.land === q)); return l && g.t % 14 < 5 ? `${GIFT[l.gift].ja}の里が焼けたまま。土地に水を残して年を越せば、建て直せる` : ''; }
  if (g.foes.length) return g.killed < 3 ? '火が、橙の矢印の道を来る。ためた山に輪を置き、火が水色の所を通る時に押す' : '';
  if (g.t < 5) return `${left}年たつと、大火が来る。それまでに、水で谷を作りかえる`;
  if (low) return g.piled ? '低い所の水は、輪を置くと凍って、せきになる' : 'ここは低くて、雪は積もらない。雪は、白い山で集める';
  if (!g.piled) return '白い山の上で、輪を止める。まわりの雪が集まる';
  if (!g.freed && !g.wave && g.piles.length < 2) return '積んだ雪は、押すまでとけずに残る。火の道の上の山に、ためておく';
  if (!g.freed) return '押すと日が照り、雪が一気にとける。水は、水色の所を流れる';
  return 'ひび割れた土地に水がたまると、里ができて、力を1つくれる';
}
