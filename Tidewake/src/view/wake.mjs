// Store the stern's past positions in world metres. The render clock may stop
// for reduced motion, or keep ticking over a pause, so only voyage time emits.
const hz = 8,
  capacity = 30,
  lifetime = capacity / hz;
const { sin, cos, min, max, abs } = Math;
const mix = (a, b, f) => a + (b - a) * f;
const thrust = (speed) => min(1, max(0, (speed - 0.12) / 3.7));

// At most 5 × (30 × 5 historical patches + 20 at the hull + 12 droplets
// + one shadow). Two shoals can add 38 rings, within the 980-quad buffer.
const wakeSlots = 5;

function history() {
  const samples = Array.from({ length: capacity }, () => ({}));
  let owner = null,
    lastTime = 0,
    tick = 0,
    count = 0;
  let x, z, yaw, speed, flowX, flowZ, turnRate;
  function record(ship, time, currentX, currentZ) {
    const dt = time - lastTime,
      now = Math.floor(time * hz + 1e-7);
    if (owner !== ship || dt < 0 || dt >= lifetime || Math.hypot(ship.x - x, ship.z - z) > 3 + 9 * dt) {
      count = 0;
      tick = now;
      owner = ship;
    } else if (dt > 0) {
      // Interpolate once per crossed time boundary, including the short arc
      // when a heading wraps from +pi to -pi.
      const turn = Math.atan2(sin(ship.yaw - yaw), cos(ship.yaw - yaw));
      while (tick < now) {
        ++tick;
        const mark = samples[tick % capacity],
          f = min(1, (tick / hz - lastTime) / dt);
        const heading = yaw + f * turn,
          dx = sin(heading),
          dz = -cos(heading);
        mark.x = mix(x, ship.x, f) - ship.length * 0.385 * dx;
        mark.z = mix(z, ship.z, f) - ship.length * 0.385 * dz;
        mark.dx = dx;
        mark.dz = dz;
        mark.power = thrust(mix(speed, ship.speed, f));
        // A detached crest keeps the local drift and heel it had at release.
        mark.flowX = mix(flowX, currentX, f);
        mark.flowZ = mix(flowZ, currentZ, f);
        mark.turn = mix(turnRate, ship.turnRate ?? 0, f);
        mark.time = tick / hz;
        mark.phase = tick * 2.39996;
        count = min(count + 1, capacity);
      }
    }
    lastTime = time;
    x = ship.x;
    z = ship.z;
    yaw = ship.yaw;
    speed = ship.speed;
    flowX = currentX;
    flowZ = currentZ;
    turnRate = ship.turnRate ?? 0;
  }
  function draw(ship, time, foam, water, light, detail) {
    if (owner !== ship) return;
    const beam = ship.beam * 0.5;
    for (let i = count - 1; i >= 0; i--) {
      const m = samples[(tick - i) % capacity],
        age = max(0, time - m.time);
      if (age >= lifetime) continue;
      const a = age / lifetime,
        power = m.power * (1 - a) * (1 - a * 0.45);
      if (power < 0.006) continue;
      const { dx, dz, phase } = m;
      const x = m.x + m.flowX * age,
        z = m.z + m.flowZ * age;
      // The aerated centre lingers near the rudder. Two oblique crests spread
      // outwards independently of the vessel's subsequent heading and speed.
      const sway = (0.14 + 0.44 * a) * beam * sin(phase + 0.74 * age);
      const cx = x - dz * sway,
        cz = z + dx * sway;
      foam(
        cx,
        water.heightAt(cx, cz) + 0.068,
        cz,
        dx,
        dz,
        1.07 + 0.47 * a,
        beam * (0.61 + 1.05 * a),
        light,
        power * (0.36 + 0.19 * sin(phase)) * (1 - 0.85 * a),
      );
      for (let s = -1; s <= 1; s += 2) {
        const swell = sin(phase * 0.217 + s * 1.8 - 0.94 * age);
        const chop = cos(phase * 1.72 - s + 1.26 * age);
        // A turn stretches the outside ridge and gathers foam on the inside.
        const bend = s * max(-1, min(1, m.turn));
        const width = (0.32 + 0.55 * a + 0.086 * swell + 0.13 * chop) * (0.76 + beam * 0.26) * (1 + 0.16 * bend);
        const offset =
          s * (beam * 1.06 + age * (0.38 + 0.86 * m.power) + (0.076 + 0.24 * a) * swell + (0.076 + 0.13 * a) * chop);
        const X = x - dz * offset,
          Z = z + dx * offset;
        const fx = dx * 0.953 + dz * s * 0.303,
          fz = dz * 0.953 - dx * s * 0.303;
        const y = water.heightAt(X, Z) + 0.075;
        foam(X, y, Z, fx, fz, (0.96 + 0.69 * a) * (1 - 0.14 * bend), width, light,
          power * (0.59 + 0.19 * swell + 0.14 * chop) * (1 + 0.08 * bend), 0.024 * power);
        if (detail) {
          const r = s * (0.38 + 0.21 * swell + 0.9 * a + (0.25 + 0.52 * a) * sin(0.42 * phase + 0.94 * age + s));
          const u = X - dz * r,
            v = Z + dx * r;
          foam(
            u,
            water.heightAt(u, v) + 0.057,
            v,
            fx,
            fz,
            1.26 + 0.43 * a,
            width * 1.7,
            light === 2 ? 2 : 1,
            power * (0.42 - 0.16 * chop),
          );
        }
      }
    }
  }
  return {
    record,
    draw,
    clear() {
      owner = null;
      count = 0;
    },
  };
}

