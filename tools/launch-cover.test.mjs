import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../showcase/games.js';
import { withLaunchCover } from './launch-cover.mjs';

test('each game has one current standalone loading screen before its first module', () => {
  for (const game of GAMES) {
    const html = readFileSync(new URL('../' + game.folder + '/index.html', import.meta.url), 'utf8');
    if (game.id === 'shanhai') {
      assert.match(html, /id="boot"/);
      assert.match(html, /id="progress"/);
      assert.doesNotMatch(html, /<!-- egret-launch -->/);
      continue;
    }
    assert.equal((html.match(/<!-- egret-launch -->/g) ?? []).length, 1, game.folder);
    assert.ok(html.indexOf('<!-- egret-launch -->') < html.indexOf('<script type="module"'), game.folder);
    assert.ok(withLaunchCover(html, game) === html, 'Refresh ' + game.folder + ' with node tools/launch-cover.mjs');
  }
});

test('regeneration preserves page code and treats game titles as text even inside a script', () => {
  const original = '<head>\n<link rel="stylesheet" href="game.css">\n</head>\n<body>\n<script type="module" src="game.mjs"></script>';
  const game = { ...GAMES[0], en: '</script><script>alert(0)</script>' };
  const html = withLaunchCover(original, game);
  assert.equal(withLaunchCover(original.replaceAll('\n', '\r\n'), game), html.replaceAll('\n', '\r\n'));
  assert.equal(withLaunchCover(html, game), html);
  assert.equal(html.match(/<script\b/g).length, 2);
  assert.equal(html.replace(/<!-- egret-launch -->[\s\S]*?<!-- \/egret-launch -->\n/, ''), original);
});
