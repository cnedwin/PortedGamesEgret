// 四大欧美潮玩英雄、标志性《弹弹堂》战术增幅道具以及熔炉机械巨龙 Boss 数据定义。
// Hero roster, DDTank tactical mods, and Colossal Mecha-Drake Boss part definitions.

export const MAX_STAMINA = 240;
export const MAX_RAGE = 100;
export const BASE_SHOT_DELAY = 100;

export const HEROES = Object.freeze({
  buck: {
    id: 'buck',
    codename: 'Boomer Buck',
    maxHp: 1180,
    armor: 18,
    moveSpeed: 5.4,
    moveStaminaPerSec: 44,
    baseDelay: 104,
    minAngle: 10,
    maxAngle: 84,
    defaultAngle: 42,
    muzzleSpeed: 33.8,
    windFactor: 1.0,
    baseDamage: 248,
    blastRadius: 3.25,
    craterRadius: 2.85,
    craterAspectY: 1.0,
    knockback: 6.4,
    critChance: 0.12,
    critMultiplier: 1.45,
    powId: 'cluster_nuke',
    palette: {
      armor: 0x2b63b8,
      trim: 0xf4a62a,
      skin: 0xe6a77c,
      hair: 0xc8531b,
      cannon: 0x565d68,
      glow: 0xff6b1a,
      trailA: 0xff9d2e,
      trailB: 0xff3d1a
    }
  },
  vex: {
    id: 'vex',
    codename: 'Volt Vex',
    maxHp: 960,
    armor: 10,
    moveSpeed: 6.8,
    moveStaminaPerSec: 36,
    baseDelay: 90,
    minAngle: 4,
    maxAngle: 78,
    defaultAngle: 30,
    muzzleSpeed: 38.4,
    windFactor: 0.46,
    baseDamage: 274,
    blastRadius: 2.15,
    craterRadius: 1.8,
    craterAspectY: 1.32,
    knockback: 4.8,
    critChance: 0.28,
    critMultiplier: 1.55,
    powId: 'orbital_lance',
    palette: {
      armor: 0x2a3346,
      trim: 0x1ee6ff,
      skin: 0xf0ba98,
      hair: 0x1bc5c8,
      scarf: 0xd92b7a,
      cannon: 0x354259,
      glow: 0x24f0ff,
      trailA: 0x24f0ff,
      trailB: 0xff3b9a
    }
  },
  fizz: {
    id: 'fizz',
    codename: 'Frost Fizz',
    maxHp: 1030,
    armor: 12,
    moveSpeed: 6.3,
    moveStaminaPerSec: 38,
    baseDelay: 95,
    minAngle: 14,
    maxAngle: 86,
    defaultAngle: 52,
    muzzleSpeed: 34.2,
    windFactor: 0.92,
    baseDamage: 232,
    blastRadius: 2.75,
    craterRadius: 2.2,
    craterAspectY: 0.92,
    knockback: 5.5,
    critChance: 0.16,
    critMultiplier: 1.45,
    chillsOnHit: true,
    powId: 'zero_blizzard',
    palette: {
      armor: 0x8b6239,
      trim: 0x62e8ff,
      skin: 0x9ab86c,
      hair: 0x6a4324,
      cannon: 0x5c7c99,
      glow: 0x8cf4ff,
      trailA: 0x79f2ff,
      trailB: 0x3b82ff
    }
  },
  rex: {
    id: 'rex',
    codename: 'Sawbones Rex',
    maxHp: 1110,
    armor: 15,
    moveSpeed: 5.9,
    moveStaminaPerSec: 40,
    baseDelay: 98,
    minAngle: 8,
    maxAngle: 86,
    defaultAngle: 65,
    muzzleSpeed: 34.6,
    windFactor: 1.04,
    baseDamage: 238,
    blastRadius: 2.55,
    craterRadius: 2.4,
    craterAspectY: 1.12,
    knockback: 6.8,
    critChance: 0.18,
    critMultiplier: 1.5,
    airtimeScaleMax: 0.85,
    powId: 'gravity_singularity',
    palette: {
      armor: 0xa6262c,
      trim: 0x33363f,
      skin: 0xdba07b,
      hair: 0x2a211d,
      cannon: 0x453b4d,
      glow: 0xc24bff,
      trailA: 0xc957ff,
      trailB: 0x35e8ff
    }
  }
});

