// Paint the river, swallows, seasons and rewards in the shared atlas strip.
// Every tile has a transparent gutter for linear sampling. All sizes are in world pixels.
import { pleasureBoat } from './county-landscape.mjs';
import { CORE_BOUNDS, LAYOUT, MAP } from './paint.mjs';

const tile = (x, y, width, height) => ({ x, y, width, height });
const hulls = [tile(0, 240, 110, 80), tile(110, 240, 110, 80)];
const wake = tile(222, 242, 82, 30);
const birds = Array.from({ length: 4 }, (_, i) => tile(224 + i * 42, 280, 42, 38));
const wave = tile(310, 244, 60, 20);
const ring = tile(376, 242, 100, 34);
const coin = tile(200, 322, 22, 22);
const gleam = tile(228, 322, 30, 30);
const motes = Array.from({ length: 8 }, (_, i) => tile(24 * i, 322, 24, 24));
const tau = Math.PI * 2;

function oval(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  g.fill();
}

export function paintMotion(g) {
  paintSky(g);
  hulls.forEach(({ x, y }, i) => pleasureBoat(g, x + 55, y + 62, .92, true, !i));
  g.save();
  g.lineCap = 'round';
  // The moving wake and the free currents have different profiles.
  {
    const { x, y, width, height } = wake;
    for (const sign of [-1, 1]) {
      const cy = y + height / 2;
      g.strokeStyle = sign < 0 ? '#d8fff1bd' : '#fffbe1d9';
      g.lineWidth = 1.75;
      g.beginPath();
      g.moveTo(x + 4, cy + sign * (height / 2 - 5));
      g.quadraticCurveTo(x + width * .6, cy + sign * 2, x + width - 4, cy);
      g.stroke();
      oval(g, x + width * .4, cy + sign * (height / 2 - 4), 6, .75, '#fffae4d0');
    }
  }
  g.save();
  g.translate(wave.x, wave.y);
  g.lineWidth = 1.5;
  g.strokeStyle = '#eefde8dc';
  g.beginPath();
  g.moveTo(4, 8);
  g.bezierCurveTo(12, 8, 20, 4, 35, 7);
  g.moveTo(23, 12);
  g.quadraticCurveTo(31, 14, 48, 12);
  g.stroke();
  oval(g, 52, 10, 3, 1, '#fffdecdd');
  oval(g, 13, 13, 3, .8, '#c4ebdfbf');
  g.restore();
  g.strokeStyle = '#ffe18f';
  g.lineWidth = 2.5;
  g.beginPath();
  g.ellipse(ring.x + 50, ring.y + 17, 46, 13, 0, 0, tau);
  g.stroke();
  birds.forEach(({ x, y }, frame) => {
    const lift = [-14, -3, 11, 1][frame];
    g.save();
    g.translate(x + 21, y + 19);
    g.beginPath();
    g.moveTo(4, 0);
    g.quadraticCurveTo(-1, lift * .8, -14, lift);
    g.quadraticCurveTo(-1, lift * .45, -4, 0);
    g.lineTo(-17, 7);
    g.lineTo(-9, 1);
    g.lineTo(-17, -3);
    g.quadraticCurveTo(-2, 1, 3, -2);
    g.quadraticCurveTo(13, lift * .85, 18, lift * .74);
    g.lineTo(7, 0);
    g.strokeStyle = '#fff7d37d';
    g.lineWidth = 1.3;
    g.stroke();
    g.fillStyle = '#283c43';
    g.fill();
    oval(g, 3, 0, 6, 2.8, '#293c45');
    oval(g, 3, 1.4, 4.2, 1.3, '#ffefd3');
    oval(g, 8, -.8, 2.2, 2.1, '#25323b');
    oval(g, 8, .6, 1.4, .9, '#dc8250');
    g.restore();
  });
  motes.forEach(({ x, y }, i) => {
    g.save();
    g.translate(x + 12, y + 12);
    if (i < 4) {
      const ink = ['#e78297', '#ffd6d4', '#c56638', '#eda447'][i];
      g.beginPath();
      g.moveTo(-8, 1);
      if (i < 2) {
        g.bezierCurveTo(-4, -6, 6, -8, 7, -3);
        g.lineTo(5, -1);
        g.quadraticCurveTo(12, 0, 5, 4);
        g.quadraticCurveTo(-1, 6, -8, 1);
      } else {
        g.bezierCurveTo(-6, -5, 0, -7, 8, -2);
        g.quadraticCurveTo(4, 5, -4, 4);
      }
      g.closePath();
      g.fillStyle = ink;
      g.fill();
      g.strokeStyle = i < 2 ? '#bc655476' : '#82351a84';
      g.lineWidth = .9;
      g.stroke();
      g.beginPath();
      g.moveTo(-5, 1);
      g.quadraticCurveTo(-1, -1, 5, -1);
      g.strokeStyle = '#fff6c1ac';
      g.stroke();
    } else if (i < 6) {
      oval(g, 1, 1, 4, 4, '#7f9ab292');
      oval(g, 0, 0, 3.6, 3.6, '#feffff');
    } else {
      oval(g, 0, 0, 9, 9, '#e0ff831e');
      oval(g, 0, 0, 5, 5, '#fff88152');
      oval(g, 0, 0, 2.5, 2.5, '#ffffb5');
    }
    g.restore();
  });
  const cx = coin.x + 11, cy = coin.y + 11;
  oval(g, cx, cy + .7, 8.8, 8.8, '#804620');
  oval(g, cx, cy - .5, 8.2, 8.2, '#ffdc75');
  oval(g, cx, cy, 6.5, 6.5, '#d88b29');
  g.fillStyle = '#ffe894';
  g.fillRect(cx - 3.4, cy - 3.4, 6.8, 6.8);
  g.fillStyle = '#935024';
  g.fillRect(cx - 2, cy - 2, 4, 4);
  oval(g, cx - 4, cy - 5.3, 2.8, 1.1, '#fffce5');
  g.translate(gleam.x + 15, gleam.y + 15);
  oval(g, 0, 0, 10, 10, '#ffdc713d');
  g.beginPath();
  g.moveTo(0, -13);
  g.quadraticCurveTo(1.7, -1.7, 12, 0);
  g.quadraticCurveTo(1.7, 1.7, 0, 13);
  g.quadraticCurveTo(-1.7, 1.7, -12, 0);
  g.quadraticCurveTo(-1.7, -1.7, 0, -13);
  g.closePath();
  g.strokeStyle = '#d78a26';
  g.lineWidth = .85;
  g.stroke();
  g.fillStyle = '#fff8ce';
  g.fill();
  g.restore();
}


