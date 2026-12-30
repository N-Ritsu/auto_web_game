// 水の様子を調べる： node lv.mjs 秒
import * as S from './sim.js'; import { fresh, wait } from './bot.mjs';
const w = fresh(), L = (x, y) => { const i = S.at(x, y); return (w.G[i] + w.P[i] + w.I[i] + w.W[i]).toFixed(2) + '/' + w.W[i].toFixed(2); }, F = (x0, x1, y) => { let s = 0; for (let x = x0; x <= x1; x++) s += w.fy[S.at(x, y)]; return s.toFixed(1); };
for (let k = 0; k <= +process.argv[2]; k += 10) { console.log(w.t.toFixed(0), '川上', L(70, 4), '分かれ', L(65, 4), '角', L(57, 4), '落', F(56, 58, 6), '滝つぼ', L(57, 9), '谷', L(54, 23), '谷へ', F(56, 58, 14), '水路', F(59, 62, 14), '口', F(55, 57, 30), '高台', L(50, 8)); wait(w, 27, 30, 0, 10); }
