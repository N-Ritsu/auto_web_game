// ロジックのテスト：node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as S from '../game/src/state.js';
import { PRODUCTS, IDEAS, TOWNS, KEEPSAKES, TEXT, UPGRADES, PHASES, DAY_SEC, DAY_KINDS, DAY_FAVOR, CAT, OFFLINE_CAP_SEC, WAITING_MAX, ORDER, LIGHTS, WISH_NEEDS } from '../game/src/data.js';
import { MURMURS, murmur } from '../game/src/murmurs.js';
import { GIFTS, GIFT_SAID, GIFT_BONUS, giftKey } from '../game/src/gifts.js';
import { GUESTBOOK, REGULARS, SHOP_NOTES, ORDER_LINES, REGULAR_THANKS, APPRENTICES, LETTER_DAYS, LIT_LETTERS, LIT_LETTER_DAYS, NIGHT_LOG, NIGHT_KITTEN, WISHES, FINALE } from '../game/src/story.js';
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

test('まとめて：買える工夫だけを安い順に取り入れ、節目までの人数が合う', () => {
  const s = rich(0); s.runEarned = 1e9; Object.assign(s.products.candle, { crafters: 50 }); s.stats.made = 50;
  const c = S.visibleIdeas(s).map((d) => d.cost); s.coins = c[0] + c[1] + 1;
  assert.equal(S.affordableIdeas(s).length, 2); assert.equal(S.buyIdeas(s), 2); assert.ok(Math.abs(s.coins - 1) < 1e-6);
  assert.equal(S.buyIdeas(s), 0);
  assert.equal(S.toMilestone(s, 'candle'), 50); s.products.candle.crafters = 9; assert.equal(S.toMilestone(s, 'candle'), 1);
  s.products.candle.crafters = 700; assert.equal(S.toMilestone(s, 'candle'), 10);
});