// A handful of brush marks per stamp, in the open gutters of the shared sheet.
// Several speeds and depths break up the repeating pattern on a long pan.
const rain = tile(1028, 227, 120, 126);
const powder = tile(490, 338, 130, 27);
const haze = tile(632, 338, 375, 27);

function paintSky(g) {
  g.save();
  g.translate(rain.x, rain.y);
  g.lineCap = 'round';
  for (const [x, y, length] of [[14, 5, 17], [34, 78, 24], [52, 37, 14], [83, 99, 23], [104, 51, 22], [112, 9, 13]]) {
    const tail = g.createLinearGradient(x, y, x - length * .22, y + length);
    tail.addColorStop(0, '#cfe3e800');
    tail.addColorStop(.7, '#d3e8eeaa');
    tail.addColorStop(1, '#ffffffec');
    g.strokeStyle = tail;
    g.lineWidth = length > 20 ? 1.75 : 1.25;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - length * .22, y + length);
    g.stroke();
  }
  g.restore();
  for (const [x, y, r] of [[7, 16, 2], [37, 5, 1.6], [80, 20, 3], [120, 10, 2.4]]) {
    oval(g, powder.x + x + .9, powder.y + y + .9, r, r, '#7998af99');
    oval(g, powder.x + x, powder.y + y, r, r, '#f2fcff');
  }
  g.save();
  g.translate(haze.x, haze.y);
  for (const [x, y, w, h] of [[92, 17, 90, 8], [156, 14, 114, 11], [233, 13, 108, 8], [294, 9, 78, 7]]) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    const cloud = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    cloud.addColorStop(0, '#eff9f2ad');
    cloud.addColorStop(.54, '#f1f8ed52');
    cloud.addColorStop(1, '#f7fcf300');
    g.fillStyle = cloud;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  g.restore();
}

const cover = { rain: 44, snow: 40, mist: 7, clear: 0 };
const wrap = (n, span) => ((n % span) + span) % span;

/** Screen-space rain and mist sit below map feedback and native controls.
 * No stamp is allocated until needed. A change of weather reuses the pool. */
