// 画面。DOM は最初に1回だけ作り、あとは変わった文字と状態だけ更新する。
import { PRODUCTS, UPGRADES, IDEAS, KEEPSAKES, TOWNS, TEXT, TOWN_FAVOR, CAT, TIE_BONUS, MILESTONES, LIGHTS, WISH, HOME, FRONT } from './data.js';
import { REGULARS, GUESTBOOK, SHOP_NOTES, ORDER_LINES, REGULAR_THANKS, APPRENTICES, WISHES, NIGHT_LOG } from './story.js';
import * as S from './state.js';
import { formatNumber as fmt, formatCost, formatCount, formatTime } from './format.js';
import { el, setText, setVar, setData, setAttr, replay, pressable, reducedMotion, isPhone, isFlat } from './dom.js';
import { t, getLang } from './i18n.js';
import { createScene, person } from './scene.js';
import { createMap } from './map.js';
import { playFinale } from './finale.js';
import { GIFT, GIFTS } from './gifts.js';
import { openWrap, createGiftBook } from './wrap.js';

const defOf = (id) => S.productDef(id);
const nameOf = (id) => t(defOf(id).name);
const rateText = (n) => (n > 0 && n < 0.1 ? n.toFixed(2) : fmt(n));

function cost(cls) { const n = el('span', 'n'); return { root: el('span', `cost ${cls || ''}`, el('i', 'coin'), n), n }; }
function mark(text, color, cls = '') { const m = el('div', `mark ${cls}`, text); if (color) m.style.setProperty('--c', color); return m; }

