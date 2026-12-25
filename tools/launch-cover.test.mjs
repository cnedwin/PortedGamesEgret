import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { GAMES } from '../showcase/games.js';
import { withLaunchCover, withUiFallback } from './launch-cover.mjs';

test('an auto UI can retry once on a fresh canvas after the WebGPU host fails', async () => {
  const cause = Object.assign(new TypeError('Device limit'), { code: 'WEBGPU_START_FAILED' });
  const failure = Object.assign(new Error('start', { cause }), { code: 'ENGINE_START_FAILED' });
  const calls = [];
  const open = withUiFallback(async options => {
    calls.push(options);
    if (options.backend !== 'webgl2') throw failure;
    return 'ready';
  });
  const input = { parent: {}, setup() {} };
  assert.equal(await open(input), 'ready');
  assert.deepEqual(calls, [input, { ...input, backend: 'webgl2' }]);
  await assert.rejects(open({ backend: 'webgpu' }), error => error === failure);
  await assert.rejects(open({ canvas: {} }), error => error === failure);
  assert.equal(calls.length, 4);
  let attempts = 0;
  await assert.rejects(withUiFallback(async () => { attempts++; throw failure; })({}), error => error === failure);
  assert.equal(attempts, 2);
  const setupFailure = new TypeError('setup');
  await assert.rejects(withUiFallback(async () => { attempts++; throw setupFailure; })({}), error => error === setupFailure);
  assert.equal(attempts, 3);
});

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

test('slow official launches offer a same-game link without moving the user or forwarding game data', () => {
  const game = GAMES.find(g => g.folder === 'OneScroll');
  const html = withLaunchCover('<head>\n<script type="module"></script></head>', game);
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  function run(url, language = 'zh-CN') {
    const children = [], section = { append: child => children.push(child) };
    const location = new URL(url);
    let timer, delay;
    const ui = { querySelector: selector => selector === 'section' ? section :
      { firstChild: { style: {} }, setAttribute() {} } };
    const document = {
      documentElement: { append() {} },
      createElement: tag => ({ tag, attachShadow: () => ui, setAttribute() {},
        append(...args) { this.children = args; } })
    };
    runInNewContext(script, { location, navigator: { language }, URLSearchParams, document,
      addEventListener() {}, setTimeout(callback, ms) { timer = callback; delay = ms; } });
    assert.equal(children.length, 0);
    timer();
    assert.equal(location.href, url);
    return { delay, children };
  }
  const target = 'https://cnedwin.github.io/PortedGamesEgret/OneScroll/';
  for (const [suffix, lang] of [['?seed=42#chapter', 'zh-CN'], ['index.html?lang=en', 'en']]) {
    const { delay, children } = run('https://egret.com/Demo/OneScroll/' + suffix, lang);
    assert.equal(delay, 12000);
    const [link, notice] = children[0].children;
    assert.equal(link.href, target);
    assert.equal(link.rel, 'noreferrer');
    assert.match(notice, lang === 'en' ? /Saves are separate/ : /存档独立/);
    assert.equal(children[1].tag, 'a');
  }
  for (const url of [target, 'https://egret.com/Demo/JY/', 'http://localhost/Demo/OneScroll/', 'file:///OneScroll/index.html']) {
    const { delay, children } = run(url);
    assert.equal(delay, 30000);
    assert.equal(children.length, 1);
    assert.equal(children[0].href, url);
  }
});
