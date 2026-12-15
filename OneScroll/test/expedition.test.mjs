import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canChooseMasterpiece, createExpedition, earnedSeals, evaluateScroll } from '../src/expedition.mjs';

const FRAME = 1 / 60;

function walkTo(expedition, x, z) {
  const { state } = expedition;
  for (let frame = 0; frame < 600; frame++) {
    const dx = x - state.x;
    const dz = z - state.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.12) return;
    expedition.step(FRAME, dx / distance, dz / distance);
  }
  assert.fail(`Could not walk to ${x}, ${z} from ${state.x}, ${state.z}`);
}

function reachHuizhou(expedition) {
  walkTo(expedition, 0, 2.8);
  assert.equal(expedition.context(), '落笔');
  assert.equal(expedition.action(), true);
  expedition.step(2, 0, 0);
  walkTo(expedition, 0, -10.8);
  assert.equal(expedition.context(), '入徽州');
  assert.equal(expedition.action(), true);
}

test('analog movement is normalized and an out-of-bounds component can slide along the shore', () => {
  const straight = createExpedition();
  const diagonal = createExpedition();
  straight.step(0.2, 1, 0);
  diagonal.step(0.2, 1, -1);
  assert.ok(Math.abs(straight.state.x - Math.hypot(diagonal.state.x, diagonal.state.z - 6)) < 1e-6);
  assert.equal(straight.state.angle, Math.PI / 2);
  walkTo(diagonal, 6.95, 6);
  const previousZ = diagonal.state.z;
  diagonal.step(0.2, 1, -1);
  assert.ok(diagonal.state.x <= 7);
  assert.ok(diagonal.state.z < previousZ);
  diagonal.step(FRAME, 0, 0);
  assert.equal(diagonal.state.moving, false);
});

test('water cannot be crossed until the painted bridge finishes appearing', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  assert.equal(expedition.action(), false);
  expedition.step(20, 0, -1);
  assert.ok(state.z >= 1.4);
  walkTo(expedition, 0, 1.5);
  assert.equal(expedition.action(), true);
  expedition.step(0.1, 0, -1);
  assert.ok(state.bridgeProgress > 0 && state.bridgeProgress < 1);
  assert.ok(state.z >= 1.4);
  expedition.step(1, 0, 0);
  walkTo(expedition, 0, -10.8);
  assert.equal(expedition.action(), true);
  assert.equal(state.hasStamp, true);
  assert.equal(state.district, 'huizhou');
  assert.deepEqual([state.x, state.z], [0, 6]);
});

test('the key block must be printed before the colour plate can be positioned', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  walkTo(expedition, 0, -3);
  assert.equal(expedition.context(), '套印');
  assert.equal(expedition.action(), true);
  assert.equal(state.printPass, 'key');
  assert.equal(expedition.rotatePrint(1), false);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.printPass, 'color');
  assert.equal(state.printFeedback, 'key-printed');
  assert.equal(state.panel, 'print');
  assert.equal(state.printAttempts, 0);
  assert.equal(state.printed, false);
  assert.equal(state.printProgress, 0);
  expedition.cancelPanel();
  expedition.action();
  assert.equal(state.printPass, 'color');
});

test('offset printing can be retried and only correct registration opens the route', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  walkTo(expedition, 0, -3);
  assert.equal(expedition.action(), true);
  assert.equal(expedition.pressPrint(), true);
  const startZ = state.z;
  expedition.step(1, 0, -1);
  assert.equal(state.z, startZ);
  assert.equal(expedition.pressPrint(), false);
  assert.equal(state.printFeedback, 'misaligned');
  assert.equal(state.printProgress, 0);
  assert.equal(expedition.rotatePrint(-1), true);
  assert.equal(state.printTurn, 3);
  assert.equal(expedition.rotatePrint(1), true);
  assert.equal(expedition.rotatePrint(1), true);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.panel, null);
  assert.equal(expedition.pressPrint(), false);
  expedition.step(2, 0, 0);
  walkTo(expedition, 0, -11);
  assert.equal(expedition.context(), '去南孔');
  assert.equal(expedition.action(), true);
  assert.equal(state.district, 'temple');
});