export function atmosphere(make, layer) {
  const pool = [];
  let visible = 0, mode, time = 0;
  function select(next, reduced) {
    const count = reduced ? 0 : cover[next];
    if (mode === next && count === visible) return;
    mode = next;
    visible = count;
    layer.visible = count > 0;
    for (let i = 0; i < Math.max(count, pool.length); i++) {
      if (i >= count) { pool[i].node.visible = false; continue; }
      const tile = mode === 'mist' ? haze : mode === 'rain' ? rain : i % 3 === 0 ? motes[4] : powder;
      if (!pool[i]) {
        pool.push({ node: make(tile, layer), depth: .52 + Math.random() * .58, phase: Math.random() * tau,
          u: (.13 + i * .618034) % 1, v: (.39 + i * .414214) % 1 });
      }
      const { node } = pool[i];
      node.sourceRect = tile;
      node.anchorOffsetX = tile.width / 2;
      node.anchorOffsetY = tile.height / 2;
      node.visible = true;
    }
  }

  function advance(dt, screen) {
    if (!visible) return;
    time += dt;
    const { width, height } = screen;
    for (let i = 0; i < visible; i++) {
      const { node, depth, phase, u, v } = pool[i];
      if (mode === 'mist') {
        const size = width * (.6 + .47 * depth);
        const sweep = wrap(time * (8 + depth * 7) + u * (width + size), width + size);
        node.x = sweep - size * .5;
        node.y = height * (.13 + v * .72) + Math.sin(time * .16 + phase) * 10;
        node.scaleX = size / haze.width;
        node.scaleY = height * (.12 + depth * .07) / haze.height;
        node.rotation = -3 + depth * 3;
        node.alpha = .22 + .09 * Math.sin(time * .21 + phase);
      } else {
        const wet = mode === 'rain';
        const distance = time * depth * (wet ? 465 : 38);
        const drift = wet ? -distance * .22 : distance * .3 + Math.sin(time * 1.3 + phase) * 16;
        node.x = wrap(u * (width + 120) + drift, width + 120) - 60;
        node.y = wrap(v * (height + 140) + distance, height + 140) - 70;
        node.scaleX = node.scaleY = depth;
        node.rotation = wet ? 0 : phase * 56 + time * (i % 2 ? 8 : -6);
        node.alpha = wet ? .38 + depth * .42 : .65 + depth * .28;
      }
    }
  }
  const status = () => ({ visible: visible > 0, count: visible, capacity: pool.length });
  return { select, advance, status };
}

const clamp = (x) => Math.min(1, Math.max(0, x));
const river = LAYOUT.river;
const bridge = LAYOUT.roads.street;
const offBridge = (x, margin) => clamp((Math.abs(x - bridge) - 36 - margin) / 22);

