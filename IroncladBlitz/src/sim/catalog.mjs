// 战车图鉴、敌军兵种、陆地巡洋舰 Boss 与经典六大战术道具数值表。
// Hero tank chassis, enemy AI archetypes, multi-part Landcruiser Anvil Boss, and the 6 classic remastered power-ups.

export const HERO_ORDER = Object.freeze(['bulldog', 'mammoth', 'phantom', 'badger']);

export const HERO_TANKS = Object.freeze({
  bulldog: {
    id: 'bulldog',
    code: 'M4-Bulldog',
    color: 0x2979ff,
    accent: 0xffb74d,
    glow: 0x40c4ff,
    maxHp: 130,
    speed: 7.4,
    turnRate: 4.8,
    turretRate: 8.5,
    radius: 0.76,
    reload: 0.42,
    shellSpeed: 21,
    damage: 30,
    bounces: 1,
    splash: 0.45,
    armorBreak: 1,
    pierce: 0,
    firePool: false,
    subKind: 'mine',
    subCooldown: 4.5,
    ultKind: 'overclock',
    ultDuration: 6.0
  },
  mammoth: {
    id: 'mammoth',
    code: 'T90-Mammoth',
    color: 0xd9822b,
    accent: 0xfff0b3,
    glow: 0xff6d00,
    maxHp: 195,
    speed: 5.7,
    turnRate: 3.7,
    turretRate: 6.4,
    radius: 0.86,
    reload: 0.72,
    shellSpeed: 18,
    damage: 54,
    bounces: 0,
    splash: 1.55,
    armorBreak: 2,
    pierce: 0,
    firePool: false,
    subKind: 'ram',
    subCooldown: 5.0,
    ultKind: 'cluster',
    ultDuration: 1.2
  },
  phantom: {
    id: 'phantom',
    code: 'X7-Phantom',
    color: 0x00b8d4,
    accent: 0xe0f7fa,
    glow: 0x18ffff,
    maxHp: 108,
    speed: 8.8,
    turnRate: 5.6,
    turretRate: 10.2,
    radius: 0.72,
    reload: 0.54,
    shellSpeed: 31,
    damage: 42,
    bounces: 1,
    splash: 0.35,
    armorBreak: 1,
    pierce: 2,
    firePool: false,
    subKind: 'dash',
    subCooldown: 3.6,
    ultKind: 'emp',
    ultDuration: 4.5
  },
  badger: {
    id: 'badger',
    code: 'Pyro-Badger',
    color: 0xd83b2d,
    accent: 0xffcc80,
    glow: 0xff5252,
    maxHp: 150,
    speed: 6.8,
    turnRate: 4.4,
    turretRate: 7.6,
    radius: 0.8,
    reload: 0.56,
    shellSpeed: 19.5,
    damage: 34,
    bounces: 0,
    splash: 1.25,
    armorBreak: 1,
    pierce: 0,
    firePool: true,
    subKind: 'barrel',
    subCooldown: 5.2,
    ultKind: 'hellfire',
    ultDuration: 1.6
  }
});

