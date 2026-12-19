// 五大立体主题战场、高能交互机关（火药桶/奥术增幅晶簇/悬浮标靶）、6 关单人战役、巨兽 Boss 突袭与 3 关神射靶场配置。
// Arenas, interactive props, 6-stage Campaign, Mecha-Drake Boss Raid, Skirmish/Hotseat, and Trick-Shot Trials.

import {
  MATERIAL_KIND,
  addSolidBox,
  addSolidEllipse,
  createTerrainField,
  findSurfaceY,
  subtractHole
} from './terrain-sdf.mjs';

export const ARENA_THEMES = Object.freeze({
  skyship_dock: {
    id: 'skyship_dock',
    biome: 'sky',
    liquidKind: 'clouds',
    windRange: [-3.6, 3.6],
    skyTop: 0x2d6fd4,
    skyBottom: 0xf7cfa0,
    sunColor: 0xfff0cc,
    ambientSky: 0x8bc2ff,
    ambientGround: 0x5c4738
  },
  tempest_crystals: {
    id: 'tempest_crystals',
    biome: 'crystal',
    liquidKind: 'storm_sea',
    windRange: [-4.8, 4.8],
    skyTop: 0x162955,
    skyBottom: 0x4878b8,
    sunColor: 0xcbe8ff,
    ambientSky: 0x5ea9ff,
    ambientGround: 0x29234a
  },
  molten_anvil: {
    id: 'molten_anvil',
    biome: 'volcano',
    liquidKind: 'lava',
    windRange: [-4.2, 4.2],
    skyTop: 0x1c1018,
    skyBottom: 0x7d2914,
    sunColor: 0xffa654,
    ambientSky: 0xff7b3d,
    ambientGround: 0xff3b0f
  },
  drake_citadel: {
    id: 'drake_citadel',
    biome: 'boss_volcano',
    liquidKind: 'lava',
    windRange: [-3.2, 3.2],
    skyTop: 0x180d14,
    skyBottom: 0x8c2710,
    sunColor: 0xff9b42,
    ambientSky: 0xff6e30,
    ambientGround: 0xff3300
  },
  sharpshooter_range: {
    id: 'sharpshooter_range',
    biome: 'sky',
    liquidKind: 'clouds',
    windRange: [-4.0, 4.0],
    skyTop: 0x2255aa,
    skyBottom: 0xe9c89b,
    sunColor: 0xfff2d6,
    ambientSky: 0x8cc4ff,
    ambientGround: 0x4b4254
  }
});