test('one portion can be cooked and shared after flipping both sides, and early taps are safe', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  assert.equal(expedition.foodAction(), false);
  walkTo(expedition, -4, 3);
  assert.equal(expedition.context(), '尝毛豆腐');
  assert.equal(expedition.action(), true);
  assert.equal(state.panel, 'food');
  assert.equal(state.foodStage, 'raw');
  assert.equal(state.foodShared, false);
  assert.equal(expedition.foodAction(), true);
  assert.equal(state.foodStage, 'first');
  const startZ = state.z;
  expedition.step(0.4, 0, -1);
  assert.equal(state.z, startZ);
  assert.ok(state.foodProgress > 0 && state.foodProgress < 1);
  assert.equal(expedition.foodAction(), false);
  assert.equal(state.foodFeedback, 'too-soon');
  expedition.step(3, 0, 0);
  assert.equal(state.foodProgress, 1);
  assert.equal(expedition.foodAction(), true);
  assert.equal(state.foodStage, 'second');
  assert.equal(state.foodProgress, 0);
  assert.equal(expedition.foodAction(), false);
  assert.equal(state.foodShared, false);
  expedition.step(3, 0, 0);
  assert.equal(state.foodStage, 'ready');
  assert.equal(expedition.foodAction(), true);
  assert.equal(state.foodShared, true);
  assert.equal(state.panel, null);
  assert.equal(expedition.action(), false);
});

test('leaving the food panel resets the uncooked dish and returning can start again', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  walkTo(expedition, -4, 3);
  expedition.action();
  expedition.foodAction();
  expedition.step(0.5, 0, 0);
  expedition.cancelPanel();
  expedition.step(3, 0, 0);
  assert.equal(state.foodShared, false);
  assert.equal(expedition.action(), true);
  assert.equal(state.foodStage, 'raw');
  assert.equal(state.foodProgress, 0);
});

test('the journal ending is selected in range and a restart clears the expedition', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  walkTo(expedition, 0, -3);
  expedition.action();
  expedition.pressPrint();
  expedition.rotatePrint(1);
  expedition.pressPrint();
  expedition.step(2, 0, 0);
  walkTo(expedition, 0, -11);
  expedition.action();
  assert.equal(expedition.chooseEnding('traveller'), false);
  walkTo(expedition, 0, -3);
  assert.equal(expedition.action(), true);
  assert.equal(state.panel, 'ending');
  assert.equal(expedition.chooseEnding('traveller'), true);
  assert.equal(state.ending, 'traveller');
  assert.equal(expedition.chooseEnding('carver'), false);
  expedition.restart();
  assert.equal(expedition.state, state);
  assert.deepEqual([state.district, state.x, state.z], ['river', 0, 6]);
  assert.equal(state.hasStamp, false);
  assert.equal(state.ending, null);
  assert.equal(state.bridgeProgress, 0);
  assert.equal(state.printPass, 'key');
});

test('a lakeside observation is recorded once and changes the colour block without bypassing registration', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  walkTo(expedition, -3.8, 2.6);
  assert.equal(expedition.context(), '观倒影');
  assert.equal(expedition.action(), true);
  assert.equal(state.observed, true);
  assert.equal(state.panel, 'reflection');
  assert.equal(state.inked, false);
  assert.equal(expedition.pressPrint(), false);
  const x = state.x;
  expedition.step(1, 1, 0);
  assert.equal(state.x, x);
  assert.equal(expedition.cancelPanel(), true);
  assert.equal(expedition.context(), '');
  reachHuizhou(expedition);
  walkTo(expedition, 0, -3);
  expedition.action();
  assert.equal(expedition.pressPrint(), true);
  assert.equal(expedition.rotatePrint(1), true);
  assert.equal(expedition.pressPrint(), false);
  assert.equal(state.printProgress, 0);
  assert.equal(state.offsetTurn, 1);
  expedition.rotatePrint(-1);
  assert.equal(state.offsetTurn, 1);
  expedition.cancelPanel();
  expedition.action();
  assert.equal(state.offsetTurn, 1);
  assert.equal(expedition.rotatePrint(-1), true);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.offsetTurn, null);
  assert.equal(state.printed, true);
  assert.equal(state.observed, true);
  expedition.restart();
  assert.equal(state.observed, false);
  assert.equal(state.offsetTurn, null);
  walkTo(expedition, -3.8, 2.6);
  assert.equal(expedition.context(), '观倒影');
});

test('the direct route keeps the most recent failed impression until the colour plate fits', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  assert.equal(state.observed, false);
  walkTo(expedition, 0, -3);
  expedition.action();
  expedition.pressPrint();
  for (const turn of [0, 3, 2]) {
    assert.equal(expedition.pressPrint(), false);
    assert.equal(state.offsetTurn, turn);
    assert.equal(state.printed, false);
    expedition.rotatePrint(-1);
  }
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.printAttempts, 4);
  assert.equal(state.offsetTurn, null);
});

test('the restorer arrives facing up the lane, away from the camera', () => {
  const route = createExpedition();
  assert.equal(route.state.angle, Math.PI);
  reachHuizhou(route);
  assert.equal(route.state.angle, Math.PI);
});

