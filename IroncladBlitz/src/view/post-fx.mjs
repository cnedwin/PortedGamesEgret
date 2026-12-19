// 双后端（WebGL2 GLSL + WebGPU WGSL）屏幕空间折射冲击波、径向色差撕裂与时空冻结调色后处理管线。
// Dual-backend (GLSL + WGSL) custom post-processing: spherical air-refraction shockwaves, radial chromatic aberration, and Chrono Stasis grading.

import { projectToViewport3D } from '@egret/engine/world3d';

const SHOCKWAVE_GLSL = `
vec2 waveOffset(vec2 uv, vec4 wave, float aspect) {
  if (wave.w <= 0.0005) return vec2(0.0);
  vec2 delta = uv - wave.xy;
  delta.x *= aspect;
  float d = length(delta);
  float band = abs(d - wave.z);
  float width = 0.065;
  if (band > width || d < 0.0001) return vec2(0.0);
  float profile = (1.0 - band / width);
  profile = profile * profile * sin(((d - wave.z) / width) * 3.14159265);
  vec2 dir = normalize(delta);
  dir.x /= max(aspect, 0.01);
  return dir * profile * wave.w;
}

vec3 customPost(vec3 color, vec2 uv) {
  float aspect = max(uPostCustom[2].x, 0.25);
  float chroma = uPostCustom[2].y;
  float flash = uPostCustom[2].z;
  float chrono = uPostCustom[2].w;

  vec2 disp = waveOffset(uv, uPostCustom[0], aspect) + waveOffset(uv, uPostCustom[1], aspect);
  vec2 radial = (uv - vec2(0.5)) * chroma;
  vec2 total = disp + radial;

  vec3 outColor = color;
  if ( dot(total, total) > 1e-8 ) {
    float r = sceneColor(clamp(uv + total * 1.38, vec2(0.002), vec2(0.998))).r;
    float g = sceneColor(clamp(uv + total, vec2(0.002), vec2(0.998))).g;
    float b = sceneColor(clamp(uv + total * 0.62, vec2(0.002), vec2(0.998))).b;
    outColor = vec3(r, g, b);
    // Crisp bright shockwave crest highlight
    outColor += vec3(0.95, 0.78, 0.52) * min(0.45, length(disp) * 9.5);
  }

  if (chrono > 0.001) {
    float luma = dot(outColor, vec3(0.299, 0.587, 0.114));
    vec3 icy = mix(vec3(luma), vec3(luma * 0.78, luma * 1.05, luma * 1.32), 0.75);
    float edge = smoothstep(0.18, 0.75, length(uv - vec2(0.5)));
    outColor = mix(outColor, icy, chrono * (0.35 + edge * 0.45));
  }

  outColor += vec3(1.0, 0.88, 0.72) * flash;
  return outColor;
}
`;

const SHOCKWAVE_WGSL = `
fn waveOffset(uv: vec2f, wave: vec4f, aspect: f32) -> vec2f {
  if (wave.w <= 0.0005) {
    return vec2f(0.0);
  }
  var delta = uv - wave.xy;
  delta.x *= aspect;
  let d = length(delta);
  let band = abs(d - wave.z);
  let width = 0.065;
  if (band > width || d < 0.0001) {
    return vec2f(0.0);
  }
  var profile = 1.0 - band / width;
  profile = profile * profile * sin(((d - wave.z) / width) * 3.14159265);
  var dir = normalize(delta);
  dir.x /= max(aspect, 0.01);
  return dir * (profile * wave.w);
}

fn customPost(color: vec3f, uv: vec2f) -> vec3f {
  let aspect = max(params.custom[2].x, 0.25);
  let chroma = params.custom[2].y;
  let flash = params.custom[2].z;
  let chrono = params.custom[2].w;

  let disp = waveOffset(uv, params.custom[0], aspect) + waveOffset(uv, params.custom[1], aspect);
  let radial = (uv - vec2f(0.5)) * chroma;
  let total = disp + radial;

  var outColor = color;
  if (dot(total, total) > 1e-8) {
    let lo = vec2f(0.002);
    let hi = vec2f(0.998);
    let r = sceneColor(clamp(uv + total * 1.38, lo, hi)).r;
    let g = sceneColor(clamp(uv + total, lo, hi)).g;
    let b = sceneColor(clamp(uv + total * 0.62, lo, hi)).b;
    outColor = vec3f(r, g, b) + vec3f(0.95, 0.78, 0.52) * min(0.45, length(disp) * 9.5);
  }

  if (chrono > 0.001) {
    let luma = dot(outColor, vec3f(0.299, 0.587, 0.114));
    let icy = mix(vec3f(luma), vec3f(luma * 0.78, luma * 1.05, luma * 1.32), 0.75);
    let edge = smoothstep(0.18, 0.75, length(uv - vec2f(0.5)));
    outColor = mix(outColor, icy, chrono * (0.35 + edge * 0.45));
  }

  return outColor + vec3f(1.0, 0.88, 0.72) * flash;
}
`;

