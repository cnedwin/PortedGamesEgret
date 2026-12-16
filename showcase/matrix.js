// This view reads the generated source matrix and the showcase's localized game names.
import { MATRIX } from './capabilities.js';
import { GAMES } from './games.js';

const REPO = 'https://github.com/cnedwin/PortedGamesEgret/blob/main/';
const ENGINE = 'https://github.com/cnedwin/Egret_rebuild/commit/';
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
    lead: '查找各款游戏使用的模块入口和关键 API。圆点链接到检测到导入或调用的源码。运行效果、性能和真机兼容性以各案例的验收记录为准。',
    baseline: '入口清单基准',
    pins: '各游戏的运行版本以各自的引擎副本为准。',
    search: '查找能力',
    placeholder: '输入 API、模块名或中文名称',
    game: '游戏',
    coverage: '源码案例',
    filterLabel: '矩阵筛选',
    any: '全部覆盖情况',
    multiple: '两个以上案例',
    single: '一个案例',
    none: '暂无案例',
    entries: '引擎与 Spine 入口',
    apis: '关键 API',
    other: '其他相关入口',
    capability: '能力',
    count: '案例数',
    used: (game, file) => game + ' 的源码示例 ' + file,
    foot: '由 tools/capability-matrix.mjs 从游戏源码生成，排除引擎副本、测试、工具和构建产物。',
    summary: (games, total, multiple, single, none) => games + ' 款游戏 · ' + total + ' 项能力 · ' + multiple + ' 项有多个案例 · ' + single + ' 项有一个案例 · ' + none + ' 项暂无案例',
    results: (count) => count ? '显示 ' + count + ' 项能力' : '没有符合条件的能力，请调整筛选。',
    pageTitle: '引擎能力矩阵 · 新白鹭引擎游戏案例',
  },
  en: {
    brand: 'Egret Showcase',
    all: 'All games',
    engine: 'Engine source',
    langButton: '中文',
    langLabel: '切换到中文',
    title: 'Engine capability matrix',
    lead: 'Find the module entry points and key APIs used by each game. Each dot links to source with a detected import or call. See each case’s verification records for runtime behavior, performance and device compatibility.',
    baseline: 'Export list baseline',
    pins: 'Each game runs on its own pinned engine copy.',
    search: 'Find a capability',
    placeholder: 'Enter an API, module or feature name',
    game: 'Game',
    coverage: 'Source examples',
    filterLabel: 'Matrix filters',
    any: 'Any coverage',
    multiple: 'Two or more examples',
    single: 'One example',
    none: 'No examples found',
    entries: 'Engine and Spine entries',
    apis: 'Key APIs',
    other: 'Other related entries',
    capability: 'Capability',
    count: 'Examples',
    used: (game, file) => game + ' source example ' + file,
    foot: 'Generated from game source by tools/capability-matrix.mjs, excluding engine copies, tests, tools and build output.',
    summary: (games, total, multiple, single, none) => games + ' games · ' + total + ' capabilities · ' + multiple + ' with multiple examples · ' + single + ' with one example · ' + none + ' with none found',
    results: (count) => count ? 'Showing ' + count + (count === 1 ? ' capability' : ' capabilities') : 'No matching capabilities. Try adjusting the filters.',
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

const names = new Map(GAMES.map((game) => [game.folder, game]));
const nameOf = (folder) => names.get(folder)?.[lang] ?? folder;
const coverageOf = (row) => row.games.length > 1 ? 'multiple' : row.games.length === 1 ? 'single' : 'none';
const search = $('[data-filter="search"]');
const game = $('[data-filter="game"]');
const coverage = $('[data-filter="coverage"]');
const tables = [...document.querySelectorAll('[data-table]')];

function setOptions(select, options) {
  const previous = select.value;
  select.replaceChildren(...options.map(([value, name]) => new Option(name, value)));
  select.value = options.some(([value]) => value === previous) ? previous : '';
}

function table(rows, folders) {
  const t = WORDS[lang];
  const head = folders.map((folder) => '<th scope="col"><span>' + escape(nameOf(folder)) + '</span></th>').join('');
  const body = rows.map((row) => {
    const uses = new Map(row.games.map(({ game, file }) => [game, file]));
    const cells = folders.map((folder) => {
      const file = uses.get(folder);
      if (!file) return '<td></td>';
      const label = escape(t.used(nameOf(folder), file));
      return '<td><a class="mark" href="' + REPO + escape(file) + '" title="' + label + '" aria-label="' + label + '"></a></td>';
    }).join('');
    return '<tr><th scope="row">' + escape(row.label) + '</th><td class="count">' + row.games.length + '</td>' + cells + '</tr>';
  }).join('');
  return '<table><thead><tr><th scope="col">' + t.capability + '</th><th scope="col" class="count">' + t.count + '</th>' +
    head + '</tr></thead><tbody>' + body + '</tbody></table>';
}

function renderTables() {
  const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const folders = game.value ? [game.value] : MATRIX.games;
  const rows = MATRIX.rows.filter((row) => {
    const text = (row.label + ' ' + row.id).toLowerCase();
    return query.every((term) => text.includes(term)) &&
      (!coverage.value || coverageOf(row) === coverage.value) &&
      (!game.value || row.games.some((use) => use.game === game.value));
  });
  for (const node of tables) {
    const hits = rows.filter((row) => row.kind === node.dataset.table);
    node.closest('section').hidden = hits.length === 0;
    node.innerHTML = hits.length ? table(hits, folders) : '';
  }
  $('[data-results]').textContent = WORDS[lang].results(rows.length);
}

function render() {
  const t = WORDS[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t.pageTitle;
  document.querySelector('meta[name="description"]').content = t.lead;
  for (const node of document.querySelectorAll('[data-t]')) {
    const value = t[node.dataset.t];
    if (typeof value === 'string') node.textContent = value;
  }
  const counts = { multiple: 0, single: 0, none: 0 };
  for (const row of MATRIX.rows) counts[coverageOf(row)]++;
  $('[data-summary]').textContent = t.summary(MATRIX.games.length, MATRIX.rows.length, counts.multiple, counts.single, counts.none);
  if (MATRIX.commit) {
    $('[data-baseline-row]').hidden = false;
    $('[data-baseline]').href = ENGINE + MATRIX.commit;
    $('[data-baseline]').textContent = MATRIX.commit.slice(0, 7);
  }
  const button = $('.lang');
  button.textContent = t.langButton;
  button.setAttribute('aria-label', t.langLabel);
  $('.brand').href = $('.catalog-link').href = './?lang=' + lang;
  $('.matrix-filters').setAttribute('aria-label', t.filterLabel);
  search.placeholder = t.placeholder;
  setOptions(game, [['', t.all], ...MATRIX.games.map((folder) => [folder, nameOf(folder)])]);
  setOptions(coverage, [['', t.any], ...Object.keys(counts).map((kind) => [kind, t[kind]])]);
  renderTables();
}

search.addEventListener('input', renderTables);
game.addEventListener('change', renderTables);
coverage.addEventListener('change', renderTables);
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