test('shop walls and counters block the player while the central lane and food stall remain accessible', () => {
  const route = createExpedition();
  reachHuizhou(route);
  for (const [z, direction, near, far] of [
    [3, -1, -4.85, -4.4], [0, 1, 3.5, 3.94], [-3, -1, -3.94, -3.5],
    [-3, 1, 0.45, 0.75], [-4.5, 1, 2.2, 2.55], [-5.5, 1, 0.5, 0.85],
  ]) {
    walkTo(route, 0, z);
    for (let i = 0; i < 5; i++) route.step(0.25, direction, 0);
    assert.ok(route.state.x > near && route.state.x < far, 'unexpected wall at ' + [route.state.x, route.state.z]);
    if (z === 3) assert.equal(route.context(), '尝毛豆腐');
    walkTo(route, 0, z);
  }
  walkTo(route, 0, -3);
  assert.equal(route.context(), '套印');
});

test('a straight walk just off centre slides along the desk edge and enters the printed lane', () => {
  const route = createExpedition();
  reachHuizhou(route);
  walkTo(route, 1.1, 6);
  for (let frame = 0; frame < 106; frame++) route.step(FRAME, 0, -1);
  assert.equal(route.context(), '套印');
  route.action();
  route.pressPrint();
  route.rotatePrint(1);
  route.pressPrint();
  route.step(1.1,0,0);
  for (let frame = 0; frame < 130; frame++) {
    route.step(FRAME,0,-1);
    if (route.state.z < -2.53 && route.state.z > -3.55) assert.ok(route.state.x < 0.75);
  }
  assert.ok(route.state.z < -10);
  assert.equal(route.context(), '去南孔');
});

test('a straight walk near the open bridge lip slides onto the planks, never into the water', () => {
  const route = createExpedition();
  walkTo(route, 1.56, 2.8);
  assert.equal(route.action(), true);
  route.step(1.2, 0, 0);
  for (let frame=0;frame<70;frame++) {
    route.step(FRAME,0,-1);
    if (route.state.z < 1.4) assert.ok(Math.abs(route.state.x) <= 1.15);
  }
  assert.ok(route.state.z < 0);
});

test('the timber railings keep the character inside the bridge and the colour-printed path', () => {
  const route = createExpedition();
  walkTo(route, 0, 2.8);
  route.action();
  route.step(1.1, 0, 0);
  const testRails = (z, limit) => {
    walkTo(route, 0, z);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 3; i++) route.step(0.25, sign, 0);
      assert.ok(sign * route.state.x > 0.55 && sign * route.state.x <= limit);
    }
    walkTo(route, 0, z);
  };
  testRails(-4, 0.85);
  walkTo(route, 0, -10.8);
  route.action();
  walkTo(route, 0, -3);
  route.action();
  route.pressPrint();
  route.rotatePrint(1);
  route.pressPrint();
  route.step(1.1, 0, 0);
  testRails(-8.6, 1);
  walkTo(route, 0, -11);
  assert.equal(route.context(), '去南孔');
});

test('far-bank houses and the pagoda stop a walk but the quay and district entrance stay open', () => {
  const route = createExpedition();
  walkTo(route, 0, 2.8);
  route.action();
  route.step(1.1, 0, 0);
  walkTo(route, 0, -9.7);
  for (const x of [-4.4, 3.4]) {
    walkTo(route, x, -9.7);
    for (let i = 0; i < 5; i++) route.step(0.25, 0, -1);
    assert.ok(route.state.z > -10.45 && route.state.z < -9.7);
    walkTo(route, x, -9.7);
  }
  walkTo(route, -0.45, -9.7);
  for (let i = 0; i < 5; i++) route.step(0.25, 0, -1);
  assert.ok(route.state.z > -12.55 && route.state.z < -12);
  walkTo(route, 0, -10.8);
  assert.equal(route.context(), '入徽州');
  route.action();
  assert.equal(route.state.district, 'huizhou');
});

test('the academy writing tables stop a step but leave the aisle open for the ending', () => {
  const route = createExpedition();
  reachHuizhou(route);
  walkTo(route,0,-3);
  route.action();
  route.pressPrint();
  route.rotatePrint(1);
  route.pressPrint();
  route.step(1.2,0,0);
  walkTo(route,0,-11);
  route.action();
  assert.equal(route.state.district,'temple');
  for(const sign of [-1,1]) {
    walkTo(route,sign*2.33,-2.4);
    route.step(.5,0,-1);
    assert.ok(route.state.z>=-3.06 && route.state.z < -2.9);
    walkTo(route,0,-2.4);
  }
  walkTo(route,0,-3.66);
  assert.equal(route.context(),'收卷');
});

