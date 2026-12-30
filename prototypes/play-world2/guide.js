// 画面に出す言葉。案内は、その操作をし終えるまで出し、次に要るものだけを1つずつ教える
import { at, R, SEA, open } from './sim.js';
export const WHY = { fall: '落ちてくる水が、火を消してしまう', grab: '押し続けると、この火を吸い取る。火は消える', sunk: '水か氷に沈んでいる', far: 'もっと近づく', low: '高くて届かない。もっと高い所から', cold: '体に熱がない', empty: '体に熱がない', flow: '流れが強くて、氷が割れる', sea: '海の氷が薄くて、割れる', old: '古い氷は、まだ溶かせない' };
export const POWER = {
  cold: [, '<b>冷やす力を強くする</b>大きな川の、速い流れも凍る', '<b>冷やす力をさらに強くする</b>海も厚く凍る'],
  warm: [, '<b>温める力を強くする</b>長い年月で青くなった氷も溶ける。湯気で、今より高く上がれる', '<b>温める力をさらに強くする</b>海からも湯気が立つ。湯気で、今より高く上がれる'],
};
const lamp = (w, id) => w.lamps.find((l) => l.id === id), level = (w, x, y) => { const i = at(x, y); return w.G[i] + w.W[i] + w.I[i]; };
export function goal(w) {
  const late = w.t - Math.max(0, ...w.lamps.map((l) => l.litAt || 0));
  if (!lamp(w, 'home').given) return '次：崖の上の灯籠に、火をともす';
  if (!lamp(w, 'view').given) return '次：北の高台の灯籠に、火をともす' + (late > 150 ? '。湖の水は、最初に氷を溶かした口から池へ流れている。そこを凍らせると、湖の水が北の縦穴へ落ちる' : late > 70 ? '。灯籠の手前の縦穴に水をためれば、水面といっしょに上がれる' : '');
  return 'ここまでが、いま遊べる所です';
}
export function guide(w, s) {
  const m = w.me, home = lamp(w, 'home'); s.t = w.t; s.step ??= 0; s.from ??= [m.x, m.y]; if (w.choice) return '';
  if (s.step === 0 && Math.hypot(m.x - s.from[0], m.y - s.from[1]) > 1.2) s.step = 1;
  if (s.step === 1 && w.heat > 9) s.step = 2;
  if (s.step === 2 && level(w, 24, 28) > .9) s.step = 3;
  if (s.step >= 2 && s.step < 4 && m.h > 2.1 && m.y < 27) s.step = 4;
  if (home.given && s.step < 5) { s.step = 5; s.at = w.t; }
  if (s.step === 0) return 'WASD か矢印キーで歩く';
  if (s.step === 1) return 'たき火に輪を合わせ、左ボタンを押し続ける。火の熱を、体にうつせる';
  if (s.step === 2) return w.heat < 1 ? '体の熱がなくなった。たき火の熱を、もう一度うつす' : '崖の上の水路が、氷でふさがっている。氷に輪を合わせ、右ボタンで熱を吐くと、溶けて水が流れ出す';
  if (s.step === 3) return level(w, 26, 28) < 1.42 ? '池に水がたまっていく' : '池の水を、左ボタンで冷やす。氷になって、上を歩ける。冷やした水の熱は、体に入る';
  if (s.step === 4) return w.heat < 6 ? '灯籠には熱が10いる。池の水を左ボタンで冷やすと、熱が体に入る' : '灯籠に輪を合わせ、右ボタンを押し続ける。体の熱が灯籠にうつり、火がともる';
  if (w.t - s.at < 9) return '灯籠のまわりがあたたまった。明るい地面からは熱を吸える。そのかわり、氷は溶けていく';
  if (w.gift && w.t - w.gift.t < 7) return w.gift.kind === 'cold' ? '冷やす力が強くなった。大きな川も凍る' : '温める力が強くなった。青い古い氷も溶け、湯気で高く上がれる';
  return lesson(w, s);
}
// そばに来た時に、使い方を1度だけ教える。使ったら、もう出さない
function lesson(w, s) {
  const m = w.me, dt = Math.min(.1, w.t - (s.lt ?? w.t)), near = w.things.find((t) => !t.gone && Math.hypot(t.x - m.x, t.y - m.y) < 2.2), seen = (s.seen ??= {}), say = (k, text, done) => { seen[k] ??= 0; if (done || seen[k] > 7) return ''; seen[k] += dt; return text; }; s.lt = w.t;
  const i = at(m.x, m.y), wet = open(w, i) > .3; const b = w.block; s.push = b && w.t - b.t < .1 && b.up > R.step ? Math.min(3, (s.push || 0) + dt) : Math.max(0, (s.push || 0) - dt);
  if (w.heat <= .3 && w.A[i] < .4) return '体の熱がなくなった。このまま凍えると、近くのともった灯籠へ戻る';
  if (s.push > .8) return wet ? '泳いだままでは、岸に上がれない。足もとの水を凍らせると、氷に乗れる' : '段が高い。水面が高くなれば、凍らせて歩ける。水の上で熱を吐けば、湯気で少し上がれる';
  return (wet && say('swim', '冷たい水の中では、体の熱がどんどん逃げる。足もとを凍らせれば、氷に乗れる')) || (wet && w.heat > 4 && say('steam', '足もとの水に熱を吐くと、湯気で体が持ち上がる。水が深いほど、高く上がる', w.used.steam > 1)) ||
    (near && say('crate', '木箱は、押すと動く。水に浮き、上に乗れる。熱を吐くと燃えて、大きな熱のもとになる', w.used.burn)) ||
    (w.A[i] < .4 && say('dark', '暗い土地では、体の熱が少しずつ逃げる。そのかわり、作った氷は溶けずに残る')) || '';
}
