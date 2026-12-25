// 面のデータを、絵の係の道具が読む JSON に書き出す → prototypes/play-winter/json/01.json …
import { mkdirSync, writeFileSync } from 'node:fs'; import { prepare } from '../../game/src/sim.js'; import { LEVELS } from '../../game/src/levels.js';
const d = new URL('./json/', import.meta.url); mkdirSync(d, { recursive: true }); const r = (v) => JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? +x.toFixed(3) : x));
LEVELS.forEach((l, i) => { const q = prepare(l); writeFileSync(new URL(String(i + 1).padStart(2, '0') + '.json', d), JSON.stringify(r({ ...q, t: undefined, ready: undefined, seed: i + 1, path: [...q.path, ...(q.path2 || [])].filter((p) => p.pts).map((p) => p.pts), legs: q.path, house: l.goal }))); });
