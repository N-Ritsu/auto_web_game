// 作り手が知っている行き方を、人と同じ操作だけで動かして確かめる
import * as S from './sim.js'; import { dt, wait, go, lamp, run, map } from './bot.mjs';
if (process.argv[2] === 'map') { const w = S.make((await import('./map.js')).land()); map(w, (i) => w.W[i] > .05 ? '~' : w.I[i] > .1 ? '#' : w.G[i] < 0 ? '.' : (w.G[i] * 1.8 | 0).toString(36)); process.exit(); }
const heat = (w) => { go(w, 26, 36.5); wait(w, 24.5, 37, 1, 2); };
export const level = (w, x, y) => { const i = S.at(x, y); return w.G[i] + w.P[i] + w.I[i] + w.W[i]; };
const top = (w, x, y) => level(w, x, y), until = (w, x, y, on, f, sec = 30, d) => wait(w, x, y, on, sec, d, f);
export const home = (w, say) => { heat(w); go(w, 24, 33.5); go(w, 24, 31.8); until(w, 20.9, 25.5, 2, (w) => w.I[S.at(20, 25)] + w.I[S.at(21, 25)] + w.I[S.at(21, 26)] + w.I[S.at(20, 24)] < .1, 5); say('栓がとけた'); until(w, 24, 31, 0, (w) => top(w, 25, 28) > 1.4); say('池がいっぱい');
  go(w, 26, 31.6, 3); wait(w, 26, 29, 1, 1); go(w, 26, 28.5, 2); wait(w, 26, 26.6, 1, 1); go(w, 26, 25.5, 2); say('里の段'); go(w, 36.5, 23, 6); wait(w, 38.5, 21.5, 2, 2); say('里'); return lamp(w, 'home').got; };
const shut = (w, say) => { go(w, 25, 23, 6); until(w, 20.9, 22, 1, (w) => Math.min(top(w, 20, 23), top(w, 21, 23)) > 5.05, 40); say('南の口をふさいだ 湖' + top(w, 14, 9).toFixed(2)); };
export const fuel = (w, to = 17, hi) => { for (const [x, y] of hi ? [[38, 8], [35, 7], [40, 6], [38, 4], [41, 9]] : [[37, 24], [40, 23], [42, 21], [36, 19], [40, 18]]) if (w.heat < to) { go(w, x, y, 8); wait(w, x + 1, y + 1, 1, 2.5, [0, 0], (w) => w.heat >= to); } };
const falls = (w, say) => { fuel(w); go(w, 31.5, 13.4, 6); until(w, 28, 13, 0, (w) => w.W[S.at(30, 7)] > .12, 40); say('東の口から落ちる'); };
export const dam = (w, say) => { home(w, say); fuel(w, 8); shut(w, say); falls(w, say);
  go(w, 29.5, 10, 4); const t0 = w.t; for (let k = 0; k < 200 && w.me.h < 4.4; k++) { wait(w, 29.9, 13, 1, .3); if (k % 20 === 0) say('せき' + top(w, 29.5, 12.5).toFixed(2) + ' 穴' + top(w, 28, 9).toFixed(2)); }
  say(`縦穴を上がる ${(w.t - t0).toFixed(0)}秒`); wait(w, 30.8, 9.6, 1, .6); go(w, 34, 9.6, 4); go(w, 36.5, 8, 4); if (w.heat < 10) wait(w, 30, 8, 1, 2); wait(w, 37, 6, 2, 2); say('高台'); return lamp(w, 'view').got; };
