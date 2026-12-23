// 結末「灯りの夜」。地図に灯りが順につき、常連さんが一人ずつ来て、店に戻る。押すと早く進み、いつでも飛ばせる
import { TOWNS, HOME, TEXT } from './data.js';
import { REGULARS, FINALE, WISHES } from './story.js';
import { totalDays } from './state.js';
import { formatCount } from './format.js';
import { el, setText, reducedMotion } from './dom.js';
import { t } from './i18n.js';
import { person, landmark } from './scene.js';
import { mapBase, place, SPOTS } from './map.js';

// 建物が立つぶん、町の場所を下へ寄せる
const spot = (id) => [SPOTS[id][0], 30 + SPOTS[id][1] * 0.72];

export function playFinale(state, sound, onEnd = () => {}) {
  const { root: map, lines } = mapBase('wide', spot);
  const pins = Object.fromEntries(TOWNS.map((town) => {
    const thing = town.id === HOME ? el('div', 'f-shop', el('i', 'roof'), el('i', 'wall', el('i'), el('i'), el('i')), el('i', 'awning'), el('i', 'inside')) : landmark();
    const p = place(el('div', 'm-town', thing, el('span', 'm-name', t(town.name))), town.id, spot); p.dataset.town = town.id;
    map.append(p); return [town.id, p];
  }));
  const who = el('div', 'f-who'); const line = el('p', 'f-line'); const words = el('div', 'f-words', who, line);
  words.setAttribute('aria-live', 'polite');
  const crowd = el('div', 'f-crowd');
  const skip = el('button', 'btn text f-skip', t(TEXT.finaleSkip)); skip.dataset.action = 'finale-skip';
  const tap = el('div', 'f-tap', t(TEXT.finaleTap));
  const d = el('dialog', 'finale', map, crowd, words, tap, skip);
  d.setAttribute('aria-label', t(TEXT.finale));
  document.body.append(d); d.showModal(); d.focus();

  const order = [...TOWNS.filter((x) => x.id !== HOME), TOWNS.find((x) => x.id === HOME)];
  const done = new Set();
  const rise = (n) => { // 灯りが昇る
    if (reducedMotion()) return;
    for (let i = 0; i < n; i++) {
      const l = el('i', 'lantern'); l.style.left = `${(((i * 61.8) % 100) * 0.96 + 1).toFixed(1)}%`;
      l.style.setProperty('--sway', `${(Math.random() * 80 - 40).toFixed(0)}px`); l.style.setProperty('--size', (0.5 + Math.random() * 0.7).toFixed(2));
      l.style.animationDelay = `${(Math.random() * n * 0.16).toFixed(2)}s`; l.addEventListener('animationend', () => l.remove());
      d.append(l);
    }
  };
  const say = (a, b, cls = '') => { // 文章を入れ替える
    words.className = `f-words ${cls}`; void words.offsetWidth; words.classList.add('in');
    setText(who, a); setText(line, b);
  };
  const steps = [{ ms: 2600, run: () => say('', t(TEXT.finale), 'title') }];
  order.forEach((town, i) => steps.push({ ms: town.id === HOME ? 4200 : 3300, run: () => {
    done.add(town.id); pins[town.id].classList.add('lit');
    for (const l of lines) if (done.has(l.a) && done.has(l.b)) l.p.classList.add('lit');
    if (town.id === HOME) { d.classList.add('home'); sound.play('move'); rise(40); } else sound.play('light', i);
    say(t(town.name), t(FINALE.towns[town.id]));
  } }));
  REGULARS.forEach((r, i) => steps.push({ ms: 3900, run: () => {
    d.classList.add('gather');
    const p = person(r.color, r.initial); crowd.append(p); sound.play('sale', i);
    for (const x of crowd.children) x.classList.toggle('talk', x === p);
    say(t(r.name), t(FINALE.regulars[r.id]));
  } }));
  steps.push({ ms: 3200, run: () => {
    for (const x of crowd.children) x.classList.remove('talk');
    const cat = el('div', 'cat sit', el('i', 'tail'), el('i', 'body'), el('i', 'head', el('i'), el('i'), el('div', 'eyes', el('i'), el('i')))); crowd.append(cat);
    sound.play('cat'); say(t(TEXT.cat), t(FINALE.cat));
  } });
  steps.push({ ms: 0, run: () => {
    d.classList.add('end'); sound.play('open'); rise(60); tap.remove(); skip.remove();
    say(t(TEXT.title), t(TEXT.finaleFirst, { d: formatCount(totalDays(state)), n: formatCount(state.stats.sold) }), 'title last');
    const back = el('button', 'btn primary', t(TEXT.thanks)); back.dataset.action = 'finale-close';
    words.append(el('p', 'f-after', t(WISHES[HOME].lit)), back);
    back.addEventListener('click', close); back.focus();
  } });

  let at = -1; let timer = 0; let since = 0;
  function go(n) {
    clearTimeout(timer);
    // 飛ばしたときも、途中の灯りと人はそろえる
    while (at < n) { at += 1; steps[at].run(); }
    since = performance.now();
    if (steps[at].ms) timer = setTimeout(() => go(at + 1), steps[at].ms * (reducedMotion() ? 1.4 : 1));
  }
  function close() { clearTimeout(timer); d.classList.add('out'); setTimeout(() => { d.close(); d.remove(); onEnd(); }, reducedMotion() ? 0 : 700); }
  skip.addEventListener('click', (e) => { e.stopPropagation(); go(steps.length - 1); });
  d.addEventListener('click', () => { if (at < steps.length - 1 && performance.now() - since > 350) go(at + 1); });
  d.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') && e.target === d) { e.preventDefault(); if (at < steps.length - 1) go(at + 1); } });
  d.addEventListener('cancel', (e) => { e.preventDefault(); if (at < steps.length - 1) go(steps.length - 1); else close(); });
  go(0);
}
