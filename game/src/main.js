import * as S from './sim.js';
import { LEVELS } from './levels.js';
import { TEXT } from './text.js';
import { play, wake, setSound } from './audio.js';

const $ = (id) => document.getElementById(id), cv = $('view'), q = new URLSearchParams(location.search);
const KEY = 'winter-ring-1';
const save = { done: {}, snow: {}, clean: {}, sound: true, lang: (navigator.language || 'ja').startsWith('ja') ? 'ja' : 'en', last: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 保存できない環境でも遊べる */ }
let opening = true, told = 0; // 題字は、開いてから最初に輪を動かすまで
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 同上 */ } };

let noteT = 0, lastPointer = null, busy = false, acc = 0, after = 0, scene, w, L = 0, cleared = 0, seen = {}, idle = 0, touched = false, hinting = 0, demo = 0, paused = false, manual = false, stuck = 0;
const T = () => TEXT[save.lang];

// 日本語を文節の切れ目（|）でだけ折り返す
function write(id, text) { const e = $(id), ja = save.lang === 'ja'; e.replaceChildren(...text.split('|').flatMap((v, i) => i ? [document.createElement('wbr'), v] : [v])); e.style.wordBreak = ja ? 'keep-all' : ''; e.style.overflowWrap = ja ? 'anywhere' : ''; }
async function makeScene() {
  if (!q.has('plain')) try { const m = await import('../art/scene.js'); return await m.createScene(cv, LEVELS.map(S.prepare)); } catch (e) { if (q.has('debug')) console.warn('絵なしで表示', e); }
  return (await import('./scene-plain.js')).createScene(cv);
}
let loading = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function load(i) {
  const me = ++loading, first = !w, n = Math.max(0, Math.min(LEVELS.length - 1, i)), change = !first && n !== L; $('clear').hidden = $('shelf').hidden = true; $('btn-hint').hidden = true;
  if (change && !manual) { cv.style.transition = 'opacity .22s'; cv.style.opacity = 0; await wait(220); if (me !== loading) return; }
  const v = S.make(LEVELS[n]), r0 = v.lv.ring0 || [1.6, 8.5]; if (!change && !first && lastPointer) r0.splice(0, 2, ...lim(scene.toGround(...lastPointer)));
  Object.assign(v.ring, { x: r0[0], y: r0[1], tx: r0[0], ty: r0[1], on: true });
  if (first || change) { busy = true; await scene.load(n, v); if (me !== loading) return; }
  L = n; w = v; busy = false; told = 0; watch(); cleared = idle = hinting = demo = stuck = acc = 0; touched = false; seen = { cells: false, state: [], gate: [], snow: 0, step: 0 };
  save.last = L; store(); words(); scene.resize(); cv.style.opacity = 1; ahead(L + 1);
}
// 次の庭の絵を先に読んでおく
const ahead = (n) => { if (n < LEVELS.length) for (const k of ['spring', 'winter', 'data_spring']) new Image().src = `art/levels/${String(n + 1).padStart(2, '0')}_${k}.webp`; };
function words() {
  const t = T(); document.documentElement.lang = save.lang; document.title = t.title; if (opening && $('logo')) { $('logo').alt = t.title; const g = $('logo'), f = `art/ui/logo_${save.lang}.webp`; g.onload = () => { g.hidden = !opening; }; g.onerror = () => { g.hidden = true; }; if (!g.src.endsWith(f)) g.src = f; } $('aim').textContent = t.aim(L + 1, LEVELS.length); clearTimeout(noteT); $('tip').dataset.note = ''; tell(); $('btn-hint').textContent = t.hint;
  $('btn-replay').textContent = t.again; $('btn-next').textContent = t.next; $('shelf-title').textContent = t.shelf; $('btn-close').textContent = t.close; $('btn-lang').textContent = save.lang === 'ja' ? 'EN' : '日本語'; $('btn-sound').classList.toggle('off', !save.sound); setSound(save.sound);
}
// 机の花びん。摘んで帰った雪の花が、庭ごとに1本ずつ立つ
function vase(fresh = -1) { const v = $('vase'); if (!v.children.length) LEVELS.forEach((_, i) => { const e = document.createElement('i'); e.dataset.n = i + 1; v.append(e); }); [...v.children].forEach((e, i) => { e.classList.toggle('on', !!save.snow[i]); e.classList.toggle('clean', !!save.clean[i]); e.classList.toggle('new', i === fresh); }); v.dataset.count = LEVELS.filter((_, i) => save.snow[i]).length; }
function finish() {
  save.done[L] = true; const got = w.snow.length > 0 && w.snow.every(Boolean), clean = got && !w.falls, fresh = got && (!save.snow[L] || (clean && !save.clean[L])); if (got) save.snow[L] = true; if (clean) save.clean[L] = true; store(); if (fresh) vase(L); play.home(); const t = T(), last = L === LEVELS.length - 1;
  const all = LEVELS.every((_, i) => save.done[i]); write('clear-title', last && all ? t.all : t.clear); write('clear-snow', w.snow.length ? (w.snow.every(Boolean) ? (w.falls || L === 0 ? t.snowGot : t.snowClean) : t.snowMiss) : ''); $('btn-next').textContent = last ? t.shelf : t.next; $('clear').hidden = false;
}
function shelf() {
  const box = $('shelf-list'); box.replaceChildren(); const open = Math.max(-1, ...Object.keys(save.done).map(Number)) + 1;
  LEVELS.forEach((l, i) => { const b = document.createElement('button'); b.className = 'card' + (save.done[i] ? ' done' : '') + (save.clean[i] ? ' clean' : '') + (save.snow[i] ? ' snow' : save.done[i] ? ' bud' : '') + (i === L ? ' here' : ''); b.dataset.n = i + 1; b.textContent = i + 1; b.disabled = i > open; b.onclick = () => { play.tap(); load(i); }; box.append(b); }); $('shelf').hidden = false;
}

