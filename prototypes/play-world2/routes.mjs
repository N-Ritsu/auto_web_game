// 作り手が知っている行き方を、人と同じ操作だけで動かして確かめる
import * as S from './sim.js'; import { dt, wait, go, lamp, run, map } from './bot.mjs';
if (process.argv[2] === 'map') { const w = S.make((await import('./map.js')).land()); map(w, (i) => w.W[i] > .05 ? '~' : w.I[i] > .1 ? '#' : w.G[i] < 0 ? '.' : (w.G[i] * 1.8 | 0).toString(36)); process.exit(); }
const heat = (w) => { go(w, 26, 36.5); wait(w, 24.5, 37, 1, 2); };
export const level = (w, x, y) => { const i = S.at(x, y); return w.G[i] + w.P[i] + w.I[i] + w.W[i]; };
const top = (w, x, y) => level(w, x, y), until = (w, x, y, on, f, sec = 30, d) => wait(w, x, y, on, sec, d, f);
export const home = (w, say) => { heat(w); go(w, 24, 33.5); go(w, 24, 31.8); until(w, 20.9, 25.5, 2, (w) => w.I[S.at(20, 25)] + w.I[S.at(21, 25)] + w.I[S.at(21, 26)] + w.I[S.at(20, 24)] < .1, 5); say('栓がとけた'); until(w, 24, 31, 0, (w) => top(w, 25, 28) > 1.4); say('池がいっぱい');
  go(w, 26, 31.6, 3); wait(w, 26, 29, 1, 1); go(w, 26, 28.5, 2); wait(w, 26, 26.6, 1, 1); go(w, 26, 25.5, 2); say('里の段'); go(w, 36.5, 23, 6); wait(w, 38.5, 21.5, 2, 2); say('里'); return lamp(w, 'home').got; };
const shut = (w, say) => { go(w, 25, 23, 6); until(w, 20.9, 22, 1, (w) => Math.min(top(w, 20, 23), top(w, 21, 23)) > 5.05, 40); say('南の口をふさいだ 湖' + top(w, 14, 9).toFixed(2)); };
export const fuel = (w, to = 17) => { for (const [x, y] of [[37, 24], [40, 23], [42, 21], [36, 19], [40, 18]]) if (w.heat < to) { go(w, x, y, 8); wait(w, x + 1, y + 1, 1, 2.5, [0, 0], (w) => w.heat >= to); } };
const falls = (w, say) => { fuel(w); go(w, 31.5, 13.4, 6); until(w, 28, 13, 0, (w) => w.W[S.at(30, 7)] > .12, 40); say('東の口から落ちる'); };
export const dam = (w, say) => { home(w, say); fuel(w, 8); shut(w, say); falls(w, say);
  go(w, 29.5, 10, 4); const t0 = w.t; for (let k = 0; k < 200 && w.me.h < 4.4; k++) { wait(w, 29.9, 13, 1, .3); if (k % 20 === 0) say('せき' + top(w, 29.5, 12.5).toFixed(2) + ' 穴' + top(w, 28, 9).toFixed(2)); }
  say(`縦穴を上がる ${(w.t - t0).toFixed(0)}秒`); wait(w, 30.8, 9.6, 1, .6); go(w, 34, 9.6, 4); go(w, 36.5, 8, 4); if (w.heat < 10) wait(w, 30, 8, 1, 2); wait(w, 37, 6, 2, 2); say('高台'); return w.won; };
// ほかの行き方：せきを少しだけ作り、浅い水の湯気で跳ぶ
const up = (w, say) => { for (let k = 0; k < 60 && !(w.me.h > 4.6 && w.me.x > 32.2); k++) { wait(w, w.me.x, w.me.y, 2, .15, [.0, 0]); const d = w.me.h > 4.1 ? [1, 0] : [0, 0]; wait(w, w.me.x, w.me.y, 2, .25, d); if (w.heat < .5) break; } say('湯気'); go(w, 34, 9, 4); return w.me.h > 4.6; };
export const steam = (w, say) => { home(w, say); fuel(w, 8); shut(w, say); falls(w, say); go(w, 29.5, 10, 4); until(w, 29.9, 13, 1, (w) => top(w, 28, 9) > 3.3, 30); say('せきは低いまま'); go(w, 30.8, 9.6, 2); up(w, say); if (w.heat < 10) { go(w, 32.5, 8.5, 3); wait(w, 29.5, 9, 1, 4); } go(w, 36.5, 8, 4); wait(w, 37, 6, 2, 2); say('高台'); return w.won; };
export const flood = (w, say) => { home(w, say); wait(w, 38, 23, 1, 2); go(w, 29.5, 10, 6); for (let k = 0; k < 8; k++) wait(w, 29.5, 10, 2, .5, [.4, 0]); say('水がなければ上がれない'); return w.me.h < 3; };
run('里', home); run('せき', dam);
run('湯気', steam); run('水なし', flood);