// Only the breaking bow wave follows the hull. Spread the spray in a fan
// from the stem and let its droplets fall back along short ballistic arcs.
function bow(ship, time, foam, water, light, detail, wind) {
  const power = thrust(ship.speed);
  if (!power) return;
  const dx = sin(ship.yaw),
    dz = -cos(ship.yaw),
    half = ship.beam * 0.5,
    L = ship.length;
  const wide = ship.kind === 'turtle' ? 0.48 : ship.kind === 'treasure' ? 0.29 : 0;
  const flare = ship.kind === 'fluyt' ? 6.1 : 4.16;
  // Only airborne spray catches the gust. The surface wake follows the tide.
  const gust = detail ? (ship.windScale ?? 1) * (0.65 + 1.2 * (ship.exposure ?? 0)) : 0;
  const gustX = gust * sin(wind), gustZ = -gust * cos(wind);
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < 10; i++) {
      const u = (i + ((time * 3.4 + 0.23 * s + 1) % 1)) / 10;
      const aft = 0.875 * u;
      const width = 0.084 + min(1, wide + flare * aft) + 0.065 * sin(42 * u + time + s);
      const side = s * half * width,
        forward = L * (0.5 - aft);
      const x = ship.x + dx * forward - dz * side,
        z = ship.z + dz * forward + dx * side;
      const breakage = power * (1 - u * 0.57) * min(1, 18 * u, 12 * (1 - u));
      const slope = 0.42 * max(0, 1 - 3 * u) * s;
      foam(
        x,
        water.heightAt(x, z) + 0.058,
        z,
        dx + dz * slope,
        dz - dx * slope,
        L * 0.143,
        (0.21 + 0.18 * u + 0.11 * power) * (0.77 + 0.24 * half),
        light,
        breakage,
        breakage * (0.18 + 0.078 * sin(21 * u + 4 * time)),
      );
    }
    if (!detail || power < 0.24) continue;
    for (let i = 0; i < 6; i++) {
      const seed = 2.4 * i + 0.92 * s,
        flight = 0.48 + 0.133 * cos(seed * 7);
      const u = (time / flight + 0.618 * i + 0.19 * s + 1) % 1;
      const side = s * (half * (wide + 0.42 + 0.12 * sin(seed)) + u * (0.37 + power * 0.72));
      const fore = L * (0.409 + 0.037 * cos(seed)) - u * flight * ship.speed * 0.73;
      const drift = flight * flight * u * u;
      const x = ship.x + dx * fore - dz * side + gustX * drift,
        z = ship.z + dz * fore + dx * side + gustZ * drift;
      const lift = 4.905 * flight * flight * power * u * (1 - u);
      foam(
        x,
        water.heightAt(x, z) + 0.071 + lift,
        z,
        dx,
        dz,
        0.116 + 0.092 * power,
        0.072,
        light,
        3.9 * u * (1 - u) * power,
        0.085 * power,
        0.19 * (u - 0.5),
      );
    }
  }
}

