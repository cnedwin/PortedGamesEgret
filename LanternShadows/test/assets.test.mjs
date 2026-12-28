// Checks that what was drawn and rigged agrees with the rules, and that the page can find everything it loads.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { BOSS } from '../src/rules/boss.mjs';
import { ERLANG } from '../src/rules/erlang.mjs';
import { LAOZI } from '../src/rules/laozi.mjs';
import { FOES } from '../src/rules/foes.mjs';
import { ATTACKS, TUNE } from '../src/rules/hero.mjs';
import { poseOf, skeletonBones, skeletonOf, timelines } from '../tools/author.mjs';
import { toTiled } from '../tools/level.mjs';
import * as act1 from '../tools/levels/act1.mjs';
import * as archer from '../tools/puppets/archer.mjs';
import * as dummy from '../tools/puppets/dummy.mjs';
import * as crane from '../tools/puppets/crane.mjs';
import * as alchemist from '../tools/puppets/alchemist.mjs';
import * as erlangPuppet from '../tools/puppets/erlang.mjs';
import * as fanner from '../tools/puppets/fanner.mjs';
import * as hawk from '../tools/puppets/hawk.mjs';
import * as hound from '../tools/puppets/hound.mjs';
import * as laoziPuppet from '../tools/puppets/laozi.mjs';
import * as guard from '../tools/puppets/guard.mjs';
import * as nezha from '../tools/puppets/nezha.mjs';
import * as spearman from '../tools/puppets/spearman.mjs';
import * as wukong from '../tools/puppets/wukong.mjs';
import { SCENERY } from '../tools/scenery.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  read = file => fs.readFileSync(path.join(ROOT, file)),
  PUPPETS = { wukong, dummy, spearman, archer, nezha, guard, crane, erlang: erlangPuppet, hawk, hound, fanner, alchemist, laozi: laoziPuppet };

test('each puppet is put together soundly', () => {
  for (const [name, puppet] of Object.entries(PUPPETS)) {
    const seen = new Set();
    for (const [bone, parent, at, to] of puppet.bones) {
      assert.ok(parent === null ? seen.size === 0 : seen.has(parent), `${name}: ${bone} comes before its parent`);
      assert.ok(Math.hypot(to[0] - at[0], to[1] - at[1]) > 1, `${name}: ${bone} has no length`);
      seen.add(bone);
    }
    assert.equal(seen.size, puppet.bones.length, `${name}: a bone is named twice`);
    const pieces = puppet.parts.map(([part]) => part);
    assert.equal(new Set(pieces).size, pieces.length, `${name}: a piece is named twice`);
    for (const [part, bone, art] of puppet.parts) {
      assert.ok(seen.has(bone), `${name}: ${part} hangs on no bone`);
      assert.ok(art.includes('<path') && !art.includes('NaN'), `${name}: ${part} is not drawn`);
    }
    // The standing pose puts each bone back where it was drawn.
    const made = skeletonBones(puppet.bones);
    assert.deepEqual([made[0].x, made[0].y], [0, 0]);
    for (const bone of made) assert.ok([bone.x, bone.y, bone.rotation, bone.length].every(Number.isFinite), `${name}: ${bone.name}`);
  }
});

test('animations move only bones that exist, in order of time, within their length', () => {
  for (const [name, puppet] of Object.entries(PUPPETS)) {
    const bones = new Set(puppet.bones.map(([bone]) => bone));
    for (const [title, animation] of Object.entries(puppet.animations)) {
      assert.ok(animation.seconds > 0 && animation.seconds < 5, `${name}.${title}`);
      for (const [bone, tracks] of Object.entries(animation.bones)) {
        assert.ok(bones.has(bone), `${name}.${title} moves ${bone}, which is not a bone`);
        for (const [kind, keys] of Object.entries(tracks)) {
          assert.ok(kind === 'rot' || kind === 'pos' || kind === 'scale', `${name}.${title}.${bone}.${kind}`);
          assert.equal(keys[0][0], 0, `${name}.${title}.${bone} does not start at 0`);
          assert.ok(keys.at(-1)[0] <= 1, `${name}.${title}.${bone} runs past the end`);
          for (let i = 1; i < keys.length; i++) assert.ok(keys[i][0] > keys[i - 1][0], `${name}.${title}.${bone}: keys out of order`);
        }
      }
      const lines = timelines(animation);
      for (const track of Object.values(lines.bones)) for (const keys of Object.values(track)) for (const key of keys) assert.ok(key.time <= animation.seconds + 1e-9);
    }
  }
});

