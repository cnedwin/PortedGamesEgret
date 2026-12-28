import {
  createTrail3D, createGpuParticles3D, createDecal3D, createUnlitMaterial3D, setColor3D,
} from '@egret/engine/world3d';
import { technique } from './dream-techniques.mjs';

// Turn based fights have one moving attacking hand at a time. Keep a single
// strip, and a fixed pool for simultaneous contacts, including the tournament.
export function createStrikeArt(scene, floor, own, sound) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ribbon = scene.addChild(own(createTrail3D({
    points: 17, lifetime: .135, minDistance: .018, width: .085, endWidth: .004,
    color: 0xffffe7, endColor: 0xa88855, opacity: .86, endOpacity: 0,
  })));
  const pools = Array.from({ length: 4 }, (_, n) => {
    const sparks = scene.addChild(own(createGpuParticles3D({
      count: 14, seed: 725 + n, loop: false, duration: .034, lifetime: [.11,.32],
      speed: [1.5,5.9], spread: 1.36, startSize: [.024,.077], endScale: .07,
      startColor: n%2 ? 0xd6faff : 0xfff4b0, endColor: n%2 ? 0x72b6e5 : 0xe97124,
      gravity: [0,-13,0], drag: 2.6, fadeIn: 0, fadeOut: .8, floor: 0,
    })));
    sparks.visible = sparks.castShadow = sparks.pickable = false;
    return sparks;
  });
  const dust = Array.from({length: 4}, () => own(createUnlitMaterial3D({ color: 0x24160f, alphaMode: 'blend',
    opacity: .3, side: 'double', depthWrite: false, toneMapped: false })));
  const active = new WeakSet(), scars = [];
  let last, lastProgress, cursor = 0, sounded = false;
  function discard() {
    const { mesh } = scars.shift();
    floor.removeChild(mesh);
    dust.push(mesh.material);
    mesh.geometry.dispose();
  }
  own({ dispose() { while (scars.length) discard(); } });
  function step(delta, attack, actor, role, hits) {
    const still = reduced.matches;
    const changed = !attack || last !== attack.key || lastProgress > attack.progress;
    if (changed) sounded = false;
    const stroke = attack && role && actor && !role.dead && actor.root.visible;
    const style = stroke ? technique(role.selectedMagicId) : undefined;
    if (stroke && !sounded && attack.progress >= attack.impactAt * .54 && attack.progress <= attack.impactAt) {
      sound?.(style?.form ?? (actor.weapon ? 'sword' : 'palm'));
      sounded = true;
    }
    const cutting = stroke && !still && attack.progress >= attack.impactAt * .42 && attack.progress <= attack.impactAt + .19;
    const target = cutting ? (actor.weapon?.tip ?? actor.hand) : undefined;
    if (still || (changed && attack)) ribbon.clear();
    if (target && (changed || target !== ribbon.target)) {
      const palette = style?.palette;
      setColor3D(ribbon.color, palette?.[3] ?? 0xfffbd6);
      setColor3D(ribbon.endColor, palette?.[1] ?? 0xf5a139);
      ribbon.width = (actor.weapon ? .105 : .067) * (style?.weight ?? 1);
    }
    ribbon.target = target;
    if (target || ribbon.pointCount) ribbon.update(delta);
    ribbon.visible = ribbon.pointCount > 2;
    last = attack?.key;
    lastProgress = attack?.progress;
    for (const burst of pools) if (burst.visible) {
      burst.update(delta);
      if (still || burst.isFinished) burst.visible = false;
    }
    for (const scar of scars) scar.age += delta;
    while (scars.length && (still || scars[0].age > .85)) discard();
    for (const { mesh, age } of scars) mesh.material.opacity = .37 * (1 - age / .85) ** 2;
    for (const hit of hits) {
      if (active.has(hit)) continue;
      active.add(hit);
      if (still) continue;
      const burst = pools[cursor++ % pools.length];
      burst.setPosition(hit.x,.74,hit.y);
      burst.restart();
      burst.visible = true;
      if (!floor || scars.length >= 4) continue;
      const angle = Math.atan2(hit.y-(role?.y ?? 0),hit.x-(role?.x ?? 0));
      const mark = createDecal3D(floor, dust.at(-1), {
        normal:[0,1,0], position:[hit.x,0,hit.y], rotation:-angle, offset:.012,
        width:.88, height:.044, depth:.13,
      });
      if (mark) {
        dust.pop().opacity = .37;
        mark.pickable = mark.castShadow = false;
        scars.push({mesh:mark, age:0});
      }
    }
  }
  return { step, get tracing() { return ribbon.visible; },
    get bursts() { return pools.filter(b => b.visible).length; } };
}
