// 多层 3D 视差天穹背景、SDF 雕刻自然浮空山岩、精致蒸汽齿轮飞艇、反射风暴海（createWater3D）以及 HDR 沸腾熔岩海着色器：
// 同时提供 GLSL 与 WGSL 着色代码，无缝运行在 WebGL2 与 WebGPU 双渲染后端。

import {
  Mesh3D,
  Object3D,
  createBoxGeometry3D,
  createConeGeometry3D,
  createCustomShader3D,
  createCylinderGeometry3D,
  createPlaneGeometry3D,
  createSdfGeometry3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  createUnlitMaterial3D,
  createWater3D,
  linearColor3D,
  sdfCone,
  sdfDisplace,
  sdfEllipsoid,
  sdfUnion
} from '@egret/engine/world3d';

const SKY_GLSL = `
float skyHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float skyNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
    mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float t = clamp(uv.y, 0.0, 1.0);
  vec3 bottom = uCustom[0].xyz;
  vec3 top = uCustom[1].xyz;
  float time = uCustom[2].x;
  float volcano = uCustom[2].y;

  // 蔚蓝高天穹 → 金橙地平线电影级渐变
  vec3 mid = volcano > 0.5 ? vec3(0.28, 0.08, 0.05) : vec3(0.24, 0.52, 0.88);
  vec3 sky = t < 0.45
    ? mix(bottom, mid, t / 0.45)
    : mix(mid, top, (t - 0.45) / 0.55);

  // 太阳暖金神圣光晕
  vec2 sunUv = volcano > 0.5 ? vec2(0.55, 0.16) : vec2(0.82, 0.72);
  float d = length((uv - sunUv) * vec2(1.6, 1.0));
  vec3 sunTint = volcano > 0.5 ? vec3(1.9, 0.5, 0.1) : vec3(1.65, 1.25, 0.65);
  sky += sunTint * exp(-d * 3.8) * 0.72;

  // 立体层积云霞（复刻场景效果图暖白橙边云层！）
  vec2 cq = uv * vec2(5.2, 3.2) + vec2(time * 0.02, 0.0);
  float cn = skyNoise(cq) * 0.6 + skyNoise(cq * 2.3) * 0.4;
  float cloud = smoothstep(0.5, 0.76, cn) * smoothstep(0.15, 0.42, t) * (1.0 - smoothstep(0.7, 0.96, t));
  vec3 cloudCol = volcano > 0.5 ? vec3(0.42, 0.12, 0.06) : vec3(1.18, 1.04, 0.88);
  sky = mix(sky, cloudCol, cloud * 0.48);
  return vec4(sky, 1.0);
}
`;

const SKY_WGSL = `
fn skyHash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn skyNoise(p: vec2f) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(skyHash(i), skyHash(i + vec2f(1.0, 0.0)), f.x),
    mix(skyHash(i + vec2f(0.0, 1.0)), skyHash(i + vec2f(1.0, 1.0)), f.x),
    f.y
  );
}
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let t = clamp(uv.y, 0.0, 1.0);
  let bottom = material.custom[0].xyz;
  let top = material.custom[1].xyz;
  let time = material.custom[2].x;
  let volcano = material.custom[2].y;

  let mid = select(vec3f(0.24, 0.52, 0.88), vec3f(0.28, 0.08, 0.05), volcano > 0.5);
  var sky = select(mix(mid, top, (t - 0.45) / 0.55), mix(bottom, mid, t / 0.45), t < 0.45);

  let sunUv = select(vec2f(0.82, 0.72), vec2f(0.55, 0.16), volcano > 0.5);
  let d = length((uv - sunUv) * vec2f(1.6, 1.0));
  let sunTint = select(vec3f(1.65, 1.25, 0.65), vec3f(1.9, 0.5, 0.1), volcano > 0.5);
  sky += sunTint * exp(-d * 3.8) * 0.72;

  let cq = uv * vec2f(5.2, 3.2) + vec2f(time * 0.02, 0.0);
  let cn = skyNoise(cq) * 0.6 + skyNoise(cq * 2.3) * 0.4;
  let cloud = smoothstep(0.5, 0.76, cn) * smoothstep(0.15, 0.42, t) * (1.0 - smoothstep(0.7, 0.96, t));
  let cloudCol = select(vec3f(1.18, 1.04, 0.88), vec3f(0.42, 0.12, 0.06), volcano > 0.5);
  sky = mix(sky, cloudCol, cloud * 0.48);
  return vec4f(sky, 1.0);
}
`;

