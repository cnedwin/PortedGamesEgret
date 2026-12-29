import { createRescue } from './rescue.mjs';
import { createShoreGun } from './shore-gun.mjs';
import { createSalvoFx } from './salvo-fx.mjs';
import { createStraitReefs } from './strait-reefs.mjs';
import { createOpenSea } from './open-sea.mjs';
import { berths, berthShift } from './berths.mjs';
import { createEncounter } from './encounter.mjs';
import { createPointLight3D, Mesh3D, Object3D, createUnlitMaterial3D, disposeSubtree3D } from '@egret/engine/world3d';
import { buildShip, createShip, loft } from './ship.mjs';
import { loadCityWalls } from './sea-pigments.mjs';
import { createHullDamage } from './hull-damage.mjs';
import { createSea } from './sea.mjs';
import { aim, flightHeight } from '../sim/naval.mjs';
import { SINK_SECONDS, sinking } from '../sim/wrecks.mjs';
import { createWreckage } from './wreckage.mjs';

const { sin, cos, PI, hypot, atan2, min, max } = Math,
  tau = PI * 2;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const mix = (a, b, u) => a + (b - a) * u;
const wrap = (a) => atan2(sin(a), cos(a));
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const dims = {
  sloop: [7.6, 7.3],
  brig: [10, 9.1],
  fluyt: [10.8, 9.3],
  galleon: [12, 10.5],
  spanish: [13.5, 11.6],
  treasure: [14, 10.9],
  turtle: [10, 6.4],
};
const gold = 0xffc356,
  ivory = 0xfff2c1,
  cyan = 0x66ffde;
const xAxis = [1, 0, 0],
  zAxis = [0, 0, 1];

