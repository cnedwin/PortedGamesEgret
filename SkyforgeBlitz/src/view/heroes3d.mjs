// 欧美潮玩英雄（createSdfRig3D + Skeleton3D 蒙皮骨骼）、专属重武器火炮、交互机关以及熔炉机械巨龙 Boss 三维建模：
// 严格对照定稿角色设定图（巴克蒸汽巨炮、薇拉青光磁轨炮、菲兹液氮寒冰炮、雷克斯特斯拉紫焰链锯炮）与熔岩巨龙首领战效果图。

import {
  Mesh3D,
  Object3D,
  createBoxGeometry3D,
  createConeGeometry3D,
  createCylinderGeometry3D,
  createSdfRig3D,
  createSphereGeometry3D,
  createStandardMaterial3D,
  createSurfaceMaterial3D,
  createTorusGeometry3D,
  createUnlitMaterial3D,
  sdfBox,
  sdfCapsule,
  sdfCone,
  sdfCylinder,
  sdfEllipsoid,
  sdfMirror,
  sdfSphere,
  sdfUnion
} from '@egret/engine/world3d';
import { HEROES, MECHA_DRAKE_BOSS } from '../sim/heroes.mjs';

function buildHeroSdfSpec(heroId) {
  const p = (HEROES[heroId] ?? HEROES.buck).palette;

  if (heroId === 'buck') {
    // 重装爆破王 · 巴克：敦实宽肩矮人工程师、编织红胡须、黄铜护目镜、蓝金重甲、背部蒸汽锅炉
    const leg = sdfUnion([
      sdfCapsule([0, 0.42, 0], [0, 0.14, 0], 0.17, { color: 0x3b3f4a }),
      sdfBox([0.3, 0.2, 0.38], { at: [0, 0.1, 0.05], round: 0.07, color: 0x573b26 })
    ], { smooth: 0.04 });

    const torso = sdfUnion([
      sdfEllipsoid([0.46, 0.44, 0.36], { at: [0, 0.78, 0], color: p.armor }),
      sdfBox([0.92, 0.16, 0.72], { at: [0, 0.56, 0], round: 0.05, color: 0x614027 }), // 宽皮带
      sdfBox([0.22, 0.2, 0.1], { at: [0, 0.56, 0.35], round: 0.03, color: p.trim }), // 黄铜腰扣
      sdfMirror(sdfSphere(0.24, { at: [0.48, 1.02, 0], color: p.armor })),            // 宽大蓝金肩甲
      sdfMirror(sdfTorusLikeRing(0.48, 1.02, p.trim)),
      sdfCylinder(0.22, 0.52, { at: [0, 0.88, -0.34], round: 0.06, color: 0x7c5832 }) // 背部蒸汽锅炉
    ], { smooth: 0.05 });

    const head = sdfUnion([
      sdfSphere(0.3, { at: [0, 1.34, 0.02], color: p.skin }),
      // 浓密双辫红棕色大胡子
      sdfEllipsoid([0.28, 0.24, 0.22], { at: [0, 1.15, 0.18], color: p.hair }),
      sdfMirror(sdfCapsule([0.11, 1.15, 0.22], [0.14, 0.86, 0.24], 0.085, { color: p.hair })),
      // 额头黄铜蒸汽护目镜
      sdfMirror(sdfCylinder(0.095, 0.09, { at: [0.11, 1.46, 0.24], rotation: [Math.PI / 2, 0, 0], color: p.trim })),
      sdfMirror(sdfSphere(0.045, { at: [0.1, 1.35, 0.28], color: 0x1d222b }))
    ], { smooth: 0.035 });

    const arm = sdfCapsule([0, 0, 0], [0, -0.34, 0.08], 0.14, { color: p.skin });

    return {
      heightScale: 1.0,
      shape: sdfUnion([
        torso,
        head,
        sdfMirror(sdfUnion([leg], { at: [0.22, 0, 0] })),
        sdfMirror(sdfUnion([arm], { at: [0.54, 0.98, 0] }))
      ], { smooth: 0.03 }),
      bones: [
        { name: 'torso', at: [0, 0.55, 0], parts: torso },
        { name: 'head', parent: 'torso', at: [0, 1.18, 0], parts: head },
        { name: 'leg', at: [0.22, 0.44, 0], mirror: 'x', parts: sdfUnion([leg], { at: [0.22, 0, 0] }) },
        { name: 'arm', parent: 'torso', at: [0.54, 0.98, 0], mirror: 'x', parts: sdfUnion([arm], { at: [0.54, 0.98, 0] }) }
      ],
      weaponPivotAt: [0.14, 0.98, 0.24]
    };
  }

  if (heroId === 'vex') {
    // 电浆狙击手 · 薇拉：修长废土游侠、青色飞扬短发、品红围巾、青光胸甲核心
    const leg = sdfUnion([
      sdfCapsule([0, 0.56, 0], [0, 0.14, 0], 0.125, { color: 0x22293a }),
      sdfBox([0.22, 0.18, 0.32], { at: [0, 0.09, 0.04], round: 0.05, color: 0x353f54 })
    ], { smooth: 0.03 });

    const torso = sdfUnion([
      sdfCapsule([0, 0.58, 0], [0, 1.14, 0], 0.24, { radiusEnd: 0.28, color: p.armor }),
      sdfSphere(0.11, { at: [0, 1.04, 0.22], color: p.trim }), // 青色电浆胸核
      // 品红战术围巾与飘带
      sdfEllipsoid([0.29, 0.11, 0.26], { at: [0, 1.24, 0.02], color: p.scarf }),
      sdfCapsule([-0.14, 1.2, -0.16], [-0.34, 0.72, -0.26], 0.075, { radiusEnd: 0.03, color: p.scarf }),
      sdfMirror(sdfSphere(0.16, { at: [0.33, 1.14, 0], color: 0x46546e }))
    ], { smooth: 0.04 });

    const head = sdfUnion([
      sdfSphere(0.24, { at: [0, 1.46, 0.03], color: p.skin }),
      // 青色利落尖刺短发
      sdfCone(0.26, 0.03, 0.34, { at: [0.04, 1.66, -0.02], rotation: [-0.25, 0, -0.32], color: p.hair }),
      sdfCone(0.22, 0.02, 0.28, { at: [-0.08, 1.63, 0.02], rotation: [-0.15, 0, 0.28], color: p.hair }),
      sdfMirror(sdfSphere(0.038, { at: [0.085, 1.47, 0.24], color: 0x102030 }))
    ], { smooth: 0.03 });

    const arm = sdfCapsule([0, 0, 0], [0, -0.4, 0.08], 0.1, { color: 0x38455e });

    return {
      heightScale: 1.04,
      shape: sdfUnion([
        torso,
        head,
        sdfMirror(sdfUnion([leg], { at: [0.16, 0, 0] })),
        sdfMirror(sdfUnion([arm], { at: [0.36, 1.12, 0] }))
      ], { smooth: 0.025 }),
      bones: [
        { name: 'torso', at: [0, 0.62, 0], parts: torso },
        { name: 'head', parent: 'torso', at: [0, 1.3, 0], parts: head },
        { name: 'leg', at: [0.16, 0.56, 0], mirror: 'x', parts: sdfUnion([leg], { at: [0.16, 0, 0] }) },
        { name: 'arm', parent: 'torso', at: [0.36, 1.12, 0], mirror: 'x', parts: sdfUnion([arm], { at: [0.36, 1.12, 0] }) }
      ],
      weaponPivotAt: [0.1, 1.14, 0.22]
    };
  }

  if (heroId === 'fizz') {
    // 炼金冰霜客 · 菲兹：大耳朵大圆眼镜哥布林炼金师 + 背部冰蓝液氮罐
    const leg = sdfUnion([
      sdfCapsule([0, 0.34, 0], [0, 0.11, 0], 0.13, { color: 0x6b4b2a }),
      sdfBox([0.24, 0.16, 0.32], { at: [0, 0.08, 0.04], round: 0.05, color: 0x4b331c })
    ], { smooth: 0.03 });

    const torso = sdfUnion([
      sdfEllipsoid([0.33, 0.34, 0.28], { at: [0, 0.64, 0], color: p.armor }),
      // 背部发光冰晶液氮罐
      sdfCylinder(0.18, 0.52, { at: [-0.04, 0.78, -0.3], round: 0.08, color: p.trim })
    ], { smooth: 0.04 });

    const head = sdfUnion([
      sdfSphere(0.29, { at: [0, 1.14, 0.04], color: p.skin }),
      // 标志性横向大尖耳
      sdfMirror(sdfCone(0.13, 0.02, 0.38, { at: [0.38, 1.18, 0.0], rotation: [0, 0, -1.25], color: p.skin })),
      // 超大冰蓝圆框护目镜
      sdfMirror(sdfCylinder(0.125, 0.08, { at: [0.125, 1.18, 0.27], rotation: [Math.PI / 2, 0, 0], color: 0xc8963e })),
      sdfMirror(sdfSphere(0.095, { at: [0.125, 1.18, 0.3], color: 0x9bf6ff })),
      sdfCone(0.16, 0.02, 0.24, { at: [0, 1.44, 0], color: p.hair })
    ], { smooth: 0.03 });

    const arm = sdfCapsule([0, 0, 0], [0, -0.3, 0.08], 0.105, { color: 0x6e4b2b });

    return {
      heightScale: 0.96,
      shape: sdfUnion([
        torso,
        head,
        sdfMirror(sdfUnion([leg], { at: [0.17, 0, 0] })),
        sdfMirror(sdfUnion([arm], { at: [0.36, 0.82, 0] }))
      ], { smooth: 0.025 }),
      bones: [
        { name: 'torso', at: [0, 0.45, 0], parts: torso },
        { name: 'head', parent: 'torso', at: [0, 0.96, 0], parts: head },
        { name: 'leg', at: [0.17, 0.34, 0], mirror: 'x', parts: sdfUnion([leg], { at: [0.17, 0, 0] }) },
        { name: 'arm', parent: 'torso', at: [0.36, 0.82, 0], mirror: 'x', parts: sdfUnion([arm], { at: [0.36, 0.82, 0] }) }
      ],
      weaponPivotAt: [0.12, 0.78, 0.24]
    };
  }

  // 链锯狂猎 · 雷克斯：高大重金属猎人、暗红尖刺肩甲、双肩紫光特斯拉线圈
  const leg = sdfUnion([
    sdfCapsule([0, 0.54, 0], [0, 0.14, 0], 0.16, { color: 0x2b272c }),
    sdfBox([0.28, 0.2, 0.36], { at: [0, 0.1, 0.04], round: 0.05, color: 0x453b42 })
  ], { smooth: 0.035 });

  const torso = sdfUnion([
    sdfCapsule([0, 0.6, 0], [0, 1.18, 0], 0.31, { radiusEnd: 0.38, color: p.armor }),
    // 尖刺赤红肩甲 + 双肩紫光特斯拉线圈柱
    sdfMirror(sdfSphere(0.24, { at: [0.46, 1.2, 0], color: p.armor })),
    sdfMirror(sdfCylinder(0.075, 0.32, { at: [0.48, 1.44, -0.04], rotation: [0, 0, -0.25], color: p.glow }))
  ], { smooth: 0.04 });

  const head = sdfUnion([
    sdfSphere(0.25, { at: [0, 1.5, 0.03], color: p.skin }),
    sdfBox([0.1, 0.22, 0.34], { at: [0, 1.7, -0.01], round: 0.03, color: p.hair }), // 莫霍克朋克发冠
    sdfMirror(sdfSphere(0.04, { at: [0.09, 1.52, 0.24], color: 0x1a1418 }))
  ], { smooth: 0.03 });

  const arm = sdfCapsule([0, 0, 0], [0, -0.42, 0.1], 0.135, { color: p.armor });

  return {
    heightScale: 1.06,
    shape: sdfUnion([
      torso,
      head,
      sdfMirror(sdfUnion([leg], { at: [0.2, 0, 0] })),
      sdfMirror(sdfUnion([arm], { at: [0.48, 1.16, 0] }))
    ], { smooth: 0.03 }),
    bones: [
      { name: 'torso', at: [0, 0.6, 0], parts: torso },
      { name: 'head', parent: 'torso', at: [0, 1.34, 0], parts: head },
      { name: 'leg', at: [0.2, 0.54, 0], mirror: 'x', parts: sdfUnion([leg], { at: [0.2, 0, 0] }) },
      { name: 'arm', parent: 'torso', at: [0.48, 1.16, 0], mirror: 'x', parts: sdfUnion([arm], { at: [0.48, 1.16, 0] }) }
    ],
    weaponPivotAt: [0.12, 1.02, 0.26]
  };
}

