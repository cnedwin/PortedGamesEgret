import { Sprite } from '@egret/engine';
import { projectToViewport3D } from '@egret/engine/world3d';
import { effectiveWeaponStats } from '../sim/catalog.mjs';
import { clamp } from '../sim/rng.mjs';

// Keep the original nearest-object fallback and stable ties, without sorting every frame.
export function nearestTarget({ hero, tanks, barrels }) {
  let nearest = null, best = Infinity;
  for (const units of [tanks, barrels]) {
    for (const u of units) {
      if (!u.alive || u.team === hero.team) continue;
      const d = (u.x - hero.x) ** 2 + (u.z - hero.z) ** 2;
      if (d < best) {
        nearest = u;
        best = d;
      }
    }
  }
  return nearest;
}

// A deliberate lock can lead a moving hull a little. The physical turret, barrel
// speed, cover and friendly HQ still determine whether the shot reaches it.
export function focusAngle(hero, target) {
  const distance = Math.hypot(target.x - hero.x, target.z - hero.z);
  const flight = clamp((distance - hero.radius - target.radius - 0.35) / effectiveWeaponStats(hero).shellSpeed, 0, 0.52);
  let x = target.x + (target.vx ?? 0) * flight;
  let z = target.z + (target.vz ?? 0) * flight;
  // When facing the dozer shield, track a surviving sponson until the furnace opens.
  if (target.isBoss && !target.ventOpen && (target.sponsonL.alive || target.sponsonR.alive)) {
    const dx = Math.cos(target.hullAngle), dz = Math.sin(target.hullAngle);
    const hx = hero.x - target.x, hz = hero.z - target.z;
    if (hx * dx + hz * dz > distance * 0.58) {
      const right = target.sponsonR.alive && (!target.sponsonL.alive || hz * dx - hx * dz >= 0);
      x -= dz * (right ? 1.18 : -1.18);
      z += dx * (right ? 1.18 : -1.18);
    }
  }
  return Math.atan2(z - hero.z, x - hero.x);
}

export function createTargeting(app, world, root, scope, w, h, previous) {
  let locked = previous ?? null, pending = null, age = 1;
  const point = {}, position = [0, 0, 0];
  const marker = root.addChild(scope.use(new Sprite()));
  marker.visible = false;
  const corners = marker.addChild(scope.use(new Sprite()));
  const health = marker.addChild(scope.use(new Sprite()));
  const g = corners.graphics;
  for (const [width, color] of [[4.5, 0x1b1820], [2.4, 0xffeb6a]]) {
    g.lineStyle(width, color);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      g.moveTo(6*a, 15*b).lineTo(15*a, 15*b).lineTo(15*a, 6*b);
    }
  }
  g.lineStyle(0).beginFill(0x111828).drawRect(-15, 17, 30, 5).endFill();
  g.beginFill(0xffe567).moveTo(-4,-22).lineTo(4,-22).lineTo(0,-17).lineTo(-4,-22).endFill();
  health.x = -14;
  health.y = 18;
  health.graphics.beginFill(0xff674a).drawRect(0, 0, 28, 3).endFill();

  function project(u) {
    if (!u?.alive || u.team === world.hero.team || !app.scene3d) return false;
    position[0] = u.x;
    position[1] = u.isBoss ? 1.1 : 0.6;
    position[2] = u.z;
    projectToViewport3D(app.scene3d.camera, position, w, h, point);
    return point.onScreen;
  }
  function pick(x, y) {
    let choice = null, best = Infinity;
    for (const units of [world.tanks, world.barrels]) {
      for (const u of units) {
        if (!project(u)) continue;
        const d = Math.hypot(point.x - x, point.y - y);
        const radius = (u.isBoss ? 29 : 21) / app.overlay.box.scale;
        if (d <= radius && d < best) {
          choice = u;
          best = d;
        }
      }
    }
    return choice;
  }
  function drop() {
    locked = null;
    marker.visible = false;
  }
  return {
    get locked() { return locked; },
    begin(e, x, y) {
      if (!pending && !world.autoBotP1) {
        pending = { id: e.pointerId, x: e.clientX, y: e.clientY, target: pick(x, y) };
      }
    },
    finish(e) {
      if (!pending || pending.id !== e.pointerId) return;
      const { x, y, target } = pending;
      pending = null;
      if (e.type !== 'pointerup' || Math.hypot(x - e.clientX, y - e.clientY) > 14) return;
      if (!target || target === locked) return drop();
      if (project(target)) {
        locked = target;
        age = 0;
        app.sound.play('targetLock', { pan: clamp(target.x / 20, -0.7, 0.7) });
      }
    },
    cancel() { pending = null; },
    drop,
    aim() {
      if (locked && !project(locked)) drop();
      if (locked) return focusAngle(world.hero, locked);
      const nearest = nearestTarget(world);
      return nearest ? Math.atan2(nearest.z - world.hero.z, nearest.x - world.hero.x) : null;
    },
    sync(dt) {
      if (!locked) return;
      if (!project(locked)) return drop();
      marker.visible = true;
      marker.x = point.x;
      marker.y = point.y;
      marker.scaleX = marker.scaleY = (locked.isBoss ? 1.65 : 1) * Math.max(1, 0.78 / app.overlay.box.scale);
      health.scaleX = clamp(locked.hp / (locked.maxHp ?? locked.hp), 0.001, 1);
      age += dt;
      corners.scaleX = corners.scaleY = app.reducedMotion ? 1 : 1 + 0.5 * Math.max(0, 1 - age / 0.18) ** 2;
    }
  };
}

// Retained overhead armor, including the last hit and a clear shield cue.
// A rotated viewport mounts a new HUD, so the same projection works on glass.
export function mountArmorReadout(root, scope, tank, width, height, scale) {
  const point = {}, position = [0, 1.4, 0];
  const bar = root.addChild(scope.use(new Sprite()));
  bar.touchEnabled = bar.touchChildren = false;
  bar.visible = false;
  bar.scaleX = bar.scaleY = clamp(.9 / scale, 1, 1.65);
  const strip = (x, y, w, h, color) => {
    const node = bar.addChild(scope.use(new Sprite()));
    node.x = x;
    node.y = y;
    node.graphics.beginFill(color).drawRect(0, 0, w, h).endFill();
    return node;
  };
  strip(-25, -4, 50, 9, 0x071421);
  const loss = strip(-23, -2, 46, 5, 0xffefd4);
  const armor = strip(-23, -2, 46, 5, tank.id === 'p1' ? 0x43efc7 : 0xffce54);
  const danger = strip(-23, -2, 46, 5, 0xff453d);
  const shield = strip(-23, -6, 46, 2, 0x78dfff);
  const fraction = () => clamp(tank.hp / Math.max(1,tank.maxHp), 0, 1);
  let previous = fraction(), hitAt = -1, from = previous;
  return (camera, time) => {
    position[0] = tank.x;
    position[2] = tank.z;
    projectToViewport3D(camera, position, width, height, point);
    bar.visible = tank.alive && point.onScreen;
    if (!bar.visible) return;
    bar.x = Math.round(point.x);
    bar.y = Math.round(point.y - 16 * bar.scaleY);
    const value = fraction();
    if (value < previous) {
      from = Math.max(previous, loss.scaleX);
      hitAt = time;
    } else if (value > previous) hitAt = -1;
    previous = value;
    loss.scaleX = value + (from - value) * clamp((hitAt + .65 - time) / .42, 0, 1);
    armor.visible = value > .35;
    danger.visible = !armor.visible;
    armor.scaleX = danger.scaleX = value;
    shield.visible = tank.shieldTimer > 0;
  };
}
