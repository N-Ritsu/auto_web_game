// 1手ずつ遊ぶ道具（審査用）。考えている間、時間は止まる
//   PORT=8230 node prototypes/play-weather/play.mjs   （先に node prototypes/play-tools/serve.mjs）
//   curl 'localhost:8230/act?x=640&y=360&sun=0&t=3'   x,y：輪を画面のどこへ／sun=1：押す／t：秒（1回8秒まで）
//   curl 'localhost:8230/swing?x=640&y=360&x2=800&y2=360&n=3'   x,y から x2,y2 へ、速く n 回振る（1回0.4秒）
//   curl 'localhost:8230/again'（負けた後）　curl 'localhost:8230/build?k=1'（家を建てる所を番号で選ぶ）
import http from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'); const port = +process.env.PORT || 8230, shot = process.env.SHOT || `/tmp/weather-${port}.png`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto((process.env.GAME || 'http://localhost:8123/prototypes/play-weather/') + '?seed=' + (process.env.SEED || 3)); await p.waitForFunction('window.G && G.w'); await p.evaluate('G.manual = true');
http.createServer(async (q, r) => { const u = new URL(q.url, 'http://x'), g = (k, d) => +(u.searchParams.get(k) ?? d); try {
  if (u.pathname === '/again') await p.evaluate('G.S.again(G.w)');
  if (u.pathname === '/build') await p.evaluate((k) => G.S.build(G.w, k - 1), g('k', 1));
  const s = await p.evaluate(([x, y, x2, y2, n, sun, t, sw]) => { const w = G.w, ev = {}, f = 1 / 30, put = (a, b) => { [w.ring.x, w.ring.y] = G.pick(a, b); }, go = () => { G.S.step(w, f); for (const e of w.ev) ev[e[0]] = (ev[e[0]] || 0) + 1; };
    if (sw) { w.ring.sun = 0; put(x, y); w.px = w.ring.x; w.py = w.ring.y; for (let k = 0; k < n; k++) for (let i = 0; i < 12; i++) { const e = i < 8 ? i / 7 : 1 - (i - 7) / 4; if (i === 8) { w.wind = [0, 0]; } put(x + (x2 - x) * Math.max(0, e), y + (y2 - y) * Math.max(0, e)); if (i >= 8) { w.px = w.ring.x; w.py = w.ring.y; } go(); } }
    else { const [a, b] = [w.ring.x, w.ring.y], T = G.pick(x, y); w.ring.sun = 0; const m = Math.min(12, Math.ceil(Math.hypot(T[0] - a, T[1] - b) / .4)); for (let i = 1; i <= m; i++) { w.ring.x = a + (T[0] - a) * i / m; w.ring.y = b + (T[1] - b) * i / m; go(); } put(x, y); w.ring.sun = sun; for (let i = 0; i < t * 30 && !w.over && !w.choose; i++) go(); }
    G.draw(); w.ring.sun = 0; return { 経過秒: +w.t.toFixed(1), 年: w.year, 火の波: w.wave, 家: w.homes.length, 次まで: +w.rest.toFixed(0), いまの火: w.foes.length, この間に消した火: ev.out || 0, 家を焼いた火: ev.burn || 0, 里の人が消した火: ev.save || 0, 流された家: ev.wash || 0, 家を建てる所を選ぶ: w.choose ? w.picks : 0, 負け: !!w.over }; }, [g('x', 640), g('y', 360), g('x2', 700), g('y2', 360), Math.min(8, g('n', 1)), g('sun', 0), u.pathname === '/again' ? 0 : Math.min(8, g('t', 0)), u.pathname === '/swing']);
  await p.screenshot({ path: shot }); r.end(JSON.stringify({ 画像: shot, ...s }) + '\n'); } catch (e) { r.end(String(e) + '\n'); } }).listen(port);
