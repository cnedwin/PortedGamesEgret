import { createShader2D, createShaderMaterial2D, prepareShaders2D } from '@egret/engine/shader2d';
import { forecastHits } from '../sim/campaign-ai.mjs';

// Use the collision rule for both the initial strike and its live aftershocks.
// Dotted previews of future waves have no independent timer until the first strike.
export function imminentStrike({ hero, enemies, hazards }) {
  let next = null;
  for (const enemy of enemies) {
    const mark = enemy.telegraph;
    if (enemy.dead || !mark || (next && mark.remaining >= next.remaining)) continue;
    if (forecastHits(hero, mark) || mark.extra?.some(area => forecastHits(hero, area))) next = mark;
  }
  for (const mark of hazards ?? []) {
    if ((!next || mark.remaining < next.remaining) && forecastHits(hero, mark)) next = mark;
  }
  return next ? 1 - Math.min(1, Math.max(0, next.remaining / Math.max(.01, next.total))) : null;
}

export const sealShader = {
  name: 'Cinnabar countdown',
  uniforms: { elapsed: { type: 'float', value: 0, min: 0, max: 1 } },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    float front = abs(localPosition.x) - (40.0 - 16.0 * elapsed);
    float lit = smoothstep(-1.2, 1.2, front);
    float gold = 1.0 - smoothstep(0.0, 2.4, abs(front));
    return vec4(mix(color.rgb, vec3(1.0, 0.38, 0.16), lit * 0.86) + vec3(0.36, 0.55, 0.32) * gold, color.a);
  }`
};

export async function prepareSeal(game, scope) {
  const ink = createShaderMaterial2D(scope, { shader: createShader2D(sealShader) });
  const [report] = await prepareShaders2D(game, [ink]).catch(() => []);
  if (report?.state === 'ready') return ink;
  ink.dispose();
  return null;
}
