// The brass, enamel and sapphire controls of the airborne foundry.
import { seal } from './emblems.mjs';

import { DisplayObjectContainer, Sprite } from '@egret/engine';
import {
  createActionControl,
  createControlKeys,
  createRangeControl,
  createSelectionGroup,
  createToggleControl
} from '@egret/engine/ui';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';

export const INK = 0x0a101d;
export const SLATE = 0x18253d;
export const GOLD = 0xffd16b;
export const CYAN = 0x60f1ff;
export const ORANGE = 0xff5e26;
export const PURPLE = 0xb94cff;
export const PAPER = 0xf6f8ff;

export const SANS = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei UI", "Segoe UI", system-ui, sans-serif';
export const FONT = SANS;

const stops = (...pairs) => pairs.map(([offset, color, alpha = 1]) => ({ offset, color, alpha }));
let serial = 0;

export function createScreenKit(game, scope, {
  semantics,
  sound,
  parent = game.stage,
  prefix = 'ui',
  semanticParent,
  locale = 'zh'
} = {}) {
  const keyboard = game.keyboard;
  const input = game.pointer;
  const owned = [];
  const painters = [];
  const own = (thing) => (owned.push(thing), thing);
  const focusId = () => keyboard?.getSnapshot().focusedId;
  const focusShown = () => keyboard?.getSnapshot().focusVisible;

  async function label(container, text, {
    x = 0,
    y = 0,
    size = 20,
    color = PAPER,
    family = SANS,
    weight = 700,
    align = 'left',
    width,
    maxWidth = width
  } = {}) {
    const made = await game.createAtlasLabel({
      text,
      fontSize: size,
      color,
      fontFamily: family,
      fontWeight: weight,
      locale
    });
    own({
      dispose: () => {
        made.display.parent?.removeChild(made.display);
        made.dispose();
      }
    });
    container.addChild(made.display);
    const place = () => {
      // The font can finish loading after navigation or a screen rotation.
      if (made.display.isDisposed) return;
      made.display.scaleX = 1;
      const natural = made.bounds.width;
      const w = Math.min(natural, maxWidth ?? natural);
      if (natural > w) made.display.scaleX = w / natural;
      made.display.x = align === 'center' ? x + ((width ?? 0) - w) / 2 : align === 'right' ? x - w : x;
      made.display.y = y;
    };
    await made.ready;
    place();
    return {
      display: made.display,
      async set(words) {
        if (made.display.isDisposed || made.text === words) return;
        made.text = words;
        await made.ready;
        place();
      }
    };
  }

  function stop(id, target, kind, control, extra = {}) {
    if (!keyboard) return { keys: { pressed: false }, id };
    const registration = own(keyboard.registerTarget({ id, target }));
    const keys = own(createControlKeys({ keyboard, target, kind, control, ...extra }));
    return { keys, id, registration };
  }

  async function button({
    x,
    y,
    width = 180,
    height = 52,
    text,
    sub,
    onActivate,
    onPressChange,
    subSize = 14,
    name = text,
    primary = false,
    accent = null,
    emblem,
    mod,
    active = false,
    container = parent,
    small = false,
    fontSize = small ? 17 : 21,
    disabledAlpha = 0.42
  }) {
    const id = `${prefix}-button-${++serial}`;
    const root = container.addChild(scope.use(new DisplayObjectContainer()));
    const ring = root.addChild(scope.use(new Sprite()));
    const face = root.addChild(scope.use(new Sprite()));
    own({ remove: () => root.parent?.removeChild(root) });
    root.x = x;
    root.y = y;
    face.touchEnabled = true;
    face.hitArea = { x: 0, y: 0, width, height };

    const left = emblem ? (width < 300 ? 55 : 86) : 0;
    const right = emblem ? (width < 300 ? 9 : 45) : 0;
    const wordsY = mod ? height - fontSize * 1.24 - 6 : sub ? (height - fontSize * 1.25 - (emblem ? 22 : 17)) / 2 : (height - fontSize * 1.25) / 2;
    const subY = mod ? 6 : sub ? wordsY + fontSize * 1.25 + (emblem ? 3 : 0) : 0;
    const format = { x: left, align: emblem ? 'left' : 'center', width: width - left - right, maxWidth: width - left - right - 8 };
    const words = await label(root, text, {
      ...format, y: wordsY, size: fontSize, color: primary ? 0x471f24 : PAPER, weight: 900
    });
    const under = sub ? await label(root, sub, {
      ...format, x: mod ? width * 0.41 : left, width: mod ? width * 0.55 : format.width,
      maxWidth: mod ? width * 0.5 : format.maxWidth,
      y: subY, size: emblem ? 16 : subSize, color: primary ? 0x772f23 : 0xc6dcf9, weight: 700
    }) : null;

    const state = { enabled: true, active };
    const action = own(
      createActionControl({
        input,
        target: face,
        onActivate: () => {
          sound?.play('tap');
          void onActivate?.();
        },
        onPressChange: pressed => { paint(); onPressChange?.(pressed); }
      })
    );
    const keyed = stop(id, face, 'action', action, { onPressChange: () => paint() });

    function paint() {
      const pressed = action.pressed || keyed.keys.pressed;
      const g = face.graphics;
      const focused = focusShown() && focusId() === id;
      g.clear();

      const dy = pressed ? 3 : 0;
      const radius = emblem ? 24 : 12;
      const [top, bottom, rim] = primary ? [0xffe991, 0xff9433, 0xfff4af]
        : state.active ? [0x147f98, 0x0d496f, CYAN]
        : accent === 'boss' ? [0x883753, 0x451d3e, 0xff926c]
        : accent === 'pow' ? [0x692f7e, 0x352451, 0xbd81f7]
        : [0x34436c, 0x182043, 0x84a4d7];
      g.beginFill(0x140f27, 0.94).drawRoundRect(-1, 3, width + 2, height + 2, radius, radius).endFill();
      g.lineStyle(2.4, 0x1b1833, 1)
        .beginLinearGradientFill(0, dy, 0, dy + height, stops([0, top], [1, bottom]))
        .drawRoundRect(0, dy, width, height, radius, radius).endFill().lineStyle(0);
      g.lineStyle(primary || state.active ? 2.8 : 1.4, rim, primary || state.active ? 1 : 0.74)
        .drawRoundRect(3, dy + 3, width - 6, height - 6, radius - 3, radius - 3).lineStyle(0);
      if (mod) {
        const color = mod === 'heal' ? 0x65f6ae : mod === 'pow' ? 0xffaaff
          : mod === 'shield' || mod === 'blink' ? CYAN : GOLD;
        seal(g, mod, sub ? width * 0.27 : width / 2, dy + (height > 70 ? 21 : 16), height > 70 ? 0.62 : 0.46, color, INK);
      }
      if (emblem) {
        const cy = height / 2 + dy;
        const cx = left / 2 + 1;
        const r = width < 300 ? 19 : 27;
        const ink = primary ? 0x742d26 : 0x181c3d;
        const mark = primary ? 0xffe594 : accent === 'boss' ? 0xff9f78 : 0x83f4fa;
        g.lineStyle(2, mark, 0.85).beginFill(ink).drawCircle(cx, cy, r).endFill().lineStyle(0);
        seal(g, emblem, cx, cy, r * 0.035, mark, ink);
        if (width >= 300) {
          g.lineStyle(4, primary ? ink : GOLD, 0.92).moveTo(width-31, cy-10)
            .lineTo(width-21, cy).lineTo(width-31, cy+10).lineStyle(0);
        }
      }
      ring.graphics.clear();
      if (focused) ring.graphics.lineStyle(3.5, CYAN, 1).drawRoundRect(-4,-4,width+8,height+10,radius,radius).lineStyle(0);
      root.alpha = state.enabled ? 1 : disabledAlpha;
      words.display.y = wordsY + dy;
      if (under) under.display.y = subY + dy;
    }

    painters.push(paint);
    paint();

    if (semantics) {
      own(
        semantics.add({
          id,
          ...(semanticParent ? { parent: semanticParent } : {}),
          role: 'button',
          onActivate: () => action.enabled && (action.press(), action.release()),
          onFocus: () => keyboard?.focus(id, { visible: true }),
          describe: () => ({
            name,
            bounds: semanticBoundsOf(face),
            disabled: !state.enabled,
            focused: focusId() === id,
            hidden: !root.visible || !root.parent
          })
        })
      );
    }

    return {
      id,
      root,
      face,
      action,
      setText: (w) => words.set(w),
      setSub: (w) => under?.set(w),
      setActive(on) {
        if (state.active !== Boolean(on)) {
          state.active = Boolean(on);
          paint();
        }
      },
      setEnabled(on) {
        if (state.enabled === Boolean(on)) return;
        state.enabled = Boolean(on);
        action.setEnabled(state.enabled);
        keyed.registration?.update?.({ disabled: !state.enabled });
        paint();
      },
      focus: (visible = false) => keyboard?.focus(id, { visible }),
      paint
    };
  }

  async function toggle({ x, y, text, checked, onChange, container = parent, width = 340 }) {
    const id = `${prefix}-switch-${++serial}`;
    const root = container.addChild(scope.use(new DisplayObjectContainer()));
    const face = root.addChild(scope.use(new Sprite()));
    own({ remove: () => root.parent?.removeChild(root) });
    root.x = x;
    root.y = y;
    face.touchEnabled = true;
    face.hitArea = { x: 0, y: 0, width, height: 46 };
    await label(root, text, { x: 0, y: 10, size: 19 });
    const control = own(
      createToggleControl({
        input,
        target: face,
        checked,
        onChange: (on) => (sound?.play('tap'), onChange?.(on), paint()),
        onPressChange: () => paint()
      })
    );
    stop(id, face, 'toggle', control, { onPressChange: () => paint() });

    function paint() {
      const g = face.graphics;
      const on = control.checked;
      const knob = on ? width - 26 : width - 66;
      const focused = focusShown() && focusId() === id;
      g.clear();
      g.beginFill(0x000000, 0.001).drawRect(0, 0, width, 46).endFill();
      if (focused) g.lineStyle(3, CYAN, 1).drawRoundRect(width - 92, 3, 88, 40, 20, 20).lineStyle(0);
      g.lineStyle(2, INK, 1);
      g.beginFill(on ? 0x1ba8c4 : 0x263248, 1).drawRoundRect(width - 88, 7, 80, 32, 16, 16).endFill();
      g.beginRadialGradientFill(knob - 3, 19, 16, stops([0, 0xffffff], [1, on ? GOLD : 0x7c8aa4]))
        .drawCircle(knob, 23, 13)
        .endFill();
      g.lineStyle(0);
    }

    painters.push(paint);
    paint();

    if (semantics) {
      own(
        semantics.add({
          id,
          ...(semanticParent ? { parent: semanticParent } : {}),
          role: 'switch',
          onActivate: () => control.toggle(),
          onFocus: () => keyboard?.focus(id, { visible: true }),
          describe: () => ({ name: text, bounds: semanticBoundsOf(face), checked: control.checked, focused: focusId() === id })
        })
      );
    }
    return { id, control, paint };
  }

  async function choice({ x, y, text, options, selected, onChange, container = parent, width = 520, height = 46 }) {
    const id = `${prefix}-choice-${++serial}`;
    const root = container.addChild(scope.use(new DisplayObjectContainer()));
    const strip = root.addChild(scope.use(new Sprite()));
    own({ remove: () => root.parent?.removeChild(root) });
    root.x = x;
    root.y = y;
    if (text) await label(root, text, { x: 0, y: -30, size: 17, color: GOLD });

    const each = width / options.length;
    const faces = [];
    for (const [index, [key, words]] of options.entries()) {
      const face = root.addChild(scope.use(new Sprite()));
      face.x = index * each;
      face.touchEnabled = true;
      face.hitArea = { x: 0, y: 0, width: each, height };
      const made = await label(root, words, {
        x: index * each,
        y: (height - 20) / 2,
        size: 16,
        align: 'center',
        width: each,
        maxWidth: each - 20
      });
      faces.push({ key, face, words: made });
    }
    // The focus outline has no painted bounds until focus enters this row.
    strip.hitArea = { x: 0, y: 0, width, height };
    const group = own(
      createSelectionGroup({
        input,
        items: faces.map(({ key, face }) => ({ key, target: face })),
        selected,
        wrap: false,
        onChange: (key) => (sound?.play('tap'), onChange?.(key), paint())
      })
    );
    if (keyboard) {
      own(keyboard.registerTarget({ id, target: strip }));
      own(createControlKeys({ keyboard, target: strip, kind: 'selection', control: group, orientation: 'horizontal' }));
    }

    function paint() {
      const focused = focusShown() && focusId() === id;
      for (const { key, face } of faces) {
        const g = face.graphics;
        const on = group.selected === key;
        g.clear();
        g.lineStyle(2, INK, 1)
          .beginFill(on ? 0x136889 : 0x182338, on ? 1 : 0.88)
          .drawRoundRect(3, 0, each - 6, height, 11, 11)
          .endFill();
        if (on) g.lineStyle(2, CYAN, 0.95).drawRoundRect(5, 2, each - 10, height - 4, 9, 9);
        g.lineStyle(0);
      }
      strip.graphics.clear();
      if (focused) strip.graphics.lineStyle(3, CYAN, 1).drawRoundRect(-4, -4, width + 8, height + 8, 14, 14).lineStyle(0);
    }

    painters.push(paint);
    paint();

    if (semantics) {
      own(
        semantics.add({
          id,
          ...(semanticParent ? { parent: semanticParent } : {}),
          role: 'radiogroup',
          onFocus: () => keyboard?.focus(id, { visible: true }),
          describe: () => ({
            name: `${text ?? ''} ${options.find(([key]) => key === group.selected)?.[1] ?? ''}`.trim(),
            bounds: { ...strip.localToGlobal(0, 0), width, height },
            focused: focusId() === id
          })
        })
      );
    }
    return { id, group, paint };
  }

  async function slider({ x, y, length = 240, min = 0, max = 100, step = 1, value, text, onChange, container = parent }) {
    const id = `${prefix}-slider-${++serial}`;
    const root = container.addChild(scope.use(new DisplayObjectContainer()));
    const track = root.addChild(scope.use(new Sprite()));
    const thumb = root.addChild(scope.use(new Sprite()));
    own({ remove: () => root.parent?.removeChild(root) });
    root.x = x;
    root.y = y;
    track.touchEnabled = true;
    track.hitArea = { x: -12, y: -16, width: length + 24, height: 32 };
    if (text) await label(root, text, { x: 0, y: -36, size: 17, color: GOLD });
    const control = own(createRangeControl({ input, target: track, length, min, max, step, value, onChange: (v) => (onChange?.(v), paint()), onDragChange: () => paint() }));
    stop(id, track, 'range', control, { page: 10 });
    function paint() {
      const g = track.graphics;
      const at = control.fraction * length;
      g.clear();
      g.beginFill(0x000000, 0.001).drawRect(-12, -16, length + 24, 32).endFill();
      g.lineStyle(2, INK, 1).beginFill(0x162033, 0.92).drawRoundRect(0, -6, length, 12, 6, 6).endFill().lineStyle(0);
      g.beginLinearGradientFill(0, 0, length, 0, stops([0, CYAN], [1, GOLD])).drawRoundRect(1, -5, Math.max(2, at - 1), 10, 5, 5).endFill();
      thumb.graphics.clear();
      thumb.graphics.lineStyle(2, INK, 1).beginFill(GOLD, 1).drawCircle(0, 0, 11).endFill().lineStyle(0);
      thumb.x = at;
    }
    painters.push(paint);
    paint();
    return { id, control, paint };
  }

  function panel({ x, y, width, height, container = parent, alpha = 0.88, accentColor = GOLD }) {
    const sprite = container.addChild(scope.use(new Sprite()));
    own({ remove: () => sprite.parent?.removeChild(sprite) });
    const g = sprite.graphics;
    sprite.x = x;
    sprite.y = y;
    g.beginFill(0x050913, 0.55).drawRoundRect(0, 6, width, height, 18, 18).endFill();
    g.lineStyle(2.5, INK, 1);
    g.beginLinearGradientFill(0, 0, 0, height, stops([0, 0x292d52, alpha], [1, 0x151631, alpha]))
      .drawRoundRect(0, 0, width, height, 18, 18)
      .endFill();
    g.lineStyle(1.8, accentColor, 0.72).drawRoundRect(5, 5, width - 10, height - 10, 13, 13).lineStyle(0);
    const cx = width / 2;
    g.beginFill(accentColor, 0.95).drawRoundRect(cx - width * 0.29, 0, width * 0.58, 4, 2, 2).endFill();
    if (height > 200) {
      for (const a of [16,width-16]) for (const b of [16,height-16]) {
        g.lineStyle(2, INK).beginFill(accentColor).drawCircle(a,b,5).endFill().lineStyle(0);
        g.beginFill(0xffffff,0.75).drawCircle(a-1,b-1,2).endFill();
      }
      seal(g, 'campaign', cx, 3, 1, accentColor, INK);
    }
    return sprite;
  }

  return {
    label,
    button,
    toggle,
    slider,
    panel,
    choice,
    own,
    repaint: () => painters.forEach((paint) => paint()),
    dispose() {
      for (const thing of owned.reverse()) {
        try {
          if (typeof thing.remove === 'function') thing.remove();
          else thing.dispose?.();
        } catch {
          /* ignore disposed child */
        }
      }
      owned.length = 0;
      painters.length = 0;
      // Every screen (including a pause overlay) has its own Engine scope.
      // Unbind controls and labels first, then retire the complete display tree.
      scope.dispose();
    }
  };
}
