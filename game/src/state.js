// ゲームのロジック（DOM に触らない純粋な処理）。tests/ から直接テストする。
import {
  PRODUCTS, UPGRADES, DEMAND_BASE, STOCK_CAP_BASE, HIRE_GROWTH, OFFLINE_CAP_SEC,
} from './data.js';

export function createState() {
  const products = {};
  for (const p of PRODUCTS) {
    products[p.id] = { unlocked: p.unlockCost === 0, crafters: 0, stock: 0, sold: 0 };
  }
  const upgrades = {};
  for (const u of UPGRADES) upgrades[u.id] = 0;
  return { version: 1, coins: 0, totalEarned: 0, products, upgrades, savedAt: Date.now() };
}

export const productDef = (id) => PRODUCTS.find((p) => p.id === id);

export function stockCap(state) {
  return STOCK_CAP_BASE + 25 * state.upgrades.shelf;
}
export function demandMult(state) {
  return Math.pow(1.5, state.upgrades.sign);
}
export function priceMult(state) {
  return Math.pow(1.25, state.upgrades.quality);
}
export function sellPrice(state, id) {
  return productDef(id).price * priceMult(state);
}
export function hireCost(state, id) {
  const def = productDef(id);
  return Math.ceil(def.hireBase * Math.pow(HIRE_GROWTH, state.products[id].crafters));
}
export function upgradeCost(state, id) {
  const def = UPGRADES.find((u) => u.id === id);
  return Math.ceil(def.base * Math.pow(def.growth, state.upgrades[id]));
}

// 1秒あたりの見込み売上（表示用）
export function incomePerSec(state) {
  let total = 0;
  for (const def of PRODUCTS) {
    const p = state.products[def.id];
    if (!p.unlocked) continue;
    const made = p.crafters / def.craftTime;
    const demand = DEMAND_BASE * demandMult(state);
    total += Math.min(made, demand) * sellPrice(state, def.id);
  }
  return total;
}

// dt 秒ぶん時間を進める。売れた金額を返す。
export function tick(state, dt) {
  if (!(dt > 0)) return 0;
  const cap = stockCap(state);
  const demand = DEMAND_BASE * demandMult(state) * dt;
  let earned = 0;
  for (const def of PRODUCTS) {
    const p = state.products[def.id];
    if (!p.unlocked) continue;
    p.stock = Math.min(cap, p.stock + (p.crafters * dt) / def.craftTime);
    const sold = Math.min(p.stock, demand);
    p.stock -= sold;
    p.sold += sold;
    earned += sold * sellPrice(state, def.id);
  }
  state.coins += earned;
  state.totalEarned += earned;
  return earned;
}

// 長い時間を進める（留守中の売上）。上限 OFFLINE_CAP_SEC。
export function advance(state, seconds, step = 1) {
  const total = Math.min(Math.max(0, seconds), OFFLINE_CAP_SEC);
  let earned = 0;
  for (let t = 0; t < total; t += step) earned += tick(state, Math.min(step, total - t));
  return earned;
}

// ---- プレイヤーの操作（成功したら true） ----
export function craft(state, id) {
  const p = state.products[id];
  if (!p || !p.unlocked) return false;
  if (p.stock >= stockCap(state)) return false;
  p.stock = Math.min(stockCap(state), p.stock + 1);
  return true;
}

export function hire(state, id) {
  const p = state.products[id];
  if (!p || !p.unlocked) return false;
  const cost = hireCost(state, id);
  if (state.coins < cost) return false;
  state.coins -= cost;
  p.crafters += 1;
  return true;
}

export function unlock(state, id) {
  const p = state.products[id];
  const def = productDef(id);
  if (!p || p.unlocked || state.coins < def.unlockCost) return false;
  state.coins -= def.unlockCost;
  p.unlocked = true;
  return true;
}

export function buyUpgrade(state, id) {
  if (!(id in state.upgrades)) return false;
  const cost = upgradeCost(state, id);
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.upgrades[id] += 1;
  return true;
}

// ---- セーブ ----
export function serialize(state) {
  return JSON.stringify({ ...state, savedAt: Date.now() });
}

// 古いセーブや壊れたセーブでも動くように、既定値で埋める
export function deserialize(json) {
  const base = createState();
  let data;
  try { data = JSON.parse(json); } catch { return base; }
  if (!data || typeof data !== 'object') return base;
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
  base.coins = num(data.coins, 0);
  base.totalEarned = num(data.totalEarned, 0);
  base.savedAt = num(data.savedAt, Date.now());
  for (const def of PRODUCTS) {
    const src = data.products?.[def.id];
    if (!src) continue;
    const p = base.products[def.id];
    p.unlocked = p.unlocked || src.unlocked === true;
    p.crafters = Math.floor(num(src.crafters, 0));
    p.stock = num(src.stock, 0);
    p.sold = num(src.sold, 0);
  }
  for (const u of UPGRADES) base.upgrades[u.id] = Math.floor(num(data.upgrades?.[u.id], 0));
  return base;
}
