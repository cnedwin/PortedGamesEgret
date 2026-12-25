import { createGamepadInput } from '@egret/engine/input/gamepad';

// The native UI owns each contact. Send intent, including quick taps, to
// the physics step so a slow display does not also change wheel response.
const KEYS = {
  throttle: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  drift: ['Space', 'ShiftRight'], item: ['KeyE', 'KeyX', 'ShiftLeft'], lookBack: ['KeyC'],
};
const COMMANDS = {
  Escape: 'menu', KeyP: 'menu', Enter: 'confirm', NumpadEnter: 'confirm', KeyM: 'mute',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down', Backspace: 'back',
};
const PAD_COMMANDS = { 9: 'menu', 0: 'confirm', 1: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const DRIVE_TOUCH = new Set(['left', 'right', 'drift', 'item', 'brake']);

export function createInput({ browser = globalThis, page = globalThis.document, devices = globalThis.navigator } = {}) {
  const down = new Set(), touches = new Set(), pending = new Set();
  const input = { onCommand: undefined, onClearTouch: undefined, touch: false };
  let lastDevice = 'keyboard';
  input.device = () => input.touch ? 'touch' : lastDevice;
  let rumblePad, touchEnabled = false, stamp = 0, pressId = 0, padBlocked = false;
  const controls = {
    throttle: 0, brake: 0, steer: 0, drift: false, item: false, lookBack: false,
    itemPress: 0, driftPress: 0,
  };
  const held = name => KEYS[name].some(code => down.has(code));
  const touchHeld = name => touches.has(name) || pending.has(name);

  // The engine supplies standard button edge detection for menus; raw analog values
  // below preserve the original driving curve and trigger behavior.
  const gamepad = createGamepadInput({
    onButton(event) {
      const command = PAD_COMMANDS[event.index];
      if (event.pressed && command) input.onCommand?.(command, { source: 'gamepad', event });
    },
  });
  input.gamepad = gamepad;
  input.rumble = (strength, seconds) => {
    rumblePad?.vibrationActuator
      ?.playEffect?.('dual-rumble', { duration: seconds * 1000, strongMagnitude: strength, weakMagnitude: strength * 0.6 })
      ?.catch?.(() => {});
  };
  input.setTouchControl = (name, pressed, detail) => {
    if (!DRIVE_TOUCH.has(name)) return;
    if (pressed && touchEnabled) {
      input.touch = true;
      if (!touches.has(name)) pending.add(name);
      touches.add(name);
    } else {
      touches.delete(name);
      // Preserve a normal tap made entirely between render frames. A lost
      // contact, canceled gesture or pause must never generate that pulse.
      if (detail?.kind !== 'end') pending.delete(name);
    }
  };
  function clearTouch() {
    touches.clear();
    pending.clear();
    controls.itemPress = controls.driftPress = 0;
    input.onClearTouch?.();
  }
  input.setTouchEnabled = enabled => {
    const was = touchEnabled;
    touchEnabled = Boolean(enabled);
    if (was && !touchEnabled) clearTouch();
  };
  input.clearTouch = clearTouch;
  const keyDown = event => {
    if (event.target?.tagName === 'INPUT') return;
    if (event.repeat) return;
    // Keyboard taps can fall entirely between two display frames too.
    if (touchEnabled) {
      for (const name of ['item', 'drift']) {
        if (KEYS[name].includes(event.code) && !held(name)) pending.add(name);
      }
      if (Object.values(KEYS).some(keys => keys.includes(event.code))) lastDevice = 'keyboard';
    }
    down.add(event.code);
    if (touchEnabled && !touches.size && (held('throttle') || held('brake') || held('left') || held('right') || held('item') || held('drift')))
      input.touch = false;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      // The native keyboard may already have consumed the command.
      // Keep its defaultPrevented state available to the menu dispatcher.
      const taken = event.defaultPrevented;
      event.preventDefault();
      const command = COMMANDS[event.code];
      if (command) input.onCommand?.(command, { source: 'keyboard', event, taken });
    } else {
      const command = COMMANDS[event.code];
      if (command) input.onCommand?.(command, { source: 'keyboard', event, taken: event.defaultPrevented });
    }
  };
  const keyUp = event => down.delete(event.code);
  const clear = () => {
    down.clear();
    clearTouch();
    gamepad.release();
  };
  const visibility = () => { if (page?.hidden) clear(); };
  browser.addEventListener('keydown', keyDown);
  browser.addEventListener('keyup', keyUp);
  browser.addEventListener('blur', clear);
  page?.addEventListener('visibilitychange', visibility);
  input.dispose = () => {
    clear();
    browser.removeEventListener('keydown', keyDown);
    browser.removeEventListener('keyup', keyUp);
    browser.removeEventListener('blur', clear);
    page?.removeEventListener('visibilitychange', visibility);
    gamepad.dispose();
  };

  input.poll = dt => {
    controls.steer = Number(held('right') || touchHeld('right')) - Number(held('left') || touchHeld('left'));
    const touchBrake = touchHeld('brake');
    controls.throttle = held('throttle') ? 1 : 0;
    controls.brake = held('brake') || touchBrake ? 1 : 0;
    controls.drift = held('drift') || touchHeld('drift');
    controls.item = held('item') || touchHeld('item');
    controls.lookBack = held('lookBack');

    let pad;
    if (!padBlocked) {
      try {
        pad = Array.from(devices?.getGamepads?.() ?? []).find(candidate => candidate?.connected &&
          (candidate.index == null || (Number.isInteger(candidate.index) && candidate.index >= 0 && candidate.index < 32)));
      } catch (error) {
        if (error?.name !== 'SecurityError' && error?.name !== 'NotAllowedError') throw error;
        padBlocked = true;
      }
    }
    if (pad) {
      const button = index => pad.buttons[index]?.value ?? 0,
        stick = Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0;
      if (stick) controls.steer = stick;
      controls.throttle = Math.max(controls.throttle, button(0), button(7));
      controls.brake = Math.max(controls.brake, button(1), button(6));
      controls.drift ||= button(5) > 0.5 || button(2) > 0.5;
      controls.item ||= button(4) > 0.5 || button(3) > 0.5;
      controls.lookBack ||= button(10) > 0.5 || button(11) > 0.5;
      if (touchEnabled && !touches.size && (stick || button(0) || button(1) || button(2) || button(3) || button(4) || button(5) || button(6) || button(7))) {
        input.touch = false;
        lastDevice = 'gamepad';
      }
    }
    if (touchEnabled && input.touch && !controls.brake) controls.throttle = 1;
    // On a long display frame a release and the next press may both
    // arrive between polls. Distinguish a fresh tap from a continued hold.
    if (pending.has('item')) controls.itemPress = ++pressId;
    if (pending.has('drift')) controls.driftPress = ++pressId;
    pending.clear();
    stamp += Math.max(dt, 0) * 1000;
    gamepad.sample(pad ? [{
      index: pad.index ?? 0, id: pad.id ?? '', mapping: pad.mapping ?? 'standard',
      // Only the standard buttons and steering axis feed race and menu controls.
      buttons: pad.buttons.slice(0, 16).map(button => ({
        value: Number.isFinite(button.value) ? Math.min(1, Math.max(0, button.value)) : 0,
        pressed: button.value > 0.5
      })),
      axes: [Number.isFinite(pad.axes[0]) ? Math.max(-1, Math.min(1, pad.axes[0])) : 0],
    }] : [], stamp);
    rumblePad = pad;
    return controls;
  };
  input.heldTouches = () => [...touches];
  return input;
}