function sdfTorusLikeRing(x, y, color) {
  return sdfBox([0.32, 0.1, 0.38], { at: [x, y - 0.12, 0], round: 0.04, color });
}

function buildSignatureCannon3D(heroId, metalMat) {
  const pivot = new Object3D();
  const barrelGroup = new Object3D();
  pivot.addChild(barrelGroup);
  let spinner = null;

  if (heroId === 'buck') {
    // 巨口径黄铜蒸汽迫击炮 + 赤红炉芯发光格栅
    const brassMat = createSurfaceMaterial3D({ surface: 'metal', color: 0xd89a34, metallic: 0.78, roughness: 0.28, vertexColors: false });
    const ironMat = createSurfaceMaterial3D({ surface: 'metal', color: 0x4b525e, metallic: 0.72, roughness: 0.36, vertexColors: false });
    const glowMat = createUnlitMaterial3D({ color: [2.8, 0.85, 0.15] });

    const body = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.29, radiusBottom: 0.25, height: 1.08, radialSegments: 16 }), ironMat);
    body.setRotation(0, 0, -Math.PI / 2);
    body.setPosition(0.42, 0, 0);
    body.castShadow = true;

    const bandA = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.32, radiusBottom: 0.32, height: 0.16, radialSegments: 16 }), brassMat);
    bandA.setRotation(0, 0, -Math.PI / 2);
    bandA.setPosition(0.18, 0, 0);

    const bandB = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.34, radiusBottom: 0.31, height: 0.2, radialSegments: 16 }), brassMat);
    bandB.setRotation(0, 0, -Math.PI / 2);
    bandB.setPosition(0.86, 0, 0);

    const furnaceCore = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.265, radiusBottom: 0.265, height: 0.36, radialSegments: 14 }), glowMat);
    furnaceCore.setRotation(0, 0, -Math.PI / 2);
    furnaceCore.setPosition(0.46, 0, 0);

    barrelGroup.addChild(body);
    barrelGroup.addChild(bandA);
    barrelGroup.addChild(bandB);
    barrelGroup.addChild(furnaceCore);
  } else if (heroId === 'vex') {
    // 双轨青光磁轨电浆狙击炮 + 战术瞄准镜
    const darkSteel = createSurfaceMaterial3D({ surface: 'metal', color: 0x2c374b, metallic: 0.82, roughness: 0.24, vertexColors: false });
    const cyanGlow = createUnlitMaterial3D({ color: [0.2, 2.2, 2.9] });

    const upperRail = new Mesh3D(createBoxGeometry3D({ width: 1.48, height: 0.13, depth: 0.16 }), darkSteel);
    upperRail.setPosition(0.56, 0.11, 0);
    upperRail.castShadow = true;

    const lowerRail = new Mesh3D(createBoxGeometry3D({ width: 1.38, height: 0.12, depth: 0.16 }), darkSteel);
    lowerRail.setPosition(0.51, -0.1, 0);
    lowerRail.castShadow = true;

    const plasmaChannel = new Mesh3D(createBoxGeometry3D({ width: 1.24, height: 0.08, depth: 0.09 }), cyanGlow);
    plasmaChannel.setPosition(0.58, 0.005, 0);

    const scope = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.065, radiusBottom: 0.065, height: 0.44, radialSegments: 12 }), darkSteel);
    scope.setRotation(0, 0, -Math.PI / 2);
    scope.setPosition(0.26, 0.25, 0);

    barrelGroup.addChild(upperRail);
    barrelGroup.addChild(lowerRail);
    barrelGroup.addChild(plasmaChannel);
    barrelGroup.addChild(scope);
  } else if (heroId === 'fizz') {
    // 极寒冰晶榴弹炮 + 冰凌尖刺
    const cryoMetal = createSurfaceMaterial3D({ surface: 'metal', color: 0x567796, metallic: 0.65, roughness: 0.32, vertexColors: false });
    const iceGlow = createUnlitMaterial3D({ color: [0.65, 2.15, 2.85] });

    const tube = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.25, radiusBottom: 0.21, height: 0.98, radialSegments: 14 }), cryoMetal);
    tube.setRotation(0, 0, -Math.PI / 2);
    tube.setPosition(0.4, 0, 0);
    tube.castShadow = true;

    const cell = new Mesh3D(createSphereGeometry3D({ radius: 0.24, widthSegments: 12, heightSegments: 10 }), iceGlow);
    cell.setPosition(0.28, -0.06, 0);

    const icicle = new Mesh3D(createConeGeometry3D({ radius: 0.07, height: 0.26, radialSegments: 8 }), iceGlow);
    icicle.setRotation(0, 0, Math.PI);
    icicle.setPosition(0.84, -0.24, 0);

    barrelGroup.addChild(tube);
    barrelGroup.addChild(cell);
    barrelGroup.addChild(icicle);
  } else {
    // 雷克斯：重金属旋转紫焰引力链锯发射器
    const redSteel = createSurfaceMaterial3D({ surface: 'metal', color: 0x9c2229, metallic: 0.72, roughness: 0.3, vertexColors: false });
    const violetGlow = createUnlitMaterial3D({ color: [2.1, 0.52, 3.1] });

    const chassis = new Mesh3D(createBoxGeometry3D({ width: 0.96, height: 0.28, depth: 0.24 }), redSteel);
    chassis.setPosition(0.36, 0, 0);
    chassis.castShadow = true;

    const sawDisc = new Object3D();
    sawDisc.setPosition(0.96, 0, 0);
    const ring = new Mesh3D(createTorusGeometry3D({ radius: 0.28, tube: 0.055, radialSegments: 10, tubularSegments: 20 }), violetGlow);
    const hub = new Mesh3D(createCylinderGeometry3D({ radiusTop: 0.23, radiusBottom: 0.23, height: 0.06, radialSegments: 14 }), metalMat);
    hub.setRotation(Math.PI / 2, 0, 0);
    sawDisc.addChild(ring);
    sawDisc.addChild(hub);
    barrelGroup.addChild(chassis);
    barrelGroup.addChild(sawDisc);
    spinner = sawDisc;
  }

  return { pivot, barrelGroup, spinner };
}

