// 「熱を運ぶ」地続きの土地：行き方が2通りとも通ること、力がないと進めないこと、保存できること
import test from 'node:test'; import assert from 'node:assert/strict'; import * as S from '../game/next/world/sim.js'; import { land } from '../game/next/world/map.js'; import { coldWay, warmWay, noWay } from '../prototypes/play-world/routes.mjs'; import { fresh } from '../prototypes/play-world/bot.mjs';
test('冷やす力だけで、大灯台まで行ける', () => { const w = fresh(); coldWay(w, () => {}); assert.ok(w.won); });
test('温める力だけで、大灯台の島まで行ける', () => { const w = fresh(); assert.ok(warmWay(w, () => {})); });
test('冷やす強さ1では、谷の川を上れない', () => assert.ok(noWay(fresh(), () => {})));
test('保存して再開すると、土地の変化が残る', () => { const w = fresh(); warmWay(w, () => {}); const v = S.make(land()); assert.ok(S.restore(v, S.save(w))); let d = 0; for (let i = 0; i < S.N; i++) d = Math.max(d, Math.abs(v.P[i] - w.P[i]), Math.abs(v.I[i] - w.I[i])); assert.ok(d < .01); assert.deepEqual(v.pow, w.pow); });
