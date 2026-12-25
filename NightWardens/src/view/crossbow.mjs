import { createShader2D, createShaderMaterial2D, prepareShaders2D } from '@egret/engine/shader2d';
import { turretStats, wardLevel } from '../sim/world.mjs';

// Stamp the charge on the stock, without changing the bolts' aim or clock.
// The fourth shot of the chain ward charges violet, including while waiting for a target.
export function bowCharge(world, reducedMotion) {
  const { shots, cooldown } = world.turret;
  const nextChain = wardLevel(world, 'chain') > 0 && shots % 4 === 3;
  const progress = reducedMotion ? 0 : 1 - Math.max(0, Math.min(1, cooldown / turretStats(world).interval));
  return [progress, Number(nextChain)];
}

export const chargeShader = {
  name: 'Talisman charge',
  uniforms: { charge: { type: 'vec2', value: [0, 0] } },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    float stock = 1.0 - smoothstep(0.045, 0.14, abs(uv.x - 0.5));
    float loaded = smoothstep(0.0, 0.13, charge.x + uv.y - 1.0);
    vec3 metal = mix(vec3(1.0, 0.68, 0.22), vec3(0.78, 0.65, 1.0), charge.y);
    float ward = charge.y * (0.28 + 0.18 * smoothstep(0.12, 0.34, abs(uv.x - 0.5)));
    return vec4(mix(color.rgb, metal, ward + 0.45 * loaded * stock), color.a);
  }`
};

export async function prepareCrossbow(game) {
  const material = createShaderMaterial2D(game.scope, { shader: createShader2D(chargeShader) });
  const reports = await prepareShaders2D(game, [material]).catch(() => []);
  if (reports[0]?.state === 'ready') return material;
  material.dispose();
  return null;
}
