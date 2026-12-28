import { Bitmap, DisplayObjectContainer, Sprite } from '@egret/engine';
import { position } from './sim/world.mjs';
import { ports, route, locate } from './sim/routes.mjs';

// Same equirectangular projection as the Natural Earth chart (95...140 E, 5 S...40 N).
const project = ([lon, lat], size) => [((lon - 95) * size) / 45, ((40 - lat) * size) / 45];
export function createAtlas(game, layer, app) {
  const group = layer.addChild(game.scope.use(new DisplayObjectContainer()));
  const sheet = group.addChild(game.scope.use(new DisplayObjectContainer()));
  const symbols = group.addChild(game.scope.use(new Sprite()));
  let printed,
    printing,
    last = '';
  function prepare() {
    if (!printing && !printed)
      printing = game
        .loadTexture(new URL('../assets/straits.jpg', import.meta.url).href)
        .then((tex) => {
          printed = sheet.addChild(game.scope.use(new Bitmap(tex)));
          app.dirty = true;
        })
        .catch((err) => {
          console.warn('Chart unavailable', err);
          app.inform(app.c.lang === 'zh' ? '海图未载入，可用箭头选港' : 'Use arrows to choose a port');
        });
  }
  function hide() {
    group.visible = false;
  }
  function draw(ui, x, y, size, from, to, fraction, labels, choose, world, focus) {
    prepare();
    if (!printed) return;
    group.visible = true;
    group.x = x;
    group.y = y;
    printed.scaleX = printed.scaleY = size / 1200;
    const path = route(from, to),
      small = size < 315;
    const key = [from, to, size, fraction, world?.day, focus?.id, focus?.pirate].join(':');
    const g = symbols.graphics;
    const mark = (cx, cy, r, color) => g.beginFill(color).drawCircle(cx, cy, r).endFill();
    if (last !== key) {
      last = key;
      g.clear();
      for (const [width, color] of [
        [5, 0x332c30],
        [2.3, 0xffcb66],
      ]) {
        g.lineStyle(width, color);
        path.points.forEach((pt, i) => {
          const [x, y] = project(pt, size);
          if (!i) g.moveTo(x, y);
          else g.lineTo(x, y);
        });
      }
      g.lineStyle(0);
      if (fraction != null) {
        const [cx, cy] = project(locate(path, fraction), size);
        mark(cx, cy, 8, 0x062333);
        mark(cx, cy, 6, 0xf6fcff);
        mark(cx, cy, 3.5, 0x159c95);
      }
    }
    for (const [id, pt] of ports.entries()) {
      const [cx, cy] = project(pt, size),
        active = id === to,
        home = id === from;
      const w = small ? 52 : Math.min(88, size * 0.2),
        h = small ? 24 : 31;
      const tx = Math.max(7, Math.min(size - w - 7, id === 1 || id === 2 ? cx - w / 2 : cx - w - 10));
      const ty = Math.max(
        8,
        Math.min(size - h - 8, id === 0 ? cy - h - 1 : id === 1 || id === 2 ? cy - h - 10 : cy - h / 2),
      );
      const color = home ? 0x7ffce2 : active ? 0xffcf77 : 0xf9f0ce;
      if (symbols.labelsKey !== key) {
        g.lineStyle(1.25, 0x282a2b)
          .moveTo(cx, cy)
          .lineTo(tx + w / 2, ty + h / 2)
          .lineStyle(0);
        mark(cx, cy, small ? 4.4 : 6, 0x052739);
        mark(cx, cy, small ? 2.7 : 4, color);
        g.lineStyle(1, color)
          .beginFill(active ? 0x854623 : home ? 0x065550 : 0x123440)
          .drawRoundRect(tx, ty, w, h, 5, 5)
          .endFill()
          .lineStyle(0);
      }
      if (choose && !home)
        ui.button(
          'sailTo' + id,
          labels[id],
          x + tx - 1,
          y + ty - (Math.max(36, h) - h) / 2,
          w + 2,
          Math.max(36, h),
          () => choose(id),
          4,
          '',
          small ? 13 : 15,
        );
      else ui.text(labels[id], x + tx + 3, y + ty, w - 6, h, small ? 13 : 15, color, 0.5, true);
    }
    // Keep the map static while the HUD updates. A pennant is anchored at the
    // actual position, with an offset for fleets sharing a berth.
    if (world && symbols.labelsKey !== key) {
      const traffic = [...world.fleets, ...world.pirates].sort((a, b) => Number(a === focus) - Number(b === focus));
      for (const f of traffic) {
        if (f.disabled) continue;
        const [cx, cy] = project(position(f), size);
        const col = f.pirate ? 0xff6754 : f.affinity >= 40 ? 0xb8f486 : 0x68e2ff;
        const dock = f.port === f.to;
        const tx = cx + (dock ? (f.id - 2) * 7 : 0),
          ty = cy + (dock ? 18 : -14);
        const side = dock ? 5 : 9;
        if (f === focus) g.lineStyle(1.8, 0xffdd89).drawCircle(cx, cy, 12);
        g.lineStyle(2, 0x071c2a).moveTo(cx, cy).lineTo(tx, ty);
        g.lineStyle(1, 0x082030)
          .beginFill(col)
          .moveTo(tx, ty)
          .lineTo(tx + side, ty + 3)
          .lineTo(tx, ty + 7)
          .lineTo(tx, ty)
          .endFill()
          .lineStyle(0);
      }
    }
    symbols.labelsKey = key;
  }
  return { draw, hide, prepare };
}
