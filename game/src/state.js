// ゲームのロジック（DOM に触らない純粋な処理）。tests/ から直接テストする。
import {
  PRODUCTS, UPGRADES, IDEAS, PHASES, DAY_SEC, MILESTONES, KEEPSAKES, TOWNS, ORDER, DAY_KINDS, DAY_FAVOR, CAT,
  HIRE_GROWTH, STAR_GROWTH, WAITING_MAX, SHELF_MIN, SHELF_SEC, OFFLINE_CAP_SEC,
  FRONT, WISH, WISH_NEEDS, LIGHTS, HOME,
  TIE_BASE, TIE_POWER, TIE_BONUS, TOWN_FAVOR, GUEST_BONUS, PARCEL_SEC, PARCEL_MIN, SHOP_MAX,
} from './data.js';
import { GUESTBOOK, regularOf, ORDER_LINES, APPRENTICES, LETTER_DAYS, LIT_LETTERS, LIT_LETTER_DAYS, NIGHT_LOG, NIGHT_AWAY, NIGHT_KITTEN } from './story.js';

import { GIFTS, GIFT, GIFT_FROM, GIFT_BONUS, GIFT_SEC, GIFT_FIT, giftKey } from './gifts.js';

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const PRODUCT = byId(PRODUCTS);
const UPGRADE = byId(UPGRADES);
const IDEA = byId(IDEAS);
const KEEPSAKE = byId(KEEPSAKES);
const TOWN = byId(TOWNS);
export const productDef = (id) => PRODUCT[id];

const freshProducts = () => Object.fromEntries(PRODUCTS.map((p) => [p.id,
  { unlocked: p.unlockCost === 0, crafters: 0, stock: 0, waiting: 0, sold: 0, fans: 0 }]));
const zeros = (list) => Object.fromEntries(list.map((x) => [x.id, 0]));

export function createState() {
  return {
    version: 2,
    // 今の店（のれん分けで新しくなる）
    coins: 0, runEarned: 0, clock: 0, products: freshProducts(), upgrades: zeros(UPGRADES), ideas: {},
    order: null, orderIn: ORDER.firstIn, gift: null, giftTurn: false, cat: 0, catIn: CAT.firstIn, boost: 0, front: null, frontDay: 0,
    // ずっと残る
    totalEarned: 0, ties: 0, tiesSpent: 0, keepsakes: zeros(KEEPSAKES), moves: 0, town: TOWNS[0].id, guests: {}, shops: [], wishes: {}, nights: 0, told: {}, gifts: {}, fits: {}, heard: {},
    stats: { made: 0, orders: 0, sold: 0, days: 0, playSec: 0, runSec: 0, away: 0, shelfFull: 0, bestRate: 0, rain: 0, petted: 0, gifts: 0, fits: 0 },
    savedAt: Date.now(),
  };
}

// ---- 時間帯 ----
export function phaseAt(clock) {
  let t = clock % DAY_SEC;
  for (const p of PHASES) {
    if (t < p.sec) return { ...p, t: t / p.sec, left: p.sec - t };
    t -= p.sec;
  }
  return { ...PHASES[0], t: 0, left: PHASES[0].sec };
}
export const dayNumber = (state) => Math.floor(state.clock / DAY_SEC) + 1;
export const totalDays = (state) => state.stats.days + 1;

export function phaseDemand(state, id) {
  if (id === 'night' && state.ideas.lanterns) return 1;
  if (id === 'evening') return (state.ideas.music ? 3 : 2) + (isLit(state, 'river') ? LIGHTS.river.evening : 0);
  return PHASES.find((p) => p.id === id).demand;
}
const avgPhaseDemand = (state) => PHASES.reduce((a, p) => a + phaseDemand(state, p.id) * p.sec, 0) / DAY_SEC;