// A single, scene-owned Wake3D draws the short white lips that peel off the
// flagship's bow. Seven fronts cap it at 273 vertices and one blended draw.
// The longer textured trails and airborne spray stay in the fleet batch.
function bowFronts(scene, water, createWake3D) {
  const duration = 1.5;
  let mesh, owner, lastTime = 0, lastX, lastZ;
  const contact = { x: 0, z: 0, velocityX: 0, velocityZ: 0, immersion: 0 };
  return (ship, time, flowX, flowZ) => {
    const dt = time - lastTime;
    lastTime = time;
    const reset = !ship || owner !== ship || dt < 0 || dt >= duration ||
      Math.hypot(ship.x - lastX, ship.z - lastZ) > 3 + 9 * dt;
    lastX = ship?.x;
    lastZ = ship?.z;
    if (reset) {
      if (mesh?.visible) {
        mesh.clear();
        mesh.visible = false;
      }
      owner = ship;
      return;
    }
    if (!dt) return;
    const power = ship.hp > 0 ? thrust(ship.speed) : 0;
    if (!power && !mesh?.visible) return;
    if (!mesh) {
      mesh = createWake3D({
        capacity: 7, width: 2.8, lifetime: duration, color: 0xc5f5ed,
        heightAt: (x, z) => water.heightAt(x, z) + 0.028,
      });
      mesh.name = 'Bow • shearing foam';
      scene.addChild(mesh);
    }
    if (power) {
      const dx = sin(ship.yaw), dz = -cos(ship.yaw);
      const reach = ship.length * 0.49 + ship.beam * 0.055;
      const lateral = reach * (ship.turnRate ?? 0);
      contact.x = ship.x + dx * reach;
      contact.z = ship.z + dz * reach;
      // Bow velocity includes rotation about the hull centre. Wake3D removes
      // the current from world velocity before measuring travel through water.
      contact.velocityX = dx * ship.speed - dz * lateral + flowX;
      contact.velocityZ = dz * ship.speed + dx * lateral + flowZ;
      contact.immersion = power * 0.72;
    }
    mesh.update(dt, power ? contact : undefined, flowX, flowZ);
    mesh.visible = mesh.count > 0;
  };
}

export function createWakes(water, foam, scene, createWake3D) {
  const tracks = Array.from({ length: wakeSlots }, history);
  const fronts = scene && bowFronts(scene, water, createWake3D);
  return (v, harbor, port) => {
    const active = v?.ships[v.active],
      light = port === 3 ? 2 : 0;
    fronts?.(harbor ? null : active, v?.t ?? 0,
      v?.weather ? active?.currentX ?? 0 : 0, v?.weather ? active?.currentZ ?? 0 : 0);
    if (harbor && active)
      foam(active.x, 0.085, active.z, sin(active.yaw), -cos(active.yaw), active.length * 0.58, active.beam * 0.69, 3, 0.39);
    for (let i = 0; i < wakeSlots; i++) {
      const ship = v?.ships[i],
        track = tracks[i];
      if (!ship || !active || harbor) {
        track.clear();
        continue;
      }
      const alive = ship.hp > 0;
      if (alive) track.record(ship, v.t, v.weather ? ship.currentX ?? 0 : 0, v.weather ? ship.currentZ ?? 0 : 0);
      if (Math.abs(ship.z - active.z) > 70) continue;
      track.draw(ship, v.t, foam, water, light, ship === active);
      if (alive) {
        foam(ship.x, 0.082, ship.z, sin(ship.yaw), -cos(ship.yaw), ship.length * 0.58, ship.beam * 0.69, 3, 0.34);
        bow(ship, v.t, foam, water, light, ship === active, v.wind ?? 0);
      }
    }
  };
}
