// 作り手が知っている行き方を、人と同じ操作（歩く・輪・吸う・吐く）だけで動かして確かめる
import * as S from './sim.js'; import { dt, wait, go, lamp, run } from './bot.mjs';
const fill = (w, to = 19, spots = [[30, 24], [30, 28], [25, 28], [31, 26], [24, 26], [28, 23]]) => { for (const [x, y] of spots) if (w.heat < to) { go(w, x, y, 8); wait(w, x + (x > 27 ? 1.5 : -1.5), y, 1, 1.5, [0, 0], (w) => w.heat >= to); } };
const pour = (w, x, y, until = 0) => wait(w, x, y, 2, 5, [0, 0], (w) => w.heat <= until);
// 水か氷の上で湯気を立て、向きへ押し続けて段に上がる
const hop = (w, x, y, dir, done, sec = 6) => wait(w, x, y, 2, sec, dir, done);
export const home = (w, say) => { go(w, 29, 35); wait(w, 27.5, 35.5, 1, 1.0); go(w, 27.5, 34, 5); wait(w, 27.5, 31.9, 1, 1); go(w, 27.5, 29.5, 4); go(w, 27.5, 27.5); wait(w, 27.5, 25.5, 2, 2); say('里'); return lamp(w, 'home').got; };
export const view = (w, say) => { home(w, say); fill(w); go(w, 25, 21.5); go(w, 25, 19.6); hop(w, 25, 19.6, [0, -1], (w) => w.me.y < 17.9); say('見晴らし台か'); wait(w, 24.5, 16.4, 2, 3); say('見晴らし台'); return lamp(w, 'view').got; };
export const west = (w, say) => { fill(w); go(w, 20, 24); pour(w, 21, 26, 5); go(w, 17.8, 21); wait(w, 15, 20.5, 1, 1.5); go(w, 15, 20.5, 4);
  for (let y = 19; y > 11; y -= 1) { if (w.heat > 17) wait(w, 15, w.me.y + 6, 2, .3); wait(w, 15, y - 1, 1, .7); go(w, 15, y, 2); } wait(w, 17.5, 11, 1, 1.5); go(w, 17, 11.8, 4); wait(w, 18.6, 10.6, 2, 2); say('西'); return lamp(w, 'west').got; };
export const north = (w, say) => { for (let k = 0; k < 6 && !lamp(w, 'north').got; k++) { go(w, 32, 24, 14); fill(w); go(w, 33, 19.5, 8); go(w, 37.5, 19.5, 8); for (let y = 17; y > 12.5 && w.heat > 5; y -= 1) { if (go(w, 37.5, y, 1.5)) continue; wait(w, 37.5, y - .5, 2, 1); go(w, 37.5, y, 1.5); } if (go(w, 37.5, 12, 3)) { go(w, 41, 9.5, 5); wait(w, 42.5, 8.5, 2, 2); } } say('北'); return lamp(w, 'north').got; };
// 西の谷から里へ戻る
export const back = (w) => { go(w, 15, 12, 3); go(w, 15, 21, 5); go(w, 19, 22, 4); if (w.me.h < 1) { go(w, 20, 32.5, 8); fill(w, 8, [[27, 34]]); go(w, 27.5, 34, 4); wait(w, 27.5, 31.9, 1, 1); go(w, 27.5, 29.5, 4); } };
export const down = (w) => { go(w, 37.5, 11, 6); go(w, 37.5, 19.5, 8); };
export const cape = (w, say) => { for (let k = 0; k < 5 && !lamp(w, 'cape').got; k++) { go(w, 33, 20, 14); fill(w); go(w, 34, 24.5, 6); go(w, 44.6, 25.5, 10); hop(w, 45.1, 25.5, [1, 0], (w) => w.me.x > 46.4, 5); if (w.me.h < 5) { wait(w, 40, 25, 0, 3); continue; } if (w.heat < 12) { wait(w, 50.5, 27.5, 2, .7); wait(w, 50.5, 27.5, 1, 2); } go(w, 48, 26.6, 3); wait(w, 49.2, 25.6, 2, 3); } say('岬'); return lamp(w, 'cape').got; };
const island = (w, say) => { const isle = lamp(w, 'isle'); for (let k = 0; k < 8 && !w.won; k++) { const c = w.things.find((t) => t.home[0] > 60);
    if (!isle.got) { if (w.heat < 5.5 && !c.gone) { wait(w, c.x, c.y, 2, .7); wait(w, c.x, c.y, 1, 2.5); } go(w, 65.6, 28.6, 3); wait(w, isle.x, isle.y, 2, 2); say('島の灯籠'); wait(w, 66, 29, 0, 3); }
    if (w.me.h < 1.4) { fill(w, 19, [[65, 29], [66, 27.6], [68, 28.6]]); pour(w, 69, 29, 13); go(w, 67, 28, 4); wait(w, 67, 25.8, 1, 1.5); go(w, 67, 23.5, 4); }
    if (w.me.h < 4 && w.me.h > 1.4) { if (w.pow.cold > 2) { go(w, 67, 23.6, 3); pour(w, 65, 24, 14); wait(w, 67.5, 21.3, 1, 2.5); go(w, 67.5, 22, 2); go(w, 67.5, 19, 4); } else { go(w, 67, 22, 3); hop(w, 67, 21.4, [0, -1], (w) => w.me.y < 20, 4); } }
    if (w.me.h > 4) { go(w, 67.6, 18.8, 3); wait(w, 68.4, 17.4, 2, 3); say('塔' + lamp(w, 'tower').fire.toFixed(0)); if (!w.won) { go(w, 67, 23.5, 4); go(w, 67, 27.5, 4); } } else say('届かず'); } return w.won; };