export const HERO_ORDER = Object.freeze(['buck', 'vex', 'fizz', 'rex']);

// 《弹弹堂》灵魂战术道具栏：射击增幅类（toggle）与即时支援类（support）
export const TACTICAL_MODS = Object.freeze({
  plus1: {
    id: 'plus1',
    slot: '1',
    kind: 'toggle',
    stamina: 80,
    delay: 44,
    exclusiveWith: ['plus2', 'blink']
  },
  plus2: {
    id: 'plus2',
    slot: '2',
    kind: 'toggle',
    stamina: 130,
    delay: 78,
    exclusiveWith: ['plus1', 'blink']
  },
  trident: {
    id: 'trident',
    slot: '3',
    kind: 'toggle',
    stamina: 90,
    delay: 52,
    spreadAngles: [-5.2, 0, 5.2],
    damageScale: 0.62,
    craterScale: 0.84,
    exclusiveWith: ['blink']
  },
  overcharge: {
    id: 'overcharge',
    slot: '4',
    kind: 'toggle',
    stamina: 70,
    delay: 36,
    damageScale: 1.5,
    blastScale: 1.16,
    exclusiveWith: ['blink']
  },
  blink: {
    id: 'blink',
    slot: 'F',
    kind: 'toggle',
    stamina: 65,
    delay: 28,
    exclusiveWith: ['plus1', 'plus2', 'trident', 'overcharge', 'pow']
  },
  shield: {
    id: 'shield',
    slot: 'Q',
    kind: 'support',
    stamina: 60,
    delay: 24,
    cooldown: 2,
    damageReduction: 0.5
  },
  heal: {
    id: 'heal',
    slot: 'E',
    kind: 'support',
    stamina: 75,
    delay: 30,
    cooldown: 2,
    healAmount: 290
  },
  pow: {
    id: 'pow',
    slot: 'R',
    kind: 'toggle',
    rageCost: 100,
    stamina: 35,
    delay: 54,
    exclusiveWith: ['blink']
  }
});

export const MOD_ORDER = Object.freeze([
  'plus1',
  'plus2',
  'trident',
  'overcharge',
  'blink',
  'shield',
  'heal',
  'pow'
]);

// 熔炉机械巨龙 Ignis-09 Boss 定义：多部位独立碰撞与破坏反馈
export const MECHA_DRAKE_BOSS = Object.freeze({
  id: 'mecha_drake',
  codename: 'Ignis-09 Mecha-Drake',
  maxHp: 4200,
  armor: 16,
  baseDelay: 118,
  anchorX: 14.2,
  anchorY: 1.8,
  parts: {
    furnace_core: {
      id: 'furnace_core',
      offsetX: -1.9,
      offsetY: 1.5,
      radius: 1.65,
      damageMultiplier: 1.75,
      exposedMultiplier: 2.15,
      breakable: false
    },
    dorsal_turrets: {
      id: 'dorsal_turrets',
      offsetX: 0.4,
      offsetY: 4.3,
      radius: 1.85,
      maxHp: 1050,
      damageMultiplier: 1.2,
      shatterBonusDamage: 460,
      breakable: true
    },
    armored_hull: {
      id: 'armored_hull',
      offsetX: -0.6,
      offsetY: 2.6,
      radius: 2.9,
      damageMultiplier: 0.88,
      breakable: false
    },
    drake_head: {
      id: 'drake_head',
      offsetX: -3.6,
      offsetY: 3.9,
      radius: 1.6,
      damageMultiplier: 1.15,
      breakable: false
    }
  }
});
