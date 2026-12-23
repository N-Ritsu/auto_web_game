// 起動・ループ・セーブ
import { SAVE_KEY, SETTINGS_KEY, OPEN_KEY } from './data.js';
import { createState, deserialize, serialize, tick, advance, writeNight, collectGuests, incomePerSec, phaseAt } from './state.js';
import { createUI } from './ui.js';
import { createSound } from './sound.js';
import { setLang } from './i18n.js';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 保存できない環境でも遊べるようにする */ } },
};

const settings = { lang: null, sound: 1, music: 1 }; // 音量は 0〜1
try { Object.assign(settings, JSON.parse(store.get(SETTINGS_KEY) || '{}')); } catch { /* 既定値のまま */ }
for (const k of ['sound', 'music']) settings[k] = Math.max(0, Math.min(1, Number(settings[k]) || 0)); // 前の版は true / false
setLang(settings.lang);

const raw = store.get(SAVE_KEY);
const state = raw ? deserialize(raw) : createState();
let last = Date.now(); // ここまでの時間は state に反映済み
// 同じ店を2つの画面で開くと、古いほうが新しいほうのセーブを上書きしてしまう。後から開いた画面だけが店を続ける
const me = `${Date.now()}-${Math.random()}`;
let resting = false;
store.set(OPEN_KEY, me);
const save = () => { if (!resting) store.set(SAVE_KEY, serialize(state, last)); };
const sound = createSound(settings);

const app = {
  state, settings, sound, save,
  saveSettings: () => store.set(SETTINGS_KEY, JSON.stringify(settings)),
  // 中身を入れ替える（ui や scene が持っている state の参照はそのまま）
  erase() { app.replace(createState()); },
  replace(fresh) {
    last = Date.now();
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, fresh);
    save();
  },
};
let ui = createUI(document.getElementById('app'), app);
app.rebuild = () => { ui.destroy(); setLang(settings.lang); ui = createUI(document.getElementById('app'), app); };

// 留守中の分を進める。長ければ「おかえり」の画面を出す
function catchUp(away) {
  if (away < 5) return;
  const out = advance(state, away);
  if (away >= 60 && out.earned >= 1) {
    if (away >= 600) state.stats.away += 1;
    out.night = writeNight(state, away);
    ui.showWelcome(out, away);
    save(); // 読んだ日誌が、すぐ閉じても失われないように
  }
  ui.scene.reset();
}
catchUp((Date.now() - state.savedAt) / 1000);

let slowAt = 0;
function frame() {
  if (resting) return;
  const now = Date.now();
  const gap = (now - last) / 1000;
  last = now;
  if (gap > 5) catchUp(gap); // タブが隠れていた・スリープしていた
  else if (gap > 0) {
    const r = tick(state, gap);
    state.stats.playSec += gap; state.stats.runSec += gap;
    ui.frame(gap, r);
  }
  if (now - slowAt > 120) {
    slowAt = now;
    const fresh = collectGuests(state);
    if (fresh.length) ui.wrote(fresh);
    state.stats.bestRate = Math.max(state.stats.bestRate, incomePerSec(state));
    sound.setPlace(phaseAt(state.clock).id, state.town);
    ui.render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

setInterval(save, 5000);
addEventListener('visibilitychange', () => { if (document.hidden) save(); });
addEventListener('pagehide', save);
addEventListener('storage', (e) => {
  if (e.key !== OPEN_KEY || !e.newValue || e.newValue === me || resting) return;
  resting = true;
  sound.rest();
  ui.showResting(() => location.reload());
});
// 「戻る」で前の画面がそのまま現れたとき、その間に別の画面で進んでいたら読み直す
addEventListener('pageshow', (e) => { if (e.persisted && ![null, me].includes(store.get(OPEN_KEY))) { resting = true; location.reload(); } });

// テストやデバッグ用（ゲームの動作には使わない）
window.__game = { state, save, app, get ui() { return ui; } };