test('the side stones frame an open approach to the academy without trapping a walker', () => {
  const route=createExpedition();
  const state=route.state;
  Object.assign(state,{district:'temple',x:2.36,z:-6.8});
  route.step(.2,0,-1);
  assert.ok(state.z>=-7.015);
  state.x=0;
  route.step(.4,0,-1);
  assert.ok(state.z < -7.68);
});

test('chapter progress is session-only and a new expedition never inherits saved journal flags', () => {
  const first = createExpedition();
  const initial = structuredClone(first.state);
  reachHuizhou(first);
  assert.equal(first.state.hasStamp, true);
  assert.equal(first.state.inked, true);
  const fresh = createExpedition();
  assert.deepEqual(fresh.state, initial);
  assert.equal(first.state.district, 'huizhou');
  first.restart();
  assert.deepEqual(first.state, initial);
});

test('the eastern ferry stele requires wetting paper before rubbing all three bands and blocks overlap', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  walkTo(expedition, 3.8, 2.6);
  assert.equal(expedition.context(), '拓古碑');
  for (let i = 0; i < 6; i++) expedition.step(0.2, 1, -0.8);
  assert.ok(Math.abs(state.x - 4.45) >= 0.41 || Math.abs(state.z - 2.05) >= 0.33);
  walkTo(expedition, 3.8, 2.6);
  assert.equal(expedition.action(), true);
  assert.equal(state.panel, 'stele');
  assert.equal(state.steleWet, false);
  assert.equal(expedition.rubStele(1), true);
  assert.equal(state.steleWet, true);
  assert.deepEqual(state.steleParts, [false, false, false]);
  assert.equal(expedition.rubStele(1), true);
  assert.equal(expedition.rubStele(1), false);
  assert.equal(state.steleFeedback, 'already-rubbed');
  assert.equal(expedition.rubStele(0), true);
  assert.equal(state.steleRubbed, false);
  assert.equal(expedition.rubStele(2), true);
  assert.equal(state.steleRubbed, true);
  assert.ok(earnedSeals(state).includes('stele'));
  assert.equal(expedition.rubStele(), true);
  assert.equal(state.panel, null);
  assert.equal(expedition.context(), '');
});

test('flipping and serving tofu within the golden heat window awards the gourmet seal, and ready dishes can be retried', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);
  walkTo(expedition, -4, 3);
  assert.equal(expedition.action(), true);
  assert.equal(expedition.foodAction(), true);
  expedition.step(3, 0, 0);
  assert.equal(expedition.foodAction(), true);
  expedition.step(3, 0, 0);
  assert.equal(state.foodStage, 'ready');
  assert.equal(state.foodPerfect, false);
  assert.equal(expedition.retryFood(), true);
  assert.equal(state.foodStage, 'first');
  assert.equal(state.foodProgress, 0);

  // Flip side 1 inside [0.66, 0.90] (2.1s * 0.78 ≈ 1.64s) and serve side 2 inside [0.66, 0.90] (1.5s * 0.78 ≈ 1.17s)
  expedition.step(1.64, 0, 0);
  assert.equal(state.foodFeedback, 'golden-flip');
  assert.equal(expedition.foodAction(), true);
  assert.equal(state.foodFirstGolden, true);
  assert.equal(state.foodStage, 'second');
  expedition.step(1.17, 0, 0);
  assert.equal(state.foodFeedback, 'golden-serve');
  assert.equal(expedition.foodAction(), true);
  assert.equal(state.foodPerfect, true);
  assert.equal(state.foodShared, true);
  assert.equal(state.panel, null);
  assert.ok(earnedSeals(state).includes('tofu'));
});

