import { portraitPixels } from './portrait-pixels.mjs';
import { createReadings } from './helm-readings.mjs';
import { markFor, plate, lettering, mount } from './brass.mjs';
import * as levels from './view/atlas-levels.mjs';
import { createAtlas } from './atlas.mjs';
import { setPortrait, setCompanions } from './view/sculpt.mjs';
import { copyImageData2DPixels, DisplayObjectContainer, Sprite, Bitmap } from '@egret/engine';
import { createActionControl } from '@egret/engine/ui';

export const gold = 0xf0c67e,
  ivory = 0xfff2dc,
  mist = 0xc6d4cc,
  jade = 0x92dac6,
  red = 0xff9882;
const serif = '"STKaiti", "KaiTi", "Songti SC", "STSong", Georgia, serif',
  sans = '"PingFang SC", "Microsoft YaHei", Arial, sans-serif';
// Display lists are reused. Changing a number neither reallocates controls nor drops held contacts.
export function createInk(game, app, fail) {
  const scope = game.scope,
    root = game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const layer = () => root.addChild(scope.use(new DisplayObjectContainer()));
  // Empty overlay space normally passes straight through to the world canvas.
  // Own mouse drags below every button so the engine routes one complete gesture.
  const gunPlane = root.addChild(scope.use(new Sprite()));
  gunPlane.touchEnabled = true;
  const bg = layer(),
    photos = layer(),
    panels = layer(),
    pens = layer();
  const readings = createReadings(game, pens);
  const atlasView = createAtlas(game, photos, app);
  const fills = [],
    hits = [],
    labels = new Map(),
    fixed = new Set(),
    icons = [];
  let nf = 0,
    nh = 0,
    ni = 0,
    atlas,
    loading = false,
    pending = 0;
  function invalidate() {
    game.invalidate();
  }
  function ornament(id, x, y, w, h, draw) {
    const node = (fills[nf] ??= bg.addChild(scope.use(new Sprite())));
    nf++;
    node.visible = true;
    node.x = x;
    node.y = y;
    const key = ['art', id, w, h].join('/');
    if (node.paintKey === key) return;
    node.graphics.clear();
    node.graphics.lineStyle(0);
    draw(node.graphics, w, h);
    node.graphics.lineStyle(0);
    node.paintKey = key;
  }
  let signature, requested = false;
  function masthead(x, y, w, h) {
    if (!requested) {
      requested = true;
      // Keep the typeset title usable while the brush lettering arrives.
      game.loadTexture(new URL('../assets/masthead.webp', import.meta.url).href)
        .then(texture => {
          signature = photos.addChild(scope.use(new Bitmap(texture)));
          signature.visible = false;
          app.dirty = true;
          invalidate();
        })
        .catch(() => { /* The typeset title remains available without the optional artwork. */ });
    }
    if (!signature) return false;
    const k = Math.min(w / 896, h / 299);
    signature.x = x;
    signature.y = y + (h - k * 299) / 2;
    signature.scaleX = signature.scaleY = k;
    signature.visible = true;
    return true;
  }
  function block(x, y, w, h, style = 'glass', radius = 8) {
    const s = (fills[nf] ??= bg.addChild(scope.use(new Sprite())));
    nf++;
    s.visible = true;
    s.x = x;
    s.y = y;
    const cache = [w, h, style, radius].join('/');
    if (s.paintKey === cache) return;
    s.paintKey = cache;
    const g = s.graphics;
    g.clear();
    g.lineStyle(0);
    if (style === 'glass') return mount(g, w, h);
    if (typeof style === 'number') g.beginFill(style).drawRoundRect(0, 0, w, h, radius, radius).endFill();
    else {
      const dark = style === 'fade',
        wide = style === 'wash';
      const stops = [
        { offset: 0, color: 0x071a21, alpha: 0.997 },
        { offset: wide ? 0.52 : 0.48, color: 0x0a202a, alpha: 0.92 },
        { offset: wide ? 0.71 : 0.78, color: 0x0d2630, alpha: 0.68 },
        { offset: 1, color: 0x092325, alpha: 0 },
      ];
      g.beginLinearGradientFill(0, dark ? h : 0, wide ? w : 0, wide || dark ? 0 : h, stops)
        .drawRect(0, 0, w, h).endFill();
    }
  }
  const tiles = [];
  const decode = (url, split = false) => portraitPixels(url, split, scope.signal).catch(() => null);
  const repaint = () => { if (app.page !== 'sea') app.dirty = true; };
  function preloadCrew(split = true) {
    if (loading || atlas || tiles.length) return;
    loading = true;
    const url = new URL('../assets/crew.jpg', import.meta.url).href;
    (split ? decode(url, true) : Promise.resolve(null))
      .then(async slices => {
        if (scope.signal.aborted) return;
        if (slices) tiles.push(...slices.map(pixels => ({ pixels })));
        else atlas = await game.loadTexture(url);
        repaint();
      })
      .catch((e) => console.warn('Portraits', e))
      .finally(() => {
        loading = false;
      });
  }
  // The deck can link using the resident mip. Studio views wait for the
  // full atlas. Arrival order never downgrades a texture already in use.
  function portraitLevel(name, apply, ready, staged) {
    let full, preview;
    async function load(url, small) {
      if (!small) {
        const pixels = await decode(url);
        if (scope.signal.aborted) return;
        if (pixels) {
          apply(pixels[0], 1774, 887, false);
          app[staged] = app[ready] = true;
          repaint();
          return;
        }
      }
      const tex = await game.loadTexture(url);
      try {
        const image = tex.value.imageData;
        apply(copyImageData2DPixels(image), image.width, image.height, small);
        app[staged] = true;
        if (!small) app[ready] = true;
        repaint();
      } finally {
        tex.release();
      }
    }
    return (previewOnly = false) => {
      preview ??= load(levels[name], true).catch(e => {
        app[staged] = true;
        console.warn('Boarding texture', e);
      });
      if (previewOnly) return preview;
      return full ??= load(new URL('../assets/' + name + '.jpg', import.meta.url).href, false)
        .catch(e => {
          full = null;
          console.warn(name, e);
        });
    };
  }
  const prepareFaces = portraitLevel('complexion', setPortrait, 'facesReady', 'facesStaged');
  const prepareCompanions = portraitLevel('companions', setCompanions, 'companionsReady', 'companionsStaged');
  let localTex,
    localLoading,
    nv = 0;
  const visitors = [];
  function portrait(id, x, y, size) {
    if (id >= 8) {
      if (!localTex) {
        localLoading ??= game
          .loadTexture(new URL('../assets/harbour-folk.jpg', import.meta.url).href)
          .then((tex) => {
            localTex = tex;
            app.dirty = true;
          })
          .catch((e) => {
            localLoading = null;
            console.warn('Harbour portraits', e);
          });
        return;
      }
      const pic = (visitors[nv++] ??= photos.addChild(scope.use(new Bitmap(localTex))));
      pic.visible = true;
      pic.x = x;
      pic.y = y;
      if (pic.frameId !== id) {
        pic.sourceRect = { x: ((id - 8) % 6) * 256 + 3, y: Math.floor((id - 8) / 6) * 256 + 3, width: 250, height: 250 };
        pic.frameId = id;
      }
      pic.scaleX = pic.scaleY = size / 250;
      return;
    }
    // The receipt uses one face, not a 6 MiB texture. Keep unused tiles in
    // CPU memory and give each visible face a single scope-owned lease.
    const tile = tiles[id];
    if (tile && !tile.lease) {
      tile.loading ??= game.textureFromPixels(442, 442, tile.pixels)
        .then(lease => {
          tile.lease = lease;
          tile.pixels = null;
          repaint();
        })
        .catch(error => {
          // Fall back once to the original atlas if a tile lease is refused.
          tiles.length = 0;
          console.warn('Portrait tile', error);
          if (!scope.signal.aborted) preloadCrew(false);
        });
      return;
    }
    const lease = tile?.lease ?? atlas;
    if (!lease) {
      preloadCrew();
      return;
    }
    const pic = (icons[ni] ??= photos.addChild(scope.use(new Bitmap(lease))));
    ni++;
    pic.visible = true;
    pic.x = x;
    pic.y = y;
    if (pic.frameId !== id || pic.textureLease !== lease) {
      if (pic.textureLease !== lease) pic.textureLease = lease;
      pic.sourceRect = {
        x: tile ? 3 : Math.round(443.5 * (id % 4)) + 3,
        y: tile ? 3 : Math.round(443.5 * Math.floor(id / 4)) + 3,
        width: 436,
        height: 436,
      };
      pic.frameId = id;
    }
    pic.scaleX = pic.scaleY = size / 436;
  }
  function place(p) {
    if (!p.label || !p.slot) return;
    const { x, y, w, h, align, size } = p.slot,
      d = p.label.display,
      b = p.label.bounds ?? d.getStatus().metrics?.contentBounds;
    if (!b) return;
    const scale = Math.min(size / p.px, w / Math.max(1, b.width), h / Math.max(1, b.height));
    d.scaleX = d.scaleY = scale;
    d.x = x + (w - b.width * scale) * align - b.x * scale;
    d.y = y + (h - b.height * scale) / 2 - b.y * scale;
    d.visible = true;
  }
  // Hidden slots from the previous menu must not keep whole atlas pages
  // alive during a voyage. Keep prepared helm keys warm across overlays.
  function retire(p) {
    if (p.sticky || p.wait || !p.label || p.asleep) return;
    p.label.setRasterActive(false);
    p.asleep = true;
  }
  function update(p) {
    if (!p.label || p.wait) return;
    if (p.asleep) {
      p.asleep = false;
      p.label.text = p.value;
      p.label.setRasterActive(true);
      finish(p);
      return;
    }
    if (p.label.text === p.value) {
      place(p);
      return;
    }
    p.label.text = p.value;
    finish(p);
  }
  function finish(p) {
    const shown = p.value;
    p.wait = true;
    pending++;
    p.label.ready
      .then(() => {
        pending--;
        p.wait = false;
        if (!p.slot) return retire(p);
        if (shown !== p.value) update(p);
        else place(p);
        invalidate();
      })
      .catch(fail);
  }
  function text(value, x, y, w, h, size = 16, color = ivory, align = 0, bold = false, reserve = false) {
    // On the short harbour layout even a 25-unit caption can be only
    // 12 CSS pixels tall. Reserve the fine serif face for readable titles.
    const display = size >= 24 && size * game.screen.scale >= 17;
    const px = display ? 60 : size <= 14 ? 26 : 36;
    // Keep prepared captions in their own slots. A reload countdown or
    // translated caption must never replace a label on the compass.
    const face = [px, color, bold].join('-');
    // Rapidly changing readings must not fill and compact the shared caption
    // atlas. A TextField uses the same font, colour and layout in its own raster.
    const moving = !reserve && (app.page === 'sea' || app.page === 'duel') && !fixed.has(value) && /[0-9]/.test(value);
    if (moving && bold && !display && readings.draw(String(value), x, y, w, h, size, color, align)) return;
    const key = moving ? 'meter:' + face : reserve || fixed.has(value) ? face + ':' + value : face;
    if (reserve) {
      fixed.add(value);
      if (labels.has(key)) return;
    }
    if (!labels.has(key)) labels.set(key, { used: 0, list: [] });
    const type = labels.get(key),
      index = reserve ? 0 : type.used++,
      p = (type.list[index] ??= { px, sticky: reserve });
    p.value = String(value);
    p.slot = reserve ? null : { x, y, w, h, size, align };
    if (!p.start) {
      p.start = true;
      pending++;
      const create = moving ? game.createLabel : game.createAtlasLabel;
      create({
        scope,
        text: p.value,
        fontSize: px,
        fontFamily: display ? serif : sans,
        fontWeight: bold ? 700 : 400,
        color,
        locale: app.c.lang,
      })
        .then((label) => {
          pending--;
          p.label = label;
          pens.addChild(label.display);
          label.display.visible = false;
          if (p.value !== label.text) label.text = p.value;
          finish(p);
        })
        .catch(fail);
    } else update(p);
  }
  function button(id, name, x, y, w, h, run, style = 0, hold = '', size = 16) {
    let hit = hits[nh];
    if (!hit) {
      const face = panels.addChild(scope.use(new Sprite()));
      face.touchEnabled = true;
      hit = hits[nh] = { face };
      hit.control = scope.use(
        createActionControl({
          input: game.pointer,
          target: face,
          onPressChange: (yes) => {
            if (yes) hit.pressedId = hit.id;
            face.alpha = yes ? 0.68 : 1;
            if (hit.hold) app.hold(hit.hold, yes);
            invalidate();
          },
          onActivate: () => {
            if (hit.pressedId === hit.id && hit.face.visible && !hit.hold && hit.epoch === app.epoch) app.act(hit.run);
          },
        }),
      );
    }
    const index = nh++,
      f = hit.face;
    if (hit.hold && hold !== hit.hold) app.hold(hit.hold, false);
    Object.assign(hit, { hold, id, name, run, x, y, w, h, epoch: app.epoch });
    f.visible = true;
    f.x = x;
    f.y = y;
    const hot = style === 1;
    const focus = index === app.focus;
    const mark = markFor(id, w, h, style);
    const round = !!hold && w === h && !hold.startsWith('brace');
    const key = [w, h, style, focus, mark, round, style === 24 ? id : ''].join('/');
    if (hit.paint !== key) {
      hit.paint = key;
      f.hitArea = { x: 0, y: 0, width: w, height: h };
      const g = f.graphics;
      g.clear();
      if (style === 4) {
        g.beginFill(0xffffff, focus ? 0.18 : 0.001)
          .drawRect(0, 0, w, h)
          .endFill();
      } else plate(g, id, w, h, style, focus, mark, round);
    }
    if (size === 0) return;
    if (style >= 11) {
      if (name) lettering(text, name, x, y, w, h, size, style, mark);
      return;
    }
    const shift = mark ? (w >= 136 ? 49 : 34) : 6;
    const end = mark && /^route[012]$/.test(id) ? 29 : 6;
    if (name) text(name, x + shift, y, w - shift - end, h, size, hot ? 0x342212 : style === 5 ? 0x96b3bc : ivory, 0.5, true);
  }
  function begin() {
    gunPlane.visible = app.page === 'sea' && !!app.nextTarget();
    if (gunPlane.visible && (gunPlane.hitArea?.width !== game.screen.width || gunPlane.hitArea?.height !== game.screen.height))
      gunPlane.hitArea = { x: 0, y: 0, width: game.screen.width, height: game.screen.height };
    atlasView.hide();
    if (signature) signature.visible = false;
    nv = nf = nh = ni = 0;
    for (const t of labels.values()) t.used = 0;
  }
  function end() {
    readings.end();
    for (let i = nf; i < fills.length; i++) fills[i].visible = false;
    for (let i = nh; i < hits.length; i++) {
      const h = hits[i];
      h.face.visible = false;
      if (h.hold) app.hold(h.hold, false);
    }
    for (let i = nv; i < visitors.length; i++) visitors[i].visible = false;
    for (let i = ni; i < icons.length; i++) icons[i].visible = false;
    for (const t of labels.values())
      for (let i = t.used; i < t.list.length; i++) {
        const p = t.list[i];
        p.slot = null;
        if (p.label) p.label.display.visible = false;
        retire(p);
      }
    invalidate();
  }
  return {
    gunPlane,
    warmReadings: readings.warm,
    get readingsReady() { return readings.ready; },
    // Use the actual atlas and label pool. No temporary controls, visible
    // pixels, extra input targets or invalidations while these settle.
    reserveCaption(value, size, bold = true) {
      text(value, 0, 0, 0, 0, size, ivory, 0, bold, true);
    },
    prepareFaces,
    prepareCompanions,
    atlasView,
    preloadCrew,
    begin,
    end,
    block,
    ornament,
    masthead,
    text,
    button,
    portrait,
    get hits() {
      return hits.slice(0, nh);
    },
    get pending() {
      return pending;
    },
  };
}