function lens() {
  let x, y, z, azimuth, pitch, range, mode, tracked, displayed, previous, viewing;
  return (
    camera,
    dt,
    t,
    v,
    harbor,
    berth,
    {
      wide = camera.aspect >= 1, reduced = false, preview = false, inspect = 0, lookout = null,
      panorama = false, surveyHull = null, gunneryFrame = null, gunZoom = 1, shake = true, fixedView = false,
    },
  ) => {
    const actor = v.ships[surveyHull?.index ?? v.active],
      [length, mast] = dims[actor.kind];
    const aspect = camera.aspect,
      landscape = wide && aspect >= 1;
    const drift = reduced || fixedView ? 0 : sin(t * 0.159);
    let a,
      tilt,
      d,
      tx = actor.x,
      ty,
      tz = actor.z;
    let opponent = null,
      nearest = 55;
    if (!harbor && !fixedView)
      for (const s of v.ships) {
        if (!s.enemy || s.hp <= 0) continue;
        const gap = distance(s, actor);
        if (gap < nearest) {
          opponent = s;
          nearest = gap;
        }
      }
    // Hold the last engagement in frame until the spars go under and
    // the cargo surfaces. A sinking vessel is never a gunnery target.
    if (!harbor && !fixedView && !opponent) {
      for (const s of v.ships) {
        if (s === actor || s.hp > 0 || !Number.isFinite(s.sunkAt) ||
            v.t < s.sunkAt || v.t >= s.sunkAt + SINK_SECONDS + 1.2) continue;
        const gap = distance(s, actor);
        if (gap < nearest) {
          opponent = s;
          nearest = gap;
        }
      }
    }
    const watching = harbor && lookout !== null;
    const view = surveyHull ?? watching;
    const snap =
      viewing !== view ||
      mode !== harbor ||
      reduced ||
      x === undefined ||
      (harbor && (displayed !== actor.kind || previous !== berth));
    viewing = view;
    previous = berth;
    displayed = actor.kind;
    if (surveyHull) {
      // Inspect the actual damaged ship while its helm, shots and opponents are paused.
      camera.fov = 40;
      a = surveyHull.side * 1.19 - actor.yaw;
      tilt = landscape ? 0.29 : 0.39;
      ty = mast * 0.474;
      const half = max((surveyHull.rails ? 0.68 : 0.855) * mast, 0.52 * length, (0.688 * length) / aspect);
      d = half / Math.tan((camera.fov * PI) / 360);
    } else if (watching && panorama) {
      // Keep the eye seaward of the buildings. At either end, look diagonally
      // along the streets rather than off the ends of the harbour.
      const turn = -0.13 + lookout * 0.46;
      camera.fov = landscape ? 47 : 62;
      a = berth.quay + turn + 0.018 * drift;
      tilt = landscape ? 0.358 : 0.46;
      d = landscape ? 53 : 63;
      const side = 4 + lookout * 12;
      tx = berthShift(aspect) * berth.right + side * cos(berth.quay) - 36 * sin(berth.quay);
      tz = -berthShift(aspect) * berth.back - side * sin(berth.quay) - 36 * cos(berth.quay);
      ty = landscape ? 7.72 : 6.8;
    } else if (watching) {
      // Move the eye beyond the bow. Snap on entry so the path never
      // crosses the hull; easing between stops stays along the waterline.
      camera.fov = landscape ? 65 : 76;
      const side = 6.2 + lookout * (landscape ? 8.5 : 6.2);
      a = berth.quay - 0.23 * lookout - 0.12 + 0.016 * drift;
      tilt = -berth.elevation;
      d = 14;
      tx = berthShift(aspect) * berth.right + side * cos(berth.quay) - 5.1 * sin(berth.quay) - sin(a) * d * cos(tilt);
      tz = -berthShift(aspect) * berth.back - side * sin(berth.quay) - 5.1 * cos(berth.quay) - cos(a) * d * cos(tilt);
      ty = 3.32 - d * sin(tilt);
    } else if (harbor) {
      // Keep shipyard closeups independent of the home city panorama.
      camera.fov = landscape ? 44 : preview ? 57 : 46;
      const portrait = max(mast * 1.217, length * 0.805, (length * 0.58) / aspect);
      const half = preview
        ? landscape
          ? max(berth.halfHeight, mast * 0.877, length * 0.871, (length * 0.825) / aspect)
          : max(16.7, portrait * 1.15)
        : landscape
          ? max(mast * 0.742, length * 0.644, (length * 0.825) / aspect)
          : portrait;
      a = inspect ? (inspect === 1 ? 0.66 : 2.41) + 0.13 * drift : berth.heading + drift * (preview ? 0.052 : 0.039);
      tilt = inspect ? (landscape ? 0.198 : 0.405) : landscape ? berth.pitch : preview ? berth.portraitPitch : 0.206;
      const framing = inspect ? (landscape ? length * 0.45 : (length * 0.39) / aspect) : half;
      if (inspect) tz += (inspect === 1 ? 0.19 : -0.19) * length;
      d = framing / Math.tan((camera.fov * PI) / 360);
      const across =
        framing *
        aspect *
        (preview ? (landscape ? 0.264 + 0.065 * clamp((length - 7.6) / 6.4) : -0.175) : landscape ? 0.386 : 0.066);
      const down = landscape ? 0 : framing * (inspect ? 0.598 : preview ? 0.333 : 0.433);
      tx += -across * cos(a) + down * sin(tilt) * sin(a);
      tz += across * sin(a) + down * sin(tilt) * cos(a);
      ty =
        (inspect
          ? length * 0.171
          : preview
            ? max(landscape ? 4.64 : 6.43, mast * 0.48)
            : mast * (landscape ? 0.407 : 0.456)) -
        down * cos(tilt);
    } else if (fixedView && v.ships.some(s => s.enemy && s.hp > 0 && distance(s, actor) < 74)) {
      // North-up tactical view. Never follow a new target across a broadside.
      camera.fov = 48;
      a = 0;
      tilt = 1.16;
      ty = 2.5;
      d = max(62, 59 / aspect) * gunZoom;
    } else if (opponent) {
      // In portrait, sight obliquely along the line between the two ships.
      // This uses the long dimension for the engagement and leaves the guns visible.
      camera.fov = 48;
      const bearing = atan2(opponent.x - actor.x, actor.z - opponent.z);
      a = landscape ? 0.102 - actor.yaw : -bearing + 0.39;
      tilt = landscape ? 0.797 : 0.91;
      const rightX = cos(a),
        rightZ = -sin(a);
      let left = 0,
        right = 0,
        front = 0,
        back = 0;
      for (const s of v.ships) {
        if (s === actor || (s.hp <= 0 && s !== opponent && !sinking(v, s))) continue;
        if (!landscape && s !== opponent) continue;
        if (distance(actor, s) > (s.enemy ? 44 : 18) && s !== opponent) continue;
        const dx = s.x - actor.x,
          dz = s.z - actor.z;
        const across = dx * rightX + dz * rightZ,
          along = dz * rightX - dx * rightZ;
        left = min(left, across);
        right = max(right, across);
        front = min(front, along);
        back = max(back, along);
      }
      const u = (left + right) * 0.49,
        w = (front + back) * 0.52;
      tx += u * rightX - w * rightZ;
      tz += u * rightZ + w * rightX;
      ty = 2.6;
      const spread = (right - left + 16) / (aspect * 0.8),
        height = (back - front) * sin(tilt) + max(mast, 9) + 5;
      d = max(29, max(spread, height / 0.72) * 1.13 + (back - front) * cos(tilt) * 0.34);
      if (landscape) {
        // Reserve the trim gauge beside the near hull when the captain zooms in.
        const bias = clamp((right - left) / 26) * 0.062 * d;
        tx -= bias * rightX;
        tz -= bias * rightZ;
        d *= Math.max(0.88, gunZoom);
      }
      if (!landscape && gunneryFrame) {
        // Keep both waterlines inside the clear strip. Shift parallel to the
        // picture plane, preserving bearings and all helm and gun positions.
        const { top, bottom } = gunneryFrame;
        d *= 1 + clamp((0.56 - (bottom - top)) * 1.25, 0, 0.18);
        const shift = (1 - top - bottom) * d * Math.tan((camera.fov * PI) / 360);
        tx += shift * sin(tilt) * sin(a);
        tz += shift * sin(tilt) * cos(a);
        ty -= shift * cos(tilt);
      }
    } else {
      camera.fov = 48;
      a = (v.roam ? (landscape ? 0.12 : -0.036) : landscape ? 0.407 : 0.31) - actor.yaw;
      tilt = v.roam ? (landscape ? 0.17 : 0.155) : landscape ? 0.204 : 0.294;
      d = max(23, 2.08 * length, (1.52 * length) / aspect);
      ty = landscape ? 3.05 : 2.65;
      if (v.roam) {
        d = Math.max(d, landscape ? 26 : 37);
        ty = landscape ? 4.25 : 5;
      }
      const ahead = landscape ? 4.05 : 3.5;
      const slide = ahead * sin(a + actor.yaw) + length * 0.076;
      tx += ahead * sin(actor.yaw) - slide * cos(a);
      tz += slide * sin(a) - ahead * cos(actor.yaw);
      // Anchorages are offset from the rocks. Look towards the actual
      // landmark even when a crosswind put it abaft the beam.
      if (v.roam?.anchored) {
        const r = v.roam;
        const i = r.sites.findIndex((site) => distance(site, actor) < 15);
        const focus = i >= 0 ? r.blocks[i] : r.contacts.find((c) => !c.taken && distance(c, actor) < 30);
        if (focus) {
          const bearing = atan2(focus.x - actor.x, actor.z - focus.z);
          a = (landscape ? 0.29 : 0.135) - bearing;
          tx = actor.x + sin(bearing) * 5;
          tz = actor.z - cos(bearing) * 5;
          tilt = landscape ? 0.205 : 0.235;
        }
      }
    }
    if (tracked !== v.active && !snap) {
      // Preserve the old heading across the handoff, then follow the new helm.
      azimuth = a + wrap(azimuth - a);
    }
    tracked = v.active;
    const k = snap ? 1 : 1 - Math.exp(-dt * (harbor ? 3.1 : 5.1));
    x = snap ? tx : mix(x, tx, k);
    y = snap ? ty : mix(y, ty, k);
    z = snap ? tz : mix(z, tz, k);
    azimuth = snap ? a : azimuth + wrap(a - azimuth) * k;
    pitch = snap ? tilt : mix(pitch, tilt, k);
    range = snap ? d : mix(range, d, 1 - Math.exp(-dt * (d > range ? 4.3 : 2.6)));
    mode = harbor;
    camera.near = 0.18;
    camera.far = 455;
    // A short kick to the eye, never integrated into the helm or the tracking spring.
    const recoil = actor.broadside;
    const age = recoil ? v.t - recoil.t : Infinity;
    const bump = shake && !fixedView && !harbor && !reduced && age >= 0 && age < 0.32 ?
      recoil.weight * recoil.side * 0.25 * Math.exp(-12 * age) * sin(40 * age) : 0;
    camera.setPosition(x + sin(azimuth) * range * cos(pitch) - bump * cos(azimuth),
      y + range * sin(pitch) + Math.abs(bump), z + cos(azimuth) * range * cos(pitch) + bump * sin(azimuth));
    camera.lookAt(x, y, z);
    camera.updateViewMatrices();
    return surveyHull ? null : opponent;
  };
}

