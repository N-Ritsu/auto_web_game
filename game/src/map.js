// 灯りの地図：6つの町と、それを結ぶ夜行列車の線路。灯りをつけた町が光る（DESIGN.md の3）
import { TOWNS, TEXT } from './data.js';
import { isLit, visited, canVisit } from './state.js';
import { el, setText } from './dom.js';
import { t } from './i18n.js';

// 町の場所（%）。TOWNS の順に線路が通る
export const SPOTS = { lantern: [48, 74], harbor: [15, 58], maple: [27, 20], river: [60, 41], snow: [82, 61], hill: [77, 14] };
const NS = 'http://www.w3.org/2000/svg';

function track(spot) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
  const lines = TOWNS.slice(1).map((b, i) => {
    const a = TOWNS[i];
    const [x1, y1] = spot(a.id); const [x2, y2] = spot(b.id);
    const p = document.createElementNS(NS, 'path');
    const bend = 5; // 少したわませて、線路らしく
    p.setAttribute('d', `M${x1} ${y1} Q${(x1 + x2) / 2 + bend} ${(y1 + y2) / 2 + bend} ${x2} ${y2}`);
    svg.append(p);
    return { a: a.id, b: b.id, p };
  });
  return { svg, lines };
}

const own = (id) => SPOTS[id];
export function mapBase(cls = '', spot = own) {
  const sky = el('div', 'm-stars');
  for (let i = 0; i < 22; i++) { const s = el('i'); s.style.left = `${((i * 61.803) % 100).toFixed(1)}%`; s.style.top = `${((i * i * 5.7 + i * 11) % 88).toFixed(1)}%`; s.style.animationDelay = `${(i % 6) * 0.7}s`; sky.append(s); }
  const { svg, lines } = track(spot);
  return { root: el('div', `map ${cls}`, sky, el('div', 'm-hill one'), el('div', 'm-hill two'), svg), lines };
}
export const place = (node, id, spot = own) => { [node.style.left, node.style.top] = spot(id).map((n) => `${n}%`); return node; };

export function createMap(state, onPick) {
  const { root, lines } = mapBase();
  root.setAttribute('role', 'group'); root.setAttribute('aria-label', t(TEXT.mapLabel));
  const pins = TOWNS.map((town) => {
    const name = el('span', 'm-name');
    const b = place(el('button', 'm-town', el('i', 'm-lamp'), name), town.id);
    b.dataset.town = town.id;
    b.addEventListener('click', () => onPick(town.id));
    root.append(b);
    return { id: town.id, town, b, name };
  });
  const count = el('div', 'm-count'); root.append(count);
  return {
    root,
    update(selected) {
      for (const p of pins) {
        const known = visited(state, p.id) || canVisit(state, p.id);
        p.b.disabled = !known;
        p.b.title = known ? '' : t(TEXT.mapUnknown);
        const more = Math.max(0, (state.wishes[p.id]?.stage || 0) - 3); // 足した灯りの数
        setText(p.name, known ? t(p.town.name) + (more ? ` +${more}` : '') : '?');
        p.b.classList.toggle('lit', isLit(state, p.id));
        p.b.classList.toggle('here', p.id === state.town);
        p.b.classList.toggle('on', p.id === selected);
        p.b.setAttribute('aria-pressed', String(p.id === selected));
      }
      for (const l of lines) {
        l.p.classList.toggle('seen', visited(state, l.a) && visited(state, l.b));
        l.p.classList.toggle('lit', isLit(state, l.a) && isLit(state, l.b));
      }
      setText(count, t(TEXT.mapHint, { n: TOWNS.filter((x) => isLit(state, x.id)).length }));
    },
  };
}
