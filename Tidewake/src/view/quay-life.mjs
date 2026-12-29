import { Mesh3D, createGeometry3D, createLambertMaterial3D, linearColor3D } from '@egret/engine/world3d';

const { PI, sin, cos, sqrt, floor, min, max, round } = Math;
const sides = [-1, 1];
const ringX = Array.from({ length: 6 }, (_, n) => cos((n * PI) / 3)),
  ringZ = Array.from({ length: 6 }, (_, n) => sin((n * PI) / 3));
const straw = 0xf2bd61,
  indigo = 0x254053,
  amber = 0xde882f,
  jade = 0x238984,
  wine = 0xad3126;
const complexions = [0xcf8659, 0xb77652, 0x995336, 0xe5a271, 0xc2764a],
  ink = 0x342329,
  linen = 0xffead2,
  wood = 0x995128;

// Walking routes are local to the quay, in metres. Leave an extra
// metre at each end of a porter's route so the baskets can turn clear.
const walk = (x, end, y, z, coat) => ({ role: 'walker', x, end, y, z, coat });
const carry = (x, end, y, z, coat) => ({ role: 'porter', x, end, y, z, coat });
const cross = (x, y, z, finish, coat, role = 'walker') => ({ role, x, y, z, finish, coat });
const greet = (x, y, z, coat) => ({ role: 'wave', x, y, z, coat });
const deal = (x, y, z, coat) => [
  { role: 'trader', x, y, z, coat },
  { role: 'buyer', x: x + 1.02, y, z: z - 0.06, coat: indigo },
];
const crews = [
  // East Asia
  [
    carry(-1.43, 5.16, 1.49, -17.58, jade),
    walk(-13.8, -8.1, 1.49, -18, amber),
    greet(4.63, 0.84, -9.32, amber),
    ...deal(14, 1.49, -17.09, wine),
  ],
  [carry(10.2, 13.8, 1.48, -17.9, wine), ...deal(18.32, 0.84, -9.69, jade)],
  [cross(3.68, 0.84, -14.62, -10.35, jade), ...deal(6.29, 1.77, -17, amber)],
  [walk(-5.02, -2.44, 1.48, -15.09, wine), greet(2.03, 1.48, -13.88, jade)],
  // Indian Ocean
  [cross(7.72, 1.62, -17.72, -14.31, linen), ...deal(-13.4, 1.62, -12, wine)],
  [walk(8, 11.1, 1.69, -18.1, jade), greet(13, 1.69, -12, amber)],
  [walk(5.2, 7.57, 1.27, -11, linen), ...deal(17.7, 1.33, -13.4, jade)],
  [cross(-5.3, 1.12, -21, -17, amber, 'porter'), greet(-5.79, 1.12, -12.43, wine)],
  [cross(-2.7, 1.34, -26.5, -23, wine, 'porter'), ...deal(13.85, 1.23, -18.87, linen)],
  [walk(5.35, 7.05, 1.76, -13.87, jade), ...deal(9.24, 1.76, -13.73, amber)],
  [cross(-6.4, 1.48, -25.89, -22.63, linen), ...deal(10.6, 1.34, -20.7, wine)],
  [cross(-1.1, 1.27, -19.1, -16.05, wine), greet(-1.74, 1.27, -17.1, linen)],
  // Atlantic and Mediterranean
  [walk(-13.65, -10.6, 1.02, -19.5, jade), ...deal(4.5, 0.9, -13.1, wine)],
  [cross(-2.83, 0.9, -16, -13.94, amber), greet(-3.07, 0.9, -12.06, linen)],
  [walk(4.81, 8.87, 1.23, -18.5, amber), ...deal(-6.94, 0.9, -15.4, wine)],
  [walk(5.87, 7.95, 1, -19.3, linen), greet(21.63, 0.9, -16.2, jade)],
  [walk(-15.63, -10.5, 1.06, -17.2, jade), ...deal(4, 0.9, -13.74, amber)],
  [walk(3.3, 6.16, 2.11, -17.92, linen), ...deal(11.85, 2.11, -17.9, wine)],
  [cross(19.76, 0.9, -14.8, -12.68, wine), greet(-5.43, 0.9, -13.1, amber)],
  [carry(5.5, 11.8, 1, -17.1, linen), ...deal(-4.58, 0.9, -13.9, jade)],
  // Pacific approaches
  [carry(7.31, 14.51, 1.55, -14.3, wine), walk(-13.98, -6.4, 1.54, -16.7, amber), ...deal(-1.23, 1.54, -16.4, linen)],
  [cross(1.5, 1.22, -16.48, -12.75, jade), greet(6.37, 1.22, -11.31, linen)],
  [carry(6.45, 10.24, 1.22, -13.7, amber), ...deal(-5.76, 1.54, -15.12, wine)],
  [cross(5.9, 1.22, -17.34, -12.94, wine), ...deal(-2.87, 1.22, -13.6, linen)],
  [carry(-15.79, -6.2, 1.54, -19.7, jade), ...deal(1.37, 1.22, -12.8, amber)],
  [cross(2.22, 1.22, -20.5, -15.93, linen, 'porter'), greet(3.59, 1.22, -13.66, wine)],
  [cross(10.3, 1.22, -19.39, -15.29, amber), ...deal(7.88, 1.22, -13.48, jade)],
  [cross(-4.1, 1.22, -15.51, -12.48, linen), greet(-8.97, 1.24, -18.7, wine)],
];

