// 画面を作るための小さな道具
export function el(tag, cls, ...children) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const c of children) if (c != null) e.append(c);
  return e;
}
// 変わったときだけ書き換える（毎回の描画を軽くする）
export function setText(node, text) {
  if (node._t !== text) { node._t = text; node.textContent = text; }
}
export function setVar(node, name, value) {
  const k = `_v${name}`;
  if (node[k] !== value) { node[k] = value; node.style.setProperty(name, value); }
}
export function setData(node, name, value) {
  if (node.dataset[name] !== String(value)) node.dataset[name] = value;
}
export function setAttr(node, name, value) {
  const k = `_a${name}`;
  if (node[k] !== value) { node[k] = value; node.setAttribute(name, value); }
}
// 画面の形（style.css の @media と同じ条件）。isFlat は横向きのスマホ
export const isFlat = () => innerHeight <= 480 && innerWidth >= 560;
export const isPhone = () => innerWidth <= 860 || isFlat();
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// アニメーションをやり直す
export function replay(node, cls, ms = 600) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  clearTimeout(node[`_r${cls}`]);
  node[`_r${cls}`] = setTimeout(() => node.classList.remove(cls), ms);
}

// 押している間くり返すボタン。マウスは押した瞬間、指はスクロールと区別するため離したときに反応する
export function pressable(btn, fn, { delay = 320, every = 95 } = {}) {
  let timer = 0; let held = false; let byMouse = false;
  const stop = () => { clearTimeout(timer); timer = 0; };
  const again = () => { held = true; if (fn(true) === false) return stop(); timer = setTimeout(again, every); };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    held = false; byMouse = e.pointerType === 'mouse';
    if (byMouse) fn(false);
    stop();
    timer = setTimeout(again, delay);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) btn.addEventListener(ev, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', (e) => {
    if (e.detail === 0) return void fn(false); // キーボード
    if (!byMouse && !held) fn(false);
  });
}