function flotilla(root, water) {
  const pool = new Map();
  const strait = ['sloop', 'galleon', 'brig'];
  let pending;
  function make(s, livery) {
    if (!s.enemy || livery !== -1 || s.kind !== pending?.kind)
      return equip(createShip(s.kind, s.enemy, livery), s, livery);
    // An immediate departure finishes exactly the hull already on the stocks.
    let part;
    do part = pending.parts.next(); while (!part.done);
    pending = null;
    return equip(part.value, s, livery);
  }
  function equip(ship, s, livery) {
    root.addChild(ship.node);
    const damage = createHullDamage(ship.node, s.kind, s.enemy);
    return { ...ship, livery, damage, state: {}, pitch: 0, roll: 0, bob: 0 };
  }
  // The harbour and sea share this pool. Never draw an unfinished hull, or
  // prepare more than the single ship of each class in a Strait encounter.
  function prepareStraitFleet(budget = 2.5) {
    const start = performance.now();
    do {
      if (!pending) {
        const kind = strait.find(k => !pool.get(k + ' pirate')?.some(ship => ship.livery === -1));
        if (!kind) return true;
        pending = { kind, enemy: true, parts: buildShip(kind, true) };
      }
      const part = pending.parts.next();
      if (part.done) {
        const boat = equip(part.value, pending, -1);
        boat.node.visible = false;
        const key = pending.kind + ' pirate';
        if (!pool.has(key)) pool.set(key, []);
        pool.get(key).push(boat);
        pending = null;
      }
    } while (performance.now() - start < budget);
    return false;
  }
  function update(t, dt, v, harbor, reduced, surveyHull) {
    for (const list of pool.values()) for (const ship of list) ship.used = false;
    const contacts = harbor ? null : v.roam?.contacts;
    // Distant sails use one mesh. Once close enough to hail, give them the
    // same hull, rigging, cloth and sea motion as the player's own fleet.
    for (let i = 0; i < v.ships.length + (contacts?.length || 0); i++) {
      const npc = i >= v.ships.length;
      const s = npc ? contacts[i - v.ships.length] : v.ships[i];
      if (npc && (s.taken || distance(s, v.ships[v.active]) > 65)) continue;
      if (s.hp <= 0 && !sinking(v, s)) continue;
      const key = s.kind + (s.enemy ? ' pirate' : ' fleet');
      let list = pool.get(key);
      if (!list) pool.set(key, (list = []));
      // Keep one slot per simultaneous hull, never one pool per port.
      // Materials (yard, sail dyes, flags and fittings) are shared globally.
      const livery = s.livery ?? -1;
      let boat = list.find((item) => !item.used && item.livery === livery);
      if (!boat) {
        const previous = list.findIndex((item) => !item.used);
        if (previous >= 0) {
          const { node } = list[previous];
          disposeSubtree3D(node, { keep: node.children.map((child) => child.material) });
        }
        boat = make(s, livery);
        list[previous < 0 ? list.length : previous] = boat;
      }
      boat.used = true;
      const sink = s.hp <= 0 ? (v.t - s.sunkAt) / SINK_SECONDS : 0;
      const node = boat.node;
      node.visible = !surveyHull || i === surveyHull.index;
      if (!node.visible) continue;
      const { x, z, yaw } = s,
        fx = sin(yaw),
        fz = -cos(yaw),
        r = dims[s.kind][0] * 0.33;
      const bow = water.heightAt(x + fx * r, z + fz * r);
      const stern = water.heightAt(x - fx * r, z - fz * r);
      const starboard = water.heightAt(x - fz, z + fx),
        port = water.heightAt(x + fz, z - fx);
      const motion = reduced ? 0.12 : 1;
      const k = 1 - Math.exp(-dt * 3.85);
      boat.bob = mix(boat.bob, 0.25 * (bow + stern + starboard + port), k);
      boat.pitch = mix(boat.pitch, (motion * (bow - stern)) / (2 * r), k);
      const heel = harbor ? 0 : s.turnRate * s.speed * 0.027 - sin(v.wind - yaw) * s.sail * 0.034;
      const loss = harbor || npc ? 0 : clamp(1 - s.hp / s.maxHp);
      const boom = s.broadside;
      const kick = !reduced && !harbor && !surveyHull && boom && v.t-boom.t<0.74 ?
        Math.sin((v.t-boom.t)*11) * Math.exp(-5*(v.t-boom.t)) * boom.side * boom.weight * 0.096 : 0;
      const lastHit = s.impacts?.at(-1);
      let listMoment = 0, recoil = 0;
      if (lastHit && loss > 0) {
        for (const hit of s.impacts) listMoment += hit.x * hit.damage;
        const age = v.t - lastHit.time;
        if (!reduced && age < 0.63 && !surveyHull) {
          recoil = sin(age * 10) * (1 - age / 0.63) ** 2 * min(0.16, lastHit.damage / s.maxHp);
        }
      }
      const listAngle = clamp(listMoment / s.maxHp, -loss, loss) * 0.165;
      boat.roll = mix(boat.roll, motion * ((starboard - port) * 0.41 + heel) - listAngle, k);
      // Flood the struck end first, then roll onto the more damaged
      // beam. The final plunge scales with the actual mast height.
      const flood = sink * sink * (3 - 2 * sink);
      const roll = -Math.sign(listMoment || lastHit?.x || 1) * 1.19 * flood;
      const pitch = (lastHit?.axial > 0 ? 1 : -1) * 0.41 * sin(PI * sink);
      const drop = 0.62 * flood + dims[s.kind][1] * sink ** 3;
      node
        .setPosition(x, boat.bob - (s.draft ?? 0) - 0.055 - 0.24 * loss * loss - drop, z)
        .setRotation(0, -yaw, 0)
        .rotateOnAxis(xAxis, boat.pitch + pitch - recoil * (lastHit?.z ?? 0))
        .rotateOnAxis(zAxis, boat.roll + kick + roll + recoil * (lastHit?.x ?? 0));
      const state = boat.state;
      state.sail = harbor ? 1 : s.sail;
      state.sailAngle = harbor ? undefined : s.sailAngle;
      state.sailHp = s.sailHp;
      state.rudder = s.rudder;
      state.speed = harbor ? 0 : s.speed;
      state.windAngle = v.wind - yaw;
      state.mods = s.mods;
      state.sailId = s.sailId ?? 0;
      state.systems = harbor || npc ? undefined : s.systems;
      boat.update(reduced ? 0 : t, state);
      const near = !harbor && !npc && (!!surveyHull || distance(s, v.ships[v.active]) < 65);
      boat.damage(s, t, state.windAngle, near, 1 - clamp((sink - 0.17) / 0.3));
    }
    for (const list of pool.values()) for (const boat of list) if (!boat.used) boat.node.visible = false;
  }
  return { update, prepareStraitFleet };
}

