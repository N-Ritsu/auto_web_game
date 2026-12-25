// いろいろな作戦で遊ばせて、結果に差が出るかを見る
import * as S from './sim.js';
const lead = (g) => g.foes.reduce((a, f) => !a || f.x > a.x ? f : a, null);
const basins = [[9, 4], [22, 26], [31, 5]];
export const PLAN = {
  上手: (g) => { // 入口が北なら北の沢の上、西ならくぼ地にため、火が下に来たら放す。大きい火と跳ぶ火は輪で直接おさえる
    const near = g.foes.filter((f) => f.x > 28), hop = g.foes.find((f) => f.k === 2 && f.x > 12); if (hop) { g.ring.x = hop.x + .5; g.ring.y = hop.y; return; }
    const west = g.foes.filter((f) => !f.e && f.x > 4 && f.x < 22).length, dam = g.foes.some((f) => f.x > 15 && f.x < 30 && !f.e);
    if (near.length) { const f = lead(g); g.ring.x = Math.min(43, f.x + 4); g.ring.y = S.valley(g.ring.x); } else if (dam) { g.ring.x = 22; g.ring.y = S.valley(22); } else if (west > 2) { g.ring.x = 20; g.ring.y = S.valley(20); } else { const n = g.wave < 6 && S.coming(g)[0] === 1; [g.ring.x, g.ring.y] = n && g.rest < 9 ? [31, 5] : [9, 4]; } },
  せきだけ: (g) => { g.ring.x = 40 + (g.up.keep && g.t % 9 > 6 ? -9 : 0); g.ring.y = S.valley(g.ring.x); },
  せきと右のくぼ地: (g) => { const p = 24 - g.rest; if (p > 0 && p < 3) { g.ring.x = 31; g.ring.y = 5; } else { g.ring.x = 39; g.ring.y = S.valley(39); } },
  何もしない: (g) => { g.ring.x = 2; g.ring.y = 29; },
  でたらめ: (g) => { if (!g._n || g.t > g._n) { g._n = g.t + 1 + Math.random() * 2; g.ring.x = Math.random() * 47; g.ring.y = Math.random() * 29; } },
  先頭に重ねる: (g) => { const f = lead(g); if (f) { g.ring.x = f.x + 1; g.ring.y = f.y; } },
  村の前で壁: (g) => { g.ring.x = 43; g.ring.y = S.valley(43); },
  谷の途中で壁: (g) => { g.ring.x = 26; g.ring.y = S.valley(26); },
  くぼ地にためて放す: (g) => { const f = lead(g); const b = g._b ??= 0; const at = [12, 22, 33][b]; if (!f || f.x < at - 7) { [g.ring.x, g.ring.y] = basins[b]; g._r = 0; } else { g.ring.x = 44; g.ring.y = 2; if (f.x > at + 8) g._b = (b + 1) % 3; } if (!f) g._b = 0; },
  くぼ地と壁: (g) => { const f = lead(g); if (!f || f.x < 4) { g.ring.x = 9; g.ring.y = 4; } else { g.ring.x = 20; g.ring.y = S.valley(20); } if (f && f.x > 24) { g.ring.x = f.x + 4; g.ring.y = S.valley(f.x + 4); } },
  谷底に雪をためて先頭が来たら放す: (g) => { const f = lead(g); if (!f || f.x < 6) { g.ring.x = 13; g.ring.y = S.valley(13); } else { g.ring.x = 40; g.ring.y = S.valley(40); } },
};
if (process.argv[1].endsWith('bot.mjs')) for (const n in PLAN) { const r = []; for (let s = 1; s <= 4; s++) { const g = S.make(s); let c = 0; while (!g.over && g.t < 260 && c++ < 9000) { if (g.choose) S.pick(g, g.choose[0]); PLAN[n](g); S.step(g, 1 / 30); } r.push(`${g.over || '時間切れ'} 波${g.wave} 倒${g.killed} 村${g.village} 同時${g.best} ${g.t.toFixed(0)}秒`); } console.log(n.padEnd(12, '　'), r.join(' | ')); }

if (process.argv[2] === 'still') { let win = 0, n = 0, out = {}; for (let x = 2; x < 47; x += 5) for (let y = 2; y < 30; y += 4) { const g = S.make(3); g.ring.x = x; g.ring.y = y; while (!g.over && g.t < 260) { if (g.choose) S.pick(g, g.choose[0]); S.step(g, 1 / 30); } n++; if (g.over === 'win') { win++; console.log('動かさず勝てる', x, y); } out[g.wave] = (out[g.wave] || 0) + 1; } console.log('動かさない：勝ち', win, '/', n, '負けた波', out); }
if (process.argv[2] === 'nodam') { // せきを使わない：谷底には輪を置かず、3つのくぼ地だけで戦う
  let best = null; for (let n = 0; n < 60; n++) { let s = n * 77 + 5; const R = S.rng(s), lead0 = 2 + R() * 8, pre = ['crack', 'steam', 'wind', 'second', 'freeze', 'keep'].sort(() => R() - .5), g = S.make(1), B = [[9, 4, 12], [22, 26, 22], [31, 5, 33]]; while (!g.over && g.t < 230) { if (g.choose) S.pick(g, g.choose.sort((a, b) => pre.indexOf(a) - pre.indexOf(b))[0]); const near = B.map((b) => g.foes.filter((f) => f.x > b[2] - lead0 && f.x < b[2] + 1).length), hot = near.indexOf(Math.max(...near)); let to = B.findIndex((b, i) => near[i] === 0 && g.foes.some((f) => f.x < b[2] - lead0)); if (to < 0) to = hot === 0 ? 2 : 0; g.ring.x = B[to][0]; g.ring.y = B[to][1]; if (g.up.crack && near[to]) g.crack = true; S.step(g, 1 / 30); } if (!best || g.village > best[0] || (g.village === best[0] && g.killed > best[2])) best = [g.village, g.over, g.killed, g.wave, lead0.toFixed(1), Object.keys(g.up).join()]; } console.log('せきなし 60通りの最善', best); }
