// ロジックのテスト：node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as S from '../game/src/state.js';
import { PRODUCTS, IDEAS, TOWNS, KEEPSAKES, TEXT, UPGRADES, PHASES, DAY_SEC, DAY_KINDS, DAY_FAVOR, CAT, OFFLINE_CAP_SEC, WAITING_MAX, ORDER } from '../game/src/data.js';
import { GUESTBOOK, REGULARS, SHOP_NOTES, ORDER_LINES, ORDER_THANKS, APPRENTICES, LETTER_DAYS } from '../game/src/story.js';
import { formatNumber, formatCost, formatTime, formatCount } from '../game/src/format.js';
import { playRun, makeRng } from './sim.js';

const { createState, tick, advance, craft, hire, unlock, buyUpgrade } = S;
const rich = (coins = 1e6) => { const s = createState(); s.coins = coins; return s; };
const run = (s, sec, step = 0.1) => { let earned = 0; for (let t = 0; t < sec - 1e-9; t += step) earned += tick(s, step, () => 0.5).earned; return earned; };

test('はじめは最初の商品だけ取り扱える', () => {
  const s = createState();
  assert.equal(s.products.candle.unlocked, true);
  assert.equal(s.products.bookmark.unlocked, false);
  assert.equal(s.coins, 0);
});

test('待っている人がいれば、作ったものはすぐ売れる', () => {
  const s = createState();
  run(s, 3);
  assert.ok(s.products.candle.waiting >= 1);
  assert.equal(s.coins, 0);
  assert.equal(craft(s, 'candle'), 1);
  const r = tick(s, 0.02);
  assert.equal(r.sales.candle, 1);
  assert.equal(s.coins, 1);
});

test('待ってくれる人数には上限がある', () => {
  const s = createState();
  run(s, 60);
  assert.ok(s.products.candle.waiting <= WAITING_MAX);
});

test('棚の上限を超えない。いっぱいなら手でも作れない', () => {
  const s = createState();
  for (let i = 0; i < 1000; i++) craft(s, 'candle');
  assert.equal(s.products.candle.stock, S.shelfCap(s, 'candle'));
  assert.equal(craft(s, 'candle'), 0);
  assert.equal(S.statusOf(s, 'candle'), 'full');
});

test('雇う：足りないと雇えず、まとめても1人ずつと同じ値段', () => {
  const s = createState();
  assert.equal(hire(s, 'candle'), false);
  s.coins = 1e6;
  let sum = 0;
  const c = structuredClone(s);
  for (let i = 0; i < 10; i++) { sum += S.hireCost(c, 'candle'); hire(c, 'candle'); }
  const bulk = S.hireCost(s, 'candle', 10);
  assert.ok(Math.abs(sum - bulk) <= 10, `${sum} と ${bulk}`);
  assert.ok(hire(s, 'candle', 10));
  assert.equal(s.products.candle.crafters, 10);
  assert.equal(hire(s, 'candle', 0), false);
});

test('最大まで雇う：ちょうど買える数になる', () => {
  for (const coins of [0, 7, 8, 9, 100, 12345, 1e9, 1e15]) {
    const s = rich(coins);
    const n = S.maxHire(s, 'candle');
    if (n) assert.ok(S.hireCost(s, 'candle', n) <= coins);
    assert.ok(S.hireCost(s, 'candle', n + 1) > coins);
  }
});

test('職人の節目で速さが2倍になる', () => {
  const s = createState();
  s.products.candle.crafters = 9; const a = S.supplyOf(s, 'candle') / 9;
  s.products.candle.crafters = 10; const b = S.supplyOf(s, 'candle') / 10;
  assert.ok(Math.abs(b / a - 2) < 1e-9);
  assert.equal(S.nextMilestone(10), 25);
  assert.equal(S.nextMilestone(1e9), null);
});

test('★：売れた数で増え、欲しい人が2倍。進みは0〜1', () => {
  const s = createState(); const p = s.products.candle;
  const base = S.baseDemandOf(s, 'candle'); let last = 0;
  for (let f = 0; f < 1e6; f = Math.ceil(f * 1.07 + 1)) {
    p.fans = f; const i = S.starInfo(s, 'candle');
    assert.ok(i.t >= 0 && i.t <= 1 && i.stars >= last && i.next > f, `fans ${f}`);
    last = i.stars;
  }
  p.fans = PRODUCTS[0].fans;
  assert.equal(S.starInfo(s, 'candle').stars, 1);
  assert.equal(S.baseDemandOf(s, 'candle'), base * 2);
});