// Each segment can swing in the forward/vertical plane. Bake the colours,
// caps and connectivity once. Only positions and normals change in place.
function market(quay, people, port) {
  let vertices,
    normals,
    cursor = 0;
  const colors = [],
    indices = [];
  let centre, ground, lane, forward, turn;

  function limb(ax, ay, bx, by, z, r, top, color, depth = 1) {
    const dx = bx - ax,
      dy = by - ay;
    const inv = 1 / sqrt(dx * dx + dy * dy);
    const slope = (r - top) * inv;
    const first = cursor / 3;
    if (!vertices) {
      const rgb = linearColor3D(color);
      for (let n = 0; n < 6; n++) {
        const j = first + n * 2,
          k = first + ((n + 1) % 6) * 2;
        indices.push(j, j + 1, k, k, j + 1, k + 1);
        if (n && n < 5) indices.push(first, j, k, first + 1, k + 1, j + 1);
        colors.push(0.7 * rgb[0], 0.7 * rgb[1], 0.7 * rgb[2], rgb[0], rgb[1], rgb[2]);
      }
      cursor += 6 * 2 * 3;
      return;
    }
    for (let n = 0; n < 6; n++) {
      const u = ringX[n],
        v = ringZ[n];
      const across = u * dy * inv,
        drop = -u * dx * inv;
      const nx = across + slope * dx * inv,
        ny = drop + slope * dy * inv,
        nz = v / depth;
      const norm = 1 / sqrt(nx * nx + ny * ny + nz * nz);
      for (let h = 0; h < 2; h++) {
        const size = h ? top : r,
          local = (h ? bx : ax) + across * size,
          lateral = z + v * depth * size;
        vertices[cursor] = centre + local * forward - lateral * turn;
        vertices[cursor + 1] = ground + (h ? by : ay) + drop * size;
        vertices[cursor + 2] = lane + local * turn + lateral * forward;
        normals[cursor] = (nx * forward - nz * turn) * norm;
        normals[cursor + 1] = ny * norm;
        normals[cursor + 2] = (nx * turn + nz * forward) * norm;
        cursor += 3;
      }
    }
  }

  function character(person, t, id) {
    const { x, end, y, z, finish, role, coat } = person;
    const skin = complexions[(id * 2 + port) % complexions.length];
    const carrier = role === 'porter';
    const wave = role === 'wave',
      trade = role === 'trader';
    const clock = t + id * 2.1;
    let angle = wave ? 1.33 : role === 'buyer' ? PI + 0.26 : 0.26;
    let swing = 0,
      reach = 0,
      free = 0,
      lift = 0;
    centre = x;
    lane = z;
    if (end !== undefined || finish !== undefined) {
      const run = end !== undefined ? end - x : finish - z;
      const steps = max(2, round(run / 0.43));
      const stride = run / steps;
      const travel = steps + 1,
        duration = travel + 4;
      const phase = (clock * (carrier ? 1.94 : 2.14) + steps * 0.33) % (2 * duration);
      const back = phase >= duration;
      const local = phase % duration;
      const pivot = min(1, max(0, (local - travel - 1) / 2.4));
      angle = (finish !== undefined ? PI / 2 : 0) + (back ? PI : 0) + PI * pivot * pivot * (3 - 2 * pivot);
      // One foot is planted on an exact paving coordinate. The opposite
      // foot clears it, taking a half-step when starting and stopping.
      const step = min(steps, floor(local)),
        u = min(1, local - step);
      const a = max(0, step - 1),
        b = min(steps, step + 1);
      // Smooth the body independently of the swinging foot: zero forward
      // speed only at the ends of the lane, not at every footfall.
      const path = step === 0 ? 0.5 * u * u : step === steps ? steps - 0.5 * (1 - u) ** 2 : step + u - 0.5;
      const offset = (back ? steps - path : path) * stride;
      if (finish !== undefined) lane += offset;
      else centre += offset;
      reach = (step - path) * stride;
      free = (a + (b - a) * u * u * (3 - 2 * u) - path) * stride;
      swing = step % 2 ? -1 : 1;
      lift = 0.124 * sin(PI * u) + 0.073 * sin(PI * pivot);
    }
    forward = cos(angle);
    turn = sin(angle);
    ground = y;

    const hip = 0.62 + 0.21 * lift;
    const shoulder = hip + 0.423 + 0.012 * sin(3.3 * clock);
    const nod = 0.019 * sin(clock * 4.4);
    const lean = carrier ? 0.081 : 0.024 + nod;
    limb(0, hip - 0.09, 0, hip + 0.17, 0, 0.167, 0.14, coat, 1.3);
    limb(0, hip + 0.13, lean, shoulder + 0.048, 0, 0.138, 0.166, coat, 1.47);
    limb(0, hip + 0.106, 0.01, hip + 0.16, 0, 0.155, 0.148, linen, 1.36);
    const head = lean + nod;
    limb(lean - 0.008, shoulder + 0.005, lean + 0.006, shoulder + 0.064, 0, 0.159, 0.115, linen, 1.15);
    limb(lean, shoulder, head, shoulder + 0.25, 0, 0.1, 0.148, skin);
    limb(head - 0.04, shoulder + 0.188, head - 0.04, shoulder + 0.316, 0, 0.159, 0.077, ink);
    limb(head + 0.105, shoulder + 0.108, head + 0.135, shoulder + 0.146, 0, 0.029, 0.02, skin);
    for (const s of sides) {
      limb(head + 0.096, shoulder + 0.145, head + 0.104, shoulder + 0.176, s * 0.059, 0.016, 0.021, ink, 1.2);
      limb(head - 0.002, shoulder + 0.092, head + 0.002, shoulder + 0.15, s * 0.11, 0.027, 0.033, skin);
    }
    if (port >= 12) {
      const felt = carrier || wave ? straw : indigo;
      limb(head, shoulder + 0.217, head, shoulder + 0.251, 0, 0.237, 0.244, felt);
      limb(head, shoulder + 0.23, head, shoulder + 0.353, 0, 0.144, 0.119, felt);
      limb(head, shoulder + 0.248, head, shoulder + 0.29, 0, 0.15, 0.14, role === 'buyer' ? amber : wine);
    } else if (carrier || wave) {
      limb(head, shoulder + 0.228, head - 0.018, shoulder + 0.39, 0, 0.318, 0.04, straw);
    } else {
      limb(head - 0.108, shoulder + 0.26, head - 0.126, shoulder + 0.352, 0, 0.075, 0.048, ink);
    }
    for (const side of sides) {
      const foot = side === swing ? free : reach;
      const ankle = 0.069 + (side === swing ? lift : 0);
      const height = hip - ankle;
      const bend = sqrt(max(0, 0.299 ** 2 - 0.25 * (foot * foot + height * height)));
      const knee = foot / 2 + bend,
        kneeY = (hip + ankle) / 2 + (bend * foot) / height;
      const legZ = side * 0.112;
      limb(0, hip, knee, kneeY, legZ, 0.106, 0.073, indigo);
      limb(knee, kneeY, foot, ankle, legZ, 0.081, 0.058, indigo);
      limb(foot - 0.055, ankle - 0.018, foot + 0.14, ankle - 0.028, legZ, 0.05, 0.042, ink, 1.56);

      let elbow = lean - 0.026 - foot * 0.72,
        down = 0.195,
        hand = elbow + 0.098 - foot * 0.54,
        drop = 0.363;
      if (carrier && side === 1) {
        elbow = 0.195;
        down = 0.116;
        hand = 0.32;
        drop = -0.038;
      } else if (wave && side === -1) {
        const raised = min(1, max(0, 0.57 + 0.95 * cos(1.32 * t)));
        down = 0.135 - 0.28 * raised;
        elbow = lean + 0.124;
        drop = down + 0.153 - 0.378 * raised;
        hand = elbow + 0.045 + 0.128 * raised * sin(t * 7.5);
      } else if ((trade || role === 'buyer') && side === (trade ? 1 : -1)) {
        const offer = 0.5 + 0.5 * sin(2 * t + (trade ? 0 : -1.34));
        elbow = lean + 0.112;
        hand = 0.23 + 0.122 * offer;
        drop = 0.24 - 0.26 * offer;
      }
      const armZ = side * 0.216;
      limb(lean, shoulder, elbow, shoulder - down, armZ, 0.093, 0.074, coat);
      limb(elbow, shoulder - down, hand, shoulder - drop, armZ, 0.069, 0.05, coat);
      limb(
        hand + (elbow - hand) * 0.25,
        shoulder - drop + (drop - down) * 0.25,
        hand,
        shoulder - drop,
        armZ,
        0.06,
        0.054,
        linen,
      );
      limb(hand, shoulder - drop + 0.031, hand + 0.014, shoulder - drop - 0.056, armZ, 0.055, 0.041, skin);
    }
    if (carrier) {
      const high = shoulder + 0.06;
      limb(-0.65, high, 0.65, high, 0.199, 0.027, 0.027, wood);
      for (const side of sides) {
        const hook = 0.615 * side,
          basket = hook + 0.047 * sin(clock * 6.1 + side) * sin((PI * lift) / 0.19);
        const bottom = high - 0.679;
        limb(hook, high, basket, bottom + 0.13, 0.199, 0.014, 0.015, wood);
        limb(basket, bottom, basket, bottom + 0.213, 0.199, 0.13, 0.183, straw);
        limb(basket, bottom + 0.188, basket, bottom + 0.222, 0.199, 0.188, 0.19, wood);
        limb(basket, bottom + 0.221, basket, bottom + 0.283, 0.199, 0.157, 0.082, side === 1 ? wine : amber);
      }
    }
  }
  function pose(t) {
    cursor = 0;
    for (let i = 0; i < people.length; i++) character(people[i], t, i);
  }
  pose(0);
  // The first traversal sizes the batch. All vertex writes, even the initial
  // pose, use the same typed buffer format as subsequent animation frames.
  vertices = new Float32Array(cursor);
  normals = new Float32Array(cursor);
  pose(0);
  const geometry = createGeometry3D({ positions: vertices, normals, colors, indices });
  const material = createLambertMaterial3D({ vertexColors: true, side: 'double' });
  const mesh = quay.addChild(new Mesh3D(geometry, material));
  mesh.name = 'Harbour • market and dock hands';
  mesh.pickable = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const position = geometry.getAttribute('position'),
    normal = geometry.getAttribute('normal');
  position.dynamic = normal.dynamic = true;
  vertices = position.data;
  normals = normal.data;
  let frame = 0;
  return (t, visible) => {
    mesh.visible = visible;
    const next = floor(t * 30);
    if (!visible || next === frame) return;
    frame = next;
    pose(frame / 30);
    position.touch();
    normal.touch();
    geometry.invalidateBounds();
  };
}

// The quay owns the batch and retires it together with the port.
export function createQuayLife() {
  let current, animate;
  return (quay, port, t, atRest) => {
    if (quay !== current) {
      current = quay;
      animate = null;
    }
    if (quay && atRest && !animate && crews[port]) animate = market(quay, crews[port], port);
    animate?.(t, atRest);
  };
}
