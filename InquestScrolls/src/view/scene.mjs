// 现场：一幅比屏幕宽得多的宋画长卷，分三层（远景底图、人物与物件、近景与环境动态），拖动、双指或滚轮缩放时三层以不同
// 速度移动。证物是画里的人和物：点中就打开它的卷片。没看过的证物标朱圈，看过但词没收齐的标青签。
// 提示的第一、二级让相关的证物亮起来，并把画面移过去。
// The scene: a Song handscroll far wider than the screen, in three layers (the painted ground, the people and things,
// and the near layer with its moving air), which slide at different speeds as the player drags, pinches or scrolls.
// The evidence is the people and things in the picture; a tap opens its card. Evidence not yet seen has a red ring
// on it; a jade bookmark means more words remain. The first two hint levels light the evidence
// they mean and move the view to it.
import { Sprite } from '@egret/engine';
import { INK, PAPER, VERMILION } from './type.mjs';

const MAX_ZOOM = 2.6;

/**
 * Build the scene of case `c` from its layout `L` into `parent`. `ctx` has game, art(id) → url, artInfo(id), view
 * area { x, y, w, h } (stage units), quality, and callbacks progress() → revision, wordsLeft(id) → number, seen(id) → bool.
 */
export async function buildScene(parent, c, L, ctx) {
  const { game } = ctx;
  const root = new Sprite();
  parent.addChild(root);
  const far = new Sprite(),
    mid = new Sprite(),
    air = new Sprite(),
    near = new Sprite(),
    pins = new Sprite(),
    marks = new Sprite();
  for (const s of [far, mid, air, near, pins, marks]) root.addChild(s);
  const [W, H] = L.size;
  const lowSuffix = ctx.quality === 'low' ? '-low' : '';
  await ctx.pictures.image(ctx.art(L.bg + lowSuffix), { layer: far, x: W / 2, y: H / 2, width: W, height: H });
  // People and things, back to front by their feet.
  const placed = {};
  const items = [...L.items].sort((a, b) => (a.z ?? a.y) - (b.z ?? b.y));
  await Promise.all(
    items.map(async (it) => {
      const info = ctx.artInfo(it.art);
      const h = it.h,
        w = info ? (info.w / info.h) * h : h * 0.5;
      const holder = new Sprite();
      (it.layer === 'near' ? near : mid).addChild(holder);
      holder.x = it.x;
      holder.y = it.y;
      contactShadow(holder, it.art, w, h);
      const pic = await ctx.pictures.image(ctx.art(it.art), { layer: holder, x: 0, y: -h / 2, width: w, height: h });
      if (it.flip) pic.scaleX = -1;
      if (it.rot) pic.rotation = it.rot;
      holder.alpha = it.alpha ?? 1;
      placed[it.spot ?? it.art] = { holder, rect: [it.x - w / 2, it.y - h, w, h], item: it };
    })
  );
  // Keep the drawing order by depth now that all are in.
  for (const it of items) {
    const p = placed[it.spot ?? it.art];
    if (p) p.holder.parent?.addChild(p.holder);
  }

  // Where each piece of evidence can be tapped: its own rectangle in the layout, or the picture of what it names.
  const spots = Object.keys(c.spots).map((id) => {
    const rect = L.spots?.[id] ?? placed[id]?.rect;
    if (!rect) throw Error(`scene ${c.id}: no place for spot ${id}`);
    // Keep the seal below a witness's face and clear of smaller adjacent objects.
    const [x, y, w, h] = rect;
    const person = placed[id]?.item.art.startsWith('f-');
    const pin = new Sprite();
    pin.x = x + w / 2;
    const anchor = y + h * (person ? 0.25 : 0.4);
    pins.addChild(pin);
    return { id, rect, area: w * h, pin, anchor };
  });
  // Evidence states only change when a card is opened or a word is collected. Counting
  // every word on every frame would reparse the testimony while the player is panning.
  let progress = -1;
  function refreshEvidence() {
    const version = ctx.progress?.();
    if (version !== undefined && version === progress) return;
    progress = version;
    for (const sp of spots) {
      const unseen = !ctx.seen(sp.id);
      const waiting = unseen || ctx.wordsLeft(sp.id) > 0;
      const linked=ctx.linked?.(sp.id)===true;
      if (unseen === sp.unseen && waiting === sp.waiting && linked===sp.linked) continue;
      sp.linked=linked;
      sp.unseen = unseen;
      sp.waiting = waiting;sp.pin.visible=true;
      sp.pin.graphics.clear();
      const g=sp.pin.graphics;
      if(unseen)seal(g,true);
      else if(linked){
        g.lineStyle(2,PAPER).beginFill(VERMILION).drawRoundRect(-11,-11,22,22,3).endFill()
          .moveTo(-6,-6).lineTo(-1,-6).lineTo(-1,6).lineTo(-6,6).lineTo(-6,-6)
          .moveTo(3,-6).lineTo(7,-6).lineTo(7,4).lineTo(3,4).moveTo(3,-6).lineTo(3,7).lineStyle(0);
      }else{
        g.lineStyle(5,INK,.77).drawCircle(0,0,9).lineStyle(2,PAPER).drawCircle(0,0,9).lineStyle(0);
      }
      if(!unseen && waiting)g.beginFill(GOLD).drawCircle(9,-8,4).endFill();
    }
    dirty = true;
  }

  const effects = (L.ambient ?? []).map((a) => makeEffect(air, a));
  const cam = { x: L.start?.[0] ?? W / 2, y: H / 2, zoom: L.start?.[1] ?? 1 };
  let area = ctx.area, moveTo = null, dirty = true;
  let hover = null, glow = null, glowUntil = 0;
  const baseScale = () => Math.max(area.h / H, area.w / W);
  const scale = () => baseScale() * cam.zoom;
  function alignSeals() {
    // Keep high evidence (notably the beam in the sixth case) below the toolbar
    // at the initial zoom, while staying within its own region of the drawing.
    const limit = ((ctx.topH ?? 64) + 22) / baseScale();
    for (const { pin, anchor, rect } of spots) pin.y = Math.min(rect[1] + rect[3] - 8, Math.max(anchor, limit));
  }
  alignSeals();
  const clamp = (p) => {
    const s = baseScale() * p.zoom;
    const halfW = area.w / s / 2, halfH = area.h / s / 2;
    p.x = Math.max(halfW, Math.min(W - halfW, p.x));
    p.y = Math.max(halfH, Math.min(H - halfH, p.y));
    return p;
  };
  const place = () => {
    clamp(cam);
    const s = scale();
    root.scaleX = root.scaleY = s;
    root.x = area.x + area.w / 2 - cam.x * s;
    root.y = area.y + area.h / 2 - cam.y * s;
    // Move the distant scenery only within the overhang of the painting.
    const room = Math.min(cam.x, W - cam.x) - area.w / (2 * s);
    const off = cam.x - W / 2;
    far.x = Math.sign(off) * Math.min(Math.abs(off) * 0.06, Math.max(0, room));
    near.x = -off * 0.08;
    dirty = true;
  };
  place();

  const toScene = (x, y) => [(x - root.x) / scale(), (y - root.y) / scale()];
  const toStage = (x, y) => [root.x + x * scale(), root.y + y * scale()];
  // Unlike an object's painted frame, the little seals stay legible at every zoom.
  const pinSize = () => (area.h > area.w || game.device === 'touch' ? 16 : 12);
  const spotAt = (sx, sy) => {
    let hit;
    for (const sp of spots) {
      // Even the narrowest objects (e.g. the gourd) can be tapped anywhere on the visible seal.
      if (sp.pin.visible && Math.hypot(sx - sp.pin.x, sy - sp.pin.y) * scale() <= pinSize() + 3) return sp;
      const [x, y, w, h] = sp.rect;
      if (sx >= x && sy >= y && sx <= x + w && sy <= y + h && (!hit || sp.area < hit.area)) hit = sp;
    }
    return hit;
  };

  // A hint can cover a wider stretch than a telephone can show. If the markers
  // won't fit together, lead with the first one and flag the others at the edges.
  function frame(ids) {
    const group = ids.map((id) => spots.find((s) => s.id === id)).filter(Boolean);
    if (!group.length) return;
    const minX = Math.min(...group.map((s) => s.pin.x)), maxX = Math.max(...group.map((s) => s.pin.x));
    const minY = Math.min(...group.map((s) => s.pin.y)), maxY = Math.max(...group.map((s) => s.pin.y));
    const fitX = area.w * 0.8 / baseScale(), fitY = area.h * 0.7 / baseScale();
    if (maxX - minX > fitX && group.length > 1) return frame([group[0].id]);
    const w = Math.max(...group.map((s) => s.rect[2]), maxX - minX);
    const h = Math.max(...group.map((s) => s.rect[3]), maxY - minY);
    // The target must itself be reachable, or the glide never stops at a side.
    moveTo = clamp({
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      zoom: Math.max(1, Math.min(cam.zoom, fitX / w, fitY / h))
    });
    if (game.reducedMotion) advance(1);
  }
  function advance(t) {
    cam.x += (moveTo.x - cam.x) * t;
    cam.y += (moveTo.y - cam.y) * t;
    cam.zoom += (moveTo.zoom - cam.zoom) * t;
    if (Math.hypot(moveTo.x - cam.x, moveTo.y - cam.y) < 0.5 && Math.abs(moveTo.zoom - cam.zoom) < 0.001) {
      Object.assign(cam, moveTo);
      moveTo = null;
    }
    place();
  }
  function showSpots(ids, { light = true, seconds = 6 } = {}) {
    frame(ids);
    if (light) {
      glow = ids;
      glowUntil = game.time + seconds;
      dirty = true;
    }
  }

  // Everything below is painted in stage units. The marks and edge tabs remain
  // children of the scene so one visibility change hides the whole composition.
  let edges = [], radius = 0;
  const drawMarks = () => {
    const g = marks.graphics;
    g.clear();
    marks.scaleX = marks.scaleY = 1 / scale();
    [marks.x, marks.y] = toScene(0, 0);
    const left = area.x, right = area.x + area.w;
    const top = area.y + (ctx.topH ?? 64), bottom = area.y + area.h;
    const pending = [null, null], occupied = [];
    radius = pinSize();
    const factor = radius / (12 * scale());
    for (const sp of spots) {
      if (sp.pin.scaleX !== factor) sp.pin.scaleX = sp.pin.scaleY = factor;
      const [x, y, w, h] = sp.rect;
      const [cx, cy] = toStage(sp.pin.x, sp.pin.y);
      const lit = glow?.includes(sp.id);
      if (lit || hover === sp.id) {
        const [px, py] = toStage(x, y);
        // Keep the hint centred on the actual tap pin at every zoom. The
        // hollow middle leaves the clue visible even with animation off.
        if (lit) {
          g.beginRadialGradientFill(cx, cy, 35, [
            { offset: 0, color: GOLD, alpha: 0 },
            { offset: .51, color: GOLD, alpha: 0 },
            { offset: .51, color: GOLD, alpha: .74 },
            { offset: .56, color: GOLD, alpha: .74 },
            { offset: 1, color: GOLD, alpha: 0 }
          ]).drawRect(cx-36, cy-36, 72, 72).endFill();
        }
        corners(g, px, py, w * scale(), h * scale(), lit);
      }
      if (sp.waiting && cy >= top - radius && cy <= bottom + radius && cx >= left - radius && cx <= right + radius) {
        occupied.push({ cx, cy });
      }
      if ((!sp.waiting && !lit) || (cx >= left && cx <= right)) continue;
      const side = cx < left ? 0 : 1;
      const score = Math.abs(cx - (left + right) / 2) + (lit ? 0 : W * scale());
      if (!pending[side] || pending[side].score > score) pending[side] = { id: sp.id, score, lit };
    }
    edges = [];
    for (let side = 0; side < 2; side++) {
      const target = pending[side];
      if (!target) continue;
      const x = side ? right : left;
      const sign = side ? -1 : 1;
      const size = radius === 16 ? 100 : 50;
      // Never put an arrow over another seal as the drawing slides under it.
      const y = [0.36, 0.18, 0.55].map((u) => top + (bottom - top) * u).find((y) =>
        occupied.every(({ cx, cy }) => Math.abs(cx - x) >= size + radius || Math.abs(cy - y) > size / 2 + radius + 3));
      if (y === undefined) continue;
      const width = size * 0.8;
      g.beginFill(INK, 0.78).drawRoundRect(x + (side ? -width : -7), y - size / 2, width + 7, size, 14).endFill();
      g.lineStyle(1.5, GOLD, 0.7).drawRoundRect(x + (side ? -width + 4 : -7), y - size / 2 + 4, width + 3, size - 8, 11);
      g.lineStyle(size * 0.055, target.lit ? GOLD : PAPER, 1)
        .moveTo(x + sign * size * 0.5, y - size * 0.17)
        .lineTo(x + sign * size * 0.32, y)
        .lineTo(x + sign * size * 0.5, y + size * 0.17);
      g.lineStyle(0, 0, 0);
      edges.push({ x, y, size, id: target.id });
    }
    dirty = false;
  };
  refreshEvidence();
  drawMarks();

  let time = 0, nextFrame = 0, frozen = false;
  return {
    root, spots, placed, size: [W, H], cam, spotAt, toScene, toStage, showSpots,
    clearGlow(){glow=null;dirty=true;},
    setArea(a) {
      area = a;
      alignSeals();
      moveTo = null;
      place();
    },
    pan(dxStage, dyStage) {
      moveTo = null;
      cam.x -= dxStage / scale();
      cam.y -= dyStage / scale();
      place();
    },
    zoomBy(f, atX, atY) {
      moveTo = null;
      const zoom = Math.max(1, Math.min(MAX_ZOOM, cam.zoom * f));
      if (zoom === cam.zoom) return;
      if (Number.isFinite(atX) && Number.isFinite(atY)) {
        // Work from the previous transform before clamping. A preliminary clamp
        // at a boundary would otherwise move the point under the mouse.
        const change = 1 / scale() - 1 / (baseScale() * zoom);
        cam.x += (atX - area.x - area.w / 2) * change;
        cam.y += (atY - area.y - area.h / 2) * change;
      }
      cam.zoom = zoom;
      place();
    },
    tapEdge(x, y) {
      const edge = edges.find((a) => Math.abs(x - a.x) < a.size && Math.abs(y - a.y) <= a.size / 2);
      if (!edge) return false;
      showSpots([edge.id], { seconds: 2 });
      return true;
    },
    setHover(id) {
      if (hover !== id) dirty = true;
      hover = id;
    },
    focusSpot(id) {
      hover = id;
      dirty = true;
      frame([id]);
    },
    update(dt) {
      refreshEvidence();
      if (moveTo) advance(game.reducedMotion ? 1 : 1 - Math.exp(-7 * dt));
      if (glow && game.time > glowUntil) {
        glow = null;
        dirty = true;
      }
      if (dirty || radius !== pinSize()) drawMarks();
      // Ink ripples and drifting clouds need fewer updates than the player's
      // movements. A still scene with reduced motion redraws only on input.
      const still = !!game.reducedMotion;
      if (still ? !frozen : frozen || time + 1e-6 >= nextFrame) {
        for (const effect of effects) effect(time);
        nextFrame = (Math.floor(time * 30 + 1e-6) + 1) / 30;
      }
      frozen = still;
      if (!still) time += dt;
    }
  };
}