function lightMesh(parent, name, b, opacity = 1) {
  const material = createUnlitMaterial3D({
    side: 'double',
    vertexColors: true,
    opacity,
    fog: false,
    depthWrite: opacity === 1,
    alphaMode: opacity === 1 ? 'opaque' : 'blend',
  });
  const mesh = new Mesh3D(b.build(), material);
  mesh.name = name;
  mesh.pickable = false;
  mesh.castShadow = false;
  return parent.addChild(mesh);
}

function arc(b, r, width, a0, a1, color, count = 24, y = 0) {
  b.sheet(
    count,
    1,
    (u, v) => {
      const a = mix(a0, a1, u);
      return [(r + width * v) * sin(a), y, (r + width * v) * cos(a)];
    },
    color,
  );
}

function beacon(root, study) {
  const b = loft(),
    base = loft(),
    hue = study ? cyan : gold;
  for (let i = 0; i < 4; i++) {
    arc(base, 1.52, 0.067, (i * PI) / 2 + 0.09, ((i + 1) * PI) / 2 - 0.09, hue, 12);
    arc(base, 1.36, 0.042, (i * PI) / 2 - 0.21, (i * PI) / 2 + 0.21, ivory, 6);
  }
  if (study) {
    for (let j = 0; j < 2; j++) {
      b.sheet(
        32,
        1,
        (u, v) => [(0.66 + 0.068 * v) * cos(u * tau), (0.66 + 0.068 * v) * sin(u * tau), j * 0.02],
        j ? hue : 0x377988,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      b.beam(
        [0.14 * sin(a), 0.14 * cos(a), 0],
        [sin(a) * (i % 2 ? 0.5 : 0.93), cos(a) * (i % 2 ? 0.5 : 0.93), 0],
        0.137,
        i % 2 ? hue : ivory,
        0.002,
        4,
      );
    }
    b.oval([0, 0, 0], 0.184, 0.184, 0.184, gold);
  } else {
    // A pilot's anchor. Its flukes face up, distinct from the survey star.
    b.sheet(18, 1, (u, v) => [(0.146 + 0.088 * v) * cos(u * tau), 0.672 + (0.146 + 0.088 * v) * sin(u * tau), 0], ivory);
    b.beam([0, 0.484, 0], [0, -0.73, 0], 0.088, gold, 0.115, 6);
    b.beam([-0.494, 0.306, 0], [0.494, 0.306, 0], 0.067, ivory);
    for (const s of [-1, 1]) {
      b.path(
        [
          [0, -0.73, 0],
          [0.395 * s, -0.564, 0],
          [0.672 * s, -0.317, 0],
          [0.761 * s, -0.069, 0],
        ],
        0.086,
        gold,
        6,
      );
      b.beam([0.703 * s, -0.21, 0], [0.861 * s, 0.117, 0], 0.19, ivory, 0.001, 5);
    }
  }
  const glyph = lightMesh(root, study ? 'Compass rose' : 'Harbour anchor', b);
  const ring = lightMesh(root, 'Landfall bearing', base, 0.72);
  return (target, camera, t) => {
    glyph.visible = ring.visible = !!target;
    if (!target) return;
    const { x, z } = target,
      dx = camera.position[0] - x,
      dz = camera.position[2] - z;
    const size = clamp(hypot(dx, dz) * 0.024, 1.04, 4.3);
    glyph.setPosition(x, (camera.aspect < 0.91 ? 1.09 : 1.92) * size + 0.144 * sin(t * 2), z).setScale(size);
    glyph.lookAt(...camera.position);
    ring
      .setPosition(x, 0.299, z)
      .setScale(0.61 + size * 0.69)
      .setRotation(0, t * 0.41, 0);
  };
}

function bearings(root, side) {
  const trace = loft();
  // Construct the arc and dashes once at unit range. The cone uses the
  // pilot's own traverse. A solution on a moving ship includes its lead.
  const segments = 24;
  for (let i = 0; i < segments; i++) {
    const z = -0.061 - i * 0.039;
    trace.panel([-0.0035, 0, z], [0.0035, 0, z], [0.0035, 0, z - 0.024], [-0.0035, 0, z - 0.024], ivory);
  }
  const line = lightMesh(root, 'Broadside aim', trace, 0.74);
  const rings = new Map();
  let current;
  return (v, ammo, visible, sight) => {
    if (current) current.visible = false;
    line.visible = visible;
    if (!visible) return;
    const s = v.ships[v.active];
    const result = sight ?? aim(v, side, ammo);
    const { range, target, yaw } = result;
    const ready = (side === 1 ? s.right : s.left) <= 0;
    if (!rings.has(s.assist)) {
      const b = loft();
      for (const sign of [-1, 1]) {
        const a = sign * s.assist;
        for (let i = 1; i < 12; i++)
          b.line(
            [(sin(a) * i) / 12, 0, (-cos(a) * i) / 12],
            [(sin(a) * (i + 0.45)) / 12, 0, (-cos(a) * (i + 0.45)) / 12],
            0.00145,
            0xb3ebfa,
          );
      }
      arc(b, 0.996, 0.004, PI - s.assist, PI + s.assist, 0xb3ebfa);
      rings.set(s.assist, lightMesh(root, 'Limits of traverse', b, 0.33));
    }
    current = rings.get(s.assist);
    current.visible = true;
    current
      .setScale(range)
      .setPosition(s.x, 0.23, s.z)
      .setRotation(0, -s.yaw - (side * PI) / 2, 0);
    if (sight) {
      line.visible = false;
      return;
    }
    line
      .setScale(target ? min(range, distance(s, target)) : range)
      .setPosition(s.x, 0.314, s.z)
      .setRotation(0, -yaw, 0);
    line.material.setColor(!ready ? 0x8fa5b7 : target ? (ammo === 'chain' || ammo === 'grape' ? cyan : 0xff9a49) : 0xe0ede9);
    line.material.opacity = !ready ? 0.41 : target ? 0.99 : 0.55;
  };
}

// The preview uses the same parabolas as the projectiles. Stretch only the
// horizontal axis, never the height. No mesh work while moving the mouse.
function gunDirector(root) {
  const patterns = new Map();
  let previous, cross;
  function reticle() {
    const b = loft();
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      arc(b, 0.93, 0.12, a + 0.17, a + 1.4, 0xffffff, 12);
      b.line([sin(a) * 0.66, 0, cos(a) * 0.66], [sin(a) * 1.45, 0, cos(a) * 1.45], 0.063, 0xffffff);
    }
    arc(b, 0.09, 0.13, 0, 2 * PI, 0xffffff);
    // A hull can cover the water under the cursor. Keep the landing ring
    // over the deck without drawing the whole trajectory through the ship.
    const marker = lightMesh(root, 'Shot landing', b, 0.96);
    marker.material.depthTest = false;
    marker.renderOrder = 35;
    return marker;
  }
  function curve(ammo, edge) {
    const b = loft(), width = edge ? 0.056 : 0.104;
    for (let i = 0; i < 20; i++) {
      const p = i / 20, q = p + (edge ? 0.026 : 0.037);
      const y = flightHeight(ammo, p), z = flightHeight(ammo, q);
      b.panel([-width,y,-p],[width,y,-p],[width,z,-q],[-width,z,-q],0xffffff);
    }
    return lightMesh(root, 'Manual shot arc', b, edge ? 0.65 : 0.99);
  }
  return (ship, sight) => {
    if (cross) cross.visible = false;
    if (previous) for (const line of previous) line.visible = false;
    if (!sight) return;
    const { spread, yaw, distance: d, valid, ready, ammo, inRange } = sight;
    const tint = !valid || sight.blocked ? 0xff5440 : !ready ? 0x9ab4c5 : !inRange ? 0xff9c36 :
      ammo === 'grape' || ammo === 'chain' ? cyan : gold;
    if (!patterns.has(spread)) {
      const lines = [curve(ammo, false)];
      if (spread) lines.push(curve(ammo, true), curve(ammo, true));
      patterns.set(spread, lines);
    }
    previous = patterns.get(spread);
    for (let i = 0; i < previous.length; i++) {
      const line = previous[i], angle = yaw + (i === 0 ? 0 : i === 1 ? -spread : spread);
      const from = ship.beam / (2 * Math.abs(sin(angle - ship.yaw)));
      line.visible = true;
      line.material.setColor(tint);
      line.setPosition(ship.x + sin(angle) * from, 0, ship.z - cos(angle) * from)
        .setScale(1, 1, Math.max(0.01, d - from)).setRotation(0, -angle, 0);
    }
    cross ??= reticle();
    cross.visible = true;
    cross.material.setColor(tint);
    cross.setPosition(ship.x + sin(yaw) * d, 0, ship.z - cos(yaw) * d)
      .setRotation(0, -yaw, 0).setScale(spread ? max(1.16, d * sin(spread)) : 1.16, 1, 1.16);
  };
}

