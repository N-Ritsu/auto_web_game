// 熱を運ぶ。景色は絵の係の world.js、決まりは sim.js。ここは、進み具合の保存と音だけを受け持つ
import * as Sim from './sim.js'; import { land } from './map.js'; import * as guide from './guide.js'; import { start } from '../../art/terra/world.js'; import { wake, mute, hear } from './audio.js';
const KEY = 'heat-water-1', store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} } };
const S = { ...Sim, step: (w, dt, dir) => { const n = w.events.length; Sim.step(w, dt, dir); hear(w, Sim, dt, n); } };
await start({ S, land, ...guide });
const G = window.G; try { const o = store.get(); if (o) S.restore(G.w, o); } catch { store.set(null); G.load(); }
let hand = true; const put = () => { if (hand && !G.w.choice) store.set(S.save(G.w)); }; setInterval(put, 5000); addEventListener('pagehide', put);
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake); addEventListener('keydown', (e) => { if (e.code === 'KeyM') mute(); });
window.HAND = (v) => { hand = v; }; // 自動で遊ぶ道具は、保存を止める
