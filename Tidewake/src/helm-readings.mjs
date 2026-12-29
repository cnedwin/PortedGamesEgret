// One immutable white page for the helm. The same digits change colour
// without baking a fresh image for each new heading or reload time.
import { createBitmapText, parseBitmapFont } from '@egret/engine/bitmapfont';

const symbols = '0123456789 .%°+-/ms↑LR左右舷帆量角最佳船体况 Set Yard Aim Port Stbd Hull Rig';
const characters = [...new Set(symbols)].join('');
const size = 54;

// createGlyphFont centres the ink in equal cells. Reuse its exact pixels and
// give punctuation and Latin letters proportional advances in the layout.
export function helmFont(sheet) {
  const chars = Array.from(characters, ch => {
    const glyph = sheet.font.glyph(ch.codePointAt(0));
    const em = ' ./il'.includes(ch) ? 0.32 : '°rt'.includes(ch) ? 0.45 :
      'LRPASHY'.includes(ch) ? 0.74 : 'm%'.includes(ch) ? 0.93 :
      ch.codePointAt(0) > 255 ? 1 : 0.61;
    const xadvance = Math.round(size * em);
    return { ...glyph, xadvance, xoffset: Math.round((xadvance - glyph.width) / 2), yoffset: 0 };
  });
  return parseBitmapFont({
    info: { face: 'Helm', size },
    common: { lineHeight: sheet.font.lineHeight, base: sheet.font.base },
    pages: ['helm'], chars, kernings: [],
  });
}

export function createReadings(game, parent) {
  let sheet, font, requested = false, used = 0;
  const pool = [];
  function warm() {
    if (requested) return;
    requested = true;
    game.createGlyphFont({
      characters, fontSize: size, fontWeight: 700,
      fontFamilies: ['PingFang SC', 'Microsoft YaHei', 'Arial', 'sans-serif'],
    }).then(result => {
      if (game.scope.state !== 'open') return;
      font = helmFont(result);
      sheet = result;
    }).catch(error => {
      if (game.scope.state === 'open') console.warn('Helm font unavailable, using individual labels', error);
    });
  }
  function draw(value, x, y, w, h, pt, color, align) {
    if (!font || ![...value].every(ch => characters.includes(ch))) return false;
    let line = pool[used++];
    if (!line) {
      line = game.scope.use(createBitmapText({ font, pages: sheet.pages, text: value, color }));
      parent.addChild(line.display);
      pool.push(line);
    }
    line.color = color;
    line.text = value;
    const { width, height } = line.layout;
    const scale = Math.min(pt / size, w / Math.max(1, width), h / Math.max(1, height));
    const d = line.display;
    d.x = x + align * (w - width * scale);
    d.y = y + (h - height * scale) / 2;
    d.scaleX = d.scaleY = scale;
    d.visible = true;
    return true;
  }
  function end() {
    for (let i = used; i < pool.length; i++) pool[i].display.visible = false;
    used = 0;
  }
  return { warm, draw, end, get ready() { return !!font; } };
}