// One reusable silhouette per effect. Bursts are pooled by effect type so a
// broadside cannot force geometry regeneration on every animation tick.
function shape(type) {
  const b = loft();
  if (type === 'shot') {
    b.oval([0, 0, 0], 0.214, 0.214, 0.25, 0x422528, 7, 4);
    b.beam([0, 0, 0.088], [0, 0, 1.56], 0.179, 0xffffff, 0.004, 7);
    for (const s of [-1, 1]) b.beam([0, 0, 0.23], [0.24 * s, 0.12, 1.77], 0.034, ivory, 0.001, 4);
  } else if (type === 'wake') {
    arc(b, 1, 0.056, 0, tau, 0xdffaff, 44);
    arc(b, 0.74, 0.033, 0, tau, 0x89d6e8, 32);
  } else if (type === 'smoke') {
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39,
        q = 0.317 + 0.077 * (i % 4);
      b.oval([sin(a) * 0.54, 0.24 * i, cos(a) * 0.43], q, 0.85 * q, 1.16 * q, i % 2 ? 0x605b56 : 0xaaa59c, 6, 4);
    }
  } else if (type === 'splash') {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39,
        r = 0.58 + (i % 5) * 0.2,
        h = 0.84 + (i % 7) * 0.31;
      b.beam([0.2 * sin(a), 0, 0.2 * cos(a)], [r * sin(a), h, r * cos(a)], 0.19, i % 2 ? 0xc1efff : 0xffffff, 0.009, 4);
      b.oval([1.23 * r * sin(a), h + 0.31, 1.23 * r * cos(a)], 0.077, 0.148, 0.077, 0xfcfafa, 4, 3);
    }
  } else {
    const muzzle = type === 'fire';
    for (let i = 0; i < 19; i++) {
      const a = i * 2.39,
        span = 0.39 + 0.23 * (i % 5);
      const tip = [span * sin(a), span * cos(a) + (muzzle ? 0 : 0.64), -(muzzle ? 1.7 : 0.7) * span];
      b.beam([0.066 * sin(a), 0.066 * cos(a), 0], tip, 0.232, i % 3 ? 0xff9328 : 0xffea8c, 0.012, 5);
      b.oval([tip[0] * 1.31, tip[1] * 1.42, tip[2] * 1.13], 0.081, 0.086, 0.083, gold, 4, 3);
    }
    b.oval([0, 0, 0], 0.63, 0.69, 0.58, 0xfffddd, 8, 5);
  }
  return b;
}

