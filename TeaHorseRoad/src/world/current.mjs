// Keep Egret's Water3D displacement, refraction, soft depth, mirror and CPU wave
// clock. Only the water skin changes: a current carries wind-streaks downstream,
// and broken light grazes the shallow bed instead of outlining every intersection.
import { createCustomShader3D } from '@egret/engine/world3d';

export function dressCurrent(water) {
  const material = water.material, waves = material.shader;
  material.reflectionStrength = 0.62;
  material.reflectionDistortion = 0.068;
  material.shader = createCustomShader3D({
    key: 'tea-living-current-v1',
    uniforms: waves.uniforms,
    glslVertex: waves.glslVertex,
    wgslVertex: waves.wgslVertex,
    glslNormal: `
vec3 customNormal(vec3 normal, vec3 pos, vec2 uv) {
  vec4 a = uCustom[0], b = uCustom[1];
  vec2 flow = b.xy, side = vec2(-flow.y, flow.x);
  float time = a.x * a.w;
  vec2 p = vec2(dot(flow,pos.xz),dot(side,pos.xz)) - vec2(time * 1.43,0.0);
  float farFade = 1.0 / (1.0 + distance(pos, uCameraPosition.xyz) * 0.05);
  vec2 bend = vec2(sin(p.y * 2.71 + p.x * 0.59),sin(p.x * 1.76 - p.y * 0.37 + time * 0.72));
  vec2 q = (p + bend * 0.239) / uCustom[2].x;
  float ripple = sin(q.y * 6.1 - q.x * 1.48 + time * 2.7 + bend.x * 1.98) + 0.64 * sin(q.y * 12.5 + q.x * 2.93 + bend.x);
  float eddy = sin(q.x * 4.62 + q.y * 2.43 + bend.y) + 0.72 * sin(q.x * 7.24 - q.y * 6.52 - time);
  vec2 slope = (flow * (bend.x + eddy * 0.69) + side * (bend.y * 0.65 + ripple)) * b.w * farFade;
  slope += flow * (sin(p.x * 6.28318 / a.z + bend.x * 0.23) * a.y * 2.65 / a.z);
  return vec3(-slope.x, 1.0, -slope.y);
}`,
    wgslNormal: `
fn customNormal(normal: vec3f, pos: vec3f, uv: vec2f) -> vec3f {
  let a = material.custom[0];
  let b = material.custom[1];
  let flow = b.xy;
  let side = vec2f(-flow.y, flow.x);
  let time = a.x * a.w;
  let p = vec2f(dot(flow,pos.xz),dot(side,pos.xz)) - vec2f(time * 1.43,0.0);
  let farFade = 1.0 / (1.0 + distance(pos, frame.cameraPosition.xyz) * 0.05);
  let bend = vec2f(sin(p.y * 2.71 + p.x * 0.59),sin(p.x * 1.76 - p.y * 0.37 + time * 0.72));
  let q = (p + bend * 0.239) / material.custom[2].x;
  let ripple = sin(q.y * 6.1 - q.x * 1.48 + time * 2.7 + bend.x * 1.98) + 0.64 * sin(q.y * 12.5 + q.x * 2.93 + bend.x);
  let eddy = sin(q.x * 4.62 + q.y * 2.43 + bend.y) + 0.72 * sin(q.x * 7.24 - q.y * 6.52 - time);
  var slope = (flow * (bend.x + eddy * 0.69) + side * (bend.y * 0.65 + ripple)) * b.w * farFade;
  slope += flow * (sin(p.x * 6.28318 / a.z + bend.x * 0.23) * a.y * 2.65 / a.z);
  return vec3f(-slope.x, 1.0, -slope.y);
}`,
    glsl: `
vec4 customFragment(vec4 color, vec3 pos, vec3 normal, vec2 uv) {
  vec4 a = uCustom[0], look = uCustom[3];
  float gap = clamp(sceneDistance - surfaceDistance, 0.0, 75.0);
  vec3 ray = normalize(uCameraPosition.xyz - pos);
  float depth = gap * max(ray.y,0.06);
  float deep = smoothstep(0.05, look.w * 0.85, depth);
  float clock = a.x * a.w;
  vec2 p = pos.xz - uCustom[1].xy * clock * 0.64;
  float web = sin(9.2*p.y + sin(3.3*p.x + clock)) + sin(5.6*p.x + 1.8*sin(6.4*p.y - clock));
  float flecks = smoothstep(1.57,1.94,web) * (1.0-smoothstep(0.0,look.x,depth));
  float sparkle = look.z * (1.0-deep) * pow(max(0.0,1.0-abs(web)),5.0);
  vec3 lit = color.rgb / (1.0 + 3.2 * dot(color.rgb,vec3(0.21,0.72,0.07)));
  lit *= 0.32 + 0.27 * deep;
  lit += vec3(0.006,0.025,0.022) * deep + vec3(0.69,0.86,0.72) * sparkle;
  return vec4(lit + vec3(0.112,0.14,0.13) * flecks, 1.0 - 0.16 * flecks);
}`,
    wgsl: `
fn customFragment(color: vec4f, pos: vec3f, normal: vec3f, uv: vec2f) -> vec4f {
  let a = material.custom[0];
  let look = material.custom[3];
  let gap = clamp(sceneDistance - surfaceDistance, 0.0, 75.0);
  let ray = normalize(frame.cameraPosition.xyz - pos);
  let depth = gap * max(ray.y,0.06);
  let deep = smoothstep(0.05, look.w * 0.85, depth);
  let clock = a.x * a.w;
  let p = pos.xz - material.custom[1].xy * clock * 0.64;
  let web = sin(9.2*p.y + sin(3.3*p.x + clock)) + sin(5.6*p.x + 1.8*sin(6.4*p.y - clock));
  let flecks = smoothstep(1.57,1.94,web) * (1.0-smoothstep(0.0,look.x,depth));
  let sparkle = look.z * (1.0-deep) * pow(max(0.0,1.0-abs(web)),5.0);
  var lit = color.rgb / (1.0 + 3.2 * dot(color.rgb,vec3f(0.21,0.72,0.07)));
  lit *= 0.32 + 0.27 * deep;
  lit += vec3f(0.006,0.025,0.022) * deep + vec3f(0.69,0.86,0.72) * sparkle;
  return vec4f(lit + vec3f(0.112,0.14,0.13) * flecks, 1.0 - 0.16 * flecks);
}`
  });
}
