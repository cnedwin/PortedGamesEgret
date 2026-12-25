// The player's hands: keys, the mouse (held inside the page while fighting), a gamepad and the touch controls, read
// into the one input the fight takes each tick (see sim/fight.mjs).
//
// The line of a blow is the way the mouse last moved: right, left, up (overhead) or down (a thrust). A single
// mouse melee attack readies on press and commits on release. Precision adds four diagonals and Q to cancel.
// The keypad gives a line and strikes on
// it at once. In the classic scheme the alternate controls take the lines in turn and the guard follows the threat.
// The camera turns with the mouse in both.
//
// The keys are the sandbox-war PC layout: WASD, left Shift to sprint, Space to jump, F to kick, X for the main-hand weapon
// art and Z for the off-hand one (the shield's), R and T for the two profession skills, B for single or continuous
// attack, 1 to 0 for the bar (weapons, bandages), E to get on
// or off the horse, U to call it, V for the view, the wheel for nearer or further, Tab to hide the panels, Ctrl+H for
// the key hints, Esc for the menu. The middle button locks the camera on a foe.

import { createGamepadInput } from '@egret/engine/input/gamepad';
import { KEYPAD, baseLine, octant } from './precision-input.mjs';

export const DEFAULT_KEYS = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  step: 'Space',
  kick: 'KeyF',
  cancel: 'KeyQ',
  skill0: 'KeyR',
  skill1: 'KeyT',
  art: 'KeyX',
  offArt: 'KeyZ',
  combo: 'KeyB',
  mount: 'KeyE',
  call: 'KeyU',
  view: 'KeyV',
  autorun: 'Equal',
  hide: 'Tab',
  pause: 'Escape'
};

/** The bar along the bottom: 1 and 2 take up a weapon, 3 is a wound dressing. */
const SLOT_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
const LINE_ORDER = ['R', 'L', 'O', 'T'];
const MOUSE_STROKE_IDLE_MS = 90;
const MOUSE_TURN_PX = 46;

