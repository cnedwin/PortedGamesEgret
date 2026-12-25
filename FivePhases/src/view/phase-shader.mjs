// One material for the bronze dial, exchange paths, dissolving emblems and hits.
// No screen or clock reads. Progress belongs to the same queue as the game.
export const phaseShader = {
  name: 'FivePhasesInlay',
  uniforms: {
    mode: { type: 'float', value: 0 },
    pigment: { type: 'color', value: 0xffc456 },
    progress: { type: 'float', value: 0, min: 0, max: 1 },
  },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    vec3 gold = vec3(1.0, 0.85, 0.42);
    if (mode > 2.5) {
      vec2 axis = localPosition / max(1.0, length(localPosition));
      float angle = progress * 6.2831853;
      float ray = dot(axis, vec2(sin(angle), -cos(angle)));
      float glow = smoothstep(0.34, 1.0, ray);
      float glint = smoothstep(0.975, 1.0, ray);
      return vec4(mix(color.rgb, gold, glow) + vec3(0.6, 0.55, 0.48) * glint,
                  color.a * (0.34 + 0.66 * glow));
    }
    if (mode > 1.5) {
      return vec4(mix(color.rgb, pigment, progress * 0.68), color.a);
    }
    if (mode > 0.5) {
      vec2 p = (uv - vec2(0.5)) * 2.0;
      float r = length(p) + 0.07 * sin(10.0 * p.y + p.x * 4.0) * sin(p.x * 13.0 - p.y * 3.0);
      float edge = 1.66 - r - 1.8 * progress;
      vec3 lit = mix(color.rgb, pigment, 0.4);
      vec3 heat = vec3(1.0, 0.98, 0.77);
      return vec4(mix(heat, lit, smoothstep(0.01, 0.32, edge)), color.a * smoothstep(0.0, 0.08, edge));
    }
    float sheen = 1.0 - smoothstep(0.02, 0.31, abs(uv.x + uv.y * 0.5 - progress * 2.0 + 0.25));
    return vec4(mix(color.rgb, pigment, 0.19) + gold * sheen * 0.56, color.a);
  }`,
};
