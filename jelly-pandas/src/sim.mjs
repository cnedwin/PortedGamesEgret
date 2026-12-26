import { FESTIVAL, createLanternRun, touchLanterns, advanceLanternRun, onLampLanding, launchLampLeap, tally } from './lantern-run.mjs';
// The game simulation. It needs no page: pandas walk on the engine's physics
// world, candy enemies follow a lighter model of their own on the same
// island, and everything the screen should show or play is queued in
// `events`. The screen reads this state each frame and never changes it.
import {
  createCharacterMotor3D,
  createConvexHullShape3D,
  createCylinderGeometry3D,
  createPhysicsWorld3D,
} from '@egret/engine/world3d';
import { BOSSES, CHARMS, CHARM_BY_KEY, ENEMIES, RUN, SKINS, TOYS, TOY_BY_KEY, experienceFor } from './data.mjs';
import { ISLAND, clampToLand, createIslandGeometry, groundHeight, isWater, span } from './island.mjs';
import { createIslandCollision } from './island-collision.mjs';
import { fireToy, updateShots, updateToyState } from './toys.mjs';

// Collision layers: pandas walk through the horde, everything else collides.
const LAYER_GROUND = 1,
  LAYER_PROP = 2,
  LAYER_ENEMY = 4,
  ENEMY_MASK = LAYER_GROUND | LAYER_PROP | LAYER_ENEMY;
const GRAVITY = 24,
  PANDA_RADIUS = 0.62,
  PANDA_HEIGHT = 1.7;
const CELL = 3,
  GRID = 40,
  GRID_HALF = (CELL * GRID) / 2;

/** Small seeded generator so a run can be replayed. */
function createRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build the static collision index once for the lifetime of this displayed island. */
export function prepareIsland(geometry = createIslandGeometry()) {
  return { geometry, collision: createIslandCollision(geometry) };
}

/**
 * Start a run. `options.party` lists the pandas as `{ skin, human }`; `seed`
 * makes the run repeatable. Pass a prepared `island` to share its static mesh
 * across runs, or `islandGeometry` to build a fresh collision index. Returns the game state with `update`, `choose` and `reroll`.
 */
