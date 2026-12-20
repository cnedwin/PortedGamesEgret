/**
 * Original, lightweight landscape plates. The engineering world remains vector-drawn.
 * The painted backdrop is decorative: controls and geometry are immediately available
 * and the ruled landscape is the fallback if the image cannot be decoded.
 */
import { Sprite } from '@egret/engine';

const PLATES = [
  ['jiangnan.jpg',1800/195],
  ['zhaozhou.jpg',1800/196],
  ['shu-road.jpg',1800/195],
  ['chaozhou.jpg',1800/295],
  ['dong-country.jpg',1800/295]
];

function attach(game, parent, file, ratio, box, fallback, flip = false) {
  const layer = new Sprite();
  parent.addChild(layer);
  let picture = null, closed = false, loading = false, presentation;
  const watchers = new Set();
  let settled;
  const loaded = new Promise(resolve => { settled = resolve; });
  const status = {
    loaded,
    state: 'loading',
    watch(fn) {
      watchers.add(fn);
      fn(status.state);
    },
    retry() { if (status.state === 'fallback') startLoad(); },
    dispose() {
      closed = true;
      settled();
      clearTimeout(presentation);
      watchers.clear();
      if (picture && !picture.isDisposed) game.remove(picture);
      picture = null;
    }
  };
  const changed = (state) => {
    status.state = state;
    for (const fn of watchers) fn(state);
    if (state !== 'loading') settled();
    game.invalidate?.();
    // The plate may finish after the static page's initial retry. Present its actual
    // decoded texture once more, without changing the on-demand frame loop.
    clearTimeout(presentation);
    if (state === 'ready') presentation = setTimeout(() => {
      if (!closed && !layer.isDisposed) game.invalidate?.();
    }, 250);
  };
  // Preserve the plate aspect ratio, cropping at the canvas edge rather than stretching.
  const width = Math.max(box.w, box.h*ratio), height = width/ratio;
  function startLoad() {
    if (closed || layer.isDisposed || loading || picture) return;
    loading = true;
    changed('loading');
    Promise.resolve().then(() => {
      if (closed || layer.isDisposed) return null;
      return game.image('./assets/'+file, {
        layer, x: box.x+box.w/2, y: box.y+box.h/2, width, height
      });
    }).then(holder => {
      if (!holder) return;
      if (closed || layer.isDisposed) {
        if (!holder.isDisposed) game.remove(holder);
        return;
      }
      picture = holder;
      if (flip) picture.scaleX = -1;
      if (fallback && !fallback.isDisposed) fallback.visible = false;
      changed('ready');
    }).catch(() => {
      if (!closed && !layer.isDisposed) changed('fallback');
    }).finally(() => { loading = false; });
  }
  startLoad();
  return { layer, status };
}

export function titleArt(game, parent, box, fallback) {
  return attach(game,parent,'title-gorge.jpg',1500/844,box,fallback);
}
export function chapterArt(game, parent, level, box, fallback) {
  const [file,ratio] = PLATES[level.chapter] ?? PLATES[0];
  const extent = Math.max(box.h * (box.w > box.h ? 0.76 : 0.6), box.w / ratio);
  const art = attach(game,parent,file,ratio,{ ...box, h: extent },fallback);
  const g = art.layer.graphics;
  g.beginFill(0xb6cfc5).drawRect(box.x, box.y + extent - 0.5, box.w, box.h + 30).endFill();
  const air = new Sprite(), y = box.y + extent;
  air.graphics.beginLinearGradientFill(0, y - extent * 0.22, 0, y,
    [{offset: 0, color: 0xb6cfc5, alpha: 0}, {offset: 1, color: 0xb6cfc5}])
    .drawRect(box.x, y - extent * 0.22, box.w, extent * 0.22 + 1).endFill();
  // Keep the mist and sun above the asynchronously decoded landscape.
  const refresh = (state) => {
    if (state !== 'ready') return;
    art.layer.addChild(air);
    sky(art.layer, box, level);
  };
  art.status.watch(refresh);
  // The cover is intentionally noninteractive; the camera and the HUD own input.
  parent.setChildIndex(art.layer, 0);
  return art;
}