// 今日の出来事。町と日付だけで決まる（読み込み直しても変わらない）
export function dayKind(state, day = dayNumber(state)) {
  if (day === 1) return DAY_KINDS[0];
  if (day === 2) return DAY_KINDS[1];
  let h = Math.imul(day * 7919 + state.moves * 104729 + 13, 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  const total = DAY_KINDS.reduce((a, k) => a + k.weight, 0);
  let r = (((h ^ (h >>> 13)) >>> 0) / 4294967296) * total;
  for (const k of DAY_KINDS) { r -= k.weight; if (r < 0) return k; }
  return DAY_KINDS[0];
}
export const dayFavor = (state) => (isLit(state, 'hill') ? LIGHTS.hill.dayFavor : DAY_FAVOR);
export const isToday = (state, id) => dayKind(state).fav.includes(id);

// ---- 1商品の数字 ----
export const milestonesReached = (n) => MILESTONES.filter((m) => n >= m).length;
export const nextMilestone = (n) => MILESTONES.find((m) => n < m) ?? null;

// ★の数と、次の★までの進み（0〜1）
export function starInfo(state, id) {
  const base = PRODUCT[id].fans;
  const fans = state.products[id].fans;
  if (fans < base) return { stars: 0, prev: 0, next: base, t: fans / base };
  let stars = Math.max(1, Math.floor(Math.log(fans / base) / Math.log(STAR_GROWTH) + 1e-9) + 1);
  const prev = base * STAR_GROWTH ** (stars - 1);
  const next = base * STAR_GROWTH ** stars;
  return { stars, prev, next, t: Math.min(1, (fans - prev) / (next - prev)) };
}

export const currentTown = (state) => TOWN[state.town];
export const isFavorite = (state, id) => currentTown(state).fav.includes(id);

export function speedMult(state) {
  return UPGRADE.bench.mult ** state.upgrades.bench * KEEPSAKE.apron.mult ** state.keepsakes.apron
    * (state.boost > 0 ? CAT.boost : 1);
}
export function demandMult(state) {
  return UPGRADE.sign.mult ** state.upgrades.sign * KEEPSAKE.bell.mult ** state.keepsakes.bell;
}
export const guestBonus = (state) => (isLit(state, 'maple') ? LIGHTS.maple.guestBonus : GUEST_BONUS);
export function priceMult(state) {
  return UPGRADE.quality.mult ** state.upgrades.quality * KEEPSAKE.coin.mult ** state.keepsakes.coin
    * (1 + TIE_BONUS * state.ties) * (1 + guestBonus(state) * Object.keys(state.guests).length)
    * (isLit(state, HOME) ? LIGHTS[HOME].price : 1) * (1 + WISH.extraBonus * extraLights(state));
}
// 職人が作る速さ（1秒あたり）
export function supplyOf(state, id) {
  const n = state.products[id].crafters;
  return (n * 2 ** milestonesReached(n) * speedMult(state)) / PRODUCT[id].craftTime;
}
// そのうち棚に並ぶ分（町の願いに半分届けているときは、残りの半分）
export const shelfSupplyOf = (state, id) => supplyOf(state, id) * (wishShare(state, id) ? 1 - WISH.share : 1);
// 時間帯をならした、欲しい人の数（1秒あたり）
export function baseDemandOf(state, id) {
  return PRODUCT[id].demand * 2 ** starInfo(state, id).stars * demandMult(state) * (state.front === id ? FRONT.mult : 1);
}
export function demandOf(state, id) {
  return baseDemandOf(state, id) * phaseDemand(state, phaseAt(state.clock).id);
}
export function sellPrice(state, id) {
  let mult = priceMult(state) * giftMult(state, id);
  for (let i = 1; i <= 4; i++) if (state.ideas[id + i]) mult *= IDEA[id + i].mult;
  if (isFavorite(state, id)) mult *= TOWN_FAVOR;
  if (isToday(state, id)) mult *= dayFavor(state);
  return PRODUCT[id].price * mult;
}
export function shelfCap(state, id) {
  const sec = SHELF_SEC * (1 + state.upgrades.shelf) * (state.ideas.cellar ? 2 : 1);
  return Math.max(SHELF_MIN + 10 * state.upgrades.shelf, Math.floor(baseDemandOf(state, id) * sec));
}
export const orderActiveFor = (state, id) => !!(state.order?.accepted && state.order.product === id);

// 今の状態を一言で：'closed' | 'idle'（職人なし）| 'order' | 'waiting'（足りない）| 'full'（余っている）| 'ok'
export function statusOf(state, id) {
  const p = state.products[id];
  if (!p.unlocked) return 'closed';
  if (orderActiveFor(state, id)) return 'order';
  if (p.stock >= shelfCap(state, id) - 1) return 'full';
  if (p.waiting >= 1 && p.stock < 1) return p.crafters ? 'waiting' : 'idle';
  return 'ok';
}

// 1秒あたりの見込み売上（表示用。今の時間帯）
export function incomeOf(state, id) {
  const p = state.products[id];
  if (!p.unlocked || orderActiveFor(state, id)) return 0;
  const supply = shelfSupplyOf(state, id);
  const demand = demandOf(state, id);
  return (p.stock > 1 && supply > 0 ? demand : Math.min(supply, demand)) * sellPrice(state, id);
}
export const incomePerSec = (state) => PRODUCTS.reduce((a, p) => a + incomeOf(state, p.id), 0);

// 1日をならした見込み売上（注文の報酬・ボット用）
export function averageIncomeOf(state, id) {
  if (!state.products[id].unlocked) return 0;
  return Math.min(shelfSupplyOf(state, id), baseDemandOf(state, id) * avgPhaseDemand(state)) * sellPrice(state, id);
}
export const averageIncome = (state) => PRODUCTS.reduce((a, p) => a + averageIncomeOf(state, p.id), 0);

// ---- 時間を進める ----
function earn(state, amount) {
  state.coins += amount;
  state.runEarned += amount;
  state.totalEarned += amount;
}

// 作ったものを、注文箱 → 町の願いの箱（半分）→ 棚の順に入れる。棚からあふれた分は願いの箱へ。どこにも入らなければ作られない
function putAway(state, id, amount) {
  const p = state.products[id];
  if (orderActiveFor(state, id)) {
    const o = state.order;
    const used = Math.min(amount, o.need - o.got);
    o.got += used;
    amount -= used;
    if (o.got >= o.need - 1e-9) o.got = o.need;
  }
  if (amount > 0 && wishShare(state, id)) amount -= giveWish(state, id, amount * WISH.share);
  const cap = shelfCap(state, id);
  if (p.stock + amount >= cap) {
    giveWish(state, id, p.stock + amount - Math.max(p.stock, cap));
    p.stock = Math.max(p.stock, cap);
    if (amount > 0) state.stats.shelfFull = 1;
  } else p.stock += amount;
}

/**
 * dt 秒ぶん時間を進める。
 * 返り値：{ earned, sales: { 商品id: 売れた数 }, order: 完了した注文 | null, newDay }
 */
export function tick(state, dt, rng = Math.random) {
  const result = { earned: 0, sales: {}, order: null, newDay: false, wish: null };
  if (!(dt > 0)) return result;
  const today = dayNumber(state);
  for (const def of PRODUCTS) {
    const p = state.products[def.id];
    if (!p.unlocked) continue;
    const supply = supplyOf(state, def.id) * dt;
    if (supply > 0) putAway(state, def.id, supply);
    const demand = demandOf(state, def.id);
    p.waiting += demand * dt;
    // 1個ずつ売れる（端数は次に持ち越す）
    const sold = Math.floor(Math.min(p.stock, p.waiting) + 1e-9);
    if (sold > 0) {
      p.stock = Math.max(0, p.stock - sold);
      p.waiting = Math.max(0, p.waiting - sold);
      p.sold += sold;
      p.fans += sold * fanMult(state);
      state.stats.sold += sold;
      result.sales[def.id] = sold;
      result.earned += sold * sellPrice(state, def.id);
    }
    p.waiting = Math.min(p.waiting, Math.max(WAITING_MAX, demand * dt));
  }
  if (result.earned) earn(state, result.earned);
  if (state.order?.accepted && state.order.got >= state.order.need) result.order = finishOrder(state, rng);
  result.wish = finishStage(state);
  tickOrders(state, dt, rng);
  tickCat(state, dt, rng);
  if (state.boost > 0) state.boost = Math.max(0, state.boost - dt);
  state.clock += dt;
  if (dayNumber(state) !== today) {
    state.stats.days += dayNumber(state) - today; result.newDay = true;
    if (dayKind(state).id === 'rain') state.stats.rain += 1;
    result.parcel = parcelNow(state);
    if (result.parcel) { earn(state, result.parcel); result.earned += result.parcel; }
    result.letters = freshLetters(state);
    result.stories = newStories(state).filter((id) => state.fits[id] === totalDays(state) - 1);
  }
  return result;
}

// 長い時間を進める（留守中の売上）。注文と来客のイベントは起きない
export function offlineCap(state) {
  return OFFLINE_CAP_SEC + state.keepsakes.lamp * 4 * 3600;
}
// step: 1回に進める秒数。長い留守ほど粗くする（丸1日でも、遅いスマホで待たせない）
export function advance(state, seconds, step = 0) {
  const total = Math.min(Math.max(0, seconds), offlineCap(state));
  if (!step) step = Math.max(1, Math.min(10, total / 1500));
  const out = { earned: 0, sales: {}, seconds: total, wish: null };
  const pause = [state.orderIn, state.catIn];
  for (let t = 0; t < total; t += step) {
    state.orderIn = state.catIn = Infinity; state.cat = 0;
    const r = tick(state, Math.min(step, total - t));
    out.earned += r.earned;
    if (r.wish) out.wish = r.wish;
    if (r.order) out.earned += r.order.reward;
    for (const id in r.sales) out.sales[id] = (out.sales[id] || 0) + r.sales[id];
  }
  [state.orderIn, state.catIn] = pause;
  return out;
}

// 夜番の日誌：十分に留守にして戻ると、続きが1つ書かれている（その番号。なければ 0）
export function writeNight(state, away) {
  if (!(away >= NIGHT_AWAY) || state.nights >= NIGHT_LOG.length) return 0;
  state.nights += 1;
  return state.nights;
}
export const hasKitten = (state) => state.nights >= NIGHT_KITTEN;

// ---- 店先に飾る品 ----
export const frontOpen = (state) => PRODUCTS.filter((d) => state.products[d.id].unlocked).length >= FRONT.from;
export const canChangeFront = (state) => frontOpen(state) && state.frontDay !== dayNumber(state);
export function setFront(state, id) {
  if (!canChangeFront(state) || state.front === id || !state.products[id]?.unlocked) return false;
  state.front = id;
  state.frontDay = dayNumber(state);
  return true;
}

// ---- 特別注文 ----
function tickOrders(state, dt, rng) {
  if (state.order || state.gift) return;
  const ready = PRODUCTS.filter((d) => state.products[d.id].unlocked && state.products[d.id].crafters >= 3);
  if (!ready.length) return;
  state.orderIn -= dt;
  if (state.orderIn > 0) return;
  state.orderIn = 0;
  const ask = state.giftTurn ? pickGift(state, rng) : null; // 注文と、贈り物の相談が、交代で来る
  if (ask) state.gift = ask; else state.order = makeOrder(state, ready, rng);
}

const nice = (n) => { // 5, 12, 30, 150, 2400 のような、頼みやすい数にする
  if (n < 20) return Math.round(n);
  const unit = 10 ** Math.floor(Math.log10(n)) / 2;
  return Math.round(n / unit) * unit;
};

export function makeOrder(state, ready, rng) {
  // 高い商品ほど選ばれやすい
  const pool = ready.slice(-4);
  let r = rng() * (pool.length * (pool.length + 1)) / 2;
  let def = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) { r -= i + 1; if (r < 0) { def = pool[i]; break; } }
  const need = Math.max(ORDER.min, nice(supplyOf(state, def.id) * (state.stats.orders ? ORDER.sec : ORDER.firstSec)));
  const who = regularOf(def.id).id;
  // まだ話せない台詞と、前回と同じ台詞は避ける
  const lines = ORDER_LINES[who].map((l, i) => i).filter((i) => i !== state.told[who] && !(ORDER_LINES[who][i].after && !state.guests[who + ORDER_LINES[who][i].after]));
  const line = lines[Math.floor(rng() * lines.length) % lines.length];
  state.told[who] = line;
  return { product: def.id, who, line, need, got: 0, accepted: false };
}
export function orderReward(state, o = state.order) {
  const book = (state.ideas.orderbook ? IDEA.orderbook.orderMult : 1) * (state.ideas.orderbook2 ? IDEA.orderbook2.orderMult : 1);
  return o.need * sellPrice(state, o.product) * ORDER.reward * book * (isLit(state, 'harbor') ? LIGHTS.harbor.orderMult : 1);
}
export function acceptOrder(state) {
  const o = state.order;
  if (!o || o.accepted) return false;
  o.accepted = true;
  // 棚にある分は、すぐ箱に入れる
  const p = state.products[o.product];
  const give = Math.min(Math.floor(p.stock), o.need);
  p.stock -= give;
  o.got += give;
  return true;
}
function nextOrderIn(state, rng) {
  const [a, b] = ORDER.every;
  return (a + (b - a) * rng()) * 0.75 ** state.keepsakes.address;
}
function finishOrder(state, rng) {
  const o = state.order;
  const reward = orderReward(state, o);
  earn(state, reward);
  const p = state.products[o.product];
  p.fans += o.need * ORDER.fans * fanMult(state);
  p.sold += o.need;
  state.stats.sold += o.need;
  state.stats.orders += 1;
  state.order = null;
  state.giftTurn = true;
  state.orderIn = nextOrderIn(state, rng);
  return { ...o, reward };
}

