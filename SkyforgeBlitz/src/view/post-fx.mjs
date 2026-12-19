// 屏幕空间次世代后处理管线（ACES + 3 级 HDR Bloom + 自定义 GLSL/WGSL 双后端冲击波与引力透镜）：
// uPostCustom[0]: (shockUvX, shockUvY, shockRadius, shockStrength) -> 爆炸空气折射冲击波 + 径向色差撕裂
// uPostCustom[1]: (vortexUvX, vortexUvY, vortexRadius, vortexStrength) -> 雷克斯必杀「奇点引力黑洞」视界旋转扭曲
// uPostCustom[2]: (flashBoost, dramaVignette, aspect, time) -> 白炽爆轰闪光增益与电影级暗角

import { projectToViewport3D } from '@egret/engine/world3d';

const POST_GLSL = `
vec3 customPost(vec3 color, vec2 uv) {
  vec4 shock = uPostCustom[0];
  vec4 vortex = uPostCustom[1];
  vec4 screenFx = uPostCustom[2];
  float aspect = max(0.5, screenFx.z);
  vec2 sampleUv = uv;
  vec3 c = color;

  // 1) 奇点黑洞视界引力透镜旋转与吸入扭曲
  if (vortex.w > 0.005) {
    vec2 dv = (sampleUv - vortex.xy) * vec2(aspect, 1.0);
    float r = length(dv);
    if (r < vortex.z && r > 0.0005) {
      float fall = 1.0 - r / vortex.z;
      float angle = fall * fall * vortex.w * 4.2;
      float s = sin(angle), co = cos(angle);
      vec2 rot = vec2(dv.x * co - dv.y * s, dv.x * s + dv.y * co);
      rot *= mix(1.0, 0.58, fall * vortex.w);
      sampleUv = vortex.xy + rot / vec2(aspect, 1.0);
      c = sceneColor(clamp(sampleUv, vec2(0.002), vec2(0.998)));
      float ring = exp(-abs(r - vortex.z * 0.28) * 38.0) * vortex.w;
      c += vec3(0.75, 0.28, 1.95) * ring * 1.4;
      float horizon = 1.0 - smoothstep(vortex.z * 0.08, vortex.z * 0.22, r);
      c = mix(c, vec3(0.01, 0.0, 0.03), horizon * clamp(vortex.w * 1.3, 0.0, 1.0));
    }
  }

  // 2) 爆炸空气折射球形冲击波 + RGB 径向色差分离（Chromatic Aberration）
  if (shock.w > 0.005) {
    vec2 ds = (sampleUv - shock.xy) * vec2(aspect, 1.0);
    float dist = length(ds);
    float bandWidth = 0.065 + shock.z * 0.05;
    float delta = abs(dist - shock.z);
    if (delta < bandWidth && dist > 0.0005) {
      float profile = cos((delta / bandWidth) * 1.5707963);
      profile = profile * profile;
      vec2 dir = (ds / dist) / vec2(aspect, 1.0);
      vec2 offset = dir * (profile * shock.w * 0.038);
      float rCh = sceneColor(clamp(sampleUv + offset * 1.38, vec2(0.002), vec2(0.998))).r;
      float gCh = sceneColor(clamp(sampleUv + offset, vec2(0.002), vec2(0.998))).g;
      float bCh = sceneColor(clamp(sampleUv + offset * 0.62, vec2(0.002), vec2(0.998))).b;
      c = vec3(rCh, gCh, bCh) + vec3(0.32, 0.26, 0.2) * profile * shock.w * 0.45;
    }
  }

  // 3) 瞬时爆轰白炽曝光脉冲与高抛绝杀镜头暗角
  if (screenFx.x > 0.002) {
    c *= 1.0 + screenFx.x * 0.65;
  }
  if (screenFx.y > 0.002) {
    float edge = length((uv - vec2(0.5)) * vec2(1.15, 1.35));
    c *= 1.0 - smoothstep(0.38, 0.92, edge) * screenFx.y * 0.45;
  }
  return c;
}
`;