test('夜番の日誌：1時間以上の留守ごとに1つ進み、最後に子猫が来る', () => {
  const s = createState();
  assert.equal(S.writeNight(s, 3599), 0);
  for (let i = 1; i <= NIGHT_LOG.length; i++) { assert.equal(S.hasKitten(s), i > NIGHT_KITTEN); assert.equal(S.writeNight(s, 4000), i); }
  assert.equal(S.writeNight(s, 1e6), 0); assert.ok(S.hasKitten(s));
  assert.equal(S.deserialize(S.serialize(s)).nights, NIGHT_LOG.length);
  assert.equal(S.deserialize('{"nights":999}').nights, NIGHT_LOG.length);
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

test('注文の台詞：同じ台詞は続かず、結末にふれる台詞は物語が進んでから', () => {
  const s = createState(); s.products.pen.unlocked = true; s.products.pen.crafters = 5; const ready = PRODUCTS.filter((p) => p.id === 'pen'); const rng = makeRng(3);
  const seen = new Set(); let last = -1;
  for (let i = 0; i < 80; i++) { const o = S.makeOrder(s, ready, rng); assert.notEqual(o.line, last); assert.ok(!ORDER_LINES.wren[o.line].after); last = o.line; seen.add(o.line); }
  s.guests.wren4 = 1; for (let i = 0; i < 200; i++) seen.add(S.makeOrder(s, ready, rng).line);
  assert.equal(seen.size, ORDER_LINES.wren.length);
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
  Object.assign(s.stats, { sold: 1e9, made: 1e4, orders: 100, days: 100, away: 9, shelfFull: 1, rain: 1, petted: 99 }); s.moves = 9; for (const g of GIFTS) s.gifts[g.id] = 1;
  for (const t of TOWNS) s.wishes[t.id] = { stage: 3, got: {}, half: true, lit: true };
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
  for (const to of ['harbor', 'lantern', 'harbor']) { s.town = to === 'harbor' ? 'lantern' : 'harbor'; s.runEarned = S.earnedForTies(1) * 1.01; assert.ok(S.moveTown(s, to)); }
  assert.deepEqual(s.shops.map((x) => x.town), ['lantern', 'harbor']);
});

test('灯りをつけた町からは、その後の便りも届く', () => {
  const s = createState(); s.stats.days = 20; s.moves = 2; s.town = 'maple'; s.shops = [{ town: 'harbor', day: 10 }];
  s.wishes.harbor = { stage: 3, got: {}, half: true, lit: true, litDay: 9 };
  assert.equal(S.lettersOf(s, s.shops[0]).length, 3 + LIT_LETTER_DAYS.length); // 11日目：1・4・9日目と、灯りの2通
  // 後から灯りをつけたら、その日から数える
  s.wishes.harbor.litDay = 21; assert.equal(S.lettersOf(s, s.shops[0]).length, 3);
  let got = 0;
  for (let d = 1; d <= 8; d++) { s.clock = d * DAY_SEC - 0.05; s.order = null; s.orderIn = 1e9; got += tick(s, 0.1).letters.length; }
  assert.equal(got, 1 + 2); // 16日目の1通と、灯りの2通
  assert.equal(S.deserialize(S.serialize(s)).wishes.harbor.litDay, 21);
});

test('便りの仕組みができる前のセーブでも、任せた店が並ぶ', () => {
  const s = S.deserialize(JSON.stringify({ moves: 2, stats: { days: 30 } }));
  assert.deepEqual(s.shops.map((x) => x.town), ['lantern', 'harbor']);
  assert.equal(S.deserialize('{"shops":[{"town":"x"},null,{"town":"hill"},{"town":"hill"}]}').shops.length, 1);
});

// ---- 町の願い ----
const litAll = (s, ids) => { for (const id of ids) s.wishes[id] = { stage: 3, got: {}, half: true, lit: true }; return s; };
const FIVE = TOWNS.map((t) => t.id).filter((id) => id !== 'lantern');
function atTown(town) { // 商品を2つ置いて、その町にいる
  const s = createState(); s.town = town; s.moves = 1; s.products.bookmark.unlocked = true; s.orderIn = s.catIn = 1e12;
  return s;
}

test('町の願い：頼まれ、届け、段階が進み、自分で灯りをつける', () => {
  const s = atTown('harbor');
  s.products.bookmark.unlocked = false; assert.equal(S.wishInfo(s).phase, 'none'); assert.equal(S.acceptWish(s), false);
  s.products.bookmark.unlocked = true; assert.equal(S.wishInfo(s).phase, 'ask');
  assert.ok(S.acceptWish(s)); assert.equal(S.acceptWish(s), false);
  Object.values(s.products).forEach((p) => { p.unlocked = true; });
  for (let st = 0; st < 3; st++) {
    assert.deepEqual([S.wishInfo(s).phase, S.wishInfo(s).stage], ['work', st]);
    assert.equal(S.lightUp(s), null);
    const need = S.wishNeed(s); for (const id in need) s.wishes.harbor.got[id] = need[id];
    assert.deepEqual(tick(s, 0.1).wish, { town: 'harbor', stage: st + 1 });
  }
  assert.equal(S.wishInfo(s).phase, 'ready'); assert.equal(tick(s, 0.1).wish, null);
  assert.equal(S.collectGuests(s).some((g) => g.id === 'n_l_harbor'), false);
  assert.equal(S.lightUp(s), 'harbor'); assert.equal(S.lightUp(s), null);
  assert.ok(S.collectGuests(s).some((g) => g.id === 'n_l_harbor'));
  assert.equal(S.wishInfo(s).phase, 'lit');
});

test('町の願い：作った分の半分が届き、止めると棚からあふれた分だけ届く', () => {
  const s = atTown('harbor'); S.acceptWish(s);
  Object.assign(s.products.mug, { unlocked: true, crafters: 5, waiting: 0 }); s.clock = 200;
  const made = S.supplyOf(s, 'mug') * 10;
  for (let i = 0; i < 100; i++) tick(s, 0.1);
  assert.ok(Math.abs(s.wishes.harbor.got.mug - made / 2) < 1e-6);
  assert.equal(S.shelfSupplyOf(s, 'mug'), S.supplyOf(s, 'mug') / 2);
  S.toggleWishHalf(s); s.wishes.harbor.got = {};
  s.products.mug.stock = 0; tick(s, 0.1); assert.equal(s.wishes.harbor.got.mug, undefined);
  s.products.mug.stock = S.shelfCap(s, 'mug'); s.products.mug.waiting = 0;
  assert.ok(S.craft(s, 'mug') > 0); // 棚がいっぱいでも、町のために作れる
  assert.ok(s.wishes.harbor.got.mug > 0);
  // 頼まれた数より多くは届けない
  s.wishes.harbor.got.mug = 7999.5; s.wishes.harbor.half = true; s.products.mug.stock = 0; S.craft(s, 'mug');
  assert.equal(s.wishes.harbor.got.mug, 8000);
});

test('はじまりの通りの願いは、五つの町に灯りがついてから。その後も灯りを足せる', () => {
  const s = createState(); s.products.bookmark.unlocked = true;
  assert.equal(S.wishInfo(s).phase, 'none');
  s.moves = 1; assert.equal(S.wishInfo(s).phase, 'later');
  litAll(s, FIVE); assert.equal(S.wishInfo(s).phase, 'ask');
  const p0 = S.sellPrice(s, 'candle');
  litAll(s, ['lantern']); assert.equal(S.sellPrice(s, 'candle'), p0 * 2);
  let before = 0;
  for (let i = 1; i <= 7; i++) {
    const w = S.wishInfo(s); assert.equal(w.phase, 'work');
    const need = S.wishNeed(s); for (const id in need) s.wishes.lantern.got[id] = need[id];
    if ((i - 1) % 3 === 0) { assert.ok(need.candle > before); before = need.candle; }
    tick(s, 0.1); assert.equal(S.extraLights(s), i);
  }
});

test('灯りのごほうびは、それぞれの仕組みを強くする', () => {
  const s = createState(); s.guests.hazel1 = 1; s.clock = DAY_SEC + 1;
  s.order = { product: 'candle', who: 'hazel', line: 0, need: 10, got: 0, accepted: false };
  const a = [S.orderReward(s), S.guestBonus(s), S.phaseDemand(s, 'evening'), S.dayFavor(s)];
  litAll(s, ['harbor']); assert.equal(S.orderReward(s), a[0] * 2);
  litAll(s, ['maple', 'river', 'hill']);
  assert.equal(S.guestBonus(s), a[1] * 2); assert.equal(S.phaseDemand(s, 'evening'), a[2] + 1); assert.equal(S.dayFavor(s), 3);
  const t1 = createState(); const t2 = litAll(createState(), ['snow']);
  for (const t of [t1, t2]) { t.products.candle.stock = 5; t.products.candle.waiting = 5; tick(t, 0.1); }
  assert.equal(t2.products.candle.fans, t1.products.candle.fans * 2); assert.equal(t2.products.candle.sold, t1.products.candle.sold);
});

test('地図：1周目は順番どおり。行ったことのある町へは戻れ、最後は、はじまりの通りへ', () => {
  const s = createState(); const go = (to) => { s.runEarned = S.earnedForTies(1) * 1.01; return S.moveTown(s, to); };
  assert.equal(go('hill'), 0); assert.equal(go('lantern'), 0);
  for (const id of FIVE) { assert.equal(S.nextTown(s), id); assert.ok(go(undefined)); assert.equal(s.town, id); }
  assert.equal(S.nextTown(s), 'harbor'); // 灯りのない町が先
  litAll(s, FIVE); assert.equal(S.nextTown(s), 'lantern');
  assert.ok(go('river')); assert.equal(s.town, 'river'); assert.equal(s.shops.length, 6);
  s.wishes = {}; litAll(s, ['harbor']);
  const back = S.deserialize(S.serialize(s)); assert.equal(back.town, 'river'); assert.deepEqual(back.wishes, s.wishes);
});

test('町の願いのないセーブや、おかしな値も読める', () => {
  const s = S.deserialize(JSON.stringify({ moves: 2, wishes: { harbor: { stage: 1, got: { blanket: 1e99, watch: -3, x: 1 } }, maple: 3, nowhere: { stage: 1 }, hill: { stage: 1, lit: true } } }));
  assert.equal(s.town, 'maple');
  assert.deepEqual(s.wishes, { harbor: { stage: 1, got: { blanket: 2500 }, half: true, lit: false }, hill: { stage: 1, got: {}, half: true, lit: false } });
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

test('長い留守は粗く進めても、売上はほぼ同じ', () => {
  const mk = () => { const s = createState(); PRODUCTS.slice(0, 5).forEach((d, i) => Object.assign(s.products[d.id], { unlocked: true, crafters: 40 - i * 5, fans: 5000 })); return s; };
  const a = advance(mk(), 8 * 3600, 1).earned; const b = advance(mk(), 8 * 3600).earned;
  assert.ok(Math.abs(a / b - 1) < 0.02, `${a} ${b}`);
});

test('店先に飾る品：3つそろってから、1日1回。欲しい人が3倍', () => {
  const s = createState(); assert.equal(S.setFront(s, 'candle'), false);
  s.products.bookmark.unlocked = s.products.mug.unlocked = true;
  const d = S.demandOf(s, 'mug'); assert.equal(S.setFront(s, 'pen'), false);
  assert.ok(S.setFront(s, 'mug')); assert.equal(S.demandOf(s, 'mug'), d * 3);
  assert.equal(S.setFront(s, 'candle'), false); s.clock += DAY_SEC;
  assert.equal(S.setFront(s, 'mug'), false); assert.ok(S.canChangeFront(s)); assert.ok(S.setFront(s, 'candle'));
  assert.equal(S.demandOf(s, 'mug'), d);
  const back = S.deserialize(S.serialize(s)); assert.equal(back.front, 'candle'); assert.equal(S.canChangeFront(back), false);
  s.runEarned = S.earnedForTies(1) * 1.01; S.moveTown(s); assert.equal(s.front, null);
  assert.equal(S.deserialize('{"front":"pen"}').front, null);
});

test('贈り物の相談：注文と交代で来て、2品を包むと手帳に残る', () => {
  const s = createState(); const rng = makeRng(5); const ids = ['candle', 'bookmark', 'mug', 'notebook'];
  for (const id of ids) Object.assign(s.products[id], { unlocked: true, crafters: 5 });
  assert.equal(S.wrapGift(s, 'candle', 'mug'), null); // 相談が来ていない
  s.orderIn = 0; tick(s, 0.1, rng); assert.ok(s.order && !s.gift);
  S.acceptOrder(s); s.order.got = s.order.need; tick(s, 0.1, rng); assert.ok(!s.order && s.giftTurn);
  s.orderIn = 0; tick(s, 0.1, rng); assert.ok(s.gift && !s.order);
  for (let i = 0; i < 300; i++) tick(s, 1, rng); assert.ok(s.gift && !s.order); // いつまでも待つ
  assert.deepEqual(S.deserialize(S.serialize(s)).gift, s.gift);
  const [a, b] = s.gift.split('-'); assert.ok(ids.includes(a) && ids.includes(b));
  assert.equal(S.wrapGift(s, a, a), null); assert.equal(S.wrapGift(s, a, 'globe'), null);
  const price = S.sellPrice(s, a); const coins = s.coins; const small = S.giftReward(s, false);
  const r = S.wrapGift(s, b, a, rng); assert.ok(r.fit && r.isNew && r.reward > small && s.coins > coins);
  assert.ok(Math.abs(S.sellPrice(s, a) / price - (1 + GIFT_BONUS)) < 1e-9); assert.equal(S.giftCount(s), 1); assert.equal(s.gift, null);
  // 次は注文。その次の相談は、まだ手帳にない組について
  s.orderIn = 0; tick(s, 0.1, rng); assert.ok(s.order && !s.gift);
  for (let k = 0; k < 5; k++) { s.order = null; s.giftTurn = true; s.orderIn = 0; tick(s, 0.1, rng); assert.ok(s.gift && !s.gifts[s.gift]); S.wrapGift(s, ...s.gift.split('-'), rng); }
  assert.equal(S.giftCount(s), 6);
  const back = S.deserialize(S.serialize(s)); assert.deepEqual(back.gifts, s.gifts);
  s.gift = 'candle-mug'; s.runEarned = S.earnedForTies(1) * 1.01; S.moveTown(s); assert.equal(s.gift, null); assert.equal(S.giftCount(s), 6);
  assert.equal(S.deserialize('{"gift":"candle-globe","gifts":{"x":3,"candle-mug":2}}').gift, null);
  assert.deepEqual(S.deserialize('{"gifts":{"x":3,"candle-mug":2}}').gifts, { 'candle-mug': 2 });
  // 文章：全45組。相談の台詞に、品の名前が出てこない
  assert.equal(GIFTS.length, 45); assert.equal(new Set(GIFTS.flatMap((g) => [g.name.en, g.name.ja, g.note.en, g.note.ja, g.ask.en, g.ask.ja])).size, 270);
  for (const g of GIFTS) { assert.equal(giftKey(...g.pair), g.id); for (const x of [g.name, g.ask, g.note]) assert.ok(x.en && x.ja, g.id); for (const p of g.pair) { const d = S.productDef(p); assert.ok(!g.ask.ja.includes(d.name.ja) && !g.ask.en.toLowerCase().includes(d.name.en.toLowerCase()), g.id); } }
  for (const g of GIFTS) assert.ok(g.after.en && g.after.ja, g.id);
  // 「その後」：ぴったりの人に渡した次の日に届く。外れた組の相談は、また来る
  const d = createState(); for (const id of ['candle', 'bookmark', 'mug', 'notebook']) Object.assign(d.products[id], { unlocked: true, crafters: 5 });
  d.gift = 'candle-mug'; S.wrapGift(d, 'candle', 'bookmark'); assert.deepEqual(d.fits, {});
  d.gift = 'candle-mug'; S.wrapGift(d, 'candle', 'mug'); assert.equal(S.hasStory(d, 'candle-mug'), false);
  d.clock = DAY_SEC - 0.05; assert.deepEqual(tick(d, 0.1, rng).stories, ['candle-mug']); assert.ok(S.hasStory(d, 'candle-mug')); assert.equal(S.newStories(d).length, 1);
  d.heard['candle-mug'] = 1; assert.equal(S.newStories(d).length, 0); assert.deepEqual(S.deserialize(S.serialize(d)).fits, d.fits);
  for (const g of GIFTS) d.gifts[g.id] = 1; d.order = null; d.giftTurn = true; d.orderIn = 0; tick(d, 0.1, rng); assert.ok(d.gift && !d.fits[d.gift]);
  for (const x of [...GIFT_SAID.fit, ...GIFT_SAID.other]) assert.ok(x.en && x.ja);
});

test('通りの人の一言：場面に合う言葉だけを、続けて同じにならないように', () => {
  const s = createState(); const rng = makeRng(8); const lists = []; const walk = (x) => { if (Array.isArray(x)) lists.push(...x); else Object.values(x).forEach(walk); }; walk(MURMURS);
  for (const x of lists) { assert.ok(x.en && x.ja); assert.ok(x.en.length <= 60 && [...x.ja].length <= 32, x.ja); }
  assert.equal(new Set(lists.map((x) => x.ja)).size, lists.length);
  for (const x of TOWNS) assert.ok(MURMURS.town[x.id].length >= 3); for (const r of REGULARS) assert.ok(MURMURS.regular[r.id].length >= 2);
  let was = null;
  for (let i = 0; i < 400; i++) { s.clock += 7; const x = murmur(s, null, ['wait', 'got', ''][i % 3], rng); assert.notEqual(x, was); was = x; assert.ok(!x.lit && !MURMURS.town.hill.includes(x)); }
  for (let i = 0; i < 20; i++) assert.ok(MURMURS.regular.pip.includes(murmur(s, 'pip', '', rng)));
  s.wishes.lantern = { stage: 3, got: {}, half: true, lit: true };
  for (let i = 0; i < 200; i++) assert.ok(!murmur(s, null, '', rng).dark);
});

test('控えの文字：書き出して読み込むと同じ店。途中で切れたものは読まない', () => {
  const s = rich(1234); s.guests.hazel1 = 5; s.town = 'maple'; s.moves = 2; s.nights = 3;
  const code = S.toCode(s); const back = S.fromCode(`  ${code.slice(0, 40)}\n${code.slice(40)} `);
  assert.deepEqual({ ...back, savedAt: 0 }, { ...S.deserialize(S.serialize(s)), savedAt: 0 });
  for (const x of ['', 'hello', code.slice(0, -10), code.slice(5), null, 'TCS1.e30=.4']) assert.equal(S.fromCode(x), null);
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
  for (const r of REGULARS) { both(r.name, r.id); both(r.who, r.id); for (const l of ORDER_LINES[r.id]) { both(l, r.id); assert.ok(l.en.includes('{n}') && l.ja.includes('{n}')); } assert.ok(ORDER_LINES[r.id].filter((l) => !l.after).length >= 3, r.id); REGULAR_THANKS[r.id].forEach((l) => both(l, r.id)); }
  for (const x of TOWNS) { const a = APPRENTICES[x.id]; both(a.name, x.id); assert.equal(a.letters.length, LETTER_DAYS.length); a.letters.forEach((l) => both(l, x.id)); }
  for (const { id } of TOWNS) {
    const w = WISHES[id]; for (const x of [w.mark, w.name, w.ask, w.lit, LIGHTS[id].desc, FINALE.towns[id]]) both(x, `願い ${id}`);
    assert.equal(w.steps.length, 3); assert.equal(WISH_NEEDS[id].length, 3);
    for (const x of w.steps) { both(x.name, id); both(x.done, id); }
    for (const n of WISH_NEEDS[id]) for (const k in n) assert.ok(S.productDef(k) && n[k] > 0, `${id} ${k}`);
  }
  NIGHT_LOG.forEach((x, i) => both(x, `日誌${i}`));
  for (const { id } of TOWNS) { assert.equal(LIT_LETTERS[id].length, LIT_LETTER_DAYS.length); LIT_LETTERS[id].forEach((x) => both(x, id)); }
  both(WISHES.lantern.later, 'later'); for (const r of REGULARS) both(FINALE.regulars[r.id], r.id);
  // アイコンは1文字
  for (const x of [...PRODUCTS, ...UPGRADES, ...KEEPSAKES, ...IDEAS.filter((i) => i.mark)]) { assert.equal([...x.mark.en].length, 1); assert.equal([...x.mark.ja].length, 1); }
});

test('同梱の字体に、使っている字がすべて入っている（足りなければ tools/font.py を実行）', () => {
  const have = new Set(readFileSync(new URL('../game/fonts/chars.txt', import.meta.url), 'utf8'));
  const dir = new URL('../game/src/', import.meta.url);
  const missing = new Set();
  for (const f of ['data.js', 'story.js', 'gifts.js', 'murmurs.js', 'format.js']) for (const c of readFileSync(new URL(f, dir), 'utf8')) if (c > ' ' && !have.has(c)) missing.add(c);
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
