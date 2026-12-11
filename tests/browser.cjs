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
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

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

// 宣伝用：ほどよく進んだお店（いろいろな商品と改装が見える状態）
const PROMO_SAVE = {
  version: 1, coins: 48230, totalEarned: 251000, savedAt: Date.now(),
  products: {
    candle: { unlocked: true, crafters: 24, stock: 31, sold: 9000 },
    bookmark: { unlocked: true, crafters: 15, stock: 22, sold: 2000 },
    mug: { unlocked: true, crafters: 8, stock: 12, sold: 600 },
    notebook: { unlocked: true, crafters: 2, stock: 4, sold: 40 },
    pen: { unlocked: false, crafters: 0, stock: 0, sold: 0 },
  },
  upgrades: { sign: 2, shelf: 1, quality: 2 },
};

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

  try {
    for (const [name, viewport] of [['desktop', { width: 1280, height: 720 }], ['mobile', { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport, locale: name === 'mobile' ? 'ja-JP' : 'en-US' });
      page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
      await page.goto(url);
      await page.waitForSelector('[data-testid=coins]');

      const craftBtn = page.locator('[data-product=candle] [data-action=craft]');
      for (let i = 0; i < 10; i++) await craftBtn.click();
      await page.waitForTimeout(2500);
      const coins = await page.evaluate(() => window.__game.state.coins);
      check(coins > 0, `${name}: 作った商品が売れてコインが増える (${coins.toFixed(1)})`);

      // 横にはみ出していないか
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      check(!overflow, `${name}: 横にはみ出していない`);

      await page.screenshot({ path: path.join(outDir, `${name}.png`), fullPage: true });
      await page.close();
    }

    // 宣伝用のメイン画像
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: 'en-US' });
    await page.addInitScript((save) => localStorage.setItem('tiny-shop-save-v1', JSON.stringify(save)), PROMO_SAVE);
    await page.goto(url);
    await page.waitForSelector('[data-testid=coins]');
    await page.waitForTimeout(1500);
    fs.mkdirSync(path.join(__dirname, '..', 'promo'), { recursive: true });
    await page.screenshot({ path: path.join(__dirname, '..', 'promo', 'main.png') });
    await page.close();

    check(errors.length === 0, `コンソールにエラーがない${errors.length ? '\n  ' + errors.join('\n  ') : ''}`);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`スクリーンショット: tests/output/*.png, promo/main.png`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
