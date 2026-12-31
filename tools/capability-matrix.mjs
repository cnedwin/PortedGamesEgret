#!/usr/bin/env node
// 引擎能力矩阵：每个游戏（不含 vendor/）从哪些 @egret/... 入口导入、用了哪些关键 API、用在哪个文件。
// 行是能力，列是游戏，格子链接到用这项能力的文件；README 能力对照表里写了文件的，优先用 README 写的。
// 模块入口基于固定引擎提交的引擎和 Spine 导出，案例稀少的项目列在「案例覆盖」一节。
//   node tools/capability-matrix.mjs            生成 CAPABILITIES.md 和 showcase/capabilities.js
//   node tools/capability-matrix.mjs --check    两份文件与现在的代码不一致时报错
//   --engine <引擎仓库>                         从明确指定的检出刷新入口和正式版标签；平时复用 tools/engine-exports.json
//
// The engine capability matrix: which @egret/... entries each game imports (vendor/ left out), which key APIs it calls,
// and in which file. Rows are capabilities, columns games, and each cell links the file that uses it, the file named in
// the game's README capability table first. The entry baseline is the pinned engine and Spine exports.
// Rows with limited source evidence are listed under "Source coverage". `--check` detects stale outputs.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { ROOT, engineCommit, gameFolders, sectionsOf } from './check-standard.mjs';
import { KEY_APIS, detectCapabilities, sourceScripts } from './capability-detection.mjs';
import { COVERAGE_REVIEW, REVIEW_BASE, hasReviewSignals } from './capability-coverage.mjs';
export { KEY_APIS } from './capability-detection.mjs';

const args = process.argv.slice(2);
const check = args.includes('--check');
const engineAt = args.includes('--engine') ? resolve(args[args.indexOf('--engine') + 1]) : null;
const CACHE = join(ROOT, 'tools', 'engine-exports.json');
const MARKDOWN = join(ROOT, 'CAPABILITIES.md');
const SHOWCASE = join(ROOT, 'showcase', 'capabilities.js');
const README = join(ROOT, 'README.md');
const HOME = join(ROOT, 'index.html');
const ENGINE = 'https://github.com/cnedwin/Egret_rebuild';
const reviewedExamples = COVERAGE_REVIEW.flatMap(({ id, examples = [] }) => examples.map((example) => ({ id, ...example })));
const evaluations = new Map(COVERAGE_REVIEW.filter(({ evaluation }) => evaluation).map(({ id, evaluation }) => [id, evaluation]));

function sourceEvidence(id, file) {
  const evaluation = evaluations.get(id);
  return evaluation?.file === file ? { file, evaluation: evaluation.report } : { file };
}

/** The entries the engine publishes, from its package.json, or the copy kept beside this tool. */
function engineEntries(pins) {
  // Only an explicit refresh may switch the baseline to another checkout.
  const saved = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : null;
  if (!engineAt && saved) return saved;
  if (engineAt && existsSync(join(engineAt, '.git'))) {
    const root = engineAt;
    const git = (...flags) => execFileSync('git', ['-C', root, ...flags], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
    });
    const commit = git('rev-parse', '--verify', 'HEAD').trim();
    // Read the manifests from this exact commit, including in linked or sparse worktrees.
    const entries = [];
    for (const name of ['engine', 'spine']) {
      const path = `packages/${name}/package.json`;
      if (name === 'spine' && !git('ls-tree', commit, '--', path).trim()) continue;
      const manifest = JSON.parse(git('show', `${commit}:${path}`));
      entries.push(...Object.keys(manifest.exports).map((key) => key === '.' ? manifest.name : manifest.name + '/' + key.slice(2)));
    }
    // Stable tags can be annotated or lightweight. A shallow checkout may lack older tags.
    const tags = new Map(Object.entries(saved?.releases ?? {}));
    for (const ref of git('for-each-ref', '--format=%(refname:short) %(objectname) %(*objectname)', 'refs/tags/v*').split('\n')) {
      const [tag, object, target] = ref.trim().split(' ');
      if (/^v\d+\.\d+\.\d+$/.test(tag)) tags.set(target || object, tag.slice(1));
    }
    const releases = Object.fromEntries([...new Set([commit, ...Object.values(pins)])].sort()
      .filter(sha => tags.has(sha)).map(sha => [sha, tags.get(sha)]));
    return { commit, releases, entries };
  }
  if (engineAt) throw new Error(`--engine 须指向引擎 Git 检出 · --engine must point to an engine Git checkout: ${engineAt}`);
  throw new Error('找不到引擎的 package.json，也没有 tools/engine-exports.json · no engine package.json and no cached list; pass --engine <path>.');
}

