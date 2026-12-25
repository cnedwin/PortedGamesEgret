// One atlas material, one vec4 per sprite. The battle clock stops in menus.
// x selects the mark, y tracks its progress, z flags danger and w controls motion.
export const tideShader = {
  name: 'Sea lanes',
  uniforms: { mark: { type: 'vec4', value: [0, 0, 0, 0] } },
  fragment: `
float band(float x, float width, float edge) {
  return 1.0 - smoothstep(width, width + edge, abs(x));
}

vec4 customFragment(vec4 color, vec2 uv) {
  float progress = mark.y;
  float urgent = mark.z;
  vec3 paper = vec3(1.0, 0.94, 0.69);
  vec3 vermilion = mix(vec3(0.94, 0.35, 0.18), vec3(1.0, 0.15, 0.12), urgent);
  if (mark.x > 1.5) {
    // Follow the atlas anchor at (3,14). A solid front advances towards the arrowhead.
    float x = (uv.x * 92.0 - 3.0) / 84.0;
    float y = abs(uv.y * 2.0 - 1.0) * 1.4;
    float outline = max(y, (x - 0.82) / 0.18 + y);
    float inside = (1.0 - smoothstep(0.97, 1.03, outline)) * smoothstep(0.0, 0.09, x);
    float front = x + y * 0.08;
    float crest = band(front - progress, 0.006, 0.025);
    float chevron = band(fract(front * 4.0) - 0.52, 0.023, 0.045) * (1.0 - smoothstep(0.43, 0.62, y));
    float line = band(outline - 0.965, 0.022, 0.05);
    float glow = max(line, max(crest, chevron));
    float fill = 0.18 + 0.12 * urgent + 0.22 * (1.0 - smoothstep(progress, progress + 0.02, front));
    return vec4(mix(vermilion, paper, glow * 0.88), inside * min(1.0, fill + glow * 0.78));
  }
  vec2 p = (uv - 0.5) * 2.0;
  float d = length(p);
  float a = atan(p.y, p.x + 0.00001);
  if (mark.x > 0.5) {
    // A stationary perimeter and a contracting fuse distinguish the hit radius from time.
    float r = d * (64.0 / 55.0);
    float rim = band(r - 0.98, 0.012, 0.034);
    float dial = band(r - 0.91, 0.008, 0.022) * smoothstep(-0.3, 0.1, cos(12.0*a));
    float fuse = band(r - (0.86 - 0.55*progress), 0.009, 0.043);
    float fill = (1.0 - smoothstep(0.95, 1.0, r)) * (0.18 + urgent*0.11 + progress*0.12);
    float edge = max(rim, max(dial, fuse));
    return vec4(mix(vermilion, paper, 0.69*edge), min(1.0, fill + edge * 0.88));
  }
  // Two broken ripples and a gold lotus under the rider, bounded to the wake sprite.
  float petal = cos(8.0*a);
  float r = d + 0.025*sin(3.0*a + progress) + 0.018*sin(7.0*a - 1.3*progress);
  float ring = band(r - 0.65, 0.012, 0.043) * (0.70 + 0.30*sin(5.0*a + progress));
  float foam = band(r - 0.82 - 0.03*sin(progress), 0.003, 0.030) * smoothstep(-0.25, 0.66, cos(a*4.0 - progress));
  float lotus = band(d - 0.43 - 0.14*petal, 0.006, 0.04);
  float core = 1.0 - smoothstep(0.26, 0.97, d);
  vec3 jade = mix(vec3(0.11, 0.82, 0.79), vec3(0.93, 0.34, 0.10), urgent);
  float ink = max(ring, max(foam, 0.85*lotus));
  return vec4(mix(jade, paper, lotus + 0.28*ring), min(1.0, ink + core * (0.23 + mark.w*0.16)));
}`
};
