// 通りの眺め。店の幅＝取り扱い商品、2階の窓＝職人、歩いている人＝実際の売上。
// 絵は使わず、角丸・色・影だけで組む。人は「丸い体に点の目」。
import { PRODUCTS, DAY_SEC, TEXT, CAT } from './data.js';
import { REGULARS, regularOf } from './story.js';
import { phaseAt, dayNumber, shelfCap, currentTown, orderActiveFor, dayKind, wishInfo, isLit, hasKitten } from './state.js';
import { murmur } from './murmurs.js';
import { formatNumber as fmt } from './format.js';
import { el, setText, setVar, setData, replay, reducedMotion } from './dom.js';
import { t, getLang } from './i18n.js';

const MAX_WALKERS = 14;
const MAX_EXTRA = 14; // 軒に並ぶ灯りの上限（それより先は、地図の数で見せる）
const WORLD_H = 236;
const COATS = ['#e6b98f', '#d9a7a0', '#b7c4a0', '#a9c0c4', '#c4b3cf', '#e2cd9a', '#c9ab91'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function person(color, initial) {
  const p = el('div', 'person', el('div', 'eyes', el('i'), el('i')));
  p.style.setProperty('--coat', color);
  p.style.setProperty('--blink', `${(-Math.random() * 5).toFixed(2)}s`);
  if (initial) { p.classList.add('regular'); p.append(el('b', null, initial)); }
  return p;
}

// 街並み：毎回同じ形になるように、決まった数列で並べる
function skyline(cls, seed, count) {
  const row = el('div', `skyline ${cls}`);
  let a = seed;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < count; i++) {
    const b = el('div', 'house');
    b.style.setProperty('--w', `${38 + Math.floor(rnd() * 5) * 11}px`);
    b.style.setProperty('--h', `${38 + Math.floor(rnd() * 62)}%`);
    b.style.setProperty('--tone', `${Math.floor(rnd() * 16)}%`);
    b.style.setProperty('--late', `${(rnd() * 5).toFixed(1)}s`);
    b.dataset.roof = Math.floor(rnd() * 3);
    row.append(b);
  }
  return row;
}

export const catParts = () => [el('i', 'tail'), el('i', 'body'), el('i', 'head', el('i'), el('i'), el('div', 'eyes', el('i'), el('i')))];

// 町の願いで建つもの（形は style.css の .landmark。町ごとに [data-town] で変わる）
export const landmark = () => el('div', 'landmark', el('i', 'beam'), el('i', 'p3'), el('i', 'p2'), el('i', 'p1'), el('i', 'scaf'), el('i', 'halo'));

