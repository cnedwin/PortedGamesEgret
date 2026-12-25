import { createShader2D, createShaderMaterial2D, prepareShaders2D } from '@egret/engine/shader2d';
import { VENT } from './rules/act.mjs';

// Read the act clock used by ventState. Pausing or hit-stop holds the same cutout.
export function ventHeat(vent, time, reducedMotion) {
  if (vent.state === 'on') return 1;
  if (vent.state !== 'warn') return 0;
  if (reducedMotion) return .65;
  const until = VENT.period - VENT.on - (time + vent.offset) % VENT.period;
  return .25 + .65 * Math.max(0, Math.min(1, 1 - until / VENT.warn));
}

export const ventShader = {
  name: 'Furnace grate',
  uniforms: { heat: { type: 'float', value: 0 } },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    float front = 1.0 - smoothstep(heat - 0.1, heat + 0.08, abs(uv.x - 0.5) * 2.0);
    float slats = 0.45 + 0.55 * smoothstep(0.1, 0.65, fract(uv.x * 8.0));
    vec3 coal = mix(vec3(0.95, 0.21, 0.04), vec3(1.0, 0.89, 0.35), heat);
    return vec4(mix(color.rgb, coal, front * slats * 0.88), color.a);
  }`
};

export async function prepareGrates(game) {
  const brass = createShaderMaterial2D(game.scope, { shader: createShader2D(ventShader) });
  const [report] = await prepareShaders2D(game, [brass]).catch(() => []);
  if (report?.state === 'ready') return brass;
  brass.dispose();
  return null;
}
