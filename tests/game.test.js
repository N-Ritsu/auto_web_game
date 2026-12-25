// すべての庭が、ヒントのとおりに輪を置けば解けること。何もしないと解けないこと
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../game/src/sim.js';
import { LEVELS, HINTS } from '../game/src/levels.js';
import { TEXT } from '../game/src/text.js';

const run = (i, f, T = 40) => { const w = S.make(LEVELS[i]); Object.assign(w.ring, { x: 1.6, y: 8.6, tx: 1.6, ty: 8.6, on: true }); while (!w.done && w.t < T) { [w.ring.tx, w.ring.ty] = f(w); S.step(w, 1 / 60); } return w; };
LEVELS.forEach((l, i) => {
  test(`${i + 1}つ目の庭：ヒントのとおりで解け、一度も流されない`, () => { const w = run(i, HINTS[i]); assert.ok(w.done, `旅人は ${JSON.stringify(w.walkers[0].p)} にいる`); assert.equal(w.falls, 0); });
  test(`${i + 1}つ目の庭：何もしないと解けない`, () => assert.ok(!run(i, () => [1.6, 8.6]).done));
});
test('案内の文が、日本語と英語で庭の数だけある', () => { for (const k of ['ja', 'en']) assert.equal(TEXT[k].tips.length, LEVELS.length); });
test('日本語と英語で、文の種類がそろっている', () => assert.deepEqual(Object.keys(TEXT.ja), Object.keys(TEXT.en)));
