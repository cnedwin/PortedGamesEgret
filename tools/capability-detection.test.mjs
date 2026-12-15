import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { detectCapabilities, sourceScripts } from './capability-detection.mjs';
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

test('source traversal excludes bundled output, vendor, test and asset scripts', () => {
  const root = mkdtempSync(join(tmpdir(), 'egret-capability-test-'));
  const directories = ['src','vendor','build','bundle','dist','test','assets','tools'];
  try {
    for (const folder of directories) {
      mkdirSync(join(root,folder));
      writeFileSync(join(root,folder,'main.mjs'),'game.show({});');
    }
    writeFileSync(join(root,'index.html'),'<html>');
    assert.deepEqual(sourceScripts(root).map(file=>relative(root,file).replaceAll('\\','/')), ['index.html','src/main.mjs']);
  } finally {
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
    for (const {game, file} of row.games) {
      assert(file.startsWith(game + '/'), file);
      assert(!file.split('/').some(part => ['vendor','build','bundle','dist','test','tests','tools'].includes(part)), file);
      assert(detectCapabilities(readFileSync(new URL('../' + file, import.meta.url), 'utf8')).has(row.id), row.id + ': ' + file);
    }
  }
});
