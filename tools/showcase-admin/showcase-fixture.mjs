import { readCatalog } from './catalog.mjs';
import { updateShowcaseReadme } from './showcase-readme.mjs';

export const readmeFrame = '# Fixture showcase\n\n<!-- showcase-catalog:start -->\n<!-- showcase-catalog:end -->\n\n## Development\nKeep this section.\n';

export function catalogBytes(summary, { extra = false } = {}) {
  const games = [{ id: 'test-case', folder: 'TestCase', kind: '3d', zh: '测试游戏', en: 'Test Game',
    summary: { zh: '测试简介', en: summary } }];
  if (extra) games.push({
    id: 'another', folder: 'AnotherGame', kind: '2d', zh: '另一款游戏', en: 'Another Game',
    summary: { zh: '第二段简介', en: 'A newly registered game.' }
  });
  return Buffer.from('export const FEATURED_ID = "test-case";\nexport const GAMES = ' + JSON.stringify(games) + ';\n');
}

export function readmeBytes(catalog, frame = readmeFrame) {
  return Buffer.from(updateShowcaseReadme(frame, readCatalog(catalog.toString()).games));
}
