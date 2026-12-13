import {createBitmapText, parseBitmapFont} from '@egret/engine/bitmapfont';

// Turning changes the heading almost every frame. Keep the same characters
// resident for the full mission instead of rasterizing whole labels on turns.
export function createHudCounters(play) {
  const slots = [];
  let closed = false;
  async function prepare() {
    if (!play.browser?.createGlyphFont) return;
    const {font, pages} = await play.browser.createGlyphFont({
      characters:'0123456789° m', fontSize:36, fontWeight:700, scope:play.scope,
    });
    if (closed || play.scope.state !== 'open') return;
    // The atlas stores every glyph in an equally wide cell. Preserve tabular
    // digits but leave a narrower degree sign and space before the unit.
    const {face, size, lineHeight, base} = font;
    const chars = font.glyphs.map(g => {
      const ch = String.fromCodePoint(g.id);
      const xadvance = Math.round(size * (ch==='m' ? .89 : ch===' ' ? .28 : ch==='°' ? .4 : .59));
      return {...g,width:ch===' ' ? 0 : g.width,xoffset:Math.round((xadvance-g.width)/2),xadvance};
    });
    const numbers = parseBitmapFont({info:{face,size},common:{lineHeight,base},pages:font.pages,chars});
    for (const slot of slots) {
      const {options, original} = slot;
      const line = play.scope.use(createBitmapText({font:numbers,pages,color:options.color,text:original.text}));
      const display = line.display;
      display.touchEnabled = false;
      display.scaleX = display.scaleY = options.size / size;
      display.y = options.y + (options.size * 1.25 - lineHeight * display.scaleY) / 2;
      display.x = -line.width * display.scaleX / 2;
      options.layer.addChild(display);
      slot.line = line;
      original.visible = false;
      // Once the bitmap line is bound, stop watching an invisible PlayText.
      play.remove?.(original);
      slot.original = undefined;
    }
  }
  // If a device refuses font creation the original Play labels keep working.
  void prepare().catch(()=>{});
  return {
    create(text, options) {
      const slot = {original:play.text(text,options), options};
      slots.push(slot);
      return {
        set text(value) {
          const {line, original} = slot;
          if (!line) { original.text = value; return; }
          line.text = value;
          line.display.x = -line.width * line.display.scaleX / 2;
        },
      };
    },
    dispose() {
      closed = true;
      for (const slot of slots) slot.line?.dispose();
      slots.length = 0;
    },
  };
}
