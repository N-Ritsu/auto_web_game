// 1手ずつ遊ぶ道具（審査用）。考えている間、時間は止まる： PORT=8230 node prototypes/play-world2/play.mjs （先に play-tools/serve.mjs を起動）
//   curl 'localhost:8230/act?dx=1&dy=0&x=640&y=360&b=1&t=1'  dx,dy：歩く向き(-1〜1)　x,y：輪を置く画面の位置　b：0 何もしない／1 左ボタン／2 右ボタン　t：秒(10まで)
//   curl 'localhost:8230/choose?k=cold'（または warm）…力を選ぶ紙が出た時　　curl 'localhost:8230/reset'
import http from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'), port = +process.env.PORT || 8230, shot = process.env.SHOT || `/tmp/world2-${port}.png`, url = process.env.GAME || 'http://localhost:8123/prototypes/play-world2/art.html';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(url); await p.waitForFunction('window.G && G.w && (!document.getElementById("ember") || window.HAND || window.READY)', null, { timeout: 90000 }); await p.evaluate('window.HAND?.(false); G.manual = true; G.draw()');
http.createServer(async (q, r) => { try {
  const u = new URL(q.url, 'http://x'), g = (k, d) => +(u.searchParams.get(k) ?? d); if (u.pathname === '/reset') await p.evaluate('G.load()'); if (u.pathname === '/choose') await p.evaluate((k) => G.S.choose(G.w, k), u.searchParams.get('k'));
  await p.mouse.move(g('x', 640), g('y', 200)); const s = await p.evaluate(([dx, dy, x, y, b, t]) => { for (let i = 0; i < t * 60 && !G.w.choice; i++) { G.tick([dx, dy], ...(G.T ? G.pick(x, y) : [x, y]), b); if (i % 20 === 0 && !G.T) G.draw(); } G.draw(); return { 経過秒: +G.w.t.toFixed(1), 力を選ぶ紙が出ている: !!G.w.choice, 落ちた回数: G.w.falls }; }, [g('dx', 0), g('dy', 0), g('x', 640), g('y', 200), g('b', 0), Math.min(10, g('t', 0))]);
  await p.screenshot({ path: shot }); r.end(JSON.stringify({ 画像: shot, ...s, エラー: errs.splice(0) }) + '\n'); } catch (e) { r.end(String(e) + '\n'); } }).listen(port);
