// 贈り物の相談の画面（2品を選んで包む）と、包みの手帳（全45組の表）
import { PRODUCTS, TEXT } from './data.js';
import { GIFTS, GIFT, GIFT_SAID, GIFT_BONUS, giftKey } from './gifts.js';
import { productDef, wrapGift, giftCount, hasStory } from './state.js';
import { formatNumber as fmt } from './format.js';
import { el, setText, setData, replay } from './dom.js';
import { t } from './i18n.js';

const nameOf = (id) => t(productDef(id).name);
const both = (g) => t(TEXT.giftPair, { a: nameOf(g.pair[0]), b: nameOf(g.pair[1]) });

// 包み：左右に1品ずつ。結ぶとリボンがかかる
function parcel(cls = '') {
  const halves = [0, 1].map(() => el('div', 'half', el('b')));
  const root = el('div', `parcel ${cls}`, ...halves, el('i', 'ribbon'), el('i', 'bow'));
  return {
    root,
    set(ids) {
      halves.forEach((h, i) => {
        const d = ids[i] && productDef(ids[i]);
        const was = h._id; h._id = ids[i] || '';
        h.classList.toggle('in', !!d);
        if (!d) return;
        h.style.setProperty('--c', d.color); setText(h.firstChild, t(d.mark));
        if (was !== h._id) replay(h.firstChild, 'drop', 320);
      });
    },
    tie() { root.classList.add('tied'); },
  };
}

/** 相談を開く。sheet(title, children, cls) は ui.js の重ねる画面。onDone(結果) は包んだとき */
export function openWrap(state, { sheet, sound, person, onDone }) {
  const g = GIFT[state.gift]; if (!g) return;
  let picked = [];
  const box = parcel(); const label = el('p', 'g-name');
  const tiles = PRODUCTS.filter((d) => state.products[d.id].unlocked).map((d) => {
    const b = el('button', 'g-tile', el('div', 'mark small', t(d.mark)), el('span', null, t(d.name)));
    b.style.setProperty('--c', d.color); b.dataset.pick = d.id;
    b.addEventListener('click', () => {
      picked = picked.includes(d.id) ? picked.filter((x) => x !== d.id) : [...picked, d.id].slice(-2);
      sound.play('tab'); draw();
    });
    return { id: d.id, b };
  });
  const ok = el('button', 'btn primary', t(TEXT.giftWrap)); ok.dataset.action = 'gift-wrap';
  const later = el('button', 'btn text', t(TEXT.giftLater));
  function draw() {
    box.set(picked);
    const known = picked.length === 2 && state.gifts[giftKey(...picked)];
    setText(label, picked.length < 2 ? t(TEXT.giftPick) : known ? t(GIFT[giftKey(...picked)].name) : t(TEXT.giftNew));
    label.classList.toggle('known', !!known); label.classList.toggle('fresh', picked.length === 2 && !known);
    ok.disabled = picked.length < 2;
    for (const x of tiles) {
      const on = picked.includes(x.id);
      x.b.classList.toggle('on', on); x.b.setAttribute('aria-pressed', String(on));
      // 1つ選んだら、もう手帳にある組には印をつける
      x.b.classList.toggle('done', !on && picked.length > 0 && !!state.gifts[giftKey(picked[picked.length - 1], x.id)]);
    }
  }
  const body = el('div', 'g-body',
    el('div', 'g-ask', person, el('p', null, t(g.ask))), box.root, label,
    el('div', 'g-tiles', ...tiles.map((x) => x.b)), el('div', 'sheet-actions', later, ok));
  const close = sheet(t(TEXT.giftTitle), [body], 'giftsheet');
  later.addEventListener('click', close);
  ok.addEventListener('click', () => {
    const r = wrapGift(state, ...picked); if (!r) return;
    const made = GIFT[r.id]; const said = GIFT_SAID[r.fit ? 'fit' : 'other'];
    const done = el('button', 'btn primary wide', t(TEXT.thanks)); done.dataset.action = 'gift-close';
    const count = giftCount(state);
    const after = parcel('big'); after.set(made.pair);
    body.classList.add('wrapped');
    body.replaceChildren(after.root,
      el('div', 'g-result', el('div', `g-stamp${r.isNew ? ' new' : ''}`, r.isNew ? t(TEXT.giftAdded, { n: count, all: GIFTS.length }) : t(TEXT.giftAgain)),
        el('strong', null, t(made.name)), el('p', 'note', t(made.note))),
      el('div', 'g-said', person, el('p', null, t(said[(state.stats.gifts + (r.fit ? 0 : 1)) % said.length]))),
      el('div', 'g-pay', el('span', 'cost', el('i', 'coin'), `+${fmt(r.reward)}`), r.isNew ? el('span', 'eff', t(TEXT.giftGain, { x: both(made), p: Math.round(GIFT_BONUS * 100) })) : null), done);
    requestAnimationFrame(() => after.tie());
    done.addEventListener('click', close); done.focus({ preventScroll: true });
    onDone(r);
  });
  draw();
}