test('時間帯：1日が一周し、夕方は欲しい人が増える', () => {
  assert.equal(S.phaseAt(0).id, 'morning');
  assert.equal(S.phaseAt(DAY_SEC - 0.01).id, 'night');
  assert.equal(S.phaseAt(DAY_SEC).id, 'morning');
  const s = createState(); const day = S.demandOf(s, 'candle');
  s.clock = PHASES[0].sec + PHASES[1].sec + 1;
  assert.equal(S.demandOf(s, 'candle'), day * 2);
  s.ideas.music = true;
  assert.equal(S.demandOf(s, 'candle'), day * 3);
  s.clock = DAY_SEC - 1;
  assert.equal(S.demandOf(s, 'candle'), day / 2);
  s.ideas.lanterns = true;
  assert.equal(S.demandOf(s, 'candle'), day);
});

test('夜に貯めた在庫が夕方に売れる（棚を増やす意味がある）', () => {
  const sim = (shelf) => {
    const s = createState(); s.upgrades.shelf = shelf; s.products.candle.crafters = 8; // 作る速さ 4/秒、欲しい人 3/秒（夕方 6）
    s.products.candle.fans = -1e9; // ★を止めて比べる
    let e = 0; for (let t = 0; t < DAY_SEC * 3; t += 0.5) { s.orderIn = 1e9; e += tick(s, 0.5).earned; } return e;
  };
  assert.ok(sim(4) > sim(0) * 1.05, `${sim(4)} と ${sim(0)}`);
});

test('細かく進めても、まとめて進めても、売上はほぼ同じ', () => {
  const make = () => { const s = createState(); s.products.candle.crafters = 3; s.orderIn = 1e9; return s; };
  const a = make(); const b = make();
  const ea = run(a, 300, 0.02); const eb = advance(b, 300).earned;
  assert.ok(Math.abs(ea - eb) / ea < 0.03, `${ea} と ${eb}`);
});

test('取り扱い開始と改装', () => {
  const s = createState();
  assert.equal(unlock(s, 'bookmark'), false);
  assert.equal(S.nextProduct(s).id, 'bookmark');
  s.coins = 1e6;
  assert.ok(unlock(s, 'bookmark'));
  assert.equal(unlock(s, 'bookmark'), false);
  for (const u of UPGRADES) {
    const cost = S.upgradeCost(s, u.id); const before = s.coins;
    assert.ok(buyUpgrade(s, u.id));
    assert.equal(s.coins, before - cost);
    assert.ok(S.upgradeCost(s, u.id) > cost);
  }
  assert.equal(buyUpgrade(s, 'nope'), false);
});

test('工夫：条件を満たすと見え、一度だけ買え、値段が上がる', () => {
  const s = rich(1e12);
  assert.equal(S.buyIdea(s, 'candle1'), false);
  hire(s, 'candle', 5);
  assert.ok(S.visibleIdeas(s).some((d) => d.id === 'candle1'));
  const before = S.sellPrice(s, 'candle');
  assert.ok(S.buyIdea(s, 'candle1'));
  assert.equal(S.sellPrice(s, 'candle'), before * 2);
  assert.equal(S.buyIdea(s, 'candle1'), false);
  assert.equal(S.buyIdea(s, 'nope'), false);
});

test('手で作る量は、工夫で職人の速さに応じて増える', () => {
  const s = createState(); s.products.candle.crafters = 200; s.upgrades.shelf = 5;
  assert.equal(S.handPower(s, 'candle'), 1);
  s.ideas.hands1 = true;
  assert.ok(S.handPower(s, 'candle') > 100);
});

test('特別注文：来る → 引き受ける → 届けるとコインとファンが増える', () => {
  const s = rich(1e5); hire(s, 'candle', 5);
  run(s, ORDER.firstIn + 1);
  assert.ok(s.order && !s.order.accepted);
  const { need } = s.order; const reward = S.orderReward(s);
  assert.ok(need >= ORDER.min && Number.isInteger(need) && reward > 0);
  run(s, 60);
  assert.ok(s.order, '引き受けるまで待ってくれる');
  assert.ok(S.acceptOrder(s));
  assert.equal(S.acceptOrder(s), false);
  const fans = s.products.candle.fans; let done = null;
  for (let t = 0; t < 300 && !done; t += 0.1) done = tick(s, 0.1).order;
  assert.ok(done);
  assert.equal(s.order, null);
  assert.equal(s.stats.orders, 1);
  assert.ok(s.products.candle.fans >= fans + need * ORDER.fans);
});

