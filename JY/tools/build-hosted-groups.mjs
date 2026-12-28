// node JY/tools/build-hosted-groups.mjs /path/to/approved-original.7z
// All outputs are part of this demo only. Rebuild from the pinned, local input.
// Never fetch source files or re-encode any artwork or sound.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire, registerHooks } from 'node:module';
import { deflateRawSync } from 'node:zlib';
import { checkPackEntries, normalizedPath } from '../browser/pack-format.mjs';
import { readTables } from '../browser/pack-data.mjs';
import { unpackFlatZip } from '../browser/pack-zip.mjs';
import initSqlJs from '../third-party/sql.js/sql-wasm-browser.mjs';
import { animationFrames, parseOpeningScript } from '../src/cifa-opening.mjs';
import { decodeSubmap, normalizeTileId } from '../src/kys-formats.mjs';
import { readTextureOffsets } from '../src/kys-texture-offsets.mjs';

const root = new URL('../', import.meta.url);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const input = process.argv[2];
if (!input) throw Error('Supply the local original 4in1 archive shipped in revision 824fa1c8.');
const source = await readFile(input);
const archiveDigest = digest(source);
assert.equal(archiveDigest, '9a09199453028cd5fc1797712efba5b0d3d407e1190fd212ba1f970722a2107c');

async function extract() {
  const decoder = new URL('browser/vendor/sevenzip-wasm/sevenzip-wasm.js', root);
  const hook = registerHooks({
    load(url, context, next) {
      return next(url, url === decoder.href ? { ...context, format: 'commonjs' } : context);
    },
  });
  let sevenZip;
  try { sevenZip = createRequire(import.meta.url)('../browser/vendor/sevenzip-wasm/sevenzip-wasm.js'); }
  finally { hook.deregister(); }
  const zip = await sevenZip({ print() {} });
  const { FS } = zip;
  FS.writeFile('/input.7z', source);
  assert.equal(zip.callMain(['x', '-bd', '-y', '/input.7z']), 0);
  const files = new Map();
  function visit(directory) {
    for (const name of FS.readdir(directory).sort()) {
      if (name === '.' || name === '..') continue;
      const path = directory + '/' + name;
      const stat = FS.lstat(path);
      if (FS.isDir(stat.mode)) { visit(path); continue; }
      assert(FS.isFile(stat.mode));
      const key = normalizedPath(path.slice('/game/'.length));
      assert(key && !files.has(key));
      files.set(key, Buffer.from(FS.readFile(path)));
      FS.unlink(path);
    }
  }
  visit('/game');
  return files;
}

const files = await extract();
const bytes = checkPackEntries(Array.from(files, ([path, data]) => ({ path, size: data.length })));
const save = unpackFlatZip(files.get('save/0.zip'));
const sqlite = await initSqlJs({ wasmBinary: await readFile(new URL('third-party/sql.js/sql-wasm-browser.wasm', root)) });
const db = new sqlite.Database(save.get('1.db'));
let tables;
try { tables = readTables(db); }
finally { db.close(); }
const groups = new Map();
function append(group, key, data) {
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push([key, data]);
}