export function createUI(root, app) {
  const { state, sound, settings } = app;
  root.innerHTML = '';
  document.title = t(TEXT.title);
  let alive = true;
  const timers = [];

  // ---- 上の帯 ----
  const townName = el('span', 'town');
  const coins = el('span', 'coins-n'); coins.dataset.testid = 'coins';
  const wallet = el('div', 'wallet', el('i', 'coin big'), coins);
  const rate = el('span', 'rate'); const boost = el('span', 'boost-n');
  const gear = el('button', 'gear', el('i'), el('i'), el('i'));
  gear.dataset.action = 'settings'; gear.setAttribute('aria-label', t(TEXT.settings)); gear.title = t(TEXT.settings);
  gear.addEventListener('click', showSettings);
  const header = el('header', 'top',
    el('div', 'brand', el('h1', null, t(TEXT.title)), townName),
    el('div', 'purse', wallet, el('div', null, rate, boost)), gear);

  // ---- 通り ----
  const scene = createScene(state);
  const hint = el('div', 'hint', t(TEXT.makeHint));
  const notices = el('div', 'notices'); notices.setAttribute('aria-live', 'polite');

  // ---- 猫のボタン ----
  scene.cat.setAttribute('aria-label', t(TEXT.cat)); scene.cat.dataset.action = 'cat';
  scene.cat.addEventListener('click', () => {
    const gift = S.petCat(state);
    if (!gift) return;
    scene.thankCat(); sound.play('cat');
    const icon = mark(t(TEXT.catMark), null, 'small plain');
    if (gift.kind === 'boost') { if (state.stats.petted <= 4) notice(icon, t(TEXT.catBoost, { n: CAT.boost, s: CAT.boostSec })); else float(scene.cat, `×${CAT.boost}`, 'light'); }
    else { if (state.stats.petted === 1) notice(icon, t(TEXT.catCoin, { n: fmt(gift.amount) })); float(scene.cat, `+${fmt(gift.amount)}`, 'light'); }
    render();
  });

  // ---- 特別注文 ----
  const oWho = el('div', 'o-who'); const oName = el('div', 'o-name'); const oLine = el('div', 'o-line');
  const oFill = el('i'); const oCount = el('span', 'o-count'); const oPay = cost('pay');
  const oBtn = el('button', 'btn primary', t(TEXT.orderAccept)); oBtn.dataset.action = 'accept';
  const oTile = mark('', null, 'small');
  const order = el('aside', 'order', oWho,
    el('div', 'o-body', oName, oLine, el('div', 'o-foot', oTile, oPay.root, el('div', 'o-prog', el('div', 'bar', oFill), oCount), oBtn)));
  order.hidden = true;
  // 贈り物の相談（注文と同じ場所に、交代で来る）
  scene.onTalk((voice) => sound.play('talk', voice));
  scene.onWaiting(() => { if (state.gift) askGift(); });
  function askGift() {
    sound.play('tab');
    openWrap(state, { sheet, sound, person: person('var(--guest)'), onDone(r) {
      sound.play(r.fit ? 'order' : 'idea');
      const full = r.isNew && S.giftCount(state) === GIFTS.length;
      scene.lanterns(full ? 45 : r.fit ? 6 : 2);
      if (full) notice(mark(t(TEXT.parcelMark), null, 'small tie'), t(TEXT.giftNotice), t(TEXT.giftFull));
      app.save(); render();
    } });
  }
  oBtn.addEventListener('click', () => { if (state.gift) askGift(); else if (S.acceptOrder(state)) { sound.play('buy'); render(); } });

  // ---- 町の願い ----
  const wTile = el('div', 'w-tile', el('i')); const wEye = el('div', 'eyebrow'); const wLine = el('div', 'w-line'); const wGives = el('div', 'eff');
  const wItems = el('div', 'w-items');
  const wBtn = el('button', 'btn primary'); wBtn.dataset.action = 'wish';
  const wSwitch = el('button', 'switch mini', el('i')); wSwitch.setAttribute('role', 'switch'); wSwitch.dataset.action = 'wish-half'; wSwitch.setAttribute('aria-label', t(TEXT.wishHalf));
  const wHalf = el('label', 'w-half', wSwitch, el('span', null, t(TEXT.wishHalf))); wHalf.title = t(TEXT.wishHalfTip);
  const wish = el('article', 'card wish', wTile, el('div', 'w-body', wEye, wLine, wGives, wItems), el('div', 'w-side', wHalf, wBtn));
  wish.hidden = true;
  let wishKey = ''; let wishBars = [];
  const landmark = (town) => t(WISHES[town].name);
  const lightText = (town) => {
    const base = state.ideas.music ? 3 : 2; const lit = S.isLit(state, 'river') ? 1 : 0;
    return t(LIGHTS[town].desc, { a: base, b: base + 1, lit });
  };
  wSwitch.addEventListener('click', () => { S.toggleWishHalf(state); sound.play('tab'); render(); });
  wBtn.addEventListener('click', () => {
    if (S.acceptWish(state)) { sound.play('order'); replay(wish, 'glow', 1200); render(); return; }
    const town = S.lightUp(state);
    if (!town) return;
    app.save(); hush = true; noticeQueue.length = 0; notices.replaceChildren(); showing = false;
    if (town === HOME) { scene.lightUp(); render(); timers.push(setTimeout(() => playFinale(state, sound, () => { hush = false; pump(); scene.lanterns(60); render(); }), 1800)); return; }
    // 通りが暗くなり、灯りがつくのを見てもらってから、ごほうびを伝える
    sound.play('move'); scene.lightUp(); render();
    timers.push(setTimeout(() => showLit(town), 3400));
  });
  function showLit(town) {
    const ok = el('button', 'btn primary wide', t(TEXT.thanks)); ok.dataset.action = 'lit-close';
    const close = sheet(t(TEXT.wishLit, { name: landmark(town) }), [
      el('p', 'lit-story', t(WISHES[town].lit)),
      el('div', 'lit-gift', el('i', 'm-lamp'), el('span', null, lightText(town))), ok], 'lit');
    ok.addEventListener('click', () => { close(); sound.play('buy'); });
    ok.focus(); hush = false; timers.push(setTimeout(pump, 1200));
  }
  function renderWish() {
    const w = S.wishInfo(state); const def = WISHES[w.town];
    wish.hidden = w.phase === 'none' || w.phase === 'lit';
    if (wish.hidden) { wishKey = ''; return; }
    const extra = w.stage >= 3 && w.phase === 'work'; const lights = S.litTowns(state).length;
    const key = [w.town, w.phase, w.stage, lights, w.phase === 'work' && w.items.map((x) => state.products[x.id].unlocked)].join();
    if (key !== wishKey) {
      const fresh = wishKey === ''; wishKey = key;
      setData(wish, 'phase', w.phase); setData(wish, 'stage', Math.min(3, w.stage));
      const town = townOf(w.town);
      setText(wEye, w.phase === 'work' ? (extra ? town : t(TEXT.wishStep, { name: landmark(w.town), n: w.stage + 1 })) : t(TEXT.wishOf, { town }));
      setText(wLine, w.phase === 'later' ? t(lights ? def.later : def.later0, { n: lights }) : w.phase === 'ask' ? t(def.ask) : w.phase === 'ready' ? t(def.steps[2].done) : t(extra ? TEXT.wishExtra : def.steps[w.stage].name));
      setText(wGives, w.phase === 'ask' ? t(TEXT.wishGives, { x: lightText(w.town) }) : extra ? t(TEXT.wishExtraLine, { p: Math.round(WISH.extraBonus * 100) }) : '');
      wBtn.hidden = !['ask', 'ready'].includes(w.phase); setText(wBtn, t(w.phase === 'ready' ? TEXT.wishLight : TEXT.wishTake));
      wHalf.hidden = w.phase !== 'work';
      wishBars = (w.items || []).map((x) => {
        const p = defOf(x.id); const fill = el('i'); const n = el('span', 'w-n'); const open = state.products[x.id].unlocked;
        const node = el('div', `w-item${open ? '' : ' closed'}`, mark(t(p.mark), p.color, 'tiny'), el('div', null, n, el('div', 'bar', fill)));
        node.style.setProperty('--c', p.color); node.title = open ? t(p.name) : `${t(p.name)}: ${t(TEXT.wishClosed)}`;
        return { node, fill, n };
      });
      wItems.replaceChildren(...wishBars.map((x) => x.node));
      if (!fresh) replay(wish, 'arrive', 700);
    }
    if (w.phase !== 'work') return;
    wSwitch.setAttribute('aria-checked', String(w.half));
    w.items.forEach((x, i) => {
      const b = wishBars[i];
      setText(b.n, x.got >= x.need ? `✓ ${fmt(x.need)}` : `${fmt(Math.floor(x.got))} / ${fmt(x.need)}`);
      setVar(b.fill, '--w', `${((x.got / x.need) * 100).toFixed(1)}%`);
      b.node.classList.toggle('done', x.got >= x.need);
    });
  }
  function stageDone(r) {
    const town = townOf(r.town); const def = WISHES[r.town]; const icon = mark(t(def.mark), null, 'small night');
    if (r.stage > 3) { scene.lanterns(12); sound.play('open'); notice(icon, t(TEXT.wishExtraDone, { town, p: Math.round(WISH.extraBonus * 100) })); return; }
    sound.play('open'); scene.lanterns(6);
    // 3段階目の言葉は、カードに残る
    if (r.stage < 3) notice(icon, t(TEXT.wishDone, { name: landmark(r.town), step: t(def.steps[r.stage - 1].name) }), t(def.steps[r.stage - 1].done));
  }

  // ---- 商品 ----
  const amounts = [1, 10, 'next', 'max']; let amount = 1;
  const amountBtns = amounts.map((a) => {
    const b = el('button', 'seg', a === 'max' ? t(TEXT.max) : a === 'next' ? t(TEXT.toNext) : `×${a}`); b.dataset.amount = a;
    if (a === 'next') b.title = t(TEXT.toNextTip);
    b.addEventListener('click', () => { amount = a; sound.play('tab'); render(); });
    return b;
  });
  // 店先に飾る品（1日1回）
  const fTile = mark('', null, 'tiny'); const fName = el('b');
  const frontBtn = el('button', 'btn front', el('span', 'f-label', t(TEXT.front)), fTile, fName); frontBtn.dataset.action = 'front';
  frontBtn.addEventListener('click', showFront);
  const amountBox = el('div', 'a-box', el('span', 'a-label', t(TEXT.buyAmount)), el('div', 'segs', ...amountBtns));
  const amountBar = el('div', 'amount', frontBtn, amountBox);
  function renderFront() {
    frontBtn.hidden = !S.frontOpen(state);
    if (frontBtn.hidden) return;
    const def = state.front && defOf(state.front);
    fTile.hidden = !def;
    if (def) { setText(fTile, t(def.mark)); setVar(fTile, '--c', def.color); }
    setText(fName, def ? t(def.name) : t(TEXT.frontNone));
    frontBtn.classList.toggle('can', S.canChangeFront(state));
  }
  function showFront() {
    sound.play('tab');
    const can = S.canChangeFront(state);
    const rows = PRODUCTS.filter((d) => state.products[d.id].unlocked).map((d) => {
      const now = state.front === d.id; const made = S.shelfSupplyOf(state, d.id); const want = S.baseDemandOf(state, d.id) / (now ? FRONT.mult : 1);
      const row = el('button', `item pick${now ? ' now' : ''}`, mark(t(d.mark), d.color, 'small'), el('div', 'i-body', el('div', 'row', el('span', 'name', t(d.name)), el('span', 'lv', now ? t(TEXT.frontNow) : '')),
        el('div', 'pair', el('span', null, t(TEXT.made, { n: rateText(made) })), el('span', made > want ? 'eff' : '', `${t(TEXT.wanted, { n: rateText(want) })} → ${rateText(want * FRONT.mult)}`))));
      row.dataset.front = d.id; row.disabled = !can || now;
      row.addEventListener('click', () => { if (!S.setFront(state, d.id)) return; close(); sound.play('open'); scene.lanterns(3); render(); replay(frontBtn, 'bump', 400); });
      return row;
    });
    const done = el('button', 'btn wide', t(TEXT.close)); done.dataset.action = 'front-close';
    const close = sheet(t(TEXT.frontTitle), [el('p', null, t(TEXT.frontBody, { n: FRONT.mult })), can ? null : el('p', 'eff', t(TEXT.frontUsed)), el('div', 'items picks', ...rows), done], 'frontsheet');
    done.addEventListener('click', () => close());
  }
  const howMany = (id) => (amount === 'max' ? Math.max(1, S.maxHire(state, id)) : amount === 'next' ? S.toMilestone(state, id) : amount);
  const list = el('section', 'goods-list');

  const cards = PRODUCTS.map((def, i) => {
    const card = el('article', 'card'); card.dataset.product = def.id; card.style.setProperty('--c', def.color);
    const fill = el('i', 'fill');
    const badge = el('span', 'badge');
    const make = el('button', 'make', fill, el('span', 'letter', t(def.mark)), badge);
    make.dataset.action = 'craft'; make.setAttribute('aria-label', t(TEXT.make, { name: t(def.name) })); make.title = t(TEXT.make, { name: t(def.name) });
    const heart = el('span', 'heart');
    const price = cost('price');
    const stockFill = el('i'); const stock = el('span', 'stock-n');
    const status = el('span', 'status'); const tag = el('span', 'to-town', t(TEXT.wishTag)); tag.title = t(TEXT.wishHalfTip);
    const starN = el('span'); const starFill = el('i');
    const star = el('span', 'star', starN, el('span', 'starbar', starFill));
    const hCost = cost(); const hLabel = el('span', 'h-label'); const hFill = el('i'); const hNote = el('span', 'h-note');
    const hire = el('button', 'btn hire', hLabel, hCost.root, el('span', 'h-bar', hFill)); hire.dataset.action = 'hire';
    card.append(make, el('div', 'info',
      el('div', 'row', el('span', 'name', t(def.name)), heart, price.root),
      el('div', 'row', el('div', 'bar stock', stockFill), stock),
      el('div', 'row', status, tag, star)), hire);
    pressable(make, (held) => doMake(i, held), { every: 130 });
    pressable(hire, () => {
      const n = howMany(def.id);
      const before = S.milestonesReached(state.products[def.id].crafters);
      if (!S.hire(state, def.id, n)) return false;
      const now = state.products[def.id].crafters;
      if (S.milestonesReached(now) > before) {
        sound.play('milestone'); replay(card, 'glow', 1200);
        if (now >= 100) scene.lanterns(3);
        // 文章で知らせるのは、1軒目の、初めてのときと大きな節目だけ（あとは光と音で足りる）
        const total = PRODUCTS.reduce((a, p) => a + S.milestonesReached(state.products[p.id].crafters), 0);
        if (!state.moves && (total === 1 || now >= 50)) notice(mark(t(def.mark), def.color, 'small'), t(TEXT.milestone, { name: t(def.name), n: MILESTONES.filter((m) => now >= m).pop() }));
      } else sound.play('buy');
      replay(badge, 'bump', 260);
      render();
      return typeof amount === 'number'; // 「節目まで」「最大」は、押しっぱなしで続けない
    });
    list.append(card);
    return { def, card, make, fill, badge, heart, price, stockFill, stock, status, tag, star, starN, starFill, hire, hLabel, hCost, hFill, hNote, stars: S.starInfo(state, def.id).stars };
  });

  function doMake(i, held) {
    const c = cards[i]; const id = c.def.id;
    if (!state.products[id].unlocked) return false;
    const n = S.craft(state, id);
    if (!n) { if (!held) { replay(c.card, 'nudge', 300); sound.play('no'); } return true; }
    sound.play('make', i);
    replay(c.make, 'press', 160);
    float(c.make, `+${fmt(n)}`);
    render();
    return true;
  }

  // 次の商品
  const nTile = mark('', null, 'ghost'); const nName = el('div', 'name'); const nFill = el('i'); const nCost = cost();
  const nBtn = el('button', 'btn primary', el('span', null, t(TEXT.open)), nCost.root); nBtn.dataset.action = 'unlock';
  const next = el('article', 'card next', nTile, el('div', 'info', el('div', 'eyebrow', t(TEXT.nextUp)), nName, el('div', 'bar', nFill)), nBtn);
  nBtn.addEventListener('click', () => {
    const def = S.nextProduct(state);
    if (!def || !S.unlock(state, def.id)) return;
    sound.play('open');
    const last = !S.nextProduct(state);
    scene.lanterns(last ? 36 : 5);
    render(); scene.update(0, noSales);
    const card = cards.find((c) => c.def === def).card;
    replay(card, 'arrive', 900);
    card.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
  list.append(next); list.prepend(wish);

  // ---- 右のパネル：店づくり ----
  const ups = UPGRADES.map((def) => {
    const lv = el('span', 'lv'); const c = cost();
    const row = el('button', 'item', mark(t(def.mark), null, 'small plain'), el('div', 'i-body', el('div', 'row', el('span', 'name', t(def.name)), lv), el('div', 'desc', t(def.desc))), c.root);
    row.dataset.upgrade = def.id;
    pressable(row, () => { if (!S.buyUpgrade(state, def.id)) return false; sound.play('upgrade'); replay(row, 'bought', 400); render(); return true; }, { every: 180 });
    return { def, row, lv, c };
  });
  const ideaBox = el('div', 'items'); const ideaNote = el('p', 'quiet');
  const ideaRows = new Map();
  const ideaAll = el('button', 'btn small'); ideaAll.dataset.action = 'ideas-all';
  ideaAll.addEventListener('click', () => { if (S.buyIdeas(state)) { sound.play('idea'); render(); } });
  const shopPanel = el('div', 'panel-body',
    el('h2', null, t(TEXT.renovations)), el('div', 'items', ...ups.map((u) => u.row)),
    el('div', 'h-row', el('h2', null, t(TEXT.ideas)), ideaAll), ideaBox, ideaNote);

  function ideaEffect(def) {
    if (def.product) return t(TEXT.effPrice, { name: nameOf(def.product), n: def.mult });
    if (def.hands) return t(TEXT.effHands, { n: Math.round(def.hands * 100) });
    if (def.orderMult) return t(TEXT.effOrder, { n: def.orderMult });
    const ev = S.isLit(state, 'river') ? 3 : 2;
    return t({ lanterns: TEXT.effNight, music: TEXT.effEvening, cellar: TEXT.effShelf }[def.id], { a: ev, b: ev + 1 });
  }
  function renderIdeas() {
    const show = S.visibleIdeas(state).slice(0, 8);
    const ids = new Set(show.map((d) => d.id));
    for (const [id, r] of ideaRows) if (!ids.has(id)) { r.row.remove(); ideaRows.delete(id); }
    show.forEach((def, i) => {
      let r = ideaRows.get(def.id);
      if (!r) {
        const c = cost(); const p = def.product && defOf(def.product);
        const row = el('button', 'item idea', mark(t(p ? p.mark : def.mark), p?.color, `small${p ? '' : ' plain'}`),
          el('div', 'i-body', el('div', 'name', t(def.name)), el('div', 'eff', ideaEffect(def)), el('div', 'note', t(def.note))), c.root);
        row.dataset.idea = def.id;
        setText(c.n, formatCost(def.cost));
        row.addEventListener('click', () => { if (S.buyIdea(state, def.id)) { sound.play('idea'); render(); } });
        r = { row, def }; ideaRows.set(def.id, r);
        replay(row, 'arrive', 700);
      }
      if (ideaBox.children[i] !== r.row) ideaBox.insertBefore(r.row, ideaBox.children[i] || null);
      r.row.disabled = state.coins < def.cost;
    });
    const many = S.affordableIdeas(state).length; ideaAll.hidden = many < 3; setText(ideaAll, t(TEXT.ideasAll, { n: many }));
    const used = IDEAS.filter((d) => state.ideas[d.id]).length;
    setText(ideaNote, show.length ? (used ? t(TEXT.ideasDone, { n: used }) : '') : t(TEXT.ideasEmpty));
  }

  // ---- ゲストブック ----
  const bookSum = el('p', 'quiet'); const bookList = el('div', 'pages');
  const giftBook = createGiftBook(state, sound); let bookPart = 'pages';
  const bookParts = [['pages', TEXT.bookPages], ['gifts', TEXT.giftBook]].map(([id, label]) => {
    const b = el('button', 'seg', t(label)); b.dataset.book = id;
    b.addEventListener('click', () => { bookPart = id; sound.play('tab'); panel.scrollTop = 0; render(); });
    return { id, b };
  });
  const bookSegs = el('div', 'segs wide', ...bookParts.map((x) => x.b));
  const bookPages = el('div', null, bookSum, bookList);
  const bookPanel = el('div', 'panel-body book', bookSegs, bookPages, giftBook.root);
  let bookKey = '';
  const unread = new Set();
  function renderBook() {
    bookSegs.hidden = !S.giftCount(state);
    const gifts = bookPart === 'gifts' && !bookSegs.hidden;
    for (const x of bookParts) x.b.classList.toggle('on', x.id === (gifts ? 'gifts' : 'pages'));
    bookPages.hidden = gifts; giftBook.root.hidden = !gifts;
    if (gifts) { giftBook.update(); return; }
    const key = Object.keys(state.guests).length + ':' + PRODUCTS.filter((p) => state.products[p.id].unlocked).length + ':' + state.moves + ':' + S.guestBonus(state) + ':' + state.nights;
    if (key === bookKey) return;
    bookKey = key;
    const have = Object.keys(state.guests).length;
    setText(bookSum, t(TEXT.bookSum, { a: have, b: GUESTBOOK.length, p: Math.round(S.guestBonus(state) * 100) }));
    const pages = [];
    pages.push(el('h2', null, t(TEXT.bookRegulars)));
    for (const r of REGULARS) {
      const arc = GUESTBOOK.filter((g) => g.by === r.id);
      const got = arc.filter((g) => state.guests[g.id]);
      const open = state.products[r.product].unlocked;
      const known = got.length > 0;
      const token = person(known ? r.color : 'var(--line)', known ? r.initial : '?');
      const head = el('div', 'p-head', token, el('div', null,
        el('div', 'name', known ? t(r.name) : t(TEXT.bookUnknown, { name: nameOf(r.product) })),
        el('div', 'desc', known ? t(r.who) : open ? '' : t(TEXT.bookNotYet))),
      el('div', 'dots', ...arc.map((g) => el('i', state.guests[g.id] ? 'on' : ''))));
      const page = el('article', `page${known ? '' : ' unknown'}`, head);
      page.dataset.guest = r.id;
      if (known) page.append(el('div', 'entries', ...got.map((g) => el('p', unread.has(g.id) ? 'new' : '', t(g.text)))));
      const nextG = arc.find((g) => !state.guests[g.id]);
      if (nextG && open) page.append(el('div', 'p-next', t(TEXT.bookNext, { name: nameOf(r.product), n: nextG.when.stars })));
      if (known || open || pages.filter((p) => p.classList.contains('unknown')).length < 2) pages.push(page);
    }
    pages.push(el('h2', null, t(TEXT.bookOthers)));
    const gotNotes = SHOP_NOTES.filter((n) => state.guests[n.id]);
    for (const n of gotNotes) {
      const body = el('p', unread.has(n.id) ? 'new' : '', t(n.text));
      const page = el('article', 'page slip', body, el('div', 'by', t(n.by)));
      if (n.paw) { const paws = el('div', 'paws'); for (let i = 0; i < n.paw; i++) paws.append(el('i', null, el('b'), el('b'), el('b'))); page.prepend(paws); }
      pages.push(page);
    }
    const left = SHOP_NOTES.length - gotNotes.length;
    if (left) pages.push(el('div', 'blanks', ...Array.from({ length: Math.min(left, 12) }, () => { const b = el('i'); b.title = t(TEXT.bookHidden); return b; })));
    if (state.nights) {
      const last = state.nights >= NIGHT_LOG.length;
      pages.push(el('h2', null, t(TEXT.nightLog)), el('p', 'quiet', t(last ? TEXT.nightEnd : TEXT.nightNext)),
        el('article', 'page log', el('div', 'entries', ...NIGHT_LOG.slice(0, state.nights).map((x) => el('p', null, t(x))))));
    }
    bookList.replaceChildren(...pages);
  }

  // ---- のれん分け ----
  const mGain = el('div', 'gain-n'); const mNext = el('p', 'quiet'); const mFill = el('i');
  const mEye = el('div', 'eyebrow'); const mTown = el('div', 'name'); const mTownNote = el('p', 'note'); const mLoves = el('div', 'eff'); const mWish = el('div', 't-wish');
  let picked = null; // 地図で選んだ町
  const map = createMap(state, (id) => { picked = id; sound.play('tab'); render(); });
  const goal = () => (picked && S.canVisit(state, picked) ? picked : S.nextTown(state));
  const mBtn = el('button', 'btn primary wide', t(TEXT.moveBtn)); mBtn.dataset.action = 'move';
  mBtn.addEventListener('click', confirmMove);
  const mHave = el('span', 'lv');
  const keeps = KEEPSAKES.map((def) => {
    const lv = el('span', 'lv'); const c = el('span', 'tie-cost');
    const row = el('button', 'item', mark(t(def.mark), null, 'small tie'), el('div', 'i-body', el('div', 'row', el('span', 'name', t(def.name)), lv), el('div', 'desc', t(def.desc))), c);
    row.dataset.keepsake = def.id;
    row.addEventListener('click', () => { if (S.buyKeepsake(state, def.id)) { sound.play('idea'); replay(row, 'bought', 400); render(); } });
    return { def, row, lv, c };
  });
  const keepBox = el('div', null, el('div', 'h-row', el('h2', null, t(TEXT.keepsakes)), mHave), el('div', 'items', ...keeps.map((k) => k.row)));
  const mBody = el('div', 'body', el('h2', null, t(TEXT.moveTitle)), el('p', null, t(TEXT.moveBody)));
  const movePanel = el('div', 'panel-body move', map.root,
    el('div', 'townbox', mEye, mTown, mTownNote, mLoves, mWish),
    el('div', 'gain', el('div', 'desc', t(TEXT.tiesNow)), mGain, el('div', 'bar', mFill), mNext),
    mBody, mBtn,
    el('p', 'quiet', t(TEXT.tiesNote, { p: Math.round(TIE_BONUS * 100) })), keepBox);

  const shopList = el('div', 'pages');
  const oldBox = el('div', 'old', el('h2', null, t(TEXT.oldShops)), el('p', 'quiet', t(TEXT.oldNote)), shopList);
  movePanel.append(oldBox);
  let shopKey = '';
  const townOf = (id) => t(TOWNS.find((x) => x.id === id).name);
  function renderShops() {
    oldBox.hidden = !state.shops.length;
    const key = `${state.shops.length}:${S.totalDays(state)}:${S.litTowns(state).length}`;
    if (key === shopKey) return;
    shopKey = key;
    shopList.replaceChildren(...[...state.shops].reverse().map((s) => {
      const got = S.lettersOf(state, s);
      const page = el('article', 'page oldshop', el('div', 'p-head', el('i', 'miniawning'), el('div', null,
        el('div', 'name', townOf(s.town)), el('div', 'desc', t(TEXT.keptBy, { name: t(APPRENTICES[s.town].name), n: S.shopDays(state, s) + 1 })))),
      got.length ? el('div', 'entries', ...got.map((x) => el('p', null, t(x)))) : el('div', 'p-next', t(TEXT.letterSoon)));
      page.dataset.shop = s.town;
      return page;
    }));
  }

  function renderMove() {
    renderShops();
    const gain = S.tiesOnMove(state);
    setText(mGain, fmt(gain));
    const from = S.earnedForTies(gain); const to = S.earnedForTies(gain + 1);
    setText(mNext, t(gain ? TEXT.tiesNext : TEXT.tiesFirst, { n: fmt(Math.max(0, to - state.runEarned)) }));
    setVar(mFill, '--w', `${Math.min(100, ((state.runEarned - from) / (to - from)) * 100).toFixed(1)}%`);
    const show = picked || S.nextTown(state); const town = TOWNS.find((x) => x.id === show);
    map.update(show);
    setText(mEye, t(show === state.town ? TEXT.here : TEXT.goHere));
    setText(mTown, t(town.name)); setText(mTownNote, t(town.note));
    setText(mLoves, !town.fav.length ? t(TEXT.noLoves) : t(TEXT.loves, { list: town.fav.map(nameOf).join(getLang() === 'ja' ? '・' : ', '), n: TOWN_FAVOR }));
    const w = state.wishes[show]; const lit = S.isLit(state, show);
    mWish.hidden = !w && !(S.visited(state, show) && show !== HOME);
    mWish.classList.toggle('lit', lit);
    setText(mWish, lit ? `${lightText(show)}${w.stage > 3 ? `\n${t(TEXT.extraN, { n: w.stage - 3, p: Math.round((w.stage - 3) * WISH.extraBonus * 100) })}` : ''}` : t(TEXT.wishStill, { name: landmark(show) }));
    mBtn.disabled = gain < 1 || show === state.town;
    mBody.hidden = state.moves > 0;
    keepBox.hidden = !state.ties;
    setText(mHave, t(TEXT.tiesHave, { n: S.tiesLeft(state) }));
    for (const k of keeps) {
      const lv = state.keepsakes[k.def.id]; const full = lv >= k.def.max; const c = S.keepsakeCost(state, k.def.id);
      setText(k.lv, lv ? t(TEXT.level, { n: lv }) : '');
      setText(k.c, full ? '✓' : fmt(c));
      k.row.disabled = full || S.tiesLeft(state) < c;
    }
  }

  function confirmMove() {
    const gain = S.tiesOnMove(state); if (gain < 1) return;
    const to = goal(); const town = TOWNS.find((x) => x.id === to);
    const yes = el('button', 'btn primary', t(TEXT.moveBtn)); yes.dataset.action = 'move-yes';
    const no = el('button', 'btn', t(TEXT.notYet));
    const close = sheet(t(TEXT.moveConfirm, { town: t(town.name) }), [el('p', 'note', t(town.note)), el('p', null, t(TEXT.moveGain, { n: gain })), el('div', 'sheet-actions', no, yes)]);
    no.addEventListener('click', close);
    yes.addEventListener('click', () => {
      close();
      sound.play('move');
      const veil = el('div', 'veil', el('div', null, el('div', 'eyebrow', t(TEXT.nextTown)), el('strong', null, t(town.name)), el('p', null, t(town.note))));
      document.body.append(veil);
      setTimeout(() => {
        S.moveTown(state, to); picked = null; amount = 1; scene.clear(); app.save();
        cards.forEach((c) => { c.stars = 0; });
        openTab(state.ties ? 'move' : 'goods'); render();
        keepBox.scrollIntoView({ block: 'start' }); // 着いたら、まず形見の品を選ぶ
      }, 900);
      setTimeout(() => veil.classList.add('out'), 2900);
      setTimeout(() => { veil.remove(); scene.lanterns(state.moves === 1 ? 30 : 14); }, 3500);
    });
  }

  // ---- タブ ----
  const panels = { shop: shopPanel, book: bookPanel, move: movePanel };
  const tabs = ['goods', 'shop', 'book', 'move'].map((id) => {
    const dot = el('i', 'dot');
    const b = el('button', 'tab', t({ goods: TEXT.tabGoods, shop: TEXT.tabShop, book: TEXT.tabBook, move: TEXT.tabMove }[id]), dot);
    b.dataset.tab = id; b.addEventListener('click', () => { sound.play('tab'); openTab(id); render(); });
    return { id, b, dot };
  });
  const panel = el('section', 'panel', shopPanel, bookPanel, movePanel);
  const nav = el('nav', 'tabs', ...tabs.map((x) => x.b));
  let tab = 'goods';
  function openTab(id) {
    if (tab === 'book' && id !== 'book' && unread.size) { unread.clear(); bookKey = ''; }
    tab = id;
    setData(root, 'tab', id);
    const shown = id === 'goods' ? 'shop' : id;
    for (const k in panels) panels[k].hidden = k !== shown;
    for (const x of tabs) { x.b.classList.toggle('on', x.id === id); x.b.classList.toggle('on-wide', x.id === shown); }
    panel.scrollTop = 0; picked = null;
  }

  const left = el('div', 'left', el('div', 'stage', scene.root, scene.pill, scene.cat, hint, order), amountBar, list);
  root.append(header, el('main', 'layout', left, el('div', 'right', panel)), nav, notices);
  openTab('goods');
  root.classList.add('booting'); timers.push(setTimeout(() => root.classList.remove('booting'), 400)); // 開いた瞬間は、通りの高さを動かさない

  // ---- 知らせ（1つずつ、静かに） ----
  const noticeQueue = []; let showing = false;
  function notice(icon, text, sub, onClick) {
    if (noticeQueue.length > 4) noticeQueue.splice(1, 1);
    noticeQueue.push({ icon, text, sub, onClick }); pump();
  }
  let hush = false; // 灯りをつける間は、知らせを出さない
  function pump() {
    if (hush || showing || !noticeQueue.length || !alive) return;
    showing = true;
    const { icon, text, sub, onClick } = noticeQueue.shift();
    const n = el(onClick ? 'button' : 'div', 'notice', icon, el('div', null, el('div', 'n-title', text), sub ? el('div', 'n-sub', sub) : null));
    const bye = () => { if (!n.isConnected || n.classList.contains('out')) return; n.classList.add('out'); setTimeout(() => { if (!n.isConnected) return; n.remove(); showing = false; pump(); }, 260); };
    if (onClick) n.addEventListener('click', () => { onClick(); bye(); });
    notices.append(n);
    timers.push(setTimeout(bye, sub ? 5600 : 2600));
  }
  function wrote(list2) {
    for (const g of list2) {
      unread.add(g.id);
      const r = REGULARS.find((x) => x.id === g.by);
      notice(r ? person(r.color, r.initial) : mark(t(TEXT.bookMark), null, 'small plain'), r ? t(TEXT.wrote, { name: t(r.name) }) : t(TEXT.newPage), t(g.text), () => { openTab('book'); render(); });
    }
    sound.play('letter');
    if (Object.keys(state.guests).length === GUESTBOOK.length) { // 最後の1ページ
      scene.lanterns(60); sound.play('move');
      notice(mark(t(TEXT.bookMark), null, 'small tie'), t(TEXT.bookFull), t(TEXT.bookFullSub));
    }
  }

  // 数字を浮かせる
  function float(target, text, cls = '') {
    if (document.querySelectorAll('.pop').length > 12) return;
    const r = target.getBoundingClientRect();
    const p = el('div', `pop ${cls}`, text);
    p.style.left = `${r.left + r.width / 2 + (Math.random() - 0.5) * 24}px`; p.style.top = `${r.top}px`;
    document.body.append(p);
    setTimeout(() => p.remove(), 700);
  }

  // ---- 重ねて出す画面 ----
  function sheet(title, children, cls = '', locked = false) {
    const d = el('dialog', `sheet ${cls}`, el('h2', null, title), ...children.filter(Boolean));
    document.body.append(d);
    const close = () => { if (!d.isConnected) return; d.close(); d.remove(); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); if (!locked) close(); });
    d.addEventListener('click', (e) => { if (e.target === d && !locked) close(); });
    if (locked) d.addEventListener('close', () => { if (d.isConnected) d.showModal(); }); // Esc を続けて押すと閉じるブラウザがある
    d.showModal();
    return close;
  }
  let unseen = null; // まだ閉じていない「おかえり」。続けて留守にしたら、重ねずに足す
  function showWelcome(out, away) {
    if (unseen?.open()) {
      const was = unseen; was.close();
      for (const id in was.out.sales) out.sales[id] = (out.sales[id] || 0) + was.out.sales[id];
      out.earned += was.out.earned; out.seconds += was.out.seconds; out.wish ||= was.out.wish; out.night ||= was.out.night; away += was.away;
    }
    const top = PRODUCTS.filter((p) => out.sales[p.id]).sort((a, b) => out.sales[b.id] * S.sellPrice(state, b.id) - out.sales[a.id] * S.sellPrice(state, a.id)).slice(0, 3);
    const btn = el('button', 'btn primary wide', t(TEXT.thanks)); btn.dataset.action = 'welcome-close';
    const capped = away > out.seconds + 1;
    const lang = getLang();
    const close = sheet(t(TEXT.welcome), [
      el('p', null, capped ? t(TEXT.welcomeCap, { t: formatTime(out.seconds, lang) }) : t(TEXT.welcomeBody, { t: formatTime(away, lang) })),
      el('div', 'big-earn', el('i', 'coin big'), `+${fmt(out.earned)}`),
      el('div', 'sold-list', ...top.map((p) => el('div', null, mark(t(p.mark), p.color, 'small'), el('span', null, t(p.name)), el('b', null, fmt(out.sales[p.id]))))),
      out.night ? el('div', 'nightlog', el('div', 'eyebrow', t(TEXT.nightN, { n: out.night })), el('p', null, t(NIGHT_LOG[out.night - 1]))) : null,
      out.wish ? el('p', 'note center', t(TEXT.wishAway, { x: t(WISHES[out.wish.town].steps[Math.min(3, out.wish.stage) - 1].done) })) : null,
      btn], 'welcome');
    unseen = { out, away, close, open: () => btn.isConnected };
    btn.addEventListener('click', () => { close(); sound.play('sale'); });
    btn.focus({ preventScroll: true });
  }
  function showResting(reopen) {
    document.querySelectorAll('dialog').forEach((d) => { d.close(); d.remove(); });
    const btn = el('button', 'btn primary wide', t(TEXT.restingOpen)); btn.dataset.action = 'reopen';
    sheet(t(TEXT.resting), [el('p', null, t(TEXT.restingBody)), btn], 'welcome', true);
    btn.addEventListener('click', reopen); btn.focus();
  }
  function showSettings() {
    sound.play('tab');
    const volume = (key, label) => {
      const r = el('input', 'slider'); r.type = 'range'; r.min = 0; r.max = 10; r.step = 1; r.dataset.setting = key; r.setAttribute('aria-label', label);
      r.value = Math.round(settings[key] * 10);
      const draw = () => { r.style.setProperty('--at', `${r.value * 10}%`); r.setAttribute('aria-valuetext', +r.value ? `${r.value * 10}%` : t(TEXT.off)); };
      draw();
      r.addEventListener('input', () => { settings[key] = r.value / 10; draw(); sound.apply(); app.saveSettings(); if (key === 'sound') sound.play('buy'); });
      return el('label', 'set-row', el('span', null, label), r);
    };
    const langs = el('div', 'segs', ...[['en', 'English'], ['ja', '日本語']].map(([id, label]) => {
      const b = el('button', `seg${getLang() === id ? ' on' : ''}`, label); b.dataset.lang = id; b.lang = id;
      b.addEventListener('click', () => { if (getLang() === id) return; settings.lang = id; app.saveSettings(); close(); app.rebuild(); });
      return b;
    }));
    const st = state.stats; const lang = getLang();
    const rec = [[TEXT.r_time, formatTime(st.playSec, lang)], [TEXT.r_days, fmt(S.totalDays(state))], [TEXT.r_earned, fmt(state.totalEarned)], [TEXT.r_best, fmt(st.bestRate)], [TEXT.r_sold, fmt(st.sold)], [TEXT.r_made, fmt(st.made)], [TEXT.r_orders, fmt(st.orders)], [TEXT.r_gifts, fmt(st.gifts)], [TEXT.r_cat, fmt(st.petted)], [TEXT.r_moves, fmt(state.moves)]];
    const move = el('button', 'btn wide backup', t(TEXT.backup)); move.dataset.action = 'backup';
    move.addEventListener('click', () => { close(); showBackup(); });
    const erase = el('button', 'btn text', t(TEXT.erase)); const done = el('button', 'btn primary', t(TEXT.close)); done.dataset.action = 'close';
    const again = S.isLit(state, HOME) ? el('button', 'btn wide again', t(TEXT.finaleAgain)) : null;
    if (again) again.addEventListener('click', () => { close(); playFinale(state, sound); });
    const close = sheet(t(TEXT.settings), [
      volume('sound', t(TEXT.sound)), volume('music', t(TEXT.music)), el('div', 'set-row', el('span', null, t(TEXT.language)), langs),
      el('h3', null, t(TEXT.records)), el('dl', 'records', ...rec.flatMap(([k, v]) => [el('dt', null, t(k)), el('dd', null, v)])), again, move,
      el('div', 'sheet-actions', erase, done)], 'settings');
    done.addEventListener('click', close);
    erase.addEventListener('click', () => {
      close();
      const yes = el('button', 'btn danger', t(TEXT.eraseYes)); yes.dataset.action = 'erase-yes'; const no = el('button', 'btn primary', t(TEXT.cancel));
      const c2 = sheet(t(TEXT.erase), [el('p', null, t(TEXT.eraseAsk)), el('div', 'sheet-actions', yes, no)]);
      no.addEventListener('click', c2); no.focus();
      yes.addEventListener('click', () => { c2(); app.erase(); app.rebuild(); });
    });
    done.focus({ preventScroll: true });
  }

  function showBackup() {
    const box = el('textarea', 'code'); box.rows = 5; box.spellcheck = false; box.value = S.toCode(state); box.setAttribute('aria-label', t(TEXT.backup));
    const bad = el('p', 'bad'); bad.setAttribute('role', 'alert');
    const copy = el('button', 'btn', t(TEXT.backupCopy)); copy.autofocus = true; // 開いただけでスマホの文字入力が出ないように
    const open = el('button', 'btn primary', t(TEXT.backupPaste)); open.dataset.action = 'backup-open';
    const close = sheet(t(TEXT.backup), [el('p', null, t(TEXT.backupBody)), box, bad, el('div', 'sheet-actions', copy, open)]);
    const mine = box.value; open.disabled = true;
    box.addEventListener('focus', () => box.select());
    box.addEventListener('input', () => { setText(bad, ''); open.disabled = !box.value.trim() || box.value === mine; copy.disabled = box.value !== mine; });
    copy.addEventListener('click', async () => {
      box.select();
      let ok = false;
      try { await navigator.clipboard.writeText(mine); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { /* 選んだ状態のまま、手でコピーしてもらう */ } }
      if (ok) { setText(copy, t(TEXT.backupCopied)); sound.play('buy'); }
    });
    open.addEventListener('click', () => {
      const found = S.fromCode(box.value);
      if (!found) { setText(bad, t(TEXT.backupBad)); sound.play('no'); return; }
      close();
      const sum = (s) => t(TEXT.backupSum, { t: formatTime(s.stats.playSec, getLang()), n: fmt(s.totalEarned) });
      const yes = el('button', 'btn primary', t(TEXT.backupYes)); yes.dataset.action = 'backup-yes'; const no = el('button', 'btn', t(TEXT.cancel));
      const c2 = sheet(t(TEXT.backupPaste), [el('p', null, t(TEXT.backupAsk, { a: sum(state), b: sum(found) })), el('div', 'sheet-actions', no, yes)]);
      no.addEventListener('click', c2);
      yes.addEventListener('click', () => { c2(); app.replace(found); app.rebuild(); });
    });
  }

  // ---- 更新 ----
  let orderKey = '';
  function renderOrder() {
    const o = state.order;
    order.hidden = !o && !state.gift;
    setData(root, 'order', order.hidden ? 0 : 1);
    order.classList.toggle('gift', !!state.gift);
    if (order.hidden) { orderKey = ''; return; }
    if (state.gift) {
      if (orderKey === state.gift) return;
      if (orderKey === '') sound.play('bell');
      orderKey = state.gift; order.classList.remove('accepted');
      oWho.replaceChildren(person('var(--guest)'));
      setText(oName, t(TEXT.giftFrom)); setText(oLine, t(GIFT[state.gift].ask)); setText(oBtn, t(TEXT.giftOpen));
      return;
    }
    const key = `${o.product}${o.need}${o.line}`;
    if (key !== orderKey) {
      if (orderKey === '' && !o.accepted) sound.play('bell');
      orderKey = key;
      const r = REGULARS.find((x) => x.id === o.who); const def = defOf(o.product);
      oWho.replaceChildren(person(r.color, r.initial));
      setText(oBtn, t(TEXT.orderAccept));
      setText(oName, t(TEXT.orderFrom, { name: t(r.name) }));
      setText(oLine, t(ORDER_LINES[o.who][o.line], { n: formatCount(o.need) }));
      setText(oTile, t(def.mark)); oTile.style.setProperty('--c', def.color); oFill.style.background = def.color;
    }
    order.classList.toggle('accepted', o.accepted);
    setText(oPay.n, fmt(S.orderReward(state)));
    setText(oCount, t(TEXT.orderProgress, { a: fmt(Math.floor(o.got)), b: fmt(o.need) }));
    setVar(oFill, '--w', `${((o.got / o.need) * 100).toFixed(1)}%`);
  }

  // 通りの高さ：商品が少ないうちは通りを大きく、増えるにつれて商品に場所をゆずる
  let roomKey = '';
  function shareRoom() {
    if (isFlat()) { setVar(root, '--street-h', `${Math.round(Math.max(130, Math.min(200, innerHeight - 226)))}px`); roomKey = ''; return; }
    if (tab !== 'goods' && isPhone()) return;
    const key = [innerWidth, innerHeight, amountBar.hidden, wishKey, ...[...list.children].map((c) => +c.hidden)].join();
    if (key === roomKey) return;
    roomKey = key;
    const seen = [...list.children].filter((c) => !c.hidden); const shown = seen[seen.length - 1];
    if (!shown) return;
    const z = parseFloat(getComputedStyle(list).zoom) || 1; // 大きな画面では、カードを拡大している
    const phone = isPhone(); const base = phone ? 196 : innerHeight <= 640 ? 190 : 236;
    const need = (shown.offsetTop + shown.offsetHeight - seen[0].offsetTop + 10) * z + (phone ? 134 : 22 * z); // スマホは注文の札の分を空けておく
    const room = left.clientHeight - (amountBar.hidden ? 0 : amountBar.getBoundingClientRect().height) - need;
    setVar(root, '--street-h', `${Math.round(Math.max(base, Math.min(room, left.clientHeight * 0.62)))}px`);
  }

  const thanked = {}; // 同じ人が、続けて同じ礼を言わないように
  function pickThanks(who) {
    const own = REGULAR_THANKS[who];
    thanked[who] = ((thanked[who] ?? Math.floor(Math.random() * own.length)) + 1) % own.length;
    return own[thanked[who]];
  }

  function render() {
    if (!alive) return;
    setText(coins, fmt(state.coins));
    setText(rate, t(TEXT.perSec, { n: fmt(S.incomePerSec(state)) }));
    boost.hidden = !(state.boost > 0);
    setText(boost, `×${CAT.boost} · ${formatTime(Math.ceil(state.boost), getLang()).replace(' sec', 's')}`);
    setText(townName, t(S.currentTown(state).name));
    let crew = 0; let canHire = false; let canMake = false;
    for (const c of cards) {
      const id = c.def.id; const p = state.products[id];
      c.card.hidden = !p.unlocked;
      if (!p.unlocked) { c.stars = 0; continue; }
      crew += p.crafters;
      const cap = S.shelfCap(state, id); const st = S.statusOf(state, id);
      const supply = S.supplyOf(state, id); const demand = S.demandOf(state, id);
      setData(c.card, 'status', st);
      setText(c.status, t(TEXT[`st_${st}`])); c.tag.hidden = !S.wishNeeds(state, id);
      const tip = `${t(TEXT.made, { n: rateText(supply) })} / ${t(TEXT.wanted, { n: rateText(demand) })}`;
      setAttr(c.status, 'title', tip);
      setText(c.price.n, fmt(S.sellPrice(state, id)));
      const loved = S.isFavorite(state, id); const today = S.isToday(state, id);
      c.heart.hidden = !loved && !today;
      setText(c.heart, `×${(loved ? TOWN_FAVOR : 1) * (today ? S.dayFavor(state) : 1)}`);
      c.heart.classList.toggle('today', today);
      setAttr(c.heart, 'title', [loved && t(TEXT.favorite, { n: TOWN_FAVOR }), today && t(TEXT.favToday, { n: S.dayFavor(state) })].filter(Boolean).join(' / '));
      setText(c.stock, `${fmt(Math.floor(p.stock))}/${fmt(cap)}`);
      setAttr(c.stock, 'title', t(TEXT.stock, { a: fmt(Math.floor(p.stock)), b: fmt(cap) }));
      setVar(c.stockFill, '--w', `${Math.min(100, (Math.floor(p.stock) / cap) * 100).toFixed(1)}%`);
      // 作りかけの1個（速くなったら満ちたまま）
      c.make.classList.toggle('fast', supply > 3);
      c.make.classList.toggle('stuck', st === 'full');
      const part = orderPart(id, p);
      setVar(c.fill, '--p', supply > 3 ? '1' : supply ? part.toFixed(3) : '0');
      setText(c.badge, String(p.crafters)); c.badge.hidden = !p.crafters;
      const info = S.starInfo(state, id);
      setText(c.starN, `★${info.stars}`);
      setVar(c.starFill, '--w', `${(info.t * 100).toFixed(1)}%`);
      setAttr(c.star, 'title', t(TEXT.fansLabel, { n: info.stars, left: fmt(Math.max(1, info.next - p.fans)) }));
      if (info.stars > c.stars) {
        c.stars = info.stars; replay(c.star, 'bump', 400); sound.play('star');
        const firstEver = !state.moves && PRODUCTS.reduce((a, p) => a + S.starInfo(state, p.id).stars, 0) === 1;
        if (firstEver || (info.stars % 5 === 0 && (!state.moves || info.stars >= 10))) notice(mark(t(c.def.mark), c.def.color, 'small'), t(TEXT.star, { name: t(c.def.name), n: info.stars }));
      } else c.stars = info.stars;
      const n = howMany(id);
      const hc = S.hireCost(state, id, n); const able = state.coins >= hc;
      canHire = canHire || able;
      setText(c.hLabel, n > 1 ? t(TEXT.hireN, { n }) : t(TEXT.hire));
      setText(c.hCost.n, formatCost(hc));
      c.hire.disabled = !able;
      const m = S.nextMilestone(p.crafters); const prev = MILESTONES.filter((x) => x <= p.crafters).pop() || 0;
      setVar(c.hFill, '--w', m ? `${(((p.crafters - prev) / (m - prev)) * 100).toFixed(0)}%` : '100%');
      setAttr(c.hire, 'title', m ? `${t(TEXT.crafters, { n: p.crafters })}. ${t(TEXT.toMilestone, { n: m })}` : t(TEXT.crafters, { n: p.crafters }));
      if (st === 'idle') canMake = true;
    }
    amountBox.hidden = crew < 10 && !state.moves; renderFront();
    amountBar.hidden = amountBox.hidden && frontBtn.hidden;
    amounts.forEach((a, i) => amountBtns[i].classList.toggle('on', a === amount));

    const early = state.runEarned < 25 && !state.moves;
    const nx = S.nextProduct(state);
    // 最初は何も見せず、少し売れたら次の商品をのぞかせる
    next.hidden = !nx || early || (state.runEarned < nx.unlockCost * 0.12 && !state.moves);
    if (nx) {
      setText(nTile, t(nx.mark)); nTile.style.setProperty('--c', nx.color);
      setText(nName, t(nx.name)); setText(nCost.n, formatCost(nx.unlockCost));
      setVar(nFill, '--w', `${Math.min(100, (state.coins / nx.unlockCost) * 100).toFixed(1)}%`);
      setData(next, 'next', nx.id);
      nBtn.disabled = state.coins < nx.unlockCost;
      next.classList.toggle('ready', !nBtn.disabled);
    }
    const first = state.stats.made < 3 && !state.moves && crew === 0;
    hint.hidden = !first; cards[0].make.classList.toggle('call', first && canMake);

    let affordUp = false;
    for (const u of ups) {
      const c = S.upgradeCost(state, u.def.id); const able = state.coins >= c; affordUp = affordUp || able;
      setText(u.lv, state.upgrades[u.def.id] ? t(TEXT.level, { n: state.upgrades[u.def.id] }) : '');
      setText(u.c.n, formatCost(c)); u.row.disabled = !able;
    }
    const wide = !isPhone();
    const shown = tab === 'goods' ? 'shop' : tab;
    if (shown === 'shop' && (wide || tab === 'shop')) renderIdeas();
    if (tab === 'book') renderBook();
    if (tab === 'move') renderMove();

    // 必要になったものから現れる
    root.classList.toggle('early', early);
    const seen = { goods: true, shop: true, book: Object.keys(state.guests).length > 1, move: state.moves > 0 || state.runEarned > S.earnedForTies(1) * 0.02 };
    const alert = {
      goods: ['ask', 'ready'].includes(S.wishInfo(state).phase) || state.gift || (state.order && !state.order.accepted) || canHire || (nx && !nBtn.disabled && !next.hidden),
      shop: affordUp || S.visibleIdeas(state).some((d) => d.cost <= state.coins),
      book: unread.size > 0 || S.newStories(state).length > 0, move: S.tiesOnMove(state) >= 1 && (!state.moves || (S.wishInfo(state).phase === 'lit')), // 灯りがついたら、次の町へ
    };
    for (const x of tabs) { x.b.hidden = !seen[x.id]; x.dot.hidden = !alert[x.id] || x.id === tab; }
    renderOrder(); renderWish(); shareRoom();
    scene.slow();
  }
  function orderPart(id, p) {
    const v = S.orderActiveFor(state, id) ? state.order.got : p.stock;
    return v - Math.floor(v + 1e-9);
  }

  const noSales = { price: () => 0 };
  // 毎フレーム
  function frame(dt, result) {
    const sales = result.sales; sales.price = (id) => S.sellPrice(state, id);
    for (let i = 0; i < cards.length; i++) if (sales[cards[i].def.id]) { sound.play('sale', i % 5); break; }
    if (result.wish) stageDone(result.wish);
    if (result.newDay) {
      const k = S.dayKind(state);
      if (k.fav.length) {
        const have = k.fav.filter((id) => state.products[id].unlocked);
        notice(mark(t(k.mark), null, 'small plain'), t(k.name), t(TEXT.todayFav, { list: (have.length ? have : k.fav).map(nameOf).join(getLang() === 'ja' ? '・' : ', '), n: S.dayFavor(state), note: t(k.note) }));
      }
    }
    if (result.parcel) { // 店を任せて間もないうちは文章で、あとは数字だけ
      if (state.shops.some((s) => S.shopDays(state, s) <= 2)) notice(mark(t(TEXT.parcelMark), null, 'small plain'), t(TEXT.parcel, { n: fmt(result.parcel) }));
      else float(wallet, `+${fmt(result.parcel)}`);
    }
    for (const l of result.letters || []) {
      sound.play('letter');
      notice(mark(t(TEXT.letterMark), null, 'small tie'), t(TEXT.letterFrom, { name: t(APPRENTICES[l.town].name), town: townOf(l.town) }), t(l.text), () => { openTab('move'); render(); });
    }
    for (const id of result.stories || []) {
      sound.play('letter');
      notice(mark(t(TEXT.parcelMark), null, 'small tie'), t(TEXT.giftAfter, { name: t(GIFT[id].name) }), t(GIFT[id].after), () => { openTab('book'); bookPart = 'gifts'; giftBook.show(id); render(); });
    }
    if (result.order) {
      sound.play('order');
      const o = result.order; const r = REGULARS.find((x) => x.id === o.who);
      notice(person(r.color, r.initial), t(TEXT.orderDone, { n: fmt(o.reward) }), t(pickThanks(o.who)));
      replay(wallet, 'bump', 500);
    }
    scene.update(Math.min(dt, 0.1), sales);
  }

  const onKey = (e) => { // 数字キーで作る
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    const i = '1234567890'.indexOf(e.key);
    if (i >= 0 && e.key.length === 1) doMake(i, false);
  };
  addEventListener('keydown', onKey);

  render();
  return {
    render, frame, wrote, showWelcome, showResting, scene,
    destroy() { alive = false; timers.forEach(clearTimeout); removeEventListener('keydown', onKey); document.querySelectorAll('.pop').forEach((n) => n.remove()); },
  };
}