const LAVA_GLSL = `
float lavaHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float lavaNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(lavaHash(i), lavaHash(i + vec2(1.0, 0.0)), f.x),
    mix(lavaHash(i + vec2(0.0, 1.0)), lavaHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float t = uCustom[0].x;
  vec2 q = p.xz * 0.24 + vec2(t * 0.09, -t * 0.05);
  float n1 = lavaNoise(q * 2.2);
  float n2 = lavaNoise(q * 5.6 + vec2(n1 * 1.4, t * 0.22));
  float flow = n1 * 0.58 + n2 * 0.42;
  float crust = smoothstep(0.46, 0.72, flow);
  vec3 magma = mix(vec3(3.3, 1.4, 0.2), vec3(1.9, 0.28, 0.03), smoothstep(0.15, 0.55, flow));
  vec3 rock = vec3(0.1, 0.06, 0.07);
  vec3 col = mix(magma, rock, crust * 0.85);
  return vec4(col, 1.0);
}
`;

const LAVA_WGSL = `
fn lavaHash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn lavaNoise(p: vec2f) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(lavaHash(i), lavaHash(i + vec2f(1.0, 0.0)), f.x),
    mix(lavaHash(i + vec2f(0.0, 1.0)), lavaHash(i + vec2f(1.0, 1.0)), f.x),
    f.y
  );
}
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let t = material.custom[0].x;
  let q = p.xz * 0.24 + vec2f(t * 0.09, -t * 0.05);
  let n1 = lavaNoise(q * 2.2);
  let n2 = lavaNoise(q * 5.6 + vec2f(n1 * 1.4, t * 0.22));
  let flow = n1 * 0.58 + n2 * 0.42;
  let crust = smoothstep(0.46, 0.72, flow);
  let magma = mix(vec3f(3.3, 1.4, 0.2), vec3f(1.9, 0.28, 0.03), smoothstep(0.15, 0.55, flow));
  let rock = vec3f(0.1, 0.06, 0.07);
  let col = mix(magma, rock, crust * 0.85);
  return vec4f(col, 1.0);
}
`;

