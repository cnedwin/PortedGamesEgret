export const TRAVELER_NAME = '胡伯洋';

export const GOLDEN_MIN = 0.66;
export const GOLDEN_MAX = 0.90;
export const COLLATE_SLIPS = [
  { id: 'block', label: '饾版' },
  { id: 'ink', label: '落墨' },
  { id: 'ginkgo', label: '银杏' },
];
const COLLATE_ANSWERS = ['ink', 'block', 'ginkgo'];
const PIGMENTS = new Set(['azurite', 'cinnabar', 'gamboge']);

const WALK_SPEED = 4.5;
const REACH = 1.8;
const MAX_MOVE_STEP = 1 / 90;
const REVEAL_SECONDS = 1;
const FIRST_SIDE_SECONDS = 2.1;
const SECOND_SIDE_SECONDS = 1.5;

// The reflection study uses the reverse face of the block. The UI and the
// press use the same orientation, so the two impressions always agree.
export function plateAngle(turn, observed) {
  return ((turn + (observed ? 1 : 3)) % 4) * 90;
}

export function vermilionAngle(turn) {
  return ((turn + 2) % 4) * 90;
}

export function earnedSeals(state) {
  const seals = [];
  if (state.observed) seals.push('reflection');
  if (state.steleRubbed) seals.push('stele');
  if (state.foodPerfect) seals.push('tofu');
  if (state.hasVermilion) seals.push('pigment');
  if (state.archStudied) seals.push('arch');
  if (state.manuscriptCollated) seals.push('collate');
  return seals;
}

export function canChooseMasterpiece(state) {
  return Boolean(state.vermilionPrinted && state.manuscriptCollated);
}

export function evaluateScroll(state) {
  const seals = earnedSeals(state);
  const count = seals.length;
  if (state.vermilionPrinted && state.manuscriptCollated && count >= 5) {
    const flawless = count === 6 && state.printAttempts === 1 && state.vermilionAttempts === 1;
    return {
      rank: '神品',
      title: flawless ? '神品 · 六印毫发无爽' : '神品 · 彩墨生辉',
      sealCount: count,
      seals,
    };
  }
  if (state.vermilionPrinted || count >= 3 || state.printAttempts === 1) {
    return {
      rank: '妙品',
      title: '妙品 · 烟岚入画',
      sealCount: count,
      seals,
    };
  }
  return {
    rank: '佳品',
    title: '佳品 · 雨后初拓',
    sealCount: count,
    seals,
  };
}

function enter(state, district) {
  Object.assign(state, { district, x: 0, z: 6, angle: Math.PI, moving: false, pace: 0 });
}

function openPanel(state, panel) {
  state.panel = panel;
  state.moving = false;
  state.pace = 0;
}

function setFoodStage(state, stage) {
  state.foodStage = stage;
  state.foodProgress = 0;
  state.foodFeedback = null;
  if (stage === 'raw') {
    state.foodFirstGolden = false;
    state.foodSecondGolden = false;
  }
}

function cook(state, dt) {
  const firstSide = state.foodStage === 'first';
  if (!firstSide && state.foodStage !== 'second') return;
  state.foodProgress = Math.min(1, state.foodProgress + dt / (firstSide ? FIRST_SIDE_SECONDS : SECOND_SIDE_SECONDS));
  const inGolden = state.foodProgress >= GOLDEN_MIN && state.foodProgress <= GOLDEN_MAX;
  if (firstSide) {
    if (inGolden) state.foodFeedback = 'golden-flip';
    else if (state.foodProgress > GOLDEN_MAX) state.foodFeedback = 'flip-ready';
    return;
  }
  if (inGolden) {
    state.foodFeedback = 'golden-serve';
    return;
  }
  if (state.foodProgress < 1) {
    if (state.foodProgress > GOLDEN_MAX) state.foodFeedback = 'almost-cooked';
    return;
  }
  state.foodStage = 'ready';
  state.foodFeedback = 'cooked';
}

