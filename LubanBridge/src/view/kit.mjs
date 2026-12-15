// 界面零件：颜色、面板、按钮、焦点框。每个按钮在语义树里有一个节点，读屏软件能念出来、能按；
// 键盘和手柄用焦点框在按钮之间走。按钮自己画一块透明的命中区：引擎的点按只认节点自己的绘制。
// Interface parts: colours, panels, buttons and the focus ring. Every button has a node in the semantic tree, so a
// screen reader can name it and press it; keys and gamepads walk between buttons with the focus ring. A button draws a
// clear hit area of its own: the engine's taps land only on a node's own drawing.
import { mark } from './marks.mjs';
import { Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';

/** The palette of a painting on silk: aged silk, ink, azurite blue, malachite green, cinnabar. */
export const C = {
  silk: 0xf0e4c7,
  silkDeep: 0xcdb890,
  ink: 0x20352f,
  inkSoft: 0x506258,
  azurite: 0x256779,
  malachite: 0x497c5d,
  cinnabar: 0xa73529,
  gold: 0xc3a164,
  water: 0x7fa6a3,
  sky: 0xd9d2b6,
  dusk: 0x9fb3ad,
  white: 0xfff6de,
  lacquer: 0x102f31,
  brass: 0xe7c17d,
  paper: 0xfbf0d4
};

/** Touch screens held sideways need more design units for each comfortable physical target. */
export function landscapeTouchSize(game) {
  if (game.height >= game.width || !globalThis.matchMedia?.('(pointer: coarse)')?.matches) return 0;
  const r = game.canvas?.getBoundingClientRect?.();
  const scale =
    r?.width && r?.height
      ? Math.min(r.width / game.width, r.height / game.height)
      : Math.min(globalThis.innerWidth / game.width, globalThis.innerHeight / game.height);
  return Number.isFinite(scale) && scale > 0 ? Math.min(108, Math.max(60, Math.ceil(44 / scale))) : 88;
}

/** A sprite with a nearly clear rectangle, so taps land on it. */
export function hitBox(sprite, x, y, w, h) {
  sprite.graphics.beginFill(0xffffff, 0.001).drawRect(x, y, w, h).endFill();
  return sprite;
}

/** Whether a sprite and all above it are shown. */
export function shown(sprite) {
  for (let n = sprite; n; n = n.parent) if (n.isDisposed || !n.visible || n.alpha === 0) return false;
  return true;
}

/** Fine brass corner brackets inspired by a carpenter's bound notebook. */
export function brackets(g, x, y, w, h, tone = C.gold, alpha = 0.8) {
  const l = Math.min(14, w / 6, h / 5);
  g.lineStyle(1.6, tone, alpha);
  for (const hx of [0, 1])
    for (const hy of [0, 1]) {
      const a = x + hx * w,
        b = y + hy * h,
        dx = hx ? -l : l,
        dy = hy ? -l : l;
      g.moveTo(a, b + dy)
        .lineTo(a, b)
        .lineTo(a + dx, b);
    }
  g.lineStyle(0, 0, 0);
}

export const SERIF = 'Georgia, Songti SC, STSong, SimSun, serif';

/** Brass-edged silk on a lacquer backing. */
export function panel(parent, x, y, w, h, { fill = C.paper, alpha = 1, rule = C.gold } = {}) {
  const p = new Sprite();
  p.x = x;
  p.y = y;
  const g = p.graphics;
  g.beginFill(0x00181a, 0.27).drawRect(5, 9, w, h).endFill();
  g.beginFill(C.lacquer).drawRect(0, 0, w, h).endFill();
  g.beginLinearGradientFill(0, 0, w * 0.3, h, [
    { offset: 0, color: fill, alpha },
    { offset: 0.52, color: C.white, alpha },
    { offset: 1, color: 0xe8d7b4, alpha }
  ])
    .drawRect(6, 6, w - 12, h - 12)
    .endFill();
  g.lineStyle(1.3, C.brass).drawRect(3, 3, w - 6, h - 6);
  g.lineStyle(1, rule, 0.65).drawRect(12, 12, w - 24, h - 24);
  brackets(g, 12, 12, w - 24, h - 24, 0x977039, 1);
  g.beginFill(C.cinnabar)
    .drawRect(w / 2 - 18, 1, 36, 7)
    .endFill();
  parent.addChild(p);
  return p;
}

// Estimate the width before the font atlas resolves. Reserve room for the icon only if the name will still fit.
function advances(words) {
  let width = 0;
  for (const c of String(words)) width += c.charCodeAt(0) > 255 ? 1 : /[iIl1 :.,']/u.test(c) ? 0.32 : /[MWmw]/u.test(c) ? 0.89 : 0.59;
  return width || 1;
}

/**
 * The parts of a screen. `semantics`: the tree buttons go into. `focused(sprite)`: whether the focus is on it.
 * Everything made is a child of a layer, and `game.remove` of the layer takes it all, labels with it.
 */
export function createKit(game, sound, { semantics, focused = () => false, interactive = () => true }) {
  let made = 0;
  const text = (
    parent,
    words,
    { x = 0, y = 0, size = 22, color = C.ink, align = 'left', baseline = 'top', bold = false, vertical, fontFamily } = {}
  ) => game.text(String(words), { x, y, size, color, align, baseline, bold, fontFamily, layer: parent, ...(vertical ? { vertical } : {}) });

  /** A button whose middle is at (x, y). `kind`: 'plain', 'primary', 'quiet' or 'dark'. */
  function button(parent, words, { x, y, w = 200, h = 52, size, kind = 'plain', name, swatch, icon, iconOnly = false } = {}, onTap) {
    // On a tall screen (a phone held upright) the stage is shrunk most: a button is then at least 84 stage units, so
    // it is 44 CSS pixels or more on a 390-pixel-wide phone.
    if (game.height > game.width) {
      h = Math.max(h, 84);
      w = Math.max(w, 82);
    } else {
      const target = landscapeTouchSize(game);
      if (target) {
        h = Math.max(h, target);
        w = Math.max(w, target);
      }
    }
    size ??= Math.round(Math.min(h, 60) * 0.42);
    const s = new Sprite();
    s.x = x;
    s.y = y;
    parent.addChild(s);
    const face = new Sprite();
    s.addChild(face);
    const label = text(s, words, { size, align: 'center', baseline: 'middle', bold: kind === 'primary' });
    label.visible = !iconOnly;
    const dark = kind === 'dark';
    let enabled = true,
      on = false,
      hot = false;
    const paint = () => {
      const g = face.graphics.clear();
      const x = -w / 2,
        y = -h / 2,
        primary = kind === 'primary',
        active = on && enabled;
      const colors = !enabled
        ? dark
          ? [0x1a3838, 0x173335]
          : [0xd7d5bc, 0xc6c7b2]
        : primary
          ? [0xd25435, 0x972717]
          : dark && active
            ? [0xffe7a8, 0xd9a955]
            : dark || active
              ? [hot || active ? 0x316967 : 0x244e4e, 0x103438]
              : kind === 'quiet' || hot
                ? [C.white, 0xf4e4bc]
                : [C.paper, 0xe3cda0];
      const ink = !enabled ? (dark ? 0x91a6a0 : 0x526560) : dark && active ? 0x173536 : primary || active || dark ? C.white : C.ink;
      const trim = !enabled ? 0x70847c : primary || dark || active ? C.brass : 0xa57c42;
      if (enabled)
        g.beginFill(0x051a18, 0.38)
          .drawRoundRect(x, y + 3, w, h, 8)
          .endFill();
      g.beginLinearGradientFill(0, y, 0, y + h, [
        { offset: 0, color: colors[0] },
        { offset: 1, color: colors[1] }
      ])
        .drawRoundRect(x, y, w, h, 7)
        .endFill();
      g.lineStyle(1.35, trim, !enabled ? 0.35 : dark && !active ? 0.55 : 0.96).drawRoundRect(x + 1, y + 1, w - 2, h - 2, 6);
      if (primary || active) {
        g.lineStyle(1, dark ? C.lacquer : trim, 0.55).drawRect(x + 5, y + 5, w - 10, h - 10);
        brackets(g, x + 5, y + 5, w - 10, h - 10, dark ? C.lacquer : C.white, 0.85);
      }
      g.lineStyle(0);
      if (swatch !== undefined && enabled) {
        g.beginFill(swatch)
          .drawRect(x + 7, y + 8, 5, h - 16)
          .endFill();
        g.beginFill(C.white, 0.48)
          .drawRect(x + 7, y + 8, 1.5, h - 16)
          .endFill();
      }
      const avail = w - (swatch === undefined ? 15 : 26);
      const symbol = Math.min(iconOnly ? 38 : size * 1.2, h * 0.62, w * 0.65);
      const gap = symbol * 0.3;
      const units = advances(label.text);
      const withMark = icon && (iconOnly || avail - symbol - gap >= units * size * 0.87);
      const beside = withMark && !iconOnly ? gap + symbol : 0;
      label.color = ink;
      label.size = Math.max(10, Math.min(size, (avail - beside) / units));
      label.x = (beside + (swatch === undefined ? 0 : 8)) / 2;
      if (withMark) mark(g, icon, iconOnly ? 0 : -(units * label.size + gap) / 2, 0, symbol, dark && !active && enabled ? C.brass : ink);
    };
    paint();
    hitBox(s, -w / 2, -h / 2, w, h);
    const press = () => {
      if (!enabled || !shown(s) || !interactive(s)) return;
      sound?.play('tap');
      onTap?.();
    };
    game.onTap(s, press);
    let spoken = name ?? String(words);
    const node = semantics.add({
      id: `button-${++made}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'button',
      onActivate: press,
      describe: () =>
        s.isDisposed
          ? { name: spoken || '·', bounds: { x: 0, y: 0, width: 0, height: 0 }, hidden: true }
          : {
              name: spoken || '·',
              bounds: semanticBoundsOf(s),
              disabled: !enabled,
              hidden: !shown(s) || !interactive(s),
              focused: focused(s),
              ...(on ? { pressed: true } : {})
            }
    });
    s.dropSemantic = () => node.remove();
    s.setText = (t, spokenName) => {
      label.text = String(t);
      spoken = spokenName ?? String(t);
      paint();
    };
    s.setIcon = (next) => {
      if (icon === next) return;
      icon = next;
      paint();
    };
    s.setEnabled = (value) => {
      if (enabled === !!value) return;
      enabled = !!value;
      paint();
    };
    s.setOn = (value) => {
      if (on === !!value) return;
      on = !!value;
      paint();
    };
    s.setHot = (value) => {
      if (hot === !!value) return;
      hot = !!value;
      paint();
    };
    s.focusRecord = {
      sprite: s,
      w,
      h,
      activate: press,
      get enabled() {
        return enabled;
      }
    };
    s.label = label;
    return s;
  }

  /** A label the semantic tree reads as plain text (a heading or a line of status). */
  function spoken(parent, words, options = {}, role = 'text') {
    const t = text(parent, words, options);
    return describe(t, words, role);
  }

  /** A heading may be illustrated in ink rather than typeset. Give both the same semantics. */
  function describe(t, words, role) {
    let said = String(words);
    const node = semantics.add({
      id: `text-${++made}-${Math.random().toString(36).slice(2, 7)}`,
      role,
      describe: () =>
        t.isDisposed
          ? { name: said, bounds: { x: 0, y: 0, width: 0, height: 0 }, hidden: true }
          : { name: said, bounds: semanticBoundsOf(t), hidden: !shown(t) || !interactive(t) }
    });
    t.dropSemantic = () => node.remove();
    t.say = (w) => {
      said = String(w);
      t.text = said;
    };
    return t;
  }

  /** Take a layer down: its semantic nodes first, then the sprites and labels. */
  function drop(layer) {
    const walk = (n) => {
      n.dropSemantic?.();
      for (let i = 0; i < (n.numChildren ?? 0); i++) walk(n.getChildAt(i));
    };
    walk(layer);
    game.remove(layer);
  }

  return { text, button, spoken, describe, drop, panel: (parent, x, y, w, h, o) => panel(parent, x, y, w, h, o) };
}

/** The focus ring: a cinnabar frame round the part the keyboard or gamepad is on, drawn again only when it moves. */
export function createFocus(game, layer) {
  let items = [],
    index = -1,
    drawn = '';
  const ring = new Sprite();
  layer.addChild(ring);
  const draw = () => {
    const it = items[index];
    const p = it && shown(it.sprite) && game.focusVisible ? it.sprite.localToGlobal(0, 0) : null;
    const q = p ? layer.globalToLocal(p.x, p.y) : null;
    const key = q ? `${Math.round(q.x)},${Math.round(q.y)},${it.w},${it.h}` : '';
    if (key === drawn) return;
    drawn = key;
    ring.graphics.clear();
    if (!q) return;
    ring.graphics.lineStyle(2, C.cinnabar, 1).drawRect(q.x - it.w / 2 - 4, q.y - it.h / 2 - 4, it.w + 8, it.h + 8);
    brackets(ring.graphics, q.x - it.w / 2 - 7, q.y - it.h / 2 - 7, it.w + 14, it.h + 14, C.gold, 1);
    game.invalidate?.();
  };
  return {
    set(list, keep = false, start = 0) {
      const was = items[index];
      items = list.filter((x) => x && !x.sprite.isDisposed);
      index = keep && was && items.includes(was) ? items.indexOf(was) : items.length ? Math.min(start, items.length - 1) : -1;
      draw();
    },
    move(step) {
      if (!items.length) return;
      for (let n = 0; n < items.length; n++) {
        index = (index + step + items.length) % items.length;
        if (items[index].enabled !== false && shown(items[index].sprite)) break;
      }
      draw();
    },
    activate: () => {
      if (items[index] && shown(items[index].sprite)) items[index].activate();
    },
    current: () => items[index],
    redraw: draw,
    get ring() {
      return ring;
    }
  };
}