function groupFor(path) {
  const [, area, file] = path.split('/');
  const number = Number(file?.match(/\d+/)?.[0]);
  if (/^script\//.test(path)) return [691, 692].includes(number) ? 'core' : 'events-' + Math.floor(number / 100);
  if (/^music\//.test(path)) return path.endsWith('.sf2') ? 'instruments' : 'music';
  if (/^sound\//.test(path)) return path.endsWith('/atk24.wav') ? 'opening-sound' : 'effects';
  if (!path.startsWith('resource/')) return 'core';
  if (area === 'smap.zip') return 'interior-archive';
  if (area === 'mmap.zip') return 'world-art';
  if (area.endsWith('.002')) return 'world';
  if (area.startsWith('warfld')) return 'battlefields';
  if (area === 'war.sta') return 'core';
  if (area === 'talkutf8.txt') return 'talk';
  if (area === 'fight') return 'fighter-' + number;
  if (area === 'title') return 'title';
  if (area === 'head') return [0,114].includes(number) ? 'opening-heads' : 'heads-' + Math.floor(number / 8);
  if (area === 'item') return 'items-' + Math.floor(number / 20);
  if (area === 'eft') return area;
  throw Error('Unassigned file: ' + path);
}

// Isolate the original ZIP records needed in the study and the inns. For
// classic art and tools, retain even unused frames and the exact ZIP headers.
function sceneTiles(id) {
  const { layers, events } = decodeSubmap(save.get('s1.grp'), save.get('d1.grp'), id);
  const ids = new Set(Array.from({ length: 28 }, (_, i) => i + 2501));
  for (const layer of [layers.earth, layers.building, layers.decoration]) {
    for (const value of layer) if (value > 0) ids.add(normalizeTileId(value));
  }
  for (const index of layers.eventIndex) {
    const event = events[index];
    if (!event) continue;
    ids.add(normalizeTileId(event.currentPic));
    if (event.beginPic >= 0) {
      for (let i = normalizeTileId(event.beginPic); i <= normalizeTileId(event.endPic); i++) ids.add(i);
    }
  }
  return ids;
}

function splitInterior() {
  const home = sceneTiles(70), inns = new Set([...sceneTiles(1), ...sceneTiles(61)]);
  for (const { name, args } of parseOpeningScript(files.get('script/event-cifa/691.cifa').toString())) {
    if (name !== 'PlayAnimation') continue;
    const { frames, final } = animationFrames(...args);
    for (const raw of [...frames, final]) home.add(args[0] === -1 ? raw : normalizeTileId(raw));
  }
  const path = 'resource/smap.zip', original = files.get(path);
  const archive = unpackFlatZip(original);
  const offsets = readTextureOffsets(65536, { text: new TextDecoder().decode(archive.get('index.txt')), binary: archive.get('index.ka') });
  const parts = new Map(), frames = new Map();
  const skeleton = Buffer.from(original);
  // This input has local deflate records without data descriptors. Reject
  // any change in layout instead of guessing at locations or ZIP metadata.
  let cursor = 0;
  while (original.readUInt32LE(cursor) === 0x04034b50) {
    assert.equal(original.readUInt16LE(cursor + 6) & 8, 0);
    assert.equal(original.readUInt16LE(cursor + 8), 8);
    const size = original.readUInt32LE(cursor + 18), raw = original.readUInt32LE(cursor + 22);
    const end = cursor + 30 + original.readUInt16LE(cursor + 26);
    const name = original.toString('utf8', cursor + 30, end);
    const start = end + original.readUInt16LE(cursor + 28);
    cursor = start + size;
    assert.equal(archive.get(name)?.length, raw);
    const match = /^(\d+)(?:_0)?\.png$/.exec(name);
    if (!match) continue;
    const id = Number(match[1]);
    assert(!frames.has(id));
    const group = home.has(id) && inns.has(id) ? 'shared-rooms'
      : home.has(id) ? 'study' : inns.has(id) ? 'inns' : 'tiles-' + Math.floor(id / 250);
    if (!parts.has(group)) parts.set(group, { key: '@' + group, data: [], size: 0 });
    const part = parts.get(group);
    const { dx = 0, dy = 0 } = offsets.get(id) ?? {};
    frames.set(id, [id, part.key, part.size, size, raw, dx, dy, start]);
    part.data.push(original.subarray(start, cursor));
    part.size += size;
    skeleton.fill(0, start, cursor);
  }
  assert.equal(original.readUInt32LE(cursor), 0x02014b50);
  files.set(path, skeleton);
  append('interior-index', '@frames', Buffer.from(JSON.stringify([...frames.values()])));
  for (const [group, part] of parts) append(group, part.key, Buffer.concat(part.data));
}

// Pin the list of all original files BEFORE partitioning the nested ZIP.
const sourceTree = digest(JSON.stringify(Array.from(files, ([path, data]) => [path, data.length, digest(data)]).sort()));
// Neither server.mjs nor browser/pack-api.mjs exposes these assets. Names
// must not appear in script, config or list input. Keep the two public title
// frames even though the new title itself draws an independent painting.
const excluded = [];
for (const [path, data] of files) {
  if (!/^resource\/(?:cloud|title)\//.test(path) || /^resource\/title\/(?:203|205)\.png$/.test(path)) continue;
  excluded.push({ path, bytes: data.length, sha256: digest(data) });
  files.delete(path);
}
assert.equal(excluded.length, 85);
for (const [path, data] of files) {
  if (/^(?:script|config|list)\//.test(path)) assert.doesNotMatch(data.toString(), /(?:cloud|title|\.png)/i);
}
await writeFile(new URL('tools/hosted-exclusions.json', root), JSON.stringify({
  revision: '824fa1c8a1944153644c6c0b9b93bdcccb80211f', source: archiveDigest,
  reason: 'Desktop title frames except the two public API frames (203 and 205), and desktop cloud overlays. Neither game server exposes them. No script, configuration or list references them. New title and skies use separate assets.',
  excluded,
}, null, 2) + '\n');
append('core', '@tables', Buffer.from(JSON.stringify(tables)));
splitInterior();
for (const [path, data] of files) append(groupFor(path), path, data);
const index = { version: 2, source: archiveDigest, sourceTree, bytes: bytes - excluded.reduce((n, row) => n + row.bytes, 0), saveIdentity: digest(files.get('save/0.zip')), groups: {} };
const directory = new URL('data/groups/', root);
await mkdir(directory, { recursive: true });
let total = 0;
for (const [name, entries] of groups) {
  const packed = deflateRawSync(Buffer.concat(entries.map(([, data]) => data)), { level: 9 });
  const hash = digest(packed);
  await writeFile(new URL(name + '-' + hash.slice(0, 16) + '.jyg', directory), packed);
  index.groups[name] = { hash, bytes: packed.length, files: entries.map(([path, data]) => [path, data.length]) };
  total += packed.length;
}
const manifest = JSON.stringify(index) + '\n';
await writeFile(new URL('data/full-game.json', root), manifest);
await writeFile(new URL('browser/hosted-generation.mjs', root),
  "// Generated by tools/build-hosted-groups.mjs. Pin the exact same-origin content index.\n" +
  "export const generation = '" + digest(manifest) + "';\n");
console.log(JSON.stringify({ archiveDigest, sourceTree, sourceFiles: files.size + excluded.length, bytes, retainedFiles: files.size, retainedBytes: index.bytes, groups: groups.size,
  packedBytes: total, indexBytes: Buffer.byteLength(manifest), generation: digest(manifest),
  saveIdentity: index.saveIdentity, coreBytes: index.groups.core.bytes, studyBytes: index.groups.study.bytes, sharedRoomsBytes: index.groups['shared-rooms'].bytes }, null, 2));