const ACTIONS = {
  river: [
    {
      x: -3.8, z: 2.6, label: '观倒影', available: state => !state.observed,
      apply(state) {
        state.observed = true;
        openPanel(state, 'reflection');
      },
    },
    {
      x: 3.8, z: 2.6, label: '拓古碑', available: state => !state.steleRubbed,
      apply(state) {
        state.steleFeedback = null;
        openPanel(state, 'stele');
      },
    },
    {
      x: 0, z: 2.8, label: '落笔', available: state => !state.inked,
      apply(state) { state.inked = true; state.angle = Math.PI; },
    },
    {
      x: 0, z: -10.8, label: '入徽州', available: state => state.bridgeProgress === 1,
      apply(state) {
        state.hasStamp = true;
        enter(state, 'huizhou');
      },
    },
  ],
  huizhou: [
    {
      x: -4, z: 3, label: '尝毛豆腐', available: state => !state.foodShared,
      apply(state) { openPanel(state, 'food'); },
    },
    {
      x: 3.3, z: 0.8, label: '访丹青铺', available: state => !state.hasVermilion,
      apply(state) {
        state.pigmentFeedback = null;
        openPanel(state, 'pigment');
      },
    },
    {
      x: -2.3, z: -6.2, label: '辨石坊纹', available: state => !state.archStudied,
      apply(state) {
        state.archFeedback = null;
        openPanel(state, 'arch');
      },
    },
    {
      x: 0, z: -3,
      label: state => (state.printed ? '补印朱砂' : '套印'),
      available: state => !state.printed || (state.hasVermilion && !state.vermilionPrinted),
      apply(state) {
        if (state.printed && state.hasVermilion && !state.vermilionPrinted) {
          state.printPass = 'vermilion';
        }
        state.printFeedback = null;
        openPanel(state, 'print');
      },
    },
    {
      x: 0, z: -11, label: '去南孔', available: state => state.printProgress === 1,
      apply(state) { enter(state, 'temple'); },
    },
  ],
  temple: [
    {
      x: -2.7, z: -2.1, label: '校勘残卷', available: state => !state.manuscriptCollated,
      apply(state) {
        state.collateFeedback = null;
        openPanel(state, 'collate');
      },
    },
    {
      x: 0, z: -3, label: '收卷', available: state => state.ending === null,
      apply(state) { state.angle = Math.PI; openPanel(state, 'ending'); },
    },
  ],
};

function actionLabel(action, state) {
  if (!action) return '';
  return typeof action.label === 'function' ? action.label(state) : action.label;
}

function within(x, z, halfWidth, north, south) {
  return Math.abs(x) <= halfWidth && z >= north && z <= south;
}

// Ground footprints of the print desk, storage room, back wall, food stall,
// and the two shops. Leave the centre lane and the gap behind the desk open.
const SHOP_BOUNDS = [
  [0.75, 2.56, -3.55, -2.53], [2.55, 5.5, -5.75, -2.60], [0.85, 2.55, -5.72, -5.30],
  [-6.3, -4.85, 2.0, 3.95], [-7, -3.94, -6.15, -1.8], [3.94, 7, -1.23, 1.59],
];
const CLEARANCE = 0.1;

// The houses flank the far landing. The tower stands on a round stone
// plinth, so the accessible corners of the quay follow the curve of its base.
function onFarQuay(x, z) {
  if (!within(x, z, 5, -14, -8.9)) return false;
  if (z < -10.08 && (x < -3.3 || x > 1.65)) return false;
  return Math.hypot(x + 0.45, z + 14) >= 1.65;
}