export const ENEMY_ARCHETYPES = Object.freeze({
  scout: {
    id: 'scout',
    maxHp: 46,
    speed: 7.6,
    turnRate: 4.8,
    turretRate: 6.2,
    radius: 0.7,
    reload: 1.15,
    shellSpeed: 17,
    damage: 18,
    bounces: 0,
    splash: 0.35,
    armorBreak: 1,
    score: 120,
    color: 0x8fa3b8,
    accent: 0xff7043,
    glow: 0xff5252,
    plates: 0
  },
  ricochet: {
    id: 'ricochet',
    maxHp: 68,
    speed: 6.0,
    turnRate: 4.2,
    turretRate: 7.8,
    radius: 0.74,
    reload: 1.25,
    shellSpeed: 22,
    damage: 24,
    bounces: 2,
    splash: 0.3,
    armorBreak: 1,
    score: 200,
    color: 0x7e57c2,
    accent: 0xb388ff,
    glow: 0xe040fb,
    plates: 0
  },
  siege: {
    id: 'siege',
    maxHp: 110,
    speed: 4.7,
    turnRate: 3.2,
    turretRate: 5.0,
    radius: 0.84,
    reload: 1.55,
    shellSpeed: 16.5,
    damage: 34,
    bounces: 0,
    splash: 1.35,
    armorBreak: 2,
    score: 260,
    color: 0x8d5524,
    accent: 0xffab40,
    glow: 0xff6e40,
    plates: 1
  },
  demo: {
    id: 'demo',
    maxHp: 54,
    speed: 8.2,
    turnRate: 5.2,
    turretRate: 6.0,
    radius: 0.72,
    reload: 1.9,
    shellSpeed: 15,
    damage: 20,
    bounces: 0,
    splash: 1.8,
    armorBreak: 2,
    score: 220,
    color: 0xc62828,
    accent: 0xffea00,
    glow: 0xff9100,
    volatile: true,
    plates: 0
  },
  stealth: {
    id: 'stealth',
    maxHp: 72,
    speed: 7.1,
    turnRate: 4.6,
    turretRate: 8.0,
    radius: 0.72,
    reload: 1.2,
    shellSpeed: 24,
    damage: 26,
    bounces: 1,
    splash: 0.35,
    armorBreak: 1,
    score: 250,
    color: 0x263238,
    accent: 0x00e5ff,
    glow: 0x00e5ff,
    cloaked: true,
    plates: 0
  },
  juggernaut: {
    id: 'juggernaut',
    maxHp: 220,
    speed: 4.5,
    turnRate: 3.1,
    turretRate: 5.4,
    radius: 0.92,
    reload: 1.1,
    shellSpeed: 19,
    damage: 32,
    bounces: 1,
    splash: 1.0,
    armorBreak: 2,
    score: 450,
    color: 0x37474f,
    accent: 0xff5252,
    glow: 0xff1744,
    // 致敬经典四次变色重型装甲坦克：4 块物理外挂反应装甲逐层炸飞变色
    plates: 4,
    tierColors: [0xff1744, 0xff9100, 0xaa00ff, 0x455a64]
  },
  anvil: {
    id: 'anvil',
    isBoss: true,
    maxHp: 960,
    turretHp: 220,
    speed: 3.4,
    turnRate: 2.0,
    turretRate: 4.2,
    radius: 1.65,
    reload: 1.2,
    shellSpeed: 20,
    damage: 34,
    bounces: 1,
    splash: 1.5,
    armorBreak: 2,
    score: 2500,
    color: 0x2b2d38,
    accent: 0xff6d00,
    glow: 0xff3d00,
    plates: 4
  }
});

export const POWERUP_KINDS = Object.freeze(['fortify', 'nuke', 'chrono', 'aegis', 'star', 'repair']);

export const POWERUPS = Object.freeze({
  fortify: { id: 'fortify', color: 0xffd54f, duration: 16.0 },
  nuke: { id: 'nuke', color: 0xff5252, duration: 0 },
  chrono: { id: 'chrono', color: 0x40c4ff, duration: 7.5 },
  aegis: { id: 'aegis', color: 0x69f0ae, duration: 9.0 },
  star: { id: 'star', color: 0xffab40, duration: 0 },
  repair: { id: 'repair', color: 0xf48fb1, duration: 0 }
});

// Shared by real shots, the sight and the star pickup readout.
export const TWIN_OFFSET = .22;
export const SHELL_RADIUS = .14;
export const shellDamage = stats => stats.twinShot ? Math.round(stats.damage * .68) : stats.damage;

/** Compute effective weapon parameters after 1★ → 3★ upgrades and Overclock buff. */
export function effectiveWeaponStats(tank) {
  const base = tank.team === 'ally' ? HERO_TANKS[tank.chassis] ?? HERO_TANKS.bulldog : ENEMY_ARCHETYPES[tank.archetype] ?? ENEMY_ARCHETYPES.scout;
  const starBonus = Math.max(0, (tank.stars ?? 1) - 1);
  const overclock = (tank.overclockTimer ?? 0) > 0;
  return {
    reload: base.reload * (1 - starBonus * 0.14) * (overclock ? 0.48 : 1),
    shellSpeed: base.shellSpeed * (1 + starBonus * 0.12),
    damage: Math.round(base.damage * (1 + starBonus * 0.22) * (overclock ? 1.2 : 1)),
    bounces: base.bounces + (base.bounces > 0 && starBonus >= 1 ? 1 : 0),
    splash: base.splash + starBonus * 0.15,
    armorBreak: starBonus >= 2 ? Math.max(2, base.armorBreak) : base.armorBreak,
    pierce: base.pierce + (base.pierce > 0 && starBonus >= 2 ? 1 : 0),
    twinShot: starBonus >= 1 && (tank.chassis === 'bulldog' || tank.chassis === 'mammoth'),
    firePool: Boolean(base.firePool)
  };
}
