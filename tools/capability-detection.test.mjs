import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { detectCapabilities, sourceScripts } from './capability-detection.mjs';
import { COVERAGE_REVIEW, REVIEW_BASE, hasReviewSignals } from './capability-coverage.mjs';
import { MATRIX } from '../showcase/capabilities.js';

test('counts actual import statements with either quote, dynamic and side-effect imports', () => {
  const found = detectCapabilities(`
    import { play } from "@egret/engine/play";
    import '@egret/engine/web/kit';
    const mod = await import ( '@egret/engine/ui' );
    import { Spine } from "@egret/spine";
  `);
  for (const id of ['@egret/engine/play','@egret/engine/web/kit','@egret/engine/ui','@egret/spine','Spine']) assert(found.has(id), id);
});

test('recognizes native onPinch on the lower-level engine recognizer used for combined tap/drag/pinch', () => {
  const source = "import { createGestures } from '@egret/engine/web/gestures';";
  for(const body of ['onPinch(event) {}', 'onPinch: e => zoom(e.scale)']){
    const found = detectCapabilities(source + 'createGestures({ input, target, ' + body + ' });');
    assert(found.has('pinch-gesture'));
    assert(!found.has('game.gestures'));
  }
  assert(!detectCapabilities(source + 'createGestures({ onDrag(e) {} });').has('pinch-gesture'));
  assert(!detectCapabilities('createGestures({ onPinch(e) {} });').has('pinch-gesture'));
});

test('labels direct new engine calls separately, without generic show or cloth pin matches', () => {
  const found = detectCapabilities(`
    game.show(desc);
    const controls = createControlKeys();
    createUiScreenStack();
    createWorld3DOverlay(canvas, {});
    createScreenMarkers3D();
    createMovementControl();
    createBrowserAudio();
    play.touchStick({});
    game.dragAndDrop();
    game.gestures(root, { pinch(p) {} });
    ui.game.pin(node, {top: 0});
    game.browser.onScreenChange(place);
  `);
  for (const id of ['game.show','createControlKeys','createUiScreenStack','createWorld3DOverlay','createScreenMarkers3D','createMovementControl','createBrowserAudio','game.touchStick','game.dragAndDrop','game.gestures','pinch-gesture','game.pin','onScreenChange']) assert(found.has(id), id);
  const old = detectCapabilities('createBrowserPointerInput(geometry); dialog.show(); cloth.pin(1, 0); tarp.pin(1, 0);');
  assert(old.has('touch-input-factories'));
  assert(!old.has('pinch-gesture'));
  assert(!old.has('game.show'));
  assert(!old.has('game.pin'));
  assert(!detectCapabilities('game.gestures(root, { drag(d) {} });').has('pinch-gesture'));
});

test('counts current World3D APIs separately from projection helpers and unused imports', () => {
  const found = detectCapabilities(`
    backend.play3dAttached({parent});
    createNativeScreenMarkers3D(options);
    createTerrainStream3D(config);
    createWater3D(config);
    waterPreset3D('coast');
    sea.turnWind(heading, duration);
    createWake3D(config);
    createRockGeometry3D(config);
    createGrovePlan3D(config);
    new InstancedMesh3D(geometry, material, count);
    new Skeleton3D(joints);
    renderer.preparePrograms(variants);
    renderer.prepareGeometries(meshes);
  `);
  for (const id of [
    'play3dAttached',
    'native-screen-markers',
    'createTerrainStream3D',
    'createWater3D',
    'waterPreset3D',
    'Water3D.turnWind',
    'createWake3D',
    'createRockGeometry3D',
    'createGrovePlan3D',
    'InstancedMesh3D',
    'Skeleton3D',
    'preparePrograms',
    'prepareGeometries',
  ]) assert(found.has(id), id);
  assert(!found.has('createScreenMarkers3D'));
  const idle = detectCapabilities("import { createWake3D, waterPreset3D, createRockGeometry3D, createGrovePlan3D } from '@egret/engine/world3d';");
  for (const key of ['createWake3D', 'waterPreset3D', 'createRockGeometry3D', 'createGrovePlan3D']) assert(!idle.has(key));
  assert(!detectCapabilities('flag.turnWind(a);').has('Water3D.turnWind'));
  assert(detectCapabilities('backend.createOverlayScreenMarkers3D(options);').has('native-screen-markers'));
  assert(detectCapabilities('new SkinnedMesh3D(geometry, material);').has('Skeleton3D'));
  assert(!detectCapabilities('projectToViewport3D(point);').has('native-screen-markers'));
  assert(!detectCapabilities('stage.preparePrograms();').has('preparePrograms'));
  assert(!detectCapabilities("import { InstancedMesh3D } from '@egret/engine/world3d';").has('InstancedMesh3D'));
});

