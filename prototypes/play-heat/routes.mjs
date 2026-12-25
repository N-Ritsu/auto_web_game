// 灯台への行き方を、実際に動かして確かめる（熱の決まりの版）
import * as S from './sim.js'; import { island } from './map.js'; const dt = 1 / 60;
const wait = (w, x, y, on, sec, d = [0, 0]) => { for (let i = 0; i < sec * 60; i++) { w.ring.x = x; w.ring.y = y; w.ring.on = on; S.step(w, dt, d); } return w; };
const go = (w, x, y, lim = 8, ring = null) => { for (let i = 0; i < lim * 60; i++) { if (ring) [w.ring.x, w.ring.y, w.ring.on] = ring; else w.ring.on = 0; const dx = x - w.me.x, dy = y - w.me.y; if (Math.hypot(dx, dy) < .3) return true; S.step(w, dt, [dx, dy]); } return false; };
const say = (w, s) => `${s}(${w.me.x.toFixed(1)},${w.me.y.toFixed(1)} 高${w.me.h.toFixed(1)} 熱${w.heat.toFixed(0)}/${w.max})`; const run = (n, f) => { const w = S.make(island()); w.t = .01; const L = []; let ok = false; try { ok = f(w, L); } catch (e) { L.push(e.message); } console.log(`${n}：${ok ? '○' : '×'} ${w.t.toFixed(0)}秒　${L.join(' → ')}`); };
const climb = (w, x, y, sec = 1) => { go(w, x, y + 3.4); wait(w, x, y + 1.3, 1, sec); return go(w, x, y - 1.2, 3); };
const lit = (w) => w.lamps.map((l) => l.got ? '灯' : l.fire.toFixed(0)).join('/');
const cliff = (w, x, y, t = .7) => climb(w, x, y, t);
const camp = (w, t = .45) => { go(w, 30, 22.4); wait(w, 28.4, 23.4, 1, t); go(w, 27, 21.2, 3); };
const river = (w) => { go(w, 13, 22.6); wait(w, 16.9, 21.8, 1, 9); };
run('雪だけで上の段へは行けない', (w, L) => { cliff(w, 27.5, 18.6); cliff(w, 23, 10.6, 3); L.push(say(w, '')); return w.me.h > 4; });
run('A 沖の岩：海の熱を吸いながら、凍った道を歩いて渡る', (w, L) => { go(w, 32, 23, 12); L.push(say(w, '浜の端')); for (let i = 0; i < 60 * 9 && w.me.x < 38; i++) { w.ring.x = Math.min(36.6, w.me.x + 2); w.ring.y = 23.6; w.ring.on = 1; S.step(w, dt, [1, (23.6 - w.me.y) * 2]); } L.push(say(w, '沖')); go(w, 39.4, 24.3, 2); wait(w, 39.6, 24.6, 2, 2.5); L.push(say(w, lit(w)) + ' 海に落ちた' + w.falls); return w.lamps[0].got; });
// 湿った川べりから、谷の壁へ湯気で跳ぶ
const hop = (w, x, y, bx, t = .9) => { go(w, x, y, 5); wait(w, x, y + .1, 1, t); for (let i = 0; i < 170; i++) { w.ring.x = x; w.ring.y = y + .1; w.ring.on = 2; S.step(w, dt, bx); if (w.me.y < y - .75 && w.me.h > 3.9) break; } w.ring.on = 0; };
const up = (w, L) => { go(w, 20.5, 22.8, 12); cliff(w, 20.5, 18.6, .7); L.push(say(w, '中の段')); hop(w, 20.2, 17.4, [0, -1]); L.push(say(w, '谷の壁の上')); };
const top = (w, L) => { go(w, 20.8, 15.8, 3); go(w, 20.8, 9, 4); go(w, 22.5, 8, 3); let k = 0; while (w.M[S.at(25, 9)] < .55 && k++ < 14) { wait(w, 16.8, 9.3, 1, 1); } L.push(say(w, `泉の口を${k}秒せき止め、水を東へあふれさせた`)); };
run('B 谷の水の中：泉の口を凍らせ、水が引いた谷へ下りて灯す', (w, L) => { camp(w, .4); up(w, L); go(w, 20.8, 15.8, 3); go(w, 20.8, 9, 4); wait(w, 16.8, 9.2, 1, 4); go(w, 18.6, 11.8, 4); L.push('水の深さ ' + w.W[S.at(18.5, 12.5)].toFixed(2)); wait(w, 18.5, 12.5, 2, 2); L.push(say(w, lit(w))); return w.lamps[1].got; });
run('D 灯台：川べりから谷の壁へ跳び、泉で熱をため、頂上へ', (w, L) => { camp(w, .4); up(w, L); top(w, L); go(w, 24.4, 9.6, 4); const c = w.M[S.at(25, 8)]; L.push('頂上の下の湿り ' + c.toFixed(2)); wait(w, 25, 8.9, 1, .9); go(w, 25, 6.5, 3); L.push(say(w, '頂上か')); go(w, 29, 5.5, 3); wait(w, 30, 5, 2, 3); L.push(lit(w)); return w.lamps[3].got; });
run('C 高い岩：上の段のはしから、輪だけを伸ばして灯す', (w, L) => { camp(w, .4); up(w, L); go(w, 20.8, 15.8, 3); go(w, 20.8, 10, 4); go(w, 22, 7.6, 2); wait(w, 16.8, 6.5, 1, 2); L.push(say(w, '泉で')); go(w, 28.4, 9.6, 5); go(w, 31.5, 10.7, 3); L.push(say(w, '上の段のはし')); wait(w, 31.5, 13.6, 2, 2); L.push(lit(w)); return w.lamps[2].got; });
