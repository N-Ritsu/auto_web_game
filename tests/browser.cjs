// ブラウザでの動作確認とスクリーンショット：npm run browser
// 1. 実際にゲームを開いて、エラーが出ないこと・操作でコインが増えることを確かめる
// 2. 画面の確認用スクリーンショットを tests/output/ に保存する
// 3. 宣伝用のメイン画像（ゲームが進んだ状態）を promo/main.png に保存する
//    → オーナーがこの画像を元にサムネイルを作る
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function loadPlaywright() {
  try { return require('playwright'); } catch {}
  const globalRoot = execSync('npm root -g').toString().trim();
  return require(path.join(globalRoot, 'playwright'));
}

const ROOT = path.join(__dirname, '..', 'game');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain' };

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, url === '/' ? 'index.html' : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, () => r(server)));
}

async function launch(chromium) {
  try { return await chromium.launch(); } catch {}
  return chromium.launch({ channel: 'chrome' });
}

// ほどよく進んだ、夕暮れのお店（中盤の確認用）
const PROMO_SAVE = {
  version: 2, coins: 48.2e6, runEarned: 2.4e9, totalEarned: 2.4e9, clock: 240 * 6 + 166, orderIn: 0.2, savedAt: 0,
  products: {
    candle: { unlocked: true, crafters: 58, stock: 9000, waiting: 0, sold: 41000, fans: 41000 },
    bookmark: { unlocked: true, crafters: 46, stock: 5200, waiting: 0, sold: 30000, fans: 30000 },
    mug: { unlocked: true, crafters: 37, stock: 1500, waiting: 0, sold: 9000, fans: 9000 },
    notebook: { unlocked: true, crafters: 28, stock: 700, waiting: 0, sold: 4200, fans: 4200 },
    pen: { unlocked: true, crafters: 19, stock: 160, waiting: 0, sold: 900, fans: 900 },
    blanket: { unlocked: true, crafters: 11, stock: 30, waiting: 0, sold: 260, fans: 260 },
  },
  upgrades: { sign: 7, bench: 7, quality: 6, shelf: 6 },
  ideas: { candle1: true, candle2: true, bookmark1: true, bookmark2: true, mug1: true, mug2: true, notebook1: true, hands1: true, lanterns: true, orderbook: true },
  guests: { hazel1: 1, hazel2: 1, theo1: 1, theo2: 1, bruno1: 1, ines1: 1, wren1: 1, olga1: 1, n_first: 1, n_hire: 1, n_cat1: 1, n_order1: 1, n_day3: 1, n_made: 1, n_five: 1, n_crew: 1, n_star: 1 },
  stats: { made: 300, orders: 6, sold: 85000, days: 6, playSec: 1500, shelfFull: 1 },
};
// もっと進んだ状態（すべての商品・のれん分けの直前）
const LATE_SAVE = {
  ...PROMO_SAVE, coins: 3e13, runEarned: 8e14, totalEarned: 8e14,
  products: Object.fromEntries(['candle', 'bookmark', 'mug', 'notebook', 'pen', 'blanket', 'tunebox', 'watch', 'lamp', 'globe'].map((id, i) => [id, { unlocked: true, crafters: 130 - i * 11, stock: 100, waiting: 0, sold: 1e6 / 3 ** i, fans: 1e6 / 3 ** i }])),
};

// 宣伝用：灯台に灯りがついた夜の港。注文や知らせが重ならないようにしてある
const lamp = (lit) => ({ stage: 3, got: {}, half: true, lit });
const COVER_SAVE = {
  ...PROMO_SAVE, town: 'harbor', moves: 6, ties: 240, tiesSpent: 240, coins: 48.2e9, runEarned: 2.4e12, totalEarned: 9e15, clock: 240 * 5 + 226, orderIn: 1e6, catIn: 1e6, front: 'mug', frontDay: 6, nights: 14,
  shops: ['lantern', 'maple', 'river', 'snow', 'hill'].map((town, i) => ({ town, day: 1 + i })),
  wishes: { harbor: { ...lamp(true), stage: 8 }, maple: lamp(true), river: lamp(true), snow: lamp(true), hill: lamp(true), lantern: lamp(true) },
  products: Object.fromEntries(['candle', 'bookmark', 'mug', 'notebook', 'pen', 'blanket', 'tunebox', 'watch'].map((id, i) => [id, { unlocked: true, crafters: 118 - i * 13, stock: 9000 / 2 ** i, waiting: 0, sold: 4e6 / 3 ** i, fans: 4e6 / 3 ** i }])),
  ideas: Object.fromEntries(['candle', 'bookmark', 'mug', 'notebook', 'pen'].flatMap((p) => [1, 2].map((n) => [p + n, true])).concat([['hands1', true], ['lanterns', true], ['orderbook', true]])),
};

