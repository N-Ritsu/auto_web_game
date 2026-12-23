// 自動で遊ぶボット：npm run sim
// 序盤が退屈でないか、最初の「のれん分け」まで何分かかるかを確かめる。数字（data.js）を変えたら必ず見る。
import { fileURLToPath } from 'node:url';
import { PRODUCTS, UPGRADES, IDEAS, KEEPSAKES } from '../game/src/data.js';
import * as S from '../game/src/state.js';
import { giftKey } from '../game/src/gifts.js';
import { formatNumber as fmt } from '../game/src/format.js';

export function makeRng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 「回収にかかる時間が一番短いもの」を選ぶ
function bestBuy(state) {
  const now = S.averageIncome(state);
  const list = [];
  const consider = (name, cost, apply) => {
    const c = structuredClone(state);
    apply(c);
    const gain = S.averageIncome(c) - now;
    list.push({ name, cost, gain, payback: gain > 0 ? cost / gain : Infinity, buy: () => { state.coins -= cost; apply(state); } });
  };
  for (const d of PRODUCTS) {
    const p = state.products[d.id];
    if (!p.unlocked) continue;
    consider(`hire:${d.id}`, S.hireCost(state, d.id), (s) => { s.products[d.id].crafters += 1; });
    const m = S.nextMilestone(p.crafters);
    if (m && m - p.crafters > 1 && m - p.crafters <= 10) {
      const n = m - p.crafters;
      consider(`hire${n}:${d.id}`, S.hireCost(state, d.id, n), (s) => { s.products[d.id].crafters += n; });
    }
  }
  for (const u of UPGRADES) if (u.id !== 'shelf') consider(`up:${u.id}`, S.upgradeCost(state, u.id), (s) => { s.upgrades[u.id] += 1; });
  // 看板と作業台は片方だけだと効かないことがあるので、組でも考える
  for (const i of S.visibleIdeas(state)) consider(`idea:${i.id}`, i.cost, (s) => { s.ideas[i.id] = true; });
  const next = S.nextProduct(state);
  if (next) consider(`open:${next.id}`, next.unlockCost + next.hireBase, (s) => { s.products[next.id].unlocked = true; s.products[next.id].crafters += 1; });
  list.sort((a, b) => a.payback - b.payback);
  return list[0];
}

// 願いに要る商品のうち、いちばん時間のかかるものを雇う（手持ちの share まで）
function helpWish(state, share, onEvent, t) {
  const w = S.wishInfo(state);
  if (w.phase !== 'work') return;
  for (let k = 0; k < 10; k++) {
    const slow = w.items.filter((x) => x.got < x.need && state.products[x.id].unlocked)
      .map((x) => [(x.need - x.got) / (S.supplyOf(state, x.id) * 0.5 + 1e-9), x.id]).sort((a, b) => b[0] - a[0])[0];
    if (!slow || slow[0] < 60 || S.hireCost(state, slow[1]) > state.coins * share) return;
    S.hire(state, slow[1]); onEvent(t, 'buy', `wish:${slow[1]}`);
  }
}

/** 1つの店を maxSec まで遊ぶ。clicks: 1秒に押す回数。think: 買い物の間隔（秒） */
export function playRun(state, { maxSec = 7200, clicks = 3, clickUntil = 300, think = 1, untilTies = Infinity, wish = false, seed = 1, cat = true, front = true, onEvent = () => {} } = {}) {
  const rng = makeRng(seed);
  let sinceBuy = 0; let clickAcc = 0;
  const starSeen = {};
  for (let t = 0; t < maxSec; t += 0.25) {
    if (t < clickUntil || state.order?.accepted) {
      clickAcc += clicks * 0.25;
      while (clickAcc >= 1) {
        clickAcc -= 1;
        // 待っている人がいる、一番高い商品を手で作る
        const open = PRODUCTS.filter((d) => state.products[d.id].unlocked && S.statusOf(state, d.id) !== 'full');
        if (open.length) S.craft(state, state.order?.accepted ? state.order.product : open[open.length - 1].id);
      }
    }
    if (state.order && !state.order.accepted) S.acceptOrder(state);
    if (front && S.canChangeFront(state) && t % 5 === 0) { // 朝いちばんに、いちばん売上が増えるものを飾る
      const now = S.averageIncome(state); const was = state.front;
      const best = PRODUCTS.filter((d) => state.products[d.id].unlocked).map((d) => { state.front = d.id; return [S.averageIncome(state), d.id]; }).sort((a, b) => b[0] - a[0])[0];
      state.front = was;
      if (best[0] > now * 1.02 && S.setFront(state, best[1])) onEvent(t, 'front', `${best[1]} +${Math.round((best[0] / now - 1) * 100)}%`);
    }
    if (state.gift) { // 7割は、思ったとおりの組を当てる。はずれは、まだ包んでいない組から
      const open = PRODUCTS.filter((d) => state.products[d.id].unlocked).map((d) => d.id); let [a, b] = state.gift.split('-');
      if (rng() > 0.7) { a = open[Math.floor(rng() * open.length)]; b = open.find((x) => x !== a && !state.gifts[giftKey(a, x)]) || open.find((x) => x !== a); }
      const g = S.wrapGift(state, a, b, rng); onEvent(t, 'gift', `${g.id}${g.fit ? ' ぴったり' : ''} +${fmt(g.reward)}（${S.giftCount(state)}）`);
    }
    if (cat && state.cat > 0) { const g = S.petCat(state, rng); onEvent(t, 'cat', g.kind); }
    const r = S.tick(state, 0.25, rng);
    state.stats.playSec += 0.25; state.stats.runSec += 0.25;
    if (r.order) onEvent(t, 'order', `${r.order.product} x${r.order.need} +${fmt(r.order.reward)}`);
    for (const g of S.collectGuests(state)) onEvent(t, 'guest', g.id);
    for (const d of PRODUCTS) {
      const s = S.starInfo(state, d.id).stars;
      if (s > (starSeen[d.id] || 0)) { starSeen[d.id] = s; onEvent(t, 'star', `${d.id} ★${s}`); }
    }
    sinceBuy += 0.25;
    if (sinceBuy >= think) {
      for (let k = 0; k < 10; k++) {
        const b = bestBuy(state);
        if (!b || b.cost > state.coins || b.gain <= 0) break;
        b.buy(); sinceBuy = 0;
        onEvent(t, 'buy', b.name);
      }
      if (wish) helpWish(state, 0.5, onEvent, t);
      if (S.upgradeCost(state, 'shelf') < state.coins * 0.05) { S.buyUpgrade(state, 'shelf'); onEvent(t, 'buy', 'up:shelf'); }
    }
    if (wish) {
      const ph = S.wishInfo(state).phase;
      if (ph === 'ask') { S.acceptWish(state); onEvent(t, 'wish', '引き受けた'); }
      if (ph === 'ready') { S.lightUp(state); onEvent(t, 'wish', '灯りがついた'); }
      if (r.wish) onEvent(t, 'wish', `段階${r.wish.stage}`);
    }
    if (S.tiesOnMove(state) >= untilTies && (!wish || ['none', 'later', 'lit'].includes(S.wishInfo(state).phase) || S.isLit(state, 'lantern'))) return t;
  }
  return maxSec;
}