/** The files named in a README's capability table, by what the row names. */
function readmeFiles(folder) {
  const file = join(ROOT, folder, 'README.md');
  if (!existsSync(file)) return [];
  const section = sectionsOf(readFileSync(file, 'utf8')).find((s) => /capabilit|引擎能力/i.test(s.heading));
  if (!section) return [];
  const rows = [];
  for (const line of section.text.split('\n')) {
    if (!line.startsWith('|') || /^\|\s*-/.test(line)) continue;
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (cells.length < 3) continue;
    const paths = [...cells[cells.length - 1].matchAll(/`([^`]+\.(?:m?js|html|css))`|\]\(([^)]+\.(?:m?js|html))\)/g)].map((m) => (m[1] ?? m[2]).replace(/^\.\//, ''));
    if (paths.length) rows.push({ names: cells[0], file: paths[0] });
  }
  return rows;
}

const posix = (path) => path.split('\\').join('/');

/** What one game uses: capability id → the file (relative to the repository) that shows it. */
function usesOf(folder) {
  const found = new Map(), evidence = new Map(), via = new Map();
  for (const file of sourceScripts(join(ROOT, folder))) {
    const text = readFileSync(file, 'utf8'),
      at = posix(relative(ROOT, file));
    const ids = detectCapabilities(text);
    evidence.set(at, ids);
    for (const id of ids) if (!found.has(id)) found.set(id, sourceEvidence(id, at));
    for (const example of reviewedExamples) {
      if (example.file === at && hasReviewSignals(example, text)) {
        via.set(example.id, { file: at, via: example.via });
      }
    }
  }
  // The README's own table names the file to read first, when it names one that exists.
  for (const row of readmeFiles(folder)) {
    const path = posix(join(folder, row.file));
    if (!evidence.has(path)) continue;
    for (const id of found.keys()) {
      const short = id.replace('@egret/engine/', '').replace('@egret/', '');
      // A whole name only: `@egret/engine/webgl2` must not match inside `@egret/engine/webgl2/world3d`.
      const whole = (name) => new RegExp(`(^|[^\\w/@-])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w/-])`).test(row.names);
      if (evidence.get(path).has(id) && (whole(id) || (id.startsWith('@egret') && short.length > 3 && whole(short)))) {
        found.set(id, sourceEvidence(id, path));
      }
    }
  }
  for (const [id, example] of via) if (!found.has(id)) found.set(id, example);
  return found;
}

function build() {
  const games = gameFolders().filter((folder) => !folder.startsWith('templates/'));
  const pins = Object.fromEntries(games.map(game => [game, engineCommit(game)]));
  const exports = engineEntries(pins);
  const { commit, entries, releases } = exports;
  const versions = Object.fromEntries(games.map(game => [game, releases[pins[game]] ?? pins[game]?.slice(0, 8) ?? '—']));
  const uses = new Map(games.map((game) => [game, usesOf(game)]));
  const imported = new Set([...uses.values()].flatMap((map) => [...map.keys()].filter((key) => key.startsWith('@egret'))));
  const rows = [
    ...entries.map((id) => ({ id, kind: 'entry', label: '`' + id + '`' })),
    // Entries a game imports that are not in the engine's exports (another package, or an older name).
    ...[...imported].filter((id) => !entries.includes(id)).sort().map((id) => ({ id, kind: 'other', label: '`' + id + '`' })),
    ...KEY_APIS.map((key) => ({ id: key.id, kind: 'api', label: `${key.zh} · ${key.en} (\`${key.id}\`)` }))
  ].map((row) => ({ ...row, games: games.filter((game) => uses.get(game).has(row.id)).map((game) => ({ game, ...uses.get(game).get(row.id) })) }));
  return { commit, version: releases[commit], versions, games, rows, exports };
}