test('counts calls to scene, performance, audio and player services separately from imports', () => {
  for (const id of ['createWorld3DApp', 'createWorld3DView', 'createDynamicResolution3D', 'createWorld3DStats',
    'createPositionalAudio3D', 'createActionControl', 'createUiSemantics', 'createSaveStore', 'createTextTable']) {
    assert(detectCapabilities(id + '(options)').has(id), id);
    assert(detectCapabilities('backend.' + id + ' (options)').has(id), id);
    assert(!detectCapabilities('import { ' + id + ' } from "@egret/engine"').has(id), id);
    assert(!detectCapabilities('pre' + id + '()').has(id), id);
    assert(!detectCapabilities(id + 'Mock()').has(id), id);
    assert(MATRIX.rows.some(row => row.id === id && row.kind === 'api'), id);
  }
});

test('distinguishes a bundled Egret Bones player call from a rig mention or Spine import', () => {
  const player = "import { createBonesPlayer } from './bones-runtime/egret-bones.mjs';";
  assert(detectCapabilities(player + '\ncreateBonesPlayer(rig);').has('EgretBones'));
  assert(!detectCapabilities(player).has('EgretBones'));
  assert(!detectCapabilities('createBonesPlayer(rig);').has('EgretBones'));
  assert(!detectCapabilities("import { Spine } from '@egret/spine';").has('EgretBones'));
});

test('source traversal excludes bundled output, vendor, test and asset scripts', () => {
  const root = mkdtempSync(join(tmpdir(), 'egret-capability-test-'));
  const directories = ['src','vendor','build','bundle','dist','test','assets','tools','bones-runtime'];
  try {
    for (const folder of directories) {
      mkdirSync(join(root,folder));
      writeFileSync(join(root,folder,'main.mjs'),'game.show({});');
    }
    writeFileSync(join(root,'index.html'),'<html>');
    writeFileSync(join(root,'src','view.test.mjs'),'game.show({});');
    writeFileSync(join(root,'src','view.spec.ts'),'game.show({});');
    writeFileSync(join(root,'src','main 2.mjs'),'game.show({});');
    assert.deepEqual(sourceScripts(root).map(file=>relative(root,file).replaceAll('\\','/')), ['index.html','src/main.mjs']);
  } finally {
    unlinkSync(join(root,'src','main 2.mjs'));
    unlinkSync(join(root,'src','view.test.mjs'));
    unlinkSync(join(root,'src','view.spec.ts'));
    for (const folder of directories) {
      unlinkSync(join(root,folder,'main.mjs'));
      rmdirSync(join(root,folder));
    }
    unlinkSync(join(root,'index.html'));
    rmdirSync(root);
  }
});

test('every matrix source link contains evidence for its capability', () => {
  for (const row of MATRIX.rows) {
    assert.equal(new Set(row.games.map(({game}) => game)).size, row.games.length);
    for (const { game, file, via, evaluation } of row.games) {
      assert(file.startsWith(game + '/'), file);
      assert(!file.split('/').some(part => ['vendor','build','bundle','dist','test','tests','tools','bones-runtime'].includes(part)), file);
      assert(!/\.(?:test|spec)\.[cm]?[jt]s$/.test(file), file);
      const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
      if (via) {
        const example = COVERAGE_REVIEW.find((item) => item.id === row.id)?.examples?.find((use) => use.file === file && use.via === via);
        assert(example && hasReviewSignals(example, source), row.id + ': ' + file);
      } else {
        assert(detectCapabilities(source).has(row.id), row.id + ': ' + file);
      }
      if (evaluation) {
        const review = COVERAGE_REVIEW.find((item) => item.id === row.id)?.evaluation;
        assert.equal(review?.file, file, row.id);
        assert.equal(review?.report, evaluation, row.id);
        assert(existsSync(new URL('../' + evaluation, import.meta.url)), evaluation);
      }
    }
  }
});

test('coverage review includes all 19 baseline rows and links each proposal to its game', () => {
  assert.equal(MATRIX.review.base, REVIEW_BASE);
  assert.equal(new Set(MATRIX.review.items.map(({ id }) => id)).size, 19);
  const rows = new Map(MATRIX.rows.map((row) => [row.id, row]));
  for (const entry of COVERAGE_REVIEW) {
    const row = rows.get(entry.id);
    assert(row, entry.id);
    if (entry.verification) {
      const review = MATRIX.review.items.find((item) => item.id === entry.id);
      const folder = entry.verification.split('/')[0];
      assert.equal(review.verification, entry.verification, entry.id);
      assert(existsSync(new URL('../' + review.verification, import.meta.url)), review.verification);
      assert(row.games.some((use) => use.game === folder && !use.via && !use.evaluation), entry.id);
    }
    for (const example of entry.examples ?? []) {
      const folder = example.file.split('/')[0];
      assert(row.games.some((use) => use.game === folder && (use.via ? use.file === example.file : true)), entry.id);
    }
    if (!row.games.length) {
      assert([1, 2, 3].includes(entry.priority), entry.id);
      assert(MATRIX.games.includes(entry.candidate.game), entry.id);
      assert(entry.candidate.file.startsWith(entry.candidate.game + '/'), entry.id);
      assert(existsSync(new URL('../' + entry.candidate.file, import.meta.url)), entry.id);
      assert(entry.candidate.route.zh && entry.candidate.route.en, entry.id);
    }
  }
});