function spendTies(state) {
  for (;;) {
    const c = KEEPSAKES.filter((k) => state.keepsakes[k.id] < k.max).map((k) => [S.keepsakeCost(state, k.id), k.id]).sort((a, b) => a[0] - b[0])[0];
    if (!c || !S.buyKeepsake(state, c[1])) return;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mm = (t) => `${String(Math.floor(t / 60)).padStart(3)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const state = S.createState();
  let lastBuy = 0; let maxGap = [0, 0]; let buys = 0; const perMin = [];
  const hours = Number(process.argv[2] || 2);
  let nextReport = 60;
  playRun(state, { maxSec: hours * 3600, onEvent: (t, kind, name) => {
    if (kind === 'buy') { buys++; if (t < 3600 && t - lastBuy > maxGap[0]) maxGap = [t - lastBuy, t]; lastBuy = t; perMin[Math.floor(t / 60)] = (perMin[Math.floor(t / 60)] || 0) + 1; }
    if (name.startsWith('open:') || (kind === 'buy' && t < 75) || (kind === 'star' && t < 600) || (kind === 'order' && t < 400) || name.startsWith('idea') || (kind === 'gift' && t < 1800)) console.log(mm(t), kind, name);
    while (t >= nextReport) {
      const m = nextReport / 60;
      if (m <= 10 || m % 10 === 0) console.log(`--- ${m}分: コイン ${fmt(state.coins)} / 平均 ${fmt(S.averageIncome(state))}/秒 / 累計 ${fmt(state.runEarned)} / ご縁 ${S.tiesOnMove(state)} / 職人 ${PRODUCTS.map((d) => state.products[d.id].crafters).join(',')} / ★ ${PRODUCTS.map((d) => S.starInfo(state, d.id).stars).join(',')} / 改装 ${Object.values(state.upgrades).join(',')} / ゲスト ${Object.keys(state.guests).length}`);
      nextReport += 60;
    }
  } });
  console.log(`買い物 ${buys}回、最初の1時間で一番長い空き ${Math.round(maxGap[0])}秒（${mm(maxGap[1])}）`);
  console.log('1分ごとの買い物', Array.from(perMin, (x) => x || 0).slice(0, 60).join(' '));

  // のれん分けを重ね、町ごとの願いをかなえて「灯りの夜」まで
  const s2 = S.createState(); let total = 0;
  for (let run = 1; run <= Number(process.argv[3] || 9); run++) {
    const town = s2.town; const log = [];
    const t = playRun(s2, { maxSec: 3 * 3600, think: 2, untilTies: Math.max(4, Math.ceil(s2.ties * 0.6)), wish: true, seed: run, onEvent: (at, kind, name) => { if (kind === 'wish') log.push(`${mm(at).trim()} ${name}`); } });
    total += t;
    const gain = S.tiesOnMove(s2);
    const opened = PRODUCTS.filter((d) => s2.products[d.id].unlocked).length;
    if (!S.moveTown(s2)) { console.log('のれん分けできなかった'); break; }
    spendTies(s2);
    console.log(`${run}軒目 ${town}: ${mm(t)}（通算 ${mm(total)}）ご縁 +${gain}（計 ${s2.ties}）商品 ${opened} ゲスト ${Object.keys(s2.guests).length} 包み ${S.giftCount(s2)} 形見 ${Object.values(s2.keepsakes).join(',')} ／ ${log.join('、')}`);
  }
}
