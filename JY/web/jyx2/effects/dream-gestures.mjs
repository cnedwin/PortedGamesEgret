import { ease, foil, ivory, sat, tau } from './dream-brush.mjs';

const { sin, cos, PI } = Math;
const bell = t => 4 * sat(t) * (1 - sat(t));
const noise = i => ((Math.imul(i ^ (i >>> 8), 0x9e3779b1) >>> 0) / 4294967296);
const turn = style => Math.sign(style.rake) || 1;
const slicing = new Set(['sword', 'saber', 'claw', 'rain', 'staff']);
const piercing = new Set(['ray', 'coil', 'dragon']);

// Orbital sweeps cross from behind the body to the near side. Keep the
// opening in the coil so the dress and stance can be seen through it.
function gather(b, s, t) {
  const { count, palette: p, weight } = s;
  const load = ease(t / .64), release = sat((t - .58) / .42) ** 2;
  const radius = 24 - 16 * load + 7 * release;
  const x = 5 * load + 12 * release, n = Math.min(4, count + 1);
  const angle = turn(s) * t * 3.7;
  const focus = load * (1 - .7 * release);
  if (slicing.has(s.form)) {
    // Draw back against the direction of the coming cut, then snap through.
    const sign = turn(s);
    b.stroke(u => {
      const a = -2.1 + u * 2.7 + release * 1.3;
      return [x + 21 * sin(a), sign * (14 * cos(a) - 7), cos(a) * 14];
    }, 2.4 * weight, p, focus, angle);
  } else if (s.form === 'frost') {
    for (let i = -2; i <= 2; i++) {
      const a = i * .62 + .22, h = radius * 1.47;
      b.facet(x + cos(a) * h, sin(a) * h, 7, -9 * cos(a), -9 * sin(a), 2.3, p[0], p[2], focus);
    }
  } else if (piercing.has(s.form)) {
    for (let i = -1; i <= 1; i++) {
      b.hair(u => [x - 35 * (1 - u), (1 - u) * (i * 12 + sin(6 * u + 6 * t) * 6), 6 - 10 * u],
        i ? 1.2 : 1.9, i ? p[2] : p[3], focus);
    }
  }
  for (let i = 0; i < n; i++) {
    const arc = u => {
      const a = angle + tau * i / n + turn(s) * (u - 1) * 4.6 / n;
      const r = radius * (1.55 - u * .63);
      return [x + cos(a) * r, sin(a) * r * .63 - (1 - u) * 6, sin(a) * r * .87];
    };
    if (!i) b.stroke(arc, 1.64 * weight, p, .92, angle, 16);
    else b.hair(arc, .85, i & 1 ? p[3] : p[2], .92);
    const [mx, my, mz] = arc(.96);
    b.facet(mx - 1.6, my, mz, 3.6, -.9, .86, p[1], ivory);
  }
  for (let i = 0; i < 9; i++) {
    const u = (t + noise(23 * i + s.id)) % 1, a = i * 2.4 + angle * .32;
    const r = (1 - u) * 24 + 4;
    b.facet(x + r * cos(a), .67 * r * sin(a), 5, -cos(a) * 5, -sin(a) * 3, .77,
      p[1], i % 3 ? p[2] : foil, bell(u));
  }
  b.glow(x, 0, 6, 7 + load * 6, 10, p[2], .5 * load);
  b.facet(x - 4 - release * 10, 0, 8, 9 + release * 23, 0, 1.8 * load, p[3], ivory);
  if (release > 0) {
    b.hair(u => [x - 8 + (9 + release * 19) * u, turn(s) * (1 - u) ** 2 * 10, 8],
      2 * weight, p[2], release, 10, b.light);
  }
}