function artillery(root) {
  const pools = new Map(),
    templates = new Map(),
    shots = [];
  function borrow(type) {
    if (!pools.has(type)) pools.set(type, []);
    const pool = pools.get(type);
    let cloud = pool.find((c) => !c.mesh.visible);
    if (!cloud) {
      if (!templates.has(type)) templates.set(type, shape(type));
      const mesh = lightMesh(root, type, templates.get(type), 0.99);
      cloud = { mesh, type };
      pool.push(cloud);
    }
    cloud.mesh.visible = true;
    return cloud;
  }
  function spawn(e, type, size, duration, y) {
    const a = borrow(type);
    a.mesh.setRotation(0, -e.yaw, 0);
    a.x = e.x;
    a.y = y;
    a.z = e.z;
    a.size = size;
    a.age = 0;
    a.duration = duration;
  }
  function onEvents(v) {
    for (const e of v.events) {
      const strength = e.ammo === 'heavy' ? 1.33 : e.ammo === 'grape' && e.type !== 'fire' ? 0.55 : 1;
      if (e.type === 'fire') {
        spawn(e, 'fire', strength, 0.215, 1.14);
        spawn(e, 'smoke', strength * 0.88, 1.12, 0.73);
      } else if (e.type === 'hit') {
        const y = e.ammo === 'grape' || (e.ammo === 'chain' && e.sailDamage) ? 3.73 : 1.48;
        spawn(e, 'hit', strength * 1.29, 0.33, y);
        spawn(e, 'smoke', strength * 1.3, 1.45, y - 0.59);
      } else if (e.type === 'splash') {
        spawn(e, 'splash', 0.98 * strength, 0.69, 0.07);
        spawn(e, 'wake', 3.11 * strength, 1.23, 0.245);
      }
    }
  }
  function update(v, dt, harbor, reduced) {
    for (const [type, list] of pools) {
      if (type === 'shot') continue;
      for (const a of list) {
        const m = a.mesh;
        if (!m.visible) continue;
        a.age += dt;
        const u = a.age / a.duration;
        if (u >= 1 || harbor) {
          m.visible = false;
          continue;
        }
        let size = a.size,
          y = a.y,
          x = a.x,
          z = a.z,
          vertical = 1,
          alpha = 1 - u;
        if (type === 'smoke') {
          size *= 0.31 + u * 1.14;
          x += sin(v.wind) * u * 1.9;
          z -= cos(v.wind) * u * 1.9;
          y += u * 0.95;
          alpha *= 0.39;
        } else if (type === 'wake') {
          size *= 0.13 + 0.87 * Math.sqrt(u);
          alpha *= 0.63;
        } else if (type === 'splash') {
          size *= 0.65 + u;
          vertical = max(0.04, sin(u * PI) * 1.2);
        } else {
          size *= 0.57 + u;
          alpha = Math.sqrt(1 - u);
        }
        if (reduced) size *= 0.68;
        m.setScale(size, size * vertical, size).setPosition(x, y, z);
        m.material.opacity = alpha;
      }
    }
    for (let i = 0; i < v.shots.length && !harbor; i++) {
      const s = v.shots[i];
      if (!shots[i]) shots.push(borrow('shot').mesh);
      const m = shots[i];
      m.visible = true;
      m.setPosition(s.x, s.y, s.z)
        .setScale(s.ammo === 'heavy' ? 1.59 : s.ammo === 'grape' ? 0.72 : 1.15)
        .setRotation(0, -s.yaw, 0);
      m.material.setColor(s.enemy ? 0xff6848 : s.ammo === 'chain' || s.ammo === 'grape' ? cyan : ivory);
    }
    for (let i = harbor ? 0 : v.shots.length; i < shots.length; i++) shots[i].visible = false;
  }
  return { onEvents, update };
}

