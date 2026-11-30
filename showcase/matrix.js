// The capability matrix page: the same table as CAPABILITIES.md, read from showcase/capabilities.js, which
// tools/capability-matrix.mjs writes. Rows are engine entries and key APIs, columns the games; a mark links the file.
import { MATRIX } from './capabilities.js';
import { GAMES } from './games.js';

const REPO = 'https://github.com/cnedwin/PortedGamesEgret/blob/main/';
const $ = (selector) => document.querySelector(selector);
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const WORDS = {
  zh: {
    brand: '白鹭游戏案例',
    all: '全部游戏',
    engine: '引擎源码',
    langButton: 'EN',
    langLabel: 'Switch to English',
    title: '引擎能力矩阵',
    lead: '新白鹭引擎的入口和关键 API 在哪个游戏里用到、用在哪个文件。点格子里的标记查看源码证据。只统计游戏源码，不含引擎副本、测试、工具和生成的构建包；不等同于运行时或真机验收。',
    entries: '入口',
    apis: '关键 API',
    gaps: '缺口',
    gapsLead: '少于两款游戏用到的能力：只有一个例子，或者还没有例子。',
    capability: '能力',
    count: '游戏数',
    none: '还没有游戏用到',
    used: (game, file) => `${game} 在 ${file} 里用到`,
    foot: '由 tools/capability-matrix.mjs 从游戏源码生成。',
    summary: (games, total, used, gaps, commit) => `${games} 款游戏 · ${total} 项能力 · ${used} 项已有源码示例 · ${gaps} 项覆盖缺口${commit ? ` · 引擎入口基准 ${commit}` : ''}`,
    pageTitle: '引擎能力矩阵 · 新白鹭引擎游戏案例',
  },
  en: {
    brand: 'Egret Showcase',
    all: 'All games',
    engine: 'Engine source',
    langButton: '中文',
    langLabel: '切换到中文',
    title: 'Engine capability matrix',
    lead: 'Egret engine entries and key APIs, with links to source evidence. Only game source is counted, not vendored engine code, tests, tools or generated bundles. This is not runtime or device acceptance.',
    entries: 'Entries',
    apis: 'Key APIs',
    gaps: 'Gaps',
    gapsLead: 'Capabilities fewer than two games use: one example at most.',
    capability: 'Capability',
    count: 'Games',
    none: 'No game uses it yet',
    used: (game, file) => `${game} uses it in ${file}`,
    foot: 'Made from the games’ source by tools/capability-matrix.mjs.',
    summary: (games, total, used, gaps, commit) => `${games} games · ${total} capabilities · ${used} with source examples · ${gaps} coverage gaps${commit ? ` · engine export baseline ${commit}` : ''}`,
    pageTitle: 'Engine capability matrix · Egret Rebuild Game Showcase',
  },
};

function storedLanguage() {
  try {
    const saved = localStorage.getItem('egret-demos-lang');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    /* storage can be unavailable */
  }
  return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}
let lang = new URLSearchParams(location.search).get('lang') ?? storedLanguage();
if (lang !== 'zh' && lang !== 'en') lang = 'zh';

const nameOf = (folder) => {
  const game = GAMES.find((g) => g.folder === folder);
  return game ? game[lang] : folder;
};

function table(rows) {
  const t = WORDS[lang];
  const head = MATRIX.games.map((folder) => `<th scope="col"><span>${escape(nameOf(folder))}</span></th>`).join('');
  const body = rows
    .map((row) => {
      const cells = MATRIX.games
        .map((folder) => {
          const hit = row.games.find((g) => g.game === folder);
          return hit
            ? `<td><a class="mark" href="${REPO}${escape(hit.file)}" title="${escape(t.used(nameOf(folder), hit.file))}" aria-label="${escape(t.used(nameOf(folder), hit.file))}"></a></td>`
            : '<td></td>';
        })
        .join('');
      const thin = row.kind !== 'other' && row.games.length < 2 ? ' class="thin"' : '';
      return `<tr${thin}><th scope="row">${escape(row.label)}</th><td class="count">${row.games.length}</td>${cells}</tr>`;
    })
    .join('');
  return `<table><thead><tr><th scope="col">${t.capability}</th><th scope="col" class="count">${t.count}</th>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function render() {
  const t = WORDS[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t.pageTitle;
  for (const node of document.querySelectorAll('[data-t]')) {
    const value = t[node.dataset.t];
    if (typeof value === 'string') node.textContent = value;
  }
  const button = $('.lang');
  $('[data-summary]').textContent = t.summary(MATRIX.games.length, MATRIX.rows.length,
    MATRIX.rows.filter((row) => row.games.length > 0).length,
    MATRIX.rows.filter((row) => row.kind !== 'other' && row.games.length < 2).length,
    MATRIX.commit?.slice(0, 7));
  button.textContent = t.langButton;
  button.setAttribute('aria-label', t.langLabel);
  $('.brand').href = $('.catalog-link').href = `./?lang=${lang}`;
  $('[data-table="entries"]').innerHTML = table(MATRIX.rows.filter((row) => row.kind !== 'api'));
  $('[data-table="apis"]').innerHTML = table(MATRIX.rows.filter((row) => row.kind === 'api'));
  $('.matrix-gaps').innerHTML = MATRIX.rows
    .filter((row) => row.kind !== 'other' && row.games.length < 2)
    .map((row) => {
      const used = row.games.length ? row.games.map((g) => `<a href="${REPO}${escape(g.file)}">${escape(nameOf(g.game))}</a>`).join('、') : `<em>${t.none}</em>`;
      return `<li><code>${escape(row.label)}</code><span>${used}</span></li>`;
    })
    .join('');
}

$('.lang').addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
  try {
    localStorage.setItem('egret-demos-lang', lang);
  } catch {
    /* not remembered this time */
  }
  render();
});
render();
