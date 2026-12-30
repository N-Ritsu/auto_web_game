// 画面に出す言葉。案内は、その操作をし終えるまで出し、次に要るものだけを1つずつ教える
import { at, stand, R, SEA } from './sim.js';
export const WHY = { sunk: '水が深すぎる', far: 'もっと近づく', low: '高すぎて届かない', cold: '体に熱がない', full: '体が熱でいっぱい。先に吐く', empty: '体に熱がない', flow: '流れが強くて、氷が割れる', sea: '海の氷が薄くて、割れる', old: '古い氷は、まだ溶かせない' };
export const POWER = {
  cold: [, '<b>冷やす力を強くする</b>流れる川や滝が凍る。雪が今の2倍の高さまで積もる', '<b>冷やす力をさらに強くする</b>海が厚く凍る。雪が今より高く積もる'],
  warm: [, '<b>温める力を強くする</b>青い古い氷の壁が溶ける。湯気で高く上がれる', '<b>温める力をさらに強くする</b>海から湯気が立つ。湯気で今より高く上がれる'],
};
export const goal = (w) => w.won ? '大灯台に火がともった' : `海の向こうの大灯台に、火をともす`;
const lamp = (w, id) => w.lamps.find((l) => l.id === id);
export function guide(w, s, look) {
  const m = w.me, home = lamp(w, 'home'), dt = Math.min(.1, w.t - (s.t ?? w.t)); s.t = w.t; s.step ??= 0; s.from ??= [m.x, m.y]; if (w.choice) return '';
  if (s.step === 0 && Math.hypot(m.x - s.from[0], m.y - s.from[1]) > 1.2) s.step = 1;
  if (s.step === 1 && w.heat > 8) s.step = 2;
  if (s.step === 2 && m.h > 1.5) s.step = 3;
  if (home.given && s.step < 4) { s.step = 4; s.at = w.t; }
  if (s.step === 0) return 'WASD か矢印キーで歩く';
  if (s.step === 1) return 'たき火に輪を合わせ、左ボタンを押し続ける。火の熱を、体にうつせる';
  if (s.step === 2) return w.heat > 19.5 ? '体が熱でいっぱいになった。右ボタンで少し吐くと、また冷やせる' : '崖の下の、色の濃い湿った地面を、左ボタンで冷やす。雪が積もり、崖に上がる足場になる';
  if (s.step === 3) return '灯籠に輪を合わせ、右ボタンを押し続ける。体の熱が灯籠にうつり、火がともる';
  if (w.t - s.at < 9) return '灯籠のまわりの地面があたたまった。明るい地面からは、熱を吸える。暗い地面に熱はない';
  return '';
}
