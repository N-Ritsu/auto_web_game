// 考えずに輪を動かした場合の解ける時間。0.4〜1.6秒ごとに、川か道の近くのでたらめな場所へ動かす
import * as S from '../../game/src/sim.js'; import { LEVELS } from '../../game/src/levels.js';
LEVELS.forEach((l0, i) => { const l = S.prepare(l0), P = [...l.river.flatMap((r) => r.pts), ...l.path.filter((p) => p.pts).flatMap((p) => p.pts)].filter((p) => p[0] > 0 && p[0] < 12 && p[1] > 0 && p[1] < 10), ts = []; let falls = 0;
  for (let k = 0; k < 24; k++) { const w = S.make(l); w.ring.on = true; let next = 0; while (!w.done && w.t < 90) { if (w.t > next) { const q = P[Math.random() * P.length | 0]; w.ring.tx = q[0] + Math.random() - .5; w.ring.ty = q[1] + Math.random() - .5; next = w.t + .4 + Math.random() * 1.2; } S.step(w, 1 / 30); } ts.push(w.done ? w.t : 99); falls += w.falls; }
  ts.sort((a, b) => a - b); console.log(`${i + 1}面 でたらめ：真ん中の人 ${ts[12].toFixed(0)}秒  速い人 ${ts[3].toFixed(0)}秒  90秒で解けない ${ts.filter((t) => t > 90).length}/24  流された 平均${(falls / 24).toFixed(1)}回`); });
