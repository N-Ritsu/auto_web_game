// ロジックのテスト：node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, tick, advance, craft, hire, unlock, buyUpgrade, hireCost, upgradeCost,
  stockCap, serialize, deserialize, incomePerSec,
} from '../game/src/state.js';
import { PRODUCTS, OFFLINE_CAP_SEC } from '../game/src/data.js';
import { formatNumber } from '../game/src/format.js';

test('はじめは最初の商品だけ取り扱える', () => {
  const s = createState();
  assert.equal(s.products.candle.unlocked, true);
  assert.equal(s.products.bookmark.unlocked, false);
  assert.equal(s.coins, 0);
});

test('作った商品はお客さんに売れてコインになる', () => {
  const s = createState();
  assert.ok(craft(s, 'candle'));
  tick(s, 5);
  assert.ok(s.coins > 0);
  assert.ok(s.products.candle.stock < 1);
});

test('在庫は上限を超えない', () => {
  const s = createState();
  for (let i = 0; i < 1000; i++) craft(s, 'candle');
  assert.equal(s.products.candle.stock, stockCap(s));
  assert.equal(craft(s, 'candle'), false);
});

test('コインが足りないと職人を雇えない、足りれば雇えて値段が上がる', () => {
  const s = createState();
  assert.equal(hire(s, 'candle'), false);
  s.coins = 1000;
  const before = hireCost(s, 'candle');
  assert.ok(hire(s, 'candle'));
  assert.equal(s.products.candle.crafters, 1);
  assert.ok(hireCost(s, 'candle') > before);
  assert.equal(s.coins, 1000 - before);
});

test('職人がいれば放っておいても売上が出る', () => {
  const s = createState();
  s.coins = 100;
  hire(s, 'candle');
  const c0 = s.coins;
  tick(s, 10);
  assert.ok(s.coins > c0);
  assert.ok(incomePerSec(s) > 0);
});

test('取り扱い開始と改装', () => {
  const s = createState();
  assert.equal(unlock(s, 'bookmark'), false);
  s.coins = 1e6;
  assert.ok(unlock(s, 'bookmark'));
  assert.equal(unlock(s, 'bookmark'), false);
  const cost = upgradeCost(s, 'shelf');
  assert.ok(buyUpgrade(s, 'shelf'));
  assert.equal(stockCap(s), 50);
  assert.ok(upgradeCost(s, 'shelf') > cost);
  assert.equal(buyUpgrade(s, 'nope'), false);
});

test('留守中の売上は上限時間までしか計算しない', () => {
  const a = createState();
  const b = createState();
  for (const s of [a, b]) { s.coins = 1000; hire(s, 'candle'); hire(s, 'candle'); s.coins = 0; }
  advance(a, OFFLINE_CAP_SEC, 10);
  advance(b, OFFLINE_CAP_SEC * 10, 10);
  assert.ok(Math.abs(a.coins - b.coins) < 1e-6);
});

test('セーブして読み込むと同じ状態に戻る', () => {
  const s = createState();
  s.coins = 1234;
  hire(s, 'candle');
  buyUpgrade(s, 'shelf');
  const r = deserialize(serialize(s));
  assert.equal(r.coins, s.coins);
  assert.equal(r.products.candle.crafters, 1);
  assert.equal(r.upgrades.shelf, 1);
});

test('壊れたセーブや古いセーブでも起動できる', () => {
  for (const bad of ['', 'not json', 'null', '42', '{"coins":-5,"products":{"candle":{"crafters":"x"}}}']) {
    const s = deserialize(bad);
    assert.equal(s.coins, 0);
    assert.equal(s.products.candle.crafters, 0);
    assert.equal(Object.keys(s.products).length, PRODUCTS.length);
  }
});

test('数字の表示', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1500), '1.50K');
  assert.equal(formatNumber(2.5e6), '2.50M');
});