function blade(b, s, t) {
  const { form, count, palette: p, weight, rake } = s;
  const saber = form === 'saber', claw = form === 'claw';
  const curl = saber ? 1.45 : claw ? .72 : 1.05;
  const side = turn(s);
  for (let i = count - 1; i >= 0; i--) {
    const local = t - i * (claw ? .018 : .062);
    if (local < -.045) continue;
    const crossed = !claw && i % 2;
    const sign = crossed ? -side : side;
    const head = .52 + .48 * ease((local + .045) * 6);
    const tail = .92 * sat(local) ** 1.34;
    const center = (i - (count - 1) / 2) * (claw ? 6 : 3.4);
    const curve = (u, offset = 0) => {
      const v = tail + (head - tail) * u;
      const a = (v - .5) * 2.95;
      const x = 36 * sin(a) + local * 9 - 3;
      const y = sign * (curl * (cos(a) - .64) * 24 - rake * sin(a) * .51 + offset);
      return [x, y + center, 3 + 7 * cos(a) - 8 * sin(a)];
    };
    const alpha = (i ? .74 : 1) * (1 - sat(local) * .7);
    b.stroke(curve, (claw ? 1.65 : saber ? 5.25 : 3.32) * weight * (i ? .73 : 1), p, alpha, local * 9 + i);
    if (i) continue;
    // Flying white: broken filaments diverge from the heel of the cut.
    for (let k = 0; k < 5; k++) {
      const start = .035 * k, end = .98 - .09 * k;
      b.hair(u => curve(start + u * (end - start), (k & 1 ? -1 : 1) * (3 + k * 1.3) * (1.14 - u)),
        k === 1 ? .99 : .54, [p[3], p[0], ivory, p[2], p[1]][k], alpha);
    }
    const [x, y, z] = curve(1);
    b.glow(x, y, z, 10, 6, p[2], .68 * (1 - t));
  }
}

function palm(b, s, t) {
  const { count, form, palette: p, weight } = s;
  const voice = form === 'voice';
  const distance = ease(t * 1.65);
  for (let i = 0; i < count; i++) {
    const k = i / count, r = 9 + (voice ? 10 : 6) * distance + (1 - k) * 5;
    const x = -6 + distance * 22 - (k - .36) * (voice ? 48 : 29);
    const fold = u => {
      const a = (u - .5) * (voice ? 4.85 : 3.05) * turn(s);
      return [x + r * (cos(a) - .43) * (voice ? .53 : .87), r * sin(a), 5 + 12 * cos(a)];
    };
    b.stroke(fold, (voice ? 1.9 : 3.45) * weight * (1 - k * .6), p, .98 - k * .56, t * 11 + i, 20);
  }
  if (!voice) for (let i = -2; i <= 2; i++) {
    const y = i * 4, r = noise(i * 31 + s.id);
    b.hair(u => [-36 + 10 * r + u * (42 - 8 * r) + distance * 13,
      y * (1.57 - .94 * u) + sin(u * 6 + t * 5 + r * 3) * (1 - u) * 4, 4],
      i ? .62 + r * .53 : 1.7, i % 2 ? p[3] : p[2], .84);
  }
  b.glow(4 + distance * 15, 0, 8, 13, 15, p[2], .45);
}

function frost(b, s, t) {
  const { count, palette: p, weight } = s;
  const heave = ease(t * 3);
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1), h = sat(.34 + (t - i * .023) * 4);
    const x = -34 + k * 56 + t * 8, z = 4 + (i % 3) * 3;
    const y = 11 + sin(5 * k) * 3 + t * t * 7;
    const rise = (.5 + h * .5) * (17 + 17 * noise(31 + i * 6)) * (1 - .32 * t);
    const lean = (i % 2 ? .7 : .27) + s.rake / 85;
    const dx = rise * lean;
    const w = (i % 2 ? 3.9 : 5.28) * weight * (1 - t * .58);
    b.facet(x, y, z, dx, -rise, w, p[0], p[1], .98);
    b.facet(x + w * .4, y, z, dx - w * .4, -rise, w * .67, p[1], ivory);
    b.facet(x + dx * .23 - w * .42, y - rise * .33, z, dx * .76 + w * .42, -rise * .67,
      w * .18, p[2], p[3]);
    b.facet(x, y - 4, z, -3, -rise * .39, w * .6, p[1], p[3], .87);
    b.facet(x + dx - 3, y - rise + 3, z, 8, -5, 1.3, p[2], ivory, 1 - t, b.light);
  }
  b.stroke(u => [-42 + u * 82, 10 + 2 * sin(7 * u - heave * 3), 9], 2.9, p, .94, t * 8);
  b.glow(4, 7, 8, 32, 9, p[2], .58);
}

