// 試作「熱を運ぶ」の画面。景色は絵の係の heat.js、決まりは sim.js。ここは案内と、熱の量、灯籠がともらない理由だけを受け持つ
import * as S from './sim.js'; import { island } from './map.js'; import { start } from '../../art/terra/heat.js';
const touch = () => !!document.getElementById('mode') || matchMedia('(pointer: coarse)').matches; const $ = (i) => document.getElementById(i), WHY = { sunk: '水が深すぎる', far: 'もっと近づく', low: '高すぎて届かない', cold: '体に熱がない' };
let ptr = [0, 0]; addEventListener('pointermove', (e) => { ptr = [e.clientX, e.clientY]; });
await start({ S, island });
let cur, from, seen, step, stuck, lit, at;
// 案内は、その操作をし終えるまで出す。次に要るものだけを1つずつ
function tip(w) {
  const m = w.me, isle = w.lamps[0], n = w.lamps.filter((l) => l.got && !l.camp).length;
  if (n > lit) { lit = n; at = w.t; }
  if (w.won) return '霧の向こうに、次の島が見えた。R を押すと、もう一度最初から';
  if (at >= 0 && w.t - at < 7) return lit === 1 ? '火がともった。体に持てる熱が、少し増えた。残りは3つ' : '火がともった。体に持てる熱が、また増えた';
  if (step === 0 && Math.hypot(m.x - from[0], m.y - from[1]) > 1.2) step = 1; if (step === 0 && w.heat > 3) step = 1;
  if (step === 1 && w.heat > 10) step = 2;
  if (step === 2 && (isle.got || S.at(m.x, m.y) >= 0 && w.G[S.at(m.x, m.y)] <= S.SEA)) step = 3;
  if (step === 3 && lit) step = 4;
  if (step === 0) return 'WASD か矢印キーで歩く。島にある4つの灯りに、火をともそう';
  if (step === 1) return 'たき火のそばで、マウスの輪を火に合わせ、左ボタンを押し続ける。火の熱を、体にうつせる';
  if (step === 2) return '海に輪を置いて左ボタンを押すと、熱を奪われた海が凍る。右下の小島の灯籠まで、凍った所を歩いて渡る';
  if (step === 3) return Math.hypot(m.x - isle.x, m.y - isle.y) < 5 ? '灯籠に輪を合わせ、右ボタンを押し続ける。体の熱が灯籠にうつり、火がともる' : '右下の小島の灯籠まで、海を凍らせながら歩く。体が熱でいっぱいの時は、右ボタンで吐く';
  const need = S.stand(w, m.x + look[0] * .8, m.y + look[1] * .8) - m.h; stuck = need > S.R.step && need < 6 ? Math.min(160, stuck + 1) : Math.max(0, stuck - 2);
  if (stuck > 60 && lit < 3) return '赤い点の分だけ、段が高い。色の濃い湿った地面に雪を積むか、水に熱を吐いて湯気にすると、上がれる';
  return '';
}
let look = [0, -1]; const frame = () => {
  requestAnimationFrame(frame); const w = window.G.w; if (w !== cur) { cur = w; from = [w.me.x, w.me.y]; step = 0; stuck = 0; lit = 0; at = -1; }
  if (Math.hypot(w.me.vx, w.me.vy) > .4) { const L = Math.hypot(w.me.vx, w.me.vy); look = [w.me.vx / L, w.me.vy / L]; }
  { let s = tip(w); if (touch()) s = s.replace('WASD か矢印キーで歩く', '画面の左下に指を置き、動かすと歩く').replace('マウスの輪を火に合わせ、左ボタンを押し続ける', '「吸う」のまま、火を指で押し続ける').replace('海に輪を置いて左ボタンを押すと', '「吸う」のまま海を押すと').replace('灯籠に輪を合わせ、右ボタンを押し続ける', '右下の丸を「吐く」に替え、灯籠を押し続ける').replace('右ボタンで吐く', '「吐く」に替えて押す').replace('R を押すと、もう一度最初から', ''); if ($('tip').textContent !== s) $('tip').textContent = s; } $('heat').style.width = w.max * 7 + 'px'; $('heat').firstChild.style.width = 100 * w.heat / w.max + '%'; $('heatn').textContent = `体の熱 ${Math.floor(w.heat + .01)} / ${w.max}`;
  const y = $('why'), l = w.aim, s = l && !l.got && !l.camp ? WHY[w.why] || `あと ${Math.ceil(l.need - l.fire)}` : ''; y.hidden = !s; if (s) { y.textContent = s; y.style.left = ptr[0] + 'px'; y.style.top = ptr[1] + 'px'; }
}; frame();