export function createArenaScenery3D(scene, theme) {
  const root = new Object3D();
  root.name = 'SkyforgeBackdrop3D';
  scene.addChild(root);

  const isVolcano = theme.biome === 'volcano' || theme.biome === 'boss_volcano';
  const bottomLin = linearColor3D(theme.skyBottom);
  const topLin = linearColor3D(theme.skyTop);

  // 1) 巨幅电影级天穹幕布
  const skyMat = createUnlitMaterial3D({ color: 0xffffff, fog: false, depthWrite: false });
  const skyShader = createCustomShader3D({
    key: 'skyforge-sky-dome-v2',
    glsl: SKY_GLSL,
    wgsl: SKY_WGSL,
    uniforms: [
      bottomLin[0], bottomLin[1], bottomLin[2], 1,
      topLin[0], topLin[1], topLin[2], 1,
      0, isVolcano ? 1 : 0, 0, 0
    ]
  });
  skyMat.shader = skyShader;
  const skyBackdrop = new Mesh3D(createPlaneGeometry3D({ width: 185, height: 105 }), skyMat);
  skyBackdrop.setPosition(0, 7, -48);
  root.addChild(skyBackdrop);

  // 2) 使用白鹭 7.3.0 原生 SDF + sdfDisplace 雕刻自然有机奇幻浮空石峰（彻底替代生硬几何圆锥！）
  const bgIslandShape = sdfUnion([
    sdfDisplace(
      sdfUnion([
        sdfEllipsoid([2.8, 1.4, 2.4], { at: [0, 1.2, 0], color: isVolcano ? 0x3b2220 : 0x67758a }),
        sdfCone(2.6, 0.25, 6.2, { at: [0, -2.1, 0], rotation: [Math.PI, 0, 0], color: isVolcano ? 0x2a1818 : 0x56647a })
      ], { smooth: 0.45 }),
      { amount: 0.42, frequency: 1.4, seed: 7 }
    ),
    sdfDisplace(
      sdfEllipsoid([2.85, 0.65, 2.45], { at: [0, 2.15, 0], color: isVolcano ? 0x682a18 : 0x54b848 }),
      { amount: 0.16, frequency: 2.2, seed: 11 }
    )
  ], { smooth: 0.18 });

  const bgIslandGeom = createSdfGeometry3D(bgIslandShape, {
    resolution: 34,
    triangles: 1400,
    occlusion: 0.55,
    sharp: 42
  });
  const bgIslandMat = createStandardMaterial3D({
    vertexColors: true,
    roughness: 0.88
  });

  const bgSpireSpecs = [
    { x: -24, y: 7.2, z: -27, s: 1.35, ry: 0.3 },
    { x: -7.5, y: 5.4, z: -34, s: 0.92, ry: 1.4 },
    { x: 13.5, y: 8.2, z: -30, s: 1.45, ry: 2.2 },
    { x: 27.0, y: 5.8, z: -25, s: 1.15, ry: 3.8 }
  ];
  const floatingIsles = [];
  for (const sp of bgSpireSpecs) {
    const isle = new Mesh3D(bgIslandGeom, bgIslandMat);
    isle.setPosition(sp.x, sp.y, sp.z);
    isle.setScale(sp.s, sp.s, sp.s);
    isle.setRotation(0, sp.ry, 0);
    root.addChild(isle);
    floatingIsles.push({ isle, baseY: sp.y, phase: sp.x * 0.3 });
  }

  // 3) 精致蒸汽朋克齿轮测风飞艇（带船帆背鳍、吊舱龙骨、船首撞角与双螺旋桨，高度避开中央岛水晶！）
  let airship = null;
  let propeller = null;
  if (!isVolcano) {
    airship = new Object3D();
    airship.setPosition(5.4, 10.6, -15.0);
    const woodMat = createSurfaceMaterial3D({ surface: 'wood', color: 0xb87638, roughness: 0.62, vertexColors: false });
    const brassMat = createSurfaceMaterial3D({ surface: 'metal', color: 0xe6ac3c, metallic: 0.78, roughness: 0.28, vertexColors: false });
    const sailMat = createStandardMaterial3D({ color: 0xf4dfb8, roughness: 0.75 });

    // 主气囊与黄铜箍带
    const balloon = new Mesh3D(createSphereGeometry3D({ radius: 1.7, widthSegments: 16, heightSegments: 12 }), woodMat);
    balloon.setScale(1.85, 0.86, 0.86);
    airship.addChild(balloon);

    for (const rx of [-1.1, 0, 1.1]) {
      const rib = new Mesh3D(createCylinderGeometry3D({ radiusTop: 1.44, radiusBottom: 1.44, height: 0.14, radialSegments: 16 }), brassMat);
      rib.setRotation(0, 0, Math.PI / 2);
      rib.setPosition(rx, 0, 0);
      airship.addChild(rib);
    }

    // 下挂木质蒸汽船舱 + 黄铜船首撞角 + 背部风帆尾翼
    const gondola = new Mesh3D(createBoxGeometry3D({ width: 2.3, height: 0.82, depth: 0.92 }), woodMat);
    gondola.setPosition(0, -1.55, 0);
    const cabinRoof = new Mesh3D(createBoxGeometry3D({ width: 1.1, height: 0.55, depth: 0.8 }), brassMat);
    cabinRoof.setPosition(0.2, -0.95, 0);
    const bowsprit = new Mesh3D(createConeGeometry3D({ radius: 0.22, height: 1.25, radialSegments: 8 }), brassMat);
    bowsprit.setRotation(0, 0, -Math.PI / 2);
    bowsprit.setPosition(3.35, 0, 0);
    const dorsalSail = new Mesh3D(createConeGeometry3D({ radius: 0.9, height: 1.65, radialSegments: 4 }), sailMat);
    dorsalSail.setPosition(-1.2, 1.75, 0);
    dorsalSail.setScale(1.3, 1, 0.18);

    propeller = new Object3D();
    propeller.setPosition(-3.2, -0.2, 0);
    const bladeA = new Mesh3D(createBoxGeometry3D({ width: 0.12, height: 1.85, depth: 0.24 }), brassMat);
    const bladeB = new Mesh3D(createBoxGeometry3D({ width: 0.12, height: 0.24, depth: 1.85 }), brassMat);
    propeller.addChild(bladeA);
    propeller.addChild(bladeB);

    airship.addChild(gondola);
    airship.addChild(cabinRoof);
    airship.addChild(bowsprit);
    airship.addChild(dorsalSail);
    airship.addChild(propeller);
    root.addChild(airship);
  }

  // 4) 底部深渊平面：熔岩海 / 雷暴反射海（createWater3D）/ 暖金色体积云海
  let water = null;
  let lavaShader = null;

  if (theme.liquidKind === 'lava') {
    const lavaMat = createUnlitMaterial3D({ color: 0xffffff });
    lavaShader = createCustomShader3D({
      key: 'skyforge-molten-lava-sea-v1',
      glsl: LAVA_GLSL,
      wgsl: LAVA_WGSL,
      uniforms: [0, 0, 0, 0]
    });
    lavaMat.shader = lavaShader;
    const lavaPlane = new Mesh3D(createPlaneGeometry3D({ width: 130, height: 64 }), lavaMat);
    lavaPlane.setRotation(-Math.PI / 2, 0, 0);
    lavaPlane.setPosition(0, -8.85, -8);
    root.addChild(lavaPlane);
  } else if (theme.liquidKind === 'storm_sea') {
    water = createWater3D({
      width: 130,
      depth: 64,
      color: 0x164a84,
      deepColor: 0x091d3a,
      waveHeight: 0.26,
      waveSpeed: 1.15
    });
    water.setPosition(0, -8.9, -8);
    root.addChild(water);
  } else {
    const cloudMat = createStandardMaterial3D({ color: 0xfbe6c8, roughness: 0.9, emissive: [0.16, 0.11, 0.06] });
    for (let i = -5; i <= 5; i++) {
      const puff = new Mesh3D(createSphereGeometry3D({ radius: 5.0 + (Math.abs(i) % 3) * 1.4, widthSegments: 14, heightSegments: 10 }), cloudMat);
      puff.setScale(1.85, 0.55, 1.15);
      puff.setPosition(i * 8.2, -9.5 - (Math.abs(i) % 2) * 0.6, -9 - (Math.abs(i) % 3) * 3.5);
      root.addChild(puff);
    }
  }

  let shipX = 5.4;

  return {
    root,
    update(dt, timeSeconds, wind = 0) {
      skyShader.uniforms[8] = timeSeconds;
      if (lavaShader) lavaShader.uniforms[0] = timeSeconds;
      water?.update?.(dt);

      for (const item of floatingIsles) {
        item.isle.setPosition(
          item.isle.position[0],
          item.baseY + Math.sin(timeSeconds * 0.65 + item.phase) * 0.28,
          item.isle.position[2]
        );
      }

      if (airship) {
        shipX += wind * 0.42 * dt;
        if (shipX > 26) shipX = -26;
        if (shipX < -26) shipX = 26;
        const bobY = 10.6 + Math.sin(timeSeconds * 1.2) * 0.32;
        airship.setPosition(shipX, bobY, -15.0);
        airship.setScale(wind >= 0 ? 1 : -1, 1, 1);
        propeller?.setRotation((1.8 + Math.abs(wind) * 2.8) * timeSeconds, 0, 0);
      }
    },
    dispose() {
      skyMat.dispose();
      bgIslandGeom.dispose();
      bgIslandMat.dispose();
      water?.dispose?.();
    }
  };
}