export const coldWay = (w, say) => { view(w, say); S.choose(w, 'cold'); west(w, say); back(w); north(w, say); down(w); cape(w, say); S.choose(w, 'cold');
  go(w, 48, 28, 3); pour(w, 48, 26, 2); go(w, 51.5, 26, 3); for (let i = 0; i < 60 * 24 && w.me.x < 65; i++) { if (w.heat > 18.5) wait(w, w.me.x - 6, w.me.y, 2, .5); w.ring.x = w.me.x + 2.2; w.ring.y = w.me.y; w.ring.on = 1; S.step(w, dt, [1, w.me.y < 27.5 ? .3 : 0]); } say('島'); return island(w, say); };
const sail = (w, x, y, lim = 8) => { const end = w.t + lim; while (Math.hypot(w.me.x - x, w.me.y - y) > .8 && w.t < end) { const a = S.at(w.me.x + 1.3, w.me.y), wet = w.G[a] <= -1 || w.G[S.at(w.me.x, w.me.y)] <= -1; if (wet && w.me.h < 1.2) wait(w, w.me.x + .4, w.me.y, 2, .4); wait(w, w.me.x + 2, w.me.y, wet ? 2 : 0, dt, [x - w.me.x, y - w.me.y]); } };
export const warmWay = (w, say) => { view(w, say); S.choose(w, 'warm'); north(w, say); down(w); west(w, say); back(w); cape(w, say); S.choose(w, 'warm'); fill(w, 19, [[49, 27], [48, 25], [50, 24]]); go(w, 51.4, 25.2, 4); sail(w, 55.9, 25.9); say('岩1'); sail(w, 59.8, 24.2); say('岩2'); sail(w, 65, 24); go(w, 65, 28, 4); say('島'); return island(w, say); };
export const noWay = (w, say) => { view(w, say); S.choose(w, 'warm'); go(w, 25, 21); go(w, 17.8, 21); wait(w, 15, 20.5, 1, 4); say('弱い反応=' + w.weak); go(w, 15, 20.5, 3); go(w, 15, 10, 15); return w.me.y > 16; };
if (process.argv[1].endsWith('routes.mjs')) { run('冷やす力から', coldWay); run('温める力から', warmWay); run('冷やす1では谷を上れない', noWay); }
