// 地続きの土地。景色は絵の係の world.js、決まりは sim.js。ここは、進み具合の保存だけを受け持つ
import * as S from './sim.js'; import { land } from './map.js'; import * as guide from './guide.js'; import { start } from '../../art/terra/world.js';
const KEY = 'heat-world-3', store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} } };
await start({ S, land, ...guide });
const G = window.G; try { const o = store.get(); if (o) S.restore(G.w, o); } catch { store.set(null); G.load(); }
let hand = true; const put = () => { if (hand && !G.w.choice) store.set(S.save(G.w)); }; setInterval(put, 5000); addEventListener('pagehide', put);
window.HAND = (v) => { hand = v; }; // 自動で遊ぶ道具は、保存を止める
