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
    official: '白鹭官网',
    backup: 'GitHub Pages 备用站',
    langButton: 'EN',
    langLabel: 'Switch to English',
    title: '引擎能力矩阵',
    lead: '查找各款游戏使用的模块入口和关键 API。圆点链接到直接使用或经上层接口使用的游戏源码。运行效果、性能和真机兼容性以各案例的验收记录为准。',
    baseline: '入口清单基准',
    pins: '内置引擎', gamesOn: (v, n) => v + '（' + n + ' 款）',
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
    via: (via) => '，经 ' + via,
    evaluation: (game) => game + ' 的私有评估实测记录',
    directKey: '直接导入或调用',
    viaKey: '经已核对的上层接口使用',
    evaluationKey: '私有评估实测',
    reviewLink: '查看逐项复核与推荐案例',
    reviewTitle: '源码覆盖复核',
    reviewBase: '查看复核前的矩阵',
    reviewSummary: (total, covered, measured, pending) => '复核原来标为暂无案例的 ' + total + ' 项，补录 ' + covered + ' 项公开源码案例' +
      (measured ? '、' + measured + ' 项私有评估实测' : '') + '，待验证 ' + pending + ' 项。',
    reviewed: '已有源码案例',
    measured: '私有评估已实测',
    sourceEvidence: '接入源码',
    verification: '验收记录',
    recheck: '需要重新核对',
    priority: { 1: 'P1 · 优先验证', 2: 'P2 · 后续验证', 3: 'P3 · 有明确需求再验证' },
    recommended: '推荐案例',
    plan: '验证路线',
    foot: '由 tools/capability-matrix.mjs 从游戏源码生成，排除引擎副本、测试、工具和构建产物。',
    summary: (games, total, multiple, single, none) => games + ' 款游戏 · ' + total + ' 项能力 · ' + multiple + ' 项有多个案例 · ' + single + ' 项有一个案例 · ' + none + ' 项暂无案例',
    results: (count) => count ? '显示 ' + count + ' 项能力' : '没有符合条件的能力，请调整筛选。',
    pageTitle: '引擎能力矩阵 · 新白鹭引擎游戏案例',
  },
  en: {
    brand: 'Egret Showcase',
    all: 'All games',
    engine: 'Engine source',
    official: 'Egret website',
    backup: 'GitHub Pages mirror',
    langButton: '中文',
    langLabel: '切换到中文',
    title: 'Engine capability matrix',
    lead: 'Find the module entry points and key APIs used by each game. Each dot links to game source that imports, calls or reaches the capability through a public interface. See the case’s verification records for runtime behavior, performance and device compatibility.',
    baseline: 'Export list baseline',
    pins: 'Engine versions', gamesOn: (v, n) => v + ' (' + n + ')',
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
    via: (via) => ' via ' + via,
    evaluation: (game) => game + ' private evaluation results',
    directKey: 'Direct import or call',
    viaKey: 'Reviewed use through a public interface',
    evaluationKey: 'Private evaluation result',
    reviewLink: 'See the coverage review and recommended games',
    reviewTitle: 'Source coverage review',
    reviewBase: 'See the pre-review matrix',
    reviewSummary: (total, covered, measured, pending) => 'Reviewed ' + total + ' items previously listed with no examples. Added ' + covered + ' public source cases' +
      (measured ? ' and ' + measured + ' private evaluation results' : '') + '. ' + pending + ' await validation.',
    reviewed: 'Existing source examples',
    measured: 'Verified in private evaluation',
    sourceEvidence: 'Integration source',
    verification: 'Verification record',
    recheck: 'Evidence to recheck',
    priority: { 1: 'P1 · Validate first', 2: 'P2 · Validate next', 3: 'P3 · Validate when needed' },
    recommended: 'Recommended game',
    plan: 'Validation route',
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
    const uses = new Map(row.games.map((evidence) => [evidence.game, evidence]));
    const cells = folders.map((folder) => {
      const use = uses.get(folder);
      if (!use) return '<td></td>';
      if (use.evaluation) {
        const label = escape(t.evaluation(nameOf(folder)));
        return '<td><a class="mark is-evaluation" href="' + REPO + escape(use.evaluation) +
          '" title="' + label + '" aria-label="' + label + '">△</a></td>';
      }
      const label = escape(t.used(nameOf(folder), use.file) + (use.via ? t.via(use.via) : ''));
      return '<td><a class="mark' + (use.via ? ' is-via' : '') + '" href="' + REPO + escape(use.file) +
        '" title="' + label + '" aria-label="' + label + '"></a></td>';
    }).join('');
    return '<tr><th scope="row">' + escape(row.label) + '</th><td class="count">' + row.games.length + '</td>' + cells + '</tr>';
  }).join('');
  return '<table><thead><tr><th scope="col">' + t.capability + '</th><th scope="col" class="count">' + t.count + '</th>' +
    head + '</tr></thead><tbody>' + body + '</tbody></table>';
}

