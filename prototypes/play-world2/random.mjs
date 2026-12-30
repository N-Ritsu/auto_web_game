// でたらめに歩き、輪を動かして、解けてしまわないかを調べる： node random.mjs 回数 秒
import * as S from './sim.js'; import { fresh } from './bot.mjs';
const n = +process.argv[2] || 8, T = +process.argv[3] || 300; const R = [];
for (let k = 0; k < n; k++) { const w = fresh(); let d = [0, 0], o = [0, -3], b = 0; while (w.t < T && !w.won) { if (Math.random() < 1 / 60) { const l = w.lamps.find((l) => !l.got) || w.lamps[2], a = Math.random() < .6 ? Math.atan2(l.y - w.me.y, l.x - w.me.x) + (Math.random() - .5) * 2 : Math.random() * 6.3; d = Math.random() < .3 ? [0, 0] : [Math.cos(a), Math.sin(a)]; } if (Math.random() < 1 / 60) { const a = Math.random() * 6.3, r = Math.random() * 7; o = [Math.cos(a) * r, Math.sin(a) * r]; b = Math.random() * 3 | 0; } w.ring.x = w.me.x + o[0]; w.ring.y = w.me.y + o[1]; w.ring.on = b; S.step(w, 1 / 60, d); } R.push(w.lamps.map((l) => l.got ? Math.round(l.litAt || 0) : '×').slice(1).join('/')); }
console.log(R.join('  '));
