// 音。素材ファイルは使わず、Web Audio で木とオルゴールの間のような音を作る。
// すべてハ長調の五音音階の中で鳴らすので、重なっても濁らない。
const NOTE = [0, 2, 4, 7, 9]; // C D E G A
const freq = (i, base = 261.63) => base * 2 ** ((NOTE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

export function createSound(settings) {
  let ctx = null; let fx; let music; let echo; let timer = 0; let phase = 'morning'; let step = 0; let nextAt = 0;
  const last = {};

  function start() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    build();
    apply();
    schedule();
  }
  function build() {
    const out = ctx.createDynamicsCompressor();
    out.threshold.value = -16; out.ratio.value = 5;
    out.connect(ctx.destination);
    fx = ctx.createGain(); music = ctx.createGain();
    fx.connect(out); music.connect(out);
    // 小さな部屋の響き
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    echo = ctx.createConvolver(); echo.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.22;
    echo.connect(wet); wet.connect(out);
  }
  function apply() {
    if (!ctx) return;
    fx.gain.setTargetAtTime(settings.sound ? 0.9 : 0, ctx.currentTime, 0.03);
    music.gain.setTargetAtTime(settings.music ? 0.55 : 0, ctx.currentTime, 0.4);
  }

  // 1音：はじく音（基音＋倍音＋ごく短い打音）
  function pluck(f, { at = 0, gain = 0.2, decay = 0.5, bright = 0.35, bus = fx, attack = 0.003 } = {}) {
    const t0 = ctx.currentTime + at;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    g.connect(bus); 
    if (bus === fx ? settings.sound : settings.music) g.connect(echo);
    for (const [m, a, d] of [[1, 1, 1], [2.99, bright * 0.5, 0.35], [5.4, bright * 0.22, 0.16]]) {
      if (f * m > 12000) continue;
      const o = ctx.createOscillator(); const og = ctx.createGain();
      o.frequency.value = f * m;
      og.gain.setValueAtTime(a, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * d);
      o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + decay + 0.02);
    }
  }
  function knock({ at = 0, gain = 0.2, f = 180 } = {}) { // 木をこつんと叩く音
    const t0 = ctx.currentTime + at;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.8, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.03);
    g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    o.connect(g); g.connect(fx); o.start(t0); o.stop(t0 + 0.1);
  }

  const PLAY = {
    make: (i = 0) => { knock({ gain: 0.22, f: 170 + i * 14 }); pluck(freq(i, 261.63), { gain: 0.06, decay: 0.2 }); },
    sale: (i = 0) => pluck(freq(i + 5 + Math.floor(Math.random() * 3), 261.63), { gain: 0.07, decay: 0.45 }),
    buy: () => { knock({ gain: 0.18, f: 220 }); pluck(freq(7), { at: 0.03, gain: 0.12, decay: 0.4 }); },
    upgrade: () => [5, 7, 9].forEach((n, k) => pluck(freq(n), { at: k * 0.06, gain: 0.12, decay: 0.5 })),
    idea: () => [4, 7, 8, 11].forEach((n, k) => pluck(freq(n), { at: k * 0.075, gain: 0.12, decay: 0.7 })),
    milestone: () => [5, 7, 8, 10, 12].forEach((n, k) => pluck(freq(n), { at: k * 0.085, gain: 0.13, decay: 0.8 })),
    star: () => [9, 12].forEach((n, k) => pluck(freq(n), { at: k * 0.1, gain: 0.09, decay: 0.9 })),
    open: () => [0, 4, 5, 7, 9, 12].forEach((n, k) => pluck(freq(n), { at: k * 0.1, gain: 0.14, decay: 1.1 })),
    letter: () => [8, 7, 10].forEach((n, k) => pluck(freq(n), { at: k * 0.16, gain: 0.1, decay: 1.2, bright: 0.2 })),
    bell: () => { pluck(freq(12), { gain: 0.12, decay: 1.3, bright: 0.6 }); pluck(freq(10), { at: 0.22, gain: 0.1, decay: 1.4, bright: 0.6 }); },
    order: () => [5, 8, 7, 10, 12, 15].forEach((n, k) => pluck(freq(n), { at: k * 0.09, gain: 0.13, decay: 1 })),
    move: () => [0, 2, 4, 5, 7, 9, 10, 12, 14, 15].forEach((n, k) => pluck(freq(n), { at: k * 0.16, gain: 0.13, decay: 1.8 })),
    light: (i = 0) => { pluck(freq(5 + i), { gain: 0.13, decay: 1.8, bright: 0.2 }); pluck(freq(8 + i), { at: 0.14, gain: 0.09, decay: 2, bright: 0.2 }); },
    cat: () => [12, 14, 17].forEach((n, k) => pluck(freq(n), { at: k * 0.07, gain: 0.08, decay: 0.6, bright: 0.15 })),
    no: () => knock({ gain: 0.16, f: 110 }),
    tab: () => knock({ gain: 0.1, f: 260 }),
  };
  const GAP = { sale: 0.16, make: 0.03, star: 0.4, buy: 0.04, milestone: 0.3 };
  function play(name, arg) {
    if (!ctx || ctx.state !== 'running' || !settings.sound) return;
    const now = ctx.currentTime;
    if (now - (last[name] ?? -9) < (GAP[name] ?? 0.05)) return;
    last[name] = now;
    PLAY[name](arg);
  }

  // ---- 音楽：時間帯でゆっくり変わる、オルゴールの独り言 ----
  // 4小節の和音の上を、気まぐれな旋律が歩く。同じ節が少し形を変えて戻ってくる
  const CHORDS = { morning: [[0, 2, 7], [4, 6, 8], [3, 5, 7], [2, 4, 8]], day: [[0, 3, 7], [3, 5, 8], [4, 7, 9], [2, 5, 8]], evening: [[0, 4, 7], [4, 6, 9], [2, 5, 7], [3, 5, 8]], night: [[-1, 2, 4], [0, 3, 5], [-1, 3, 4], [0, 2, 5]] };
  const MOOD = { morning: { beat: 0.42, dens: 0.5, oct: 5 }, day: { beat: 0.38, dens: 0.56, oct: 5 }, evening: { beat: 0.34, dens: 0.66, oct: 5 }, night: { beat: 0.52, dens: 0.3, oct: 3 } };
  let motif = []; let walk = 5;
  function newMotif() { // 8拍の節
    motif = Array.from({ length: 8 }, (_, i) => {
      walk += Math.floor(Math.random() * 5) - 2;
      walk = Math.max(3, Math.min(9, walk));
      return i % 2 === 0 || Math.random() < 0.5 ? walk : null;
    });
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(schedule, 200);
    if (!ctx || ctx.state !== 'running' || !settings.music) { nextAt = 0; return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
    while (nextAt < ctx.currentTime + 0.6) {
      const mood = MOOD[phase]; const at = nextAt - ctx.currentTime;
      const bar = Math.floor(step / 8) % 4; const beat = step % 8;
      const phrase = Math.floor(step / 32);
      if (step % 64 === 0) newMotif();
      const chord = CHORDS[phase][bar];
      if (beat === 0) chord.forEach((n, k) => pluck(freq(n, 130.81), { at: at + k * 0.05, gain: 0.075, decay: 2.8, bright: 0.12, bus: music, attack: 0.012 }));
      if (beat === 4) pluck(freq(chord[1], 130.81), { at, gain: 0.05, decay: 2, bright: 0.12, bus: music, attack: 0.01 });
      const rest = phrase % 3 === 2 && bar % 2 === 1; // ときどき黙る
      if (motif[beat] != null && !rest && Math.random() < mood.dens + (beat === 0 ? 0.25 : 0)) {
        const n = motif[beat] + (bar === 3 && beat > 4 ? -1 : 0);
        pluck(freq(n + mood.oct - 5), { at: at + Math.random() * 0.015, gain: 0.06 + (beat % 4 === 0 ? 0.02 : 0), decay: 1.5, bright: 0.3, bus: music });
      }
      nextAt += mood.beat; step += 1;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, start, { capture: true });
  return { play, apply, setPhase: (p) => { phase = p; }, get ready() { return ctx?.state === 'running'; } };
}