function renderTables() {
  const t = WORDS[lang];
  const pins = $('[data-pins]');
  if (game.value) {
    const link = document.createElement('a');
    link.href = REPO + game.value + '/vendor/SOURCE.md';
    link.textContent = nameOf(game.value) + ' · Egret ' + MATRIX.versions[game.value];
    pins.replaceChildren(link);
  } else {
    const counts = new Map();
    for (const v of Object.values(MATRIX.versions)) counts.set(v, (counts.get(v) ?? 0) + 1);
    pins.textContent = t.pins + ' · ' + [...counts].map(([v, n]) => t.gamesOn(v, n)).join(' / ');
  }
  const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const folders = coverage.value === 'none' ? [] : game.value ? [game.value] : MATRIX.games;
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

function renderReview() {
  if (!MATRIX.review) return;
  const t = WORDS[lang];
  const rows = new Map(MATRIX.rows.map((row) => [row.id, row]));
  const items = MATRIX.review.items.map((item) => ({ ...item, uses: rows.get(item.id)?.games ?? [] }));
  const covered = items.filter((item) => item.uses.some((use) => !use.evaluation));
  const measured = items.filter((item) => item.uses.length && item.uses.every((use) => use.evaluation));
  const pending = items.filter((item) => !item.uses.length);
  $('[data-review-summary]').textContent = t.reviewSummary(items.length, covered.length, measured.length, pending.length);
  $('[data-review-base]').href = REPO.replace(/main\/$/, MATRIX.review.base + '/') + 'CAPABILITIES.md';
  const group = (title, records) => {
    if (!records.length) return '';
    return '<h3>' + title + '</h3><ul class="coverage-items">' + records.map((item) => {
      const links = item.uses.map((use) => use.evaluation
        ? '<a href="' + REPO + escape(use.evaluation) + '">' + escape(t.evaluation(nameOf(use.game))) + '</a> · <a href="' +
          REPO + escape(use.file) + '">' + t.sourceEvidence + '</a>'
        : '<a href="' + REPO + escape(use.file) + '">' + escape(nameOf(use.game)) + '</a>' +
          (use.via ? ' <code>' + escape(use.via) + '</code>' : '')).join(' · ');
      const verification = item.verification
        ? ' · <a href="' + REPO + escape(item.verification) + '">' + t.verification + '</a>' : '';
      const candidate = item.candidate;
      const plan = candidate
        ? '<p><strong>' + t.recommended + '</strong> <a href="' + REPO + escape(candidate.file) + '">' +
          escape(nameOf(candidate.game)) + '</a></p><p><strong>' + t.plan + '</strong> ' + escape(candidate.route[lang]) + '</p>'
        : '';
      return '<li><code class="coverage-id">' + escape(item.id) + '</code><p>' + escape(item.note[lang]) + '</p>' +
        (links ? '<p class="coverage-evidence">' + links + verification + '</p>' : plan) + '</li>';
    }).join('') + '</ul>';
  };
  $('[data-review]').innerHTML = group(t.reviewed, covered) + group(t.measured, measured) +
    Object.entries(t.priority).map(([priority, title]) =>
      group(title, pending.filter((item) => item.priority === Number(priority)))).join('') +
    group(t.recheck, pending.filter((item) => !item.priority));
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
    $('[data-baseline]').textContent = (MATRIX.version ? 'Egret ' + MATRIX.version + ' · ' : '') + MATRIX.commit.slice(0, 8);
  }
  const button = $('.lang');
  button.textContent = t.langButton;
  button.setAttribute('aria-label', t.langLabel);
  $('.brand').href = $('.catalog-link').href = './?lang=' + lang;
  // A cached document may predate the footer links.
  const official = $('.official-site'), backup = $('.backup-site');
  if (official) official.href = lang === 'en' ? 'https://egret.com/english/' : 'https://egret.com/';
  if (backup) {
    backup.hidden = location.hostname !== 'egret.com';
    backup.href = 'https://cnedwin.github.io/PortedGamesEgret/capabilities.html?lang=' + lang;
  }
  $('.matrix-filters').setAttribute('aria-label', t.filterLabel);
  search.placeholder = t.placeholder;
  setOptions(game, [['', t.all], ...MATRIX.games.map((folder) => [folder, nameOf(folder)])]);
  setOptions(coverage, [['', t.any], ...Object.keys(counts).map((kind) => [kind, t[kind]])]);
  renderTables();
  renderReview();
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