// ---- 贈り物の相談 ----
// gift: 相談の中身（合う組の id） / gifts: { 組: 初めて包んだ日 } / fits: { 組: ぴったりの人に渡した日 } / heard: { 組: 「その後」を読んだか }
const PAIRS = Object.fromEntries(PRODUCTS.map((p) => [p.id, GIFTS.filter((g) => g.pair.includes(p.id)).map((g) => g.id)]));
export const giftMult = (state, id) => 1 + GIFT_BONUS * PAIRS[id].reduce((a, k) => a + (state.gifts[k] ? 1 : 0), 0);
export const giftCount = (state) => Object.keys(state.gifts).length;
function pickGift(state, rng) {
  if (PRODUCTS.filter((d) => state.products[d.id].unlocked).length < GIFT_FROM) return null;
  const can = GIFTS.filter((g) => g.pair.every((id) => state.products[id].unlocked));
  const fresh = can.filter((g) => !state.gifts[g.id]);
  // まだ手帳にない組 → 合う人に渡していない組。どちらもそろっていたら、ときどきだけ来る
  const unmet = can.filter((g) => !state.fits[g.id]);
  if (!unmet.length && rng() > 0.35) return null;
  const pool = fresh.length ? fresh : unmet.length ? unmet : can;
  return pool[Math.floor(rng() * pool.length) % pool.length].id;
}
export const giftReward = (state, fit) => Math.max(50, averageIncome(state) * GIFT_SEC) * (fit ? GIFT_FIT : 1);
// 「その後」：ぴったりの人に渡した次の日に届く
export const hasStory = (state, id) => state.fits[id] > 0 && totalDays(state) > state.fits[id];
export const newStories = (state) => Object.keys(state.fits).filter((id) => !state.heard[id] && hasStory(state, id));
// 2品を選んで包む。{ id, fit, isNew, reward } を返す
export function wrapGift(state, a, b, rng = Math.random) {
  if (!state.gift || a === b || !state.products[a]?.unlocked || !state.products[b]?.unlocked) return null;
  const id = giftKey(a, b); const fit = id === state.gift; const isNew = !state.gifts[id];
  const reward = giftReward(state, fit);
  earn(state, reward);
  if (isNew) state.gifts[id] = totalDays(state);
  state.stats.gifts += 1;
  if (fit) { state.stats.fits += 1; state.fits[id] ??= totalDays(state); }
  state.gift = null; state.giftTurn = false;
  state.orderIn = nextOrderIn(state, rng) * 0.6; // 注文より手早く済むので、次の人も早めに
  return { id, fit, isNew, reward };
}