const GOLD = 0xffdc87;
const JADE = 0x23564e;

// A round cinnabar seal for unopened testimony, a jade book for uncollected
// words. The silhouettes still differ with colour removed.
function seal(g, unopened) {
  if (unopened) {
    g.beginFill(INK, 0.65).drawCircle(0, 1, 15).endFill();
    g.beginFill(0xffe4a4, 1).drawCircle(0, 0, 13.5).endFill();
    g.beginFill(VERMILION, 1).drawCircle(0, 0, 11.8).endFill();
    g.beginFill(PAPER).moveTo(0, -8).lineTo(5.6, 0).lineTo(0, 8).lineTo(-5.6, 0).lineTo(0, -8).endFill();
  } else {
    g.beginFill(INK, 0.72).drawRoundRect(-14, -12, 28, 26, 7).endFill();
    g.beginFill(GOLD, 1).drawRoundRect(-13, -12, 26, 24, 7).endFill();
    g.beginFill(JADE, 1).drawRoundRect(-11.5, -10.5, 23, 21, 6).endFill();
    for (const d of [-1, 1]) {
      g.beginFill(PAPER).moveTo(d, -4).lineTo(d * 7.5, -6).lineTo(d * 7.5, 4.5).lineTo(d, 6.5).lineTo(d, -4).endFill();
    }
  }
}

