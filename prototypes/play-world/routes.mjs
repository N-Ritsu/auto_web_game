import * as S from './sim.js'; import { fresh, wait, go, lamp, info, run, map } from './bot.mjs';
const tank = (w, x, y, sec = 4) => { go(w, x, y); wait(w, x + 1.8, y, 1, sec); };
// 1つ目：たき火で熱をため、しみ出しの前で雪を積んで里の段へ
export const home = (w, say) => { go(w, 29, 35); wait(w, 27.5, 35.5, 1, 1.0); go(w, 27.5, 34, 5); wait(w, 27.5, 31.9, 1, 1); say('雪を積んだ'); go(w, 27.5, 29.5, 4); say('段の上'); go(w, 27.5, 27.5); wait(w, 27.5, 25.5, 2, 2); say('里の灯籠'); return !!w.choice; };
if (process.argv[1].endsWith('routes.mjs')) {
  run('里の灯籠', home);
  run('冷やす2：川を凍らせて谷を上り、西の灯籠', (w, say) => { home(w, say); S.choose(w, 'cold'); wait(w, 31, 26.5, 2, 3); go(w, 17.8, 21); say('空で川岸'); wait(w, 15, 20.5, 1, 1.5); say('凍った ' + w.weak); go(w, 15, 20.5, 4);
    for (let y = 19; y > 11; y -= 1) { if (w.heat > 17) wait(w, 15, w.me.y + 6, 2, 1); wait(w, 15, y - 1, 1, .7); if (!go(w, 15, y, 2)) { say('止まった y' + y); } } say('谷の奥'); wait(w, 17.5, 11, 1, 1.5); go(w, 17, 11.8); wait(w, 18.6, 10.6, 2, 2); say('西 ' + w.why); return lamp(w, 'west').got; });
  run('冷やす1では谷を上れない', (w, say) => { home(w, say); S.choose(w, 'warm'); go(w, 17.8, 21); wait(w, 15, 20.5, 1, 4); say('弱い反応=' + w.weak); go(w, 15, 20.5, 3); go(w, 15, 10, 15); say('川に入って上る'); return w.me.y > 16; });
  run('温める2：氷の壁を溶かして北の灯籠', (w, say) => { home(w, say); S.choose(w, 'warm'); const fill = () => { for (const [x, y] of [[30, 24], [30, 28], [25, 28], [25, 23]]) if (w.heat < 19) { go(w, x, y); wait(w, x + (x > 27 ? 1.5 : -1.5), y, 1, 1.5); } };
    for (let k = 0; k < 4; k++) { fill(); say('熱をためた'); go(w, 37.5, 20.5); for (let y = 17; y > 12 && w.heat > 10.5 - k * 0; y -= 1.2) { wait(w, 37.5, y, 2, 1.2); if (!go(w, 37.5, y + 1, 2)) break; } say('壁の前'); if (go(w, 37.5, 12, 4)) break; } go(w, 41, 9.5, 5); wait(w, 42.5, 8.5, 2, 2); say('北'); return lamp(w, 'north').got; });
}