test("the puppet's blows are as long as the rules say, and strike when the rules say", () => {
  for (const attack of ATTACKS) {
    const animation = wukong.animations[attack.name];
    assert.ok(animation, attack.name);
    assert.equal(animation.seconds, attack.seconds, attack.name);
    const [at] = animation.events.find(([, event]) => event === 'hit');
    assert.ok(Math.abs(at * animation.seconds - attack.hitAt) < 0.02, `${attack.name} strikes at ${at * animation.seconds}, the rules at ${attack.hitAt}`);
  }
  for (const needed of ['idle', 'run', 'jump', 'fall', 'land', 'dash', 'hurt', 'down']) assert.ok(wukong.animations[needed], needed);
  assert.equal(wukong.animations.conjure.seconds, TUNE.conjure.seconds, 'plucking the tuft');
  for (const kind of new Set(ATTACKS.map(attack => attack.kind))) assert.ok(dummy.animations[kind], `the post has no way to take a ${kind}`);
  assert.ok(dummy.animations.idle);
});

// Sample the author's SVG pose sheet, not gameplay collision. The first frozen picture can
// precede the rule's strike by a display frame. Keep the silhouette readable at both ends.
test('the sweep, lift and slam reach their marks before hit-stop, with both ankles grounded', () => {
  const heights = { hit: [65, 90], lift: [110, 150], slam: [0, 8] };
  function point(matrix, x, y) {
    const [a, b, c, d, e, f] = matrix.slice(7, -1).split(' ').map(Number);
    return [a * x + c * y + e - 100, 200 - (b * x + d * y + f)];
  }
  for (const { name, hitAt, seconds, kind } of ATTACKS) {
    const clip = wukong.animations[name];
    for (const at of [hitAt - 1 / 60, hitAt]) {
      const pose = poseOf(wukong, clip, at / seconds);
      // Both gold end caps are 63 units from the grip in the standing artwork.
      const [x, y] = [75, 201].map(py => point(pose.staff, 124, py)).sort((a, b) => b[0] - a[0])[0];
      const [lo, hi] = heights[kind];
      assert.ok(x >= 100 && y >= lo && y <= hi, `${name} at ${at}s: leading cap at ${x}, ${y}`);
    }
    for (let frame = 0; frame <= 60; frame++) {
      const pose = poseOf(wukong, clip, frame / 60);
      for (const [foot, x] of [['footF', 106], ['footB', 90]]) {
        const [, y] = point(pose[foot], x, 193);
        assert.ok(Math.abs(y - 7) <= 2, `${name} at ${frame}/60: ${foot} at height ${y}`);
      }
    }
  }
});

test('a loop ends as it began, so that it repeats without a jerk', () => {
  for (const [puppet, loops] of [[wukong, ['idle', 'run', 'fall']], [dummy, ['idle']], [spearman, ['idle', 'walk']], [archer, ['idle']], [nezha, ['idle', 'move', 'charge', 'calm', 'wrath', 'held', 'bare']], [guard, ['idle', 'walk']], [crane, ['fly', 'dive']], [erlangPuppet, ['idle', 'walk']], [hawk, ['fly', 'dive']], [hound, ['run']]])
    for (const title of loops)
      for (const [bone, tracks] of Object.entries(puppet.animations[title].bones))
        for (const [kind, keys] of Object.entries(tracks)) {
          assert.equal(keys.at(-1)[0], 1, `${title}.${bone} stops early`);
          // A wheel that has gone round whole turns is where it began.
          const whole = value => (kind === 'rot' ? ((value % 360) + 360) % 360 : value);
          assert.deepEqual(keys.at(-1).slice(1).filter(Number.isFinite).map(whole), keys[0].slice(1).filter(Number.isFinite).map(whole), `${title}.${bone}`);
        }
});

