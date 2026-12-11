// 画面。DOM は最初に1回だけ作り、毎フレームは文字と状態だけ更新する。
import { PRODUCTS, UPGRADES, TEXT } from './data.js';
import {
  craft, hire, unlock, buyUpgrade, hireCost, upgradeCost, stockCap, sellPrice, incomePerSec,
} from './state.js';
import { formatNumber as fmt } from './format.js';

const lang = (navigator.language || 'en').toLowerCase().startsWith('ja') ? 'ja' : 'en';
export const t = (entry) => entry[lang] ?? entry.en;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function createUI(root, state) {
  document.documentElement.lang = lang;
  document.title = t(TEXT.title);
  root.innerHTML = '';

  const header = el('header', 'top');
  header.append(el('h1', 'title', t(TEXT.title)));
  const wallet = el('div', 'wallet');
  const coins = el('div', 'coins');
  coins.dataset.testid = 'coins';
  const rate = el('div', 'rate');
  wallet.append(coins, rate);
  header.append(wallet);

  const main = el('main', 'layout');
  const list = el('section', 'products');
  const side = el('aside', 'upgrades');
  side.append(el('h2', null, t(TEXT.upgrades)));
  main.append(list, side);

  const toast = el('div', 'toast');
  root.append(header, main, toast);

  // 商品カード
  const cards = PRODUCTS.map((def) => {
    const card = el('article', 'card');
    card.dataset.product = def.id;
    const icon = el('div', 'mark', def.mark);
    icon.style.setProperty('--c', def.color);
    const info = el('div', 'info');
    const name = el('div', 'name', t(def.name));
    const meta = el('div', 'meta');
    const bar = el('div', 'bar');
    const fill = el('div', 'fill');
    fill.style.setProperty('--c', def.color);
    bar.append(fill);
    info.append(name, meta, bar);

    const actions = el('div', 'actions');
    const craftBtn = el('button', 'btn primary', t(TEXT.craft));
    craftBtn.dataset.action = 'craft';
    const hireBtn = el('button', 'btn');
    hireBtn.dataset.action = 'hire';
    const unlockBtn = el('button', 'btn primary');
    unlockBtn.dataset.action = 'unlock';
    actions.append(craftBtn, hireBtn, unlockBtn);

    craftBtn.addEventListener('click', () => {
      if (craft(state, def.id)) pop(craftBtn, '+1');
      else flash(card, t(TEXT.full));
    });
    hireBtn.addEventListener('click', () => { if (hire(state, def.id)) pop(hireBtn, '+1'); });
    unlockBtn.addEventListener('click', () => { unlock(state, def.id); });

    card.append(icon, info, actions);
    list.append(card);
    return { def, card, meta, fill, craftBtn, hireBtn, unlockBtn };
  });

  // 改装
  const ups = UPGRADES.map((def) => {
    const row = el('button', 'upgrade');
    row.dataset.upgrade = def.id;
    const top = el('div', 'up-top');
    const name = el('span', 'up-name', t(def.name));
    const lv = el('span', 'up-lv');
    top.append(name, lv);
    const desc = el('div', 'up-desc', t(def.desc));
    const cost = el('div', 'up-cost');
    row.append(top, desc, cost);
    row.addEventListener('click', () => { if (buyUpgrade(state, def.id)) pop(row, 'Lv+1'); });
    side.append(row);
    return { def, row, lv, cost };
  });

  function render() {
    coins.textContent = `${fmt(state.coins)}`;
    rate.textContent = `+${fmt(incomePerSec(state))} ${t(TEXT.perSec)}`;
    const cap = stockCap(state);
    for (const c of cards) {
      const p = state.products[c.def.id];
      c.card.classList.toggle('locked', !p.unlocked);
      c.craftBtn.hidden = c.hireBtn.hidden = !p.unlocked;
      c.unlockBtn.hidden = p.unlocked;
      if (!p.unlocked) {
        c.meta.textContent = `${t(TEXT.price)} ${fmt(sellPrice(state, c.def.id))}`;
        c.unlockBtn.textContent = `${t(TEXT.open)} · ${fmt(c.def.unlockCost)}`;
        c.unlockBtn.disabled = state.coins < c.def.unlockCost;
        c.fill.style.width = '0%';
        continue;
      }
      c.meta.textContent = `${t(TEXT.price)} ${fmt(sellPrice(state, c.def.id))} · ${t(TEXT.crafters)} ${p.crafters} · ${t(TEXT.stock)} ${Math.floor(p.stock)}/${cap}`;
      c.fill.style.width = `${Math.min(100, (p.stock / cap) * 100)}%`;
      const hc = hireCost(state, c.def.id);
      c.hireBtn.textContent = `${t(TEXT.hire)} · ${fmt(hc)}`;
      c.hireBtn.disabled = state.coins < hc;
      c.craftBtn.disabled = p.stock >= cap;
    }
    for (const u of ups) {
      const cost = upgradeCost(state, u.def.id);
      u.lv.textContent = `${t(TEXT.level)} ${state.upgrades[u.def.id]}`;
      u.cost.textContent = fmt(cost);
      u.row.disabled = state.coins < cost;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
  }

  return { render, showToast };
}

// ボタンの上に小さく数字を浮かせる
function pop(target, text) {
  const r = target.getBoundingClientRect();
  const p = el('div', 'pop', text);
  p.style.left = `${r.left + r.width / 2}px`;
  p.style.top = `${r.top}px`;
  document.body.append(p);
  setTimeout(() => p.remove(), 700);
}

function flash(card, text) {
  card.classList.remove('shake');
  void card.offsetWidth;
  card.classList.add('shake');
  pop(card, text);
}