// Small bookplate corners keep even a large clue's artwork unobstructed.
function corners(g, x, y, w, h, lit) {
  const arm = Math.min(20, w * 0.35, h * 0.35);
  for (const [width, colour] of [[6, INK], [3, lit ? GOLD : PAPER]]) {
    g.lineStyle(width, colour, width === 6 ? 0.78 : 1);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      const px = dx < 0 ? x + w + 3 : x - 3, py = dy < 0 ? y + h + 3 : y - 3;
      g.moveTo(px + arm * dx, py).lineTo(px, py).lineTo(px, py + arm * dy);
    }
  }
  g.lineStyle(0, 0, 0);
}

// A feathered wash in the same coordinate system as the original artwork.
// The gradient is built once even when its sprite drifts or changes opacity.
function wash(g, x, y, rx, ry, color, alpha) {
  const stops = [
    { offset: 0, color, alpha },
    { offset: 1, color, alpha: 0 }
  ];
  g.beginRadialGradientFill(x, y, rx, stops, ry).drawRect(x - rx, y - ry, 2 * rx, 2 * ry).endFill();
}

function contactShadow(holder, art, w, h) {
  const person = art.startsWith('f-');
  if (!person && !['p-stool', 'p-bodymat', 'p-bales', 'p-basket', 'p-stove', 'p-brazier', 'p-oiljar', 'p-sqstool'].includes(art)) return;
  const rx = person ? Math.min(w * 0.62, h * 0.27) : w * 0.61;
  const ry = Math.max(12, Math.min(h * 0.075, rx * 0.24));
  wash(holder.graphics, rx * 0.08, -ry * 0.3, rx * 1.32, ry * 1.16, 0x422610, 0.27);
  wash(holder.graphics, 0, -ry * 0.2, rx * 0.86, ry * 0.55, 0x27150a, 0.43);
}

