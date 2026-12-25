// 灯台への行き方が、はっきり違う形で何通りあるかを、実際に動かして確かめる
import * as S from './sim.js'; import { island } from './map.js';
const W0 = () => { const w = S.make(island()); w.t = .01; return w; }; const dt = 1 / 60;
const wait = (w, x, y, on, sec) => { w.ring.x = x; w.ring.y = y; w.ring.on = on; for (let i = 0; i < sec * 60; i++) S.step(w, dt, [0, 0]); return w; };
const go = (w, x, y, lim = 8, ring = null) => { if (ring) [w.ring.x, w.ring.y, w.ring.on] = ring; for (let i = 0; i < lim * 60; i++) { const dx = x - w.me.x, dy = y - w.me.y; if (Math.hypot(dx, dy) < .3) return true; S.step(w, dt, [dx, dy]); } return false; };
const say = (w, s) => `${s}(${w.me.x.toFixed(1)},${w.me.y.toFixed(1)} 高さ${w.me.h.toFixed(1)})`;
const climb = (w, x, y, up = 1, sec = null) => { go(w, x, y + 4); wait(w, x, y + 1.2, 1, sec ?? w.cap / S.R.snow + .3); return go(w, x, y - 1.2, 4, [x, y + 1.2, 1]); };
const log = [];
const run = (name, f) => { const w = W0(); const L = []; let ok = false; try { ok = f(w, L); } catch (e) { L.push(e.message); } console.log(`${name}：${ok ? '○' : '×'} ${w.t.toFixed(0)}秒　${L.join(' → ')}`); return w; };
const summit = (w, L) => { go(w, 26, 9.3); wait(w, 26, 8.6, 1, w.cap / S.R.snow + .3); go(w, 26, 6, 4, [26, 8.6, 1]); L.push(say(w, '丘へ')); go(w, 30, 5, 4); return w.won; };
run('0 何もせず歩く', (w, L) => { go(w, 9, 14); L.push(say(w, '崖の前')); go(w, 30, 5); return w.won; });
run('0b 雪だけで上の段へ（灯りなし）', (w, L) => { climb(w, 9, 18.6); L.push(say(w, '中の段')); climb(w, 23, 10.6); L.push(say(w, '上の段の崖')); return w.me.h > 4; });
run('1 灯りを2つ集め、高い雪の山で登る', (w, L) => { climb(w, 9, 18.6); L.push(say(w, '中の段')); go(w, 7.5, 15.5); go(w, 9, 21); go(w, 14, 22.8); go(w, 26, 22.8, 9); climb(w, 26, 18.6); go(w, 31.5, 14); L.push('灯り' + w.lamps.filter((l) => l.got).length + ' 雪の高さ' + w.cap.toFixed(1)); climb(w, 23, 10.6); L.push(say(w, '上の段')); return summit(w, L); });
run('2 谷の出口を氷でせき止め、上がる水に浮いて登る', (w, L) => { go(w, 16.9, 21); go(w, 16.9, 12.6, 6, [16.9, 17.2, 1]); L.push(say(w, '谷の中')); let k = 0; while (w.me.h < 3.8 && k++ < 40) { w.ring.x = 16.9; w.ring.y = 17.2; w.ring.on = 1; for (let i = 0; i < 60; i++) S.step(w, dt, [16.5 - w.me.x, 12.4 - w.me.y]); } L.push(say(w, k + '秒ためた')); go(w, 20.7, 12.4, 6, [16.9, 17.2, 1]); L.push(say(w, '谷のふち')); go(w, 20.7, 9, 4); return w.me.h > 4 && summit(w, L); });
run('3 雪→夏で水→冬で氷にし、重い石を滑らせて踏み台にする', (w, L) => { const st = w.things[1]; climb(w, 25.5, 18.6); L.push(say(w, '中の段')); go(w, 25.5, 15.2); let y0 = st.y; go(w, 25.5, 13, 1.5); L.push('ただ押すと' + (y0 - st.y).toFixed(1));
  go(w, 25.5, 15.5, 2); wait(w, 25.5, 13, 1, 2.2); wait(w, 25.5, 13, 2, .55); wait(w, 25.5, 13, 0, .1); wait(w, 25.5, 13, 1, .35); L.push('氷 ' + w.I[S.at(25.5, 12.5)].toFixed(2) + ' 雪 ' + w.S[S.at(25.5, 12.5)].toFixed(2)); w.ring.on = 0; y0 = st.y; go(w, 25.5, 12.4, 3); wait(w, 0, 0, 0, 1); L.push('氷の上で押すと' + (y0 - st.y).toFixed(1) + ' 石 y=' + st.y.toFixed(1) + ' 上面' + (st.h + st.size).toFixed(1));
  go(w, 25.5, 15.5); wait(w, 25.5, 14.9, 1, 2.6); go(w, 25.5, 9.5, 4); L.push(say(w, '石を踏んで')); return w.me.h > 4 && summit(w, L); });
run('4 木箱を崖まで押し、上に乗って、雪に持ち上げてもらう', (w, L) => { const c = w.things[0]; climb(w, 25.5, 18.6); go(w, 23.5, 16.8); go(w, 23.5, 12.3, 4); L.push('箱 y=' + c.y.toFixed(1)); go(w, c.x, c.y, 2); L.push(say(w, '箱の上')); wait(w, c.x, c.y + .5, 1, 2.6); L.push(say(w, '雪がたまって')); go(w, c.x, 9.5, 3, [c.x, c.y + .5, 1]); return w.me.h > 4 && summit(w, L); });
