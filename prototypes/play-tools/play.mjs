// 1手ずつ遊ぶための道具（審査用）。考えている間、ゲームの時間は止まる
//   node prototypes/play-tools/serve.mjs &  （先に起動）
//   PORT=8200 node prototypes/play-tools/play.mjs &
//   curl 'localhost:8200/move?x=640&y=360&t=1.5'   … マウスを画面の (x,y) へ動かし、ゲームを t 秒進めて撮影
//   curl 'localhost:8200/click?x=640&y=360'        … 押す（ボタンなど）
//   curl 'localhost:8200/open?l=3&plain=1'         … 3つ目の庭を開く
import http from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const port = +process.env.PORT || 8200, shot = process.env.SHOT || `/tmp/play-${port}.png`, base = process.env.GAME || 'http://localhost:8123/game/';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +process.env.W || 1280, height: +process.env.H || 720 }, locale: process.env.LANG_ || 'ja-JP' });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const open = async (u = '') => { await p.goto(base + u); await p.waitForFunction('window.G && G.w'); await p.evaluate('G.manual = true; G.draw()'); }; await open(process.env.Q || '');
const run = (t) => p.evaluate((t) => { for (let i = 0; i < t * 60 && !G.w.done; i++) { G.tick(); if (i % 5 === 0) G.draw(); } G.draw(); if (G.w.done) G.manual = false; }, t);
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), g = (k, d) => +(u.searchParams.get(k) ?? d); try {
    if (u.pathname === '/open') await open('?' + u.searchParams); if (u.pathname === '/move') { await p.mouse.move(g('x', 640), g('y', 360), { steps: 8 }); await run(Math.min(20, g('t', 1))); }
    if (u.pathname === '/click') { await p.mouse.click(g('x', 0), g('y', 0)); await p.waitForTimeout(500); await p.evaluate('G.manual = true; G.draw()'); }
    const done = await p.evaluate('G.w.done'); if (done) await p.waitForTimeout(1300); await p.screenshot({ path: shot });
    r.end(JSON.stringify({ 画像: shot, 経過秒: +(await p.evaluate('G.w.t')).toFixed(1), 着いた: done, 流された回数: await p.evaluate('G.w.falls'), エラー: errs.splice(0) }) + '\n'); } catch (e) { r.end(String(e) + '\n'); }
}).listen(port);
