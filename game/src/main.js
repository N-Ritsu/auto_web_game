// 起動・ループ・セーブ
import { SAVE_KEY, TEXT } from './data.js';
import { createState, deserialize, serialize, tick, advance } from './state.js';
import { createUI, t } from './ui.js';
import { formatNumber } from './format.js';

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? deserialize(raw) : createState();
  } catch {
    return createState();
  }
}

function save(state) {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* 保存できない環境でも遊べるようにする */ }
}

const state = load();
const ui = createUI(document.getElementById('app'), state);

const away = (Date.now() - state.savedAt) / 1000;
if (away > 60) {
  const earned = advance(state, away);
  if (earned >= 1) ui.showToast(`${t(TEXT.offline)}: +${formatNumber(earned)}`);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(1, (now - last) / 1000);
  last = now;
  tick(state, dt);
  ui.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

setInterval(() => save(state), 5000);
addEventListener('visibilitychange', () => { if (document.hidden) save(state); });
addEventListener('pagehide', () => save(state));

// テストやデバッグ用（ゲームの動作には使わない）
window.__game = { state, save: () => save(state) };
