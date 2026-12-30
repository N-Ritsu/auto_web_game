// 単純な遊び方と、先を読む遊び方を計算で比べる： node prototypes/play-weather/bot.mjs [年の数]
import * as S from './sim.js'; const years = +process.argv[2] || 5, dt = 1 / 30, { W, H, N, I } = S;
const change = (g) => { let cut = 0, up = 0, mx = 0; for (let i = 0; i < N; i++) { const d = g.h[i] - g.h0[i]; if (d < -.15) cut++; if (d > .15) up++; mx = Math.min(mx, d); } return `削れた升${cut} 積もった升${up} 最深${(-mx).toFixed(1)}`; };
export const bots = {
  何もしない: () => (g) => { g.ring.x = 2; g.ring.y = 32; },
  里の前に置きっぱなし: () => (g) => { g.ring.x = 44; g.ring.y = 18; },
  '同じ池で、ためて流す': () => { let c = 0; return (g) => { g.ring.x = 12; g.ring.y = 9; c = (c + dt) % 7; g.ring.sun = c > 6 ? 1 : 0; }; },
  '谷底で、ためて流す': () => { let c = 0; return (g) => { g.ring.x = 34; g.ring.y = S.valley(34); c = (c + dt) % 6; g.ring.sun = c > 5 ? 1 : 0; }; },
  でたらめ: (r = S.rng(5)) => { let c = 0, x = 20, y = 15; return (g) => { c -= dt; if (c < 0) { c = 1 + r() * 4; x = r() * W; y = r() * H; g.ring.sun = r() < .25 ? 1 : 0; } g.ring.x += (x - g.ring.x) * .2; g.ring.y += (y - g.ring.y) * .2; }; },
  // 一番近い火を待ち伏せる：通り道の上手に雪をため、近づいたら溶かす
  待ち伏せ: () => { let st = 0; return (g) => { const f = g.foes.slice().sort((a, b) => g.way[I(Math.round(a.x), Math.round(a.y))] - g.way[I(Math.round(b.x), Math.round(b.y))])[0]; let p = [38, S.valley(38) - 3]; if (f) { let x = Math.round(f.x), y = Math.round(f.y); for (let k = 0; k < 9; k++) { let b = [g.way[I(x, y)], x, y]; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = g.way[I(X, Y)]; if (q < b[0]) b = [q, X, Y]; } [, x, y] = b; } if (!g.lock) g.lock = [x, y - 1.5, g.t]; } if (g.lock) { p = g.lock; const near = g.foes.some((o) => Math.hypot(o.x - p[0], o.y - p[1]) < 5.2); g.ring.sun = near && g.t - p[2] > .5 ? 1 : 0; st = near ? st + dt : st; if (st > 1.2 || g.t - p[2] > 8) { g.lock = null; st = 0; } } else g.ring.sun = 0; g.ring.x += (p[0] - g.ring.x) * .3; g.ring.y += (p[1] - g.ring.y) * .3; }; },
};
if (process.argv[1].endsWith('bot.mjs')) for (const [n, mk] of Object.entries(bots)) { const g = S.make(3), b = mk(); while (g.year <= years && !g.over && g.t < 900) { b(g); S.step(g, dt); } console.log(`${n}：${g.over === 'win' ? '勝ち' : g.over ? `${g.year}年目に負け` : `${years}年を越えた`} 家(土地) ${g.log.map((l) => `${l.homes}(${l.lands})`).join('→')} 最後${g.homes.length} 倒した${g.killed} ${change(g)} ${g.t.toFixed(0)}秒`); }
