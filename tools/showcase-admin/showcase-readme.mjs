import { readCatalog } from './catalog.mjs';

export const CATALOG_PATH = 'showcase/games.js';
export const README_PATH = 'README.md';
const START = '<!-- showcase-catalog:start -->';
const END = '<!-- showcase-catalog:end -->';
const SITE = 'https://cnedwin.github.io/PortedGamesEgret/';

function markdown(text) {
  return text.trim().replace(/\s+/gu, ' ').replace(/[&<>]/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char]
  ).replace(/[\\\x60*_[\]~|!#]/g, '\\$&').replace(/^(?:[-+=]|\d+[.)])/, match =>
    match.slice(0, -1) + '\\' + match.at(-1)
  );
}

function gameLinks({ id, folder, kind }) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id) ||
      typeof folder !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/i.test(folder) ||
      !['2d', '3d'].includes(kind)) {
    throw new TypeError('Invalid game path or type for ' + id);
  }
  return { play: SITE + folder + '/', casePath: '#/' + id, guide: folder + '/README.md' };
}

function renderGames(games, eol) {
  const two = games.filter(game => game.kind === '2d').length;
  const three = games.length - two;
  const index = [];
  const cases = [];
  for (const game of games) {
    const { play, casePath, guide } = gameLinks(game);
    const zh = markdown(game.zh), en = markdown(game.en);
    index.push('| [' + zh + ' · ' + en + '](' + SITE + casePath + ') | ' + game.kind.toUpperCase() +
      ' | [试玩 / Play](' + play + ') |');
    cases.push('### ' + zh + ' · ' + en, '',
      markdown(game.summary.zh), '',
      markdown(game.summary.en), '',
      '[在线试玩 / Play](' + play + ') · [案例实景](' + SITE + casePath + ') · ' +
      '[English case study](' + SITE + '?lang=en' + casePath + ') · [游戏指南 / Guide](' + guide + ')', '');
  }
  return [
    START,
    '<!-- Generated from showcase/games.js. Run npm run showcase:readme. -->',
    '',
    '直接在浏览器试玩 ' + games.length + ' 款白鹭游戏 Demo（' + two + ' 款 2D，' + three +
      ' 款 3D）。每个案例提供实拍截图和引擎能力说明。',
    '',
    'Play ' + games.length + ' Egret demos in your browser (' + two + ' 2D, ' + three +
      ' 3D). Each case study includes gameplay screenshots and engine features.',
    '',
    '<details>',
    '<summary>展开 ' + games.length + ' 款游戏索引 · Browse all ' + games.length + ' games</summary>',
    '',
    '| 游戏 · Game | 类型 · Type | 试玩 · Play |',
    '| --- | --- | --- |',
    ...index,
    '',
    '</details>',
    '',
    '## 游戏案例 · Game demos',
    '',
    ...cases,
    END,
  ].join(eol);
}

export function updateShowcaseReadme(readme, games) {
  const start = [...readme.matchAll(/^<!-- showcase-catalog:start -->\r?$/gm)];
  const end = [...readme.matchAll(/^<!-- showcase-catalog:end -->\r?$/gm)];
  if (start.length !== 1 || end.length !== 1 || end[0].index <= start[0].index) {
    throw Object.assign(new Error('README must have one showcase catalog block.'), { code: 'README_BLOCK' });
  }
  const eol = start[0][0].endsWith('\r') ? '\r\n' : '\n';
  const offset = end[0].index + END.length;
  return readme.slice(0, start[0].index) + renderGames(games, eol) + readme.slice(offset);
}

/** The caller can only submit catalog edits or media. README is derived from the commit parent. */
export async function deriveShowcaseReadme(files, readParent) {
  const catalog = files.get(CATALOG_PATH) ?? await readParent(CATALOG_PATH);
  const readme = await readParent(README_PATH);
  const next = Buffer.from(updateShowcaseReadme(readme.toString('utf8'), readCatalog(catalog.toString('utf8')).games));
  return next.equals(readme) ? files : new Map([...files, [README_PATH, next]]);
}