test('引き受けた注文は、手で作っても進む。棚がいっぱいでも作れる', () => {
  const s = createState(); s.products.candle.crafters = 3; run(s, ORDER.firstIn + 1);
  S.acceptOrder(s);
  s.products.candle.stock = S.shelfCap(s, 'candle'); s.order.got = 0; s.order.need = 50;
  assert.equal(craft(s, 'candle'), 1);
  assert.equal(s.order.got, 1);
});

test('今日の出来事：1日目は晴れ、2日目は雨。好まれる商品だけ値段が上がる', () => {
  const s = createState();
  assert.equal(S.dayKind(s).id, 'clear');
  const base = S.sellPrice(s, 'candle'); const other = S.sellPrice(s, 'bookmark');
  s.clock = DAY_SEC + 1;
  assert.equal(S.dayKind(s).id, 'rain');
  assert.equal(S.sellPrice(s, 'candle'), base * DAY_FAVOR);
  assert.equal(S.sellPrice(s, 'bookmark'), other);
  // どの町でも、どの出来事もいずれ来て、晴れの日が一番多い
  for (let m = 0; m < 6; m++) {
    s.moves = m; const n = {};
    for (let d = 3; d < 303; d++) { const k = S.dayKind(s, d).id; n[k] = (n[k] || 0) + 1; }
    for (const k of DAY_KINDS) assert.ok(n[k.id] >= 10, `${m} ${k.id} ${n[k.id]}`);
    assert.equal(Object.entries(n).sort((a, b) => b[1] - a[1])[0][0], 'clear');
  }
});

test('猫：しばらくすると来て、放っておくと帰り、押すとお礼。二重に押せない', () => {
  const s = createState(); s.products.candle.crafters = 5; s.runEarned = 300;
  assert.equal(S.petCat(s), null);
  run(s, CAT.firstIn + 1);
  assert.ok(s.cat > 0);
  const before = s.coins;
  const g = S.petCat(s, () => 0);
  assert.equal(g.kind, 'coin');
  assert.ok(s.coins > before && g.amount > 0);
  assert.equal(S.petCat(s), null);
  run(s, CAT.every[0] + 2 + CAT.stay * 0); s.cat = 5;
  const speed = S.supplyOf(s, 'candle');
  assert.equal(S.petCat(s, () => 0).kind, 'boost');
  assert.equal(S.supplyOf(s, 'candle'), speed * CAT.boost);
  run(s, CAT.boostSec + 1);
  assert.equal(s.boost, 0);
  s.cat = 1; run(s, 2); assert.equal(s.cat, 0);
  assert.ok(s.catIn > 0);
});

test('ゲストブック：条件を満たすと1回だけ書かれ、値段が上がる', () => {
  const s = createState();
  assert.equal(S.collectGuests(s).length, 0);
  const p0 = S.sellPrice(s, 'candle');
  s.products.candle.fans = PRODUCTS[0].fans;
  const got = S.collectGuests(s);
  assert.ok(got.some((g) => g.id === 'hazel1'));
  assert.equal(S.collectGuests(s).length, 0);
  assert.ok(S.sellPrice(s, 'candle') > p0);
});

test('ゲストブックは全部、条件を調べられて、いつか埋められる', () => {
  const s = createState();
  for (const g of GUESTBOOK) { const [a, b] = S.guestProgress(s, g); assert.ok(Number.isFinite(a) && b > 0, g.id); }
  for (const p of PRODUCTS) Object.assign(s.products[p.id], { unlocked: true, crafters: 100, fans: 1e12 });
  Object.assign(s.stats, { sold: 1e9, made: 1e4, orders: 100, days: 100, away: 9, shelfFull: 1, rain: 1, petted: 99 }); s.moves = 9;
  S.collectGuests(s);
  assert.equal(Object.keys(s.guests).length, GUESTBOOK.length);
  assert.equal(new Set(GUESTBOOK.map((g) => g.id)).size, GUESTBOOK.length);
});

test('のれん分け：残るものと、新しくなるもの', () => {
  const s = rich(5e5);
  assert.equal(S.moveTown(s), 0);
  hire(s, 'candle', 5); S.collectGuests(s); s.stats.orders = 7;
  s.runEarned = S.earnedForTies(9) * 1.0001;
  const guests = Object.keys(s.guests).length;
  assert.equal(S.moveTown(s), 9);
  assert.equal(s.coins, 0); assert.equal(s.runEarned, 0); assert.equal(s.products.candle.crafters, 0);
  assert.equal(s.moves, 1); assert.equal(s.ties, 9); assert.equal(s.stats.orders, 7);
  assert.equal(Object.keys(s.guests).length, guests);
  assert.equal(S.currentTown(s).id, 'harbor');
  assert.ok(S.isFavorite(s, 'mug'));
  const price = S.sellPrice(s, 'candle');
  assert.ok(S.buyKeepsake(s, 'key'));
  assert.equal(s.products.candle.crafters, 10);
  assert.equal(S.tiesLeft(s), 7);
  assert.equal(S.sellPrice(s, 'candle'), price, 'ご縁を使っても値段は下がらない');
});

