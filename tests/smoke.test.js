// index.html があり、そこから読み込むファイルが実在することを確かめる
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

test('index.html が読み込むファイルがすべて存在する', () => {
  const html = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    if (/^(https?:|data:)/.test(ref)) continue;
    assert.ok(existsSync(new URL(`../game/${ref.split('?')[0]}`, import.meta.url)), ref);
  }
});

test('試作のページが読み込むファイルがすべて存在し、game/ の中で完結する', () => {
  const root = new URL('../game/', import.meta.url).href;
  for (const f of ['next/index.html', 'next/heat/index.html', 'next/flood/index.html', 'next/heat/page.js', 'next/heat/map.js', 'next/flood/main.js', 'art/terra/heat.js', 'next/world/index.html', 'next/world/page.js', 'art/terra/world.js', 'next/weather/index.html', 'next/weather/page.js', 'art/terra/weather.js']) {
    const at = new URL(f, root), s = readFileSync(at, 'utf8');
    for (const [, a, b] of s.matchAll(/(?:src|href)="([^"#]+)"|from '(\.[^']+)'/g)) {
      const u = new URL(a || b, at); assert.ok(u.href.startsWith(root), `${f} → ${u}`); assert.ok(existsSync(u), `${f} → ${u}`);
    }
  }
});

test('試作「熱を運ぶ」：4つの灯りとも、ともす行き方がある', () => {
  const out = execSync('node prototypes/play-heat/routes.mjs', { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  assert.equal((out.match(/：○/g) || []).length, 4, out); assert.match(out, /^雪だけで上の段へは行けない：×/m);
});
