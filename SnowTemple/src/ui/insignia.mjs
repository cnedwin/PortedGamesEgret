import { Bitmap } from '@egret/engine';

// The HUD, the manual and the chapter map share a sampler but not a download.
// The attack and riposte occupy the same sheet: changing stance only changes UVs.
export const plates = {
  deeds: { columns: 3, size: 192,
    names: ['attack','guard','counter','stars','rain','dodge','glide','drink','parryWine'] },
  lessons: { columns: 3, size: 288,
    names: ['fiveStars','piercing','parryBreath','slipBreak','fireCut','denseRain','ram','sharp','keen'] },
  chapters: { columns: 2, size: 512, names: ['hero','chapter2','chapter3','chapter4'] }
};

export function createInsignia(host) {
  const loads = new Map(), icons = new WeakMap();
  let closed = false, begin;
  const title = new Promise(done => { begin = done; });
  host.scope.use({ dispose() { closed = true; loads.clear(); } });
  function prepare(name) {
    if (!loads.has(name)) {
      const task = host.loadTexture('assets/insignia/' + name + '.webp').then(page => {
        if (!closed && name === 'deeds') host.primePage?.(page);
        return page;
      }).catch(error => {
        loads.delete(name);
        if (!closed) console.warn('Illustration unavailable', name, error);
        return null;
      });
      loads.set(name, task);
    }
    return loads.get(name);
  }
  function paint(scope, node, name, diameter, fallback) {
    let slot = icons.get(node);
    if (slot?.name === name) return;
    const sheet = Object.keys(plates).find(id => plates[id].names.includes(name));
    if (!sheet) return fallback();
    if (!slot) {
      slot = {};
      icons.set(node, slot);
      scope.use({ dispose() { slot.closed = true; } });
    }
    const { names, columns, size } = plates[sheet], index = names.indexOf(name);
    const region = { x: (index % columns) * size, y: Math.floor(index / columns) * size, width: size, height: size };
    slot.name = name;
    if (slot.bitmap && slot.sheet === sheet) {
      slot.bitmap.sourceRect = region;
      return;
    }
    const attach = page => {
      if (closed || slot.closed || slot.name !== name || slot.bitmap) return;
      if (!page) { slot.name = null; fallback(); return; }
      const bitmap = scope.use(new Bitmap(page));
      bitmap.sourceRect = region;
      bitmap.scaleX = bitmap.scaleY = diameter / size;
      slot.bitmap = bitmap;
      slot.sheet = sheet;
      node.graphics.clear();
      node.addChild(bitmap);
      host.requestPublish();
    };
    // Battle icons are constructed while the title is on screen. Their fetch
    // need not delay the native title or any simulation tick.
    const task = (sheet === 'deeds'
      ? title.then(() => closed ? null : prepare(sheet))
      : prepare(sheet)).then(attach);
    if (sheet !== 'deeds') host.track(task);
    else task.catch(host.onError);
  }
  return { begin, paint };
}
