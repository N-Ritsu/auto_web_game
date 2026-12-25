import { createField } from './field.js';
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - .5; };
const fb = (x, y) => nz(x, y) + .5 * nz(x * 2.1, y * 2.1) + .25 * nz(x * 4.3, y * 4.3);
const segD = (x, y, p) => { let b = 1e9, bs = 0, s = 0; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, L = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (L * L))), d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < b) { b = d; bs = s + t * L; } s += L; } return [b, bs]; };
const scatter = (list, n, seed, ok, kinds) => { for (let k = 0, i = 0; i < n && k < 4000; k++) { const x = hash(k, seed) * 24, y = hash(k, seed + 9) * 16; if (!ok(x, y) || list.some((q) => Math.hypot(q.x - x, q.y - y) < .55)) continue; const v = hash(k, seed + 3); list.push({ k: kinds[Math.floor(v * kinds.length)], x, y, s: .42 + .40 * hash(k, seed + 5) }); i++; } };

export const SCENES = {
  // 案A：雪を積んで段を登り、灯台へ
  a() {
    const w = 24, h = 16, river = [[3.5, -1], [4.2, 3], [6.5, 6], [7, 9], [10, 12], [11, 17]];
    const height = (x, y) => { const e = fb(x * .35, y * .35) * 1.1, [d, s] = segD(x, y, river), r = Math.hypot((x - 17.6) * .82, (y - 3.6) * 1.05) + e; // 段が3つの山
      let z = .5 + fb(x * .22 + 5, y * .22) * .7 + (16 - y) * .055; z += 1.15 * sm(7.5, 7.1, r) + 1.2 * sm(5.0, 4.65, r) + 1.25 * sm(2.7, 2.35, r) + .10 * fb(x * 1.3, y * 1.3); z += 1.8 * sm(3.4, .2, x + e) ; const bed = z - 1.15 + (.0); z = z + (Math.min(z, 1.35 - s * .055) - z) * sm(1.75, .85, d + e * .25); return z; };
    const F = createField({ w, h, height, spring: [{ x: 3.7, y: .6, r: .7, q: 1.3 }], grass: (x, y) => .55 + .45 * sm(5, 0, segD(x, y, river)[0]) }), props = [];
    const slope = (x, y) => Math.max(Math.abs(height(x + .4, y) - height(x - .4, y)), Math.abs(height(x, y + .4) - height(x, y - .4))), RP = [14.35, 9.25];
    props.push({ k: 'tower', x: 17.6, y: 3.3, s: 1.15 }, { k: 'arch', x: 20.8, y: 7.4, s: .8 });
    scatter(props, 74, 3, (x, y) => slope(x, y) < .22 && segD(x, y, river)[0] > 2.1 && Math.hypot(x - RP[0], y - RP[1]) > 2.4 && Math.hypot(x - 17.6, y - 3.3) > 1.6 && !(y > 13.5 && Math.abs(x - 12) < 6), ['pine', 'pine', 'pine', 'round', 'cherry']);
    return { w, h, F, cam: { x: 13.2, y: 5.6, z: 1.9, dist: 25, pitch: 34, fov: 30, light: 'dawn' }, props: (t) => [...props, { k: 'walker', x: 13.95, y: 9.12, s: .95, f: 4 }], ring: (t) => t > 12 ? { x: RP[0], y: RP[1] + .35, r: 1.7 } : null, spot: RP, height };
  },
  // 案B：せきを切り、ためた水で火の群れを流す
  b() {
    const w = 24, h = 16, mid = [[2, -1], [6, 4], [12, 7.5], [18, 9.5], [26, 11]];
    const height = (x, y) => { const e = fb(x * .33 + 9, y * .33) * 1.0, [d, s] = segD(x, y, mid); const south = y > 1 + x * .43 + (x > 10 ? (x - 10) * -.05 : 0), low = south ? sm(11, 15.5, x) : 0; let z = 2.6 - s * .105 + fb(x * .8, y * .8) * .12; z += (2.3 - 1.75 * low) * sm(2.5 - .3 * low, 3.9 - .9 * low, d + e) + (south ? .5 : 1.5) * sm(5, 6.2, d + e * 1.4); if (south) z -= 1.3 * sm(4.0, 7, d); return z; };
    const F = createField({ w, h, height, spring: [{ x: 2.8, y: .6, r: .8, q: 1.9 }], grass: (x, y) => .35 + .5 * sm(6, 2, segD(x, y, mid)[0]) }), props = [], foes = [];
    const slope = (x, y) => Math.max(Math.abs(height(x + .4, y) - height(x - .4, y)), Math.abs(height(x, y + .4) - height(x, y - .4)));
    scatter(props, 40, 8, (x, y) => slope(x, y) < .25 && segD(x, y, mid)[0] > 3.6 && !(x > 16.8 && x < 22.8 && y > 11 && y < 15), ['pine', 'pine', 'round', 'pine']);
    [[17.4, 13.1], [19.2, 13.9], [21.2, 13.6], [20.0, 12.95]].forEach(([x, y]) => props.push({ k: 'hut', x, y, s: .72 }));
    for (let i = 0; i < 17; i++) { const u = hash(i, 4), v = hash(i, 7) - .5; foes.push({ x: 12.6 + u * 5.4, y: 7.7 + u * 1.9 + v * 2.6, s: .60 + .6 * hash(i, 2), hp: 1 }); }
    return { w, h, F, ring: (t) => t < 26 ? { x: 6.4, y: 4.4, r: 2.5 } : null, cam: { x: 13.4, y: 7.1, z: 1.0, dist: 20.5, pitch: 36, fov: 30, light: 'dusk' }, props: () => props, foes, height,
      tick: (t, dt) => { F.melt = t > 26 ? 5 : .35; if (t < 26) for (let j = 0, k = 0; j < F.ny; j++) for (let i = 0; i < F.nx; i++, k++) if (i / 4 > 8.6) F.W[k] = 0; // 絵の下書き用：放すまでは、せきの下流を乾かしておく
 for (const f of foes) { const wt = F.at(F.W, f.x, f.y); if (wt > .10) f.hp -= dt * 1.2; if (f.hp > 0) { f.x += dt * .05; f.y += dt * .012; } } },
      fires: () => foes.flatMap((f) => f.hp > 0 ? [{ x: f.x, y: f.y, s: f.s * (.5 + .5 * f.hp) }] : f.hp > -2.4 ? [{ x: f.x, y: f.y, z: F.at(F.H, f.x, f.y) + .5 - f.hp * .7, s: f.s * (1.2 - f.hp * .5), steam: Math.max(0, .75 + f.hp * .3) }] : []) };
  },
};