export function buildArenaTerrain(arenaId) {
  const terrain = createTerrainField();
  const props = [];

  if (arenaId === 'skyship_dock') {
    // 左主岛（双层飞艇甲板 + 翠绿草甸玄武岩底座）
    addSolidEllipse(terrain, { cx: -14.2, cy: -1.6, rx: 7.4, ry: 4.3, wave: 0.16, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: -18.2, cy: 1.9, width: 5.4, height: 3.1, round: 0.5, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: -12.0, cy: 1.55, width: 7.8, height: 0.9, round: 0.25, material: MATERIAL_KIND.BRASS_DECK });

    // 中央悬浮跳板小岛（适合跃迁飞梭抢高点）
    addSolidEllipse(terrain, { cx: 0.0, cy: 2.8, rx: 3.1, ry: 1.65, wave: 0.1, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: 0.0, cy: 4.0, width: 4.4, height: 0.7, round: 0.2, material: MATERIAL_KIND.BRASS_DECK });

    // 右主岛（对称阶梯要塞，与效果图一致）
    addSolidEllipse(terrain, { cx: 14.2, cy: -1.6, rx: 7.4, ry: 4.3, wave: 0.16, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: 18.2, cy: 1.9, width: 5.4, height: 3.1, round: 0.5, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: 12.0, cy: 1.55, width: 7.8, height: 0.9, round: 0.25, material: MATERIAL_KIND.BRASS_DECK });

    props.push(
      { id: 'keg-left', kind: 'barrel', x: -9.3, y: 2.55, radius: 0.72, hp: 60, blastDamage: 220, blastRadius: 3.4, alive: true },
      { id: 'keg-mid', kind: 'crystal', x: 0.0, y: 4.95, radius: 0.78, hp: 80, blastDamage: 185, blastRadius: 3.1, alive: true },
      { id: 'keg-right', kind: 'barrel', x: 9.4, y: 2.55, radius: 0.72, hp: 60, blastDamage: 220, blastRadius: 3.4, alive: true }
    );
  } else if (arenaId === 'tempest_crystals') {
    // 左侧多层水晶岛
    addSolidEllipse(terrain, { cx: -15.4, cy: -0.9, rx: 6.4, ry: 3.9, wave: 0.22, material: MATERIAL_KIND.TURF_BASALT });
    addSolidEllipse(terrain, { cx: -19.2, cy: 3.1, rx: 3.3, ry: 2.1, wave: 0.15, material: MATERIAL_KIND.TURF_BASALT });

    // 中央天然立体玄武岩石拱桥（阻挡低平射，迫使 65°/高抛越顶或穿洞低射！）
    addSolidEllipse(terrain, { cx: 0.0, cy: 1.4, rx: 5.8, ry: 6.1, wave: 0.2, material: MATERIAL_KIND.TURF_BASALT });
    subtractHole(terrain, { cx: 0.0, cy: 0.4, rx: 2.8, ry: 2.6, smooth: 0.35 });

    // 右侧薄悬崖水晶岛（极佳的三叉戟挖坑秒杀地形！）
    addSolidEllipse(terrain, { cx: 15.0, cy: -0.7, rx: 6.5, ry: 3.4, wave: 0.22, material: MATERIAL_KIND.TURF_BASALT });
    addSolidEllipse(terrain, { cx: 19.0, cy: 3.3, rx: 3.4, ry: 2.0, wave: 0.15, material: MATERIAL_KIND.TURF_BASALT });

    props.push(
      { id: 'amp-arch', kind: 'crystal', x: 0.0, y: 7.9, radius: 0.85, hp: 90, blastDamage: 240, blastRadius: 3.8, alive: true },
      { id: 'keg-east', kind: 'barrel', x: 12.6, y: 2.9, radius: 0.72, hp: 60, blastDamage: 230, blastRadius: 3.5, alive: true }
    );
  } else if (arenaId === 'molten_anvil') {
    // 熔火铁砧三段黑曜石锻台，下方直通滚烫熔岩海
    addSolidBox(terrain, { cx: -15.5, cy: -1.4, width: 11.4, height: 4.8, round: 0.55, material: MATERIAL_KIND.OBSIDIAN_FORGE });
    addSolidBox(terrain, { cx: -15.5, cy: 1.25, width: 11.8, height: 0.85, round: 0.22, material: MATERIAL_KIND.BRASS_DECK });
    addSolidBox(terrain, { cx: -19.5, cy: 3.5, width: 4.6, height: 3.8, round: 0.35, material: MATERIAL_KIND.OBSIDIAN_FORGE });

    // 中央铁砧高塔
    addSolidBox(terrain, { cx: -0.4, cy: -2.0, width: 5.6, height: 6.8, round: 0.45, material: MATERIAL_KIND.OBSIDIAN_FORGE });
    addSolidBox(terrain, { cx: -0.4, cy: 1.7, width: 6.2, height: 0.8, round: 0.2, material: MATERIAL_KIND.BRASS_DECK });

    // 右侧黑曜石阶梯堡垒
    addSolidBox(terrain, { cx: 15.2, cy: -1.2, width: 11.6, height: 5.0, round: 0.55, material: MATERIAL_KIND.OBSIDIAN_FORGE });
    addSolidBox(terrain, { cx: 15.2, cy: 1.5, width: 12.0, height: 0.85, round: 0.22, material: MATERIAL_KIND.BRASS_DECK });
    addSolidBox(terrain, { cx: 19.3, cy: 3.9, width: 4.6, height: 4.0, round: 0.35, material: MATERIAL_KIND.OBSIDIAN_FORGE });

    props.push(
      { id: 'magma-1', kind: 'barrel', x: -11.2, y: 2.3, radius: 0.75, hp: 70, blastDamage: 250, blastRadius: 3.6, alive: true },
      { id: 'magma-2', kind: 'barrel', x: 11.0, y: 2.55, radius: 0.75, hp: 70, blastDamage: 250, blastRadius: 3.6, alive: true }
    );
  } else if (arenaId === 'drake_citadel') {
    // 复刻熔岩首领战效果图：左侧三层铆钉黑曜石战术平台 + 右侧巨型熔炉铁塔底座
    // 下层前锋平台
    addSolidBox(terrain, { cx: -12.6, cy: -1.8, width: 12.4, height: 4.4, round: 0.45, material: MATERIAL_KIND.OBSIDIAN_FORGE });
    addSolidBox(terrain, { cx: -12.6, cy: 0.65, width: 12.8, height: 0.8, round: 0.2, material: MATERIAL_KIND.BRASS_DECK });
    // 中层掩体阶梯
    addSolidBox(terrain, { cx: -18.2, cy: 2.4, width: 7.4, height: 3.2, round: 0.38, material: MATERIAL_KIND.OBSIDIAN_FORGE });
    addSolidBox(terrain, { cx: -18.2, cy: 4.15, width: 7.8, height: 0.75, round: 0.2, material: MATERIAL_KIND.BRASS_DECK });
    // 上层高抛狙击台（躲避下层烈焰吐息的绝佳跳点）
    addSolidBox(terrain, { cx: -14.2, cy: 6.7, width: 5.4, height: 1.3, round: 0.28, material: MATERIAL_KIND.BRASS_DECK });

    // 右侧机械熔岩龙盘踞的巨型熔炉铁塔基座（不可被完全挖空以保证巨兽稳固）
    addSolidBox(terrain, { cx: 14.4, cy: -3.2, width: 9.2, height: 9.6, round: 0.5, material: MATERIAL_KIND.BEDROCK_CORE });
    addSolidBox(terrain, { cx: 13.8, cy: 1.3, width: 10.4, height: 1.1, round: 0.28, material: MATERIAL_KIND.OBSIDIAN_FORGE });

    props.push(
      { id: 'boss-supply-crystal', kind: 'crystal', x: -8.2, y: 1.7, radius: 0.75, hp: 70, blastDamage: 210, blastRadius: 3.2, alive: true }
    );
  } else {
    // sharpshooter_range 神射靶场
    addSolidEllipse(terrain, { cx: -16.2, cy: -1.0, rx: 5.6, ry: 3.4, wave: 0.1, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: -16.2, cy: 1.9, width: 7.4, height: 0.8, round: 0.22, material: MATERIAL_KIND.BRASS_DECK });
    // 中央高耸挡风岩柱（强迫高抛绕射）
    addSolidBox(terrain, { cx: -2.0, cy: 2.2, width: 2.7, height: 10.6, round: 0.45, material: MATERIAL_KIND.TURF_BASALT });
    // 右侧远端靶台与高空水晶岛
    addSolidEllipse(terrain, { cx: 12.5, cy: -0.6, rx: 6.2, ry: 3.2, wave: 0.14, material: MATERIAL_KIND.TURF_BASALT });
    addSolidBox(terrain, { cx: 5.2, cy: 6.8, width: 4.2, height: 1.0, round: 0.25, material: MATERIAL_KIND.BRASS_DECK });
  }

  // 校准地面交互物高度，使其稳稳贴合地形表面
  for (const p of props) {
    if (p.floating) continue;
    const sy = findSurfaceY(terrain, p.x, p.y + 4);
    if (sy !== null) p.y = sy + p.radius * 0.82;
  }

  return { terrain, props, theme: ARENA_THEMES[arenaId] ?? ARENA_THEMES.skyship_dock };
}