export function createInput(game, { settings, isActive = () => true, onPause = () => {}, onLock = () => {}, onCycle = () => {} } = {}) {
  const canvas = game.canvas;
  const active = () => !disposed && isActive();
  let disposed = false, armedClick = false;
  const clearListeners = new Set();
  const releaseClaims = [];
  const claimed = new Set();
  const claim = code => { if (!claimed.has(code)) { claimed.add(code); releaseClaims.push(game.keys.claim(code, active)); } };
  // Only the active fight owns these browser/UI keys. Menus keep native focus and activation.
  for (const code of ['Tab', 'Space', 'Escape', ...Object.values(DEFAULT_KEYS), ...Object.values(settings.keys ?? {}), ...SLOT_KEYS, ...Object.keys(KEYPAD)]) claim(code);
  const down = new Set();
  const physicalKeys = new Map();
  let manualGuard = null;
  let mouseStrokeAt = -Infinity, stroke = null;
  const meleeGestures = [];
  let heldMouseAttack = null,
    heldTouchAttack = null,
    heldPadAttack = null,
    pressedGuardLine = null,
    pressedGuardDirection = null,
    canceledAttack = false,
    manualCancel = false;
  const state = {
    yaw: 0,
    manualTurn: false,
    pitch: 0.12,
    line: 'R',
    precision: false, sparring: false, direction: 'R',
    get precise() { return this.precision && settings.control !== 'classic' && !this.touch.bow && !this.touch.mounted; },
    lineAt: 0,
    attack: false,
    guard: false,
    once: { kick: false, step: false, swap: false, skill0: false, skill1: false, art: false, offArt: false, mount: false, call: false, heal: false },
    arm: null,
    combo: false,
    comboBeat: 0,
    padLine: null,
    view: 'third',
    zoom: 1,
    hidePanels: false,
    keyHints: true,
    autorun: false,
    classicIndex: 0,
    moved: [0, 0],
    touch: { guardDirection: null, withdraw: false, move: [0, 0], attack: false, guard: false, tapAttack: false, tapGuard: false, strikeLine: null, mounted: false, bow: false },
    pad: null,
    pointerLocked: false,
    lastDevice: 'keys'
  };
  const keys = () => ({ ...DEFAULT_KEYS, ...(settings.keys ?? {}) });

  function select(direction) {
    state.direction = direction;
    state.line = baseLine(direction);
  }
  function redirect(gesture, direction) {
    select(direction);
    if (!gesture || direction === gesture.direction) return;
    gesture.direction = direction;
    gesture.line = state.line;
    gesture.aimChanged = true;
  }
  // ---- mouse -------------------------------------------------------------------------------------------------
  // Keep steering independent of look sensitivity and the free-pan threshold.
  const strokeThreshold = () => state.precise ? (settings.stroke ?? 9) : 9;
  const sens = () => 0.0022 * (settings.sensitivity ?? 1);
  function resetStroke() {
    state.moved.fill(0);
    mouseStrokeAt = -Infinity;
    stroke = null;
  }
  // Resolve a held stroke at the input tick or release. The same displacement
  // can arrive as one OS event, or many reports from a high-polling mouse.
  function finishStroke() {
    if (!state.precise || (!state.guard && !heldMouseAttack?.release)) return;
    const [x, y] = state.moved;
    const distance = Math.hypot(x, y);
    if (distance <= strokeThreshold()) return;
    if (distance <= MOUSE_TURN_PX) {
      const direction = octant(x, y, state.direction);
      if (state.guard) manualGuard = direction;
      redirect(state.guard ? null : heldMouseAttack, direction);
      state.lineAt = mouseStrokeAt;
    }
    state.moved.fill(0);
  }
  function turn(dx, dy) {
    state.yaw -= dx * sens();
    state.pitch = Math.max(-0.35, Math.min(0.75, state.pitch + dy * sens() * (settings.invertY ? -1 : 1)));
    if (Math.hypot(dx, dy) > MOUSE_TURN_PX) state.manualTurn = true;
  }
  function look(dx, dy, now) {
    // A short held gesture belongs to the selected line. A continuous pan
    // can span several simulation ticks. Return its entire travel to the
    // camera when it passes the threshold, restoring the pre-pan line.
    const aiming = state.precise && (state.guard || heldMouseAttack?.release);
    if (aiming) {
      if (!stroke || now - mouseStrokeAt > MOUSE_STROKE_IDLE_MS ||
          (stroke.x * dx + stroke.y * dy < 0 && Math.hypot(dx,dy) > 2)) {
        stroke = {x:0, y:0, pan:false, direction:state.direction, guard:manualGuard};
        state.moved.fill(0);
      }
      mouseStrokeAt = now;
      if (stroke.pan) {
        turn(dx,dy);
        state.manualTurn = true;
        return;
      }
      stroke.x += dx;
      stroke.y += dy;
      if (Math.hypot(stroke.x,stroke.y) > MOUSE_TURN_PX) {
        stroke.pan = true;
        state.moved.fill(0);
        manualGuard = stroke.guard;
        redirect(state.guard ? null : heldMouseAttack, stroke.direction);
        turn(stroke.x,stroke.y);
      } else {
        state.moved[0] += dx;
        state.moved[1] += dy;
      }
      return;
    }
    stroke = null;
    turn(dx,dy);
    if (state.attack && !heldMouseAttack?.release) return;
    // Choose a clear mouse report on its own, or accumulate nearby smaller reports into one stroke.
    const moved = state.moved;
    const fresh = now - mouseStrokeAt > MOUSE_STROKE_IDLE_MS;
    if (fresh || Math.hypot(dx, dy) > strokeThreshold()) moved.fill(0);
    mouseStrokeAt = now;
    moved[0] += dx;
    moved[1] += dy;
    const [mx, my] = moved;
    if (Math.hypot(mx, my) > strokeThreshold()) {
      if (state.precise) select(octant(mx, my, fresh ? null : state.direction));
      else select(Math.abs(mx) > Math.abs(my) * 0.9 ? (mx > 0 ? 'R' : 'L') : my < 0 ? 'O' : 'T');
      state.lineAt = now;
      moved.fill(0);
    }
  }
  const onMove = (e) => {
    if (!active() || !state.pointerLocked) return;
    state.lastDevice = 'mouse';
    // Some browsers report a jump when the pointer is first held; one event never turns more than this.
    const cap = 120;
    look(Math.max(-cap, Math.min(cap, e.movementX)), Math.max(-cap, Math.min(cap, e.movementY)), e.timeStamp);
  };
  function tryPointerLock() {
    if (!active() || !state.wantLock || !document.hasFocus() || game.pointer.locked || game.pointer.lockPending
      || navigator.userActivation?.isActive === false) return;
    // Keep browser acquisition, cancellation and ownership in the engine. Retain the input gate while pending.
    void game.pointer.lock().catch(() => {});
  }
  function startGesture(line, release) {
    const gesture = { line, direction: state.precise ? state.direction : line, release, pressed: true, released: false };
    meleeGestures.push(gesture);
    return gesture;
  }
  function releaseGesture(gesture) {
    gesture.released = true;
    // Before a tick, down/up belong to the same gesture. Otherwise queue its release.
    if (!gesture.pressed) meleeGestures.push(gesture);
  }
  function cancelGesture(gesture, manual) {
    const pending = meleeGestures.indexOf(gesture);
    if (pending >= 0) meleeGestures.splice(pending, 1);
    // A press that was never sampled leaves no preparation to undo.
    if (!gesture.pressed) {
      canceledAttack = true;
      manualCancel ||= manual;
    }
  }
  function withdraw() {
    const held = heldMouseAttack ?? heldTouchAttack ?? heldPadAttack;
    if (heldMouseAttack) resetStroke();
    if (held) cancelGesture(held, true);
    else if (meleeGestures.length) cancelGesture(meleeGestures[meleeGestures.length - 1], true);
    else canceledAttack = manualCancel = true;
    heldMouseAttack = heldTouchAttack = heldPadAttack = null;
    state.attack = state.touch.attack = state.touch.withdraw = false;
    state.padLine = null;
  }
  const onDown = (e) => {
    if (!active()) return;
    if (!game.pointer.locked) {
      // A fresh battle press, not the earlier menu gesture, arms the explicit click.
      // Native pointer capture is still active at down, so acquire only after its release.
      armedClick = state.wantLock && !game.pointer.lockPending && e.button === 0;
      return;
    }
    state.pointerLocked = true;
    state.lastDevice = 'mouse';
    if (e.button === 0 && !heldTouchAttack && !heldPadAttack) {
      if (!state.attack) {
        if (state.precise) resetStroke();
        heldMouseAttack = startGesture(state.line, !state.combo);
      }
      state.attack = true;
    }
    if (e.button === 2) {
      if (!state.guard) {
        if (state.precise) {
          finishStroke();
          resetStroke();
          manualGuard = null;
        }
        pressedGuardLine = state.line;
        pressedGuardDirection = state.direction;
      }
      state.guard = true;
    }
    if (e.button === 1) onLock();
    e.preventDefault();
  };
  const onClick = e => {
    const requested = armedClick;
    armedClick = false;
    if (requested && e.button === 0) tryPointerLock();
  };
  const onUp = (e) => {
    if (e.button === 0 && heldMouseAttack) {
      finishStroke();
      if (state.precise) resetStroke();
      releaseGesture(heldMouseAttack);
      heldMouseAttack = null;
      state.attack = false;
    }
    if (e.button === 2) {
      finishStroke();
      if (state.precise) resetStroke();
      state.guard = false;
    }
  };
  function clearCombatInput() {
    canceledAttack ||= Boolean(heldMouseAttack?.release || heldTouchAttack || heldPadAttack || meleeGestures.some((gesture) => gesture.release));
    manualCancel = false;
    if (heldTouchAttack) state.touch.attack = false;
    state.manualTurn = false;
    state.attack = state.guard = state.attackWas = false;
    heldMouseAttack = heldTouchAttack = heldPadAttack = null;
    meleeGestures.length = 0;
    manualGuard = pressedGuardDirection = pressedGuardLine = null;
    resetStroke();
  }
  const onLockChange = () => {
    const wasLocked = state.pointerLocked;
    state.pointerLocked = game.pointer.locked;
    if (state.pointerLocked && !state.wantLock) game.pointer.unlock();
    if (wasLocked && !state.pointerLocked) {
      clearAllInput();
      if (state.wantLock && active()) onPause('unlocked');
    }
  };
  const onWheel = (e) => {
    if (!active()) return;
    e.preventDefault();
    if (state.view !== 'third' || !e.deltaY) return;
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight || 720 : 1);
    state.zoom = Math.max(0.55, Math.min(1.7, state.zoom * 1.08 ** (pixels / 100)));
  };

  // ---- keys --------------------------------------------------------------------------------------------------
  const onKey = (e) => {
    if (!active()) return;
    const k = keys();
    const press = e.type === 'keydown';
    if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (press && !e.repeat) onCycle();
      return;
    }
    // Ctrl+H: the key hints.
    if (press && e.ctrlKey && e.code === 'KeyH') {
      state.keyHints = !state.keyHints;
      e.preventDefault();
      return;
    }
    // The bar: 1 and 2 are weapons, 3 a wound dressing.
    const slot = SLOT_KEYS.indexOf(e.code);
    if (slot >= 0) {
      if (press && !e.repeat && !e.ctrlKey) {
        if (slot <= 1) state.arm = slot;
        if (slot === 2) state.once.heal = true;
        state.lastDevice = 'keys';
      }
      return;
    }
    // The keypad strikes on its line while held.
    const padDirection = KEYPAD[e.code];
    if (padDirection) {
      if (state.precise && !state.combo) {
        if (press && !e.repeat && !heldMouseAttack && !heldTouchAttack) {
          state.lastDevice = 'keys';
          if (heldPadAttack) releaseGesture(heldPadAttack);
          select(padDirection);
          heldPadAttack = startGesture(state.line, true);
        } else if (!press && heldPadAttack?.direction === padDirection) {
          releaseGesture(heldPadAttack);
          heldPadAttack = null;
        }
      } else if (press) {
        select(state.precise ? padDirection : baseLine(padDirection));
        state.padLine = state.line;
      } else if (state.padLine === baseLine(padDirection)) state.padLine = null;
      e.preventDefault();
      return;
    }
    const name = Object.keys(k).find((n) => k[n] === e.code) ?? (e.code === 'ShiftRight' ? 'sprint' : e.code === 'ArrowUp' ? 'up' : e.code === 'ArrowDown' ? 'down' : e.code === 'ArrowLeft' ? 'left' : e.code === 'ArrowRight' ? 'right' : null);
    if (!name) return;
    if (press) {
      if (name === 'pause') return onPause('key');
      if (!e.repeat) {
        if (name === 'cancel' && state.precision) withdraw();
        if (name === 'combo') {
          if (state.precise) withdraw();
          state.combo = !state.combo;
        }
        if (name === 'view') state.view = state.view === 'third' ? 'first' : 'third';
        if (name === 'hide') state.hidePanels = !state.hidePanels;
        if (name === 'autorun') state.autorun = !state.autorun;
        if (['kick', 'step', 'swap', 'skill0', 'skill1', 'art', 'offArt', 'mount', 'call'].includes(name)) state.once[name] = true;
      }
      if ((name === 'up' || name === 'down') && state.autorun) state.autorun = false;
      physicalKeys.set(e.code, name);
      down.add(name);
      state.lastDevice = 'keys';
      if (name === 'hide' || name === 'step') e.preventDefault();
    } else {
      physicalKeys.delete(e.code);
      for (const other of physicalKeys.values()) if (other === name) return;
      down.delete(name);
    }
  };
  function clearAllInput() {
    armedClick = false;
    physicalKeys.clear();
    down.clear();
    // Notify held touch controls first so charge timers and captured ownership are canceled too.
    for (const listener of clearListeners) listener();
    clearCombatInput();
    for (const k of Object.keys(state.once)) state.once[k] = false;
    state.touch.move = [0,0];
    state.touch.attack = state.touch.guard = state.touch.tapAttack = state.touch.tapGuard = false;
    state.touch.strikeLine = state.touch.guardDirection = null;
    state.touch.withdraw = state.touch.bow = state.touch.mounted = false;
    state.arm = state.padLine = null;
    state.autorun = false;
  }
  const onBlur = clearAllInput;

  // Pointer-locked moves already bubble from the canvas to the window.
  addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('click', onClick);
  addEventListener('mouseup', onUp);
  document.addEventListener('pointerlockchange', onLockChange);
  const onContext = e => { if (active()) e.preventDefault(); };
  canvas.addEventListener('contextmenu', onContext);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('blur', onBlur);

  // ---- gamepad -----------------------------------------------------------------------------------------------
  // The browser's pads are read once a tick into the engine's gamepad input, which keeps the standard layout's names
  // and takes the dead zone off the sticks (pads in another layout are not read).
  const pads = createGamepadInput({ deadZone: 0.18, maxPads: 1 });
  const unit = (v, least) => Math.max(least, Math.min(1, Number.isFinite(v) ? v : 0));
  let padPrev = {},
    padClock = 0;
  let padAccess = true;
  function connectedPad() {
    if (!padAccess) return;
    try {
      return Array.from(navigator.getGamepads?.() ?? []).find(pad => pad?.connected && pad.index >= 0 && pad.index < 32);
    } catch (error) {
      if (!['SecurityError', 'NotAllowedError'].includes(error?.name)) throw error;
      // Embedded browsers can block gamepads even while touch input works.
      padAccess = false;
    }
  }
  function readPad(dt) {
    const connected = connectedPad();
    const found = connected ? [connected] : [];
    padClock += dt * 1000;
    pads.sample(
      found.map((p) => ({ index: p.index, id: p.id, mapping: p.mapping, buttons: [...p.buttons].slice(0, 64).map((b) => ({ pressed: !!b.pressed, value: unit(b.value, 0) })), axes: [...p.axes].slice(0, 16).map((v) => unit(v, -1)) })),
      padClock
    );
    const pad = pads.pads[0];
    if (!pad?.standard) { padPrev = {}; return null; }
    const b = (name) => pad.pressed(name);
    const now = { a: b('a'), b: b('b'), x: b('x'), y: b('y'), lb: b('l1'), rb: b('r1'), lt: pad.value('l2') > 0.3, rt: pad.value('r2') > 0.3, start: b('start'), r3: b('r3'), up: b('up'), down: b('down'), left: b('left'), right: b('right') };
    const { x: lx, y: ly } = pad.stick('left'),
      { x: rx, y: ry } = pad.stick('right');
    if (lx || ly || rx || ry || Object.values(now).some(Boolean)) state.lastDevice = 'pad';
    state.yaw -= rx * dt * 2.6 * (settings.sensitivity ?? 1);
    state.pitch = Math.max(-0.35, Math.min(0.75, state.pitch + ry * dt * 1.6));
    if (Math.hypot(rx, ry) > 0.55 && !now.rt) select(state.precise ? octant(rx, ry, state.direction)
      : Math.abs(rx) > Math.abs(ry) ? (rx > 0 ? 'R' : 'L') : ry < 0 ? 'O' : 'T');
    const pressed = (k) => now[k] && !padPrev[k];
    if (pressed('start')) onPause('pad');
    if (pressed('r3')) onLock();
    if (pressed('y')) state.once.art = true;
    if (pressed('right')) state.once.offArt = true;
    if (pressed('x')) state.once.kick = true;
    if (pressed('b')) state.once.step = true;
    if (pressed('lb')) state.once.skill0 = true;
    if (pressed('rb')) state.once.skill1 = true;
    if (pressed('a')) state.once.swap = true;
    if (pressed('up')) state.once.mount = true;
    if (pressed('down')) state.once.heal = true;
    if (pressed('left')) state.once.call = true;
    padPrev = now;
    return { move: [lx, ly], attack: now.rt, guard: now.lt, sprint: b('l3') };
  }

  /**
   * One tick's input for the fight. Foot movement follows the camera. Mounted reins keep the same
   * forward, brake and turn directions even when the view or target lock turns away from the horse.
   */
  function sample(dt, { threat = null, threatDirection = threat, aim = null, bow = false, mounted = false } = {}) {
    state.touch.mounted = mounted;
    state.touch.bow = bow;
    const pad = readPad(dt);
    let mx = (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0),
      my = (down.has('down') ? 1 : 0) - (down.has('up') ? 1 : 0);
    if (state.autorun && !my) my = -1;
    if (pad && (pad.move[0] || pad.move[1])) [mx, my] = pad.move;
    const touchMoving = Boolean(state.touch.move[0] || state.touch.move[1]);
    if (touchMoving) [mx, my] = state.touch.move;
    const l = Math.hypot(mx, my);
    if (l > 1) [mx, my] = [mx / l, my / l];
    // Camera space to world: forward is the way the camera looks.
    const fy = state.yaw;
    const fwd = [Math.sin(fy), Math.cos(fy)],
      right = [-Math.cos(fy), Math.sin(fy)];
    const move = [right[0] * mx - fwd[0] * my, right[1] * mx - fwd[1] * my];
    // Release and a new press can share a frame. Sample them in order with each gesture's locked line.
    // A new press arriving on the cancellation frame must survive for the next step.
    finishStroke();
    const gesture = canceledAttack ? null : meleeGestures.shift() ?? heldMouseAttack ?? heldTouchAttack ?? heldPadAttack;
    const meleeRelease = Boolean(!bow && gesture?.release);
    let attack = !canceledAttack && (state.attack || !!gesture?.pressed || !!pad?.attack || state.touch.attack || state.touch.tapAttack || !!state.padLine || !!heldPadAttack);
    // Continuous attack (B): a held button strikes again as each blow ends, instead of winding up a heavy one.
    if (state.combo && attack && !bow && !meleeRelease) {
      state.comboBeat = (state.comboBeat + dt) % 0.2;
      attack = state.comboBeat < 0.1;
    } else state.comboBeat = 0;
    const touchGuard = state.touch.guard || state.touch.tapGuard;
    const guard = state.guard || pressedGuardLine !== null || !!pad?.guard || touchGuard;
    const precise = state.precise;
    const classic = settings.control === 'classic' || (!precise && state.lastDevice === 'touch');
    // A swipe and a guard can share a sample. Read the defensive line before choosing the attack line.
    const guardDirection = precise && guard ?
      ((touchGuard && state.touch.guardDirection) || manualGuard || (settings.assist && threatDirection) ||
        (!state.guard && pressedGuardDirection) || state.direction) : (classic && state.precision && guard ? threatDirection : undefined);
    const guardLine = guardDirection ? baseLine(guardDirection) : touchGuard && attack ? ((classic || settings.assist) && threat ? threat : state.line) : undefined;
    let line = state.line;
    // Retain the attack and its direction when both edges arrive between ticks.
    if (attack && !state.attack && gesture?.pressed) line = gesture.line;
    else if (guard && !state.guard && pressedGuardLine) line = pressedGuardLine;
    if (classic && threat && guard) line = threat;
    if (state.padLine) line = state.padLine;
    else if (meleeRelease && !guard) line = gesture.line;
    else if (classic && attack && !state.attackWas && !meleeRelease) {
      // A swipe on the touch strike button names the line; otherwise the lines come in turn.
      if (state.touch.tapAttack && state.touch.strikeLine) line = state.line = state.touch.strikeLine;
      else {
        line = LINE_ORDER[state.classicIndex++ % 4];
        state.line = line;
      }
    }
    const direction = precise ? gesture?.direction ?? (guardDirection && !attack ? guardDirection : state.direction) : undefined;
    if (direction) line = baseLine(direction);
    else if (!classic && settings.assist && threat && guard) line = threat;
    state.attackWas = attack;
    const input = {
      move,
      face: state.yaw,
      reins: mounted ? { throttle: -my || 0, turn: -mx || 0 } : undefined,
      sprint: down.has('sprint') || !!pad?.sprint || mounted && touchMoving && my <= -0.92,
      attack,
      meleeRelease,
      meleeLine: meleeRelease ? gesture.line : undefined,
      meleeAim: meleeRelease && gesture.aimChanged ? gesture.line : undefined,
      meleeDown: meleeRelease && gesture.pressed,
      meleeUp: meleeRelease && gesture.released,
      meleeCancel: canceledAttack,
      manualCancel,
      direction,
      meleeDirection: precise && meleeRelease ? gesture.direction : undefined,
      guardDirection,
      // Passive tracking must not count as another timed input.
      assistedGuard: Boolean(precise && guard && settings.assist && !manualGuard && !state.touch.guardDirection),
      guard,
      guardLine,
      kick: state.once.kick,
      step: state.once.step,
      swap: state.once.swap,
      skill: state.once.skill0 ? 0 : state.once.skill1 ? 1 : -1,
      art: state.once.art,
      offArt: state.once.offArt,
      mount: state.once.mount,
      call: state.once.call,
      heal: state.once.heal,
      arm: state.arm,
      line,
      aim: aim ?? { yaw: state.yaw, pitch: -state.pitch * 0.6 + 0.05 }
    };
    // Presses last one tick; the fight sees them as pressed on that tick only.
    for (const k of Object.keys(state.once)) state.once[k] = false;
    state.arm = null;
    state.touch.tapAttack = state.touch.tapGuard = false;
    state.touch.strikeLine = null;
    if (gesture) gesture.pressed = gesture.released = gesture.aimChanged = false;
    pressedGuardDirection = pressedGuardLine = null;
    if (!state.touch.guard) state.touch.guardDirection = null;
    if (!state.guard) manualGuard = null;
    manualCancel = canceledAttack = false;
    return input;
  }

  return {
    state,
    sample,
    beginHeldTouchAttack(line) {
      if (state.touch.bow || state.combo || heldMouseAttack || heldTouchAttack || heldPadAttack) return false;
      select(line ?? (state.precise ? state.direction : LINE_ORDER[state.classicIndex++ % 4]));
      heldTouchAttack = startGesture(state.line, true);
      return true;
    },
    aimHeldTouchAttack(line) {
      if (heldTouchAttack) redirect(heldTouchAttack, line);
      else if (state.precise && state.combo) select(line);
    },
    endHeldTouchAttack(commit, manual = false) {
      const gesture = heldTouchAttack;
      if (!gesture) return;
      heldTouchAttack = null;
      if (commit) releaseGesture(gesture);
      else cancelGesture(gesture, manual);
    },
    /** Hold the mouse inside the page (on a click) while fighting. */
    capture(on) {
      armedClick = false;
      state.wantLock = !!on && typeof canvas.requestPointerLock === 'function';
      // Scene loading or resume may complete inside the preceding menu click.
      // Never start a native lock request there; the battle's next clear click does it.
      if (!state.wantLock) game.pointer.unlock();
    },
    hasPendingPress() {
      return Boolean(canceledAttack || meleeGestures.length || pressedGuardLine !== null ||
        state.arm !== null || state.once.skill0 || state.once.skill1 || state.once.step ||
        state.once.kick || state.once.art || state.once.offArt);
    },
    waitingForPointer() {
      if (!state.wantLock || game.pointer.locked) return false;
      // A standard pad can drive the fight even without a captured mouse.
      return connectedPad()?.mapping !== 'standard';
    },
    setYaw(y) {
      state.yaw = y;
    },
    // Scene resets discard old edges. Blur and pointer loss still signal cancellation.
    clear() { clearAllInput(); canceledAttack=false; },
    onClear(listener) { clearListeners.add(listener); return () => clearListeners.delete(listener); },
    dispose() {
      if (disposed) return;
      state.wantLock = false;
      clearAllInput();
      disposed = true;
      game.pointer.unlock();
      for (const release of releaseClaims) release();
      clearListeners.clear();
      canvas.removeEventListener('contextmenu', onContext);
      canvas.removeEventListener('wheel', onWheel);
      pads.dispose();
      removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mousedown', onDown);
      canvas.removeEventListener('click', onClick);
      removeEventListener('mouseup', onUp);
      document.removeEventListener('pointerlockchange', onLockChange);
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', onKey);
      removeEventListener('blur', onBlur);
    }
  };
}
