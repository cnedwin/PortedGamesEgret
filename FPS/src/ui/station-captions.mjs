// The Play overlay and its text atlas share one raster density.
export const HUD_DENSITY = 2;

// The eleven touch captions never move independently of their button layout.
// Keep the native atlas page and snap its ink only when text or layout changes.
// PlayText still owns dynamic labels and devices without the atlas API.
export function createStationCaption(play, layer, initial, size) {
  const node = play.sprite(undefined, layer);
  node.touchChildren = node.touchEnabled = false;
  const color = 0xf2f7f4;
  let label, fallback, words = initial, revision = 0, closed = false;
  function align() {
    if (!label || closed || !label.display.numChildren || node.isDisposed) return;
    const { display, bounds } = label, ink = display.getChildAt(0);
    const { width, height } = play.browser.frame;
    const sx = Math.ceil(width * HUD_DENSITY) / width;
    const sy = Math.ceil(height * HUD_DENSITY) / height;
    const x = -bounds.width / 2, y = -bounds.height / 2;
    const global = node.localToGlobal(x + ink.x, y + ink.y);
    const local = node.globalToLocal(Math.round(global.x * sx) / sx, Math.round(global.y * sy) / sy);
    display.x = local.x - ink.x;
    display.y = local.y - ink.y;
  }
  function usePlayText() {
    label?.dispose();
    label = undefined;
    if (closed || node.isDisposed || fallback) return;
    fallback = play.text(words, { layer:node, baseline:'middle', align:'center', size, color, bold:true });
  }
  async function draw() {
    const id = ++revision;
    label.display.visible = false;
    try {
      label.text = words;
      await label.ready;
      if (closed || id !== revision || node.isDisposed) return;
      align();
      label.display.visible = true;
    } catch {
      if (id === revision && !closed) usePlayText();
    }
  }
  async function open() {
    const made = await play.browser.createAtlasLabel({ text:initial, scope:play.scope,
      fontSize:size, color, fontFamily:play.fontFamily, fontWeight:700, locale:/[㐀-鿿]/.test(initial)?'zh':'en' });
    if (closed || node.isDisposed) { made.dispose(); return; }
    label = made;
    node.addChild(made.display);
    await draw();
  }
  play.scope.use({dispose() { closed = true; label?.dispose(); }});
  void open().catch(usePlayText);
  return {
    layout(box) {
      node.scaleX = node.scaleY = box.w / 48;
      node.x = box.x + box.w / 2;
      node.y = box.y + box.h / 2;
      if (label?.display.visible) align();
    },
    set visible(next) { node.visible=next; },
    set text(next) {
      if (words === next) return;
      words = next;
      if (fallback) fallback.text = words;
      else if (label) void draw();
    },
  };
}