test('任せた店：便りが日を追って届き、毎朝の仕送りがある', () => {
  const s = createState(); s.runEarned = S.earnedForTies(1) * 1.01; s.stats.days = 5;
  S.moveTown(s);
  assert.deepEqual(s.shops, [{ town: 'lantern', day: 6 }]);
  assert.equal(S.lettersOf(s, s.shops[0]).length, 0);
  let letters = 0;
  for (let d = 1; d <= 20; d++) {
    s.clock = d * DAY_SEC - 0.05; s.order = null; s.orderIn = 1e9;
    const r = tick(s, 0.1);
    assert.ok(r.newDay && r.parcel > 0 && r.earned >= r.parcel);
    assert.equal(r.letters.length, LETTER_DAYS.includes(d) ? 1 : 0);
    letters += r.letters.length;
  }
  assert.equal(letters, 4);
  assert.equal(S.lettersOf(s, s.shops[0]).length, 4);
  // 同じ町に戻っても、店は増えない
  s.moves = 6; s.runEarned = S.earnedForTies(1) * 1.01; S.moveTown(s);
  assert.equal(s.shops.length, 1);
});

test('便りの仕組みができる前のセーブでも、任せた店が並ぶ', () => {
  const s = S.deserialize(JSON.stringify({ moves: 2, stats: { days: 30 } }));
  assert.deepEqual(s.shops.map((x) => x.town), ['lantern', 'harbor']);
  assert.equal(S.deserialize('{"shops":[{"town":"x"},null,{"town":"hill"},{"town":"hill"}]}').shops.length, 1);
});

test('形見の品は上限まで。上限を超えて買えない', () => {
  const s = createState(); s.ties = 1e12;
  for (const k of KEEPSAKES) { for (let i = 0; i < k.max; i++) assert.ok(S.buyKeepsake(s, k.id), k.id); assert.equal(S.buyKeepsake(s, k.id), false); }
});

test('留守中の売上は上限時間まで。注文は増えない', () => {
  const make = () => { const s = createState(); s.products.candle.crafters = 5; return s; };
  const a = make(); const b = make();
  const ra = advance(a, OFFLINE_CAP_SEC); const rb = advance(b, OFFLINE_CAP_SEC * 10);
  assert.equal(ra.earned, rb.earned);
  assert.equal(rb.seconds, OFFLINE_CAP_SEC);
  assert.equal(a.order, null);
  assert.equal(a.orderIn, ORDER.firstIn);
  assert.equal(advance(a, -5).earned, 0);
});

test('セーブして読み込むと同じ状態に戻る', () => {
  const s = createState();
  playRun(s, { maxSec: 400 });
  s.keepsakes.bell = 2; s.ties = 5; s.tiesSpent = 3;
  const r = S.deserialize(S.serialize(s, 1234));
  assert.equal(r.savedAt, 1234);
  r.savedAt = s.savedAt;
  assert.deepEqual(r, JSON.parse(JSON.stringify(s)));
});

test('最初の版（version 1）のセーブを引き継げる', () => {
  const old = { version: 1, coins: 48230, totalEarned: 251000, savedAt: 5, products: { candle: { unlocked: true, crafters: 24, stock: 31, sold: 9000.4 }, mug: { unlocked: true, crafters: 8, stock: 1, sold: 600 } }, upgrades: { sign: 2, shelf: 1, quality: 2 } };
  const s = S.deserialize(JSON.stringify(old));
  assert.equal(s.coins, 48230); assert.equal(s.runEarned, 251000);
  assert.equal(s.products.candle.crafters, 24); assert.equal(s.products.candle.fans, 9000);
  assert.equal(s.upgrades.sign, 2); assert.equal(s.upgrades.bench, 0); assert.equal(s.stats.sold, 9600);
  tick(s, 1); assert.ok(Number.isFinite(s.coins));
});