function flagship(root) {
  const b = loft();
  for (let i = 0; i < 4; i++) arc(b, 1, 0.033, 0.15 + (i * PI) / 2, 1.35 + (i * PI) / 2, gold, 15);
  b.panel([0, 0, -1.17], [-0.112, 0, -1.005], [0, 0, -1.046], [0.112, 0, -1.005], ivory);
  const m = lightMesh(root, 'Ship under command', b, 0.717);
  return (s, visible) => {
    m.visible = visible;
    if (!visible) return;
    const len = dims[s.kind][0];
    m.setPosition(s.x, 0.221, s.z)
      .setRotation(0, -s.yaw, 0)
      .setScale(0.35 * len, 1, 0.613 * len);
  };
}

export function createOcean(scene, game, sky) {
  const root = scene.addChild(new Object3D());
  root.name = 'Tidewake | ships and signals';
  const sea = createSea(scene, sky),
    reefs = createStraitReefs(root,sea),
    salvo = createSalvoFx(root,sea),
    flare = root.addChild(createPointLight3D({ color: 0xffa248, range: 11, intensity: 0 })),
    shoreGun = createShoreGun(root, sea),
    rescue = createRescue(root, sea),
    openSea = createOpenSea(root, sea),
    boats = flotilla(root, sea),
    wreckage = createWreckage(root, sea),
    encounter = createEncounter(root, sea),
    cameraRig = lens();
  const anchor = beacon(root, false),
    compass = beacon(root, true),
    guns = artillery(root);
  const port = bearings(root, -1),
    starboard = bearings(root, 1),
    direct = gunDirector(root),
    lead = flagship(root);
  let lastVoyage, lastTime, loss, burstFleet, burstTime, burstPower;
  function update(t, dt, v, harbor, portIndex, camera, renderer, options = {}) {
    const { ammo = 'solid', survey = null, reduced = false } = options;
    // The last friendly sinking ends simulation immediately. Finish that
    // animation on a separate presentation clock, without advancing loot.
    if (!harbor && v.status === 'lost') {
      if (loss?.source !== v) loss = { source: v, start: t, view: { ...v, wrecks: [] } };
      loss.view.t = v.t + clamp(t - loss.start, 0, SINK_SECONDS);
      v = loss.view;
    } else loss = null;
    // The render loop keeps running over the pause menu. Keep water,
    // hull motion and particles on the same clock as the wrecks.
    const tick = reduced ? 0 : harbor ? t : v.t;
    if (!harbor && lastVoyage === v) dt = clamp(v.t - lastTime, 0, 0.1);
    lastVoyage = harbor ? null : v;
    lastTime = v.t;
    const panorama = harbor && options.lookout != null && options.panorama;
    sea.update(tick, v, harbor, portIndex, camera.aspect, panorama);
    if (panorama) {
      scene.fog.near = 31;
      scene.fog.far = 352;
    }
    openSea(harbor ? null : v, portIndex, tick, 65);
    const quiet = harbor || !!options.surveyHull;
    reefs(quiet ? null : v, tick);
    shoreGun(quiet ? null : v, tick);
    boats.update(tick, dt, v, harbor, reduced, options.surveyHull);
    const focus = cameraRig(camera, dt, tick, v, harbor, berths[portIndex], options);
    rescue(quiet ? null : v, tick, camera);
    const combat = focus?.hp > 0 && v.status === 'sailing';
    // Fog describes horizontal visibility. The overhead battle camera can
    // rise by a mast length or more, especially on narrow screens.
    if (focus && (v.roam || (camera.aspect < 1 && options.gunneryFrame))) {
      const height = max(0, camera.position[1] - 12);
      scene.fog.near += height;
      scene.fog.far += height;
    }
    lead(v.ships[v.active], !quiet && v.ships[v.active].hp > 0 && (combat || v.ships.length > 1));
    anchor(quiet || (v.roam && distance(v.ships[v.active], v.goal) > 145) ? null : v.goal, camera, tick);
    compass(quiet || (v.roam && survey && distance(v.ships[v.active], survey) > 125) ? null : survey, camera, tick);
    const sight = options.refreshSight?.();
    port(v, ammo, sight ? sight.side === -1 : combat, sight);
    starboard(v, ammo, sight ? sight.side === 1 : combat, sight);
    direct(v.ships[v.active], sight);
    guns.update(v, dt, quiet, reduced || options.lowFlash);
    salvo.update(v, dt, quiet, reduced || options.lowFlash);
    flare.intensity = !quiet && !reduced && !options.lowFlash && burstFleet === v.ships ?
      burstPower * clamp(1 - (v.t - burstTime) / 0.18) ** 2 : 0;
    wreckage(quiet ? null : v, camera, reduced);
    encounter(quiet ? null : v, camera, tick, survey);
    if (renderer) sea.reflect(renderer, camera);
  }
  if (game) void loadCityWalls(game, sea.materials.quay);
  function onEvents(v) {
    guns.onEvents(v);
    salvo.onEvents(v);
    for (const e of v.events) if (e.type === 'fire') {
      burstFleet = v.ships;
      burstTime = v.t;
      burstPower = e.ammo === 'heavy' ? 60 : 33;
      flare.setPosition(e.x, 2.2, e.z);
      if (e.shipIndex === v.active) break;
    }
  }
  function preparePassage(port, chart) {
    return sea.preparePassage(port) && reefs.prepare(chart);
  }
  return { update, onEvents, prepareStraitFleet: boats.prepareStraitFleet, prepareDusk: sea.prepareDusk,
    preparePassage, discardPassage: sea.discardPassage };
}