export function createGame(options = {}) {
  const random = createRandom(options.seed ?? 20261112);
  const world = createPhysicsWorld3D({ gravity: [0, -GRAVITY, 0] });
  const { geometry: islandGeometry, collision } = options.island ?? prepareIsland(options.islandGeometry);
  world.createBody({
    type: 'static',
    shape: { type: 'mesh', mesh: collision },
    friction: 0.9,
    layer: LAYER_GROUND,
  });

  const arcade=options.mode==='lantern';
  const game = {
    lantern:arcade?createLanternRun():null,
    bossTimes:arcade?[FESTIVAL.bossTime]:RUN.bossTimes,
    random,
    world,
    islandGeometry,
    t: 0,
    state: 'play',
    level: 1,
    xp: 0,
    xpNeed: 0,
    kills: 0,
    pandas: [],
    enemies: [],
    shots: [],
    bullets: [],
    gems: [],
    pickups: [],
    props: [],
    events: [],
    boss: undefined,
    bossIndex: 0,
    bossWarned: -1,
    nextElite: arcade?FESTIVAL.firstElite:RUN.firstElite,
    nextSurge: arcade?FESTIVAL.firstSurge:RUN.firstSurge,
    surgeUntil: 0,
    spawnDebt: 0,
    nextId: 1,
    damageDealt: 0,
  };

  // ---- spatial grid over the enemies, rebuilt every step -----------------------------
  const cellHead = new Int32Array(GRID * GRID),
    cellNext = new Int32Array(1024);
  let gridNext = cellNext;
  const cellOf = (v) => Math.min(GRID - 1, Math.max(0, Math.floor((v + GRID_HALF) / CELL)));
  /** File every living enemy under the grid cell it stands in. */
  function rebuildGrid() {
    const list = game.enemies;
    if (list.length > gridNext.length) gridNext = new Int32Array(list.length * 2);
    let alive = 0;
    cellHead.fill(-1);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      alive++;
      const c = cellOf(e.z) * GRID + cellOf(e.x);
      gridNext[i] = cellHead[c];
      cellHead[c] = i;
    }
    return alive;
  }
  /** Call `visit(enemy, distance)` for every living enemy whose centre lies within `radius` plus its own radius. */
  game.eachEnemyNear = (x, z, radius, visit) => {
    const list = game.enemies,
      reach = radius + 3.4;
    const x0 = cellOf(x - reach),
      x1 = cellOf(x + reach),
      z0 = cellOf(z - reach),
      z1 = cellOf(z + reach);
    for (let cz = z0; cz <= z1; cz++)
      for (let cx = x0; cx <= x1; cx++) {
        for (let i = cellHead[cz * GRID + cx]; i >= 0; i = gridNext[i]) {
          const e = list[i];
          if (!e || e.dead) continue;
          const d = span(e.x - x, e.z - z);
          if (d <= radius + e.r) visit(e, d);
        }
      }
  };
  /** The living, uncaptured enemy closest to a point, or undefined when none is within `maxDistance`. */
  game.nearestEnemy = (x, z, maxDistance = 60, skip) => {
    const list = game.enemies,
      reach = maxDistance + 3.4;
    const x0 = cellOf(x - reach),
      x1 = cellOf(x + reach),
      z0 = cellOf(z - reach),
      z1 = cellOf(z + reach);
    let best,
      bestD = maxDistance,
      bestIndex = -1;
    // A short search looks only at the grid cells in reach; a long one is quicker over the whole list.
    if ((x1 - x0 + 1) * (z1 - z0 + 1) < list.length) {
      for (let cz = z0; cz <= z1; cz++)
        for (let cx = x0; cx <= x1; cx++)
          for (let i = cellHead[cz * GRID + cx]; i >= 0; i = gridNext[i]) {
            const e = list[i];
            if (!e || e.dead || e.trapped || e === skip) continue;
            const d = span(e.x - x, e.z - z) - e.r;
            // On a tie the earlier enemy wins, as it does in the scan below.
            if (d < bestD || (d === bestD && i < bestIndex)) {
              bestD = d;
              best = e;
              bestIndex = i;
            }
          }
      return best;
    }
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead || e.trapped || e === skip) continue;
      const d = span(e.x - x, e.z - z) - e.r;
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  };
  /** A point where enemies stand thickest, found by sampling a few of them. */
  game.densestPoint = (x, z, maxDistance) => {
    const list = game.enemies;
    let best,
      bestScore = -1;
    for (let k = 0; k < 14 && list.length; k++) {
      const e = list[(random() * list.length) | 0];
      if (e.dead || span(e.x - x, e.z - z) > maxDistance) continue;
      let score = e.boss ? 6 : 0;
      game.eachEnemyNear(e.x, e.z, 3.5, () => {
        score++;
      });
      if (score > bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best ?? game.nearestEnemy(x, z, maxDistance);
  };
  /** Queue something for the screen and the speakers: an effect, a sound, an announcement. */
  const emit = (type, x, y, z, more) => {
    if (game.events.length < 400) game.events.push({ type, x, y, z, ...more });
  };
  game.emit = emit;

  // ---- pandas ---------------------------------------------------------------------
  const party = options.party ?? [{ skin: 0, human: true }];
  // A bigger party squashes more candy, so each shared level costs more.
  const needFor = (level) => Math.round(experienceFor(level) * (1 + (party.length - 1) * 0.5));
  game.xpNeed = needFor(1);
  party.forEach((member, index) => {
    const angle = (index / party.length) * Math.PI * 2,
      x = Math.cos(angle) * (party.length > 1 ? 2 : 0),
      z = Math.sin(angle) * (party.length > 1 ? 2 : 0);
    const motor = createCharacterMotor3D(world, {
      radius: PANDA_RADIUS,
      height: PANDA_HEIGHT,
      position: [x, groundHeight(x, z) + PANDA_HEIGHT / 2 + 0.3, z],
      jumpSpeed: 8.5,
      gravity: GRAVITY,
      acceleration: 70,
      airControl: 0.35,
      pushForce: 70,
      stepHeight: 0.35,
      mask: LAYER_GROUND | LAYER_PROP,
    });
    const skin = SKINS[member.skin % SKINS.length];
    const panda = {
      index,
      human: !!member.human,
      skin: member.skin % SKINS.length,
      motor,
      x,
      y: 0,
      z,
      facing: 0,
      headingX: 0,
      headingZ: -1,
      speedNow: 0,
      hp: 100,
      maxHp: 100,
      toys: [],
      charms: new Map(),
      stats: {},
      iframe: 0,
      down: false,
      revive: 0,
      bumpT: 0,
      bumpCd: 0,
      stamina: 2.5,
      rolling: false,
      slamming: false,
      grounded: true,
      peakY: 0,
      charge: 0,
      jumpHeld: false,
      jumpBuffer: 0,
      springFlight: false,
      lampAnchor: null, emberUntil: 0, lampReady: false, linkUntil: 0,
      rebound: 0,
      combo: 0,
      bestCombo: 0,
      coach: false, misses: 0, releaseTip: '', tipUntil: 0, early: false, lateUntil: 0, pressedAtContact: false, contactPulse: 0, spark: 0,
      rainbow: 0,
      springLock: 0,
      impact: 0,
      impactX: 0,
      impactZ: 0,
      hurtFlash: 0,
      pendingPicks: 0,
      offer: undefined,
      openingPick: !!member.human,
      openingOffer: false,
      tricks: member.human ? { slam: false, bump: false, roll: false } : undefined,
      rerolls: 3,
      kills: 0,
      brain: { t: 0, x: 0, z: 0, hop: 0 },
    };
    watchContacts(panda);
    game.pandas.push(panda);
    refreshStats(panda);
    addToy(panda, TOY_BY_KEY[skin.start]);
  });

  /** Add up the panda's charms into its stats, then rescale its toys. */
  function refreshStats(panda) {
    const s = {
      maxHp: 0,
      regen: 0,
      might: 0,
      haste: 0,
      area: 0,
      duration: 0,
      speed: 0,
      magnet: 0,
      growth: 0,
      armor: 0,
      luck: 0,
      knock: 0,
    };
    for (const [id, level] of panda.charms) s[CHARMS[id].stat] += CHARMS[id].per * level;
    panda.stats = s;
    const maxHp = Math.round(100 * (1 + s.maxHp));
    if (maxHp !== panda.maxHp) {
      panda.hp += maxHp - panda.maxHp;
      panda.maxHp = maxHp;
    }
    for (const toy of panda.toys) refreshToy(panda, toy);
  }
  /** Work out a toy's current numbers from its level, the panda's stats and its evolution. */
  function refreshToy(panda, toy) {
    const def = TOYS[toy.id],
      s = { ...def.base },
      stats = panda.stats;
    for (let i = 0; i < toy.level - 1; i++)
      for (const [key, value] of Object.entries(def.levels[i])) s[key] = (s[key] ?? 0) + value;
    s.damage *= (1 + stats.might) * (toy.evo ? 1.5 : 1);
    if (s.cooldown) s.cooldown = Math.max(0.25, s.cooldown * (1 - Math.min(0.6, stats.haste)));
    s.area = (s.area ?? 1) * (1 + stats.area);
    if (s.duration) s.duration *= 1 + stats.duration;
    s.knock = (s.knock ?? 0) * (1 + stats.knock);
    toy.s = s;
  }
  /** Give the panda a new toy at level 1. */
  function addToy(panda, id) {
    const toy = {
      id,
      key: TOYS[id].key,
      level: 1,
      evo: false,
      cd: 0.6,
      s: undefined,
      angle: 0,
      active: 0,
      tick: 0,
      hits: new Map(),
    };
    panda.toys.push(toy);
    refreshToy(panda, toy);
    return toy;
  }

  // ---- upgrade cards ----------------------------------------------------------------
  function upgradePool(panda) {
    const pool = [];
    for (const toy of panda.toys) {
      const def = TOYS[toy.id];
      if (toy.level < RUN.maxToyLevel) pool.push({ type: 'toy', id: toy.id, level: toy.level + 1, weight: 1.3 });
      else if (!toy.evo && panda.charms.has(CHARM_BY_KEY[def.charm])) pool.push({ type: 'evo', id: toy.id, weight: 50 });
    }
    for (const [id, level] of panda.charms)
      if (level < RUN.maxCharmLevel) pool.push({ type: 'charm', id, level: level + 1, weight: 1.1 });
    if (panda.toys.length < RUN.toySlots)
      TOYS.forEach((def, id) => {
        if (!panda.toys.some((toy) => toy.id === id)) pool.push({ type: 'toy', id, level: 1, weight: 1 });
      });
    if (panda.charms.size < RUN.charmSlots)
      CHARMS.forEach((def, id) => {
        if (panda.charms.has(id)) return;
        // A charm that unlocks an evolution for a toy already owned is offered more often.
        const useful = panda.toys.some((toy) => TOYS[toy.id].charm === def.key);
        pool.push({ type: 'charm', id, level: 1, weight: useful ? 1.6 : 0.8 });
      });
    return pool;
  }
  function drawCard(pool) {
    let total = 0;
    for (const card of pool) total += card.weight;
    let roll = random() * total,
      pick = 0;
    for (; pick < pool.length - 1; pick++) {
      roll -= pool[pick].weight;
      if (roll <= 0) break;
    }
    return pool.splice(pick, 1)[0];
  }
  function makeOffer(panda) {
    const pool = upgradePool(panda);
    const previousToy = panda.openingOffer ? panda.offer?.[2]?.id : undefined;
    panda.openingOffer = false;
    if (panda.openingPick && panda.toys.length) {
      const starter = panda.toys[0];
      const charmId = CHARM_BY_KEY[TOYS[starter.id].charm];
      const improve = pool.find((card) => card.type === 'toy' && card.id === starter.id);
      const pair = pool.find((card) => card.type === 'charm' && card.id === charmId);
      const newToys = pool.filter((card) => card.type === 'toy' && card.level === 1 && card.id !== previousToy);
      if (improve && pair && newToys.length) {
        panda.openingOffer = true;
        return [improve, pair, drawCard(newToys)];
      }
    }
    const cards = [];
    while (cards.length < 3 && pool.length) cards.push(drawCard(pool));
    if (cards.length < 3) cards.push({ type: 'heal' });
    if (cards.length < 3) cards.push({ type: 'bonus' });
    return cards;
  }
  /** Carry out a card: level a toy or charm, add a new one, evolve, heal or grant experience. */
  function applyCard(panda, card) {
    if (card.type === 'toy') {
      const owned = panda.toys.find((toy) => toy.id === card.id);
      if (owned) {
        owned.level = Math.min(RUN.maxToyLevel, owned.level + 1);
        refreshToy(panda, owned);
      } else addToy(panda, card.id);
    } else if (card.type === 'evo') {
      const toy = panda.toys.find((entry) => entry.id === card.id);
      if (toy) {
        toy.evo = true;
        refreshToy(panda, toy);
        emit('evolve', panda.x, panda.y + 1, panda.z, { panda: panda.index, toy: toy.id });
      }
    } else if (card.type === 'charm') {
      panda.charms.set(card.id, Math.min(RUN.maxCharmLevel, (panda.charms.get(card.id) ?? 0) + 1));
      refreshStats(panda);
    } else if (card.type === 'heal') panda.hp = Math.min(panda.maxHp, panda.hp + panda.maxHp * 0.3);
    else if (card.type === 'bonus') addExperience(game.xpNeed * 0.5);
  }
  /** Take card `index` of the panda's current offer. */
  game.choose = (pandaIndex, index) => {
    const panda = game.pandas[pandaIndex];
    if (!panda?.offer || !panda.offer[index]) return false;
    applyCard(panda, panda.offer[index]);
    panda.offer = undefined;
    panda.openingPick = false;
    panda.openingOffer = false;
    panda.pendingPicks--;
    if (panda.pendingPicks > 0) panda.offer = makeOffer(panda);
    return true;
  };
  /** Swap the current offer for a fresh one, while rerolls remain. */
  game.reroll = (pandaIndex) => {
    const panda = game.pandas[pandaIndex];
    if (!panda?.offer || panda.rerolls <= 0) return false;
    panda.rerolls--;
    panda.offer = makeOffer(panda);
    return true;
  };
  /** True while the human player has cards to pick; the run waits for the choice. */
  game.waitingForChoice = () => game.pandas.some((panda) => panda.human && panda.offer);
  /** Owe the panda one upgrade and show it an offer if none is open. */
  function grantPick(panda) {
    panda.pendingPicks++;
    // Keep the opening choice for after a teammate revives the player.
    if (panda.down && panda.openingPick) return;
    if (!panda.offer) panda.offer = makeOffer(panda);
    // Friends choose at once: evolutions first, then whatever they already own.
    if (!panda.human) {
      while (panda.offer) {
        const cards = panda.offer;
        let pick = cards.findIndex((card) => card.type === 'evo');
        if (pick < 0) pick = cards.findIndex((card) => card.type === 'toy' && card.level > 1);
        if (pick < 0) pick = (random() * cards.length) | 0;
        game.choose(panda.index, pick);
      }
    }
  }
  /** Add to the shared experience bar; every level gained owes each panda an upgrade. */
  function addExperience(amount) {
    game.xp += amount;
    while (game.xp >= game.xpNeed && game.state === 'play') {
      game.xp -= game.xpNeed;
      game.level++;
      game.xpNeed = needFor(game.level);
      for (const panda of game.pandas) {
        grantPick(panda);
        if (!panda.down) emit('levelup', panda.x, panda.y, panda.z, { panda: panda.index });
      }
    }
  }
  game.addExperience = addExperience;

  // ---- enemies ----------------------------------------------------------------------
  // Every enemy is a rigid sphere in the physics world, so the horde piles up,
  // gets shoved by props and by each other, and flies when it is thrown. The
  // game steers a body by nudging its speed and reads back where it ended up.
  /** Put an enemy on the island. `more` may mark it elite, make it a boss or drop it from the air. */
  function spawnEnemy(kind, x, z, more = {}) {
    const def = more.boss ?? ENEMIES[kind],
      scale = 1 + (game.t / 60) * 0.32 + (game.pandas.length - 1) * (arcade?.72:.4);
    const elite = !!more.elite,
      hp = def.hp * (more.boss ? 1 + (game.pandas.length - 1) * 1.5 : scale * (elite ? 14 : 1)),
      radius = def.radius * (elite ? 1.7 : 1),
      mass = def.mass * (elite ? 4 : 1),
      y = more.y ?? groundHeight(x, z);
    const enemy = {
      id: game.nextId++,
      kind,
      def,
      boss: more.boss,
      elite,
      // Position of the feet and current speed, copied from the body every step.
      x,
      y,
      z,
      vx: 0,
      vy: more.vy ?? 0,
      vz: 0,
      hp,
      maxHp: hp,
      r: radius,
      mass,
      speed: def.speed * (0.9 + random() * 0.2),
      touch: def.touch * (1 + (game.t / 900) * 0.8) * (elite ? 1.6 : 1),
      // `air` is true from the moment it is thrown until it comes to rest.
      air: !!more.vy,
      airT: 0,
      fall: 0,
      knockT: 0,
      bowlT: 0,
      wasTrapped: false,
      stun: 0,
      slow: 0,
      attackCd: 0.4,
      flash: 0,
      dead: false,
      trapped: undefined,
      target: undefined,
      retarget: random() * 0.5,
      phase: random() * 6.28,
      timer: 2 + random() * 3,
      mode: 0,
      modeT: 0,
      dirX: 0,
      dirZ: 0,
      lastHitBy: undefined,
      propT: 0,
      rollT: 0,
      yaw: 0,
      summoned: false,
      body: undefined,
    };
    enemy.body = world.createBody({
      shape: { type: 'sphere', radius },
      position: [x, y + radius, z],
      mass,
      friction: 0.1,
      restitution: more.boss ? 0 : 0.3,
      fixedRotation: true,
      layer: LAYER_ENEMY,
      mask: ENEMY_MASK,
      userData: enemy,
    });
    if (more.vy) enemy.body.setLinearVelocity(0, more.vy, 0);
    game.enemies.push(enemy);
    return enemy;
  }
  game.spawnEnemy = spawnEnemy;

  /** Change an enemy's speed by (dvx, dvz) and let it slide for a moment before it steers again. */
  game.shove = (enemy, dvx, dvz, hold = 0.15) => {
    if (enemy.dead || enemy.trapped) return;
    const body = enemy.body,
      v = body.linearVelocity;
    body.wake();
    body.setLinearVelocity(v[0] + dvx, v[1], v[2] + dvz);
    enemy.knockT = Math.max(enemy.knockT, hold);
  };
  /** Throw an enemy upward; it counts as in the air until it comes to rest. */
  function launch(enemy, speed) {
    const body = enemy.body,
      v = body.linearVelocity;
    body.wake();
    body.setLinearVelocity(v[0], Math.max(v[1], speed), v[2]);
    enemy.air = true;
    enemy.airT = 0;
    enemy.fall = 0;
  }
  /** Let go of an enemy a bubble was carrying; it drops from where it is. */
  game.release = (enemy) => {
    enemy.trapped = undefined;
    if (enemy.dead) return;
    enemy.body.mask = ENEMY_MASK;
    enemy.body.setPosition(enemy.x, enemy.y + enemy.r, enemy.z);
    enemy.wasTrapped = false;
    launch(enemy, -2);
  };

  /** Hurt an enemy; `kx`, `kz` push it along the ground and `up` throws it into the air. */
  game.damage = (enemy, amount, panda, kx = 0, kz = 0, up = 0) => {
    if (enemy.dead || !(amount >= 0)) return;
    let crit = false;
    if (panda && random() < panda.stats.luck) {
      amount *= 2;
      crit = true;
    }
    enemy.hp -= amount;
    enemy.flash = 0.14;
    enemy.lastHitBy = panda;
    game.damageDealt += amount;
    if (amount >= 1)
      emit('hit', enemy.x, enemy.y + enemy.r * 1.6, enemy.z, {
        amount: Math.round(amount),
        crit,
        big: amount >= enemy.maxHp * 0.5,
      });
    // Heavier candy moves less for the same push.
    if (kx || kz) game.shove(enemy, kx / enemy.mass, kz / enemy.mass, 0.3);
    if (up > 0 && !enemy.boss && !enemy.trapped) launch(enemy, up / Math.sqrt(enemy.mass));
    if (enemy.hp <= 0) kill(enemy, panda);
  };
  /** Remove an enemy from play and leave its rewards behind. `quiet` skips the sprinkle drop. */
  function kill(enemy, panda, quiet = false) {
    if (enemy.dead) return;
    enemy.dead = true;
    game.kills++;
    if (panda) panda.kills++;
    if (enemy.trapped) {
      const held = enemy.trapped.held;
      held.splice(held.indexOf(enemy), 1);
      enemy.trapped = undefined;
    }
    world.removeBody(enemy.body);
    const def = enemy.def;
    emit('death', enemy.x, enemy.y + enemy.r, enemy.z, {
      color: def.color,
      radius: enemy.r,
      boss: !!enemy.boss,
      kind: enemy.kind,
      vx: enemy.vx,
      vz: enemy.vz,
    });
    if (enemy.boss) {
      if(arcade)game.lantern.bossCleared=true;
      for (let i = 0; i < 40; i++) dropGem(enemy.x + (random() - 0.5) * 8, enemy.z + (random() - 0.5) * 8, 5);
      game.pickups.push({ kind: 'chest', x: enemy.x, y: groundHeight(enemy.x, enemy.z), z: enemy.z, t: 0 });
      game.boss = undefined;
      emit('announce', 0, 0, 0, { key: 'bossDown', name: def });
      if (game.bossIndex >= BOSSES.length && enemy.final) {
        game.state = 'won';
        emit('won', enemy.x, enemy.y, enemy.z);
      }
      return;
    }
    if (!quiet) dropGem(enemy.x, enemy.z, def.gem * (enemy.elite ? 12 : 1));
    if (enemy.elite) game.pickups.push({ kind: 'chest', x: enemy.x, y: groundHeight(enemy.x, enemy.z), z: enemy.z, t: 0 });
    else if (random() < 0.004 && game.pickups.length < 12)
      game.pickups.push({ kind: 'heart', x: enemy.x, y: groundHeight(enemy.x, enemy.z), z: enemy.z, t: 0 });
    if (def.split && !enemy.summoned)
      for (let i = 0; i < 2; i++) {
        const child = spawnEnemy(1, enemy.x + (random() - 0.5), enemy.z + (random() - 0.5), { vy: 6, y: enemy.y + 0.5 });
        child.summoned = true;
        child.body.setLinearVelocity((random() - 0.5) * 6, 6, (random() - 0.5) * 6);
      }
  }
  /** Leave a sprinkle worth `value` experience on the ground. */
  function dropGem(x, z, value) {
    if (isWater(x, z)) {
      addExperience(value * 0.5);
      return;
    }
    // Past a few hundred loose gems the oldest merge into the new one.
    if (game.gems.length > 500) {
      const old = game.gems.shift();
      value += old.value;
    }
    game.gems.push({ x, y: groundHeight(x, z) + 0.35, z, value, pull: undefined, t: random() * 6 });
  }

  /** Damage a panda unless it is briefly untouchable; `shove` throws it away from the source. Returns whether it was hurt. */
  function hurt(panda, amount, fromX, fromZ, shove = 0) {
    if (panda.down || panda.iframe > 0 || game.state !== 'play') return false;
    amount *= 1 - Math.min(0.6, panda.stats.armor);
    // Solo players have no rescuer. Ease them into the first surge.
    if(arcade&&party.length===1)amount*=.9-.24*Math.max(0,1-game.t/90);
    panda.hp -= amount;
    panda.iframe = 0.5;
    panda.hurtFlash = 0.3;
    emit('hurt', panda.x, panda.y + 1, panda.z, { panda: panda.index, amount: Math.round(amount), fromX, fromZ });
    if (shove > 0) {
      const dx = panda.x - fromX,
        dz = panda.z - fromZ,
        d = span(dx, dz) || 1,
        v = panda.motor.velocity;
      v[0] += (dx / d) * shove;
      v[2] += (dz / d) * shove;
      v[1] = Math.max(v[1], shove * 0.45);
    }
    if (panda.hp <= 0) {
      panda.hp = 0;
      panda.down = true;
      resetSpring(panda);
      panda.revive = 0;
      panda.offer = undefined;
      panda.openingOffer = false;
      // A panda that falls in the water washes ashore, where friends can reach it.
      if (isWater(panda.x, panda.z)) {
        const r = span(panda.x, panda.z) || 1,
          k = Math.min(1, (ISLAND.playRadius - 3) / r),
          x = panda.x * k,
          z = panda.z * k;
        panda.motor.teleport(x, groundHeight(x, z) + PANDA_HEIGHT / 2 + 0.2, z);
        syncPanda(panda);
      }
      emit('down', panda.x, panda.y, panda.z, { panda: panda.index });
      if (game.pandas.every((other) => other.down)) {
        game.state = 'lost';
        emit('lost', panda.x, panda.y, panda.z);
      }
    }
    return true;
  }
  game.hurt = hurt;

  /** Shove loose props away from a point. */
  game.pushProps = (x, z, radius, impulse, lift = 0) => {
    for (const prop of game.props) {
      const p = prop.body.position,
        dx = p[0] - x,
        dz = p[2] - z,
        d = span(dx, dz);
      if (d > radius + prop.r) continue;
      const k = (impulse * prop.body.mass) / (d || 1);
      prop.body.wake();
      prop.body.applyImpulse(dx * k, lift * prop.body.mass, dz * k);
    }
  };

  // ---- props: beach balls and barrels on the engine's rigid bodies ----------------------
  const barrelHull = createConvexHullShape3D(
    createCylinderGeometry3D({ radiusTop: 0.62, radiusBottom: 0.62, height: 1.25, radialSegments: 10 }),
  );
  for (let i = 0; i < 12; i++) {
    const ball = i % 2 === 0,
      angle = (i / 12) * Math.PI * 2 + 0.4,
      reach = 9 + (i % 4) * 6,
      // Keep the first lamp string clear of the nearby beach ball.
      x = arcade && i === 8 ? -5.2 : Math.cos(angle) * reach,
      z = Math.sin(angle) * reach;
    const body = world.createBody(
      ball
        ? {
            shape: { type: 'sphere', radius: 0.95 },
            position: [x, groundHeight(x, z) + 1.2, z],
            mass: 2.5,
            restitution: 0.75,
            friction: 0.5,
            linearDamping: 0.2,
            angularDamping: 0.3,
            layer: LAYER_PROP,
          }
        : {
            shape: { type: 'convex', hull: barrelHull },
            position: [x, groundHeight(x, z) + 1, z],
            quaternion: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
            mass: 7,
            restitution: 0.2,
            friction: 0.6,
            linearDamping: 0.12,
            angularDamping: 0.2,
            layer: LAYER_PROP,
          },
    );
    game.props.push({ kind: ball ? 'ball' : 'barrel', body, r: ball ? 0.95 : 0.75, color: i });
  }
  /** Fast-moving props flatten what they hit; props lost to the sea come back from the sky. */
  function updateProps() {
    for (const prop of game.props) {
      const body = prop.body,
        p = body.position,
        v = body.linearVelocity,
        speed = span(v[0], v[2]);
      if (p[1] < ISLAND.sea - 2 || span(p[0], p[2]) > ISLAND.half) {
        // Washed away: a fresh one drops from the sky somewhere on the island.
        const angle = random() * 6.28,
          reach = 6 + random() * 22,
          x = Math.cos(angle) * reach,
          z = Math.sin(angle) * reach;
        emit('splash', p[0], ISLAND.sea, p[2], { radius: 1.5 });
        body.setPosition(x, groundHeight(x, z) + 14, z);
        body.setLinearVelocity(0, 0, 0);
        body.setAngularVelocity(0, 0, 0);
        body.wake();
        continue;
      }
      if (speed < 3.2) continue;
      const power = speed * (prop.kind === 'barrel' ? 2.4 : 1);
      let struck = 0;
      game.eachEnemyNear(p[0], p[2], prop.r + 0.2, (enemy) => {
        if (enemy.propT > game.t || Math.abs(enemy.y - (p[1] - prop.r)) > 2.2) return;
        enemy.propT = game.t + 0.5;
        struck++;
        // The collision itself shoves the enemy; the hit adds damage and a hop.
        game.damage(enemy, power * 1.6 + game.level, prop.owner, 0, 0, 3 + speed * 0.25);
      });
      if (struck) emit('thud', p[0], p[1], p[2], { power });
    }
  }

  // ---- the horde ----------------------------------------------------------------------
  function spawnPoint(out) {
    const living = game.pandas.filter((panda) => !panda.down),
      near = living[(random() * living.length) | 0] ?? game.pandas[0];
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = random() * Math.PI * 2,
        reach = arcade?10+random()*6:17+random()*9;
      out[0] = near.x + Math.cos(angle) * reach;
      out[2] = near.z + Math.sin(angle) * reach;
      clampToLand(out, ISLAND.playRadius + 1.5);
      // Never right on top of a panda.
      if (game.pandas.every((panda) => span(panda.x - out[0], panda.z - out[2]) > (arcade?8:11))) break;
    }
    return out;
  }
  const point = [0, 0, 0];
  /** Choose an enemy kind by weight from those unlocked so far; newly unlocked kinds show up more for a minute. */
  function pickKind() {
    const time=arcade?game.t*4:game.t;
    let total = 0;
    for (const def of ENEMIES) if (time >= def.from) total += def.weight * (time - def.from < 60 ? 1.6 : 1);
    let roll = random() * total;
    for (let i = 0; i < ENEMIES.length; i++) {
      const def = ENEMIES[i];
      if (time < def.from) continue;
      roll -= def.weight * (time - def.from < 60 ? 1.6 : 1);
      if (roll <= 0) return i;
    }
    return 0;
  }
  /** Pace the run: bosses, elites and surges on the clock, and enough new candy to keep the horde at its target size. */
  function updateSpawner(dt) {
    const t = game.t,
      size = game.pandas.length;
    if (game.bossIndex < game.bossTimes.length) {
      const due = game.bossTimes[game.bossIndex];
      if (t >= due - 10 && game.bossWarned < game.bossIndex) {
        game.bossWarned = game.bossIndex;
        emit('announce', 0, 0, 0, { key: 'bossIncoming', name: BOSSES[game.bossIndex] });
      }
      if (t >= due) {
        spawnPoint(point);
        const boss = spawnEnemy(-1, point[0], point[2], {
          boss: BOSSES[game.bossIndex],
          vy: 1,
          y: groundHeight(point[0], point[2]) + 16,
        });
        boss.final = game.bossIndex === BOSSES.length - 1;
        game.boss = boss;
        game.bossIndex++;
        emit('bossSpawn', boss.x, boss.y, boss.z, { name: boss.def });
      }
    }
    if (t >= game.nextSurge) {
      game.nextSurge += arcade?FESTIVAL.surgeEvery:RUN.surgeEvery;
      game.surgeUntil = t + (arcade?FESTIVAL.surgeSeconds:RUN.surgeSeconds);
      emit('announce', 0, 0, 0, { key: 'surge' });
    }
    if (t >= game.nextElite) {
      game.nextElite += arcade?72:RUN.eliteEvery;
      spawnPoint(point);
      spawnEnemy(pickKind(), point[0], point[2], { elite: true });
      emit('announce', 0, 0, 0, { key: 'elite' });
    }
    let wanted = (12 + (t / 60) * 12 + Math.pow(t / 60, 1.5) * 2) * (1 + (size - 1) * 0.7);
    if (arcade) wanted=(16+t*.33)*(1+(size-1)*.42);
    if (t < game.surgeUntil) wanted *= 1.6;
    if (game.boss) wanted *= 0.55;
    wanted = Math.min(wanted, arcade?108:RUN.maxEnemies);
    let alive = 0;
    for (const enemy of game.enemies) if (!enemy.dead) alive++;
    if (alive >= wanted) return;
    game.spawnDebt += (3 + (wanted - alive) * 0.8) * dt;
    let count = Math.min(20, Math.floor(game.spawnDebt));
    game.spawnDebt -= count;
    while (count > 0) {
      // Candy arrives in small clumps.
      spawnPoint(point);
      const kind = pickKind(),
        clump = Math.min(count, 1 + ((random() * 4) | 0));
      for (let i = 0; i < clump; i++) spawnEnemy(kind, point[0] + (random() - 0.5) * 3, point[2] + (random() - 0.5) * 3);
      count -= clump;
    }
  }

  /** Run a boss's attack pattern. Returns 0 while an attack holds it in place, 1 while it may walk. */
  function updateBoss(enemy, dt, dx, dz, d) {
    const def = enemy.def, body = enemy.body;
    enemy.timer -= dt;
    if (enemy.mode === 1) {
      // winding up a charge
      enemy.modeT -= dt;
      if (enemy.modeT <= 0) {
        enemy.mode = 2;
        enemy.modeT = 1.7;
        enemy.dirX = dx / d;
        enemy.dirZ = dz / d;
      }
      return 0;
    }
    if (enemy.mode === 2) {
      // charging in a straight line, ploughing through its own horde
      enemy.modeT -= dt;
      body.wake();
      body.setLinearVelocity(enemy.dirX * 16, body.linearVelocity[1], enemy.dirZ * 16);
      enemy.knockT = 0.1;
      if (enemy.modeT <= 0 || isWater(enemy.x + enemy.dirX * 2, enemy.z + enemy.dirZ * 2)) {
        enemy.mode = 0;
        body.setLinearVelocity(0, body.linearVelocity[1], 0);
      }
      return 0;
    }
    if (enemy.timer <= 0 && !enemy.air) {
      const attack = def.attack === 'volley' ? (enemy.phase++ % 3 === 2 ? 'hop' : 'volley') : def.attack;
      if (attack === 'hop') {
        // Leap at the target; the landing sends out a ring that a jump clears.
        const flight = 1.1,
          reach = Math.min(d, 14);
        body.wake();
        body.setLinearVelocity(((dx / d) * reach) / flight, (GRAVITY * flight) / 2, ((dz / d) * reach) / flight);
        enemy.air = true;
        enemy.airT = 0;
        enemy.fall = 0;
        enemy.leap = true;
        enemy.timer = 3.4;
      } else if (attack === 'charge') {
        enemy.mode = 1;
        enemy.modeT = 0.9;
        enemy.timer = 5.5;
        emit('telegraph', enemy.x, enemy.y, enemy.z, { boss: true });
        for (let i = 0; i < 4; i++) {
          const minion = spawnEnemy(1, enemy.x + (random() - 0.5) * 6, enemy.z + (random() - 0.5) * 6);
          minion.summoned = true;
        }
      } else {
        const count = 12,
          turn = random() * 6.28;
        for (let i = 0; i < count; i++) {
          const a = turn + (i / count) * Math.PI * 2;
          game.bullets.push({
            x: enemy.x,
            y: enemy.y + 1.2,
            z: enemy.z,
            vx: Math.cos(a) * 9,
            vz: Math.sin(a) * 9,
            t: 4,
            damage: def.touch * 0.7,
          });
        }
        emit('volley', enemy.x, enemy.y + 1.5, enemy.z);
        enemy.timer = 2.6;
        if (enemy.hp < enemy.maxHp * 0.5 && random() < 0.5)
          for (let i = 0; i < 3; i++) {
            const minion = spawnEnemy(3, enemy.x + (random() - 0.5) * 8, enemy.z + (random() - 0.5) * 8);
            minion.summoned = true;
          }
      }
    }
    return 1;
  }

  // Hard knocks between enemies, noted during the physics step and dealt with after it.
  const collisions = [];
  world.onContact = (contact) => {
    if (!contact.began || contact.impulse < 5 || collisions.length >= 64) return;
    const a = contact.a.userData,
      b = contact.b.userData;
    if (a?.def && b?.def) collisions.push(a, b, contact.impulse);
  };
  /** A thrown or shoved enemy that slams into another hurts it and passes the knock on. */
  function settleCollisions() {
    for (let i = 0; i < collisions.length; i += 3) {
      const a = collisions[i],
        b = collisions[i + 1],
        impulse = collisions[i + 2];
      if (a.dead || b.dead) continue;
      const aFlying = a.air || a.knockT > 0,
        bFlying = b.air || b.knockT > 0;
      if (aFlying === bFlying) continue;
      const flying = aFlying ? a : b,
        struck = aFlying ? b : a;
      if (struck.bowlT > game.t || struck.boss || flying.boss) continue;
      struck.bowlT = game.t + 0.5;
      struck.knockT = Math.max(struck.knockT, 0.25);
      game.damage(struck, Math.min(40, impulse * 0.6) * (1 + game.level * 0.04), flying.lastHitBy);
      emit('bonk', struck.x, struck.y + struck.r, struck.z, { power: impulse });
    }
    collisions.length = 0;
  }

  /** Read every enemy back from its body, then decide how it moves next: chase, fly and land, special behaviours and bites. */
  function updateEnemies(dt) {
    const list = game.enemies,
      pandas = game.pandas,
      steer = Math.min(1, dt * 12);
    settleCollisions();
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      const body = e.body;
      if (e.flash > 0) e.flash -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.slow > 0) e.slow -= dt;
      if (e.knockT > 0) e.knockT -= dt;
      if (e.trapped) {
        // A bubble is carrying it: the body follows without touching anything.
        if (!e.wasTrapped) {
          e.wasTrapped = true;
          body.mask = 0;
        }
        body.wake();
        body.setPosition(e.x, e.y + e.r, e.z);
        body.setLinearVelocity(0, 0, 0);
        continue;
      }
      const p = body.position,
        v = body.linearVelocity;
      e.x = p[0];
      e.y = p[1] - e.r;
      e.z = p[2];
      e.vx = v[0];
      e.vy = v[1];
      e.vz = v[2];
      // Anything that ends up in the water is gone; bosses wade back out.
      if (e.y < ISLAND.sea - 0.35) {
        if (!e.boss) {
          emit('splash', e.x, ISLAND.sea, e.z, { radius: e.r * 2 });
          kill(e, e.lastHitBy);
          continue;
        }
        const r = span(e.x, e.z) || 1,
          k = (ISLAND.playRadius - 2) / r;
        body.setPosition(e.x * k, groundHeight(e.x * k, e.z * k) + e.r + 0.5, e.z * k);
        body.setLinearVelocity(0, 0, 0);
        e.mode = 0;
        continue;
      }
      // Chase the nearest panda that is still standing.
      e.retarget -= dt;
      if (e.retarget <= 0 || !e.target || e.target.down) {
        e.retarget = 0.5;
        e.target = undefined;
        let best = 1e9;
        for (const panda of pandas) {
          if (panda.down) continue;
          const d = (panda.x - e.x) ** 2 + (panda.z - e.z) ** 2;
          if (d < best) {
            best = d;
            e.target = panda;
          }
        }
      }
      const target = e.target;
      if (e.air) {
        // Thrown: physics carries it. It has landed once it is slow and near something solid.
        e.airT += dt;
        e.fall = Math.max(e.fall, -e.vy);
        const resting = e.airT > 0.15 && Math.abs(e.vy) < 1.2 &&
          (e.airT > 0.5 || e.y - groundHeight(e.x, e.z) < 0.2);
        if (!resting) {
          if (e.airT > 6) e.air = false;
          continue;
        }
        e.air = false;
        e.stun = Math.max(e.stun, 0.35);
        if (e.boss) {
          if (e.leap) {
            e.leap = false;
            body.setLinearVelocity(0, 0, 0);
            shockwave(e, 7.5, e.def.touch);
          } else emit('thud', e.x, e.y, e.z, { power: 30 });
        } else if (e.fall > 10) {
          emit('land', e.x, e.y, e.z, { fall: 1 });
          game.damage(e, (e.fall - 10) * 2.5 * (1 + game.level * 0.06), e.lastHitBy);
          if (e.dead) continue;
        }
      }
      if (!target) continue;
      const dx = target.x - e.x,
        dz = target.z - e.z,
        targetDistance = span(dx, dz),
        d = targetDistance || 1;
      let pace = e.speed * (e.slow > 0 ? 0.5 : 1),
        dirX = dx / d,
        dirZ = dz / d;
      if (e.stun > 0) {
        e.stun -= dt;
        pace = 0;
      }
      if (e.boss) pace *= updateBoss(e, dt, dx, dz, d);
      else if (e.def.dash) {
        // Candy corn stops, shakes, then darts forward.
        e.timer -= dt;
        if (e.mode === 0 && e.timer <= 0 && d < 10) {
          e.mode = 1;
          e.modeT = 0.55;
          e.dirX = dirX;
          e.dirZ = dirZ;
        } else if (e.mode === 1) {
          pace = 0;
          e.modeT -= dt;
          if (e.modeT <= 0) {
            e.mode = 2;
            e.modeT = 0.55;
          }
        } else if (e.mode === 2) {
          pace = 13;
          dirX = e.dirX;
          dirZ = e.dirZ;
          e.modeT -= dt;
          if (e.modeT <= 0) {
            e.mode = 0;
            e.timer = 3 + random() * 2;
          }
        }
      } else if (e.def.bomb) {
        // Peppermints light a fuse when close and burst.
        if (e.mode === 0 && d < 2.4) {
          e.mode = 1;
          e.modeT = 0.8;
        } else if (e.mode === 1) {
          pace = 0;
          e.modeT -= dt;
          e.flash = 0.1;
          if (e.modeT <= 0) {
            emit('boom', e.x, e.y + 0.5, e.z, { radius: 3.2, hostile: true });
            for (const panda of pandas)
              if (span(panda.x - e.x, panda.z - e.z) < 3.2 && Math.abs(panda.y - e.y) < 2.5)
                hurt(panda, e.touch * 2.2, e.x, e.z, 9);
            // The blast throws its neighbours too.
            game.eachEnemyNear(e.x, e.z, 3.2, (other, gap) => {
              if (other !== e) game.shove(other, ((other.x - e.x) / (gap || 1)) * 6, ((other.z - e.z) / (gap || 1)) * 6, 0.4);
            });
            kill(e, undefined);
            continue;
          }
        }
      }
      // Bite a panda in reach, and stop walking once touching it.
      const reach = e.r + PANDA_RADIUS;
      for (const panda of pandas) {
        if (panda.down) continue;
        // Only the nearest panda has an existing distance. Keep the true
        // distance at coincident centres, where steering uses a unit divisor.
        const gap = panda === target ? targetDistance : span(e.x - panda.x, e.z - panda.z);
        if (gap >= reach + 0.25 || Math.abs(panda.y - e.y) > 1.6 + e.r) continue;
        if (e.attackCd <= 0 && e.stun <= 0) {
          e.attackCd = 0.8;
          hurt(panda, e.touch * (e.mode === 2 ? 1.5 : 1), e.x, e.z, e.boss ? 14 : e.mode === 2 ? 7 : 0);
        }
      }
      if (d < reach && e.mode !== 2) pace = 0;
      if (pace > 0) e.yaw = Math.atan2(dirX, dirZ);
      // A knock carries the enemy for a moment; after that it steers again.
      if (e.knockT > 0 || (e.boss && e.mode === 2)) continue;
      let wantX = dirX * pace,
        wantZ = dirZ * pace;
      // Stay out of the sea unless thrown in.
      if (isWater(e.x + wantX * 0.4, e.z + wantZ * 0.4)) {
        wantX = 0;
        wantZ = 0;
      }
      body.wake();
      body.setLinearVelocity(e.vx + (wantX - e.vx) * steer, e.vy, e.vz + (wantZ - e.vz) * steer);
    }
    // Drop the dead from the list every couple of seconds, keeping the order of the living.
    if (game.t - (game.lastSweep ?? 0) > 2) {
      game.lastSweep = game.t;
      let w = 0;
      for (let i = 0; i < list.length; i++) if (!list[i].dead) list[w++] = list[i];
      list.length = w;
    }
    // Publish the same pre-projectile count while indexing the final compacted order.
    game.aliveCount = rebuildGrid();
  }
  /** A boss landing: a ring that hurts and throws every panda standing on the ground within `radius`. */
  function shockwave(enemy, radius, power) {
    emit('shock', enemy.x, enemy.y, enemy.z, { radius });
    for (const panda of game.pandas) {
      // Pandas in the air are above the ring.
      if (!panda.grounded || span(panda.x - enemy.x, panda.z - enemy.z) > radius) continue;
      hurt(panda, power * 1.1, enemy.x, enemy.z, 11);
    }
    game.pushProps(enemy.x, enemy.z, radius, 8, 5);
  }
  /** Move the candy a boss fires; it bursts on the first panda it touches. */
  function updateBullets(dt) {
    const list = game.bullets;
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y = groundHeight(b.x, b.z) + 0.9;
      b.t -= dt;
      let alive = b.t > 0 && !isWater(b.x, b.z);
      if (alive)
        for (const panda of game.pandas) {
          if (panda.down || span(panda.x - b.x, panda.z - b.z) > 1 || panda.y - b.y > 0.9) continue;
          if (hurt(panda, b.damage, b.x - b.vx, b.z - b.vz, 5)) {
            alive = false;
            emit('pop', b.x, b.y, b.z, { color: 0xff5577 });
          }
          break;
        }
      if (alive) list[w++] = b;
    }
    list.length = w;
  }

  // ---- pandas -------------------------------------------------------------------------
  const bodyDamage = (panda) =>
    (9 + game.level * 1.4) * (1 + 0.2 * (panda.charms.get(CHARM_BY_KEY.jelly) ?? 0)) * (1 + panda.stats.might * 0.5);
  function resetSpring(p) {
    p.early = p.pressedAtContact = false;
    p.releaseTip = '';
    p.lateUntil = p.contactPulse = p.spark = 0;
    p.jumpBuffer = p.rebound = p.combo = p.rainbow = p.springLock = p.impact = p.charge = 0;
    p.springFlight = p.jumpHeld = p.slamming = p.rolling = false;
    p.bumpT = 0;
    p.contact = p.lampAnchor = null;
    p.lampReady = false;
    p.linkUntil = p.emberUntil = 0;
  }

  // A timed release spends the compression of a real landing. Further bounces
  // grow in strength up to three, then extend the rainbow without power creep.
  function rebound(p, drum) {
    if (drum && arcade && p.human && options.teachBounce !== false && p.bestCombo < 3) p.coach = true;
    if (p.combo >= 2) p.coach = false;
    p.misses = p.lateUntil = 0;
    p.early = p.pressedAtContact = false;
    p.releaseTip = '';
    p.spark = .19;
    p.combo++;
    p.bestCombo = Math.max(p.bestCombo, p.combo);
    const tier = Math.min(3, p.combo);
    if (tier === 3) p.rainbow = 2.8;
    p.stamina = Math.min(2.5, p.stamina + .35 + tier * .12);
    p.springFlight = true;
    p.rebound = p.jumpBuffer = p.charge = 0;
    const radius = 2.1 + tier * .65;
    const power = bodyDamage(p) * (.62 + tier * .24);
    emit('jump', p.x, p.y, p.z, { panda: p.index, power: 1 });
    emit('rebound', p.x, p.y, p.z, { panda: p.index, combo: p.combo, radius, drum });
    game.eachEnemyNear(p.x, p.z, radius, (enemy, d) => {
      if (Math.abs(enemy.y - p.y) > 2.5) return;
      const k = (6 + tier * 2) * (1 + p.stats.knock) / (d || 1);
      game.damage(enemy, power, p, (enemy.x - p.x) * k, (enemy.z - p.z) * k, 4 + tier);
    });
    game.pushProps(p.x, p.z, radius, 4 + tier, 3);
    return (10.3 + tier * 1.15) * (1 + p.stats.speed * .4);
  }

  // A drum is resolved after the step. Apply one vertical impulse to the
  // existing capsule, never advance the motor twice or teleport the panda.
  game.spring = (p) => {
    if (game.state !== 'play' || p.down || p.springLock > 0 || !p.grounded) return false;
    p.springLock = .35;
    p.peakY = p.y;
    p.grounded = p.slamming = false;
    p.motor.velocity[1] = Math.max(13.6, rebound(p, true));
    return true;
  };

  // Keep Egret's built-in support/platform and pushing logic intact. The motor
  // may probe a body several times, so keep only the strongest lateral contact.
  function watchContacts(p) {
    const controller = p.motor.controller;
    const motorContact = controller.onContact;
    controller.onContact = (body, nx, ny, nz, depth) => {
      // Controls can be handed to or from the AI without replacing the motor.
      if (p.human && body.layer === LAYER_PROP && Math.abs(ny) < .5 && !p.down && !p.impact) {
        const length = span(nx, nz) || 1;
        const v = p.motor.velocity, u = body.linearVelocity;
        const speed = ((v[0] - u[0]) * nx + (v[2] - u[2]) * nz) / length;
        if (speed > 5 && speed > (p.contact?.speed ?? 0)) {
          p.contact = { body, speed, x: nx / length, z: nz / length };
        }
      }
      motorContact?.(body, nx, ny, nz, depth);
    };
  }

  function deflect(p, nx, nz, impulse) {
    const v = p.motor.velocity;
    v[0] -= nx * impulse;
    v[2] -= nz * impulse;
    p.impact = .32;
    p.impactX = -nx;
    p.impactZ = -nz;
    p.bumpT = 0;
  }

  function ricochet(p) {
    const { body, x, z, speed } = p.contact;
    p.contact = null;
    const v = p.motor.velocity;
    const kick = Math.min(8, speed * .49);
    // Reverse the incoming normal speed only. Glancing hits keep their slide.
    deflect(p, x, z, Math.max(0, v[0] * x + v[2] * z + kick));
    body.applyImpulse(x * kick * body.mass, body.mass * 2, z * kick * body.mass);
    emit('ricochet', p.x + x * PANDA_RADIUS, p.y + .7, p.z + z * PANDA_RADIUS, { panda: p.index, speed });
  }

  // Deliberately rolling into a friend transfers momentum. Walking through
  // a crowded party stays easy, and idle AI cannot knock the player around.
  function bumpFriends() {
    for (const p of game.pandas) {
      if (!p.human || p.down || p.impact || !(p.rolling || p.bumpT > 0)) continue;
      for (const q of game.pandas) {
        if (p === q || q.down || q.impact || Math.abs(q.y - p.y) > 1) continue;
        const dx = q.x - p.x, dz = q.z - p.z;
        const d = span(dx, dz);
        if (d >= 2 * PANDA_RADIUS || !d) continue;
        const nx = dx / d, nz = dz / d;
        const a = p.motor.velocity, b = q.motor.velocity;
        const speed = (a[0] - b[0]) * nx + (a[2] - b[2]) * nz;
        if (speed < 5 || a[0] * nx + a[2] * nz < 3) continue;
        deflect(p, nx, nz, speed * .88);
        deflect(q, -nx, -nz, speed * .88);
        emit('ricochet', p.x + dx * .5, p.y + .7, p.z + dz * .5, { panda: p.index, friend: q.index, speed });
        break;
      }
    }
  }

  function markTrick(panda, kind) {
    const tricks = panda.tricks;
    if (!tricks || tricks[kind]) return;
    tricks[kind] = true;
    if (tricks.slam && tricks.bump && tricks.roll) {
      const xp = Math.round(game.xpNeed * 0.4);
      addExperience(xp);
      emit('announce', panda.x, panda.y, panda.z, { key: 'trickReward', panda: panda.index, xp });
    }
  }

  /** Decide what a friend does this step: stay near the player, keep out of the thick of it, help the fallen. */
  function botInput(panda, dt, out) {
    const brain = panda.brain,
      leader =
        game.pandas.find((other) => other.human && !other.down) ?? game.pandas.find((other) => !other.down && other !== panda);
    out.moveX = 0;
    out.moveZ = 0;
    out.jump = false;
    out.slam = false;
    out.roll = false;
    let gx = panda.x,
      gz = panda.z,
      urgent = false;
    const fallen = game.pandas.find((other) => other.down && other !== panda);
    if (fallen) {
      gx = fallen.x;
      gz = fallen.z;
      urgent = span(gx - panda.x, gz - panda.z) > 1.6;
      if (!urgent) return out;
    } else {
      brain.t -= dt;
      if (brain.t <= 0) {
        brain.t = 0.8 + random() * 0.8;
        const angle = random() * 6.28,
          reach = 3 + random() * 4,
          base = leader ?? panda;
        brain.x = base.x + Math.cos(angle) * reach;
        brain.z = base.z + Math.sin(angle) * reach;
        // Drift toward a loose gem when one is close.
        let best = 64;
        for (let i = 0; i < game.gems.length; i += 3) {
          const gem = game.gems[i],
            d = (gem.x - panda.x) ** 2 + (gem.z - panda.z) ** 2;
          if (d < best && !gem.pull) {
            best = d;
            brain.x = gem.x;
            brain.z = gem.z;
          }
        }
      }
      gx = brain.x;
      gz = brain.z;
    }
    let ax = gx - panda.x,
      az = gz - panda.z;
    const far = span(ax, az);
    if (far > 0.6) {
      ax /= far;
      az /= far;
    } else {
      ax = 0;
      az = 0;
    }
    // Lean away from the crowd; the closer it presses, the stronger the lean.
    let fx = 0,
      fz = 0,
      crowd = 0;
    game.eachEnemyNear(panda.x, panda.z, 6, (enemy, d) => {
      const k = (enemy.boss ? 4 : 1) / Math.max(0.5, d * d);
      fx += (panda.x - enemy.x) * k;
      fz += (panda.z - enemy.z) * k;
      if (d < 4.5) crowd++;
    });
    const flee = span(fx, fz);
    const fear = Math.min(3, 0.8 + crowd * 0.45) * (panda.hp < panda.maxHp * 0.45 ? 2 : 1);
    if (flee > 0 && !urgent) {
      ax += (fx / flee) * fear;
      az += (fz / flee) * fear;
    }
    // Stay off the beach.
    const r = span(panda.x, panda.z);
    if (r > ISLAND.playRadius - 6) {
      ax -= (panda.x / r) * 2;
      az -= (panda.z / r) * 2;
    }
    const size = span(ax, az);
    if (size > 0.05) {
      out.moveX = ax / size;
      out.moveZ = az / size;
    }
    brain.hop -= dt;
    if (crowd >= 5 && brain.hop <= 0 && panda.grounded) {
      out.jump = true;
      brain.hop = 2.5 + random() * 2;
      brain.slam = 0.45;
    }
    if (brain.slam > 0) {
      brain.slam -= dt;
      if (brain.slam <= 0 && !panda.grounded) out.slam = true;
    }
    // A lone candy in reach gets a belly bump.
    if (crowd > 0 && crowd <= 3 && panda.grounded && panda.bumpCd <= 0 && !urgent) {
      const close = game.nearestEnemy(panda.x, panda.z, 2.6);
      if (close && !close.boss) {
        const d = span(close.x - panda.x, close.z - panda.z) || 1;
        out.moveX = (close.x - panda.x) / d;
        out.moveZ = (close.z - panda.z) / d;
        out.slam = true;
      }
    }
    out.roll = crowd >= 4 && panda.stamina > 1;
    return out;
  }
  const botScratch = { moveX: 0, moveZ: 0, jump: false, slam: false, roll: false };

  /** Advance one panda: movement and body moves, landing, the sea, sprinkle pickup and its toys. */
  function updatePanda(panda, dt, input) {
    const motor = panda.motor,
      stats = panda.stats,
      v = motor.velocity;
    if (panda.lampAnchor && game.t > panda.emberUntil) panda.lampAnchor = null;
    if (panda.iframe > 0) panda.iframe -= dt;
    if (panda.hurtFlash > 0) panda.hurtFlash -= dt;
    if (panda.bumpCd > 0) panda.bumpCd -= dt;
    if (panda.impact > 0) panda.impact = Math.max(0, panda.impact - dt);
    if (panda.rainbow > 0) panda.rainbow = Math.max(0, panda.rainbow - dt);
    if (panda.springLock > 0) panda.springLock = Math.max(0, panda.springLock - dt);
    panda.contactPulse = Math.max(0, panda.contactPulse - dt);
    panda.spark = Math.max(0, panda.spark - dt);
    if (game.t >= panda.tipUntil) panda.releaseTip = '';
    if (panda.rebound > 0) {
      panda.rebound = Math.max(0, panda.rebound - dt);
      if (!panda.rebound) {
        panda.lampReady = false;
        panda.combo = 0;
        if (panda.coach) {
          // Wait for the window to close. A second tap can still save an early release.
          panda.misses++;
          if (panda.early && !panda.jumpHeld && panda.misses >= 2) {
            panda.releaseTip = 'early';
            panda.tipUntil = game.t + 1.4;
          }
          panda.lateUntil = panda.jumpHeld && panda.pressedAtContact ? game.t + .75 : 0;
          panda.early = false;
        }
      }
    }
    const wasGrounded = panda.grounded;
    if (panda.down) {
      motor.update(dt, 0, 0, false);
      syncPanda(panda);
      const helper = game.pandas.some((other) => !other.down && span(other.x - panda.x, other.z - panda.z) < 2.8);
      panda.revive = helper ? panda.revive + dt : Math.max(0, panda.revive - dt * 0.5);
      if (panda.revive >= 3.5) {
        panda.down = false;
        panda.hp = panda.maxHp * 0.5;
        panda.iframe = 2.5;
        panda.revive = 0;
        emit('revived', panda.x, panda.y, panda.z, { panda: panda.index });
        if (panda.pendingPicks > 0 && !panda.offer) {
          panda.pendingPicks--;
          grantPick(panda);
        }
      }
      return;
    }
    panda.hp = Math.min(panda.maxHp, panda.hp + (0.5 + stats.regen) * dt);
    let mx = input.moveX,
      mz = input.moveZ;
    const size = span(mx, mz);
    if (size > 1) {
      mx /= size;
      mz /= size;
    }
    let speed = 6.8 * (1 + stats.speed);
    // Roll: quicker, and it bowls the crowd over, while the breath lasts.
    panda.rolling = input.roll && size > 0.1 && (panda.rolling ? panda.stamina > 0 : panda.stamina > 0.4);
    if (panda.rolling) {
      panda.stamina -= dt;
      speed *= 1.75;
    } else panda.stamina = Math.min(2.5, panda.stamina + dt * 0.55);
    // Hold jump to squash down and store a bigger jump; let go to fly.
    let jump = false;
    if (input.jump && panda.grounded) {
      panda.charge = Math.min(0.75, panda.charge + dt);
      if (panda.charge > 0.18) speed *= 0.55;
    }
    const released = panda.jumpHeld && !input.jump;
    if (panda.coach) {
      if (released && !panda.grounded && panda.springFlight) panda.early = true;
      if (panda.rebound && input.jump) panda.pressedAtContact = true;
      if (panda.grounded && released && panda.lateUntil > game.t && panda.misses >= 2) {
        panda.releaseTip = 'late';
        panda.tipUntil = game.t + 1.4;
      }
    }
    // Preserve one early release while descending. Always show at least one
    // compressed contact frame, even when the player taps before touchdown.
    if (released && panda.human && !panda.grounded && v[1] <= 0) panda.jumpBuffer = .13;
    if (panda.grounded && (released || panda.jumpBuffer > 0)) {
      jump = true;
      panda.jumpBuffer = 0;
      panda.springFlight = panda.human;
      if (panda.rebound > 0) {
        motor.jumpSpeed = rebound(panda, false);
        if (panda.lampReady && !input.slam && panda.bumpT <= 0) launchLampLeap(game, panda, mx, mz);
        panda.lampReady = false;
      } else {
        panda.early = false;
        panda.lateUntil = 0;
        const k = Math.max(0, panda.charge - 0.12) / 0.63;
        motor.jumpSpeed = (8.8 + 8.6 * k) * (1 + stats.speed * 0.5);
        emit('jump', panda.x, panda.y, panda.z, { panda: panda.index, power: k });
      }
    }
    if (!input.jump) panda.charge = 0;
    panda.jumpHeld = input.jump;
    // Slam in the air, belly bump on the ground.
    if (input.slam) {
      if (!panda.grounded && !panda.slamming) {
        panda.slamming = true;
        v[1] = Math.min(v[1], -30);
        v[0] *= 0.3;
        v[2] *= 0.3;
      } else if (panda.grounded && panda.bumpCd <= 0) {
        panda.bumpT = 0.22;
        panda.bumpCd = 1.1;
        panda.bumpHits = new Set();
        emit('bump', panda.x, panda.y, panda.z, { panda: panda.index });
      }
    }
    let wx = mx * speed,
      wz = mz * speed;
    if (size > 0.1) {
      panda.headingX = mx / size;
      panda.headingZ = mz / size;
      panda.facing = Math.atan2(mx, mz);
    }
    if (panda.bumpT > 0) {
      panda.bumpT -= dt;
      wx = panda.headingX * 19;
      wz = panda.headingZ * 19;
      v[0] = wx;
      v[2] = wz;
      const damage = bodyDamage(panda) * 1.3;
      let hit = false;
      game.eachEnemyNear(panda.x + panda.headingX * 0.8, panda.z + panda.headingZ * 0.8, 1.5, (enemy) => {
        if (panda.bumpHits.has(enemy.id) || Math.abs(enemy.y - panda.y) > 2) return;
        panda.bumpHits.add(enemy.id);
        game.damage(enemy, damage, panda, panda.headingX * 17 * (1 + stats.knock), panda.headingZ * 17 * (1 + stats.knock), 6);
        hit = true;
      });
      if (hit) markTrick(panda, 'bump');
      game.pushProps(panda.x + panda.headingX, panda.z + panda.headingZ, 1.4, 14, 3);
    }
    if (panda.slamming) {
      wx = 0;
      wz = 0;
    }
    motor.update(dt, wx, wz, jump);
    syncPanda(panda);
    if (panda.contact) ricochet(panda);
    if (panda.jumpBuffer > 0 && !motor.isGrounded) panda.jumpBuffer = Math.max(0, panda.jumpBuffer - dt);
    panda.speedNow = span(v[0], v[2]);
    panda.grounded = motor.isGrounded;
    if (!panda.grounded) panda.peakY = wasGrounded ? panda.y : Math.max(panda.peakY, panda.y);
    else if (!wasGrounded) {
      const fall = Math.max(0, panda.peakY - panda.y);
      panda.contactPulse = Math.min(.2, fall * .14);
      panda.pressedAtContact = input.jump;
      if (panda.springFlight && fall > .55) panda.rebound = .22;
      else panda.combo = 0;
      panda.springFlight = false;
      if (panda.slamming) {
        const radius = 3 + Math.min(3.5, fall * 0.3),
          damage = bodyDamage(panda) * (1.6 + fall * 0.14);
        let hit = false;
        game.eachEnemyNear(panda.x, panda.z, radius, (enemy, d) => {
          if (Math.abs(enemy.y - panda.y) > 2.5) return;
          const k = (9 * (1 + stats.knock)) / (d || 1);
          game.damage(
            enemy,
            damage * (1 - 0.4 * Math.min(1, d / radius)),
            panda,
            (enemy.x - panda.x) * k,
            (enemy.z - panda.z) * k,
            9 + fall * 0.5,
          );
          hit = true;
        });
        if (hit) markTrick(panda, 'slam');
        game.pushProps(panda.x, panda.z, radius, 9, 6);
        emit('slam', panda.x, panda.y, panda.z, { panda: panda.index, radius, fall });
        if (arcade) touchLanterns(game, panda, radius);
      } else if (fall > 1) emit('land', panda.x, panda.y, panda.z, { panda: panda.index, fall });
      if (arcade && panda.human) onLampLanding(game, panda);
      panda.slamming = false;
    }
    if (panda.rolling) {
      const damage = bodyDamage(panda) * 0.55;
      let hit = false;
      game.eachEnemyNear(panda.x, panda.z, 0.9, (enemy, d) => {
        if (enemy.rollT > game.t || Math.abs(enemy.y - panda.y) > 1.8) return;
        enemy.rollT = game.t + 0.5;
        const k = (10 * (1 + stats.knock)) / (d || 1);
        game.damage(
          enemy,
          damage,
          panda,
          (enemy.x - panda.x) * k + panda.headingX * 4,
          (enemy.z - panda.z) * k + panda.headingZ * 4,
          4,
        );
        hit = true;
      });
      if (hit) markTrick(panda, 'roll');
    }
    // The sea stings: a dunked panda is tossed back toward the island.
    if (panda.y < ISLAND.sea - 0.55) {
      panda.iframe = 0;
      resetSpring(panda);
      hurt(panda, 8, panda.x * 2, panda.z * 2);
      const r = span(panda.x, panda.z) || 1;
      v[0] = (-panda.x / r) * 11;
      v[2] = (-panda.z / r) * 11;
      v[1] = 14;
      panda.slamming = false;
      emit('splash', panda.x, ISLAND.sea, panda.z, { radius: 2 });
    }
    if (panda.y < -30 || !Number.isFinite(panda.y)) motor.teleport(0, groundHeight(0, 0) + 3, 0);
    // Sprinkles in reach fly to the panda.
    const festival=arcade && game.t<game.lantern.until;
    const reach = (festival ? 15 : panda.rainbow > 0 ? 9 : arcade ? 4.4 : 2.8) * (1 + stats.magnet);
    for (const gem of game.gems)
      if (!gem.pull && (gem.x - panda.x) ** 2 + (gem.z - panda.z) ** 2 < reach * reach) gem.pull = panda;
    for (const toy of panda.toys) {
      updateToyState(game, panda, toy, dt);
      if (!toy.s.cooldown) continue;
      toy.cd -= festival?dt*1.45:dt;
      if (toy.cd <= 0) {
        if (fireToy(game, panda, toy)) toy.cd += toy.s.cooldown;
        else toy.cd = 0.25;
      }
    }
  }
  /** Copy the motor's position to the panda; `y` is the height of its feet. */
  function syncPanda(panda) {
    const p = panda.motor.position;
    panda.x = p[0];
    panda.y = p[1] - PANDA_HEIGHT / 2;
    panda.z = p[2];
  }

  /** Fly pulled sprinkles to their panda and hand out bamboo snacks and chests that are walked over. */
  function updatePickups(dt) {
    const gems = game.gems;
    let w = 0;
    for (let i = 0; i < gems.length; i++) {
      const gem = gems[i],
        panda = gem.pull;
      gem.t += dt;
      if (panda) {
        if (panda.down) {
          gem.pull = undefined;
          gems[w++] = gem;
          continue;
        }
        const dx = panda.x - gem.x,
          dy = panda.y + 0.8 - gem.y,
          dz = panda.z - gem.z,
          d = Math.hypot(dx, dy, dz),
          step = (14 + gem.t * 6) * dt;
        if (d <= step + 0.5) {
          addExperience(gem.value * (1 + panda.stats.growth));
          emit('gem', panda.x, panda.y + 0.8, panda.z, { value: gem.value });
          continue;
        }
        gem.x += (dx / d) * step;
        gem.y += (dy / d) * step;
        gem.z += (dz / d) * step;
      }
      gems[w++] = gem;
    }
    gems.length = w;
    const pickups = game.pickups;
    w = 0;
    for (let i = 0; i < pickups.length; i++) {
      const pickup = pickups[i];
      pickup.t += dt;
      let taken = false;
      for (const panda of game.pandas) {
        if (panda.down || span(panda.x - pickup.x, panda.z - pickup.z) > 1.5 || Math.abs(panda.y - pickup.y) > 2.5) continue;
        taken = true;
        if (pickup.kind === 'heart') {
          for (const other of game.pandas) if (!other.down) other.hp = Math.min(other.maxHp, other.hp + other.maxHp * 0.3);
          emit('heal', pickup.x, pickup.y + 1, pickup.z, {});
        } else {
          // A chest levels up something every panda already owns and showers sprinkles.
          let upgrades = 0;
          for (const other of game.pandas) {
            const cards = upgradePool(other).filter((card) => card.type === 'evo' || card.level > 1);
            if (!cards.length) continue;
            const evolutions = cards.filter((card) => card.type === 'evo');
            const reward = drawCard(evolutions.length ? evolutions : cards);
            applyCard(other, reward);
            // Sprinkles collected this step may already have opened cards with the old level.
            if (other.offer?.some((card) => card.type === reward.type && card.id === reward.id)) other.offer = makeOffer(other);
            upgrades++;
          }
          const xp = game.xpNeed * 0.35;
          addExperience(xp);
          emit('chest', pickup.x, pickup.y + 1, pickup.z, { panda: panda.index, upgrades, xp });
        }
        break;
      }
      if (!taken && pickup.t < 90) pickups[w++] = pickup;
    }
    pickups.length = w;
  }

  /**
   * Advance the run by `dt` seconds. `input` is the human player's wish:
   * `moveX`, `moveZ` in world space, and `jump`, `slam`, `roll`.
   */
  game.update = (dt, input) => {
    if (game.state !== 'play' || !(dt > 0)) return;
    dt = Math.min(dt, 1 / 20);
    game.t += dt;
    rebuildGrid();
    world.step(dt);
    for (const panda of game.pandas) updatePanda(panda, dt, panda.human ? input : botInput(panda, dt, botScratch));
    if (game.pandas.length > 1) bumpFriends();
    updateSpawner(dt);
    updateEnemies(dt);
    updateShots(game, dt);
    updateBullets(dt);
    updateProps();
    updatePickups(dt);
    if(arcade){
      if(game.state==='play')advanceLanternRun(game);
      else tally(game);
    }
  };
  syncAll();
  /** Bring derived state up to date before the first step. */
  function syncAll() {
    for (const panda of game.pandas) syncPanda(panda);
    rebuildGrid();
  }
  return game;
}