test('壊れたセーブでも起動できる', () => {
  for (const bad of ['', 'not json', 'null', '42', '[]', '{"coins":-5,"products":{"candle":{"crafters":"x"}}}', '{"order":{"product":"globe","need":5}}', '{"order":{"product":"candle","need":"x"}}', '{"stats":7,"guests":3,"ideas":null,"clock":-1}']) {
    const s = S.deserialize(bad);
    assert.equal(s.coins, 0); assert.equal(s.order, null);
    assert.equal(Object.keys(s.products).length, PRODUCTS.length);
    tick(s, 1); S.collectGuests(s);
    assert.ok(Number.isFinite(s.coins) && Number.isFinite(s.clock));
  }
});

test('文言は英語と日本語がそろっている', () => {
  const both = (x, where) => { assert.ok(x && x.en && x.ja, `${where} に en / ja がない`); };
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(TEXT)) { both(v, `TEXT.${k}`); assert.equal(vars(v.en), vars(v.ja), `TEXT.${k} の {} が違う`); }
  for (const p of PRODUCTS) { both(p.name, p.id); both(p.mark, p.id); }
  for (const i of IDEAS) { both(i.name, i.id); both(i.note, i.id); if (!i.product) both(i.mark, i.id); }
  for (const k of DAY_KINDS) if (k.fav.length) { both(k.mark, k.id); both(k.note, k.id); }
  for (const x of [...TOWNS, ...KEEPSAKES, ...UPGRADES, ...DAY_KINDS]) both(x.name, x.id);
  for (const g of GUESTBOOK) both(g.text, g.id);
  for (const n of SHOP_NOTES) both(n.by, n.id);
  for (const r of REGULARS) { both(r.name, r.id); both(r.who, r.id); for (const l of ORDER_LINES[r.id]) { both(l, r.id); assert.ok(l.en.includes('{n}') && l.ja.includes('{n}')); } }
  for (const x of TOWNS) { const a = APPRENTICES[x.id]; both(a.name, x.id); assert.equal(a.letters.length, LETTER_DAYS.length); a.letters.forEach((l) => both(l, x.id)); }
  ORDER_THANKS.forEach((x, i) => both(x, `thanks${i}`));
  // アイコンは1文字
  for (const x of [...PRODUCTS, ...UPGRADES, ...KEEPSAKES, ...IDEAS.filter((i) => i.mark)]) { assert.equal([...x.mark.en].length, 1); assert.equal([...x.mark.ja].length, 1); }
});

test('同梱の字体に、使っている字がすべて入っている（足りなければ tools/font.py を実行）', () => {
  const have = new Set(readFileSync(new URL('../game/fonts/chars.txt', import.meta.url), 'utf8'));
  const dir = new URL('../game/src/', import.meta.url);
  const missing = new Set();
  for (const f of ['data.js', 'story.js', 'format.js']) for (const c of readFileSync(new URL(f, dir), 'utf8')) if (c > ' ' && !have.has(c)) missing.add(c);
  assert.equal([...missing].join(''), '');
  assert.ok(readdirSync(dir).length > 5);
});

test('数字の表示', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(1.5), '1.5');
  assert.equal(formatNumber(9.99), '9.9');
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1500), '1.50K');
  assert.equal(formatNumber(999999), '999K');
  assert.equal(formatNumber(2.5e6), '2.50M');
  assert.equal(formatNumber(1e60).includes('e'), true);
  assert.equal(formatCost(10.2), '11');
  assert.equal(formatCost(1234), '1.24K');
  assert.equal(formatCost(8000), '8.00K');
  assert.equal(formatCount(15000), '15,000');
  assert.equal(formatTime(3 * 3600, 'ja'), '3時間');
  assert.equal(formatTime(3 * 3600 + 120, 'en'), '3h 2m');
  assert.equal(formatTime(59, 'en'), '59 sec');
});

test('序盤の進み：最初の5分に、次々と新しいことが起きる', () => {
  const s = createState(); const at = {};
  playRun(s, { maxSec: 600, clicks: 2, think: 2, onEvent: (t, kind, name) => { at[name] ??= t; at[kind] ??= t; } });
  assert.ok(at['hire:candle'] <= 20, `最初の職人 ${at['hire:candle']}秒`);
  assert.ok(at['open:bookmark'] <= 120, `2つ目の商品 ${at['open:bookmark']}秒`);
  assert.ok(at['open:mug'] <= 300, `3つ目の商品 ${at['open:mug']}秒`);
  assert.ok(at['open:notebook'] <= 540, `4つ目の商品 ${at['open:notebook']}秒`);
  assert.ok(at.star <= 60 && at.order <= 120);
});

test('乱数は同じ種なら同じ並び（ボットの再現用）', () => {
  const a = makeRng(3); const b = makeRng(3);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
