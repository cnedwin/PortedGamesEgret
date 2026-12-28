import { setSortableChildren, setZIndex } from '@egret/engine/display';
// Keep animated townsfolk, effects and selection in the same world coordinates
// as the painting. The engine still renders at three-quarters of viewport size.
import { Bitmap, createSharedMaterial2D } from '@egret/engine';
import { LAYOUT } from './paint.mjs';
import { createShader2D, createShaderMaterial2D } from '@egret/engine/shader2d';
import { CELL, NEIGHBORS, POSES, PROPS, SHEET, TRADES, figure, folkFrame, paintFolk, paintProps } from './folk-art.mjs';
import { daylight, lifeContext, planDay } from './folk-life.mjs';
import { atmosphere, createMapMotion, paintMotion } from './map-motion.mjs';

const SCALE = 0.75;
const FOLK_MATERIAL = createSharedMaterial2D({ filter: 'linear' });
const AT_WORK = [
  ['farmer', new Set(['paddy', 'mulberry', 'teaGarden', 'granary']), 7],
  ['merchant', new Set(['market', 'teahouse', 'inn', 'dock', 'theatre']), 7],
  ['artisan', new Set(['brewery', 'loom', 'kiln', 'clinic', 'school']), 6]
];
const HOMES = new Set(['house', 'manor']);

function folkAtlas(game) {
  const atlas = Object.assign(document.createElement('canvas'), SHEET);
  const g = atlas.getContext('2d');
  paintFolk(g);
  paintProps(g);
  paintMotion(g);
  return game.browser.textureFromCanvas(atlas);
}