// Subtract the railing, posts and shoulder clearance from the deck half-width.
const RAIL_CLEARANCE = 0.34;
function canStand(state, x, z) {
  if (state.district === 'river') {
    const byStele = Math.abs(x - 4.45) < 0.42 && Math.abs(z - 2.05) < 0.34;
    return (!byStele && within(x, z, 7, 1.4, 11)) || (state.bridgeProgress === 1 && (
      within(x, z, 1.15 - RAIL_CLEARANCE, -9, 1.6) || onFarQuay(x, z)
    ));
  }
  if (state.district === 'huizhou') {
    for (const [left, right, north, south] of SHOP_BOUNDS) {
      if (x > left - CLEARANCE && x < right + CLEARANCE && z > north - CLEARANCE && z < south + CLEARANCE) return false;
    }
    const bySketchPost = Math.abs(x + 3.15) < 0.28 && Math.abs(z + 6.55) < 0.28;
    if (bySketchPost) return false;
    return within(x, z, 7, -7, 10) || (
      state.printProgress === 1 && within(x, z, 1.3 - RAIL_CLEARANCE, -13, -7)
    );
  }
  const byTable = Math.abs(Math.abs(x) - 2.33) < 1.105 && Math.abs(z + 3.66) < .61;
  const byNewel = z < -7 && Math.abs(Math.abs(x) - 2.36) < .276;
  return !byNewel && !byTable && within(x, z, 6, -8, 9);
}

// If a straight forward swipe catches a corner, spend the blocked step sliding
// along the edge. Never move sideways while a locked crossing is still water.
function guidesIntoLane(state) {
  if (Math.abs(state.x) > REACH) return false;
  if (state.district === 'river') return state.z >= 1.4 && state.bridgeProgress === 1;
  if (state.district !== 'huizhou') return false;
  return state.z > -6 || (state.z >= -7 && state.printProgress === 1);
}

