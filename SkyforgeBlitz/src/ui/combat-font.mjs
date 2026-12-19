// 欧美潮玩粗黑描边位图字体（@egret/engine/bitmapfont）：
// 仅在启动时向离屏画布栅格化一次数字与战斗符号，战斗中实时更新仰角、力度、风力与暴击飘字零文本重栅格化开销！

import { createBitmapText, parseBitmapFont } from '@egret/engine/bitmapfont';

const SOURCE_SIZE = 54;
const LINE = 72;
const BASE = 55;
const PAD = 5;
const ATLAS_WIDTH = 1024;
const GLYPHS = [
  ...' 0123456789+-/.:%°!★◀▶×ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
];

function makeOffscreen(w, h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// The texture lease belongs to the game. Its text meshes belong to the active battle.
const fonts = new WeakMap();
export function createCombatBitmapFont(game) {
  if (!fonts.has(game)) fonts.set(game, bakeCombatFont(game));
  return fonts.get(game);
}

async function bakeCombatFont(game) {
  const fontSpec = `900 ${SOURCE_SIZE}px "Arial Black", "Impact", "Microsoft YaHei UI", sans-serif`;
  const measureCtx = makeOffscreen(4, 4).getContext('2d');
  measureCtx.font = fontSpec;
  const digitW = Math.ceil(Math.max(...[...'0123456789'].map((d) => measureCtx.measureText(d).width))) + 2;

  const entries = [];
  let x = 0;
  let y = 0;
  for (const ch of GLYPHS) {
    const m = measureCtx.measureText(ch);
    const advance = /^[0-9]$/.test(ch) ? digitW : Math.max(10, Math.ceil(m.width) + 2);
    const width = advance + PAD * 2;
    if (x + width > ATLAS_WIDTH) {
      x = 0;
      y += LINE;
    }
    entries.push({ ch, x, y, width, advance, shift: (advance - m.width) * 0.5 });
    x += width;
  }

  const atlas = makeOffscreen(ATLAS_WIDTH, y + LINE);
  const pen = atlas.getContext('2d');
  pen.font = fontSpec;
  pen.textBaseline = 'alphabetic';
  pen.textAlign = 'left';
  pen.lineJoin = 'round';
  pen.lineWidth = 7;
  pen.strokeStyle = 'rgba(12, 18, 32, 0.96)';
  pen.fillStyle = '#ffffff';

  for (const g of entries) {
    if (g.ch === ' ') continue;
    const dx = g.x + PAD + g.shift;
    const dy = g.y + BASE;
    pen.strokeText(g.ch, dx, dy);
    pen.fillText(g.ch, dx, dy);
  }

  const font = parseBitmapFont({
    info: { face: 'SkyforgeCombat', size: SOURCE_SIZE },
    common: { lineHeight: LINE, base: BASE },
    pages: ['skyforge-combat-page'],
    chars: entries.map((g) => ({
      id: g.ch.codePointAt(0),
      x: g.x,
      y: g.y,
      width: g.ch === ' ' ? 0 : g.width,
      height: g.ch === ' ' ? 0 : LINE,
      xoffset: -PAD,
      yoffset: 0,
      xadvance: g.advance,
      page: 0
    }))
  });

  const page = await game.textureFromCanvas(atlas);

  return {
    createText(parent, text = '', { x = 0, y = 0, size = 24, color = 0xffffff, align = 'center' } = {}) {
      const node = createBitmapText({
        font,
        pages: [page],
        text: String(text),
        color,
        fallback: '?',
        kerning: false
      });
      parent.addChild(node.display);
      let curX = x;
      let curY = y;
      let curSize = size;
      let curAlign = align;

      const place = () => {
        const sc = curSize / SOURCE_SIZE;
        node.display.scaleX = sc;
        node.display.scaleY = sc;
        const w = node.width * sc;
        node.display.x = curAlign === 'center' ? curX - w * 0.5 : curAlign === 'right' ? curX - w : curX;
        node.display.y = curY - (node.height * sc) * 0.5;
      };
      place();

      return {
        display: node.display,
        dispose() {
          node.display.parent?.removeChild(node.display);
          node.dispose();
        },
        setText(next) {
          const s = String(next);
          if (s !== node.text) {
            node.text = s;
            place();
          }
        },
        setColor(c) {
          if (c !== node.color) node.color = c;
        },
        setPosition(nx, ny) {
          curX = nx;
          curY = ny;
          place();
        },
        setSize(ns) {
          curSize = ns;
          place();
        }
      };
    }
  };
}
