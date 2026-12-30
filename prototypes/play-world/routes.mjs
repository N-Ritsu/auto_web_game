import { dt } from './bot.mjs'; import * as S from './sim.js'; import { fresh, wait, go, lamp, info, run, map } from './bot.mjs';
const tank = (w, x, y, sec = 4) => { go(w, x, y); wait(w, x + 1.8, y, 1, sec); };
// 1つ目：たき火で熱をため、しみ出しの前で雪を積んで里の段へ
export const home = (w, say) => { go(w, 29, 35); wait(w, 27.5, 35.5, 1, 1.0); go(w, 27.5, 34, 5); wait(w, 27.5, 31.9, 1, 1); say('雪を積んだ'); go(w, 27.5, 29.5, 4); say('段の上'); go(w, 27.5, 27.5); wait(w, 27.5, 25.5, 2, 2); say('里の灯籠'); return !!w.choice; };
export const steer = 0;
if (process.argv[1].endsWith('routes.mjs')) {
  run('里の灯籠', home);
  const west = (w, say) => { home(w, say); S.choose(w, 'cold'); wait(w, 31, 26.5, 2, 3); go(w, 17.8, 21); say('空で川岸'); wait(w, 15, 20.5, 1, 1.5); say('凍った ' + w.weak); go(w, 15, 20.5, 4);
    for (let y = 19; y > 11; y -= 1) { if (w.heat > 17) wait(w, 15, w.me.y + 6, 2, 1); wait(w, 15, y - 1, 1, .7); if (!go(w, 15, y, 2)) { say('止まった y' + y); } } say('谷の奥'); wait(w, 17.5, 11, 1, 1.5); go(w, 17, 11.8); wait(w, 18.6, 10.6, 2, 2); say('西 ' + w.why); return lamp(w, 'west').got; };
  run('冷やす2：川を凍らせて谷を上り、西の灯籠', west);
  run('冷やす3：西から戻り、浜から海を凍らせて大灯台へ', (w, say) => { west(w, say); S.choose(w, 'cold'); go(w, 15, 12, 3); go(w, 15, 21, 5); go(w, 19, 22, 4); say('谷を出た'); go(w, 30, 27, 6); go(w, 32, 30, 5); go(w, 40, 33, 5); go(w, 50, 33, 5); wait(w, 48, 34, 2, 1.4); say('海ぎわ'); for (let i = 0; i < 60 * 14 && w.me.x < 65; i++) { w.ring.x = w.me.x + 2.2; w.ring.y = w.me.y - .8; w.ring.on = 1; S.step(w, dt, [1, w.me.y > 28 ? -.6 : 0]); } say('島'); go(w, 67, 28, 3); wait(w, 67, 26, 1, 1.2); say('雪の段'); go(w, 67, 23, 4); wait(w, 67.5, 21.3, 1, 1.2); go(w, 67.5, 19, 4); say('台の下 ' + w.M[S.at(68, 21)].toFixed(1)); wait(w, 68.4, 17.4, 2, 3); say('塔 ' + w.why + lamp(w, 'tower').fire.toFixed(0)); return w.won; });
  run('冷やす1では谷を上れない', (w, say) => { home(w, say); S.choose(w, 'warm'); go(w, 17.8, 21); wait(w, 15, 20.5, 1, 4); say('弱い反応=' + w.weak); go(w, 15, 20.5, 3); go(w, 15, 10, 15); say('川に入って上る'); return w.me.y > 16; });
  const north = (w, say) => { home(w, say); S.choose(w, 'warm'); const fill = () => { for (const [x, y] of [[30, 24], [30, 28], [25, 28], [25, 23]]) if (w.heat < 19) { go(w, x, y); wait(w, x + (x > 27 ? 1.5 : -1.5), y, 1, 1.5); } };
    for (let k = 0; k < 4; k++) { fill(); say('熱をためた'); go(w, 37.5, 20.5); for (let y = 17; y > 12 && w.heat > 12; y -= 1.2) { wait(w, 37.5, y, 2, 1.2); if (!go(w, 37.5, y + 1, 2)) break; } say('壁の前'); if (go(w, 37.5, 12, 4)) break; } go(w, 41, 9.5, 5); wait(w, 42.5, 8.5, 2, 2); say('北'); if (!w.choice) { fill(); go(w, 37.5, 20.5); go(w, 37.5, 12, 8); go(w, 41, 9.5, 5); wait(w, 42.5, 8.5, 2, 2); say('もう1往復'); } return lamp(w, 'north').got; };
  run('温める2：氷の壁を溶かして北の灯籠', north);
  run('温める3：北から戻り、湖の水で岬へ上がり、湯気で岩を跳んで大灯台へ', (w, say) => { north(w, say); S.choose(w, 'warm'); wait(w, 41, 11, 1, 2); go(w, 37.5, 12); wait(w, 36, 12, 1, 1); go(w, 37.5, 19.5, 6); say('盆地を出た。湖の深さ ' + w.W[S.at(40, 25)].toFixed(2)); wait(w, 37.5, 19.5, 0, 40); say('40秒後の湖 ' + w.W[S.at(40, 25)].toFixed(2));
    go(w, 30, 24, 6); wait(w, 28, 23, 1, 3); go(w, 44.8, 25.5, 8); say('湖の東'); wait(w, 45.2, 25.5, 2, .5); wait(w, 46.2, 25.5, 2, 1, [1, 0]); say('岬か'); go(w, 51.8, 26, 4); for (const [x, y] of [[55.9, 25.9], [60, 23.9], [65, 23]]) { const lim = w.t + 8; while (Math.hypot(w.me.x - x, w.me.y - y) > .8 && w.t < lim) { const n = S.at(w.me.x + 1, w.me.y), sea = w.G[n] <= -1 || w.G[S.at(w.me.x, w.me.y)] <= -1; wait(w, Math.min(x - 1, w.me.x + 1.2), w.me.y, sea ? 2 : 0, dt, [x - w.me.x, y - w.me.y]); } say('岩'); } return w.me.x > 63; });
}
