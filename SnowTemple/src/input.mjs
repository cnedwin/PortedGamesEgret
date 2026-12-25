// Hands: keyboard and mouse, or a thumb-stick and buttons on glass. Whatever is used ends up as the
// same small record the rules read each tick.
import { createInputActions } from '@egret/engine/kit';
import { quiet } from './rules/game.mjs';

export const DEEDS = ['attack', 'guard', 'stars', 'rain', 'dodge', 'glide', 'drink'];
export const DEFAULT_KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Mouse0', guard: 'Mouse2', stars: 'KeyF', rain: 'KeyQ', dodge: 'Space', glide: 'ShiftLeft', drink: 'KeyE', bag: 'KeyB' };
const HELD = new Set(['up', 'down', 'left', 'right', 'guard', 'glide']);
// A tap sustains the same input as a brief hold, including ticks before release.
const SNOW_STEP_TICKS = 12; // 0.2 s at the fixed 60 Hz gameplay rate
const BUTTON_MASK = [1, 4, 2, 8, 16, 32];
const desktopPointer = ({ pointerType }) => pointerType === 'mouse' || pointerType === 'pen';

/** How a key is written on screen. */
export function keyName(code) {
  const names = { Mouse0: '左键', Mouse1: '中键', Mouse2: '右键', Space: '空格', ShiftLeft: 'Shift', ShiftRight: '右Shift', Enter: '回车', ControlLeft: 'Ctrl', AltLeft: 'Alt', Tab: 'Tab', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  if (names[code]) return names[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return '小键盘' + code.slice(6);
  return code;
}

// Keep saved mouse bindings usable, but avoid asking players to chord two
// mouse buttons (a browser gesture). Explicit player bindings take priority.
export function playKey(keys, name) {
  return name === 'guard' && keys.guard === 'Mouse2' && !Object.values(keys).includes('KeyR') ? 'KeyR' : keys[name];
}

export function createInput(keys, { focusWorld = () => {}, hoverPoint = () => null } = {}) {
  const occupied = new Set(Object.values(keys));
  for (const name of Object.keys(DEFAULT_KEYS)) {
    if (keys[name] !== 'Tab') continue;
    const fallback = DEFAULT_KEYS[name];
    keys[name] = occupied.has(fallback) ? Object.values(DEFAULT_KEYS).find(code => !occupied.has(code)) : fallback;
    occupied.add(keys[name]);
  }

  const buttons = new Map(), taps = new Set();
  const pointer = { x: .5, y: .5, seen: false };
  const stick = { x: 0, z: 0 };
  let snowStep = null;
  const listeners = { bag: () => {}, any: () => false, reset: () => {} };
  let enabled = true, asking = null, lastPoint = -Infinity;

  const codes = Object.keys(DEFAULT_KEYS);
  const arrows = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
  const bindingOf = code => !code ? null : code.startsWith('Mouse') ? 'Mouse:' + code.slice(5) : 'Key:' + code;
  const shortcuts = ['F3', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'];
  function layout() {
    const assigned = new Set();
    const entries = codes.map(name => {
      const physical = [];
      const code = keys[name];
      if (code && code !== 'Tab' && !assigned.has(code)) {
        physical.push(bindingOf(code));
        assigned.add(code);
      }
      const alias = playKey(keys, name);
      if (alias && alias !== code) physical.push(bindingOf(alias));
      if (arrows[name] && !Object.values(keys).includes(arrows[name])) physical.push(bindingOf(arrows[name]));
      return [name, { bindings: [...physical, 'Touch:' + name] }];
    });
    entries.push(['shortcut', { bindings: shortcuts.filter(code => !assigned.has(code)).map(bindingOf) }]);
    return Object.fromEntries(entries);
  }
  const actions = createInputActions(layout());
  const unsubscribe = actions.subscribe((action, down) => {
    if (enabled && down && action !== 'shortcut') {
      taps.add(action);
      if (action === 'bag') listeners.bag();
    }
  });

  function capture(code) {
    if (!asking) return false;
    const { commit, cancel } = asking;
    asking = null;
    if (code === 'Tab' || code === 'Escape') cancel?.(code);
    else commit(code);
    return true;
  }
  function reset() {
    snowStep = null;
    buttons.clear();
    actions.releaseAll();
    actions.endFrame();
    taps.clear();
    stick.x = stick.z = 0;
    pointer.seen = false;
    lastPoint = -Infinity;
    const interrupted = asking;
    asking = null;
    interrupted?.cancel?.('InputReset');
    listeners.reset();
  }
  function applySnowStep(input, hero) {
    const press = snowStep;
    if (!press) return;
    if (hero.stamina <= 1 || (!press.held && (!press.released || !press.remaining))) {
      snowStep = null;
      return;
    }
    // Never turn an interrupted tap into a delayed dash or a direction for another move.
    if (input.guard || input.attack || input.dodge || input.stars || input.drink || input.rain ||
        hero.freeze > 0 || hero.queued ||
        (hero.state !== 'free' && hero.state !== 'glide' && hero.state !== 'guard')) {
      press.remaining = 0;
      return;
    }
    if (press.remaining) press.remaining--;
    if (Math.hypot(input.mx, input.mz) > 1e-3) {
      press.steered = true;
    } else if (press.steered) {
      // Centring the stick ends the tap. A later push must not spend it again.
      press.remaining = 0;
      return;
    } else {
      input.mx = Math.sin(hero.face);
      input.mz = Math.cos(hero.face);
    }
    input.glide = true;
  }
  function aim(point) {
    if (!point) return;
    const now = point.timestamp ?? lastPoint;
    if (now < lastPoint) return;
    lastPoint = now;
    pointer.x = point.globalX;
    pointer.y = point.globalY;
    pointer.seen = true;
  }
  function updateButtons(session, next, cancelled) {
    const previous = buttons.get(session) ?? 0;
    if (next) buttons.set(session, next);
    else buttons.delete(session);
    for (const [button, mask] of BUTTON_MASK.entries()) {
      const binding = 'Mouse:' + button;
      if ((previous & mask) && !(next & mask) && ![...buttons.values()].some(value => value & mask)) {
        actions.release(binding);
        if (cancelled) {
          const action = codes.find(name => actions.bindingsOf(name).includes(binding));
          if (action && !actions.pressed(action)) taps.delete(action);
        }
      }
      if ((next & mask) && !(previous & mask)) actions.press(binding);
    }
  }
  function rebindPointer({ kind, contact }) {
    if (kind !== 'begin' || !desktopPointer(contact.session) || !asking) return false;
    const button = BUTTON_MASK.findIndex(mask => contact.buttons & mask);
    return button >= 0 && capture('Mouse' + button);
  }

  return {
    keys,
    get pointer() { aim(hoverPoint()); return pointer; },
    keyboard: {
      ...actions,
      press(binding) {
        const code = binding.slice(4);
        if (!binding.startsWith('Key:') || capture(code) || listeners.any(code)) return;
        if (enabled && code !== 'Tab') actions.press(binding);
      },
      releaseAll: reset
    },
    contact(event) {
      const { kind, contact: p } = event, session = p.session;
      if (!desktopPointer(session) || kind === 'tap' || rebindPointer(event)) return;
      if (kind === 'begin') focusWorld();
      if (kind !== 'cancel') aim(p);
      if (enabled) updateButtons(session, ['end', 'cancel'].includes(kind) ? 0 : p.buttons, kind === 'cancel');
    },
    rebindPointer,
    syncBindings() { actions.loadBindings({ version: 1, actions: layout() }); },
    reset,
    dispose() { unsubscribe(); reset(); },
    setEnabled(on) {
      enabled = on;
      reset();
    },
    get asking() { return !!asking; },
    on: (name, call) => (listeners[name] = call),
    ask: (commit, cancel) => (asking = commit ? { commit, cancel } : null),
    setStick(x, z) {
      if (!enabled) return;
      stick.x = x;
      stick.z = z;
    },
    hold(action, on) {
      if (!enabled) return;
      if (action === 'glide') {
        if (on) snowStep = { held: true, released: false, remaining: SNOW_STEP_TICKS, steered: false };
        else if (snowStep) snowStep.held = false;
      }
      if (on) actions.press('Touch:' + action);
      else actions.release('Touch:' + action);
    },
    // Egret drops the pressed state on both end and cancel, but only activates on end.
    finishSnowStep() { if (snowStep && !snowStep.held) snowStep.released = true; },
    cancelSnowStep() { snowStep = null; },
    sample(hero, target) {
      const input = quiet();
      input.mx = Number(actions.pressed('right')) - Number(actions.pressed('left')) + stick.x;
      input.mz = Number(actions.pressed('down')) - Number(actions.pressed('up')) + stick.z;
      for (const action of DEEDS) input[action] = HELD.has(action) ? actions.pressed(action) : taps.has(action);
      applySnowStep(input, hero);
      if (target && pointer.seen) {
        input.ax = target[0] - hero.x;
        input.az = target[1] - hero.z;
      } else {
        input.ax = input.mx;
        input.az = input.mz;
      }
      input.charge = actions.pressed('attack');
      taps.clear();
      actions.endFrame();
      return input;
    }
  };
}

/** A control belongs to one pointer until it ends or the whole input is reset. */
export function createPointerOwner() {
  let id = null;
  return {
    claim(next) { if (id !== null) return false; id = next; return true; },
    owns(next) { return id !== null && id === next; },
    release(next) { if (id !== next || id === null) return false; id = null; return true; },
    reset() { id = null; }
  };
}
