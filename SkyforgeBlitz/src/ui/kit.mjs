// 欧美潮玩爆款风格（Supercell / Brawl Stars 质感）原生界面控件包：
// 基于白鹭 7.3.0 @egret/engine/ui 与 @egret/engine/ui/semantics，完整支持键鼠、触屏、手柄焦点导航与读屏无障碍。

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
export const GOLD = 0xf7b93e;
export const CYAN = 0x22e6ff;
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
    width
  } = {}) {
    const made = await game.createLabel({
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
      const w = made.display.width;
      made.display.x = align === 'center' ? x + ((width ?? 0) - w) / 2 : align === 'right' ? x - w : x;
      made.display.y = y;
    };
    await made.ready;
    place();
    return {
      display: made.display,
      async set(words) {
        if (made.text === words) return;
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
    name = text,
    primary = false,
    accent = null,
    active = false,
    container = parent,
    small = false,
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

    const fontSize = small ? 16 : 20;
    const words = await label(root, text, {
      x: 0,
      y: sub ? 7 : (height - fontSize * 1.26) / 2,
      size: fontSize,
      align: 'center',
      width,
      color: primary ? 0xfff9ea : PAPER,
      weight: 800
    });
    const under = sub
      ? await label(root, sub, {
          x: 0,
          y: height - 20,
          size: 12,
          align: 'center',
          width,
          color: primary ? 0xffe4b8 : 0x9ec4ec,
          weight: 600
        })
      : null;

    const state = { enabled: true, active };
    const action = own(
      createActionControl({
        input,
        target: face,
        onActivate: () => {
          sound?.play('tap');
          void onActivate?.();
        },
        onPressChange: () => paint()
      })
    );
    const keyed = stop(id, face, 'action', action, { onPressChange: () => paint() });

    function paint() {
      const pressed = action.pressed || keyed.keys.pressed;
      const g = face.graphics;
      const focused = focusShown() && focusId() === id;
      g.clear();

      let top = 0x243759;
      let bottom = 0x131e33;
      let border = 0x4b6e9e;
      if (primary) {
        top = 0xff7b29;
        bottom = 0xd63619;
        border = GOLD;
      } else if (accent === 'boss') {
        top = 0xb8293d;
        bottom = 0x621324;
        border = 0xff8547;
      } else if (accent === 'pow') {
        top = state.active ? 0xc84bff : 0x5c2c86;
        bottom = state.active ? 0x711ec2 : 0x31154d;
        border = state.active ? CYAN : 0x9c62d8;
      } else if (state.active) {
        top = 0x1a9cb8;
        bottom = 0x0f5878;
        border = CYAN;
      }

      // 潮玩厚底立体阴影层
      if (!pressed) {
        g.beginFill(0x060a14, 0.85).drawRoundRect(0, 4, width, height, 13, 13).endFill();
      }
      const dy = pressed ? 3 : 0;
      g.lineStyle(2.5, INK, 1);
      g.beginLinearGradientFill(0, dy, 0, dy + height, stops([0, top], [1, bottom]))
        .drawRoundRect(0, dy, width, height, 13, 13)
        .endFill();

      // 顶部高光玻璃条与金色/青色内衬框
      g.lineStyle(0);
      g.beginFill(0xffffff, primary || state.active ? 0.2 : 0.1)
        .drawRoundRect(4, dy + 3, width - 8, Math.max(8, height * 0.34), 9, 9)
        .endFill();
      g.lineStyle(1.6, state.enabled ? border : 0x4e5668, state.enabled ? 0.9 : 0.45);
      g.drawRoundRect(2.5, dy + 2.5, width - 5, height - 5, 10, 10).lineStyle(0);

      ring.graphics.clear();
      if (focused) {
        ring.graphics.lineStyle(3.5, CYAN, 1).drawRoundRect(-4, -4, width + 8, height + 10, 16, 16).lineStyle(0);
      }
      root.alpha = state.enabled ? 1 : disabledAlpha;
      words.display.y = (sub ? 7 : (height - fontSize * 1.26) / 2) + dy;
      if (under) under.display.y = height - 20 + dy;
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
        width: each
      });
      faces.push({ key, face, words: made });
    }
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
          .beginFill(on ? 0x1a8fb0 : 0x182338, on ? 1 : 0.88)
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
            bounds: semanticBoundsOf(strip),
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
    g.beginLinearGradientFill(0, 0, 0, height, stops([0, 0x1d2d4a, alpha], [1, 0x0e1729, alpha]))
      .drawRoundRect(0, 0, width, height, 18, 18)
      .endFill();
    g.lineStyle(1.8, accentColor, 0.72).drawRoundRect(5, 5, width - 10, height - 10, 13, 13).lineStyle(0);
    g.beginFill(accentColor, 0.95).drawRoundRect(26, 0, width - 52, 4, 2, 2).endFill();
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
    }
  };
}