/** Two art props rooted in each bank; the original procedural trees remain the fallback. */
export function treeArt(game,scene,level) {
  const which = level.chapter === 1 ? ['pine.png',434/440] :
    level.chapter === 2 || level.chapter === 4 ? ['hill-pine.png',418/440] : ['willow.png',420/440];
  const h = level.chapter === 2 ? 4.0 : level.chapter === 4 ? 3.6 : 3.4;
  return (scene.trees ?? []).map(({node,x,y,index}) => {
    const height = h*(index ? 0.78 : 1), width = height*which[1];
    return attach(game,scene,which[0],which[1],{x:x-width/2,y:y-height+0.03,w:width,h:height},node,index===1).status;
  });
}

/** Offer a non-blocking retry only when one of the decorative pictures failed. */
export function makeArtRetry(app, parent, states, options) {
  const button = app.kit.button(parent, app.say('artRetry'), {...options,kind:'quiet'}, () => {
    for (const state of states) state.retry();
  });
  const refresh = () => { button.visible = states.some(s => s.state === 'fallback'); };
  for (const state of states) state.watch(refresh);
  return button;
}

// The panorama is much wider than the stage. Place it at the horizon instead of
// enlarging its centre strip to fill the whole portrait screen with blurry sky.
function sky(layer, box, level) {
  const { x, y, w, h } = box, shu = level.chapter === 2;
  const veil = new Sprite(), g = veil.graphics;
  const warm = [0xffcf8d, 0xffaf58, 0xffc78a, 0xffb565, 0xffc977][level.chapter] ?? 0xffcf8d;
  const r = Math.min(45, 0.074 * h), cx = x + w * 0.614, cy = y + h * (w > h ? 0.195 : 0.26);
  const stops = (a, b) => [{offset: 0, color: warm, alpha: a}, {offset: 1, color: warm, alpha: b}];
  g.beginRadialGradientFill(cx, cy, r * 3.7, stops(0.56, 0)).drawCircle(cx, cy, r * 3.7).endFill();
  g.beginLinearGradientFill(cx, cy - r, cx, cy + r,
    [{offset: 0, color: shu ? 0xfffeea : 0xf46535, alpha: 0.94}, {offset: 1, color: 0xffbd65, alpha: 0.61}])
    .drawCircle(cx, cy, r).endFill();
  for (const [dx, dy, width] of [[-2, 0.3, 2.5], [-0.6, 0.46, 2.3], [-2, 0.69, 4.5], [0.22, 0.9, 3.1]]) {
    const u = cx + dx * r, v = cy + dy * r;
    g.beginFill(0xfff6dd, 0.61).moveTo(u, v).curveTo(u + r, v - 0.16 * r, u + width * r, v)
      .lineTo(u + width * r * 0.43, v + r * 0.056).lineTo(u, v).endFill();
  }
  // Brush silhouettes of wild geese over the distant ridge.
  for (const [dx, dy, k] of [[0, 0, 1], [-39, 12, 0.72], [-73, 32, 0.46], [48, 8, 0.77], [78, 28, 0.57], [123, 30, 0.32]]) {
    const u = x + w * 0.37 + dx * 0.67, v = cy - r * 0.1 + dy, d = k * Math.min(h / 36, 15);
    g.beginFill(0x183435, 0.89).moveTo(u - d, v - d * 0.44)
      .curveTo(u - d * 0.41, v - d * 0.51, u, v)
      .curveTo(u + d * 0.26, v - d * 0.52, u + d, v - d * 0.68)
      .curveTo(u + d * 0.19, v - d * 0.26, u, v + d * 0.26)
      .curveTo(u - d * 0.14, v - d * 0.1, u - d, v - d * 0.44).endFill();
  }
  layer.addChild(veil);
}