export const CAMPAIGN_STAGES = Object.freeze([
  {
    id: 'stage-1',
    tactic: 'precisionHits',
    index: 1,
    arenaId: 'skyship_dock',
    mode: 'campaign',
    aiDifficulty: 'rookie',
    playerHeroes: ['buck'],
    playerSpawns: [-14.2],
    enemyTeam: [{ heroId: 'buck', x: 13.6, hpScale: 0.88 }],
    windScale: 0.65
  },
  {
    id: 'stage-2',
    tactic: 'kegHits',
    index: 2,
    arenaId: 'skyship_dock',
    mode: 'campaign',
    aiDifficulty: 'veteran',
    playerHeroes: ['buck', 'vex'],
    playerSpawns: [-12.2, -17.6],
    enemyTeam: [
      { heroId: 'fizz', x: 12.2, hpScale: 0.95 },
      { heroId: 'vex', x: 17.8, hpScale: 0.95 }
    ],
    windScale: 0.9
  },
  {
    id: 'stage-3',
    tactic: 'highArcHits',
    index: 3,
    arenaId: 'tempest_crystals',
    mode: 'campaign',
    aiDifficulty: 'veteran',
    playerHeroes: ['rex', 'vex'],
    playerSpawns: [-14.0, -18.8],
    enemyTeam: [
      { heroId: 'vex', x: 14.2, hpScale: 1.0 },
      { heroId: 'buck', x: 18.8, hpScale: 1.0 }
    ],
    windScale: 1.0
  },
  {
    id: 'stage-4',
    tactic: 'pitfallKos',
    index: 4,
    arenaId: 'tempest_crystals',
    mode: 'campaign',
    aiDifficulty: 'veteran',
    playerHeroes: ['buck', 'fizz'],
    playerSpawns: [-13.6, -18.4],
    enemyTeam: [
      // Split the defenders: an exposed gunner owns the arch, the
      // second stays on the far cliff beyond a single fan's reach.
      { heroId: 'rex', x: 1.8, hpScale: 1.05, shield: true },
      { heroId: 'fizz', x: 18.6, hpScale: 1.05 }
    ],
    windScale: 1.18
  },
  {
    id: 'stage-5',
    tactic: 'relayHits',
    index: 5,
    arenaId: 'molten_anvil',
    mode: 'campaign',
    aiDifficulty: 'grandmaster',
    playerHeroes: ['rex', 'buck'],
    playerSpawns: [-13.2, -19.2],
    enemyTeam: [
      { heroId: 'buck', x: 1.2, hpScale: 1.12, shield: true },
      { heroId: 'rex', x: 19.0, hpScale: 1.12 }
    ],
    windScale: 1.15
  },
  {
    id: 'stage-6',
    tactic: 'turretsBroken',
    index: 6,
    arenaId: 'drake_citadel',
    mode: 'boss',
    isBossStage: true,
    aiDifficulty: 'grandmaster',
    playerHeroes: ['buck', 'vex'],
    playerSpawns: [-11.4, -17.8],
    enemyTeam: [],
    windScale: 0.95
  }
]);

