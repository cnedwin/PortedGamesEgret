export const TRAVELER_NAME = '胡伯洋';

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

function enter(state, district) {
  Object.assign(state, { district, x: 0, z: 6, angle: Math.PI, moving: false, pace:0 });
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
}

function cook(state, dt) {
  const firstSide = state.foodStage === 'first';
  if (!firstSide && state.foodStage !== 'second') return;
  state.foodProgress = Math.min(1, state.foodProgress + dt / (firstSide ? FIRST_SIDE_SECONDS : SECOND_SIDE_SECONDS));
  if (state.foodProgress < 1) return;
  if (firstSide) {
    state.foodFeedback = 'flip-ready';
  } else {
    state.foodStage = 'ready';
    state.foodFeedback = 'cooked';
  }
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
      x: 0, z: -3, label: '套印', available: state => !state.printed,
      apply(state) {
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
      x: 0, z: -3, label: '收卷', available: state => state.ending === null,
      apply(state) { state.angle = Math.PI; openPanel(state, 'ending'); },
    },
  ],
};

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
    return within(x, z, 7, 1.4, 11) || (state.bridgeProgress === 1 && (
      within(x, z, 1.15 - RAIL_CLEARANCE, -9, 1.6) || onFarQuay(x, z)
    ));
  }
  if (state.district === 'huizhou') {
    for (const [left, right, north, south] of SHOP_BOUNDS) {
      if (x > left - CLEARANCE && x < right + CLEARANCE && z > north - CLEARANCE && z < south + CLEARANCE) return false;
    }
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
      hasStamp: false,
      foodShared: false,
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
      state.pace = Math.min(1, Math.hypot(state.x-startX,state.z-startZ)/(WALK_SPEED*duration));
    }
  }

  restart();
  return {
    state,
    restart,
    step,
    context() { return availableAction()?.label ?? ''; },
    action() {
      const selected = availableAction();
      if (!selected) return false;
      selected.apply(state);
      return true;
    },
    rotatePrint(direction) {
      if (state.panel !== 'print' || state.printPass !== 'color' || (direction !== 1 && direction !== -1)) return false;
      state.printTurn = (state.printTurn + direction + 4) % 4;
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
      state.printAttempts++;
      if (plateAngle(state.printTurn, state.observed) !== 0) {
        state.offsetTurn = state.printTurn;
        state.printFeedback = 'misaligned';
        return false;
      }
      state.offsetTurn = null;
      state.printFeedback = 'aligned';
      state.printed = true;
      state.angle = Math.PI;
      state.panel = null;
      return true;
    },
    foodAction() {
      if (state.panel !== 'food') return false;
      if (state.foodStage === 'raw') {
        setFoodStage(state, 'first');
        return true;
      }
      if (state.foodStage === 'first') {
        if (state.foodProgress < 1) {
          state.foodFeedback = 'too-soon';
          return false;
        }
        setFoodStage(state, 'second');
        return true;
      }
      if (state.foodStage !== 'ready') return false;
      state.foodShared = true;
      state.panel = null;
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
      state.ending = choice;
      state.panel = null;
      return true;
    },
  };
}