export function createHeroActor3D(actor) {
  const spec = buildHeroSdfSpec(actor.heroId);
  const bodyMaterial = createSurfaceMaterial3D({
    surface: 'plaster',
    scale: 2.2,
    strength: 0.22,
    bump: 0.25,
    roughness: 0.52,
    metallic: 0.14,
    vertexColors: true
  });

  const rig = createSdfRig3D(spec.shape, spec.bones, {
    resolution: 40,
    triangles: 2400,
    occlusion: 0.62,
    edges: { amount: 0.22 },
    material: bodyMaterial
  });

  rig.mesh.castShadow = true;
  rig.mesh.receiveShadow = true;

  const idleClip = rig.clip('idle', 1.8, {
    torso: [[0, [0, 0, 0], [0, 0, 0]], [0.9, [0.03, 0, 0], [0, 0.035, 0]], [1.8, [0, 0, 0], [0, 0, 0]]],
    head: [[0, [0, 0, 0]], [0.9, [-0.04, 0.04, 0]], [1.8, [0, 0, 0]]]
  });
  const walkClip = rig.clip('walk', 0.56, {
    'leg.L': [[0, [0.48, 0, 0]], [0.28, [-0.48, 0, 0]], [0.56, [0.48, 0, 0]]],
    'leg.R': [[0, [-0.48, 0, 0]], [0.28, [0.48, 0, 0]], [0.56, [-0.48, 0, 0]]],
    torso: [[0, [0, 0, -0.05], [0, 0.02, 0]], [0.28, [0, 0, 0.05], [0, 0.05, 0]], [0.56, [0, 0, -0.05], [0, 0.02, 0]]]
  });
  rig.play(idleClip, 0.05);

  const holder = new Object3D();
  holder.name = `Hero-${actor.id}-${actor.heroId}`;
  holder.setScale(1.34, 1.34, 1.34);

  // 角色默认朝 +Z 建模，旋转至横版侧视（facing = +1 朝右 +X，facing = -1 朝左 -X）
  const bodyTurn = new Object3D();
  bodyTurn.addChild(rig.root);
  rig.root.setScale(spec.heightScale, spec.heightScale, spec.heightScale);
  holder.addChild(bodyTurn);

  const sharedMetal = createSurfaceMaterial3D({
    surface: 'metal',
    color: 0x677082,
    metallic: 0.78,
    roughness: 0.28,
    vertexColors: false
  });
  const cannon = buildSignatureCannon3D(actor.heroId, sharedMetal);
  cannon.pivot.setPosition(0, spec.weaponPivotAt[1], 0.34);
  holder.addChild(cannon.pivot);

  // 相位护盾全息能量罩 & 极寒冰封水晶块
  const shieldMesh = new Mesh3D(
    createSphereGeometry3D({ radius: 1.25, widthSegments: 18, heightSegments: 14 }),
    createUnlitMaterial3D({ color: [0.2, 1.35, 2.2], opacity: 0.24, blending: 'additive' })
  );
  shieldMesh.setPosition(0, 0.92, 0);
  shieldMesh.visible = false;
  holder.addChild(shieldMesh);

  const freezeMesh = new Mesh3D(
    createBoxGeometry3D({ width: 1.35, height: 1.85, depth: 1.2 }),
    createStandardMaterial3D({ color: 0x7beeff, opacity: 0.52, alphaMode: 'blend', roughness: 0.15, metallic: 0.1 })
  );
  freezeMesh.setPosition(0, 0.9, 0);
  freezeMesh.visible = false;
  holder.addChild(freezeMesh);

  // 当前回合脚下高亮战术光环
  const activeRing = new Mesh3D(
    createTorusGeometry3D({ radius: 0.88, tube: 0.055, radialSegments: 8, tubularSegments: 24 }),
    createUnlitMaterial3D({ color: actor.team === 0 ? [0.25, 2.2, 1.2] : [2.4, 0.45, 0.35] })
  );
  activeRing.setRotation(Math.PI / 2, 0, 0);
  activeRing.setPosition(0, 0.08, 0);
  activeRing.visible = false;
  holder.addChild(activeRing);

  let currentClip = 'idle';
  let recoil = 0;
  let lastX = actor.x;

  return {
    root: holder,
    kickRecoil(strength = 0.38) {
      recoil = Math.max(recoil, strength);
    },
    sync(simActor, dt, timeSeconds, isActive) {
      holder.visible = simActor.alive;
      if (!simActor.alive) return;

      holder.setPosition(simActor.x, simActor.y, 0);
      const facing = simActor.facing >= 0 ? 1 : -1;
      // 略微向镜头偏转 22°（Three-Quarter Side View），既保持横版准度又展现正面胸甲与胡须护目镜立体细节！
      bodyTurn.setRotation(0, facing > 0 ? 1.18 : -1.18, 0);

      const moved = Math.abs(simActor.x - lastX) > 0.008;
      lastX = simActor.x;
      const wantClip = moved ? 'walk' : 'idle';
      if (wantClip !== currentClip) {
        currentClip = wantClip;
        rig.play(wantClip === 'walk' ? walkClip : idleClip, 0.14);
      }
      rig.update(dt);

      // 武器炮管精确仰角与开火弹簧后坐力
      recoil = Math.max(0, recoil - dt * 1.9);
      const rad = (simActor.aimAngle * Math.PI) / 180;
      cannon.pivot.setScale(facing, 1, 1);
      cannon.pivot.setRotation(0, 0, facing > 0 ? rad : -rad);
      cannon.barrelGroup.setPosition(-recoil, 0, 0);

      if (cannon.spinner) {
        cannon.spinner.setRotation(0, 0, -timeSeconds * (isActive ? 14 : 6));
      }

      shieldMesh.visible = simActor.shieldTurns > 0;
      if (shieldMesh.visible) {
        const s = 1 + 0.04 * Math.sin(timeSeconds * 6);
        shieldMesh.setScale(s, s, s);
      }
      freezeMesh.visible = simActor.frozenTurns > 0;
      activeRing.visible = Boolean(isActive);
      if (activeRing.visible) {
        const pulse = 1 + 0.08 * Math.sin(timeSeconds * 5.2);
        activeRing.setScale(pulse, pulse, 1);
      }
    },
    dispose() {
      rig.mesh.geometry?.dispose();
      bodyMaterial.dispose();
      sharedMetal.dispose();
    }
  };
}

