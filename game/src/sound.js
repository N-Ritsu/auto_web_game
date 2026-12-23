// 音。素材ファイルは使わず、Web Audio で木とオルゴールの間のような音を作る。
// すべてハ長調の五音音階の中で鳴らすので、重なっても濁らない。
const NOTE = [0, 2, 4, 7, 9]; // C D E G A
const freq = (i, base = 261.63) => base * 2 ** ((NOTE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

const loud = (v) => Math.max(0, Math.min(1, Number(v) || 0)) ** 1.6; // つまみの位置（0〜1）を、耳の感じ方に合わせる

export function createSound(settings) {
  let ctx = null; let fx; let music; let echo; let timer = 0; let phase = 'morning'; let town = 'lantern'; let step = 0; let nextAt = 0; let resting = false;
  const last = {};

  function start() {
    if (resting) return;
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return; }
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
    fx.gain.setTargetAtTime(0.9 * loud(settings.sound), ctx.currentTime, 0.03);
    music.gain.setTargetAtTime(0.55 * loud(settings.music), ctx.currentTime, 0.4);
  }

  // 1音：はじく音（基音＋倍音＋ごく短い打音）
  function pluck(f, { at = 0, gain = 0.2, decay = 0.5, bright = 0.35, bus = fx, attack = 0.003 } = {}) {
    const t0 = ctx.currentTime + at;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    g.connect(bus);
    const send = ctx.createGain(); send.gain.value = loud(bus === fx ? settings.sound : settings.music);
    if (send.gain.value) { g.connect(send); send.connect(echo); }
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
    // 話し声の代わりの、短い3音。人ごとに高さが違う
    talk: (i = 0) => [0, 1, 2].forEach((k) => pluck(freq(5 + (i % 6) + Math.floor(Math.random() * 3)), { at: k * 0.075, gain: 0.07, decay: 0.13, bright: 0.1 })),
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

  // ---- 音楽：時間帯と町でゆっくり変わる、オルゴールの独り言 ----
  // 4小節の和音の上を、気まぐれな旋律が歩く。同じ節が少し形を変えて戻ってくる
  const CHORDS = { morning: [[0, 2, 7], [4, 6, 8], [3, 5, 7], [2, 4, 8]], day: [[0, 3, 7], [3, 5, 8], [4, 7, 9], [2, 5, 8]], evening: [[0, 4, 7], [4, 6, 9], [2, 5, 7], [3, 5, 8]], night: [[-1, 2, 4], [0, 3, 5], [-1, 3, 4], [0, 2, 5]] };
  const MOOD = { morning: { beat: 0.42, dens: 0.5, oct: 5 }, day: { beat: 0.38, dens: 0.56, oct: 5 }, evening: { beat: 0.34, dens: 0.66, oct: 5 }, night: { beat: 0.52, dens: 0.3, oct: 3 } };
  // 町ごとの癖。len: 1小節の拍（6 は三拍子） / roll: 和音を崩す間隔（拍） / up: 旋律の高さ / root: 和音の高さ / ring: 余韻
  const PLACE = {
    lantern: { len: 8, beat: 1, dens: 1, up: 0, root: 0, ring: 1, bright: 0.3, roll: 0 },
    harbor: { len: 8, beat: 1.08, dens: 0.75, up: 0, root: 1, ring: 1.2, bright: 0.2, roll: 1 }, // 波のように崩す
    maple: { len: 8, beat: 1.18, dens: 0.8, up: -2, root: 0, ring: 1.25, bright: 0.12, roll: 0 }, // 低く、丸く
    river: { len: 6, beat: 0.94, dens: 1.15, up: 0, root: 0, ring: 0.85, bright: 0.34, roll: 0 }, // 三拍子（隣は楽団）
    snow: { len: 8, beat: 1.12, dens: 0.7, up: 5, root: -1, ring: 1.5, bright: 0.45, roll: 0 }, // 高く、まばらに
    hill: { len: 8, beat: 1.35, dens: 0.6, up: 2, root: -1, ring: 1.9, bright: 0.16, roll: 2 }, // ゆっくり、長く
  };
  let motif = []; let walk = 5; let now = PLACE.lantern; let bars = 0;
  function newMotif(leap) { // 1小節ぶんの節
    motif = Array.from({ length: 8 }, (_, i) => {
      walk += Math.floor(Math.random() * 5) - 2 + (leap && Math.random() < 0.3 ? 3 : 0);
      walk = Math.max(3, Math.min(9, walk));
      return i % 2 === 0 || Math.random() < 0.5 ? walk : null;
    });
  }
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(schedule, 200);
    if (!ctx || ctx.state !== 'running' || !(settings.music > 0)) { nextAt = 0; return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
    while (nextAt < ctx.currentTime + 0.6) {
      if (step === 0) { now = PLACE[town] || PLACE.lantern; if (bars % 8 === 0) newMotif(now === PLACE.hill); } // 町が変わるのは小節の頭
      const mood = MOOD[phase]; const at = nextAt - ctx.currentTime; const long = mood.beat * now.beat;
      const bar = bars % 4; const phrase = Math.floor(bars / 4);
      const chord = CHORDS[phase][bar].map((n) => n + now.root);
      const low = (n, delay, gain, decay) => pluck(freq(n, 130.81), { at: at + delay, gain, decay: decay * now.ring, bright: 0.12, bus: music, attack: 0.012 });
      if (now.len === 6) { // ズン・チャッ・チャッ
        if (step === 0) low(chord[0], 0, 0.085, 1.8);
        if (step === 2 || step === 4) { low(chord[1], 0, 0.042, 0.9); low(chord[2], 0.02, 0.042, 0.9); }
      } else {
        if (step === 0) chord.forEach((n, k) => low(n, k * (now.roll ? now.roll * long : 0.05), 0.075, 2.8));
        if (step === 4) low(chord[1], 0, 0.05, 2);
      }
      const rest = phrase % 3 === 2 && bar % 2 === 1; // ときどき黙る
      if (motif[step] != null && !rest && Math.random() < (mood.dens + (step === 0 ? 0.25 : 0)) * now.dens) {
        const n = motif[step] + (bar === 3 && step > 4 ? -1 : 0) + mood.oct - 5 + now.up;
        pluck(freq(n), { at: at + Math.random() * 0.015, gain: (0.06 + (step % 4 === 0 ? 0.02 : 0)) * (now.up > 3 ? 0.7 : 1), decay: 1.5 * now.ring, bright: now.bright, bus: music });
      }
      nextAt += long; step += 1;
      if (step >= now.len) { step = 0; bars += 1; }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || resting) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, start, { capture: true });
  const rest = () => { resting = true; ctx?.suspend().catch(() => {}); };
  return { play, apply, rest, setPlace: (p, x) => { phase = p; town = x; }, get ready() { return ctx?.state === 'running'; } };
}