function markdown({ commit, version, versions, games, rows }) {
  const cell = (row, game) => {
    const hit = row.games.find((g) => g.game === game);
    if (!hit) return '';
    if (hit.evaluation) return `[△](${hit.evaluation})`;
    return `[${hit.via ? '○' : '✔'}](${hit.file})`;
  };
  const table = (list) => [
    `| 能力 · Capability | 游戏数 · Games | ${games.join(' | ')} |`,
    `|---|:-:|${games.map(() => ':-:').join('|')}|`,
    ...list.map((row) => `| ${row.label} | ${row.games.length} | ${games.map((game) => cell(row, game)).join(' | ')} |`)
  ];
  const limited = rows.filter((row) => row.games.length < 2);
  const baseline = ` [${version ? 'Egret ' + version + ' · ' : ''}${commit.slice(0, 8)}](${ENGINE}/commit/${commit})`;
  return [
    '# 引擎能力矩阵 · Engine capability matrix',
    '',
    '由 `node tools/capability-matrix.mjs` 生成，用 `--check` 检查是否与源码同步。✔ 链接到直接导入或调用，○ 链接到经核对的上层接口，△ 链接到私有评估环境的实测记录。统计排除引擎副本、测试、工具和构建产物。运行效果、性能和真机兼容性以各案例的验收记录为准。',
    '',
    'Generated by `node tools/capability-matrix.mjs`. Use `--check` to detect drift. A ✔ links to a direct import or call, a ○ links to reviewed use through a public interface, and a △ links to measured results from a private evaluation environment. The scan excludes engine copies, tests, tools and build output. Each case’s verification notes cover runtime behavior, performance and device compatibility.',
    '',
    '入口清单取自引擎与 Spine 的导出' + (baseline ? '，基准为' + baseline : '') + '。展示站从同一份引擎快照按需加载，各游戏分别声明所需入口。',
    '',
    'The entry list comes from the Engine and Spine exports' + (baseline ? ' at' + baseline : '') + '. The gallery loads each game’s entries on demand from one pinned snapshot.',
    '',
    '## 各游戏引擎版本 · Engine versions by game',
    '',
    ...[...new Set(Object.values(versions))].sort().map(v => {
      const members = games.filter(game => versions[game] === v);
      return `- **${v}** (${members.length}) · ` + members.map(game => `[${game}](${game}/vendor/SOURCE.md)`).join(', ');
    }),
    '',
    '## 引擎与 Spine 入口 · Engine and Spine entries',
    '',
    ...table(rows.filter((row) => row.kind === 'entry')),
    '',
    '## 关键 API · Key APIs',
    '',
    ...table(rows.filter((row) => row.kind === 'api')),
    '',
    '## 其他相关入口 · Other related entries',
    '',
    ...table(rows.filter((row) => row.kind === 'other')),
    '',
    '## 案例覆盖 · Source coverage',
    '',
    '以下是扫描中只找到一个案例或暂未找到案例的能力，供后续挑选展示案例。',
    '',
    'The scan found one example or none for the capabilities below. Use this list when selecting future showcase cases.',
    '',
    '| 能力 · Capability | 用到的游戏 · Used by |',
    '|---|---|',
    ...limited.map((row) => `| ${row.label} | ${row.games.length ? `${cell(row, row.games[0].game)} ${row.games[0].game}` : '暂无案例 · None found'} |`),
    '',
    '## 逐项覆盖复核 · Coverage review',
    '',
    `复核对象为 [${REVIEW_BASE.slice(0, 7)}](https://github.com/cnedwin/PortedGamesEgret/blob/${REVIEW_BASE}/CAPABILITIES.md) 中原本无案例的 19 行。P1 为优先验证，P2 为后续验证，P3 为有明确需求再验证。`,
    '',
    `The review covers the 19 empty rows at [${REVIEW_BASE.slice(0, 7)}](https://github.com/cnedwin/PortedGamesEgret/blob/${REVIEW_BASE}/CAPABILITIES.md). Validate P1 first, P2 next and P3 when needed.`,
    '',
    '| 入口或 API · Entry or API | 复核发现 · Finding | 证据或推荐路线 · Evidence or proposed route |',
    '|---|---|---|',
    ...COVERAGE_REVIEW.map((item) => {
      const examples = rows.find((row) => row.id === item.id)?.games ?? [];
      const evidence = examples.map((use) => use.evaluation
        ? `[${use.game} · 私有评估实测 / private evaluation](${use.evaluation}) · [源码 / source](${use.file})`
        : `[${use.game}](${use.file})${use.via ? ` · \`${use.via}\`` : ''}`).join('<br>');
      const verification = item.verification ? `<br>[验收记录 / Verification record](${item.verification})` : '';
      const candidate = item.candidate;
      const plan = candidate ? `P${item.priority} · [${candidate.game}](${candidate.file})<br>${candidate.route.zh}<br>${candidate.route.en}` : '';
      return `| \`${item.id}\` | ${item.note.zh}<br>${item.note.en} | ${evidence ? evidence + verification : plan || '暂无案例 · None found'} |`;
    }),
    ''
  ].join('\n');
}

