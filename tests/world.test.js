// 「熱を運ぶ」：大灯台まで2通りの順番で行けること、別解が通ること、水がないと上がれないこと、保存できること
import test from 'node:test'; import assert from 'node:assert/strict'; import * as S from '../game/next/world/sim.js'; import { land } from '../game/next/world/map.js'; import { cold, warm, crate, flood, home } from '../prototypes/play-world2/routes.mjs'; import { fresh } from '../prototypes/play-world2/bot.mjs';
const q = () => {};
test('冷やす力から、大灯台まで行ける', () => { const w = fresh(); assert.ok(cold(w, q)); assert.ok(w.won); });
test('温める力から、大灯台まで行ける', () => { const w = fresh(); assert.ok(warm(w, q)); assert.ok(w.won); });
test('木箱を浮かべても、縦穴を上がれる', () => assert.ok(crate(fresh(), q)));
test('縦穴に水がないと、高台へ上がれない', () => assert.ok(flood(fresh(), q)));
test('はじめの池は、水をためないと渡れない', () => { const w = fresh(); w.heat = 20; for (let i = 0; i < 60 * 20; i++) { w.ring.x = w.me.x; w.ring.y = w.me.y - 1; w.ring.on = i % 240 < 120 ? 1 : 2; S.step(w, 1 / 60, [0, -1]); } assert.ok(w.me.h < 2); });
test('保存して再開すると、土地の変化が残る', () => { const w = fresh(); home(w, q); const v = S.make(land()); assert.ok(S.restore(v, S.save(w))); let d = 0; for (let i = 0; i < S.N; i++) d = Math.max(d, Math.abs(v.W[i] - w.W[i]), Math.abs(v.I[i] - w.I[i])); assert.ok(d < .01); assert.deepEqual(v.lamps.map((l) => l.got), w.lamps.map((l) => l.got)); });
