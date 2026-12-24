// index.html があり、そこから読み込むファイルが実在することを確かめる
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('index.html が読み込むファイルがすべて存在する', () => {
  const html = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:)/.test(ref)) continue;
    assert.ok(existsSync(new URL(`../game/${ref.split('?')[0]}`, import.meta.url)), ref);
  }
});
