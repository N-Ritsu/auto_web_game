// 短い効果音。音の素材は使わず、その場で計算して鳴らす（BGMはない）。最初に押すまでは鳴らない。左下のボタンで消せる
//   const A = createSound(); A.hold({ freeze, melt, water, fire })（0〜1、毎コマ） / A.hit('lit') など1回だけの音
const KEY = 'terra-mute', file = (p) => new URL(p, import.meta.url).href;
// 1回だけの音の作り方。ac：音の計算機、out：出口、t：始まる時刻、noise：雑音の素
const bell = (ac, out, t, f, v, len = 2.2) => { for (const [k, a, d] of [[1, 1, 1], [2.01, .42, .7], [3.02, .20, .45], [5.4, .09, .22]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + len * d); o.connect(g).connect(out); o.start(t); o.stop(t + len * d + .05); } };
const puff = (ac, out, t, noise, { type = 'bandpass', f0, f1 = f0, q = .8, v, len, at = .01 }) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + len + .05); };
const drum = (ac, out, t, f, v, len = .5) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); };
export const HITS = {
  lit: (a, o, t, n) => { puff(a, o, t, n, { f0: 300, f1: 1400, v: .16, len: .6, at: .12 }); [392, 587.3, 784].forEach((f, k) => bell(a, o, t + .10 + k * .13, f, .10)); },   // 灯籠・里に火がともる
  gain: (a, o, t) => [523.3, 659.3, 784, 1046.5].forEach((f, k) => bell(a, o, t + k * .09, f, .075, 1.6)),                                                      // 力を得る
  crack: (a, o, t, n) => { for (let k = 0; k < 4; k++) puff(a, o, t + k * .035 * (1 + Math.random()), n, { f0: 2600 + 2600 * Math.random(), q: 5, v: .75 / (1 + k * .5), len: .06, at: .001 }); }, // 氷が割れる
  ice: (a, o, t) => bell(a, o, t, 1500 + 900 * Math.random(), .028, .5),                                                                                       // 氷が張る時の、小さな鳴り
  drip: (a, o, t) => { const s = a.createOscillator(), g = a.createGain(), f = 700 + 500 * Math.random(); s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 1.9, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.exponentialRampToValueAtTime(.0004, t + .12); s.connect(g).connect(o); s.start(t); s.stop(t + .15); },
  hiss: (a, o, t, n) => puff(a, o, t, n, { type: 'highpass', f0: 4200, f1: 1500, v: .13, len: .55 }),                                                         // 火が水で消える
  big: (a, o, t, n) => { puff(a, o, t, n, { type: 'highpass', f0: 3600, f1: 700, v: .26, len: 1.3 }); drum(a, o, t, 62, .34, .7); [587.3, 784, 987.8].forEach((f, k) => bell(a, o, t + .12 + k * .08, f, .06, 1.4)); }, // まとめて消した
  alarm: (a, o, t) => { drum(a, o, t, 88, .34); drum(a, o, t + .26, 88, .34); drum(a, o, t + .52, 66, .42, .9); },                                              // 火が来る
  year: (a, o, t) => [440, 659.3].forEach((f, k) => bell(a, o, t + k * .2, f, .08)),
  burn: (a, o, t, n) => { puff(a, o, t, n, { type: 'lowpass', f0: 1500, f1: 260, v: .34, len: .9, at: .05 }); drum(a, o, t, 52, .3, .8); },                      // 家が焼ける・流される
  hush: (a, o, t, n) => puff(a, o, t, n, { f0: 900, f1: 220, q: .6, v: .30, len: 1.5, at: .25 }),                                                              // 遠くの水が変わった
  step: (a, o, t, n) => puff(a, o, t, n, { f0: 1500 + 500 * Math.random(), q: .9, v: .11, len: .09, at: .012 }),                                             // 雪を踏む
  pile: (a, o, t, n) => { puff(a, o, t, n, { type: 'lowpass', f0: 500, f1: 180, v: .5, len: .35 }); bell(a, o, t + .04, 1046.5, .035, .8); },                 // 雪をため終えた
};
// 鳴り続ける音：[ふるいの種類, 高さ, 鋭さ, 大きさ]
const LOOPS = { freeze: ['bandpass', 5200, 1.1, .055], melt: ['bandpass', 520, .7, .16], water: ['bandpass', 760, .5, .10], fire: ['lowpass', 420, .6, .13], wind: ['bandpass', 360, 1.6, .20] };
export const makeNoise = (ac) => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
export function createSound() {
  let ac = null, out, noise, mute = false; const L = {}, last = {}; try { mute = localStorage.getItem(KEY) === '1'; } catch {}
  const b = document.createElement('button'); b.id = 'snd'; b.type = 'button'; const face = () => { b.style.backgroundImage = `url(${file(mute ? '../ui/btn_mute.webp' : '../ui/btn_sound.webp')})`; b.setAttribute('aria-label', mute ? '音を出す' : '音を消す'); }; face(); document.getElementById('snd')?.remove(); document.body.append(b);
  b.onpointerdown = (e) => e.stopPropagation(); b.onclick = (e) => { e.stopPropagation(); mute = !mute; try { localStorage.setItem(KEY, mute ? '1' : '0'); } catch {} face(); if (out) out.gain.setTargetAtTime(mute ? 0 : .8, ac.currentTime, .03); b.blur(); };
  const wake = () => { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ac = new C(); } catch { return; } out = ac.createGain(); out.gain.value = mute ? 0 : .8; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out.connect(lim).connect(ac.destination); noise = makeNoise(ac);
    for (const k in LOOPS) { const [type, f, q] = LOOPS[k], s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .9 + .2 * Math.random(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(0, Math.random()); L[k] = g; } };
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true }); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return { get on() { return !!ac && !mute; },
    hit(k, gap = .05) { if (!ac || mute || ac.state !== 'running' || ac.currentTime - (last[k] ?? -9) < gap) return; last[k] = ac.currentTime; HITS[k](ac, out, ac.currentTime + .005, noise); },
    hold(v) { if (!ac || mute) return; for (const k in L) L[k].gain.setTargetAtTime(Math.min(1, v[k] || 0) * LOOPS[k][3], ac.currentTime, .09); if (Math.random() < .10 * (v.freeze || 0)) this.hit('ice'); if (Math.random() < .08 * (v.melt || 0)) this.hit('drip'); if (Math.random() < .10 * (v.fire || 0)) this.hit('spark', .03); } };
}
HITS.spark = (a, o, t, n) => puff(a, o, t, n, { f0: 1800 + 2200 * Math.random(), q: 3, v: .18 + .2 * Math.random(), len: .03, at: .001 }); // 火のはぜる音