// ほかの行き方：せきを少しだけ作り、浅い水の湯気で跳ぶ
const up = (w, say) => { for (let k = 0; k < 60 && !(w.me.h > 4.6 && w.me.x > 32.2); k++) { wait(w, w.me.x, w.me.y, 2, .15, [.0, 0]); const d = w.me.h > 4.1 ? [1, 0] : [0, 0]; wait(w, w.me.x, w.me.y, 2, .25, d); if (w.heat < .5) break; } say('湯気'); go(w, 34, 9, 4); return w.me.h > 4.6; };
export const steam = (w, say) => { home(w, say); fuel(w, 8); shut(w, say); falls(w, say); go(w, 29.5, 10, 4); go(w, 30.6, 9.2, 3); for (let k = 0; k < 90 && top(w, 28, 9) < 3.2; k++) wait(w, 29.5, 13.6, 1, .3, [30.7 - w.me.x, 9.2 - w.me.y]); say('せきは低いまま'); go(w, 30.6, 9.2, 2); for (let k = 0; k < 12 && w.heat < 16; k++) { wait(w, 28, 9, 1, 1, [30.8 - w.me.x, 9.2 - w.me.y]); wait(w, 29.5, 13.6, 1, .4); } say('熱をためた 湯気の高さ' + S.rise(w).toFixed(1)); up(w, say); if (w.heat < 10) { go(w, 32.8, 9.2, 2); heatHere(w, 29.5, 9.5, 14); } go(w, 36.5, 8, 4); wait(w, 37, 6, 2, 2); say('高台'); return lamp(w, 'view').got; };
export const flood = (w, say) => { home(w, say); wait(w, 38, 23, 1, 2); go(w, 29.5, 10, 6); for (let k = 0; k < 8; k++) wait(w, 29.5, 10, 2, .5, [.4, 0]); say('水がなければ上がれない'); return w.me.h < 3; };
const tell = (w, n) => { const k = w.falls; return n; };
const heatHere = (w, x, y, to = 18) => { until(w, x, y, 1, (w) => w.heat >= to, 6); };
// 冷やす力を先に：川を、滝から離れた所でせき止め、滝つぼの灯籠をともす
export const river = (w, say, X = 62.5) => { go(w, 44, 8, 8); go(w, 53, 8.6, 6); until(w, w.me.x - 3, w.me.y, 0, () => true, .1); go(w, 57, 2, 6); if (X > 60) go(w, X - 1, 2, 5); until(w, X, 4, 1, (w) => w.W[S.at(57, 6)] < .02 && w.W[S.at(60, 4)] < .05, 25); say('川を止めた 上' + top(w, X + 4, 4).toFixed(2) + ' 水路' + w.W[S.at(63, 9)].toFixed(2)); go(w, 57, 2, 5); wait(w, X, 4, 1, 1); go(w, 56, 6.8, 4); until(w, 57, 9, 0, (w) => !S.whyNot(w, lamp(w, 'river')), 12); say('滝つぼ ' + S.whyNot(w, lamp(w, 'river')) + top(w, 57, 9).toFixed(2)); go(w, 57, 7.5, 3); if (w.heat < 10) heatHere(w, 57.5, 11); wait(w, 57.5, 9.4, 2, 2); say('ともした'); wait(w, 57.5, 9.4, 0, 14); say('14秒後 冷' + w.pow.cold + '温' + w.pow.warm); return lamp(w, 'river').given; };
// 温める力を先に：谷の口の古い氷を溶かし、水を抜いて、岩の上の灯籠をともす
const skate = (w, tx, ty, lim = 40) => { for (let k = 0; k < lim && Math.hypot(tx - w.me.x, ty - w.me.y) > .6; k++) { const d = Math.hypot(tx - w.me.x, ty - w.me.y) || 1, x = w.me.x + (tx - w.me.x) / d * 1.6, y = w.me.y + (ty - w.me.y) / d * 1.6; wait(w, x, y, 1, .25); go(w, x, y, .8); } };
export const shore = (w) => { go(w, 46, 12, 9); go(w, 49.5, 15, 4); go(w, 51.4, 15.8, 3); if (w.heat < 14) heatHere(w, 54, 17); };
// 温める力を先に：谷の口の古い氷を少しだけ溶かして水面を下げ、灯籠の岩とそろえて、氷を渡る
export const vale = (w, say) => { shore(w); say('谷の岸 水面' + top(w, 57, 24).toFixed(2)); skate(w, 55, 25); say('口のそば');
  wait(w, 56.5, 28.9, 2, .55); say('壁' + w.P[S.at(56, 28)].toFixed(2)); until(w, 55, 24, 0, (w) => !S.whyNot(w, { ...lamp(w, 'vale'), x: w.me.x, y: w.me.y }) && w.W[S.at(57, 20)] < .4, 15); say('水面' + top(w, 57, 24).toFixed(2)); skate(w, 56.6, 21.2, 12); if (w.heat < 11) heatHere(w, 54, 21); say('岩 ' + S.whyNot(w, lamp(w, 'vale'))); wait(w, 57.5, 20.4, 2, 2.5); say('谷 ' + w.why); wait(w, 57.5, 20.4, 0, 2); return lamp(w, 'vale').given; };