function showcase({ commit, version, versions, games, rows }) {
  const data = {
    commit, version, versions, games,
    rows: rows.map(({ id, kind, label, games: used }) => ({ id, kind, label: label.replaceAll('`', ''), games: used })),
    review: {
      base: REVIEW_BASE,
      items: COVERAGE_REVIEW.map(({ id, note, priority, candidate, verification }) => ({ id, note, priority, candidate, verification }))
    }
  };
  return (
    '// 由 tools/capability-matrix.mjs 生成，不要手改 · Made by tools/capability-matrix.mjs; do not edit by hand.\n' +
    `export const MATRIX = ${JSON.stringify(data, null, 1)};\n`
  );
}

function homepage({ version }) {
  const source = readFileSync(HOME, 'utf8').replaceAll('\r\n', '\n');
  const marker = /<a class="hero-release" data-release[^>]*>.*?<\/a>/;
  if (!marker.test(source)) throw new Error('Missing showcase release link');
  const attrs = version ? `href="${ENGINE}/releases/tag/v${version}"` : 'hidden';
  const label = version ? ` · Egret ${version} ↗` : '';
  return source.replace(marker, `<a class="hero-release" data-release ${attrs}><span data-t="release">能力矩阵基准</span>${label}</a>`);
}

function readme({ version, commit }) {
  const source = readFileSync(README, 'utf8').replaceAll('\r\n', '\n');
  const link = version ? `[Egret Rebuild ${version}](${ENGINE}/releases/tag/v${version})` : 'Egret Rebuild';
  const prefix = '引擎能力矩阵基准 · Matrix baseline ';
  if (!source.includes(prefix)) throw new Error('Missing README matrix baseline');
  return source.replace(/^引擎能力矩阵基准 · Matrix baseline .*$/m,
    prefix + link + ` ([\`${commit.slice(0, 8)}\`](${ENGINE}/commit/${commit})) · [引擎能力矩阵 / Capability matrix](https://cnedwin.github.io/PortedGamesEgret/capabilities.html)`);
}

const matrix = build();
const outputs = [
  [CACHE, JSON.stringify(matrix.exports, null, 2) + '\n'],
  [HOME, homepage(matrix)],
  [README, readme(matrix)],
  [MARKDOWN, markdown(matrix)],
  [SHOWCASE, showcase(matrix)]
];
if (check) {
  const stale = outputs.filter(([file, text]) => !existsSync(file) || readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text).map(([file]) => posix(relative(ROOT, file)));
  if (stale.length) {
    console.error(`能力矩阵过期 · The capability matrix is out of date: ${stale.join(', ')}\n运行 · Run: node tools/capability-matrix.mjs`);
    process.exit(1);
  }
  console.log(`能力矩阵是最新的 · The capability matrix is up to date (${matrix.rows.length} rows, ${matrix.games.length} games).`);
} else {
  for (const [file, text] of outputs) {
    if (!existsSync(file) || readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text) writeFileSync(file, text);
  }
  const none = matrix.rows.filter((row) => row.games.length === 0).length;
  const single = matrix.rows.filter((row) => row.games.length === 1).length;
  console.log(`写好 · Wrote CAPABILITIES.md and showcase/capabilities.js: ${matrix.rows.length} rows, ${matrix.games.length} games, ${single} with one example and ${none} with none found.`);
}