// ---- 町の願い ----
// wishes[町] = { stage: 終わった段階, got: { 商品: 届けた数 }, half: 半分を届けるか, lit: 灯りをつけたか }
export const isLit = (state, town) => state.wishes[town]?.lit === true;
export const litTowns = (state) => TOWNS.filter((t) => isLit(state, t.id));
export const extraLights = (state) => Object.values(state.wishes).reduce((a, w) => a + Math.max(0, w.stage - 3), 0);
const fanMult = (state) => (isLit(state, 'snow') ? LIGHTS.snow.fans : 1);

// 今の段階に必要な数。3段階が済んだ後（もう一つの灯り）は、足した灯りの数だけ大きくなって続く
const HOME_NEED = Object.assign({}, ...WISH_NEEDS[HOME]);
export function wishNeed(state, town = state.town) {
  const { stage } = state.wishes[town];
  if (stage < 3) return WISH_NEEDS[town][stage];
  const k = WISH.extraBase * WISH.extraGrowth ** extraLights(state);
  return Object.fromEntries(Object.keys(WISH_NEEDS[town][stage % 3]).map((id) => [id, nice(HOME_NEED[id] * k)]));
}
/**
 * 今の町の願い。
 * phase: 'none'（まだ話してもらえない）| 'later'（ほかの町の灯りを待っている）| 'ask' | 'work' | 'ready'（灯りをつけられる）
 */