test('the files the tool wrote are the ones the manifest names', () => {
  const manifest = JSON.parse(read('assets/manifest.json'));
  const byId = new Map(manifest.entries.map(entry => [entry.id, entry]));
  for (const name of Object.keys(PUPPETS)) {
    for (const id of [`e_${name}_page`, `e_${name}_atlas`, `e_${name}`]) {
      const entry = byId.get(id);
      assert.ok(entry, id);
      for (const file of [entry.artifact, entry.source]) {
        const bytes = read(path.join('assets', file.path));
        assert.equal(bytes.length, file.byteLength, file.path);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, file.path);
      }
    }
    // The page is as large as the atlas says, and every piece has its place on it.
    const png = read(`assets/files/${name}.png`),
      atlas = read(`assets/files/${name}.atlas`).toString(),
      [, width, height] = atlas.match(/size: (\d+),(\d+)/).map(Number);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], name);
    const regions = new Map([...atlas.matchAll(/^(\w+)\nbounds: (\d+),(\d+),(\d+),(\d+)$/gm)].map(match => [match[1], match.slice(2).map(Number)]));
    const skeleton = JSON.parse(read(`assets/files/${name}.json`));
    assert.deepEqual([...regions.keys()].sort(), PUPPETS[name].parts.map(([part]) => part).sort(), name);
    for (const [part, [x, y, w, h]] of regions) assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${name}.${part} is off the page`);
    assert.deepEqual(Object.keys(skeleton.animations).sort(), Object.keys(PUPPETS[name].animations).sort(), name);
    assert.equal(skeleton.bones.length, PUPPETS[name].bones.length);
    // The same description gives the same skeleton again.
    const boxes = Object.fromEntries(Object.entries(skeleton.skins[0].attachments).map(([part, slot]) => [part, { x: 0, y: 0, width: slot[part].width, height: slot[part].height }]));
    assert.deepEqual(JSON.parse(JSON.stringify(skeletonOf(PUPPETS[name], boxes).animations)), skeleton.animations, `${name}: run tools/author.mjs again`);
  }
  for (const piece of SCENERY) assert.ok(fs.existsSync(path.join(ROOT, 'assets/scene', piece.file)), piece.file);
});

test('the page can find every module it asks for', () => {
  const html = read('index.html').toString(),
    map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  assert.deepEqual(map, JSON.parse(read('vendor/importmap.json')).imports, 'page and official vendor import maps agree');
  for (const [name, target] of Object.entries(map)) assert.ok(fs.existsSync(path.join(ROOT, target)), `${name} → ${target}`);
  const asked = new Set();
  const scan = dir => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (file.split(path.sep).join('/') === 'vendor/egret') continue;
      if (entry.isDirectory()) scan(file);
      // vendor/node-register.mjs and node-resolve.mjs find the engine for Node; the page never loads them.
      else if (/^vendor\/(?:node-(?:register|resolve)|egret)\.mjs$/.test(file.split(path.sep).join('/'))) continue;
      else if (file.endsWith('.mjs') || file.endsWith('.js')) for (const match of read(file).toString().matchAll(/^\s*(?:import|export)\b[^;'"`]*?\bfrom\s*['"]([^'"\n]+)['"]/gm)) match[1].startsWith('.') ? assert.ok(fs.existsSync(path.join(ROOT, dir, match[1])), `${file} → ${match[1]}`) : asked.add(match[1]);
    }
  };
  scan('src');
  scan('vendor');
  for (const name of asked) assert.ok(map[name], `nothing is mapped for ${name}`);
  for (const pick of html.matchAll(/(?:src|href)="((?!https?:|data:|\.\.\/)[^"#]+)"/g)) assert.ok(fs.existsSync(path.join(ROOT, pick[1])), pick[1]);
});