// A serpent's back is one continuous S. On the dragon, alternating gilt
// chevrons move down the spine, with horns, an open jaw and two whiskers
// following the head independently of the tail.
function coil(b, s, t) {
  const { form, count, palette: p, weight } = s;
  const dragon = form === 'dragon';
  const x = 14 + ease(t * 2) * 15, y = -3 - 4 * sin(t * 5);
  const wave = (u, offset = 0) => {
    const a = (1 - u) * (dragon ? 8.4 : 10.7) + t * 6;
    const h = (dragon ? 9 : 12) * sin(a) * Math.min(1, (1 - u) * 4);
    return [x - (1 - u) * 68, y * u + h + offset, 6 + 6 * cos(a)];
  };
  for (let i = 0; i < count; i++) {
    b.hair(u => wave(u, (i % 2 ? -1 : 1) * (i * 1.9 + 2) * (1 - u * u)),
      i ? .65 : 1.42, i & 1 ? p[3] : p[1], .86, 28);
  }
  b.stroke(wave, (dragon ? 4.2 : 3.1) * weight, p, .97, t * 10, 38);
  for (let i = 0; i < 12; i++) {
    const u = .21 + .059 * i - (t * .28 % .059);
    const [cx, cy, z] = wave(u);
    b.facet(cx + 1, cy + .5, z, -4, -2.6 - sin(9 * u), .96, p[1], p[3], .88);
  }
  if (!dragon) return;
  for (let i = 0; i < 5; i++) {
    b.hair(u => [x - 18 + 20 * u, y - 5 + (i - 2) * 4 * (1 - u) + sin(u * 8 - t * 8) * 2, 7],
      1.3, i & 1 ? p[1] : p[3], .91);
  }
  b.facet(x - 9, y + 2, 9, 18, -5, 7, p[0], p[2]);
  b.facet(x - 3, y + 1, 9, 15, -2, 3.22, p[1], p[3]);
  b.facet(x - 2, y + 1, 9, 12, 4 + sin(t * 8), 2, p[0], p[2]);
  b.facet(x + 8, y - 1, 9, -1, 3.1, .93, p[3], ivory);
  for (let i = 0; i < 2; i++) {
    b.hair(u => [x + 3 - 14 * u - i * 3, y - 3 - (7 + 4 * i) * u - sin(u * 7), 9], 1.36, p[3], 1);
    b.hair(u => [x + 10 - 23 * u, y + (i ? -1 : 1) * (3 + sin(u * 7 + t * 7) * 4 + 4 * u), 10],
      .72, ivory, 1, 20);
  }
  b.facet(x - 6, y - 8, 10, 13, 4, 2.4, p[1], p[3]);
  b.facet(x + 8, y - 2, 10, 5, -2.3, 1.9, p[1], p[3]);
  b.facet(x + 9, y - 3, 10, 2, .7, .74, p[0], p[0]);
  b.facet(x - 2, y - 5, 10, 8, 2, 2, p[0], p[0]);
  b.facet(x, y - 4.8, 10, 5, 1.3, .83, ivory, ivory, 1, b.light);
  b.glow(x + 11, y - 1, 10, 10, 8, p[2], .32);
}