export function createMapMotion(make, walk, sky, effects) {
  const random = Math.random;
  let clock = 0, season = 0, dark = false, still, clear = true;
  const boats = hulls.map((frame, i) => {
    const trail = make(wake, walk), ship = make(frame, walk);
    const direction = i ? -1 : 1;
    ship.anchorOffsetY = 62;
    ship.scaleX = direction;
    ship.x = CORE_BOUNDS.x + (i ? 1350 : 385);
    ship.y = river.y + (i ? 86 : 59);
    trail.visible = false;
    return { ship, trail, direction, lane: ship.y, speed: i ? -15 : 19 };
  });
  const currents = Array.from({ length: 10 }, (_, i) => ({
    node: make(wave, sky), x: (i + random()) * MAP.width / 10, y: river.y + 24 + random() * 86, phase: random() * tau
  }));
  const flock = [0, 1, 2].map((i) => ({ bird: make(birds[0], sky), frame: 0, offset: i * 49 }));
  const air = Array.from({ length: 20 }, (_, i) => ({
    node: make(motes[i % 2], sky), phase: random() * tau, size: .53 + random() * .52,
    x: i % 4 ? CORE_BOUNDS.x + random() * CORE_BOUNDS.width : random() * MAP.width, y: 110 + random() * (MAP.height - 110)
  }));
  function setWeather(nextSeason, night, forecast = 'clear') {
    clear = forecast === 'clear';
    season = nextSeason;
    dark = night > .5;
    const slot = season === 0 ? 0 : season === 2 ? 2 : season === 3 ? 4 : 6;
    for (const { bird } of flock) bird.visible = clear && !dark && season !== 3;
    air.forEach((m, i) => {
      m.node.sourceRect = motes[slot + i % 2];
      m.node.visible = clear && (season !== 1 || dark) && season !== 3;
      if (season === 1) m.y = i % 2 ? river.y - 72 + random() * 155 : 310 + random() * 620;
    });
  }

  function riverLife(dt) {
    for (const { ship, trail, direction, lane, speed } of boats) {
      const bob = clock * 1.75 + direction;
      ship.x += speed * dt * (1 + Math.sin(bob * .47) * .09);
      if (ship.x > MAP.width + 120) ship.x = -120;
      if (ship.x < -120) ship.x = MAP.width + 120;
      ship.y = lane + 1.5 * Math.sin(bob);
      ship.rotation = direction * 1.35 * Math.sin(bob + 1);
      ship.alpha = offBridge(ship.x, 29);
      const length = .85 + .1 * Math.sin(bob * 2);
      trail.x = ship.x - direction * (30 + 38 * length);
      trail.y = ship.y + 4;
      trail.scaleX = direction * length;
      trail.alpha = offBridge(trail.x, 32) * (.62 + .23 * Math.sin(bob * 2));
    }
    for (const r of currents) {
      const beat = Math.sin(clock * .94 + r.phase);
      r.node.x = r.x + beat * 14;
      r.node.y = r.y;
      r.node.alpha = offBridge(r.node.x, 28) * (.09 + .58 * beat * beat);
      r.node.scaleX = .65 + .28 * beat;
    }
  }

  function weather() {
    if (!clear || season === 3) return;
    if (!dark) {
      const lead = (clock * 92 + 1040) % (MAP.width + 300) - 70;
      for (const f of flock) {
        const t = clock + f.offset * .026;
        const frame = t % 3 < 1.45 ? Math.floor(t * 11) % 4 : 1;
        if (f.frame !== frame) {
          f.bird.sourceRect = birds[frame];
          f.frame = frame;
        }
        f.bird.x = lead - f.offset;
        f.bird.y = 214 + .34 * f.offset + 36 * Math.sin(t * .9) + 6 * Math.sin(t * 2.5);
        f.bird.rotation = 15 * Math.cos(t * .9);
      }
    }
    if (season === 1 && !dark) return;
    for (const { node, x, y, phase, size } of air) {
      const t = clock + phase;
      if (season === 1) {
        node.x = x + 20 * Math.sin(t * .83);
        node.y = y + 11 * Math.cos(t * 1.3);
        node.alpha = .16 + .84 * Math.abs(Math.sin(t * 1.35)) ** 3;
        node.scaleX = node.scaleY = size;
        node.rotation = 0;
      } else {
        const fall = season === 2 ? 22 : 17;
        const turn = Math.sin(t * 2.1);
        node.x = (x + clock * size * 16 + 21 * turn) % MAP.width;
        node.y = (y + clock * size * fall + 6 * Math.sin(t * 1.35)) % MAP.height;
        node.scaleX = size;
        node.scaleY = size * (.24 + .76 * Math.abs(Math.cos(t * 2.45)));
        node.rotation = phase * 72 + turn * 39 + t * 26;
        node.alpha = .72 + .23 * turn;
      }
    }
  }

  // Reuse at most 36 sprites across overlapping celebrations, including multi-site completions.
  const sparks = [];
  let cursor = 0;
  function burst(x, y, money, count) {
    const n = money ? Math.min(18, Math.ceil(count)) : 11;
    for (let i = 0; i < n; i++) {
      const halo = !money && i === 0;
      const rect = halo ? ring : money ? coin : gleam;
      if (!sparks[cursor]) sparks.push({ node: make(rect, effects) });
      const spark = sparks[cursor];
      cursor = (cursor + 1) % 36;
      const angle = i * 2.4;
      const span = 30 + random() * 39;
      Object.assign(spark, { x, y, money, halo, age: -i * .014, duration: halo ? .68 : .74 + random() * .25,
        dx: Math.cos(angle) * span, dy: Math.sin(angle) * span * .68, lift: 42 + random() * 61 });
      spark.node.sourceRect = rect;
      spark.node.anchorOffsetX = rect.width / 2;
      spark.node.anchorOffsetY = rect.height / 2;
      spark.node.visible = false;
    }
  }
  function animateSparks(dt) {
    for (const s of sparks) {
      if (s.age >= s.duration) continue;
      s.age += dt;
      if (s.age < 0) continue;
      const sprite = s.node, t = clamp(s.age / s.duration);
      sprite.visible = t < 1;
      const ease = t * (2 - t);
      sprite.x = s.halo ? s.x : s.x + s.dx * ease;
      sprite.y = s.halo ? s.y + 13 : s.y + (s.money ? -4 * s.lift * t * (1 - t) : s.dy * ease - t * 42);
      const sparkle = .14 + Math.sin(t * Math.PI);
      sprite.scaleX = s.halo ? .25 + ease : s.money ? .18 + Math.abs(Math.cos(9 * t)) * .86 : sparkle;
      sprite.scaleY = s.money ? 1 : sprite.scaleX;
      sprite.rotation = s.halo ? 0 : (s.money ? 68 : 151) * t;
      sprite.alpha = clamp((1 - t) * (s.halo ? 1.4 : 3));
    }
  }

  function update(dt, reduced) {
    if (still !== reduced) {
      still = reduced;
      sky.visible = !still;
      for (const { trail } of boats) trail.visible = !still;
      if (still) for (const s of sparks) {
        s.age = s.duration;
        s.node.visible = false;
      }
    }
    if (still) return;
    clock += dt;
    riverLife(dt);
    weather();
    animateSparks(dt);
  }

  return { update, setWeather, burst };
}
