import { markFor, plate } from './brass.mjs';
import { createAtlas } from './atlas.mjs';
import { setPortrait, setCompanions } from './view/sculpt.mjs';
import { copyImageData2DPixels, DisplayObjectContainer, Sprite, Bitmap } from '@egret/engine';
import { createActionControl } from '@egret/engine/ui';

export const gold = 0xffd38c,
  ivory = 0xfff2dc,
  mist = 0xadd2d8,
  jade = 0x78efda,
  red = 0xff9882;
const serif = '"Songti SC", "STSong", Georgia, serif',
  sans = '"PingFang SC", "Microsoft YaHei", Arial, sans-serif';
// Display lists are reused. Changing a number neither reallocates controls nor drops held contacts.
export function createInk(game, app, fail) {
  const scope = game.scope,
    root = game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const layer = () => root.addChild(scope.use(new DisplayObjectContainer()));
  const bg = layer(),
    photos = layer(),
    panels = layer(),
    pens = layer();
  const atlasView = createAtlas(game, photos, app);
  const fills = [],
    hits = [],
    labels = new Map(),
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
    if (typeof style === 'number') g.beginFill(style).drawRoundRect(0, 0, w, h, radius, radius).endFill();
    else {
      const dark = style === 'fade',
        wide = style === 'wash';
      const stops =
        wide || dark
          ? [
              { offset: 0, color: 0x031926, alpha: 0.99 },
              { offset: wide ? 0.68 : 0.54, color: 0x052234, alpha: 0.83 },
              { offset: 1, color: 0x0a2736, alpha: 0 },
            ]
          : [
              { offset: 0, color: 0x0e3441, alpha: 0.96 },
              { offset: 1, color: 0x021725, alpha: 0.94 },
            ];
      if (!wide && !dark) g.lineStyle(1, 0xf9d797, 0.36);
      g.beginLinearGradientFill(0, dark ? h : 0, wide ? w : 0, wide || dark ? 0 : h, stops)
        .drawRoundRect(0, 0, w, h, radius, radius)
        .endFill();
      if (!dark && !wide && h >= 200 && w >= 240) {
        g.lineStyle(1, 0xffdf9d, 0.24).drawRoundRect(5, 5, w - 10, h - 10, 9, 9);
        for (const side of [1, -1]) {
          const x = side > 0 ? 9 : w - 9;
          g.lineStyle(1.4, gold, 0.67)
            .moveTo(x, 28)
            .lineTo(x, 16)
            .lineTo(x + side * 7, 9)
            .lineTo(x + side * 29, 9);
          g.lineStyle(1, gold, 0.7).drawCircle(x + side * 5, 14, 2);
        }
        g.lineStyle(0);
      }
    }
  }
  function preloadCrew() {
    if (loading || atlas) return;
    loading = true;
    game
      .loadTexture(new URL('../assets/crew.jpg', import.meta.url).href)
      .then((tex) => {
        atlas = tex;
        app.dirty = true;
      })
      .catch((e) => console.warn('Portraits', e))
      .finally(() => {
        loading = false;
      });
  }
  let loadingSkin;
  function prepareFaces() {
    return (loadingSkin ??= game
      .loadTexture(new URL('../assets/complexion.jpg', import.meta.url).href)
      .then((tex) => {
        const image = tex.value.imageData;
        try {
          setPortrait(copyImageData2DPixels(image), image.width, image.height);
        } finally {
          tex.release();
        }
        app.facesReady = true;
        app.dirty = true;
      })
      .catch((e) => {
        loadingSkin = null;
        console.warn('Complexion', e);
      }));
  }
  let loadingCrewSkin;
  function prepareCompanions() {
    return (loadingCrewSkin ??= game
      .loadTexture(new URL('../assets/companions.jpg', import.meta.url).href)
      .then((tex) => {
        const image = tex.value.imageData;
        try {
          setCompanions(copyImageData2DPixels(image), image.width, image.height);
        } finally {
          tex.release();
        }
        app.companionsReady = true;
        app.dirty = true;
      })
      .catch((e) => {
        loadingCrewSkin = null;
        console.warn('Companions', e);
      }));
  }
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
    if (!atlas) {
      preloadCrew();
      return;
    }
    const pic = (icons[ni] ??= photos.addChild(scope.use(new Bitmap(atlas))));
    ni++;
    pic.visible = true;
    pic.x = x;
    pic.y = y;
    if (pic.frameId !== id) {
      pic.sourceRect = {
        x: Math.round(443.5 * (id % 4)) + 3,
        y: Math.round(443.5 * Math.floor(id / 4)) + 3,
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
      b = p.label.bounds,
      d = p.label.display;
    const scale = Math.min(size / p.px, w / Math.max(1, b.width), h / Math.max(1, b.height));
    d.scaleX = d.scaleY = scale;
    d.x = x + (w - b.width * scale) * align - b.x * scale;
    d.y = y + (h - b.height * scale) / 2 - b.y * scale;
    d.visible = true;
  }
  function update(p) {
    if (!p.label || p.wait) return;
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
        if (!p.slot) return;
        if (shown !== p.value) update(p);
        else place(p);
        invalidate();
      })
      .catch(fail);
  }
  function text(value, x, y, w, h, size = 16, color = ivory, align = 0, bold = false) {
    // On the short harbour layout even a 25-unit caption can be only
    // 12 CSS pixels tall. Reserve the fine serif face for readable titles.
    const port = app.page === 'home' || app.page === 'lookout';
    const display = size >= 24 && (!port || size * game.screen.scale >= 16);
    const px = display ? 60 : size <= 14 ? 26 : 36;
    const key = [px, color, bold].join('-');
    if (!labels.has(key)) labels.set(key, { used: 0, list: [] });
    const type = labels.get(key),
      index = type.used++,
      p = (type.list[index] ??= { px });
    p.value = String(value);
    p.slot = { x, y, w, h, size, align };
    if (!p.start) {
      p.start = true;
      pending++;
      game
        .createAtlasLabel({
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
    const round = !!hold && w === h;
    const key = [w, h, style, focus, mark, round].join('/');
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
    const shift = mark ? (w >= 136 ? 49 : 34) : 6;
    const end = mark && /^route[012]$/.test(id) ? 29 : 6;
    const caption = app.page === 'chart' && (id === 'depart' || id === 'castOff');
    if (name)
      text(
        name,
        x + shift,
        y + (caption ? 2 : 0),
        w - shift - end,
        caption ? 24 : h,
        size,
        hot ? 0x342212 : style === 5 ? 0x96b3bc : ivory,
        0.5,
        true,
      );
    if (caption) {
      const zh = app.c.lang === 'zh';
      const small =
        id === 'depart' ? (zh ? '短程 · 自动入港' : 'Short · Auto dock') : zh ? '随时停船 · 改航' : 'Stop · Divert';
      text(small, x + shift, y + 25, w - shift - end, 17, 12, hot ? 0x553416 : mist, 0.5);
    }
  }
  function begin() {
    atlasView.hide();
    nv = nf = nh = ni = 0;
    for (const t of labels.values()) t.used = 0;
  }
  function end() {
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
      }
    invalidate();
  }
  return {
    prepareFaces,
    prepareCompanions,
    atlasView,
    preloadCrew,
    begin,
    end,
    block,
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