function pierce(b, s, t) {
  const { form, count, palette: p, weight } = s;
  const rain = form === 'rain', staff = form === 'staff';
  const head = ease(t * 4), tail = t ** 1.7;
  const n = staff ? 1 : count;
  for (let i = 0; i < n; i++) {
    const spread = (i - (n - 1) / 2) / Math.max(1, n - 1);
    const x = -45 + 22 * noise(i * 19 + s.id) + tail * 44;
    const y = spread * (rain ? 39 : 24);
    const dx = 21 + head * 21 - x - 12 * noise(i * 7);
    const dy = -y * (rain ? 1.82 : .85);
    const z = 7 + spread * 6, w = weight * (staff ? 4 : rain ? 2.1 : n === 1 ? 3.2 : 1.28);
    b.facet(x, y, z, dx, dy, w * 1.22, p[0], p[1]);
    b.facet(x + 7, y - .4, z, dx - 8, dy, w * .46, p[1], ivory, .98);
    b.facet(x - 4, y, z, dx + 6, dy, w * .32, p[2], ivory, .82, b.light);
    if (rain) b.facet(x + dx * .29 - 2, y + dy * .29 - 4, z, 4, 8, .82, p[1], p[3]);
  }
  if (form === 'ray') for (let i = 0; i < 2; i++) {
    const radius = 6 + i * 4 + 3 * sin(t * 6);
    const x = -24 + ease(t * 2) * 39 + 10 * i;
    b.stroke(u => {
      const a = (u - .5) * 4.9;
      return [x + cos(a) * radius * .43, sin(a) * radius, 3 + 11 * cos(a)];
    }, 1.5, p, .79, t * 5, 18);
  }
  for (let i = 0; i < (staff ? count : 2); i++) {
    const strand = u => {
      const a = (staff ? 12 : 5) * u - t * 10 + i * tau / (staff ? count : 2);
      return [-37 + u * 73, sin(a) * (1.3 - u) * (staff ? 12 : 8), 4 + 12 * cos(a)];
    };
    b.hair(strand, i ? .65 : 1.35, i ? p[2] : p[3], .85, 24);
  }
  b.glow(12, 0, 10, 31, 7, p[2], .48);
}

function orbit(b, s, t) {
  const { form, count, palette: p, weight } = s;
  const drain = form === 'drain', wind = form === 'wind', wheel = form === 'wheel';
  const whirl = turn(s) * (drain ? -1 : 1);
  for (let i = 0; i < count; i++) {
    const k = i / count;
    const arc = u => {
      const a = (k + t * whirl) * tau + (u - 1) * whirl * (wind ? 5.2 : 2.9);
      const r = drain ? 1 - u * .93 : wheel ? .72 : wind ? .95 - .46 * k : .48 + u * .51;
      const x = (wheel ? (k - .4) * 33 : 0) + (wind ? -8 + 17 * t : 0);
      const y = wind ? (k - .4) * -26 - 4 * u : wheel ? sin(k * tau) * 6 : 0;
      return [x + cos(a) * r * (wheel ? 21 : 34), y + sin(a) * r * (wind ? 10 : 17), 4 + sin(a) * 15];
    };
    b.stroke(arc, (wind ? 2.28 : 3.24) * weight, p, .91, t * 8 + i);
    const [x, y, z] = arc(1);
    b.facet(x - 3, y + 1, z, 6, -3, 1.38, p[1], ivory);
    b.hair(u => {
      const [px, py, pz] = arc(u);
      return [px * 1.16, py * 1.19 + 2 * sin(u * 4), pz];
    }, .71, p[3], .82, 18);
  }
  if (drain) {
    b.glow(0, 0, 9, 12, 10, p[2], .65);
    b.facet(-4, 0, 10, 9, 0, 3.9, p[0], p[1]);
  }
}

