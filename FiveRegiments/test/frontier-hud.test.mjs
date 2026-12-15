import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createFight, step } from '../src/sim/fight.mjs';
import { planExpedition } from '../src/sim/expedition.mjs';
const { Sprite } = await import('@egret/engine');
const { createHud } = await import('../src/hud.mjs');
const { createUiSemantics } = await import('@egret/engine/ui/semantics');

test('the mission bearing survives a camera turn and the open gate replaces it even with active guards', () => {
  const ui = new Sprite(), semantics = createUiSemantics();
  const screen = { x: 0, y: 0, width: 1280, height: 720 };
  const game = {
    ui, screen, safe: screen, browser: { screen: { scale: 1 }, onScreenChange: () => () => {} },
    text(value, o) {
      const n = new Sprite();
      Object.assign(n, { text: value, x: o.x ?? 0, y: o.y ?? 0, size: o.size, color: o.color });
      o.layer.addChild(n);
      return n;
    }
  };
  const hud = createHud(game, { semantics });
  const stage = planExpedition({ campaign: 'frontier' })[0];
  const spec = { hero: { regiment: 'tiger', at: [0,11] }, foes: [stage.units[0]],
    exit: { x: 0, z: -18, r: 2.5 }, place: { radius: 23, posts: [] } };
  const g = createFight({ ...spec, mission: stage.mission });
  hud.setup(g);
  hud.show(true);
  hud.objective('Beacon');
  const panels = hud.root.getChildByName('battle-panels');
  const compass = panels.getChildByName('compass');
  const update = (yaw, project) => hud.update(1/60, g, { line: 'R', yaw, project });
  update(Math.PI, () => [460,270]);
  const mark = panels.getChildByName('mission-target');
  const bearing = compass.getChildByName('mission-bearing');
  assert.ok(mark?.visible && bearing?.visible);
  assert.ok(semantics.publish().nodes.some(n => n.name === 'Beacon' && !n.hidden));
  assert.ok(bearing.x < 150 && bearing.x > 0);
  update(0, () => null);
  assert.ok(!mark.visible && bearing.visible && bearing.x > 280);
  for (const { x, z } of g.mission.points) {
    Object.assign(g.hero, { x,z });
    step(g, {});
  }
  assert.ok(g.men[1].alive);
  update(Math.PI, () => [740,260]);
  assert.ok(mark.visible && bearing.visible && bearing.x > 150);
  Object.assign(g.hero, { x: g.exit.x, z: g.exit.z });
  step(g,{});
  assert.equal(g.over,'won');
  hud.update(1/60, g, { line:'R', yaw:Math.PI, project:() => [740,260],
    incoming:{ line:'O', kind:'kick', progress:.6 } });
  assert.ok(!mark.visible && !bearing.visible);
  assert.equal(hud.root.getChildByName('direction-cue').getChildByName('incoming').visible, false);
  hud.setup(createFight(spec));
  assert.ok(!bearing.visible && !mark.visible);
  assert.ok(!semantics.publish().nodes.some(n => n.name === 'Beacon' && !n.hidden));
  hud.dispose();
  semantics.dispose();
  ui.dispose();
});