export function createBattlePostFx(renderer, createCustomPost3D) {
  const custom = createCustomPost3D({
    key: 'ironclad-shockwave-v1',
    glsl: SHOCKWAVE_GLSL,
    wgsl: SHOCKWAVE_WGSL,
    uniforms: new Float32Array(16)
  });

  const waves = [
    { active: false, x: 0, z: 0, age: 0, duration: 0.65, maxRadius: 0.42, strength: 0 },
    { active: false, x: 0, z: 0, age: 0, duration: 0.65, maxRadius: 0.42, strength: 0 }
  ];
  let waveSlot = 0;
  let flash = 0;
  let chroma = 0;
  const projected = { x: 0, y: 0, z: 0, visible: false };

  function applyQuality(tier = 'high', software = false) {
    const q = software ? 'low' : tier;
    renderer.shadowsEnabled = q !== 'low';
    if ('tiledLights' in renderer) renderer.tiledLights = q !== 'low';
    Object.assign(renderer.postProcess, {
      enabled: true,
      bloom: true,
      bloomLevels: q === 'high' ? 4 : q === 'mid' ? 3 : 2,
      bloomThreshold: 0.82,
      bloomKnee: 0.45,
      bloomIntensity: q === 'low' ? 0.32 : 0.48,
      fxaa: true,
      ssao: q === 'high',
      ssaoRadius: 0.75,
      ssaoIntensity: 0.85,
      saturation: 1.08,
      contrast: 1.08,
      brightness: 1.02,
      vignette: 0.24,
      custom
    });
  }

  return {
    custom,
    applyQuality,
    spawnShockwave(worldX, worldZ, strength = 0.55, maxUvRadius = 0.45) {
      const slot = waves[waveSlot % 2];
      waveSlot++;
      slot.active = true;
      slot.x = worldX;
      slot.z = worldZ;
      slot.age = 0;
      slot.duration = 0.52 + strength * 0.22;
      slot.maxRadius = maxUvRadius;
      slot.strength = strength * 0.036;
      chroma = Math.min(0.014, chroma + strength * 0.0085);
      flash = Math.min(0.28, flash + strength * 0.14);
    },
    update(dt, camera, width, height, { reducedMotion = false, chronoActive = false } = {}) {
      const u = custom.uniforms;
      const aspect = width / Math.max(1, height);
      u[8] = aspect;

      if (reducedMotion) {
        u[3] = 0;
        u[7] = 0;
        u[9] = 0;
        u[10] = 0;
        u[11] = chronoActive ? 0.45 : 0;
        waves[0].active = false;
        waves[1].active = false;
        flash = 0;
        chroma = 0;
        return;
      }

      flash = Math.max(0, flash - dt * 1.35);
      chroma = Math.max(0, chroma - dt * 0.035);
      u[9] = chroma;
      u[10] = flash;
      u[11] = chronoActive ? Math.min(1, u[11] + dt * 3.5) : Math.max(0, u[11] - dt * 3.0);

      for (let i = 0; i < 2; i++) {
        const w = waves[i];
        const base = i * 4;
        if (!w.active) {
          u[base + 3] = 0;
          continue;
        }
        w.age += dt;
        const p = w.age / w.duration;
        if (p >= 1) {
          w.active = false;
          u[base + 3] = 0;
          continue;
        }
        projectToViewport3D(camera, [w.x, 0.4, w.z], width, height, projected);
        u[base] = projected.x / Math.max(1, width);
        // WebGL2/WebGPU post UV has v=0 at bottom or top depending on pass; normalized 1 - y/h matches OpenGL post UV!
        u[base + 1] = 1 - projected.y / Math.max(1, height);
        u[base + 2] = 0.02 + Math.pow(p, 0.72) * w.maxRadius;
        u[base + 3] = w.strength * (1 - p) * (1 - p);
      }
    }
  };
}