const VIEWS = [
  ['desktop', { width: 1280, height: 720 }, 'en-US'],
  ['mobile', { width: 390, height: 844 }, 'ja-JP'],
  ['small', { width: 907, height: 510 }, 'en-US'],
  ['large', { width: 1920, height: 1080 }, 'en-US'],
  ['flat', { width: 740, height: 360 }, 'en-US'], // 横向きのスマホ
];

(async () => {
  const { chromium } = loadPlaywright();
  const server = await serve();
  const url = `http://localhost:${server.address().port}/`;
  const browser = await launch(chromium);
  const errors = [];
  const outDir = path.join(__dirname, 'output');
  fs.mkdirSync(outDir, { recursive: true });
  let failed = false;
  const check = (ok, msg) => { console.log(`${ok ? 'OK ' : 'NG '} ${msg}`); if (!ok) failed = true; };

  const open = async (name, viewport, locale, save, scale = 1) => {
    const page = await browser.newPage({ viewport, locale, deviceScaleFactor: scale, hasTouch: name === 'mobile' || name === 'flat' });
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
    if (save) await page.addInitScript((s) => { if (!localStorage.getItem('tiny-shop-save-v1')) localStorage.setItem('tiny-shop-save-v1', JSON.stringify({ ...s, savedAt: s.savedAt || Date.now() })); }, save);
    await page.goto(url);
    await page.waitForSelector('[data-testid=coins]');
    return page;
  };
  // 画面からはみ出した要素・切れたボタンの文字を探す
  const layoutProblems = (page) => page.evaluate(() => {
    const bad = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('横にはみ出している');
    for (const b of document.querySelectorAll('button')) {
      const r = b.getBoundingClientRect();
      if (!r.width) continue;
      if (r.left < -1 || r.right > innerWidth + 1) bad.push(`画面の外：${b.textContent.slice(0, 20)}`);
      if (b.textContent && b.scrollWidth > b.clientWidth + 2 && !b.classList.contains('make')) bad.push(`文字が切れている：${b.textContent.slice(0, 30)}`);
    }
    return bad;
  });

  try {
    // npm run browser -- mobile のように書くと、その画面だけ（none なら画面ごとの確認を飛ばす）
    const only = process.argv[2];
    for (const [name, viewport, locale] of VIEWS.filter((v) => !only || v[0] === only)) {
      const shot = (page, n) => page.screenshot({ path: path.join(outDir, `${name}-${n}.png`) });
      const noProblem = async (page, where) => { const p = await layoutProblems(page); check(!p.length, `${name}: ${where}の表示が崩れていない${p.length ? '\n  ' + p.join('\n  ') : ''}`); };
      const click = (page, sel) => page.locator(sel).first().click({ timeout: 5000 });

      // 1. はじめから：作る → 売れる → 雇う → 自動で売れる
      let page = await open(name, viewport, locale);
      await page.waitForTimeout(250); // 開いた直後に、店が横から滑り込んでいたことがある
      check(await page.evaluate(() => { const s = document.querySelector('.shop').getBoundingClientRect(); return s.left > 0 && s.right < innerWidth && Math.abs(s.left + s.right - innerWidth) < 30; }), `${name}: はじめから、店が真ん中に見える`);
      await page.waitForTimeout(2500);
      await shot(page, '1-start');
      await noProblem(page, 'はじめ');
      for (let i = 0; i < 40 && !(await page.evaluate(() => window.__game.state.coins >= 8)); i++) {
        await click(page, '[data-product=candle] [data-action=craft]');
        await page.waitForTimeout(250);
      }
      check(await page.evaluate(() => window.__game.state.coins >= 8), `${name}: 作った商品が売れてコインが増える`);
      await click(page, '[data-product=candle] [data-action=hire]');
      const c0 = await page.evaluate(() => [window.__game.state.products.candle.crafters, window.__game.state.stats.sold]);
      check(c0[0] === 1, `${name}: 職人を1人だけ雇える (${c0[0]})`);
      await page.waitForTimeout(4500);
      check(await page.evaluate((n) => window.__game.state.stats.sold > n, c0[1]), `${name}: 手を止めても売れる`);
      // 保存して開き直す
      await page.evaluate(() => window.__game.save());
      await page.reload();
      await page.waitForSelector('[data-testid=coins]');
      check(await page.evaluate(() => window.__game.state.products.candle.crafters) === 1, `${name}: 開き直しても続きから始まる`);
      await page.close();

      if (name === 'large') { // 大きな画面は、見え方だけ
        page = await open(name, viewport, locale, LATE_SAVE);
        await page.waitForTimeout(3500);
        await shot(page, '6-late');
        await noProblem(page, '終盤');
        await page.close();
        continue;
      }

      // 2. 中盤：注文・パネル・ゲストブック
      page = await open(name, viewport, locale, PROMO_SAVE);
      await page.waitForTimeout(3500);
      await shot(page, '2-middle');
      await noProblem(page, '中盤');
      await click(page, '[data-action=accept]');
      await page.waitForTimeout(300);
      check(await page.evaluate(() => !window.__game.state.order || window.__game.state.order.accepted), `${name}: 注文を引き受けられる`);
      await page.evaluate(() => { window.__game.state.cat = 16; });
      await page.waitForTimeout(300);
      await page.locator('[data-action=cat]').click({ timeout: 5000, force: true });
      check(await page.evaluate(() => window.__game.state.stats.petted) === 1, `${name}: 猫をなでられる`);
      // 通りの人を押すと、立ち止まって一言話す
      await page.evaluate(() => { const w = [...document.querySelectorAll('.walker')].find((n) => { const r = n.getBoundingClientRect(); return r.left > 30 && r.right < innerWidth * 0.35; }) || document.querySelector('.walker'); w.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
      await page.waitForTimeout(350);
      const said = await page.evaluate(() => { const b = document.querySelector('.murmur'); const r = b.getBoundingClientRect(); return [!b.hidden, b.textContent.length > 2, r.left >= 0 && r.right <= innerWidth, r.top]; });
      check(said[0] && said[1] && said[2], `${name}: 通りの人が一言話す (${said})`);
      await shot(page, '21-murmur');
      // 節目の光の間も、カードが見えて押せる（同じ名前のクラスが混ざって消えたことがある）
      await page.evaluate(() => { const g = window.__game.state; g.coins = 1e12; g.products.candle.crafters = 99; });
      await click(page, '[data-product=candle] [data-action=hire]');
      await page.waitForTimeout(450);
      const lit = await page.evaluate(() => { const c = document.querySelector('[data-product=candle]'); const st = getComputedStyle(c); return [c.className, st.opacity, st.pointerEvents]; });
      check(lit[0].includes('glow') && lit[1] === '1' && lit[2] !== 'none', `${name}: 節目の光でカードが消えない (${lit})`);
      await click(page, '[data-action=front]');
      await click(page, '[data-front=mug]');
      check(await page.evaluate(() => window.__game.state.front) === 'mug', `${name}: 店先に品を飾れる`);
      if (name === 'mobile' || name === 'flat') await click(page, '[data-tab=shop]');
      await click(page, '[data-upgrade=shelf]');
      check(await page.evaluate(() => window.__game.state.upgrades.shelf) === 7, `${name}: 改装できる`);
      await shot(page, '3-shop');
      await noProblem(page, '店づくり');
      await click(page, '[data-tab=book]');
      await page.waitForTimeout(300);
      await shot(page, '4-book');
      await noProblem(page, 'ゲストブック');
      await click(page, '[data-action=settings]');
      await page.waitForTimeout(400);
      await shot(page, '5-settings');
      await click(page, `[data-lang=${locale === 'ja-JP' ? 'en' : 'ja'}]`);
      await page.waitForTimeout(300);
      check(await page.evaluate(() => document.documentElement.lang) === (locale === 'ja-JP' ? 'en' : 'ja'), `${name}: 言語を切り替えられる`);
      await noProblem(page, '切り替えた言語');
      await page.close();

      // 3. 終盤：のれん分け
      page = await open(name, viewport, locale, LATE_SAVE);
      await page.waitForTimeout(2500);
      await shot(page, '6-late');
      await noProblem(page, '終盤');
      await click(page, '[data-tab=move]');
      await page.waitForTimeout(300);
      await shot(page, '7-move');
      await click(page, '[data-action=move]');
      await click(page, '[data-action=move-yes]');
      await page.waitForTimeout(4200);
      check(await page.evaluate(() => window.__game.state.moves) === 1, `${name}: のれん分けできる`);
      await click(page, '[data-keepsake=key]');
      check(await page.evaluate(() => window.__game.state.products.candle.crafters) === 10, `${name}: 形見の品と交換できる`);
      await shot(page, '8-newtown');
      await noProblem(page, '次の町');
      check(await page.locator('[data-shop=lantern]').count() === 1, `${name}: 任せた店が並ぶ`);
      // 控えを書き出し、消してから読み込む
      await click(page, '[data-action=settings]');
      await click(page, '[data-action=backup]');
      const code = await page.locator('textarea.code').inputValue();
      await page.waitForTimeout(400);
      await shot(page, '15-backup');
      await page.evaluate(() => { document.querySelector('dialog').close(); document.querySelector('dialog').remove(); window.__game.app.erase(); window.__game.app.rebuild(); });
      check(await page.evaluate(() => window.__game.state.moves) === 0, `${name}: 店が空になった`);
      await click(page, '[data-action=settings]');
      await click(page, '[data-action=backup]');
      await page.locator('textarea.code').fill(code.slice(0, 60));
      await click(page, '[data-action=backup-open]');
      check((await page.locator('.bad').textContent()).length > 0, `${name}: 途中で切れた控えは読まない`);
      await page.locator('textarea.code').fill(code);
      await click(page, '[data-action=backup-open]');
      await click(page, '[data-action=backup-yes]');
      await page.waitForTimeout(400);
      check(await page.evaluate(() => window.__game.state.moves) === 1, `${name}: 控えから店を開ける`);
      // セーブを消して最初から
      await click(page, '[data-action=settings]');
      await click(page, 'dialog .btn.text');
      await click(page, '[data-action=erase-yes]');
      await page.waitForTimeout(500);
      const gone = await page.evaluate(() => [window.__game.state.moves, window.__game.state.totalEarned, document.querySelector('#app').classList.contains('early')]);
      check(gone[0] === 0 && gone[1] < 5 && gone[2], `${name}: セーブを消して最初から始められる`);
      await page.close();

      // 4. 町の願い：引き受ける → 灯りをつける → ごほうび
      const LIT = { stage: 3, got: {}, half: true, lit: true };
      page = await open(name, viewport, locale, { ...PROMO_SAVE, town: 'harbor', moves: 1, orderIn: 900, runEarned: 1e12, ties: 12, shops: [{ town: 'lantern', day: 3 }] });
      await page.waitForTimeout(800);
      await noProblem(page, '町の願い');
      await click(page, '[data-action=wish]');
      await page.waitForTimeout(700);
      check(await page.evaluate(() => window.__game.state.wishes.harbor?.stage) === 0, `${name}: 町の願いを引き受けられる`);
      await click(page, '[data-action=wish-half]');
      check(await page.evaluate(() => window.__game.state.wishes.harbor.half) === false, `${name}: 半分を届けるのを止められる`);
      await page.evaluate(() => { window.__game.state.wishes.harbor.got = { mug: 8000 }; });
      await page.waitForTimeout(1500);
      await shot(page, '10-wish');
      await noProblem(page, '届けている間');
      await page.evaluate(() => { window.__game.state.wishes.harbor.stage = 3; });
      await page.waitForTimeout(400);
      await click(page, '[data-action=wish]');
      await page.waitForTimeout(3900);
      await shot(page, '11-lit');
      await click(page, '[data-action=lit-close]');
      check(await page.evaluate(() => window.__game.state.wishes.harbor.lit), `${name}: 灯りをつけられる`);
      await click(page, '[data-tab=move]');
      await page.waitForTimeout(400);
      await shot(page, '12-map');
      await noProblem(page, '灯りの地図');
      await click(page, '[data-town=lantern]');
      await click(page, '[data-action=move]');
      await click(page, '[data-action=move-yes]');
      await page.waitForTimeout(4200);
      check(await page.evaluate(() => window.__game.state.town) === 'lantern', `${name}: 地図で選んだ町へ行ける`);
      await page.close();

      // 5. 結末「灯りの夜」
      page = await open(name, viewport, locale, { ...LATE_SAVE, orderIn: 900, moves: 6, ties: 900, wishes: { harbor: LIT, maple: LIT, river: LIT, snow: LIT, hill: LIT, lantern: { ...LIT, lit: false } } });
      await page.waitForTimeout(800);
      await click(page, '[data-action=wish]');
      await page.waitForSelector('dialog.finale', { timeout: 6000 });
      for (let i = 0; i < 9; i++) { await page.waitForTimeout(450); await page.mouse.click(viewport.width / 2, viewport.height * 0.8); }
      await page.waitForTimeout(500);
      await shot(page, '13-finale');
      await page.locator('[data-action=finale-skip]').click({ timeout: 5000 });
      await page.waitForTimeout(900);
      await shot(page, '14-finale-end');
      check(await page.locator('.f-crowd .person').count() === 10, `${name}: 結末に常連さんが全員そろう`);
      await noProblem(page, '結末');
      await click(page, '[data-action=finale-close]');
      await page.waitForTimeout(1200);
      check(await page.locator('dialog').count() === 0 && await page.locator('.card.wish').isVisible(), `${name}: 結末の後、店に戻って続けられる`);
      await page.close();

      // 5.5 贈り物の相談：いちばん長い話でも崩れず、2品を選んで包み、手帳に残る
      page = await open(name, viewport, locale, { ...LATE_SAVE, order: null, orderIn: 900, gift: 'lamp-globe', gifts: { 'candle-mug': 3, 'bookmark-pen': 4, 'candle-pen': 4 }, fits: { 'candle-mug': 3, 'candle-pen': 4 } });
      await page.waitForTimeout(900);
      await shot(page, '17-gift');
      await noProblem(page, '贈り物の相談');
      check(await page.evaluate(() => document.querySelector('.order').getBoundingClientRect().top >= document.querySelector('.street').getBoundingClientRect().top - 2), `${name}: 相談の吹き出しが、上の帯にかからない`);
      await click(page, '[data-action=accept]');
      await page.waitForTimeout(400);
      for (const id of ['candle', 'globe', 'lamp']) await click(page, `[data-pick=${id}]`); // 3つ目を押すと、古いほうが外れる
      await shot(page, '18-pick');
      await noProblem(page, '品を選ぶ画面');
      await click(page, '[data-action=gift-wrap]');
      await page.waitForTimeout(1500);
      await shot(page, '19-wrapped');
      const g = await page.evaluate(() => { const s = window.__game.state; return [s.gifts['lamp-globe'] > 0, s.stats.fits, s.gift]; });
      check(g[0] && g[1] === 1 && g[2] === null, `${name}: 二つ選んで包める (${g})`);
      await click(page, '[data-action=gift-close]');
      await click(page, '[data-tab=book]');
      await click(page, '[data-book=gifts]');
      await page.waitForTimeout(300);
      await click(page, '[data-gift=candle-mug]');
      check((await page.locator('.g-card strong').textContent()).length > 2 && await page.locator('.g-cell[data-state=got]').count() === 4 && await page.locator('.g-after[data-has="1"]').count() === 1 && await page.locator('.g-cell[data-news=new]').count() === 1, `${name}: 包みの手帳で、前の包みを見返せる`);
      await shot(page, '20-giftbook');
      await noProblem(page, '包みの手帳');
      await page.close();

      // 6. 留守のあと
      page = await open(name, viewport, locale, { ...PROMO_SAVE, savedAt: Date.now() - 5 * 3600 * 1000 });
      await page.waitForTimeout(600);
      await shot(page, '9-welcome');
      check(await page.locator('.nightlog').count() === 1, `${name}: 留守のあと、夜番の日誌が1つ進む`);
      await click(page, '[data-action=welcome-close]');
      check(await page.locator('dialog').count() === 0, `${name}: おかえりの画面を閉じられる`);
      await page.close();
    }

    // 7. 同じ店を2つの画面で開く：古いほうは休み、新しいほうのセーブを上書きしない
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: 'ja-JP' });
      const seed = JSON.stringify({ ...PROMO_SAVE, savedAt: Date.now() });
      const [a, b] = [await ctx.newPage(), await ctx.newPage()];
      for (const p of [a, b]) p.on('pageerror', (e) => errors.push(`2画面: ${e.message}`));
      await a.addInitScript((s) => { if (!localStorage.getItem('tiny-shop-save-v1')) localStorage.setItem('tiny-shop-save-v1', s); }, seed);
      await a.goto(url); await a.waitForSelector('[data-testid=coins]');
      await b.goto(url); await b.waitForSelector('[data-testid=coins]');
      await a.waitForSelector('[data-action=reopen]', { timeout: 5000 });
      await a.keyboard.press('Escape'); await a.keyboard.press('Escape');
      await a.waitForTimeout(200);
      check(await a.locator('[data-action=reopen]').isVisible(), '2画面: 古いほうは休み、Esc でも閉じない');
      await a.screenshot({ path: path.join(outDir, 'desktop-16-resting.png') });
      await b.evaluate(() => { window.__game.state.moves = 3; window.__game.save(); });
      await a.evaluate(() => { window.__game.save(); });
      check(await a.evaluate(() => JSON.parse(localStorage.getItem('tiny-shop-save-v1')).moves) === 3, '2画面: 休んでいる画面は、セーブを上書きしない');
      await a.locator('[data-action=reopen]').click();
      await b.waitForSelector('[data-action=reopen]', { timeout: 5000 });
      check(await a.evaluate(() => window.__game.state.moves) === 3, '2画面: こちらで開くと、続きから始まる');
      // 「おかえり」を閉じないまま、また留守にしても、画面は1枚のまま
      await a.evaluate(() => { const u = window.__game.ui; const o = () => ({ earned: 100, sales: { mug: 2 }, seconds: 90, wish: null }); u.showWelcome(o(), 90); u.showWelcome(o(), 90); });
      check(await a.locator('dialog').count() === 1 && (await a.locator('.big-earn').textContent()) === '+200', '「おかえり」は重ならず、1枚にまとまる');
      await ctx.close();
    }

    // 宣伝用のメイン画像
    const page = await open('promo', { width: 1280, height: 720 }, 'en-US', COVER_SAVE, 2);
    // ゲストブックの知らせで隠れないように、読み終えた状態にする
    await page.evaluate(async () => { const { GUESTBOOK } = await import('/src/story.js'); for (const g of GUESTBOOK) window.__game.state.guests[g.id] = 1; });
    await page.addStyleTag({ content: '.notices { display: none; }' });
    await page.evaluate(() => { window.__game.state.cat = 18; });
    await page.waitForTimeout(6000);
    fs.mkdirSync(path.join(__dirname, '..', 'promo'), { recursive: true });
    await page.screenshot({ path: path.join(__dirname, '..', 'promo', 'main.png') });
    await page.locator('.street').screenshot({ path: path.join(__dirname, '..', 'promo', 'street.png') }); // 通りだけ（サムネイルの下絵に）
    await page.close();

    check(errors.length === 0, `コンソールにエラーがない${errors.length ? '\n  ' + errors.join('\n  ') : ''}`);
  } finally {
    await browser.close();
    server.close();
  }
  console.log('スクリーンショット: tests/output/*.png, promo/main.png, promo/street.png');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