// The lamps are in county coordinates. Using the parent layer's local
// position keeps their light on the bridge when the player moves the map.
const nightWash = createShader2D({
  name: 'river-lanterns',
  uniforms: {
    dusk: { type: 'float', value: 0 },
    crossing: { type: 'vec3', value: [LAYOUT.roads.street, LAYOUT.river.y - 35, LAYOUT.river.y + LAYOUT.river.h - 10] }
  },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    float dx = abs(localPosition.x - crossing.x) - 22.0;
    float dy = min(abs(localPosition.y - crossing.y), abs(localPosition.y - crossing.z));
    float lamp = 1.0 - smoothstep(4.0, 51.0, length(vec2(dx, dy)));
    vec3 shade = color.rgb * vec3(0.52, 0.67, 0.84) + vec3(0.035, 0.06, 0.10);
    vec3 amber = color.rgb * vec3(1.0, 0.86, 0.62) + vec3(0.16, 0.08, 0.02);
    return vec4(mix(color.rgb, mix(shade, amber, lamp), dusk), color.a);
  }`
});

export function createView(game) {
  const root = game.sprite(() => {}, game.world);
  root.scaleX = root.scaleY = SCALE;
  const walkLayer = game.sprite(() => {}, root),
    skyLayer = game.sprite(() => {}, root),
    cloudLayer = game.sprite(undefined, root),
    celebrations = game.sprite(undefined, root),
    fxLayer = game.sprite(() => {}, root);
  const peopleLayer = game.sprite(undefined, walkLayer);
  setSortableChildren(peopleLayer, true);
  const lanterns = createShaderMaterial2D(game.scope, { shader: nightWash });
  const random = Math.random;
  function setCamera(x, y, zoom = 1) {
    root.scaleX = root.scaleY = SCALE * zoom;
    root.x = game.screen.x - x * root.scaleX;
    root.y = game.screen.y - y * root.scaleY;
    cloudLayer.x = x;
    cloudLayer.y = y;
    cloudLayer.scaleX = cloudLayer.scaleY = 1 / root.scaleX;
  }

  // ——— People ———
  const walkers = new Map();
  let activityKey = '', activity = [], atlas, atlasPending, motion;
  let season = 0, night = 0;
  let county, hour = 10, weather = 'clear';
  const clouds = atmosphere(stamp, cloudLayer);
  const sky = () => ({ hour, weather, ...clouds.status() });

  function setLife(next = {}) {
    const previous = daylight(hour);
    if (Number.isFinite(next.hour)) hour = ((next.hour % 24) + 24) % 24;
    const forecast = next.weather === undefined ? weather : ['mist', 'rain', 'snow'].includes(next.weather) ? next.weather : 'clear';
    const changed = previous !== daylight(hour) || weather !== forecast;
    if (weather !== forecast) motion?.setWeather(season, night, forecast);
    weather = forecast;
    if (atlas) clouds.select(weather, game.reducedMotion);
    if (changed && county) setCountyActivity(county);
  }

  function stepFrame(walker, frame) {
    if (walker.frame === frame) return;
    walker.frame = frame;
    walker.body.sourceRect = folkFrame(walker.slot, frame);
  }

  function stamp(frame, layer) {
    const picture = game.scope.use(new Bitmap(atlas));
    picture.sharedMaterial = FOLK_MATERIAL;
    if (frame) {
      picture.sourceRect = frame;
      picture.anchorOffsetX = frame.width / 2;
      picture.anchorOffsetY = frame.height / 2;
    }
    layer.addChild(picture);
    return picture;
  }

  function createWalker(entry) {
    const { role, home, variant, id } = entry;
    const { slot, size } = figure(role, variant, id);
    const scale = size / CELL.density;
    const body = stamp(null, peopleLayer);
    body.anchorOffsetX = CELL.width / 2;
    body.anchorOffsetY = CELL.feet;
    body.scaleY = scale;
    const pace = role === 'guard' ? 1.16 : role === 'merchant' ? 1.24 : role === 'farmer' ? .86 : 1;
    return { body, role, id, order: 0, slot, scale, baseScale: scale, home, frame: -1, gait: random() * .54,
      speed: (14 + random() * 10) * pace, wait: 0 };
  }

  function placeProp(w, prop) {
    if (!prop?.visible) return;
    prop.x = w.body.x;
    prop.y = w.body.y + (w.frame === 2 ? -w.scale * 2 : 0);
    prop.scaleX = w.body.scaleX;
    prop.scaleY = w.scale;
  }

  function placeProps(w) {
    // Sort by the feet, never by a bobbing umbrella or letter. Each walker
    // keeps its three layers adjacent when crossing another villager.
    const depth = (Math.round(w.body.y * 16) * 32 + w.order) * 3;
    setZIndex(w.body, depth);
    if (w.carry) setZIndex(w.carry, depth + 1);
    if (w.badge) setZIndex(w.badge, depth + 2);
    placeProp(w, w.carry);
    placeProp(w, w.badge);
  }

  function accessory(w, key, type) {
    if (!type || !w.body.visible) {
      if (w[key]) w[key].visible = false;
      return;
    }
    const frame = type === 'umbrella' ? PROPS.umbrella[w.slot % 3] : PROPS[type];
    const node = w[key] ??= stamp(null, peopleLayer);
    node.sourceRect = frame.rect;
    node.anchorOffsetX = frame.rect.width / 2;
    node.anchorOffsetY = frame.foot + (type === 'letter' && w.plan.prop === 'umbrella' ? 34 : 0);
    node.visible = true;
  }

  function assignRound(w, plan) {
    const previous = w.plan;
    w.plan = plan;
    w.body.visible = plan.visible;
    w.scale = w.baseScale * plan.scale;
    w.body.scaleY = w.scale;
    w.body.scaleX = (w.body.scaleX < 0 ? -1 : 1) * w.scale;
    if (!previous || JSON.stringify(w.path) !== JSON.stringify(plan.path)) {
      w.path = plan.path;
      w.leg = 0;
      const [from, to] = w.path;
      const along = random() * .86;
      w.body.x = from[0] + (to[0] - from[0]) * along;
      w.body.y = from[1] + (to[1] - from[1]) * along;
      w.body.scaleX = (from[0] > to[0] ? -1 : 1) * w.scale;
      w.wait = 0;
      stepFrame(w, 0);
    }
    if (plan.affinity > (previous?.affinity ?? 0) || plan.action === 'deliver') {
      w.wait = 2;
      stepFrame(w, POSES.greet);
    }
    accessory(w, 'carry', plan.prop);
    accessory(w, 'badge', plan.badge);
    placeProps(w);
  }

  function syncWalkers() {
    const desired = new Set(activity.map((entry) => entry.key));
    for (const [key, walker] of walkers) {
      if (desired.has(key)) continue;
      game.remove(walker.body);
      if (walker.carry) game.remove(walker.carry);
      if (walker.badge) game.remove(walker.badge);
      walkers.delete(key);
    }
    for (const [order, entry] of activity.entries()) {
      if (!walkers.has(entry.key)) walkers.set(entry.key, createWalker(entry));
      const walker = walkers.get(entry.key);
      walker.order = order;
      assignRound(walker, entry.plan);
    }
  }

  function setCountyActivity(state) {
    county = state;
    const pop = Math.max(0, state.pop || 0);
    const count = Math.min(28, Math.floor(Math.sqrt(pop)) + 5, Math.ceil(pop));
    const anchors = AT_WORK.map(([role, kinds, limit]) => [role, [], limit, kinds]);
    const homes = [];
    state.plots.forEach(({ kind, level }, index) => {
      if (!kind || level < 1) return;
      if (HOMES.has(kind)) homes.push(index);
      for (const [, ids, , kinds] of anchors) {
        if (kinds.has(kind)) ids.push(index);
      }
    });
    const guards = [];
    for (const [side, strength] of state.defence.troops.entries()) {
      if (strength) guards.push(side);
    }
    if (state.defence.camp) guards.push(4);
    anchors.push(['guard', guards, 5]);
    const wants = [];
    const capacity = Math.min(Math.ceil(count * .68), Math.max(0, count - NEIGHBORS.length));
    // Give each trade a visible worker before assigning a second to a busier street.
    for (let pass = 0; pass < 7 && wants.length < capacity; pass++) {
      for (const [role, ids, limit] of anchors) {
        if (pass >= ids.length || pass >= limit || wants.length >= capacity) continue;
        const id = ids[pass];
        const home = role !== 'guard' ? LAYOUT.plots[id] : id === 4 ? LAYOUT.camp : LAYOUT.gates[id];
        wants.push({ role, home, key: role + id, variant: (id + pass) % 3 });
      }
    }
    // The four letter writers occupy existing resident slots. Their day jobs
    // do not create a second workforce or a second census entry.
    for (let id = 0; id < NEIGHBORS.length && wants.length < count; id++) {
      wants.push({ role: 'resident', id, key: 'neighbor' + id });
    }
    for (let i = 0; wants.length < count; i++) {
      const id = i % 3 === 0 ? homes[Math.floor(i / 3)] : undefined;
      wants.push({ role: 'resident', relative: i < NEIGHBORS.length ? i : undefined, home: LAYOUT.plots[id], key: 'resident' + i + ':' + (id ?? ''), variant: i % 3 });
    }
    const context = lifeContext(state, daylight(hour), weather);
    wants.forEach((entry, i) => { entry.plan = planDay(entry, context, i); });
    const key = JSON.stringify(wants.map((entry) => [entry.key, entry.variant, entry.plan]));
    if (key === activityKey) return;
    activityKey = key;
    activity = wants;
    if (atlas) {
      syncWalkers();
    } else if (!atlasPending && activity.length) {
      atlasPending = folkAtlas(game).then((lease) => {
        atlas = lease;
        motion = createMapMotion(stamp, walkLayer, skyLayer, celebrations);
        motion.setWeather(season, night, weather);
        clouds.select(weather, game.reducedMotion);
        clouds.advance(0, game.screen);
        motion.update(0, game.reducedMotion);
        syncWalkers();
      }).catch((error) => console.error('County people:', error));
    }
  }

  function countyActivity() {
    const counts = Object.fromEntries(TRADES.map((role) => [role, 0]));
    for (const walker of walkers.values()) counts[walker.role]++;
    return { total: walkers.size, ...counts };
  }

  function people() {
    const result = [];
    for (const [id, role] of NEIGHBORS.entries()) {
      const walker = walkers.get('neighbor' + id);
      if (!walker?.body.visible) continue;
      const { x, y } = walker.body;
      // Exclude projecting sleeves and tools from the optional body hit area.
      result.push({ id, role, x, y, w: 42 * walker.scale, h: 90 * walker.scale, action: walker.plan.action,
        affinity: walker.plan.affinity, phase: walker.plan.phase, prop: walker.plan.prop, badge: walker.plan.badge });
    }
    return result;
  }

  function personAt(x, y, padding = 0) {
    return people().filter((p) => Math.abs(p.x - x) <= p.w / 2 + padding &&
      y <= p.y + padding && y >= p.y - p.h - padding).sort((a, b) => b.y - a.y)[0] ?? null;
  }

  function setWeather(nextSeason, nextNight) {
    if (season === nextSeason && night === nextNight) return;
    season = nextSeason;
    night = nextNight;
    // At noon keep the stock atlas path. Sky, labels and hit areas never
    // inherit the wash that falls on the villagers, boats and their wakes.
    if (night > 0) {
      walkLayer.material = lanterns;
      walkLayer.setShaderParameter('dusk', night);
    } else if (walkLayer.material) {
      walkLayer.setShaderParameter('dusk', undefined);
      walkLayer.material = null;
    }
    motion?.setWeather(season, night, weather);
  }

  // ——— Focus ———
  const routes = game.sprite(() => {}, fxLayer);
  const post = [0x995021, 0x21605a].map((color, i) => {
    const wood = game.sprite(g => {
      g.beginFill(0x3f2e21, .4).drawRoundRect(-12, 23, 30, 7, 6).endFill()
        .beginFill(0x62391d).drawRect(-4, 3, 8, 24).endFill()
        .beginFill(0xefba64).drawRect(-2, 3, 2, 21).endFill()
        .beginFill(0x512f20).drawRoundRect(-25, -26, 50, 44, 8).endFill()
        .beginFill(0xffdc93).drawRoundRect(-23, -24, 46, 39, 6).endFill()
        .beginFill(color).drawRoundRect(-20, -21, 40, 33, 5).endFill();
    }, fxLayer);
    wood.visible = false;
    const label = game.text(String(i + 1), { x: 0, y: -4, size: 29, color: 0xfff7d2, bold: true, align: 'center', baseline: 'middle', layer: wood });
    return { wood, label };
  });
  let routeKey;
  function markSites(sites, labels) {
    if (labels) post.forEach(({ label }, i) => { if (label.text !== labels[i]) label.text = labels[i]; });
    const key = JSON.stringify(sites.map(({ key, paddy, home }) => [key, paddy, home]));
    if (routeKey === key) return;
    routeKey = key;
    const center = id => {
      const r = LAYOUT.plots[id];
      return [r.x + r.w / 2, r.y + r.h / 2];
    };
    const g = routes.graphics.clear();
    post.forEach(({ wood: pin }, i) => {
      pin.visible = !!sites[i];
      if (!pin.visible) return;
      const { key, paddy, home } = sites[i];
      const [x, y] = center(key);
      pin.x = x;
      pin.y = y;
      if (paddy !== null) {
        const [px, py] = center(paddy);
        const bend = (i ? 1 : -1) * 22;
        for (const [size, color] of [[6, 0x734224], [3, 0xffdc78]]) {
          g.lineStyle(size, color, .94).moveTo(x, y).lineTo(x + (px - x) * .32, y + (py - y) * .32 + bend)
            .lineTo(px, py);
        }
        g.lineStyle(3, 0xffdc78).drawCircle(px, py, 10);
      }
      if (home !== null) {
        const [hx, hy] = center(home);
        const dx = hx - x, dy = hy - y;
        const count = Math.ceil(Math.hypot(dx, dy) / 39) + 1;
        const puff = t => [x + dx * t, y + dy * t - Math.sin(t * Math.PI) * 33];
        for (let j = 1; j < count; j++) {
          const t = j / count, [a, b] = puff(t);
          const [c, d] = puff(t + .46 / count);
          g.lineStyle(6 - t * 3, 0x39454b, .78).moveTo(a, b).lineTo((c + a) / 2, (d + b) / 2 - 5).lineTo(c, d);
          g.lineStyle(2, 0xfaf1db, .8).moveTo(a, b - 3).lineTo((c + a) / 2, (d + b) / 2 - 8);
        }
      }
    });
  }
  const outline = game.sprite(() => {}, fxLayer);
  function focus(rect) {
    outline.visible = Boolean(rect);
    if (!rect) return;
    outline.x = rect.x;
    outline.y = rect.y;
    const g = outline.graphics;
    g.clear();
    // Four bars, a frame round the plot.
    for (const [x, y, w, h] of [[0, 0, rect.w, 3], [0, rect.h - 3, rect.w, 3], [0, 0, 3, rect.h], [rect.w - 3, 0, 3, rect.h]]) g.beginFill(0xe2b45a).drawRect(x, y, w, h).endFill();
  }

  // ——— Each frame ———
  function update(dt) {
    motion?.update(dt, game.reducedMotion);
    if (atlas) {
      clouds.select(weather, game.reducedMotion);
      clouds.advance(dt, game.screen);
    }
    if (game.reducedMotion) return;
    for (const w of walkers.values()) {
      if (!w.body.visible) continue;
      if (w.wait > 0) {
        w.wait -= dt;
        continue;
      }
      if (w.leg + 1 === w.path.length) w.leg = 0;
      const target = w.path[w.leg + 1];
      const dx = target[0] - w.body.x,
        dy = target[1] - w.body.y,
        d = Math.hypot(dx, dy),
        step = w.speed * w.plan.pace * dt;
      if (Math.abs(dx) > 1) w.body.scaleX = Math.sign(dx) * w.scale;
      if (d <= step) {
        [w.body.x, w.body.y] = target;
        w.leg++;
        const { affinity, action } = w.plan;
        const greet = action === 'deliver' || (affinity > 0 && w.leg === 1);
        const working = action !== 'walk' && action !== 'patrol' && action !== 'home';
        if (action === 'listen' || action === 'share' || action === 'trade' || action === 'learn') {
          w.body.scaleX = (w.path[0][0] > w.path[1][0] ? 1 : -1) * w.scale;
        }
        stepFrame(w, greet ? POSES.greet : working ? POSES.work : 0);
        w.wait = (working || greet ? 1.25 : .28) + random() * .74;
      } else {
        w.body.x += (dx / d) * step;
        w.body.y += (dy / d) * step;
        w.gait = (w.gait + dt * (w.speed * w.plan.pace / 18)) % .7;
        stepFrame(w, Math.floor(w.gait / .7 * POSES.walk));
      }
      placeProps(w);
    }
  }

  // ——— Moments ———
  /** Words rising from a stage point. */
  function float(words, x, y, { color = 0xe2b45a, size = 26 } = {}) {
    const label = game.text(words, { x, y, size, color, align: 'center', baseline: 'middle', bold: true, stroke: 1.8, strokeColor: 0x472d1e, layer: fxLayer });
    if (game.reducedMotion) {
      game.after(1, () => game.remove(label));
      return;
    }
    game.tween(label).to({ y: y - 60, alpha: 0 }, 1.4, 'quadOut').call(() => game.remove(label));
  }
  function scatter(x, y, count, color, span) {
    if (game.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4, distance = span * (.42 + .58 * random());
      const dot = game.sprite((g) => g.beginFill(color, .84).drawCircle(0, 0, 2 + i % 3).endFill(), fxLayer);
      dot.x = x;
      dot.y = y;
      game.tween(dot).to({
        x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance - span * .28, alpha: 0
      }, .64 + random() * .24, 'quadOut').call(() => game.remove(dot));
    }
  }
  function coins(x, y, count = 16) {
    if (game.reducedMotion) return;
    if (motion) motion.burst(x, y, true, count);
    else scatter(x, y, count, 0xe2b45a, 66);
  }
  function built(rect) {
    if (game.reducedMotion) return;
    const x = rect.x + rect.w / 2, y = rect.y + rect.h / 2;
    if (motion) motion.burst(x, y, false);
    else scatter(x, y, 18, 0xfff1c8, 45);
  }
  /** A small raid on the gate, won or lost; resolves when it is over. */
  async function raid(won, side = 0) {
    if (game.reducedMotion) return;
    const gate = LAYOUT.gates[side] ?? LAYOUT.gates[0];
    const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side] ?? [0, -1];
    const x = gate.x + gate.w / 2, y = gate.y + gate.h / 2;
    const foes = [];
    for (let i = 0; i < 9; i++) {
      const f = game.rect(0, -6, 8, 12, 0x3d3f46, fxLayer);
      game.rect(4, -8, 2, 14, 0xc6584a, f);
      const stagger = (i - 4) * 16;
      f.x = x + dx * 116 - dy * stagger;
      f.y = y + dy * 116 + dx * stagger;
      foes.push(f);
      game.tween(f).to({ x: x + dx * 26 - dy * stagger * .5, y: y + dy * 26 + dx * stagger * .5 }, 2.2 + random() * 0.6, 'quadInOut');
    }
    for (let k = 0; k < 10; k++) {
      game.after(0.6 + k * 0.18, () => {
        const arrow = game.rect(0, 0, 12, 2, 0x4c5a5c, fxLayer);
        const offset = (random() - .5) * 57;
        arrow.x = x - dy * offset;
        arrow.y = y + dx * offset;
        arrow.rotation = Math.atan2(dy, dx) * 180 / Math.PI;
        game.tween(arrow).to({ x: arrow.x + dx * 78, y: arrow.y + dy * 78 }, 0.5).call(() => game.remove(arrow));
      });
    }
    await game.wait(3);
    scatter(x, y, 30, won ? 0xe2b45a : 0xc6584a, 80);
    if (!won) game.flash(0xc6584a, 0.2);
    const travel = won ? 115 : -105;
    for (const f of foes) game.tween(f).to({ x: f.x + dx * travel, y: f.y + dy * travel, alpha: 0 }, 1.2, 'quadIn').call(() => game.remove(f));
    await game.wait(1.3);
  }

  return { update, setCamera, setCountyActivity, activity: countyActivity, people, personAt, setLife, setWeather, sky, focus, markSites, float, coins, built, raid };
}
