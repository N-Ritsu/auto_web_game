// すべての庭が、ヒントのとおりに輪を置けば解けること。何もしないと解けないこと
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../game/src/sim.js';
import { LEVELS } from '../game/src/levels.js';
import { TEXT } from '../game/src/text.js';

const run = (i, f, T = 40) => { const w = S.make(LEVELS[i]); Object.assign(w.ring, { x: 1.6, y: 8.6, tx: 1.6, ty: 8.6, on: true }); while (!w.done && w.t < T) { [w.ring.tx, w.ring.ty] = f(w); S.step(w, 1 / 60); } return w; };
LEVELS.forEach((l, i) => {
  test(`${i + 1}つ目の庭：ヒントのとおりで解け、一度も流されない`, () => { const w = run(i, l.hint); assert.ok(w.done, `旅人は ${JSON.stringify(w.walkers[0].p)} にいる`); assert.equal(w.falls, 0); });
  test(`${i + 1}つ目の庭：何もしないと解けない`, () => assert.ok(!run(i, () => [1.6, 8.6]).done));
});
test('案内の文が、日本語と英語で庭の数だけある', () => { for (const k of ['ja', 'en']) { assert.equal(TEXT[k].tips.length, LEVELS.length); assert.deepEqual(TEXT[k].tips.map((t) => t.map((v) => v[0])), TEXT.ja.tips.map((t) => t.map((v) => v[0]))); } });
test('日本語と英語で、文の種類がそろっている', () => assert.deepEqual(Object.keys(TEXT.ja), Object.keys(TEXT.en)));

// 花は、解き方とは別の置き方をしないと取れない。取れることを、手順を書いて確かめる
const OFF = [1.4, 8.7], X = (w, i = 0) => w.walkers[i].p?.[0] ?? 0;
const FLOWER = {
  2: (w) => X(w) < 4.6 ? LEVELS[2].hint(w) : [5.3, 7],
  3: (w) => X(w) < 4.7 ? [4.9, 1.2] : X(w) < 5.75 && !w.snow[0] ? [5.3, 7] : X(w) < 5.95 ? [4.9, 1.2] : [7.6, 7.1],
  5: (w) => X(w) < 9.2 ? LEVELS[5].hint(w) : [9.5, 6.2],
  6: (w) => X(w, 1) > 5.95 && w.walkers[0].leg > 1 ? [7.1, 7.5] : LEVELS[6].hint(w),
  7: (w) => { const p = w.walkers[0].p || [0, 0]; return p[0] > 8 && p[1] > 5.75 && p[1] < 6.8 ? [8.5, 6.3] : LEVELS[7].hint(w); },
  8: (w) => X(w) < 4.4 ? [1.9, .4] : [5.1, 7.9],
};
for (const [i, f] of Object.entries(FLOWER)) test(`${+i + 1}つ目の庭：雪の花を摘んで帰れる`, () => { const w = run(+i, f); assert.ok(w.done); assert.ok(w.snow.every(Boolean)); assert.equal(w.falls, 0); });
test('ヒントのとおりに解くだけでは、3つ目より先の庭の花は摘めない', () => { for (let i = 2; i < LEVELS.length; i++) assert.ok(!run(i, LEVELS[i].hint).snow.every(Boolean), `${i + 1}つ目`); });
test('日本語の案内は、文節の切れ目が8文字以内ごとにある', () => { for (const t of TEXT.ja.tips.flat()) for (const p of t[1].split('|')) assert.ok(p.length <= 8, `${p}（${p.length}文字）`); });
