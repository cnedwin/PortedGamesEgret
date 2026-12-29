import { Bitmap, DisplayObjectContainer, Sprite } from '@egret/engine';
import { position } from './sim/world.mjs';
import { ports, route, locate, lanes } from './sim/routes.mjs';

// Same equirectangular projection as the Natural Earth chart (95...140 E, 5 S...40 N).
const project = ([lon, lat], size) => [((lon - 95) * size) / 45, ((40 - lat) * size) / 45];
// The route and port controls use local coordinates. Keep them live over a
// plotting grid until the optional coastline texture replaces the paper.
function plottingGrid(g, width, height) {
  g.lineStyle(0).beginFill(0x103442).drawRect(0, 0, width, height).endFill();
  const step = width / 12;
  for (let i = 1; i < 12; ++i) {
    const offset = step * i;
    g.lineStyle(1, 0x83afad, i % 3 ? 0.16 : 0.36);
    g.moveTo(offset, 0).lineTo(offset, height);
    if (offset < height) g.moveTo(0, offset).lineTo(width, offset);
  }
  g.lineStyle(0.9, 0xf0cf89, 0.68).drawRect(0, 0, width, height).lineStyle(0);
}

export function createAtlas(game, layer, app) {
  const earth = createEarth(game, layer, app);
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
    earth.hide();
  }
  function draw(ui, x, y, size, from, to, fraction, labels, choose, world, focus, overview = false, desk = 0, mapWidth = size) {
    if (overview || from >= 4 || to >= 4)
      return earth.draw(ui, x, y, size, from, to, fraction, labels, world, focus, overview, choose, desk);
    prepare();
    group.visible = true;
    group.x = x;
    group.y = y;
    if (printed) printed.scaleX = printed.scaleY = size / 1200;
    const path = route(from, to),
      small = size < 315;
    const key = [from, to, size, fraction, world?.day, focus?.id, focus?.pirate, desk, mapWidth, !!printed].join(':');
    const g = symbols.graphics;
    const mark = (cx, cy, r, color) => g.beginFill(color).drawCircle(cx, cy, r).endFill();
    if (last !== key) {
      last = key;
      g.clear();
      if (!printed) plottingGrid(g, size, size);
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
    for (const [id, pt] of ports.slice(0, 4).entries()) {
      const [cx, cy] = project(pt, size),
        active = id === to,
        home = id === from;
      const w = desk ? Math.min(88 * desk, Math.max(70 * desk, size * 0.2)) : small ? 52 : Math.min(88, size * 0.2),
        h = desk ? Math.min(33 * desk, Math.max(24 * desk, size * 0.1)) : small ? 24 : 31,
        font = desk ? (size < 275 * desk ? 13 : 15) * desk : small ? 13 : 15,
        target = desk ? 44 * desk : Math.max(36, h);
      let tx = Math.max(7, Math.min(size - w - 7, id === 1 || id === 2 ? cx - w / 2 : cx - w - 10));
      let ty = Math.max(
        8,
        Math.min(size - h - 8, id === 0 ? cy - h - 1 : id === 1 || id === 2 ? cy - h - 10 : cy - h / 2),
      );
      // Preserve the plotted port and the chart scale. Stagger the callouts
      // independently of the route so neighbouring touch targets never meet.
      if (desk) {
        const limit = size - 23 * desk;
        if (size < 157 * desk) {
          const dx = Math.max(3 * desk, Math.min(mapWidth / 2 - w - 2 * desk, size * 0.25));
          tx = size / 2 + (id === 0 || id === 1 ? -w - dx : dx);
          const offset = Math.max(23 * desk, size / 2 - 23 * desk);
          ty = size / 2 + (id === 0 || id === 2 ? -offset : offset) - h / 2;
        } else {
          const middle = Math.min(size * 0.535, limit - 46 * desk);
          tx = id === 2 ? Math.min(size - w - 4 * desk, cx - w / 2) : Math.max(4 * desk, cx - w - 8 * desk);
          const center = [Math.min(middle - 46 * desk, cy - h / 2), Math.max(middle + 46 * desk, cy - h / 2 - 6 * desk),
            cy - h / 2 - 7 * desk, middle][id];
          ty = Math.max(23 * desk, Math.min(limit, center)) - h / 2;
        }
      }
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
          y + ty - (target - h) / 2,
          w + 2,
          target,
          () => choose(id),
          4,
          '',
          font,
        );
      else ui.text(labels[id], x + tx + 3, y + ty, w - 6, h, font, color, 0.5, true);
    }
    // Keep the map static while the HUD updates. A pennant is anchored at the
    // actual position, with an offset for fleets sharing a berth.
    if (world && symbols.labelsKey !== key) {
      const traffic = [...world.fleets, ...world.pirates].sort((a, b) => Number(a === focus) - Number(b === focus));
      for (const f of traffic) {
        if (f.disabled || f.port >= 4 || f.to >= 4) continue;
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

// Keep a continuous track on either side of the date line. Crop the original
// atlas in at most two pieces. Route points never interpolate through Greenwich.
const arc = (angle) => ((angle + 900) % 360) - 180;
export function projection(path, size, overview = false) {
  let last = path.points[0][0];
  const track = path.points.map(([lon, lat]) => [(last += arc(lon - last)), lat]);
  const xs = track.map((p) => p[0]),
    ys = track.map((p) => p[1]);
  const west = Math.min(...xs),
    east = Math.max(...xs),
    south = Math.min(...ys),
    north = Math.max(...ys);
  const width = overview ? 360 : Math.min(360, Math.max(18, (east - west) * 1.24, (north - south) * 1.45));
  const height = Math.min(180, width * 0.79);
  const middle = (west + east) * 0.5,
    top = Math.min(90, Math.max(-90 + height, (north + south + height) * 0.5));
  const left = middle - width / 2,
    scale = size / width,
    h = height * scale;
  const project = ([lon, lat]) => [(arc(lon - middle) + width / 2) * scale, (top - lat) * scale];
  return { project, width, height, h, top, left, scale };
}
function createEarth(game, layer, app) {
  const group = layer.addChild(game.scope.use(new DisplayObjectContainer()));
  const sheet = group.addChild(game.scope.use(new DisplayObjectContainer()));
  const graphics = group.addChild(game.scope.use(new Sprite())).graphics;
  let ready, parts, oldKey;
  function draw(ui, x, y, size, from, to, fraction, labels, world, focus, overview, choose, desk) {
    if (!parts) {
      ready ??= game
        .loadTexture(new URL('../assets/earth.jpg', import.meta.url).href)
        .then((tex) => {
          parts = [0, 1].map(() => sheet.addChild(game.scope.use(new Bitmap(tex))));
          app.dirty = true;
        })
        .catch((err) => {
          console.warn('World chart unavailable', err);
          app.inform(app.c.lang === 'zh' ? '海图载入失败，仍可从列表选港' : 'Chart unavailable. Select a port below.');
        });
    }
    const path = route(from, to),
      m = projection(path, size, overview);
    const { h, project } = m;
    const lang = app.c.lang,
      zh = lang === 'zh',
      band = desk ? 22 * desk : size < 246 ? 24 : 34;
    group.visible = true;
    group.x = x;
    group.y = y + (size - h) * 0.5;
    const key = [size, from, to, fraction, world?.day, focus?.id, focus?.pirate, overview, desk, !!parts].join('/');
    const g = graphics;
    const dot = (x, y, r, col) => g.lineStyle(0).beginFill(col).drawCircle(x, y, r).endFill();
    const inside = ([x, y], pad = 0) => x >= pad && y >= pad && x <= size - pad && y <= h - pad;
    if (key !== oldKey) {
      oldKey = key;
      const unit = 2304 / 360,
        offset = Math.round((arc(m.left) + 180) * unit) % 2304,
        sw = Math.round(m.width * unit),
        first = Math.min(2304 - offset, sw);
      for (const [i, p] of (parts ?? []).entries()) {
        const w = i ? sw - first : first;
        p.visible = w > 0;
        if (!w) continue;
        p.sourceRect = {
          x: i ? 0 : offset,
          y: Math.round((90 - m.top) * unit),
          width: w,
          height: Math.round(m.height * unit),
        };
        p.scaleX = size / sw;
        p.scaleY = h / Math.round(m.height * unit);
        p.x = i ? first * p.scaleX : 0;
      }
      g.clear();
      if (!parts) plottingGrid(g, size, h);
      g.lineStyle(1.2, 0xe0bd7b).drawRect(0, 0, size, h).lineStyle(0);
      for (const top of [-band, h]) g.beginFill(0x062635, 0.98).drawRect(0, top, size, band).endFill();
      if (overview) {
        g.lineStyle(0.7, 0x507983);
        for (const [a, b] of lanes) {
          let prev = null;
          for (const point of route(a, b).points) {
            const p = project(point);
            if (prev && Math.abs(prev[0] - p[0]) < size / 2) g.lineTo(...p);
            else g.moveTo(...p);
            prev = p;
          }
        }
      }
      for (const [w, col] of [
        [size < 320 ? 3 : 5, 0x281d1d],
        [size < 320 ? 1.45 : 2.4, 0xffbf51],
      ]) {
        g.lineStyle(w, col);
        let prev;
        for (const pt of path.points) {
          const p = project(pt);
          if (prev && Math.abs(prev[0] - p[0]) < size * 0.6) g.lineTo(...p);
          else g.moveTo(...p);
          prev = p;
        }
      }
      for (const [id, coords] of ports.entries()) {
        const p = project(coords);
        if (!inside(p, 3)) continue;
        const important = id === from || id === to;
        const r = important ? (size < 320 ? 4.4 : 6.4) : path.via.includes(id) ? 3.6 : size < 340 ? 1.8 : 2.8;
        dot(...p, r + 1.1, 0x092936);
        dot(...p, r, id === from ? 0x52f9d5 : id === to ? 0xffb244 : app.c.reputation[id] ? 0x7ed7c3 : 0xfff2cb);
      }
      if (world && !overview)
        for (const f of [...world.pirates, ...world.fleets]) {
          if (f.disabled || (!focus && size < 220)) continue;
          const p = project(position(f));
          if (!inside(p, 13)) continue;
          const [u, v] = p;
          if (f === focus) g.lineStyle(1.5, 0xffdf78).drawCircle(u, v, 10);
          g.lineStyle(1.3, 0x071d2c)
            .moveTo(u, v)
            .lineTo(u, v - 11)
            .beginFill(f.pirate ? 0xfe6252 : 0x6ee8ff)
            .moveTo(u, v - 11)
            .lineTo(u + 8, v - 8)
            .lineTo(u, v - 5)
            .endFill();
        }
      if (fraction != null) {
        const p = project(locate(path, fraction));
        dot(...p, 7, 0x001824);
        dot(...p, 5, 0xffffff);
        dot(...p, 3, 0x16cbbd);
      }
    }
    const oy = group.y,
      fs = desk ? 14 * desk : size < 246 ? 12 : size < 380 ? 14 : 17;
    ui.text('●  ' + labels[from], x + 8, oy - band, size * 0.46, band, fs, 0x65f3d8, 0, true);
    ui.text(labels[to] + '  ●', x + size * 0.5, oy - band, size * 0.5 - 9, band, fs, 0xffce7b, 1, true);
    const via = path.via.slice(1, -1);
    const subtitle =
      (via.length
        ? (zh ? '途经 ' : 'Via ') +
          via
            .slice(0, 3)
            .map((id) => labels[id])
            .join(' · ') +
          (via.length > 3 ? ' …' : '')
        : zh
          ? '直航'
          : 'Direct') +
      '    /    ' +
      path.nm +
      (zh ? ' 海里' : ' nm');
    ui.text(subtitle, x + 8, oy + h, size - 16, band, fs - 1, 0xffedc3, 0.5, true);
    if (overview && choose && size >= 240) {
      // Keep small neighbouring targets disjoint. The directory also offers a
      // full-sized button for each area, including on very short screens.
      const pins = ports.map(project);
      pins.forEach(([cx, cy], id) => {
        if (id === from && id < 4) return;
        const gap = Math.min(
          ...pins.map(([u, v], j) => (j === id ? Infinity : Math.max(Math.abs(u - cx), Math.abs(v - cy)))),
        );
        const r = Math.min(gap * 0.47, 17, cx, cy, size - cx, h - cy);
        if (r >= 3) ui.button('pin' + id, '', x + cx - r, oy + cy - r, 2 * r, 2 * r, () => choose(id), 4);
      });
    }
    if (overview && size >= 210) {
      ui.text('NATURAL EARTH    /    GeoNames', x, oy + h + band + 2, size, 19, 11, 0xffffff, 0.5, true);
    }
  }
  return {
    hide() {
      group.visible = false;
    },
    draw,
  };
}