/** One kind of moving air, drawn in code each frame. */
function makeEffect(layer, a) {
  const s = new Sprite();
  layer.addChild(s);
  const g = s.graphics;
  const rnd = (() => {
    let seed = Math.floor((a.x ?? 1) * 13 + (a.y ?? 7) * 7) || 1;
    return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  })();
  const parts = Array.from({ length: a.kind === 'flame' ? 1 : (a.count ?? 12) }, () => ({ x: rnd(), y: rnd(), p: rnd() * 6.28, v: 0.4 + rnd() }));
  // Mist, smoke and lamplight move as washes rather than opaque discs.
  if (a.kind === 'mist' || a.kind === 'smoke' || a.kind === 'flame') {
    const moving = parts.map((q) => {
      const cloud = new Sprite();
      s.addChild(cloud);
      if (a.kind === 'flame') {
        const r = a.r ?? 60;
        wash(cloud.graphics, 0, 0, 2.6 * r, 2.1 * r, 0xff992a, 0.32);
        wash(cloud.graphics, 0, 0, 0.7 * r, 0.91 * r, 0xffde92, 0.52);
        cloud.x = a.x;
        cloud.y = a.y;
      } else if (a.kind === 'mist') wash(cloud.graphics, 0, 0, 420, 50 + 55 * q.v, 0xfffaef, 0.16);
      else wash(cloud.graphics, 0, 0, 130, 160, 0x2b2622, 0.32);
      return { cloud, q };
    });
    return (t) => {
      for (const { cloud, q } of moving) {
        if (a.kind === 'flame') {
          const f = 1 + 0.09 * Math.sin(t * 11 + q.p) + 0.04 * Math.sin(t * 19);
          cloud.scaleX = cloud.scaleY = f;
        } else if (a.kind === 'mist') {
          const [x, y, w, h] = a.rect;
          cloud.x = x + ((q.x * w + t * 18 * q.v) % (w + 840)) - 420;
          cloud.y = y + q.y * h;
        } else {
          const life = (q.y + t * 0.05 * q.v) % 1;
          cloud.x = a.x + (q.x - 0.5) * 140 + life * 60;
          cloud.y = a.y - life * (a.h ?? 500);
          cloud.scaleX = cloud.scaleY = 0.32 + life;
          cloud.alpha = Math.min(1, life * 10) * (1 - life);
        }
      }
    };
  }
  const kinds = {
    water(t) {
      const [x, y, w, h] = a.rect;
      for (const q of parts) {
        const px = x + q.x * w + Math.sin(t * q.v + q.p) * 30;
        const py = y + q.y * h;
        const len = 18 + 55 * q.v;
        g.beginFill(0xfff7d6, 0.25 + 0.2 * Math.sin(t * 2 + q.p)).drawEllipse(px, py, len, 3.2).endFill();
      }
    },
    flies(t) {
      for (const q of parts) {
        const ang = t * (2 + 3 * q.v) + q.p;
        const r = 20 + 50 * q.x;
        g.beginFill(0x111111, 0.85).drawCircle(a.x + Math.cos(ang) * r, a.y + Math.sin(ang * 1.3) * r * 0.5, 3.4).endFill();
      }
    },
    dust(t) {
      const [x, y, w, h] = a.rect;
      for (const q of parts) {
        const py = y + ((q.y * h + t * 10 * q.v) % h);
        g.beginFill(0xfff3c8, 0.35 + 0.3 * Math.sin(t * 2 + q.p)).drawCircle(x + q.x * w + Math.sin(t + q.p) * 12, py, 2.5).endFill();
      }
    },
    rain(t) {
      const [x, y, w, h] = a.rect;
      for (const q of parts) {
        const py = y + ((q.y * h + t * 420 * q.v) % h);
        g.lineStyle(2, 0xdde6ee, 0.5).moveTo(x + q.x * w, py).lineTo(x + q.x * w - 8, py + 34);
      }
      g.lineStyle(0, 0, 0);
    }
  };
  const draw = kinds[a.kind] ?? (() => {});
  return (t) => {
    g.clear();
    draw(t);
  };
}