export function wishInfo(state) {
  const town = state.town;
  const w = state.wishes[town];
  const done = isLit(state, HOME);
  if (!w || (w.lit && !done)) {
    if (w?.lit) return { town, phase: 'lit', stage: 3 };
    if (town === HOME && !state.moves) return { town, phase: 'none' };
    if (town === HOME && litTowns(state).length < TOWNS.length - 1) return { town, phase: 'later' };
    const open = PRODUCTS.filter((d) => state.products[d.id].unlocked).length;
    return { town, phase: open >= WISH.from ? 'ask' : 'none', stage: 0 };
  }
  if (w.stage === 3 && !w.lit) return { town, phase: 'ready', stage: 3 };
  const need = wishNeed(state);
  const items = Object.keys(need).map((id) => ({ id, need: need[id], got: Math.min(need[id], w.got[id] || 0) }));
  return { town, phase: 'work', stage: w.stage, half: w.half, items };
}
const working = (state) => {
  const w = state.wishes[state.town];
  return w && (w.stage < 3 || (w.lit && isLit(state, HOME))) ? w : null;
};
// この商品があといくつ要るか（0 なら頼まれていない）
export function wishNeeds(state, id) {
  const w = working(state);
  return w ? Math.max(0, (wishNeed(state)[id] || 0) - (w.got[id] || 0)) : 0;
}
export const wishShare = (state, id) => (state.wishes[state.town]?.half === true && wishNeeds(state, id) > 0);
function giveWish(state, id, amount) {
  const used = Math.min(amount, wishNeeds(state, id));
  if (!(used > 0)) return 0;
  const { got } = state.wishes[state.town];
  got[id] = (got[id] || 0) + used;
  return used;
}
export function acceptWish(state) {
  if (wishInfo(state).phase !== 'ask') return false;
  state.wishes[state.town] = { stage: 0, got: {}, half: true, lit: false };
  return true;
}
export function toggleWishHalf(state) {
  const w = state.wishes[state.town];
  if (w) w.half = !w.half;
}
function finishStage(state) {
  const w = working(state);
  if (!w) return null;
  const need = wishNeed(state);
  for (const id in need) if ((w.got[id] || 0) < need[id] - 1e-6) return null;
  w.stage += 1; w.got = {};
  return { town: state.town, stage: w.stage };
}
// 自分の手で灯りをつける
export function lightUp(state) {
  if (wishInfo(state).phase !== 'ready') return null;
  Object.assign(state.wishes[state.town], { lit: true, litDay: totalDays(state) });
  return state.town;
}

// ---- 猫のボタン ----
function tickCat(state, dt, rng) {
  if (state.cat > 0) {
    state.cat -= dt;
    if (state.cat <= 0) { state.cat = 0; state.catIn = nextCatIn(rng); }
    return;
  }
  if (state.runEarned < 200) return; // 店が動き出してから
  state.catIn -= dt;
  if (state.catIn <= 0) { state.catIn = 0; state.cat = CAT.stay; }
}
const nextCatIn = (rng) => CAT.every[0] + (CAT.every[1] - CAT.every[0]) * rng();
export function petCat(state, rng = Math.random) {
  if (!(state.cat > 0)) return null;
  state.cat = 0;
  state.catIn = nextCatIn(rng);
  state.stats.petted += 1;
  if (rng() < CAT.boostChance && state.stats.petted > 1) {
    state.boost = CAT.boostSec;
    return { kind: 'boost' };
  }
  const amount = Math.max(20, averageIncome(state) * CAT.coinSec);
  earn(state, amount);
  return { kind: 'coin', amount };
}

