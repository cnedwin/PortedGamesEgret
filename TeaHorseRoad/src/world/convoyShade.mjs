// A sun-side penumbra and a tighter underside on the terrain itself. Projecting
// in world coordinates avoids hovering, z-fighting and per-wheel decal churn.
import { createCustomShader3D } from '@egret/engine/world3d';

export function convoyShade() {
  const shader = createCustomShader3D({
    key: 'tea-road-contact-v2',
    glsl: `
vec4 customFragment(vec4 color, vec3 pos, vec3 normal, vec2 uv) {
  float light = dot(texture(uSplatWeights,uv),vec4(1.));
  float shade = 0.;
  for (int i=0;i<3;i++) {
    vec4 truck = uCustom[i];
    vec2 v = pos.xz-truck.xy;
    vec2 d = vec2(dot(v, truck.zw), dot(v, vec2(-truck.w,truck.z)));
    vec2 s = max(abs(d) - vec2(.87, 2.84), vec2(0.));
    float contact = 1. - smoothstep(0., 1.28, dot(s,s));
    v += vec2(1.04,-1.55);
    d = vec2(dot(v, truck.zw), dot(v, vec2(-truck.w,truck.z)));
    s = max(abs(d)-vec2(.8, 2.6), vec2(0.));
    shade = max(shade, max(contact*.76,(1.-smoothstep(0.,3.1,dot(s,s)))*uCustom[3].x));
  }
  // Compress only the hot grazing reflection, retaining the albedo beneath it.
  float excess = max(dot(color.rgb, vec3(.2126,.7152,.0722)) - .22, 0.);
  return vec4(color.rgb / (1. + excess * 1.55) * (light * 1.04 + .06) * (1.-shade*vec3(1.,.94,.84)),color.a);
}`,
    wgsl: `
fn customFragment(color: vec4f, pos: vec3f, normal: vec3f, uv: vec2f) -> vec4f {
  let light = dot(textureSample(lightTexture,lightSampler,uv),vec4f(1.));
  var shade = 0.;
  for (var i=0; i<3; i++) {
    let truck = material.custom[i];
    let axis = vec2f(-truck.w,truck.z);
    var v = pos.xz-truck.xy;
    var d = vec2f(dot(v, truck.zw), dot(v, axis));
    var s = max(abs(d) - vec2f(.87, 2.84), vec2f(0.));
    let contact = 1. - smoothstep(0., 1.28, dot(s,s));
    v += vec2f(1.04,-1.55);
    d = vec2f(dot(v,truck.zw),dot(v,axis));
    s = max(abs(d)-vec2f(.8,2.6),vec2f(0.));
    shade = max(shade,max(contact*.76,(1.-smoothstep(0.,3.1,dot(s,s)))*material.custom[3].x));
  }
  let excess = max(dot(color.rgb, vec3f(.2126,.7152,.0722)) - .22, 0.);
  return vec4f(color.rgb / (1. + excess * 1.55) * (light * 1.04 + .06) * (vec3f(1.)-shade*vec3f(1.,.94,.84)),color.a);
}`
  });
  return {
    shader,
    update(trucks, low) {
      const u = shader.uniforms;
      for (let i = 0; i < 3; i++) {
        const b = trucks[i]?.chassis;
        if (!b) { u[i * 4] = 1e4; u[i * 4 + 2] = 1; continue; }
        const [x,y,z,w] = b.quaternion;
        const angle = Math.atan2(2 * (x*z + w*y), 1 - 2*(x*x + y*y));
        u[i*4] = b.position[0]; u[i*4+1] = b.position[2];
        u[i*4+2] = Math.cos(angle); u[i*4+3] = -Math.sin(angle);
      }
      u[12] = low ? 0.48 : 0.09;
    }
  };
}
