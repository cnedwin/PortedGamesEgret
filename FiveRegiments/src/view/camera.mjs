// The camera over the player's right shoulder. It turns with the mouse; locked on, it swings to keep the foe in
// view. It eases toward where it should be, kicks on heavy blows and pulls in a little while he guards, and it
// does not pass through the posts of the field.
import { floorAt } from '../sim/terrain.mjs';
import { createCinematicFrame } from './cinematic-frame.mjs';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createCameraRig(camera) {
  const staging = createCinematicFrame();
  // Keep the drill's orbital motion separate from translation. Damping world
  // coordinates directly cuts through the avatar on a rapid half-turn.
  const orbit = { active:false, x:0, y:0, z:0 };
  let firstPerson = false;
  const rig = {
    at: [0, 1.6, -4],
    look: [0, 1.4, 0],
    shake: 0,
    shakeT: 0,
    distance: 3.3,
    up: 0,
    bowFrame: 0,
    contact: [0, 0, 0]
  };
  /**
   * Follow `hero` with heading `yaw` and elevation `pitch`. `target` is the locked foe or null; `place` has posts.
   * Returns the yaw the camera settled on (locking turns it).
   */
  rig.update = (dt, { hero, yaw, pitch, target, targetYaw, place, duel = false, direct = false, guard = false, dead = false, finish = 0, mounted = false, view = 'third', zoom = 1, eye = null, aimingBow = false, reducedMotion = false }) => {
    // The interactive view never inherits motion from a menu camera.
    staging.clear();
    if (target) {
      const want = targetYaw ?? Math.atan2(target.x - hero.x, target.z - hero.z);
      const delta = wrap(want - yaw) * (1 - Math.exp(-dt * (duel || direct ? 11 : 7)));
      // Avoid a one-frame whip when selecting an opponent behind the player.
      const limit = Math.min(.24, dt * 7.8);
      yaw += Math.max(-limit, Math.min(limit, delta));
    }
    const gate = place?.exit;
    const entry = place?.spawn;
    if (dead && gate && entry && Math.hypot(hero.x - gate.x, hero.z - gate.z) <= gate.r + 1) {
      // The normal pullback can put a defeat shot behind the gatehouse. Cut to the field side before framing the body.
      const intoField = Math.atan2(entry.x - gate.x, entry.z - gate.z);
      const x = Math.sin(intoField), z = Math.cos(intoField), floor = hero.floor ?? 0;
      rig.snap([hero.x + x * 4.1 + z * 0.65, floor + 1.95, hero.z + z * 4.1 - x * 0.65],
        [hero.x, floor + 0.58, hero.z]);
      return yaw;
    }
    const contactDecay = Math.exp(-dt * 22);
    for (let i = 0; i < rig.contact.length; i++) rig.contact[i] *= contactDecay;
    // On horseback the camera rides higher and further back.
    rig.up += ((mounted ? 0.85 : 0) - rig.up) * (1 - Math.exp(-dt * 4));
    const bowFrame = aimingBow && view === 'third' && !dead && !finish ? 1 : 0;
    rig.bowFrame += (bowFrame - rig.bowFrame) * (1 - Math.exp(-dt * (duel?11:7)));
    // The first-person view (V): at his eyes, looking where the mouse looks; it gives way to the shoulder view when he
    // falls or the fight ends.
    if (view === 'first' && eye && !dead && !finish) {
      firstPerson = true;
      orbit.active = false;
      const fwd = [Math.sin(yaw) * Math.cos(pitch * 0.9), -Math.sin(pitch * 0.9) + 0.02, Math.cos(yaw) * Math.cos(pitch * 0.9)];
      const at = [eye[0] + fwd[0] * 0.14, eye[1], eye[2] + fwd[2] * 0.14];
      for (let i = 0; i < 3; i++) {
        rig.at[i] = at[i];
        rig.look[i] = at[i] + fwd[i] * 4;
      }
      rig.shake = Math.max(0, rig.shake - dt * 2.4);
      camera.setPosition(rig.at[0] + rig.contact[0] * 0.45, rig.at[1] + rig.contact[1] * 0.45, rig.at[2] + rig.contact[2] * 0.45);
      camera.lookAt(rig.look[0], rig.look[1], rig.look[2]);
      return yaw;
    }
    const dist = ((dead ? 5 : duel ? (guard?3.14:3.42) : guard ? 3.4 : 3.9) + finish * 1.2 + rig.up * 1.4 - 0.34 * rig.bowFrame) * zoom;
    rig.distance += (dist - rig.distance) * (1 - Math.exp(-dt * 5));
    const fwd = [Math.sin(yaw), Math.cos(yaw)];
    const right = [-Math.cos(yaw), Math.sin(yaw)];
    // In the drill, converge on the far shoulder of the partner. The camera can
    // see the gap between bodies while both actors are close to the aim axis.
    const shoulder = duel ? Math.min(2.12, 1.14 * (camera.aspect || 1.6)) : .78;
    const focus = duel ? 1.72 : 4, offset = duel ? -.07 * shoulder : shoulder*.5;
    // Reveal the hands from the draw side while keeping the sight point fixed.
    const close = target && !dead && !aimingBow ? Math.min(1,Math.max(0,(4.7-Math.hypot(target.x-hero.x,target.z-hero.z))/2)) : 0;
    const side = target?.act?.line === 'R' ? -.28 : .46;
    rig.weaponSide = (rig.weaponSide ?? 0) + (side*close - (rig.weaponSide ?? 0)) * (1-Math.exp(-dt*7));
    const drawSide = shoulder + 0.56 * rig.bowFrame + rig.weaponSide;
    const orbiting = duel || direct;
    if (orbiting) {
      const follow = orbit.active ? 1 - Math.exp(-dt * 25) : 1;
      orbit.x += (hero.x - orbit.x) * follow;
      orbit.y += ((hero.floor ?? 0) - orbit.y) * follow;
      orbit.z += (hero.z - orbit.z) * follow;
    }
    orbit.active = orbiting;
    const x = orbiting ? orbit.x : hero.x, z = orbiting ? orbit.z : hero.z;
    const floor = orbiting ? orbit.y : (hero.floor ?? 0);
    const height = floor + (duel ? 1.82 : 1.65) + rig.up + Math.sin(pitch) * rig.distance + 0.09 * rig.bowFrame;
    let cx = x - fwd[0] * Math.cos(pitch) * rig.distance + right[0] * drawSide,
      cz = z - fwd[1] * Math.cos(pitch) * rig.distance + right[1] * drawSide;
    // Keep out of posts: pull in along the line to the shoulder.
    for (const post of place?.posts ?? []) {
      const dx = cx - post.x,
        dz = cz - post.z,
        d = Math.hypot(dx, dz),
        need = post.r + 0.35;
      if (d < need && d > 1e-4) {
        cx = post.x + (dx / d) * need;
        cz = post.z + (dz / d) * need;
      }
    }
    const want = [cx, Math.max(floorAt(place, cx, cz) + 0.4, height), cz];
    const lookAt = [x + fwd[0] * focus + right[0] * offset, floor + 1.3 + rig.up * 0.7 - Math.sin(pitch) * 1.4, z + fwd[1] * focus + right[1] * offset];
    const k = orbiting || firstPerson ? 1 : 1 - Math.exp(-dt * 16);
    firstPerson = false;
    for (let i = 0; i < 3; i++) {
      rig.at[i] += (want[i] - rig.at[i]) * k;
      rig.look[i] += (lookAt[i] - rig.look[i]) * k;
    }
    rig.shake = Math.max(0, rig.shake - dt * 2.4);
    rig.shakeT += dt;
    // Keep follow, contact offsets and returned heading untouched. Only the
    // decorative oscillation is softer and slower; reduced motion removes it.
    const s = reducedMotion ? 0 : rig.shake * rig.shake * 0.042;
    const jx = Math.sin(rig.shakeT * 34) * s,
      jy = Math.sin(rig.shakeT * 27 + 1) * s;
    camera.setPosition(rig.at[0] + jx + rig.contact[0], rig.at[1] + jy + rig.contact[1], rig.at[2] + rig.contact[2]);
    camera.lookAt(rig.look[0], rig.look[1] + jy * 0.5, rig.look[2]);
    return yaw;
  };
  rig.kick = (amount = 0.5, bearing) => {
    // A compact recoil and recovery always begin on contact, independent of
    // the menu/idle time before it. A noisy crowd cannot build up a tremor.
    rig.shakeT = 0;
    rig.shake = Math.min(1, Math.max(amount, rig.shake*.78));
    if (Number.isFinite(bearing)) {
      const push = Math.min(1, amount) * 0.085;
      rig.contact[0] = Math.sin(bearing) * push;
      rig.contact[1] = -push * 0.2;
      rig.contact[2] = Math.cos(bearing) * push;
    }
  };
  /** A camera somewhere fixed, for the title and between fights. */
  rig.frame = (dt, from, to, rate = 2, options = {}) => {
    staging.update(rig.at, rig.look, from, to, dt, rate, options);
    camera.setPosition(rig.at[0], rig.at[1], rig.at[2]);
    camera.lookAt(rig.look[0], rig.look[1], rig.look[2]);
  };
  rig.snap = (from, to) => {
    staging.clear();
    orbit.active = firstPerson = false;
    rig.at = [...from];
    rig.look = [...to];
    rig.bowFrame = 0;
    rig.shake = rig.shakeT = 0;
    rig.contact.fill(0);
    camera.setPosition(...from);
    camera.lookAt(...to);
  };
  return rig;
}