const POST_WGSL = `
fn customPost(color: vec3f, uv: vec2f) -> vec3f {
  let shock = params.custom[0];
  let vortex = params.custom[1];
  let screenFx = params.custom[2];
  let aspect = max(0.5, screenFx.z);
  var sampleUv = uv;
  var c = color;

  if (vortex.w > 0.005) {
    let dv = (sampleUv - vortex.xy) * vec2f(aspect, 1.0);
    let r = length(dv);
    if (r < vortex.z && r > 0.0005) {
      let fall = 1.0 - r / vortex.z;
      let angle = fall * fall * vortex.w * 4.2;
      let s = sin(angle);
      let co = cos(angle);
      var rot = vec2f(dv.x * co - dv.y * s, dv.x * s + dv.y * co);
      rot *= mix(1.0, 0.58, fall * vortex.w);
      sampleUv = vortex.xy + rot / vec2f(aspect, 1.0);
      c = sceneColor(clamp(sampleUv, vec2f(0.002), vec2f(0.998)));
      let ring = exp(-abs(r - vortex.z * 0.28) * 38.0) * vortex.w;
      c += vec3f(0.75, 0.28, 1.95) * ring * 1.4;
      let horizon = 1.0 - smoothstep(vortex.z * 0.08, vortex.z * 0.22, r);
      c = mix(c, vec3f(0.01, 0.0, 0.03), horizon * clamp(vortex.w * 1.3, 0.0, 1.0));
    }
  }

  if (shock.w > 0.005) {
    let ds = (sampleUv - shock.xy) * vec2f(aspect, 1.0);
    let dist = length(ds);
    let bandWidth = 0.065 + shock.z * 0.05;
    let delta = abs(dist - shock.z);
    if (delta < bandWidth && dist > 0.0005) {
      var profile = cos((delta / bandWidth) * 1.5707963);
      profile = profile * profile;
      let dir = (ds / dist) / vec2f(aspect, 1.0);
      let offset = dir * (profile * shock.w * 0.038);
      let rCh = sceneColor(clamp(sampleUv + offset * 1.38, vec2f(0.002), vec2f(0.998))).r;
      let gCh = sceneColor(clamp(sampleUv + offset, vec2f(0.002), vec2f(0.998))).g;
      let bCh = sceneColor(clamp(sampleUv + offset * 0.62, vec2f(0.002), vec2f(0.998))).b;
      c = vec3f(rCh, gCh, bCh) + vec3f(0.32, 0.26, 0.2) * profile * shock.w * 0.45;
    }
  }

  if (screenFx.x > 0.002) {
    c *= 1.0 + screenFx.x * 0.65;
  }
  if (screenFx.y > 0.002) {
    let edge = length((uv - vec2f(0.5)) * vec2f(1.15, 1.35));
    c *= 1.0 - smoothstep(0.38, 0.92, edge) * screenFx.y * 0.45;
  }
  return c;
}
`;

export function installSkyforgePostFx(renderer, createCustomPost3D) {
  const custom = createCustomPost3D({
    key: 'skyforge-shockwave-post-v2',
    glsl: POST_GLSL,
    wgsl: POST_WGSL,
    uniforms: new Float32Array(16)
  });

  Object.assign(renderer.postProcess, {
    enabled: true,
    bloom: true,
    bloomLevels: 3,
    bloomThreshold: 0.92,
    bloomKnee: 0.45,
    bloomIntensity: 0.198,
    fxaa: true,
    saturation: 1.04,
    contrast: 1.06,
    brightness: 0.982,
    vignette: 0.2,
    custom
  });

  let shock = null;
  let vortex = null;
  let flash = 0;
  let drama = 0;

  function worldToUv(camera, worldX, worldY, width, height) {
    const pt = projectToViewport3D(camera, [worldX, worldY, 0], width, height);
    if (!pt || !pt.inFront) return { u: 0.5, v: 0.5 };
    // GLSL post uv 原点在左下，屏幕像素原点在左上
    return {
      u: pt.x / Math.max(1, width),
      v: 1 - pt.y / Math.max(1, height)
    };
  }

  return {
    custom,
    triggerShockwave(worldX, worldY, strength = 0.85) {
      shock = { x: worldX, y: worldY, age: 0, duration: 0.46, strength };
      flash = Math.max(flash, strength * 0.55);
    },
    triggerSingularity(worldX, worldY) {
      vortex = { x: worldX, y: worldY, age: 0, duration: 0.95 };
      flash = Math.max(flash, 0.7);
      drama = 0.85;
    },
    triggerKillCam() {
      drama = 1.0;
    },
    update(dt, timeSeconds, camera, width, height, reducedMotion = false) {
      const u = custom.uniforms;
      const aspect = width / Math.max(1, height);
      u[10] = aspect;
      u[11] = timeSeconds;

      if (reducedMotion) {
        u[3] = 0;
        u[7] = 0;
        u[8] = 0;
        u[9] = 0;
        shock = null;
        vortex = null;
        flash = 0;
        drama = 0;
        return;
      }

      if (shock) {
        shock.age += dt;
        const p = shock.age / shock.duration;
        if (p >= 1) {
          shock = null;
          u[3] = 0;
        } else {
          const uv = worldToUv(camera, shock.x, shock.y, width, height);
          u[0] = uv.u;
          u[1] = uv.v;
          u[2] = 0.02 + Math.pow(p, 0.65) * 0.56;
          u[3] = shock.strength * (1 - p) * (1 - p);
        }
      } else {
        u[3] = 0;
      }

      if (vortex) {
        vortex.age += dt;
        const p = vortex.age / vortex.duration;
        if (p >= 1) {
          vortex = null;
          u[7] = 0;
        } else {
          const uv = worldToUv(camera, vortex.x, vortex.y, width, height);
          const env = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
          u[4] = uv.u;
          u[5] = uv.v;
          u[6] = 0.28;
          u[7] = env * 0.95;
        }
      } else {
        u[7] = 0;
      }

      flash = Math.max(0, flash - dt * 3.8);
      drama = Math.max(0, drama - dt * 1.4);
      u[8] = flash;
      u[9] = drama;
    }
  };
}
