// 画面に出す言葉。案内は、その操作をし終えるまで出し、次に要るものだけを1つずつ教える
import { at, stand, R, SEA } from './sim.js';
export const WHY = { fall: '落ちてくる水が、火を消してしまう', grab: '押し続けると、この火を吸い取る。火は消える', sunk: '水か氷に沈んでいる', far: 'もっと近づく', low: '高くて届かない。もっと高い所から', cold: '体に熱がない', empty: '体に熱がない', flow: '流れが強くて、氷が割れる', sea: '海の氷が薄くて、割れる', old: '古い氷は、まだ溶かせない' };
export const POWER = {
  cold: [, '<b>冷やす力を強くする</b>流れの速い水も凍る。雪を、今の2倍の高さまで積める', '<b>冷やす力をさらに強くする</b>どんなに深い水も、厚く凍る。雪を、今より高く積める'],
  warm: [, '<b>温める力を強くする</b>長い年月で青くなった氷も溶ける。湯気で、今より高く上がれる', '<b>温める力をさらに強くする</b>どんなに深い水からも、湯気が立つ。湯気で、今より高く上がれる'],
};
const lit = (w, id) => w.lamps.find((l) => l.id === id).given;
// いつも画面に出しておく「次にすること」。行き先だけを書き、しばらく進めない時だけ、やり方を足す
export function goal(w) {
  const late = w.t - Math.max(0, ...w.lamps.map((l) => l.litAt || 0)) > 75, how = (a, b) => a + (late ? '。' + b : '');
  if (w.won) { const n = w.lamps.filter((l) => !l.got).length; return n ? `夜が明けた。まだ暗い灯籠が、あと${n}つある` : '夜が明けた。この土地の灯りは、すべてともった'; }
  if (!lit(w, 'home')) return '次：崖の上の灯籠に、火をともす';
  if (!lit(w, 'view')) return how('次：見晴らし台の灯籠に、火をともす', '崖の下の池に熱を吐くと、湯気で上がれる');
  const west = !lit(w, 'west') && w.pow.cold > 1, north = !lit(w, 'north') && w.pow.warm > 1;
  if (west) return how('次：川の上流、滝の下の灯籠に、火をともす', '川を凍らせて谷を上る。滝の上の口を凍らせ続けると、水が止まる');
  if (north) return how('次：青い氷の壁の奥の灯籠に、火をともす', '壁に熱を吐いて溶かす。灯籠の岩へは、まわりの水の湯気で上がれる');
  if (!lit(w, 'cape')) return how('次：東の岬の上の灯籠に、火をともす', '岬の下のくぼ地には、とけた水がたまる。水や氷に熱を吐くと、湯気で上がれる');
  return how('次：海の向こうの大灯台に、火をともす', w.pow.cold > 2 ? '海を冷やすと、歩いて渡れる' : '海に熱を吐くと、湯気で岩から岩へ跳べる。島には、燃やせる木箱がある');
}
const lamp = (w, id) => w.lamps.find((l) => l.id === id);
export function guide(w, s, look) {
  const m = w.me, home = lamp(w, 'home'), dt = Math.min(.1, w.t - (s.t ?? w.t)); s.t = w.t; s.step ??= 0; s.from ??= [m.x, m.y]; if (w.choice) return '';
  if (s.step === 0 && Math.hypot(m.x - s.from[0], m.y - s.from[1]) > 1.2) s.step = 1;
  if (s.step === 1 && w.heat > 8) s.step = 2;
  if (s.step === 2 && m.h > 1.5) s.step = 3;
  if (home.given && s.step < 4) { s.step = 4; s.at = w.t; }
  if (s.step === 0) return 'WASD か矢印キーで歩く';
  if (s.step === 1) return 'たき火に輪を合わせ、左ボタンを押し続ける。火の熱を、体にうつせる';
  if (s.step === 2) return '崖の下の、色の濃い湿った地面を、左ボタンで冷やす。雪が積もり、崖に上がる足場になる。足りなければ、雪に乗ってまた積む';
  if (s.step === 3) return '灯籠に輪を合わせ、右ボタンを押し続ける。体の熱が灯籠にうつり、火がともる';
  if (w.t - s.at < 9) return '灯籠のまわりの地面があたたまった。明るい地面からは、熱を吸える。暗い地面に熱はない';
  if (w.gift && w.t - w.gift.t < 7) return w.gift.kind === 'wide' ? '輪が大きくなった。一度に広く、冷やし、温められる' : w.gift.kind === 'cold' ? (w.pow.cold > 2 ? '冷やす力が、さらに強くなった。海が厚く凍る' : '冷やす力が強くなった。流れる川も凍り、雪が高く積もる') : w.pow.warm > 2 ? '温める力が、さらに強くなった。海からも湯気が立つ' : '温める力が強くなった。青い氷の壁が溶け、湯気で高く上がれる';
  return lesson(w, s, dt);
}
// 物や地形のそばに来た時に、使い方を1度だけ教える。使ったら、もう出さない
function lesson(w, s, dt) {
  const m = w.me, near = (k) => w.things.find((t) => t.kind === k && !t.gone && Math.hypot(t.x - m.x, t.y - m.y) < 2.6), seen = (s.seen ??= {}), say = (k, text, done) => { seen[k] ??= 0; if (done || seen[k] > 6) return ''; seen[k] += dt; return text; };
  const wet = [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some((o) => { const i = at(m.x + o[0], m.y + o[1]); return w.W[i] > .15 || (w.I[i] > .2 && w.G[i] > SEA); });
  const b = w.block; s.push = b && w.t - b.t < .1 && b.up > R.step ? Math.min(3, (s.push || 0) + dt) : Math.max(0, (s.push || 0) - dt);
  if (s.push > .8) return b.up > R.lift[w.pow.warm] + R.step ? 'この段は、いまの力では上がれない高さだ' : b.up > R.snowCap[w.pow.cold] + R.step ? '段が高い。水か氷のある所で熱を吐き、湯気に乗れば上がれる' : '段が高い。湿った地面を冷やして雪を積むか、湯気に乗れば上がれる';
  return (near('crate') && say('crate', '木箱は、押して動かせる。乗れば、段に上がる足場になる。熱を吐くと燃えて、大きな熱のもとになる', w.used.burn)) ||
    (wet && w.heat > 4 && say('steam', '足もとの水や氷に熱を吐くと、湯気が立ち、体が高く持ち上がる', w.used.steam > 1)) ||
    (w.heat <= .3 && w.A[at(m.x, m.y)] < .4 ? '体の熱がなくなった。このまま凍えると、近くのともった灯籠へ戻る' : '') ||
    (w.A[at(m.x, m.y)] < .4 && say('dark', '暗い土地では、体の熱が少しずつ逃げる。そのかわり、作った雪と氷は溶けずに残る')) || '';
}