// ---- プレイヤーの操作（成功したら true か、結果） ----
export function handPower(state, id) {
  let share = 0;
  for (const i of ['hands1', 'hands2', 'hands3']) if (state.ideas[i]) share += IDEA[i].hands;
  return 1 + Math.floor(supplyOf(state, id) * share);
}
export function craft(state, id) {
  const p = state.products[id];
  if (!p || !p.unlocked) return 0;
  if (!orderActiveFor(state, id) && !wishNeeds(state, id) && p.stock >= shelfCap(state, id)) return 0;
  const n = handPower(state, id);
  putAway(state, id, n);
  state.stats.made += 1;
  return n;
}

// count 人まとめて雇うときの値段
export function hireCost(state, id, count = 1) {
  const n = state.products[id].crafters;
  const first = PRODUCT[id].hireBase * HIRE_GROWTH ** n;
  return Math.ceil((first * (HIRE_GROWTH ** count - 1)) / (HIRE_GROWTH - 1) - 1e-6);
}
export function maxHire(state, id) {
  const first = PRODUCT[id].hireBase * HIRE_GROWTH ** state.products[id].crafters;
  let n = Math.max(0, Math.floor(Math.log(1 + (state.coins * (HIRE_GROWTH - 1)) / first) / Math.log(HIRE_GROWTH)));
  while (n > 0 && hireCost(state, id, n) > state.coins) n--;
  return n;
}
// 次に速さが2倍になるまでの人数（節目をすべて越えたら10人ずつ）
export function toMilestone(state, id) {
  const n = state.products[id].crafters;
  return (nextMilestone(n) ?? n + 10) - n;
}
export function hire(state, id, count = 1) {
  const p = state.products[id];
  if (!p || !p.unlocked || !(count >= 1)) return false;
  const cost = hireCost(state, id, count);
  if (state.coins < cost) return false;
  state.coins -= cost;
  p.crafters += count;
  return true;
}

export function unlock(state, id) {
  const p = state.products[id];
  if (!p || p.unlocked || state.coins < PRODUCT[id].unlockCost) return false;
  state.coins -= PRODUCT[id].unlockCost;
  p.unlocked = true;
  p.waiting = 1;
  return true;
}
// 次に開ける商品（順番どおりに開く）
export const nextProduct = (state) => PRODUCTS.find((p) => !state.products[p.id].unlocked) ?? null;

export function upgradeCost(state, id) {
  const def = UPGRADE[id];
  return Math.ceil(def.base * def.growth ** state.upgrades[id]);
}
export function buyUpgrade(state, id) {
  if (!(id in state.upgrades)) return false;
  const cost = upgradeCost(state, id);
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.upgrades[id] += 1;
  return true;
}

export function ideaVisible(state, def) {
  if (state.ideas[def.id]) return false;
  if (def.product) {
    const p = state.products[def.product];
    return p.unlocked && p.crafters >= def.at;
  }
  const w = def.when;
  return (w.made ?? 0) <= state.stats.made && (w.orders ?? 0) <= state.stats.orders
    && (w.day ?? 0) <= totalDays(state) && (w.shelf ?? 0) <= state.upgrades.shelf
    && state.runEarned >= def.cost * 0.1;
}
export const visibleIdeas = (state) => IDEAS.filter((d) => ideaVisible(state, d)).sort((a, b) => a.cost - b.cost);
export function buyIdea(state, id) {
  const def = IDEA[id];
  if (!def || !ideaVisible(state, def) || state.coins < def.cost) return false;
  state.coins -= def.cost;
  state.ideas[id] = true;
  return true;
}

// 買える工夫を、安い順にまとめて取り入れる。取り入れた数を返す
export function affordableIdeas(state) {
  let left = state.coins;
  return visibleIdeas(state).filter((d) => d.cost <= left && (left -= d.cost, true));
}
export function buyIdeas(state) {
  return affordableIdeas(state).filter((d) => buyIdea(state, d.id)).length;
}

// ---- ゲストブック ----
export function guestProgress(state, g) {
  const w = g.when;
  if (w.product) {
    const s = starInfo(state, w.product);
    return [Math.min(s.stars, w.stars), w.stars];
  }
  const now = {
    sold: () => state.stats.sold, made: () => state.stats.made, orders: () => state.stats.orders,
    day: () => totalDays(state), moves: () => state.moves, away: () => state.stats.away, rain: () => state.stats.rain, petted: () => state.stats.petted, gifts: () => giftCount(state), shelfFull: () => state.stats.shelfFull,
    crafters: () => PRODUCTS.reduce((a, p) => a + state.products[p.id].crafters, 0),
    lit: () => litTowns(state).length,
    products: () => PRODUCTS.filter((p) => state.products[p.id].unlocked).length,
    bestStars: () => Math.max(...PRODUCTS.map((p) => starInfo(state, p.id).stars)),
  };
  if (w.light) return [isLit(state, w.light) ? 1 : 0, 1];
  const key = Object.keys(w)[0];
  return [Math.min(now[key](), w[key]), w[key]];
}
// 新しく書かれたものを返す
export function collectGuests(state) {
  const fresh = [];
  for (const g of GUESTBOOK) {
    if (state.guests[g.id]) continue;
    const [a, b] = guestProgress(state, g);
    if (a >= b) { state.guests[g.id] = Math.floor(state.stats.playSec) || 1; fresh.push(g); }
  }
  return fresh;
}