export function createScene(state) {
  const root = el('section', 'street');
  root.setAttribute('aria-hidden', 'true');
  for (const p of ['morning', 'day', 'evening', 'night']) root.append(el('div', `sky ${p}`));
  const stars = el('div', 'stars');
  for (let i = 0; i < 34; i++) {
    const s = el('i');
    s.style.left = `${((i * 61.803) % 100).toFixed(1)}%`; s.style.top = `${(((i * i * 7.31 + i * 13.7) % 58) + 2).toFixed(1)}%`;
    s.style.animationDelay = `${(i % 7) * 0.6}s`;
    stars.append(s);
  }
  const orb = el('div', 'orb');
  const weather = el('div', 'weather');
  for (let i = 0; i < 24; i++) {
    const s = el('i');
    s.style.left = `${(i * 41.3) % 100}%`; s.style.animationDelay = `${-(i * 1.37) % 9}s`; s.style.animationDuration = `${7 + (i % 5)}s`;
    weather.append(s);
  }
  const lamps = el('div', 'lamps', el('i'), el('i'), el('i'));
  const upper = el('div', 'upper');
  const inside = el('div', 'inside');
  const extras = el('div', 'extras'); // もう一つの灯り：足した数だけ、軒に小さな灯りが並ぶ
  const shop = el('div', 'shop', el('div', 'roof'), extras, upper, el('div', 'awning'), inside);
  const crowd = el('div', 'crowd');
  const easelTile = el('b'); const easel = el('div', 'easel', easelTile); // 店先に飾った品
  const dayPill = el('div', 'daypill');
  const dayText = el('span', 'daytext');
  const phaseText = el('span', 'phasetext');
  const dayDial = el('i', 'daydial');
  dayPill.append(dayDial, dayText, phaseText);
  const world = el('div', 'world');
  // 町の願いで建つもの。段階ごとに p1〜p3 が建ち、最後に灯りがつく
  const mark = landmark();
  const garland = el('div', 'garland');
  for (let i = 0; i < 26; i++) { const g = el('i'); g.style.left = `${(i + 0.5) * (100 / 26)}%`; g.style.setProperty('--sag', `${(Math.sin((((i + 0.5) / 26) * 4 % 1) * Math.PI) * 27).toFixed(1)}px`); g.style.setProperty('--on', `${(i * 0.09).toFixed(2)}s`); g.style.animationDelay = `${-(i * 0.7) % 4}s`; garland.append(g); }
  // 今日の出来事：雨の筋、縁日の旗、彗星
  const rain = el('div', 'rain');
  for (let i = 0; i < 34; i++) {
    const r = el('i');
    r.style.left = `${((i * 61.803) % 104).toFixed(1)}%`; r.style.animationDelay = `${(-(i * 0.37) % 1).toFixed(2)}s`; r.style.opacity = (0.35 + (i % 4) * 0.15).toFixed(2);
    rain.append(r);
  }
  root.append(stars, el('div', 'comet'), orb, world, el('div', 'flags'), garland, rain);
  const catBtn = el('button', 'cat', ...catParts()); const kitten = el('div', 'kitten', ...catParts()); catBtn.prepend(kitten);
  catBtn.hidden = true;
  world.append(el('div', 'land back'), skyline('far', 7, 26), el('div', 'land front'), skyline('near', 91, 20), weather, mark, el('div', 'ground'), lamps, shop, easel, crowd);

  const spots = PRODUCTS.map((def) => {
    const blob = person(def.color);
    const win = el('div', 'window', blob);
    const cell = el('div', 'cell', win);
    const tile = el('div', 'goods', t(def.mark));
    const pips = el('div', 'pips', el('i'), el('i'), el('i'), el('i'), el('i'));
    const spot = el('div', 'spot', tile, pips);
    for (const n of [cell, spot]) n.style.setProperty('--c', def.color);
    blob.style.animationDelay = `${-Math.random() * 3}s`;
    upper.append(cell); inside.append(spot);
    return { def, cell, win, spot, tile, pips, x: 0, queue: [], pending: 0, popAt: 0, popSum: 0, open: null };
  });

  // ---- 大きさ：高さ WORLD_H の世界を、枠の高さに合わせて拡大・縮小する ----
  let W = 0; let H = 0; let K = 1; let spotW = 0; let shopLeft = 0; let shopW = 0; let openCount = -1; let solo = null; let stood = null; let glideUntil = 0; let zoom = 1; // zoom: 大きな画面での、注文の吹き出しの拡大率（style.css の --z）
  // 大きさは変わったときだけ受け取る（毎コマ測ると、そのたびに並べ直しが起きて重い）
  let boxW = 0; let boxH = 0;
  const measure = () => { boxW = root.clientWidth; boxH = root.clientHeight; };
  if (window.ResizeObserver) new ResizeObserver(measure).observe(root);
  function layout() {
    if (!boxW || !window.ResizeObserver) measure();
    const w = boxW; const h = boxH; if (!w) return;
    const open = spots.filter((s) => state.products[s.def.id].unlocked).length;
    const alone = root.closest('.early') !== null;
    if (w === W && h === H && open === openCount && alone === solo && !state.front === stood) return;
    // 店が動いて見えるのは、品が増えたときだけ。枠の大きさが変わる間は、ついていくだけにする（遅れて画面の外へ飛び出すため）
    const grew = openCount >= 0 && (open !== openCount || alone !== solo || !state.front !== stood);
    if (grew) glideUntil = performance.now() + 900;
    const first = performance.now() > glideUntil;
    W = w; H = h; openCount = open; solo = alone; stood = !state.front;
    K = Math.min(H / WORLD_H, W / 210); // 縦に余ったら、空を広げる
    const vw = W / K;
    setVar(world, 'width', `${vw.toFixed(1)}px`);
    setVar(world, 'transform', `scale(${K.toFixed(4)})`);
    const wide = W > 700; zoom = parseFloat(getComputedStyle(root).getPropertyValue('--z')) || 1;
    const room = wide ? vw - 26 - (330 * zoom) / K : vw - 16 - (state.front ? 38 : 0); // 飾り台の分
    spotW = Math.min(wide ? 66 : 62, Math.floor((room - 16) / open));
    // 日よけの縞が左右対称に終わる幅にそろえる
    shopW = Math.max(108, Math.floor((spotW * open + 16 + 4) / 28 + (wide || open < 3 ? 0.99 : 0)) * 28 - 4);
    shopLeft = alone ? vw / 2 - shopW / 2 : wide ? 26 : 8;
    setVar(root, '--spot', `${spotW}px`);
    setVar(shop, '--shop-w', `${shopW}px`);
    setVar(shop, '--shop-l', `${shopLeft.toFixed(1)}px`);
    setVar(easel, '--easel-x', `${Math.min(shopLeft + shopW + 8, vw - 44).toFixed(1)}px`);
    // 建物は店の右どなり。店が通りいっぱいのとき（スマホ）は、屋根の後ろから上だけ見える（右上は日付の札があるので左へ）
    setVar(world, '--mark-x', `${(wide ? Math.max(shopLeft + shopW + 78, vw * 0.6) : (shopLeft + shopW + 170 < vw ? shopLeft + shopW + 64 : vw * 0.22)).toFixed(0)}px`);
    setVar(root.parentElement, '--hint-x', `${((shopLeft + shopW + 14) * K).toFixed(0)}px`);
    setVar(root.parentElement, '--hint-y', `${(92 * K).toFixed(0)}px`);
    root.classList.toggle('still', first);
    root.classList.toggle('mark-right', !wide && shopLeft + shopW + 170 < vw);
    const pad = (shopW - spotW * open) / 2;
    let i = 0;
    for (const s of spots) {
      const on = state.products[s.def.id].unlocked;
      if (s.open !== on) {
        s.cell.hidden = s.spot.hidden = !on;
        if (on && s.open === false) replay(s.spot, 'arrive', 900);
        s.open = on;
      }
      if (on) s.x = shopLeft + pad + spotW * (i++ + 0.5);
    }
  }
  const right = () => W / K + 24; // 通りの右の外

  // ---- お客さん ----
  const walkers = [];
  function addWalker(spot, mode, gift = false) {
    if (walkers.length >= MAX_WALKERS && mode !== 'order') return null;
    const reg = regularOf(spot.def.id);
    const known = mode !== 'order' && Object.keys(state.guests).some((k) => k.startsWith(reg.id)) && Math.random() < 0.18;
    const who = gift ? person('var(--guest)') : mode === 'order' || known ? person(reg.color, reg.initial) : person(pick(COATS));
    const bag = el('div', 'bag', t(gift ? TEXT.parcelMark : spot.def.mark));
    bag.style.setProperty('--c', gift ? 'var(--berry)' : spot.def.color);
    const node = el('div', 'walker', bag, who);
    const lane = Math.floor(Math.random() * 3);
    node.style.setProperty('--lane', lane);
    node.style.zIndex = 10 + lane;
    crowd.append(node);
    const w = { node, spot, mode, gift, who: !gift && (mode === 'order' || known) ? reg.id : null, hold: 0, voice: known || mode === 'order' ? REGULARS.indexOf(reg) : Math.floor(Math.random() * 10), dir: 1, x: -24, speed: 66 + Math.random() * 52, slot: 0, state: 'in', wait: 0 };
    if (mode !== 'buy' || Math.random() < 0.6) { w.dir = -1; w.x = right(); }
    if (reducedMotion()) w.speed = 4000;
    node.addEventListener('pointerdown', (e) => { if (!e.button) greet(w); });
    walkers.push(w);
    return w;
  }
  function serve(w) { // 商品を受け取って帰る
    w.state = 'got'; w.wait = 0.45;
    w.node.classList.add('happy');
    replay(w.spot.tile, 'hop', 400);
    flushPop(w.spot);
  }
  function flushPop(spot) {
    if (spot.popSum <= 0) return;
    const now = performance.now();
    if (now - spot.popAt < 800 + openCount * 260) return;
    spot.popAt = now;
    const n = el('div', 'earn', `+${fmt(spot.popSum)}`);
    spot.popSum = 0;
    n.style.left = `${spot.x}px`;
    crowd.append(n);
    setTimeout(() => n.remove(), 1100);
  }
  function queueTarget(spot) {
    const p = state.products[spot.def.id];
    if (!p.unlocked || p.stock >= 1 || orderActiveFor(state, spot.def.id)) return 0;
    const cap = openCount <= 1 ? 4 : openCount <= 3 ? 2 : 1;
    return Math.min(cap, Math.floor(p.waiting + 0.001));
  }

  // ---- 通りの人の一言：押すと立ち止まって話す。ときどき、ひとりごとも ----
  const bubble = el('div', 'murmur', el('span')); bubble.hidden = true; root.append(bubble);
  let talker = null; let talkLeft = 0; let quiet = 25; // quiet: 次のひとりごとまでの秒
  function say(w) {
    const line = t(murmur(state, w.who, w.mode === 'queue' && w.state === 'wait' ? 'wait' : w.state === 'got' || w.state === 'out' ? 'got' : ''));
    talker = w; talkLeft = 1.6 + line.length * (getLang() === 'ja' ? 0.09 : 0.045); w.hold = talkLeft; quiet = 38 + Math.random() * 20;
    setText(bubble.firstChild, line); bubble.hidden = false; replay(bubble, 'in', 300);
    placeBubble(true);
  }
  let bubbleW = 0;
  function placeBubble(fresh) {
    if (fresh) { bubble.style.maxWidth = `${Math.min(250, W - 20)}px`; bubbleW = bubble.offsetWidth; }
    const x = talker.x * K; const left = Math.max(8, Math.min(W - bubbleW - 8, x - bubbleW / 2));
    bubble.style.transform = `translate(${left.toFixed(1)}px, ${(-(56 * K + 6)).toFixed(1)}px)`;
    setVar(bubble, '--tip', `${Math.max(12, Math.min(bubbleW - 12, x - left)).toFixed(0)}px`);
  }
  let onWaiting = () => {}; let onTalk = () => {};
  function greet(w) {
    if (w.gift) { onWaiting(); return; } // 贈り物に迷っている人は、相談を開く
    if (w.state === 'out' && (w.x < 0 || w.x > W / K)) return;
    replay(w.node.querySelector('.person'), 'hello', 400); say(w); onTalk(w.voice);
    return true;
  }
  function talk(dt) {
    if (talker) {
      talkLeft -= dt;
      if (talkLeft <= 0 || !talker.node.isConnected) { bubble.hidden = true; talker = null; } else placeBubble();
      return;
    }
    quiet -= dt;
    if (quiet > 0 || state.stats.made < 10) return;
    quiet = 6;
    const seen = state.order || state.gift ? W - 330 * zoom : W; // 注文の吹き出しに隠れない所の人だけ
    const w = walkers.find((v) => !v.gift && v.mode !== 'order' && v.x * K > 50 && v.x * K < (W > 700 ? seen : W) - 50);
    if (w) say(w);
  }

  let orderWalker = null;
  const orderX = () => Math.min(right() - 58, shopLeft + shopW + 66);
  function update(dt, sales) {
    layout();
    for (const s of spots) {
      if (!s.open) continue;
      const sold = sales[s.def.id] || 0;
      if (sold) {
        s.popSum += sold * sales.price(s.def.id);
        s.pending = Math.min(3, s.pending + sold);
      }
      while (s.pending >= 1) {
        const ready = s.queue.find((w) => w.state === 'wait');
        if (ready) { s.queue.splice(s.queue.indexOf(ready), 1); serve(ready); s.pending -= 1; continue; }
        // 並んでいる人がいなければ、これから来る人に渡す
        const coming = walkers.filter((w) => w.spot === s && w.state === 'in').length;
        if (coming < (openCount > 4 ? 1 : 2) && addWalker(s, 'buy')) s.pending -= 1;
        else { s.pending = Math.min(s.pending, 1); break; }
      }
      const target = queueTarget(s);
      if (s.queue.length < target && walkers.length < MAX_WALKERS - 2) {
        const w = addWalker(s, 'queue');
        if (w) s.queue.push(w);
      }
      flushPop(s);
    }
    // 特別注文の人は、店の右どなりで待つ
    const o = state.order || state.gift;
    if (o && !orderWalker) {
      orderWalker = addWalker(spots.find((s) => s.def.id === (o.product || o.split('-')[0])), 'order', !!state.gift);
    } else if (!o && orderWalker) {
      serve(orderWalker); orderWalker = null;
    }

    moveCat(); talk(dt);
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      if (w.hold > 0) { w.hold -= dt; w.node.classList.remove('walking'); continue; } // 立ち止まって話している
      if (w.state === 'in') {
        const slot = w.mode === 'queue' ? w.spot.queue.indexOf(w) : 0;
        const target = w.mode === 'order' ? orderX() : w.spot.x + slot * 26;
        w.x += w.dir * w.speed * dt;
        if ((w.x - target) * w.dir >= 0) { w.x = target; w.state = w.mode === 'buy' ? 'wait1' : 'wait'; if (w.mode === 'buy') serve(w); }
      } else if (w.state === 'wait') {
        const slot = Math.max(0, w.spot.queue.indexOf(w));
        const target = w.mode === 'order' ? orderX() : w.spot.x + slot * 26;
        if (Math.abs(target - w.x) > 1) w.x += Math.sign(target - w.x) * Math.min(80 * dt, Math.abs(target - w.x));
      } else if (w.state === 'got') {
        w.wait -= dt;
        if (w.wait <= 0) { w.state = 'out'; w.speed *= 1.15; }
      } else if (w.state === 'out') {
        w.x += w.dir * w.speed * dt;
        if (w.x < -40 || w.x > right() + 20) { w.node.remove(); walkers.splice(i, 1); continue; }
      }
      w.node.classList.toggle('walking', w.state === 'in' || w.state === 'out');
      w.node.style.transform = `translateX(${w.x.toFixed(1)}px)`;
    }
  }

  // ---- 猫のボタン：左から来て、しばらく座って、右へ去る ----
  let catGone = 0;
  function moveCat() {
    if (catGone) return;
    catBtn.hidden = !(state.cat > 0);
    if (catBtn.hidden) return;
    const past = CAT.stay - state.cat; const seat = W * (W > 700 ? 0.5 : 0.56);
    const walk = 9; const sitting = past > walk && past < CAT.stay - walk;
    const x = past <= walk ? -50 + (seat + 50) * (past / walk) : sitting ? seat : seat + (W + 60 - seat) * ((past - (CAT.stay - walk)) / walk);
    catBtn.classList.toggle('sit', sitting);
    catBtn.style.transform = `translateX(${x.toFixed(1)}px) scale(${K.toFixed(3)})`;
  }
  function thankCat() { // なでられたら、その場で少し喜んでから消える
    catGone = 1;
    catBtn.classList.add('sit', 'glad');
    setTimeout(() => { catBtn.classList.remove('glad'); catGone = 0; catBtn.hidden = true; }, 1500);
  }

  // ---- 節目：通りから灯りが昇る。節目の重さを、数で表す ----
  function lanterns(count) {
    if (reducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const l = el('i', 'lantern');
      l.style.left = `${(3 + (((i * 0.61803) % 1) * 0.5 + Math.random() * 0.5) * 94).toFixed(1)}%`;
      l.style.setProperty('--sway', `${(Math.random() * 60 - 30).toFixed(0)}px`);
      l.style.setProperty('--size', (0.7 + Math.random() * 0.6).toFixed(2));
      l.style.animationDelay = `${(Math.random() * Math.min(4, count * 0.22)).toFixed(2)}s`;
      l.addEventListener('animationend', () => l.remove());
      root.append(l);
    }
  }

  // ---- 町に灯りをつける：通りが一度暗くなり、灯りがともる ----
  function lightUp() {
    root.classList.add('lighting');
    setTimeout(() => lanterns(currentTown(state).id === 'lantern' ? 60 : 26), 1500);
    setTimeout(() => root.classList.remove('lighting'), 3600);
  }

  // ---- ゆっくり変わるもの（1秒に数回） ----
  function slow() {
    const ph = phaseAt(state.clock);
    setData(root, 'phase', ph.id);
    setData(root, 'town', currentTown(state).id);
    kitten.hidden = !hasKitten(state);
    const front = spots.find((s) => s.def.id === state.front);
    easel.hidden = !front;
    if (front) { setText(easelTile, t(front.def.mark)); setVar(easel, '--c', front.def.color); }
    const w = wishInfo(state);
    setData(root, 'built', w.phase === 'later' || w.phase === 'none' || w.phase === 'ask' ? '' : Math.min(3, w.stage));
    root.classList.toggle('lit', isLit(state, w.town));
    const more = Math.min(MAX_EXTRA, Math.max(0, (state.wishes[state.town]?.stage || 0) - 3));
    while (extras.children.length > more) extras.lastChild.remove();
    while (extras.children.length < more) extras.append(el('i'));
    const kind = dayKind(state);
    setData(root, 'day', kind.id);
    root.classList.toggle('boost', state.boost > 0);
    setText(dayText, t(TEXT.dayN, { n: dayNumber(state) }));
    setText(phaseText, kind.fav.length ? `${t(kind.name)}, ${t(ph.name)}`.replace(', ', getLang() === 'ja' ? '・' : ', ') : t(ph.name));
    const day = (state.clock % DAY_SEC) / DAY_SEC;
    setVar(dayDial, '--t', `${(day * 360).toFixed(0)}deg`);
    // 太陽（朝〜夕）と月（夜）が弧を描く
    const night = ph.id === 'night';
    const arc = night ? ph.t : (state.clock % DAY_SEC) / (DAY_SEC - 40);
    setVar(orb, '--x', `${(6 + arc * 88).toFixed(1)}%`);
    setVar(orb, '--y', `${(62 - Math.sin(arc * Math.PI) * 50).toFixed(1)}%`);
    orb.classList.toggle('moon', night);
    for (const s of spots) {
      const p = state.products[s.def.id];
      if (!p.unlocked) continue;
      s.win.classList.toggle('staffed', p.crafters > 0);
      const lv = p.stock < 1 ? 0 : Math.ceil(Math.min(1, p.stock / shelfCap(state, s.def.id)) * 5);
      setData(s.pips, 'n', lv);
    }
  }

  // 画面が隠れている間にたまった分は流さない
  function reset() { for (const s of spots) { s.pending = 0; s.popSum = 0; } }
  function clear() {
    for (const w of walkers) w.node.remove();
    walkers.length = 0; orderWalker = null; talker = null; bubble.hidden = true; openCount = -1; W = 0;
    for (const s of spots) { s.queue.length = 0; s.pending = 0; s.popSum = 0; s.open = null; s.cell.hidden = s.spot.hidden = true; }
  }
  return { onWaiting(fn) { onWaiting = fn; }, onTalk(fn) { onTalk = fn; }, root, pill: dayPill, cat: catBtn, thankCat, lanterns, lightUp, update, slow, reset, clear, spots };
}
export { REGULARS };