/**
 * 熔火铁砧巨型机械熔岩龙 Boss（Ignis-09 Mecha-Drake）+ 盘踞铆钉熔炉铁塔三维组装体。
 */
export function createMechaDrakeBoss3D(bossSim) {
  const root = new Object3D();
  root.name = 'MechaDrakeBoss3D';
  root.setPosition(bossSim.x, bossSim.y, 0);

  const darkIron = createSurfaceMaterial3D({ surface: 'metal', color: 0x343842, metallic: 0.8, roughness: 0.34, vertexColors: false });
  const brassTrim = createSurfaceMaterial3D({ surface: 'metal', color: 0xc99236, metallic: 0.82, roughness: 0.28, vertexColors: false });
  const coreGlowMat = createUnlitMaterial3D({ color: [3.2, 0.95, 0.16] });
  const eyeGlowMat = createUnlitMaterial3D({ color: [3.6, 0.65, 0.1] });

  // 1) 背景巨型铆钉熔炉铁塔立柱（高度贯穿屏幕，与效果图一致）
  const tower = new Mesh3D(
    createCylinderGeometry3D({ radiusTop: 2.35, radiusBottom: 2.65, height: 18, radialSegments: 20 }),
    darkIron
  );
  tower.setPosition(1.8, 5.2, -1.6);
  tower.receiveShadow = true;
  root.addChild(tower);

  for (const bandY of [0.8, 4.4, 8.2, 11.8]) {
    const collar = new Mesh3D(
      createCylinderGeometry3D({ radiusTop: 2.75, radiusBottom: 2.75, height: 0.42, radialSegments: 20 }),
      brassTrim
    );
    collar.setPosition(1.8, bandY, -1.6);
    root.addChild(collar);
  }

  // 2) 机械熔岩龙重甲躯干与胸腔敞开炽热熔炉核心（高倍暴击弱点）
  const bodyGroup = new Object3D();
  root.addChild(bodyGroup);

  const hull = new Mesh3D(
    createSphereGeometry3D({ radius: 2.35, widthSegments: 18, heightSegments: 14 }),
    darkIron
  );
  hull.setPosition(-0.6, 2.55, 0);
  hull.setScale(1.12, 1.05, 0.95);
  hull.castShadow = true;
  bodyGroup.addChild(hull);

  const pauldron = new Mesh3D(
    createSphereGeometry3D({ radius: 1.38, widthSegments: 14, heightSegments: 12 }),
    brassTrim
  );
  pauldron.setPosition(-0.35, 3.25, 1.15);
  bodyGroup.addChild(pauldron);

  // 胸腔熔炉弱点核
  const furnaceCore = new Mesh3D(
    createSphereGeometry3D({ radius: 1.12, widthSegments: 16, heightSegments: 12 }),
    coreGlowMat
  );
  furnaceCore.setPosition(
    MECHA_DRAKE_BOSS.parts.furnace_core.offsetX,
    MECHA_DRAKE_BOSS.parts.furnace_core.offsetY + 0.35,
    0.55
  );
  bodyGroup.addChild(furnaceCore);

  // 3) 背部四联装重火炮阵列（可被玩家击毁破损！）
  const turretGroup = new Object3D();
  turretGroup.setPosition(
    MECHA_DRAKE_BOSS.parts.dorsal_turrets.offsetX,
    MECHA_DRAKE_BOSS.parts.dorsal_turrets.offsetY,
    0
  );
  for (let i = 0; i < 4; i++) {
    const barrel = new Mesh3D(
      createCylinderGeometry3D({ radiusTop: 0.32, radiusBottom: 0.38, height: 1.85, radialSegments: 12 }),
      i % 2 === 0 ? darkIron : brassTrim
    );
    barrel.setPosition(-0.65 + i * 0.52, 0.35, (i % 2 === 0 ? 0.35 : -0.35));
    barrel.setRotation(0, 0, 0.58 + i * 0.08);
    barrel.castShadow = true;
    turretGroup.addChild(barrel);

    const muzzleGlow = new Mesh3D(
      createSphereGeometry3D({ radius: 0.24, widthSegments: 10, heightSegments: 8 }),
      coreGlowMat
    );
    muzzleGlow.setPosition(-1.15 + i * 0.5, 1.05, (i % 2 === 0 ? 0.35 : -0.35));
    turretGroup.addChild(muzzleGlow);
  }
  bodyGroup.addChild(turretGroup);

  // 4) 狰狞角龙机械头颅与可张合烈焰巨颚
  const headPivot = new Object3D();
  headPivot.setPosition(
    MECHA_DRAKE_BOSS.parts.drake_head.offsetX + 0.5,
    MECHA_DRAKE_BOSS.parts.drake_head.offsetY,
    0.15
  );
  bodyGroup.addChild(headPivot);

  const skull = new Mesh3D(createBoxGeometry3D({ width: 2.35, height: 1.15, depth: 1.45 }), darkIron);
  skull.setPosition(-0.65, 0.25, 0);
  skull.castShadow = true;
  headPivot.addChild(skull);

  for (const zSide of [-0.52, 0.52]) {
    const horn = new Mesh3D(createConeGeometry3D({ radius: 0.24, height: 1.35, radialSegments: 8 }), brassTrim);
    horn.setPosition(0.2, 0.92, zSide);
    horn.setRotation(0, 0, -0.85);
    headPivot.addChild(horn);

    const eye = new Mesh3D(createSphereGeometry3D({ radius: 0.16, widthSegments: 8, heightSegments: 8 }), eyeGlowMat);
    eye.setPosition(-0.92, 0.38, zSide * 1.35);
    headPivot.addChild(eye);
  }

  const lowerJaw = new Object3D();
  lowerJaw.setPosition(0.0, -0.25, 0);
  const jawMesh = new Mesh3D(createBoxGeometry3D({ width: 1.95, height: 0.52, depth: 1.2 }), darkIron);
  jawMesh.setPosition(-0.65, -0.18, 0);
  const mawFire = new Mesh3D(createSphereGeometry3D({ radius: 0.56, widthSegments: 10, heightSegments: 8 }), coreGlowMat);
  mawFire.setPosition(-0.55, 0.15, 0);
  lowerJaw.addChild(jawMesh);
  lowerJaw.addChild(mawFire);
  headPivot.addChild(lowerJaw);

  // 5) 机械利爪前肢与节段装甲龙尾
  for (const zSide of [-1.05, 1.05]) {
    const clawArm = new Mesh3D(createBoxGeometry3D({ width: 1.05, height: 2.1, depth: 0.72 }), darkIron);
    clawArm.setPosition(-1.55, 1.4, zSide);
    clawArm.setRotation(0, 0, 0.35);
    bodyGroup.addChild(clawArm);
  }
  for (let s = 0; s < 5; s++) {
    const seg = new Mesh3D(
      createBoxGeometry3D({ width: 1.05 - s * 0.11, height: 0.95 - s * 0.1, depth: 0.95 - s * 0.1 }),
      s % 2 === 0 ? darkIron : brassTrim
    );
    seg.setPosition(1.8 + s * 0.78, 1.45 - s * 0.32, 0.45);
    seg.setRotation(0, 0, -0.35 - s * 0.12);
    bodyGroup.addChild(seg);
  }

  return {
    root,
    sync(simBoss, timeSeconds) {
      root.visible = Boolean(simBoss && simBoss.alive);
      if (!simBoss || !simBoss.alive) return;

      const breathBob = Math.sin(timeSeconds * (simBoss.enraged ? 4.2 : 2.1)) * 0.14;
      bodyGroup.setPosition(0, breathBob, 0);

      // 背部火炮被玩家击碎后隐藏并倾斜残骸
      const turretsBroken = Boolean(simBoss.parts.dorsal_turrets?.broken);
      turretGroup.visible = !turretsBroken;

      // 胸腔熔炉蓄力暴露时巨口大张、核心超亮脉动预警
      const exposed = simBoss.coreExposed;
      const coreScale = exposed
        ? 1.28 + 0.18 * Math.sin(timeSeconds * 11)
        : 0.92 + 0.06 * Math.sin(timeSeconds * 3.5);
      furnaceCore.setScale(coreScale, coreScale, coreScale);
      lowerJaw.setRotation(0, 0, exposed ? 0.58 : 0.14 + 0.08 * Math.sin(timeSeconds * 2.5));
      headPivot.setRotation(0, 0, exposed ? -0.18 : 0.05 * Math.sin(timeSeconds * 1.9));
    },
    dispose() {
      darkIron.dispose();
      brassTrim.dispose();
      coreGlowMat.dispose();
      eyeGlowMat.dispose();
    }
  };
}

