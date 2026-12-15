import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCatalog } from './catalog.mjs';
import { catalogBytes, readmeBytes, readmeFrame } from './showcase-fixture.mjs';
import { updateShowcaseReadme } from './showcase-readme.mjs';

test('a new catalog entry and moved game update counts, order, summaries and all links', () => {
  const old = readmeBytes(catalogBytes('Old summary.')).toString();
  const games = readCatalog(catalogBytes('Updated summary.', { extra: true }).toString()).games.reverse();
  const updated = updateShowcaseReadme(old, games);
  assert.match(updated, /2 款白鹭游戏 Demo（1 款 2D，1 款 3D）/);
  assert.match(updated, /Browse all 2 games/);
  assert.ok(updated.indexOf('#/another') < updated.indexOf('#/test-case'));
  assert.ok(updated.indexOf('### 另一款游戏') < updated.indexOf('### 测试游戏'));
  assert.match(updated, /第二段简介[\s\S]*A newly registered game\.[\s\S]*\/AnotherGame\/\)/);
  assert.match(updated, /\/\?lang=en#\/another/);
  assert.match(updated, /\(AnotherGame\/README\.md\)/);
  assert.match(updated, /Updated summary\./);
  assert.doesNotMatch(updated, /Old summary/);
  assert.ok(updated.startsWith('# Fixture showcase\n\n'));
  assert.ok(updated.endsWith('\n\n## Development\nKeep this section.\n'));
  assert.equal(updateShowcaseReadme(updated, games), updated);
});

test('arbitrary summaries stay literal and cannot inject Markdown or comment markers', () => {
  const malicious = '1. [Click](https://example.com)\n<!-- showcase-catalog:end --> | # header <img src=x>';
  const games = readCatalog(catalogBytes(malicious).toString()).games;
  const frame = readmeFrame.replaceAll('\n', '\r\n');
  const result = updateShowcaseReadme(frame, games);
  assert.match(result, /1\\\. \\\[Click\\\]/);
  assert.ok(result.includes('&lt;\\!-- showcase-catalog:end --&gt;'));
  assert.ok(result.includes('\\| \\# header &lt;img src=x&gt;'));
  assert.ok(result.endsWith('\r\n\r\n## Development\r\nKeep this section.\r\n'));
  assert.equal(updateShowcaseReadme(result, games), result);
  assert.throws(() => updateShowcaseReadme('README without markers', games), { code: 'README_BLOCK' });
  assert.throws(() => updateShowcaseReadme(readmeFrame + readmeFrame, games), { code: 'README_BLOCK' });
  assert.throws(() => updateShowcaseReadme(frame, [{ ...games[0], folder: '../other' }]), /Invalid game path/);
});