// ---- 操作：マウスは輪がそのまま付いてくる。指は、輪が指で隠れないように、触れた所からのずれを保って動かす
let grab = null;
function lim(p) { return [Math.max(-.2, Math.min(12.2, p[0])), Math.max(-.2, Math.min(10.2, p[1]))]; }
const put = (p) => { [w.ring.tx, w.ring.ty] = lim(p); touched = true; if (opening) { opening = false; $('logo').classList.add('gone'); setTimeout(() => { $('logo').hidden = true; }, 900); } idle = 0; };
cv.addEventListener('pointerdown', (e) => { wake(); if (!w || busy) return; const p = scene.toGround(e.clientX, e.clientY); if (e.pointerType === 'mouse') { put(p); return; } cv.setPointerCapture(e.pointerId); const d = [w.ring.tx - p[0], w.ring.ty - p[1]]; grab = Math.hypot(...d) < w.ring.r * 1.25 ? d : [0, -1.5]; put([p[0] + grab[0], p[1] + grab[1]]); });
cv.addEventListener('pointermove', (e) => { lastPointer = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; if (!w || busy) return; const p = scene.toGround(e.clientX, e.clientY); if (e.pointerType === 'mouse') put(p); else if (grab) put([p[0] + grab[0], p[1] + grab[1]]); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { grab = null; });
const on = (id, f) => $(id).addEventListener('click', () => { wake(); play.tap(); f(); });
on('btn-again', () => load(L)); on('btn-replay', () => load(L)); on('btn-next', () => { if (L < LEVELS.length - 1) load(L + 1); else { $('clear').hidden = true; shelf(); } }); on('btn-shelf', shelf); on('btn-close', () => { $('shelf').hidden = true; });
on('btn-sound', () => { save.sound = !save.sound; store(); words(); }); on('btn-lang', () => { save.lang = save.lang === 'ja' ? 'en' : 'ja'; store(); words(); }); on('btn-hint', () => { hinting = 6; $('btn-hint').hidden = true; });
addEventListener('resize', () => scene && scene.resize()); addEventListener('keydown', (e) => { if (e.key === 'r') load(L); });

// ---- 状態の変わり目で音を鳴らす
// 案内は、その出来事が起きてから出す。先に答えを教えない
const EVENTS = {
  start: () => true, bud: () => w.lv.snow.some((q) => Math.hypot(q[0] - w.ring.x, q[1] - w.ring.y) < w.ring.r), bridge: () => w.wither.some((v) => v > .5),
  fast: () => touched && w.cells.some((c) => c.r.fast && Math.hypot(c.x - w.ring.x, c.y - w.ring.y) < w.ring.r * .7), dry: () => w.walkers.some((o) => o.f === 'dry'),
  bush: () => w.walkers.some((o) => o.state === 'wait' && o.p && w.lv.bushes.some((b) => Math.hypot(b[0] - o.p[0], b[1] - o.p[1]) < .8)), ride: () => w.walkers.some((o) => o.state === 'ride'), stuck: () => w.rafts.some((r) => r.stuck), passed: () => w.rafts.some((r) => r.s > 6.2),
  ford: () => w.walkers.some((o) => o.path === w.lv.path2 && o.state === 'wait' && o.p && w.cells.some((c) => c.r.fast && c.wet > .5 && Math.hypot(c.x - o.p[0], c.y - o.p[1]) < 1.6)),
  over: () => w.cells.some((c) => c.r.over && c.wet > .5), gate: () => w.walkers.some((o) => o.state === 'wait' && o.p && w.gates.some((g) => g.open < .6 && Math.hypot(g.at[0] - o.p[0], g.at[1] - o.p[1]) < .8)), shut: () => w.gates.some((g) => g.open < .4),
};
const tell = () => { const v = T().tips[L][told - 1]; write('tip', v ? v[1] : ''); $('tip').hidden = !v; };
function watch() { const list = T().tips[L]; for (let i = list.length; i > told; i--) if (EVENTS[list[i - 1][0]]()) { told = i; if ($('tip').dataset.note !== '1') tell(); break; } if (!told && w.t > 20) { told = 1; tell(); } }
function note(m) { $('tip').hidden = false; $('tip').dataset.note = '1'; write('tip', m); clearTimeout(noteT); noteT = setTimeout(() => { $('tip').dataset.note = ''; tell(); }, 5000); }
function listen() {
  const f = w.cells.some((c) => c.frozen); if (f !== seen.cells) { seen.cells = f; (f ? play.freeze : play.thaw)(); }
  const o = w.walkers[0]; w.walkers.forEach((k, i) => { if (k.state !== seen.state[i]) { if (k.state === 'swim') play.splash(); if (k.state === 'ride') play.board(); seen.state[i] = k.state; } });
  if (o.state === 'walk' && (seen.step += 1 / 60) > .27) { seen.step = 0; play.step(o.f === 'ice'); }
  w.gates.forEach((g, i) => { const v = g.open > .5; if (v !== !!seen.gate[i]) { seen.gate[i] = v; play.gate(); } });
  // 止めていた水が動き出すと、水音がする。旅人が川底にいるときは大きく
  const back = w.cells.some((c) => !c.frozen && c.wet > .1 && c.wet < .9 && c.up >= 0 && !w.cells[c.up].frozen && w.cells[c.up].wet > .5); if (back && !seen.back) play.rush(o.f === 'dry'); seen.back = back;
  const n = w.snow.filter(Boolean).length; if (n > seen.snow) play.snow(); if (n < seen.snow) note(T().drop); seen.snow = n;
}
function tick() {
  S.step(w, 1 / 60); listen(); watch(); idle += 1 / 60;
  if (w.done && !cleared) { cleared = w.t; after = 0; }
}
// 触る前は、輪の動かし方を見せる。ヒントを押した後は、置く場所を見せる
function ghost(t) {
  const h = w.lv.hint(w); if (hinting > 0 && h) return [h[0], h[1], .5 + .3 * Math.sin(t * 5)];
  if (!touched && !w.done && w.lv.demo) { const u = (demo % 3.2) / 3.2, k = Math.min(1, u / .55), e = k * k * (3 - 2 * k), a = w.ring, b = w.lv.demo; return [a.x + (b[0] - a.x) * e, a.y + (b[1] - a.y) * e, u < .85 ? .75 : .75 * (1 - (u - .85) / .15), 'hand']; }
  return null;
}
let last = 0, slow = .016, tuned = 3000;
function frame(t) {
  requestAnimationFrame(frame); const real = Math.min(1, (t - last) / 1000), d = Math.min(.1, real); last = t; if (!w || manual || busy) return;
  // 描くのが追いつかない端末では、絵の細かさを少しずつ下げる
  if (!document.hidden) { slow = slow * .97 + d * .03; if (slow > .026 && t - tuned > 2500 && (scene.quality ?? 1) > .5) { scene.quality = (scene.quality ?? 1) - .17; tuned = t; slow = .016; scene.resize(); } }
  demo += d; hinting = Math.max(0, hinting - d); if (!$('shelf').hidden) paused = true; else paused = false;
  if (!paused && !w.done) { acc += d; while (acc > 1 / 60) { tick(); acc -= 1 / 60; } stuck = w.walkers.some((o) => o.state === 'walk') ? Math.max(0, stuck - d * 2) : stuck + d; if (stuck > 14 && !hinting) $('btn-hint').hidden = false; }
  else if (w.done && !paused) { S.step(w, Math.min(d, 1 / 30)); after += real; if (cleared && after > (L === LEVELS.length - 1 ? 4.5 : .7) && $('clear').hidden && $('shelf').hidden) { cleared = 0; finish(); } }
  scene.render(w, t / 1000, ghost(t / 1000));
}
vase(); scene = await makeScene(); scene.resize(); await load(q.has('l') ? +q.get('l') - 1 : Math.min(save.last || 0, LEVELS.length - 1)); requestAnimationFrame(frame);
// 自動で確かめるための入口
window.G = { get w() { return w; }, S, LEVELS, load, get scene() { return scene; }, set manual(v) { manual = v; }, tick, draw: () => scene.render(w, w.t, null) };