// 谷の口をせき止めて、谷を湖にし、東の丘へ上がる
export const last = (w, say) => { skate(w, 55, 25.5); say('口の前 水面' + top(w, 57, 24).toFixed(2)); for (let k = 0; k < 120 && top(w, 57, 24) < 4.6; k++) { wait(w, 56.5, 28.9, 1, .8); wait(w, w.me.x, w.me.y, 1, .15); if (k % 12 === 0) say('せき' + top(w, 56, 29).toFixed(2) + ' 谷' + top(w, 57, 24).toFixed(2) + w.weak + (lamp(w, 'vale').got ? '' : '（谷の灯籠は水の中）')); }
  skate(w, 61, 20.5); skate(w, 63.6, 20); say('東の岸 湯気の高さ' + S.rise(w).toFixed(1)); for (let k = 0; k < 40 && w.me.x < 65.4; k++) wait(w, 63.4, 20, 2, .2, w.me.h > 6.4 ? [1, 0] : [0, 0]); say('丘の上'); go(w, 67.4, 18, 5); wait(w, 70, 17, 2, 3); say('あと' + (14 - lamp(w, 'tower').fire).toFixed(0)); if (!w.won) { go(w, 65.7, 20.4, 4); heatHere(w, 61, 20.4); say('湖から熱'); go(w, 67, 17.5, 4); wait(w, 70, 17, 2, 3); } say('大灯台 ' + w.why); return w.won; };
export const cold = (w, say) => { dam(w, () => {}); wait(w, 37, 6, 0, 1); S.choose(w, 'cold'); say('冷やす'); fuel(w, 18, 1); if (!river(w, say)) return false; go(w, 57.5, 13.5, 4); go(w, 57.3, 15.6, 3); skate(w, 52, 17); say('谷の岸'); return last(w, say); };
export const near = (w, say) => { dam(w, () => {}); wait(w, 37, 6, 0, 1); S.choose(w, 'cold'); return !river(w, say, 57.4); };
export const warm = (w, say) => { dam(w, () => {}); wait(w, 37, 6, 0, 1); S.choose(w, 'warm'); say('温める'); return vale(w, say) && last(w, say); };
// 木箱を縦穴へ押し込み、浮いた木箱に乗って上がる
export const crate = (w, say) => { home(w, say); fuel(w, 8); shut(w, say); fuel(w); const c = w.things.find((t) => t.home[0] === 29.3); go(w, 29.3, 20.4, 6); for (let i = 0; i < 60 * 12 && c.y > 9.8; i++) { w.ring.on = 0; S.step(w, dt, [0, -1]); } say('木箱 ' + c.x.toFixed(1) + ',' + c.y.toFixed(1)); until(w, 29.5, 13.2, 1, (w) => top(w, 28, 9) > 2.9, 40, [0, -.0]); go(w, c.x, c.y, 3); say('乗った'); for (let i = 0; i < 60 * 40 && w.me.h < 4.1; i++) wait(w, 29.5, 13.2, 1, dt); say('上がった 水' + top(w, 28, 9).toFixed(2)); go(w, 33.5, 9.5, 4); say('高台'); return w.me.h > 4.8; };
if (process.argv[1].endsWith('routes.mjs')) { run('里', home); run('せき', dam);
run('湯気', steam); run('木箱', crate); run('水なし', flood);
run('川', cold); run('近くのせき', near); run('谷', warm); }