function rosette(b, s, t) {
  const { form, palette: p, count, weight } = s;
  const sun = form === 'sun', stars = form === 'stars';
  const r = .64 + ease(3 * t) * .46;
  let prev;
  for (let i = 0; i < count; i++) {
    const a = i * tau / count + t * turn(s) * 2.3;
    const x = cos(a) * r * 30, y = sin(a) * r * 16, z = 5 + sin(a) * 12;
    if (stars) {
      const [cx, cy] = [x * (.7 + .4 * noise(i * 7)), y * (.7 + .4 * noise(i * 13))];
      if (prev) b.facet(...prev, z, cx - prev[0], cy - prev[1], .81, p[1], p[2], .89);
      b.facet(cx - 12, cy + 4, z, 23, -8, 1.9, p[1], ivory);
      b.facet(cx, cy - 6, z, 0, 12, 1.2, p[2], ivory, .95, b.light);
      b.glow(cx, cy, z, 8, 7, p[2], .65);
      prev = [cx, cy];
    } else {
      const petal = u => [x * u - sin(a) * bell(u) * 7, y * u + cos(a) * bell(u) * 5, z * u];
      if (sun) b.facet(.23 * x, .23 * y, z, .9 * x, .9 * y, 2.3 * weight, p[1], p[3]);
      else b.stroke(petal, 2.54 * weight, p, .9, a, 10);
    }
  }
  if (sun) b.stroke(u => [18 * cos(tau * u), 11 * sin(tau * u), 6 + 14 * sin(tau * u)],
    3.35, p, 1, t * 9, 32);
  b.glow(0, 0, 8, 18, 14, p[2], .69);
}

function flare(b, s, t) {
  const { form, palette: p, count, weight } = s;
  const fire = form === 'fire';
  for (let i = 0; i < count; i++) {
    const dx = (i / count - .5) * 50;
    if (fire) {
      const h = 13 + 15 * noise(i * 6 + 2);
      b.stroke(u => [dx + 18 * u + sin(u * 6 + i + 8 * t) * 4, 11 - h * u, 6 + 2 * cos(i)],
        4.3 * weight, p, .92, t * 12, 14);
    } else {
      const a = tau * i / count + s.rake * .05, radius = (21 + 18 * noise(i + 11)) * (.63 + .37 * ease(t * 5));
      const bolt = u => [radius * u * cos(a) + sin(u * 14 + t * 5) * 3.8,
        radius * u * sin(a) * .5 + sin(u * 18 + t * 5 + i) * 3, 8];
      b.stroke(bolt, 2.7 * weight, p, .94, t * 6, 7);
      b.hair(bolt, .83, ivory, .9, 7, b.light);
    }
  }
  b.glow(3, 4, 9, 22, 12, p[2], .78);
}

const strokes = {
  sword: blade, saber: blade, claw: blade, voice: palm, palm, frost, dragon: coil, coil,
  staff: pierce, rain: pierce, ray: pierce, wind: orbit, vortex: orbit, drain: orbit, wheel: orbit,
  bloom: rosette, sun: rosette, stars: rosette, fire: flare, thunder: flare,
};