export function createExpedition() {
  const state = {};

  function restart() {
    enter(state, 'river');
    setFoodStage(state, 'raw');
    Object.assign(state, {
      observed: false,
      steleWet: false,
      steleParts: [false, false, false],
      steleRubbed: false,
      steleFeedback: null,
      inked: false,
      bridgeProgress: 0,
      printed: false,
      printProgress: 0,
      panel: null,
      printPass: 'key',
      printTurn: 0,
      offsetTurn: null,
      printAttempts: 0,
      printFeedback: null,
      pigmentChoice: null,
      pigmentGrind: 0,
      pigmentFeedback: null,
      hasVermilion: false,
      vermilionTurn: 0,
      vermilionShift: -2,
      vermilionOffset: null,
      vermilionAttempts: 0,
      vermilionPrinted: false,
      archStep: 0,
      archStudied: false,
      archFeedback: null,
      hasStamp: false,
      foodShared: false,
      foodPerfect: false,
      collateStep: 0,
      manuscriptCollated: false,
      collateFeedback: null,
      ending: null,
    });
  }

  function availableAction() {
    if (state.panel || state.ending !== null) return undefined;
    return ACTIONS[state.district].find(action =>
      Math.hypot(state.x - action.x, state.z - action.z) <= REACH && action.available(state));
  }

  function step(dt, moveX, moveZ) {
    state.moving = false;
    state.pace = 0;
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (state.inked) state.bridgeProgress = Math.min(1, state.bridgeProgress + dt / REVEAL_SECONDS);
    if (state.printed) state.printProgress = Math.min(1, state.printProgress + dt / REVEAL_SECONDS);
    if (state.panel === 'food') cook(state, dt);
    if (state.panel || state.ending !== null) return;

    const magnitude = Math.hypot(moveX, moveZ);
    if (!Number.isFinite(magnitude) || magnitude === 0) return;
    // A stale frame cannot push the actor across a district. Small steps preserve collision at seams.
    const duration = Math.min(dt, 0.25);
    const steps = Math.ceil(duration / MAX_MOVE_STEP);
    const distance = WALK_SPEED * duration / steps / Math.max(1, magnitude);
    const dx = moveX * distance;
    const dz = moveZ * distance;
    const startX = state.x;
    const startZ = state.z;
    for (let at = 0; at < steps; at++) {
      if (canStand(state, state.x + dx, state.z)) state.x += dx;
      if (canStand(state, state.x, state.z + dz)) state.z += dz;
      else if (dx === 0 && dz < 0 && guidesIntoLane(state)) {
        const slide = Math.sign(state.x) * Math.max(0, Math.abs(state.x) + dz);
        if (canStand(state, slide, state.z)) state.x = slide;
      }
    }
    state.moving = state.x !== startX || state.z !== startZ;
    if (state.moving) {
      state.angle = Math.atan2(moveX, moveZ);
      state.pace = Math.min(1, Math.hypot(state.x - startX, state.z - startZ) / (WALK_SPEED * duration));
    }
  }

  restart();
  return {
    state,
    restart,
    step,
    context() { return actionLabel(availableAction(), state); },
    action() {
      const selected = availableAction();
      if (!selected) return false;
      selected.apply(state);
      return true;
    },
    rubStele(partIndex) {
      if (state.panel !== 'stele') return false;
      if (state.steleRubbed) {
        state.panel = null;
        return true;
      }
      if (!state.steleWet) {
        state.steleWet = true;
        state.steleFeedback = 'wetted';
        return true;
      }
      const target = Number.isInteger(partIndex) ? partIndex : state.steleParts.findIndex(done => !done);
      if (target < 0 || target >= state.steleParts.length || state.steleParts[target]) {
        state.steleFeedback = 'already-rubbed';
        return false;
      }
      state.steleParts = state.steleParts.map((done, i) => (i === target ? true : done));
      if (state.steleParts.every(Boolean)) {
        state.steleRubbed = true;
        state.steleFeedback = 'complete';
      } else {
        state.steleFeedback = `part-${target}`;
      }
      return true;
    },
    selectPigment(kind) {
      if (state.panel !== 'pigment' || !PIGMENTS.has(kind)) return false;
      if (state.hasVermilion) return false;
      state.pigmentChoice = kind;
      if (kind !== 'cinnabar') {
        state.pigmentFeedback = kind === 'azurite' ? 'wrong-azurite' : 'wrong-gamboge';
        return false;
      }
      state.pigmentFeedback = 'chosen';
      return true;
    },
    grindPigment() {
      if (state.panel !== 'pigment') return false;
      if (state.hasVermilion) {
        state.panel = null;
        return true;
      }
      if (state.pigmentChoice !== 'cinnabar') {
        state.pigmentFeedback = 'pick-first';
        return false;
      }
      state.pigmentGrind = Math.min(3, state.pigmentGrind + 1);
      if (state.pigmentGrind === 3) {
        state.hasVermilion = true;
        state.pigmentFeedback = 'complete';
      } else {
        state.pigmentFeedback = 'grinding';
      }
      return true;
    },
    answerArch(option) {
      if (state.panel !== 'arch' || (option !== 0 && option !== 1)) return false;
      if (state.archStudied) {
        state.panel = null;
        return true;
      }
      if (state.archStep === 0) {
        if (option !== 0) {
          state.archFeedback = 'wrong-pillars';
          return false;
        }
        state.archStep = 1;
        state.archFeedback = 'pillars-ok';
        return true;
      }
      if (option !== 1) {
        state.archFeedback = 'wrong-carving';
        return false;
      }
      state.archStep = 2;
      state.archStudied = true;
      state.archFeedback = 'complete';
      return true;
    },
    pickSlip(slipId) {
      if (state.panel !== 'collate' || typeof slipId !== 'string') return false;
      if (state.manuscriptCollated) {
        state.panel = null;
        return true;
      }
      if (COLLATE_ANSWERS[state.collateStep] !== slipId) {
        state.collateFeedback = 'wrong-slip';
        return false;
      }
      state.collateStep++;
      if (state.collateStep >= COLLATE_ANSWERS.length) {
        state.manuscriptCollated = true;
        state.collateFeedback = 'complete';
      } else {
        state.collateFeedback = 'matched';
      }
      return true;
    },
    rotatePrint(direction) {
      if (state.panel !== 'print' || (direction !== 1 && direction !== -1)) return false;
      if (state.printPass === 'color') {
        state.printTurn = (state.printTurn + direction + 4) % 4;
        state.printFeedback = null;
        return true;
      }
      if (state.printPass === 'vermilion') {
        state.vermilionTurn = (state.vermilionTurn + direction + 4) % 4;
        state.printFeedback = null;
        return true;
      }
      return false;
    },
    shiftPrint(delta) {
      if (state.panel !== 'print' || state.printPass !== 'vermilion' || (delta !== 1 && delta !== -1)) return false;
      const next = Math.max(-2, Math.min(2, state.vermilionShift + delta));
      if (next === state.vermilionShift) return false;
      state.vermilionShift = next;
      state.printFeedback = null;
      return true;
    },
    pressPrint() {
      if (state.panel !== 'print') return false;
      if (state.printPass === 'key') {
        state.printPass = 'color';
        state.printFeedback = 'key-printed';
        return true;
      }
      if (state.printPass === 'color') {
        state.printAttempts++;
        if (plateAngle(state.printTurn, state.observed) !== 0) {
          state.offsetTurn = state.printTurn;
          state.printFeedback = 'misaligned';
          return false;
        }
        state.offsetTurn = null;
        state.printed = true;
        state.angle = Math.PI;
        if (state.hasVermilion && !state.vermilionPrinted) {
          state.printPass = 'vermilion';
          state.printFeedback = 'color-printed';
          return true;
        }
        state.printFeedback = 'aligned';
        state.panel = null;
        return true;
      }
      if (state.printPass === 'vermilion') {
        state.vermilionAttempts++;
        if (vermilionAngle(state.vermilionTurn) !== 0 || state.vermilionShift !== 0) {
          state.vermilionOffset = { turn: state.vermilionTurn, shift: state.vermilionShift };
          state.printFeedback = 'vermilion-misaligned';
          return false;
        }
        state.vermilionOffset = null;
        state.vermilionPrinted = true;
        state.printFeedback = 'vermilion-aligned';
        state.angle = Math.PI;
        state.panel = null;
        return true;
      }
      return false;
    },
    foodAction() {
      if (state.panel !== 'food') return false;
      if (state.foodStage === 'raw') {
        setFoodStage(state, 'first');
        return true;
      }
      if (state.foodStage === 'first') {
        if (state.foodProgress < GOLDEN_MIN) {
          state.foodFeedback = 'too-soon';
          return false;
        }
        state.foodFirstGolden = state.foodProgress <= GOLDEN_MAX;
        const wasGolden = state.foodFirstGolden;
        setFoodStage(state, 'second');
        state.foodFeedback = wasGolden ? 'first-golden' : null;
        return true;
      }
      if (state.foodStage === 'second') {
        if (state.foodProgress < GOLDEN_MIN) {
          state.foodFeedback = 'too-soon';
          return false;
        }
        state.foodSecondGolden = state.foodProgress <= GOLDEN_MAX;
        if (state.foodFirstGolden && state.foodSecondGolden) state.foodPerfect = true;
        state.foodShared = true;
        state.panel = null;
        return true;
      }
      if (state.foodStage !== 'ready') return false;
      state.foodShared = true;
      state.panel = null;
      return true;
    },
    retryFood() {
      if (state.panel !== 'food' || state.foodStage === 'raw' || state.foodShared) return false;
      setFoodStage(state, 'raw');
      setFoodStage(state, 'first');
      return true;
    },
    cancelPanel() {
      if (state.panel === null) return false;
      if (state.panel === 'food') setFoodStage(state, 'raw');
      state.panel = null;
      return true;
    },
    chooseEnding(choice) {
      if (state.panel !== 'ending' || typeof choice !== 'string' || !choice.trim()) return false;
      if (choice === 'scroll' && !canChooseMasterpiece(state)) return false;
      state.ending = choice;
      state.panel = null;
      return true;
    },
  };
}