export const TRICK_TRIALS = Object.freeze([
  {
    id: 'trial-high-arc',
    index: 1,
    arenaId: 'sharpshooter_range',
    heroId: 'rex',
    spawnX: -15.6,
    fixedWind: -2.8,
    shotLimit: 4,
    targets: [
      { id: 't1', kind: 'target', x: 8.2, y: 4.2, radius: 1.05, hp: 1, floating: true, alive: true },
      { id: 't2', kind: 'target', x: 13.6, y: 5.8, radius: 1.05, hp: 1, floating: true, alive: true },
      { id: 't3', kind: 'target', x: 17.8, y: 3.8, radius: 1.05, hp: 1, floating: true, alive: true }
    ]
  },
  {
    id: 'trial-trident-chain',
    index: 2,
    arenaId: 'sharpshooter_range',
    heroId: 'buck',
    spawnX: -15.2,
    fixedWind: 1.6,
    shotLimit: 3,
    targets: [
      { id: 'b1', kind: 'barrel', x: 9.8, y: 3.1, radius: 0.82, hp: 40, blastDamage: 260, blastRadius: 4.2, floating: false, alive: true },
      { id: 'b2', kind: 'barrel', x: 13.8, y: 3.1, radius: 0.82, hp: 40, blastDamage: 260, blastRadius: 4.2, floating: false, alive: true },
      { id: 't1', kind: 'target', x: 8.4, y: 4.6, radius: 1.0, hp: 1, floating: true, alive: true },
      { id: 't2', kind: 'target', x: 11.8, y: 5.2, radius: 1.0, hp: 1, floating: true, alive: true },
      { id: 't3', kind: 'target', x: 15.6, y: 4.6, radius: 1.0, hp: 1, floating: true, alive: true }
    ]
  },
  {
    id: 'trial-blink-snipe',
    index: 3,
    arenaId: 'sharpshooter_range',
    heroId: 'vex',
    spawnX: -16.8,
    fixedWind: 2.2,
    shotLimit: 3,
    targets: [
      { id: 't1', kind: 'target', x: 16.4, y: 8.6, radius: 1.1, hp: 1, floating: true, alive: true },
      { id: 't2', kind: 'target', x: 19.6, y: 5.2, radius: 1.1, hp: 1, floating: true, alive: true }
    ]
  }
]);