// ---- のれん分け ----
export const tiesFor = (earned) => Math.floor((earned / TIE_BASE) ** TIE_POWER + 1e-9);
export const earnedForTies = (n) => TIE_BASE * n ** (1 / TIE_POWER);
export const tiesOnMove = (state) => tiesFor(state.runEarned);
export const tiesLeft = (state) => state.ties - state.tiesSpent;

// 任せた店。同じ町に2軒目を出したら、前の弟子がそのまま両方をみる
export const shopDays = (state, shop) => Math.max(0, totalDays(state) - shop.day);
// 届く便りを、届く日（営業日の通し番号）つきで。古い順
const mailOf = (state, shop) => {
  const mail = APPRENTICES[shop.town].letters.map((text, i) => ({ day: shop.day + LETTER_DAYS[i], text }));
  const w = state.wishes[shop.town];
  if (w?.lit) LIT_LETTERS[shop.town].forEach((text, i) => mail.push({ day: Math.max(shop.day, w.litDay || 0) + LIT_LETTER_DAYS[i], text }));
  return mail.sort((a, b) => a.day - b.day);
};
export const lettersOf = (state, shop) => mailOf(state, shop).filter((m) => m.day <= totalDays(state)).map((m) => m.text);
export function parcelNow(state) {
  const n = Math.min(SHOP_MAX, state.shops.length);
  return n ? n * Math.max(PARCEL_MIN, averageIncome(state) * PARCEL_SEC) : 0;
}
// ちょうど今日届いた便り
const freshLetters = (state) => state.shops.flatMap((s) => mailOf(state, s).filter((m) => m.day === totalDays(state)).map((m) => ({ town: s.town, text: m.text })));

// 移れる町：行ったことのある町と、まだ行っていない次の町
export const visited = (state, id) => id === state.town || state.shops.some((s) => s.town === id);
export const newTown = (state) => TOWNS.find((t) => !visited(state, t.id)) ?? null;
export const canVisit = (state, id) => id !== state.town && (visited(state, id) || newTown(state)?.id === id);
// おすすめの行き先：まだの町 → 灯りのついていない町（はじまりの通りは最後）→ 順番どおり
export function nextTown(state) {
  const fresh = newTown(state);
  if (fresh) return fresh.id;
  const i = TOWNS.findIndex((t) => t.id === state.town);
  const round = TOWNS.map((_, k) => TOWNS[(i + 1 + k) % TOWNS.length].id).filter((id) => id !== state.town);
  return round.find((id) => id !== HOME && !isLit(state, id)) ?? (isLit(state, HOME) || state.town === HOME ? round[0] : HOME);
}

export function moveTown(state, to = nextTown(state)) {
  if (!canVisit(state, to)) return 0;
  const gain = tiesOnMove(state);
  if (gain < 1) return 0;
  const town = currentTown(state).id;
  if (!state.shops.some((s) => s.town === town)) state.shops.push({ town, day: totalDays(state) });
  state.ties += gain;
  state.moves += 1;
  state.town = to;
  Object.assign(state, {
    coins: 0, runEarned: 0, clock: 0, products: freshProducts(), upgrades: zeros(UPGRADES), ideas: {},
    order: null, orderIn: ORDER.firstIn, gift: null, giftTurn: false, cat: 0, catIn: CAT.firstIn, boost: 0, front: null, frontDay: 0,
  });
  state.stats.runSec = 0;
  applyKey(state);
  return gain;
}
// 前の店の鍵：はじめから職人がいる
function applyKey(state) {
  PRODUCTS.slice(0, state.keepsakes.key).forEach((d) => {
    const p = state.products[d.id];
    p.unlocked = true;
    p.crafters = Math.max(p.crafters, 10);
  });
}
export function keepsakeCost(state, id) {
  const def = KEEPSAKE[id];
  return Math.round(def.cost * def.growth ** state.keepsakes[id]);
}
export function buyKeepsake(state, id) {
  const def = KEEPSAKE[id];
  if (!def || state.keepsakes[id] >= def.max) return false;
  const cost = keepsakeCost(state, id);
  if (tiesLeft(state) < cost) return false;
  state.tiesSpent += cost;
  state.keepsakes[id] += 1;
  if (id === 'key') applyKey(state);
  return true;
}

// ---- セーブ ----
// at: どの時刻までの分が反映済みか（留守中の計算の起点になる）
export function serialize(state, at = Date.now()) {
  return JSON.stringify({ ...state, savedAt: at });
}