/**
 * 战场交互机关（高能红漆火药桶、悬浮奥术水晶簇、神射靶场红白标靶）三维视图。
 */
export function createArenaPropsView3D(props) {
  const root = new Object3D();
  root.name = 'ArenaProps3D';

  const redBarrelMat = createSurfaceMaterial3D({ surface: 'metal', color: 0xd43126, metallic: 0.45, roughness: 0.42, vertexColors: false });
  const bandMat = createSurfaceMaterial3D({ surface: 'metal', color: 0xf4b938, metallic: 0.78, roughness: 0.28, vertexColors: false });
  const crystalMat = createUnlitMaterial3D({ color: [0.22, 2.05, 2.85] });
  const targetWhite = createStandardMaterial3D({ color: 0xfafcff, roughness: 0.4 });
  const targetRed = createUnlitMaterial3D({ color: [2.3, 0.28, 0.22] });

  const entries = props.map((p) => {
    const node = new Object3D();
    node.setPosition(p.x, p.y, 0);

    if (p.kind === 'barrel') {
      const drum = new Mesh3D(createCylinderGeometry3D({ radiusTop: p.radius * 0.76, radiusBottom: p.radius * 0.76, height: p.radius * 1.85, radialSegments: 14 }), redBarrelMat);
      drum.castShadow = true;
      const ring = new Mesh3D(createCylinderGeometry3D({ radiusTop: p.radius * 0.8, radiusBottom: p.radius * 0.8, height: p.radius * 0.35, radialSegments: 14 }), bandMat);
      node.addChild(drum);
      node.addChild(ring);
    } else if (p.kind === 'crystal') {
      for (let k = -1; k <= 1; k++) {
        const shard = new Mesh3D(createConeGeometry3D({ radius: p.radius * 0.42, height: p.radius * (k === 0 ? 2.1 : 1.55), radialSegments: 6 }), crystalMat);
        shard.setPosition(k * 0.32, 0.15, k * 0.12);
        shard.setRotation(0, k * 0.5, -k * 0.32);
        node.addChild(shard);
      }
    } else {
      // 神射靶场悬浮同心圆标靶
      const outer = new Mesh3D(createCylinderGeometry3D({ radiusTop: p.radius, radiusBottom: p.radius, height: 0.24, radialSegments: 20 }), targetRed);
      outer.setRotation(Math.PI / 2, 0, 0);
      const mid = new Mesh3D(createCylinderGeometry3D({ radiusTop: p.radius * 0.66, radiusBottom: p.radius * 0.66, height: 0.28, radialSegments: 20 }), targetWhite);
      mid.setRotation(Math.PI / 2, 0, 0);
      const bull = new Mesh3D(createCylinderGeometry3D({ radiusTop: p.radius * 0.32, radiusBottom: p.radius * 0.32, height: 0.32, radialSegments: 16 }), targetRed);
      bull.setRotation(Math.PI / 2, 0, 0);
      node.addChild(outer);
      node.addChild(mid);
      node.addChild(bull);
    }

    root.addChild(node);
    return { id: p.id, node, kind: p.kind };
  });

  return {
    root,
    sync(simProps, timeSeconds) {
      for (let i = 0; i < entries.length; i++) {
        const view = entries[i];
        const sim = simProps[i];
        if (!sim || !sim.alive) {
          view.node.visible = false;
          continue;
        }
        view.node.visible = true;
        const bob = view.kind === 'target' || view.kind === 'crystal'
          ? Math.sin(timeSeconds * 2.6 + i * 1.4) * 0.18
          : 0;
        view.node.setPosition(sim.x, sim.y + bob, 0);
        if (view.kind === 'crystal') {
          view.node.setRotation(0, timeSeconds * 0.9, 0);
        }
      }
    },
    dispose() {
      redBarrelMat.dispose();
      bandMat.dispose();
      crystalMat.dispose();
      targetWhite.dispose();
      targetRed.dispose();
    }
  };
}
