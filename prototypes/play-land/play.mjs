// 1手ずつ遊ぶ道具（審査用）。考えている間、時間は止まる： PORT=8210 node prototypes/play-land/play.mjs
//   curl 'localhost:8210/act?dx=1&dy=0&x=640&y=360&b=1&t=1'  … dx,dy：歩く向き　x,y：輪を置く画面の位置　b：0 何もしない／1 冬／2 夏　t：秒
//   curl 'localhost:8210/reset'
import http from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'); const port = +process.env.PORT || 8210, shot = `/tmp/land-${port}.png`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto('http://localhost:8123/prototypes/play-land/'); await p.waitForFunction('window.G && G.w'); await p.evaluate('G.manual = true');
http.createServer(async (q, r) => { const u = new URL(q.url, 'http://x'), g = (k, d) => +(u.searchParams.get(k) ?? d); if (u.pathname === '/reset') await p.evaluate('G.load()');
  const s = await p.evaluate(([dx, dy, x, y, b, t]) => { const w = G.w; [w.ring.x, w.ring.y] = G.pick(x, y); w.ring.on = b; for (let i = 0; i < t * 60 && !w.won; i++) { G.S.step(w, 1 / 60, [dx, dy]); if (i % 15 === 0) G.draw(); } G.draw(); return { 経過秒: +w.t.toFixed(1), 着いた: w.won, 灯り: w.lamps.filter((l) => l.got).length, 旅人の高さ: +w.me.h.toFixed(1), 海に落ちた: w.falls }; }, [g('dx', 0), g('dy', 0), g('x', 640), g('y', 360), g('b', 0), Math.min(10, g('t', 0))]); await p.screenshot({ path: shot }); r.end(JSON.stringify({ 画像: shot, ...s }) + '\n'); }).listen(port);
