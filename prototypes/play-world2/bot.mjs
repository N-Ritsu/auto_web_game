// 行き方を実際に動かして確かめる道具（人の操作と同じ：歩く向き・輪の位置・吸う/吐く）
import * as S from './sim.js'; import { land } from './map.js'; export const dt = 1 / 60;
export const fresh = () => S.make(land());
export const wait = (w, x, y, on, sec, d = [0, 0], until) => { for (let i = 0; i < sec * 60; i++) { w.ring.x = x; w.ring.y = y; w.ring.on = on; S.step(w, dt, d); if (until?.(w)) return true; } return false; };
export const go = (w, x, y, lim = 12, ring) => { for (let i = 0; i < lim * 60; i++) { if (ring) { const r = ring(w); [w.ring.x, w.ring.y, w.ring.on] = r; } else w.ring.on = 0; const dx = x - w.me.x, dy = y - w.me.y; if (Math.hypot(dx, dy) < .3) return true; S.step(w, dt, [dx, dy]); } return false; };
export const lamp = (w, id) => w.lamps.find((l) => l.id === id);
export const info = (w) => `(${w.me.x.toFixed(1)},${w.me.y.toFixed(1)} 高${w.me.h.toFixed(1)} 熱${w.heat.toFixed(1)} 冷${w.pow.cold}温${w.pow.warm} 灯${w.lamps.map((l) => l.got ? '●' : l.fire.toFixed(0)).join('')})`;
export const run = (n, f) => { if (process.argv[2] && !n.includes(process.argv[2])) return; const w = fresh(), L = []; let ok; try { ok = f(w, (s) => L.push(s + info(w))); } catch (e) { L.push(e.stack); } console.log(`${ok ? '○' : '×'} ${n} ${w.t.toFixed(0)}秒\n   ${L.join('\n   ')}`); return ok; };
export const map = (w, f) => { for (let y = 0; y < S.GH; y++) { let s = ''; for (let x = 0; x < S.GW; x++) s += f(y * S.GW + x); console.log(String(y).padStart(2) + s); } };