// ---- 包みの手帳：階段の形の表。段の端の品と、列の上の品の組が、そのマスに入る ----
export function createGiftBook(state, sound) {
  const sum = el('p', 'quiet'); const big = parcel('small'); const name = el('strong'); const note = el('p', 'note'); const pair = el('div', 'desc'); const after = el('p', 'g-after');
  const card = el('div', 'g-card', big.root, el('div', null, name, note, pair), after);
  const table = el('div', 'g-table');
  const heads = PRODUCTS.map((d, i) => { const m = el('div', 'g-head'); m.style.setProperty('--c', d.color); m.style.gridArea = `${i + 1} / ${i + 1}`; return { d, m }; });
  let shown = null;
  const cells = GIFTS.map((g) => {
    const [a, b] = g.pair.map((id) => PRODUCTS.findIndex((p) => p.id === id));
    const c = el('button', 'g-cell'); c.style.gridArea = `${b + 1} / ${a + 1}`; c.dataset.gift = g.id;
    c.style.setProperty('--a', PRODUCTS[a].color); c.style.setProperty('--b', PRODUCTS[b].color);
    c.addEventListener('click', () => { shown = g.id; sound.play('tab'); update(true); });
    return { g, c };
  });
  table.append(...heads.map((x) => x.m), ...cells.map((x) => x.c));
  const root = el('div', 'giftbook', sum, card, table);
  let key = '';
  function update(force) {
    const open = PRODUCTS.map((d) => +state.products[d.id].unlocked).join('');
    const news = GIFTS.filter((g) => hasStory(state, g.id));
    const k = `${giftCount(state)}:${open}:${news.length}:${Object.keys(state.fits).length}`;
    if (k === key && !force) return;
    key = k;
    const n = giftCount(state);
    setText(sum, n >= GIFTS.length ? t(TEXT.giftFull) : t(TEXT.giftSum, { a: n, b: GIFTS.length, p: Math.round(GIFT_BONUS * 100) }) + (news.length ? ` ${t(TEXT.giftStories, { n: news.length })}` : ''));
    const seen = (id) => state.products[id].unlocked || GIFTS.some((g) => state.gifts[g.id] && g.pair.includes(id));
    for (const { d, m } of heads) { setText(m, seen(d.id) ? t(d.mark) : '?'); m.classList.toggle('off', !seen(d.id)); m.title = seen(d.id) ? t(d.name) : ''; }
    const last = Object.keys(state.gifts).reduce((a, id) => (!a || state.gifts[id] >= state.gifts[a] ? id : a), null);
    const at = shown || news.find((g) => !state.heard[g.id])?.id || last; // 新しい知らせがあれば、それを開いておく
    for (const { g, c } of cells) {
      const got = !!state.gifts[g.id]; const can = g.pair.every(seen);
      setData(c, 'state', got ? 'got' : can ? 'can' : 'off'); setData(c, 'news', !hasStory(state, g.id) ? '' : state.heard[g.id] || g.id === at ? 'read' : 'new'); c.disabled = !can;
      c.classList.toggle('on', g.id === at);
      const text = got ? t(g.name) : can ? both(g) : t(TEXT.bookHidden); c.title = text; c.setAttribute('aria-label', text);
    }
    card.hidden = !at; if (!at) return;
    const story = hasStory(state, at); if (story) state.heard[at] = 1;
    const g = GIFT[at]; const got = !!state.gifts[at];
    big.set(g.pair); big.root.classList.toggle('tied', got);
    setText(name, got ? t(g.name) : t(TEXT.giftNotYet)); setText(note, got ? t(g.note) : ''); setText(pair, both(g));
    after.hidden = !got; setData(after, 'has', story ? 1 : 0);
    setText(after, t(story ? g.after : state.fits[at] ? TEXT.giftWait : TEXT.giftUnmet));
  }
  return { root, update, show(id) { shown = id; update(true); } };
}
