// An orbit camera controlled on the existing World3D overlay. The paused world and its
// lights stay with the host. Hiding the controls leaves no border or watermark on the shot.
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { createActionControl, createControlKeys } from '@egret/engine/ui';
import { CONTROL, INK, PAPER, SAFFRON, SANS, controlScale, createScreenKit } from './kit.mjs';
import { glyph } from './engraving.mjs';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const distanceAt = zoom => 24 - zoom * 0.17;
const direction = { KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
const spread = (a, b) => Math.max(12, Math.hypot(a.globalX - b.globalX, a.globalY - b.globalY));

export async function postcard(ui, { onDone, dusk = 0.2 }) {
  const { game, sound, semantics, english } = ui;
  const { pointer, keyboard } = game, scope = game.engine.createScope();
  const root = game.stage.addChild(scope.use(new DisplayObjectContainer())),
    scene = root.addChild(scope.use(new Sprite())),
    controls = root.addChild(scope.use(new DisplayObjectContainer())),
    reveal = root.addChild(scope.use(new Sprite()));
  scene.touchEnabled = reveal.touchEnabled = true;
  reveal.visible = false;

  const target = { yaw: -0.72, pitch: 0.22, distance: distanceAt(68), dusk: clamp(dusk, 0, 1) },
    shot = { ...target };
  const contacts = new Map(), held = new Set();
  let closed = false, leaving = false, lastFocus, pinchSpan = 0;
  const kit = createScreenKit(game, scope, { semantics, sound, prefix: 'postcard', semanticParent: 'postcard-tools' });
  const own = dispose => kit.own({ dispose });
  const bounds = () => ({ ...game.screen.safe });
  kit.own(semantics.add({ id: 'postcard-mode', role: 'dialog',
    describe: () => ({ name: english ? 'Photo mode' : '山路摄影 Photo mode', modal: true, bounds: bounds() }) }));
  kit.own(semantics.add({ id: 'postcard-tools', parent: 'postcard-mode', role: 'group',
    describe: () => ({ hidden: !controls.visible, bounds: bounds() }) }));

  // Use a separate transparent action only while composing a clean screenshot.
  // It owns keyboard/assistive activation too, so no hidden button can end the session.
  const restore = kit.own(createActionControl({
    input: pointer, target: reveal, activation: 'tap', onActivate: () => setClean(false)
  }));
  restore.setEnabled(false);
  if (keyboard) {
    kit.own(keyboard.registerTarget({ id: 'postcard-restore', target: reveal }));
    kit.own(createControlKeys({ keyboard, target: reveal, kind: 'action', control: restore }));
  }
  kit.own(semantics.add({ id: 'postcard-restore', parent: 'postcard-mode', role: 'button',
    describe: () => ({ hidden: !reveal.visible, name: english ? 'Show controls' : '恢复界面 Show controls', bounds: bounds() }),
    onActivate: () => setClean(false), onFocus: () => keyboard?.focus('postcard-restore', { visible: true })
  }));

  const head = controls.addChild(scope.use(new DisplayObjectContainer())),
    bar = head.addChild(scope.use(new Sprite())).graphics;
  bar.smoothing = 0.7;
  bar.beginFill(INK, 0.84).drawRoundRect(0, 0, 204, 64, 12).endFill();
  glyph(bar, 'view', 32, 32, SAFFRON, 1.1);
  await kit.label(head, english ? 'Photo mode' : '山路摄影', { x: 62, y: 7, size: 23, color: PAPER, weight: 700 });
  await kit.label(head, 'P O S T C A R D', { x: 62, y: 38, size: 14, color: SAFFRON, family: SANS });
  const hide = await kit.button({ container: controls, x: 0, y: 0, width: 122,
    text: english ? 'Hide' : '净屏', sub: english ? '' : 'Hide', name: english ? 'Hide' : '净屏 Hide', onActivate: () => setClean(true) });
  const back = await kit.button({ container: controls, x: 0, y: 0, width: 122,
    text: english ? 'Back' : '返回', sub: english ? '' : 'Back', name: english ? 'Back' : '返回 Back', onActivate: () => {
      if (closed || leaving) return;
      leaving = true;
      contacts.clear();
      held.clear();
      void onDone();
    }
  });

  const railWidth = 312;
  async function rail(zh, en, value, onChange) {
    const holder = controls.addChild(scope.use(new DisplayObjectContainer()));
    holder.addChild(scope.use(new Sprite())).graphics.beginFill(INK, 0.85).drawRoundRect(0, 0, railWidth, CONTROL, 12).endFill();
    if (!english) await kit.label(holder, en, { x: 17, y: 40, size: 14, family: SANS, color: SAFFRON });
    const axis = await kit.slider({ container: holder, x: 92, y: CONTROL / 2, length: 194, text: english ? en : zh, value, onChange });
    axis.caption.display.x = -75;
    axis.caption.display.y = 12 - CONTROL / 2;
    return { holder, control: axis.control };
  }
  const zoom = await rail('变焦', 'Zoom', 68, v => { target.distance = distanceAt(v); });
  const sun = await rail('光影', 'Dusk', Math.round(target.dusk * 100), v => { target.dusk = v / 100; });
  const hint = controls.addChild(scope.use(new DisplayObjectContainer())),
    wash = hint.addChild(scope.use(new Sprite())).graphics;
  const note = await kit.label(hint, english ? 'Drag to orbit. Pinch to zoom. Hide controls, then tap to restore.' : '拖动环绕升降，双指变焦。净屏后用系统截图，轻点画面恢复。', {
    x: 16, y: 6, size: 17, color: PAPER, family: SANS
  });
  wash.beginFill(INK, 0.79).drawRoundRect(0, 0, note.display.width + 32, 34, 8).endFill();

  function setClean(clean) {
    if (closed || leaving || clean === reveal.visible) return;
    contacts.clear();
    held.clear();
    controls.visible = !clean;
    reveal.visible = clean;
    restore.setEnabled(clean);
    zoom.control.setEnabled(!clean);
    sun.control.setEnabled(!clean);
    if (clean) keyboard?.focus('postcard-restore', { visible: false });
    else hide.focus();
    semantics.publish();
  }

  // A contact belongs to the gesture only if it began on the scene. Sliders and buttons retain
  // their own contacts. Releasing either finger after a pinch resumes from the remaining finger.
  const listen = (node, type, fn) => own(node.on(type, fn));
  listen(scene, pointer.events.begin, ({ payload }) => {
    if (contacts.size >= 2) return;
    if (contacts.size === 1) {
      // Anchor each pinch to its start. Successive sub-step moves would otherwise be
      // rounded away by the slider and a slow pinch would appear to have no effect.
      pinchSpan = target.distance * spread(contacts.values().next().value, payload);
    }
    contacts.set(payload.session, payload);
  });
  listen(scene, pointer.events.move, ({ payload }) => {
    const previous = contacts.get(payload.session);
    if (!previous) return;
    if (contacts.size === 1) {
      const { width, height } = game.screen.safe;
      target.yaw -= (payload.globalX - previous.globalX) / width * Math.PI * 2;
      target.pitch = clamp(target.pitch + (payload.globalY - previous.globalY) / height * 1.12, 0.04, 0.78);
    } else {
      const [first, second] = contacts.values(), other = first === previous ? second : first;
      const next = pinchSpan / spread(payload, other);
      zoom.control.setValue((24 - next) / 0.17);
    }
    contacts.set(payload.session, payload);
  });
  own(pointer.observe(({ kind, contact }) => {
    if (kind === 'end' || kind === 'cancel') contacts.delete(contact.session);
  }));
  if (keyboard) {
    listen(root, keyboard.events.keyDown, event => {
      const { code, altKey, ctrlKey, metaKey } = event.payload;
      if (controls.visible && Object.hasOwn(direction, code) && !altKey && !ctrlKey && !metaKey) {
        held.add(code);
        event.preventDefault();
      }
    });
    listen(root, keyboard.events.keyUp, ({ payload }) => held.delete(payload.code));
    listen(root, keyboard.events.cancel, () => held.clear());
  }

  kit.onScreenChange(({ safe, width, height, scale }) => {
    contacts.clear();
    held.clear();
    scene.hitArea = { x: 0, y: 0, width, height };
    reveal.hitArea = { ...safe };
    reveal.graphics.clear().beginFill(INK, 0).drawRect(safe.x, safe.y, safe.width, safe.height).endFill();
    const f = controlScale(game.screen), margin = 12 / scale,
      left = safe.x + margin, right = safe.x + safe.width - margin, top = safe.y + margin,
      bottom = safe.y + safe.height - margin, mid = (left + right) / 2, free = (right - left) / f;
    const place = (node, x, y, size = f) => {
      node.x = x;
      node.y = y;
      node.scaleX = node.scaleY = size;
    };
    head.visible = free >= 480;
    place(head, left, top + 3 * f);
    place(hide.root, right - 257 * f, top);
    place(back.root, right - 122 * f, top);
    const stacked = free < railWidth * 2 + 14, railX = mid - railWidth * 0.5 * f;
    place(zoom.holder, stacked ? railX : mid - (railWidth + 7) * f, bottom - (stacked ? 149 : 70) * f);
    place(sun.holder, stacked ? railX : mid + 7 * f, bottom - 70 * f);
    const hintWidth = note.display.width + 32, fit = Math.min(f, (right - left) / hintWidth);
    place(hint, mid - hintWidth * fit / 2, zoom.holder.y - 42 * fit, fit);
  });
  back.focus();
  semantics.publish();

  return {
    get shot() { return shot; },
    update(dt) {
      if (closed || leaving) return;
      const focus = keyboard?.getSnapshot(), id = focus?.focusVisible ? focus.focusedId : '';
      if (id !== lastFocus) {
        lastFocus = id;
        kit.repaint();
      }
      for (const key of held) {
        const [x, y] = direction[key];
        target.yaw += x * dt * 1.8;
        target.pitch = clamp(target.pitch + y * dt * 0.65, 0.04, 0.78);
      }
      const response = 1 - Math.exp(-20 * dt);
      for (const key of ['yaw', 'pitch', 'distance', 'dusk']) {
        const diff = target[key] - shot[key];
        shot[key] = Math.abs(diff) < 0.0001 ? target[key] : shot[key] + diff * response;
      }
    },
    dispose() {
      if (closed) return;
      closed = true;
      contacts.clear();
      held.clear();
      kit.dispose();
      scope.dispose();
      semantics.publish();
    }
  };
}
