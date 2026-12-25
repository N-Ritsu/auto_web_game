// いろいろな作戦で遊ばせて、結果に差が出るかを見る
import * as S from './sim.js';
const lead = (g) => g.foes.reduce((a, f) => !a || f.x > a.x ? f : a, null);
const basins = [[9, 4], [22, 26], [31, 5]];
export const PLAN = {
  何もしない: (g) => { g.ring.x = 2; g.ring.y = 29; },
  でたらめ: (g) => { if (!g._n || g.t > g._n) { g._n = g.t + 1 + Math.random() * 2; g.ring.x = Math.random() * 47; g.ring.y = Math.random() * 29; } },
  先頭に重ねる: (g) => { const f = lead(g); if (f) { g.ring.x = f.x + 1; g.ring.y = f.y; } },
  村の前で壁: (g) => { g.ring.x = 43; g.ring.y = S.valley(43); },
  谷の途中で壁: (g) => { g.ring.x = 26; g.ring.y = S.valley(26); },
  くぼ地にためて放す: (g) => { const f = lead(g); const b = g._b ??= 0; const at = [12, 22, 33][b]; if (!f || f.x < at - 7) { [g.ring.x, g.ring.y] = basins[b]; g._r = 0; } else { g.ring.x = 44; g.ring.y = 2; if (f.x > at + 8) g._b = (b + 1) % 3; } if (!f) g._b = 0; },
  くぼ地と壁: (g) => { const f = lead(g); if (!f || f.x < 4) { g.ring.x = 9; g.ring.y = 4; } else { g.ring.x = 20; g.ring.y = S.valley(20); } if (f && f.x > 24) { g.ring.x = f.x + 4; g.ring.y = S.valley(f.x + 4); } },
  谷底に雪をためて先頭が来たら放す: (g) => { const f = lead(g); if (!f || f.x < 6) { g.ring.x = 13; g.ring.y = S.valley(13); } else { g.ring.x = 40; g.ring.y = S.valley(40); } },
};
if (process.argv[1].endsWith('bot.mjs')) for (const n in PLAN) { const r = []; for (let s = 1; s <= 3; s++) { const g = S.make(s); let c = 0; while (!g.over && g.t < 260 && c++ < 9000) { if (g.choose) S.pick(g, g.choose[0]); PLAN[n](g); S.step(g, 1 / 30); } r.push(`${g.over || '時間切れ'} 波${g.wave} 倒${g.killed} 村${g.village} 同時${g.best} ${g.t.toFixed(0)}秒`); } console.log(n.padEnd(12, '　'), r.join(' | ')); }