test('the packed game includes every dependency and stays within budget on either renderer', async () => {
  const { importMap, inputsHash, preloadBlock, preloadLines, preloads, startupAssets } = await import('../tools/bundle.mjs');
  const made = JSON.parse(read('build/lantern.json')),
    packed = read('build/lantern.js').toString(),
    html = read('index.html').toString();
  assert.equal(made.inputs, inputsHash(), 'run tools/bundle.mjs again');
  assert.equal(Buffer.byteLength(packed, "utf8"), made.bytes);
  const names = Object.keys(made.files);
  for (const [name, file] of Object.entries(made.files)) {
    assert.match(name, /^lantern(?:-[\w-]+-[A-Z0-9]{8})?\.js$/);
    const data = read('build/' + name), js = data.toString();
    assert.equal(data.length, file.bytes, name);
    assert.equal(createHash('sha256').update(data).digest('hex'), file.sha256, name);
    assert.ok(js.startsWith('/*! Lantern Shadows') && js.includes('vendor/NOTICE'), name);
    const imports = [...js.matchAll(/(?:\}\s*from|\bimport\s*\(?)\s*["']([^"']+)["']/g)].map(m => m[1]);
    assert.deepEqual([...new Set(imports)].sort(), [...file.imports.map(p => './' + p), ...file.external].sort(), name);
    for (const module of file.external) {
      assert.match(module, /^@egret\//);
      assert.ok(fs.existsSync(path.join(ROOT, importMap()[module])), module);
    }
    for (const link of file.imports) assert.ok(Object.hasOwn(made.files, link), name + ' → ' + link);
  }
  // Both renderer budgets still include the engine, measured in memory by
  // the same bundler with the opposite, deferred renderer excluded.
  assert.ok(made.files['lantern.js'].external.includes('@egret/engine/play'));
  const reached = new Set(['lantern.js']);
  for (const name of reached) for (const link of made.files[name].imports) reached.add(link);
  for (const renderer of ['webgl2', 'webgpu']) {
    const { bytes, modules } = made.paths[renderer];
    assert.ok(modules > names.length && bytes > made.bytes, renderer + ' route includes the engine');
    assert.ok(bytes < 1.35e6, renderer + ' route has grown to ' + bytes + ' bytes');
    assert.ok(!names.some(n => n.startsWith('lantern-' + renderer + '-')), 'no local duplicate ' + renderer);
  }
  assert.deepEqual([...reached].sort(), names.sort());
  assert.ok(made.bytes < 1.35e6, `it has grown to ${made.bytes} bytes`);
  // The engine entry is prioritized; all actual startup files remain required and validated.
  assert.equal(preloadBlock(html), preloadLines(), 'run tools/bundle.mjs again');
  assert.equal(preloads().length, 0, "assets must not compete with the native title entry");
  for (const file of startupAssets()) assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  assert.ok(html.includes('<link rel="modulepreload" href="build/lantern.js">') && html.includes("'./build/lantern.js'"));
});

test("pictures are read by the game's own reader, which every browser allows", () => {
  // The engine's reader of PNG files is refused by the browsers on an iPhone, so nothing here may go through it.
  for (const file of ['src/main.mjs', 'src/puppets.mjs', 'src/pictures.mjs']) {
    const text = read(file).toString();
    assert.ok(!/\bloadTexture\(|@egret\/spine\/web|createManifestSpineContentLoader/.test(text), file);
  }
  assert.ok(!read('src/main.mjs').toString().includes('game.loadTexture'));
});

test("the soldiers' blows are as long as the rules say, and strike when the rules say", () => {
  for (const [kind, puppet] of [['spearman', spearman], ['archer', archer], ['guard', guard], ['fanner', fanner], ['alchemist', alchemist]]) {
    const spec = FOES[kind];
    for (const needed of ['idle', 'windup', 'attack', 'hurt', 'down']) assert.ok(puppet.animations[needed], `${kind}.${needed}`);
    assert.equal(puppet.animations.attack.seconds, spec.attack, kind);
    const [at] = puppet.animations.attack.events.find(([, event]) => event === 'hit');
    assert.ok(Math.abs(at * spec.attack - spec.hitAt) < 0.02, `${kind} strikes at ${at * spec.attack}, the rules at ${spec.hitAt}`);
    // The warning is fully shown before the blow begins.
    assert.ok(puppet.animations.windup.seconds <= spec.windup, kind);
    // A blow begins in the pose its warning ends in.
    for (const [bone, tracks] of Object.entries(puppet.animations.attack.bones))
      for (const [track, keys] of Object.entries(tracks)) {
        const before = puppet.animations.windup.bones[bone]?.[track]?.at(-1);
        if (before) assert.deepEqual(keys[0].slice(1).filter(Number.isFinite), before.slice(1).filter(Number.isFinite), `${kind}.${bone}.${track}`);
      }
  }
  assert.ok(spearman.animations.walk);
});

test("Nezha's moves are as long as the rules say, and he has a pose for everything the rules have him do", () => {
  for (const move of ['thrust', 'sweep', 'ring', 'charge']) {
    assert.equal(nezha.animations[move + 'Windup'].seconds, BOSS[move].windup, `${move}: the warning`);
    if (BOSS[move].seconds) assert.equal(nezha.animations[move].seconds, BOSS[move].seconds, move);
  }
  for (const state of ['roar', 'stun', 'flee']) assert.equal(nezha.animations[state].seconds, BOSS[state], state);
  for (const needed of ['idle', 'move', 'calm', 'wrath', 'held', 'bare']) assert.ok(nezha.animations[needed], needed);
  // What is put away is put away from the first moment, and what is shown is whole.
  assert.ok(nezha.animations.calm.bones.aura.scale.every(([, size]) => size < 0.05));
  assert.ok(nezha.animations.bare.bones.ring.scale.every(([, size]) => size < 0.05));
});

test('the orchard has a pose for everything its guards and cranes do, and a second level of its own', async () => {
  for (const needed of ['idle', 'walk', 'windup', 'attack', 'block', 'open', 'hurt', 'down']) assert.ok(guard.animations[needed], `guard: ${needed}`);
  assert.equal(guard.animations.open.seconds, FOES.guard.shield.open);
  assert.equal(guard.animations.block.seconds, FOES.guard.shield.block);
  for (const needed of ['fly', 'windup', 'dive', 'hurt', 'down']) assert.ok(crane.animations[needed], `crane: ${needed}`);
  assert.ok(crane.animations.windup.seconds <= FOES.crane.windup);
  const act2 = await import('../tools/levels/act2.mjs');
  assert.deepEqual(JSON.parse(read('assets/levels/act2.tmj')), JSON.parse(JSON.stringify(toTiled(act2.level, act2.title, act2.tiles))), 'run tools/author.mjs again');
});

test('Erlang, the hawk he becomes and his hound have a pose for everything the rules have them do', () => {
  for (const needed of ['idle', 'walk', 'windup', 'attack', 'crouch', 'leap', 'roar', 'stun', 'down']) assert.ok(erlangPuppet.animations[needed], `erlang: ${needed}`);
  assert.equal(erlangPuppet.animations.attack.seconds, ERLANG.slash.seconds);
  assert.ok(erlangPuppet.animations.windup.seconds <= ERLANG.slash.windup && erlangPuppet.animations.crouch.seconds <= Math.min(ERLANG.leap.windup, ERLANG.hawk.windup));
  assert.equal(erlangPuppet.animations.roar.seconds, ERLANG.roar);
  assert.equal(erlangPuppet.animations.stun.seconds, ERLANG.stun);
  // The hawk moves by the crane's animations, so it must have the crane's bones.
  assert.deepEqual(hawk.bones.map(([bone, parent]) => [bone, parent]), crane.bones.map(([bone, parent]) => [bone, parent]));
  assert.equal(hawk.animations, crane.animations);
  for (const needed of ['run', 'crouch', 'yelp']) assert.ok(hound.animations[needed], `hound: ${needed}`);
  assert.ok(hound.animations.crouch.seconds <= ERLANG.hound.windup);
  assert.equal(hound.animations.yelp.seconds, ERLANG.hound.yelp);
});

test('Laozi has a pose for everything the rules have him do, and the staff can be put away', () => {
  for (const needed of ['idle', 'walk', 'windup', 'attack', 'roar', 'stun', 'down']) assert.ok(laoziPuppet.animations[needed], `laozi: ${needed}`);
  for (const move of ['whisk', 'snare', 'fan']) assert.ok(laoziPuppet.animations.windup.seconds <= LAOZI[move].windup, move);
  assert.equal(laoziPuppet.animations.attack.seconds, LAOZI.whisk.seconds);
  assert.equal(laoziPuppet.animations.roar.seconds, LAOZI.roar);
  assert.ok(wukong.animations.bare.bones.staff.scale.every(([, size]) => size < 0.05) && wukong.animations.held.bones.staff.scale.every(([, size]) => size === 1));
});

test('the third level on disk is the one its layout describes', async () => {
  const act3 = await import('../tools/levels/act3.mjs');
  assert.deepEqual(JSON.parse(read('assets/levels/act3.tmj')), JSON.parse(JSON.stringify(toTiled(act3.level, act3.title, act3.tiles))), 'run tools/author.mjs again');
});

test('the level on disk is the one its layout describes', () => {
  const written = JSON.parse(read('assets/levels/act1.tmj'));
  assert.deepEqual(written, JSON.parse(JSON.stringify(toTiled(act1.level, act1.title))), 'run tools/author.mjs again');
  const [set] = written.tilesets,
    png = read('assets/scene/tiles.png');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [set.imagewidth, set.imageheight]);
  assert.equal(set.imagewidth, set.tilewidth * set.columns);
});
