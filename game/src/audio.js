// 短い効果音だけ。音はすべてその場で作る
let ac, out, on = true;
export const setSound = (v) => { on = v; if (out) out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .02); };
export const wake = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(ac.destination); };
const noise = (dur, f, q, v, to = f, at = 0, pow = 2) => { if (!ac) return; const t = ac.currentTime + at, n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** pow; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.value = v; s.connect(l).connect(g).connect(out); s.start(t); };
const tone = (f, dur, v, at = 0, type = 'sine') => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); };
export const play = {
  freeze: () => { for (let i = 0; i < 5; i++) noise(.03 + Math.random() * .03, 3500 + Math.random() * 3000, 9, .5, 6000, i * .035 + Math.random() * .02); tone(2100, .35, .025); },
  thaw: () => noise(.35, 500, 1.2, .22, 1100),
  step: (ice) => ice ? noise(.05, 2600, 2, .1, 1800) : noise(.06, 420, 1.5, .16, 260),
  rush: (near) => { noise(1.1, 380, .7, near ? .5 : .16, 900, 0, 1); if (near) noise(.9, 1500, .8, .2, 2600, .1, 1); },
  splash: () => { noise(.5, 900, .8, .6, 300); noise(.25, 2400, 1, .3, 900, .03); },
  gate: () => { tone(150, .16, .16, 0, 'triangle'); tone(110, .2, .14, .1, 'triangle'); noise(.12, 300, 2, .3, 200, .1); },
  board: () => { noise(.1, 240, 3, .5, 160); tone(130, .15, .1, 0, 'triangle'); },
  snow: () => { [1319, 1760, 2217].forEach((f, i) => tone(f, .9, .06, i * .07)); },
  home: () => { noise(.1, 260, 3, .5, 180); [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.1, .07, .16 + i * .11)); },
  tap: () => noise(.04, 900, 2, .25, 600),
};
