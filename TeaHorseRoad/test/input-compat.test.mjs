import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { createDriveInput } = await import('../src/play/input.mjs');
const { createEngine, Sprite } = await import('@egret/engine');
const { createActionControl } = await import('@egret/engine/ui');
const { createBrowserPointerInput } = await import('@egret/engine/web/pointer');

function browserWithNavigator(navigator = {}) {
  const eventTarget = new EventTarget();
  return replaceGlobals({
    navigator,
    addEventListener: eventTarget.addEventListener.bind(eventTarget),
    removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
  });
}

function replaceGlobals(values) {
  const keys = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { value, configurable: true }]));
  const previous = Object.fromEntries(Object.keys(keys).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.defineProperties(globalThis, keys);
  return () => {
    for (const key of Object.keys(keys)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  };
}

// Model the DOM boundary only. The vendored browser adapter, pointer router,
// display hit test and action control all run normally.
function touchBrowser() {
  class Style {
    fields = new Map();
    getPropertyValue(name) { return this.fields.get(name)?.value ?? ''; }
    getPropertyPriority(name) { return this.fields.get(name)?.priority ?? ''; }
    setProperty(name, value, priority) { this.fields.set(name, { value, priority }); }
    removeProperty(name) { this.fields.delete(name); }
  }
  class Node extends EventTarget {
    get ownerDocument() { return document; }
    get parentNode() { return document; }
    get nodeType() { return 1; }
    get isConnected() { return true; }
  }
  class Document extends Node {
    get defaultView() { return window; }
    get visibilityState() { return 'visible'; }
  }
  class Rect {
    get left() { return 0; }
    get top() { return 0; }
    get width() { return 100; }
    get height() { return 80; }
  }
  class Element extends Node {
    captures = new Set();
    getBoundingClientRect() { return new Rect(); }
    setPointerCapture(id) { this.captures.add(id); }
    hasPointerCapture(id) { return this.captures.has(id); }
    releasePointerCapture(id) { this.captures.delete(id); }
  }
  class HTMLElement extends Element {
    inline = new Style();
    get style() { return this.inline; }
  }
  class Canvas extends HTMLElement {
    get width() { return 100; }
  }
  class MouseEvent extends Event {
    get clientX() { return 20; }
    get clientY() { return 20; }
    get buttons() { return this.type === 'pointerup' ? 0 : 1; }
  }
  class PointerEvent extends MouseEvent {
    constructor(type, id) { super(type); this.id = id; }
    get pointerId() { return this.id; }
    get pointerType() { return 'touch'; }
    get pressure() { return 0.5; }
    get width() { return 2; }
    get height() { return 2; }
  }
  const window = new EventTarget();
  const document = new Document();
  const canvas = new Canvas();
  const computed = new Style();
  for (const property of ['transform', 'perspective', 'rotate', 'scale']) computed.setProperty(property, 'none');
  computed.setProperty('zoom', '1');
  computed.setProperty('object-fit', 'fill');
  for (const side of ['top', 'right', 'bottom', 'left']) {
    computed.setProperty(`padding-${side}`, '0px');
    computed.setProperty(`border-${side}-width`, '0px');
  }
  window.getComputedStyle = () => computed;
  const restore = replaceGlobals({
    window, document, Node, Document, DOMRectReadOnly: Rect, Element, HTMLElement, HTMLCanvasElement: Canvas,
    CSSStyleDeclaration: Style, MouseEvent, PointerEvent,
  });
  return { window, canvas, restore, emit: (target, type, id) => target.dispatchEvent(new PointerEvent(type, id)) };
}

test('a signed Safari touch presses and releases a canvas action with its original ID', async () => {
  const { window, canvas, restore, emit } = touchBrowser();
  const id = -1850474908;
  const pressed = [];
  let activations = 0;
  let engine, input, action;
  try {
    engine = await createEngine({ host: {
      surface: canvas,
      start() {}, stop() {}, async close() {},
      setTimeout(callback, ms) {
        const timer = setTimeout(callback, ms);
        return () => clearTimeout(timer);
      },
    } });
    const scope = engine.createScope();
    const face = scope.use(new Sprite());
    face.touchEnabled = true;
    face.hitArea = { x: 0, y: 0, width: 50, height: 50 };
    engine.stage.addChild(face);
    input = createBrowserPointerInput({ engine, scope, width: 100, height: 80 });
    action = createActionControl({ input, target: face, onActivate: () => ++activations, onPressChange: value => pressed.push(value) });

    emit(canvas, 'pointerdown', id);
    assert.deepEqual([...canvas.captures], [id], 'the browser adapter captures the original signed touch ID');
    assert.deepEqual(pressed, [true]);
    assert.equal(activations, 0);
    emit(window, 'pointerup', id);
    assert.deepEqual(pressed, [true, false]);
    assert.equal(activations, 1);
    assert.equal(canvas.captures.size, 0);
    assert.equal(input.contacts.length, 0);
  } finally {
    action?.dispose();
    input?.dispose();
    await engine?.dispose();
    restore();
  }
});

test('touch and keyboard driving work without the optional Gamepad API', () => {
  const restore = browserWithNavigator();
  let input;
  try {
    input = createDriveInput();
    Object.assign(input.touch, { steer: 0.4, throttle: 0.75, brake: 0.2 });
    let state = input.poll(1 / 60, 10);
    assert.equal(state.steer, 0.4);
    assert.equal(state.throttle, 0.75);
    assert.equal(state.brake, 0.2);
    assert.equal(state.usingPad, false);
    input.actions.press('Key:KeyH');
    assert.equal(input.pressed('horn'), true);
    input.endFrame();
    assert.equal(input.pressed('horn'), false);
    assert.doesNotThrow(() => input.rumble());
    assert.doesNotThrow(() => input.dispose());
    input = undefined;
  } finally {
    input?.dispose();
    restore();
  }
});

test('one pad read per frame, including denied and oversized samples, with no stuck throttle', () => {
  let reads = 0;
  const pad = { index: 0, id: 'wheel', mapping: 'standard', connected: true, buttons: [], axes: [0, -1] };
  const restore = browserWithNavigator({ getGamepads() {
    if (++reads === 3) throw new DOMException('Denied', 'SecurityError');
    return [pad];
  } });
  let input;
  try {
    input = createDriveInput();
    assert.equal(input.poll(.016, 1).throttle, 1);
    pad.axes = Array(18).fill(0);
    assert.equal(input.poll(.016, 2).throttle, 0);
    input.touch.throttle = .6;
    assert.equal(input.poll(.016, 3).throttle, .6);
    pad.axes = [0, -1];
    assert.equal(input.poll(.016, 4).throttle, 1);
    assert.equal(reads, 4);
  } finally {
    input?.dispose();
    restore();
  }
});

test('a browser with a Gamepad API still polls native pads', () => {
  let reads = 0;
  const restore = browserWithNavigator({ getGamepads() { ++reads; return []; } });
  let input;
  try {
    input = createDriveInput();
    assert.ok(input.pads);
    assert.equal(input.poll(1 / 60, 20).usingPad, false);
    assert.ok(reads > 0);
  } finally {
    input?.dispose();
    restore();
  }
});