// 控えの文字。先頭の印で、途中までしか貼られていないものや別の文字を見分ける
const CODE = 'TCS1.';
export function toCode(state) {
  const body = btoa(serialize(state));
  return `${CODE}${body}.${body.length.toString(36)}`;
}
export function fromCode(text) {
  const [head, body, len] = String(text).replace(/\s+/g, '').split('.');
  if (`${head}.` !== CODE || !body || parseInt(len, 36) !== body.length) return null;
  try { const json = atob(body); return JSON.parse(json).products ? deserialize(json) : null; } catch { return null; }
}

// 古いセーブや壊れたセーブでも動くように、既定値で埋める
export function deserialize(json) {
  const base = createState();
  let data;
  try { data = JSON.parse(json); } catch { return base; }
  if (!data || typeof data !== 'object') return base;
  const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
  const int = (v, d = 0) => Math.floor(num(v, d));
  base.coins = num(data.coins);
  base.totalEarned = num(data.totalEarned);
  base.runEarned = num(data.runEarned, base.totalEarned); // version 1 には runEarned がない
  base.clock = num(data.clock);
  base.savedAt = num(data.savedAt, Date.now());
  base.orderIn = num(data.orderIn, ORDER.firstIn);
  base.cat = Math.min(CAT.stay, num(data.cat));
  base.catIn = num(data.catIn, CAT.firstIn);
  base.boost = Math.min(CAT.boostSec, num(data.boost));
  base.ties = int(data.ties);
  base.tiesSpent = Math.min(int(data.tiesSpent), base.ties);
  base.moves = int(data.moves);
  for (const k in ORDER_LINES) if (num(data.told?.[k], -1) >= 0) base.told[k] = int(data.told[k]);
  base.nights = Math.min(NIGHT_LOG.length, int(data.nights));
  for (const def of PRODUCTS) {
    const src = data.products?.[def.id];
    if (!src) continue;
    const p = base.products[def.id];
    p.unlocked = p.unlocked || src.unlocked === true;
    p.crafters = int(src.crafters);
    p.stock = num(src.stock);
    p.waiting = num(src.waiting);
    p.sold = int(src.sold);
    p.fans = num(src.fans, p.sold);
  }
  if (base.products[data.front]?.unlocked) { base.front = data.front; base.frontDay = int(data.frontDay); }
  if (Array.isArray(data.shops)) {
    for (const x of data.shops) if (x && APPRENTICES[x.town] && !base.shops.some((y) => y.town === x.town)) base.shops.push({ town: x.town, day: Math.max(1, int(x.day, 1)) });
  }
  base.town = TOWN[data.town] ? data.town : TOWNS[base.moves % TOWNS.length].id;
  for (const x of TOWNS) {
    const w = data.wishes?.[x.id];
    if (!w || typeof w !== 'object') continue;
    const stage = int(w.stage);
    base.wishes[x.id] = { stage, got: {}, half: w.half !== false, lit: w.lit === true && stage >= 3 };
    if (num(w.litDay)) base.wishes[x.id].litDay = int(w.litDay);
  }
  for (const id in base.wishes) { // 足した灯りの数が決まってから、届けた分を読む
    const need = wishNeed(base, id);
    for (const k in need) { const got = Math.min(need[k], num(data.wishes[id].got?.[k])); if (got) base.wishes[id].got[k] = got; }
  }
  for (const u of UPGRADES) base.upgrades[u.id] = int(data.upgrades?.[u.id]);
  for (const k of KEEPSAKES) base.keepsakes[k.id] = Math.min(k.max, int(data.keepsakes?.[k.id]));
  for (const i of IDEAS) if (data.ideas?.[i.id] === true) base.ideas[i.id] = true;
  for (const g of GUESTBOOK) if (num(data.guests?.[g.id])) base.guests[g.id] = data.guests[g.id];
  for (const k in base.stats) base.stats[k] = num(data.stats?.[k]);
  // 便りの仕組みができる前に任せた店
  if (!Array.isArray(data.shops)) for (const x of TOWNS.slice(0, base.moves)) if (!base.shops.some((y) => y.town === x.id)) base.shops.push({ town: x.id, day: base.stats.days + 1 });
  if (!data.stats) base.stats.sold = PRODUCTS.reduce((a, d) => a + base.products[d.id].sold, 0);
  for (const g of GIFTS) if (num(data.gifts?.[g.id])) base.gifts[g.id] = int(data.gifts[g.id]);
  for (const g of GIFTS) if (base.gifts[g.id] && num(data.fits?.[g.id])) { base.fits[g.id] = int(data.fits[g.id]); if (data.heard?.[g.id]) base.heard[g.id] = 1; }
  base.giftTurn = data.giftTurn === true;
  if (GIFT[data.gift]?.pair.every((id) => base.products[id].unlocked)) base.gift = data.gift;
  const o = base.gift ? null : data.order;
  if (o && PRODUCT[o.product] && base.products[o.product].unlocked && num(o.need) >= 1) {
    const who = regularOf(o.product).id;
    base.order = { product: o.product, who, line: int(o.line) % ORDER_LINES[who].length, need: int(o.need), got: Math.min(num(o.got), int(o.need)), accepted: o.accepted === true };
  }
  return base;
}