test('grinding Huizhou cinnabar unlocks the third vermilion woodblock with turn and shift registration', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  reachHuizhou(expedition);

  // Print the two base blocks first to open the route, then fetch cinnabar and return to add the third pass.
  walkTo(expedition, 0, -3);
  expedition.action();
  expedition.pressPrint();
  expedition.rotatePrint(1);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.printed, true);
  assert.equal(state.panel, null);

  walkTo(expedition, 3.3, 0.8);
  assert.equal(expedition.context(), '访丹青铺');
  assert.equal(expedition.action(), true);
  assert.equal(expedition.grindPigment(), false);
  assert.equal(expedition.selectPigment('azurite'), false);
  assert.equal(state.pigmentFeedback, 'wrong-azurite');
  assert.equal(expedition.selectPigment('cinnabar'), true);
  assert.equal(expedition.grindPigment(), true);
  assert.equal(expedition.grindPigment(), true);
  assert.equal(state.hasVermilion, false);
  assert.equal(expedition.grindPigment(), true);
  assert.equal(state.hasVermilion, true);
  assert.ok(earnedSeals(state).includes('pigment'));
  assert.equal(expedition.grindPigment(), true);
  assert.equal(state.panel, null);

  walkTo(expedition, 0, -3);
  assert.equal(expedition.context(), '补印朱砂');
  assert.equal(expedition.action(), true);
  assert.equal(state.printPass, 'vermilion');
  assert.equal(expedition.pressPrint(), false);
  assert.deepEqual(state.vermilionOffset, { turn: 0, shift: -2 });
  assert.equal(expedition.rotatePrint(1), true);
  assert.equal(expedition.rotatePrint(1), true);
  assert.equal(expedition.pressPrint(), false);
  assert.equal(expedition.shiftPrint(1), true);
  assert.equal(expedition.shiftPrint(1), true);
  assert.equal(state.vermilionShift, 0);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.vermilionPrinted, true);
  assert.equal(state.panel, null);
  assert.equal(expedition.context(), '');
});

test('studying Xu Guo Arch, collating the Nankong manuscript and collecting seals unlock the masterpiece scroll ending', () => {
  const expedition = createExpedition();
  const { state } = expedition;
  walkTo(expedition, -3.8, 2.6);
  expedition.action();
  expedition.cancelPanel();
  walkTo(expedition, 3.8, 2.6);
  expedition.action();
  expedition.rubStele();
  expedition.rubStele(0);
  expedition.rubStele(1);
  expedition.rubStele(2);
  expedition.cancelPanel();

  reachHuizhou(expedition);
  walkTo(expedition, -4, 3);
  expedition.action();
  expedition.foodAction();
  expedition.step(1.64, 0, 0);
  expedition.foodAction();
  expedition.step(1.17, 0, 0);
  expedition.foodAction();

  walkTo(expedition, 3.3, 0.8);
  expedition.action();
  expedition.selectPigment('cinnabar');
  for (let i = 0; i < 3; i++) expedition.grindPigment();
  expedition.cancelPanel();

  walkTo(expedition, -2.3, -6.2);
  assert.equal(expedition.context(), '辨石坊纹');
  assert.equal(expedition.action(), true);
  assert.equal(expedition.answerArch(1), false);
  assert.equal(state.archFeedback, 'wrong-pillars');
  assert.equal(expedition.answerArch(0), true);
  assert.equal(expedition.answerArch(0), false);
  assert.equal(state.archFeedback, 'wrong-carving');
  assert.equal(expedition.answerArch(1), true);
  assert.equal(state.archStudied, true);
  expedition.cancelPanel();

  walkTo(expedition, 0, -3);
  expedition.action();
  expedition.pressPrint();
  expedition.rotatePrint(-1);
  assert.equal(expedition.pressPrint(), true);
  assert.equal(state.printPass, 'vermilion');
  expedition.rotatePrint(1);
  expedition.rotatePrint(1);
  expedition.shiftPrint(1);
  expedition.shiftPrint(1);
  assert.equal(expedition.pressPrint(), true);
  expedition.step(1.5, 0, 0);

  walkTo(expedition, 0, -11);
  expedition.action();
  assert.equal(state.district, 'temple');

  // Before collating the manuscript, the hidden scroll ending is still locked.
  walkTo(expedition, 0, -3);
  expedition.action();
  assert.equal(canChooseMasterpiece(state), false);
  assert.equal(expedition.chooseEnding('scroll'), false);
  expedition.cancelPanel();

  walkTo(expedition, -2.7, -2.1);
  assert.equal(expedition.context(), '校勘残卷');
  assert.equal(expedition.action(), true);
  assert.equal(expedition.pickSlip('ginkgo'), false);
  assert.equal(state.collateFeedback, 'wrong-slip');
  assert.equal(expedition.pickSlip('ink'), true);
  assert.equal(expedition.pickSlip('block'), true);
  assert.equal(expedition.pickSlip('ginkgo'), true);
  assert.equal(state.manuscriptCollated, true);
  expedition.cancelPanel();

  assert.equal(earnedSeals(state).length, 6);
  assert.equal(canChooseMasterpiece(state), true);
  const evaluation = evaluateScroll(state);
  assert.equal(evaluation.rank, '神品');
  assert.equal(evaluation.title, '神品 · 六印毫发无爽');

  walkTo(expedition, 0, -3);
  expedition.action();
  assert.equal(expedition.chooseEnding('scroll'), true);
  assert.equal(state.ending, 'scroll');
});