// First contact, displaced rim, then a delayed fan of fragments with
// independent drag and drop. The hit clock is shorter than the cast clock.
function impact(b, s, t, compact) {
  const { form, palette: p, weight, count } = s;
  const cut = slicing.has(form), thrust = piercing.has(form);
  const cold = form === 'frost', petal = form === 'bloom', fire = form === 'fire' || form === 'sun';
  const beat = (1 - sat(t * 4.5)) ** 2, spread = ease(t * 1.8);
  const n = compact ? 5 : 9 + count % 5;
  const seed = s.id * 11;
  const flash = (.23 + .62 * beat) * (compact ? .54 : 1);
  b.glow(0, 0, 10, 13 + 10 * beat, 12 + 5 * beat, p[2], flash);
  if (t < .45) {
    const w = (1 - t / .45) * weight;
    const dx = cut ? 14 : thrust ? 29 : 18, dy = cut ? turn(s) * 16 : -3;
    b.facet(-dx, -dy, 11, dx * 2, dy * 2, 2.8 * w, p[2], ivory, .97, b.light);
    b.facet(-dy * .58, dx * .58, 11, dy * 1.16, -dx * 1.16, 1.7 * w, p[3], ivory, .9, b.light);
  }
  if (!compact && cut) {
    // A second, shorter cut peels away from the line of contact.
    const split = ease((t - .08) * 3);
    for (let i = -1; i <= 1; i += 2) {
      b.hair(u => {
        const x = (u - .5) * (36 + 12 * spread);
        return [x, x * .64 * turn(s) + i * (2 + split * 8) * bell(u), 10];
      }, 1.04 * weight, i < 0 ? p[0] : p[3], .93 * (1 - t), 10);
    }
  } else if (!compact && thrust) {
    for (let i = -1; i <= 1; i += 2) {
      b.stroke(u => {
        const a = u * 4.1 + t * 1.4, r = (10 + spread * 12) * (1 - .68 * u);
        return [5 + spread * 13 - r * cos(a), i * r * sin(a), 6 + 8 * sin(a)];
      }, 1.7 * weight, p, .81 * (1 - t), t * 6, 15);
    }
  } else if (!compact && cold) {
    for (let i = 0; i < 5; i++) {
      const a = PI * (.13 + .19 * i), h = 16 + 8 * noise(i * 31);
      b.hair(u => [cos(a) * h * u + sin(11 * u) * 2, 6 - sin(a) * h * u, 8],
        1.3 * (1 - t), p[2], .92, 6);
    }
  } else if (!compact) {
    const r = 6 + 19 * spread;
    for (let i = 0; i < 2; i++) b.stroke(u => {
      const a = i * PI + u * 2.7 + t * 2;
      return [cos(a) * r, sin(a) * r * .61, 5 + 10 * sin(a)];
    }, (1 - t) * 2.3, p, .89, t * 4, 14);
  }
  for (let i = 0; i < n; i++) {
    const k = noise(seed + i * 13), life = sat((t - .115 * k) / (.64 + .36 * k));
    const angle = (thrust ? (i / n - .5) * 2.6 : cold ? -PI * (i + .5) / n :
      cut ? (i % 2 * PI + turn(s) * .75 + k - .5) : i * tau / n + k * .35) + s.rake * .014;
    const dx = cos(angle), dy = sin(angle);
    const r = (13 + k * 19) * ease(life) + 2 + 2.5 * k;
    const fall = life * life * (fire ? -13 : petal ? 3 : 11);
    const x = dx * r + (petal ? 5 * sin(i + t * 8) : 0), y = dy * r * .7 + fall;
    const z = 9 + (noise(37 * i) - .5) * r * .8;
    const h = (cold ? 15 : cut ? 11 : 9) * (1 - life) + (i % 3 ? 1.4 : 3);
    const w = (cold || petal ? 2.46 : .86 + k) * weight * (1 - life * .68);
    const spin = angle + life * (petal ? 8 : 3) * turn(s);
    b.facet(x, y, z, cos(spin) * h, sin(spin) * h * .84, w, i % 3 ? p[1] : p[0],
      i % 3 ? p[2] : p[3], 1 - life);
    if (!compact) {
      const delay = sat((t - k * .21) * 1.55);
      const trail = 4 + ease(delay) * (19 + k * 15);
      b.facet(dx * trail, dy * trail * .56 + fall, z, 4 * cos(spin), 3 * sin(spin),
        .94, p[3], ivory, 1 - delay, b.light);
    }
  }
}

export function drawGesture(b, style, phase, t, alpha = 1, compact = false) {
  b.ink.alpha = b.light.alpha = alpha;
  b.echo = compact && phase === 'trail';
  if (phase === 'hit') return impact(b, style, t, compact);
  if (phase === 'gather') return gather(b, style, t);
  strokes[style.form](b, style, t);
  if (compact) return;
  const p = style.palette;
  for (let i = 0; i < 13; i++) {
    const life = (t * .86 + noise(style.id + 19 * i)) % 1;
    const y = (noise(7 * i) - .5) * 34 + 3 * sin(i + t * 9);
    b.facet(-40 + life * 74, y, 6, 2 + i % 5, sin(i) * 2, i % 3 ? .64 : 1.2,
      i % 3 ? p[1] : p[0], i % 2 ? p[2] : p[3], bell(life));
  }
}
