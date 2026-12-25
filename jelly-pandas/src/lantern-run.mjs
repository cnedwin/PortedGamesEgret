// A three-minute score attack. Routes are deterministic without consuming
// the campaign random stream. Every spot samples the rendered island.
import { groundHeight } from './island.mjs';

export const FESTIVAL = Object.freeze({
  seconds: 180, bossTime: 132, length: 5, goal: 5, burst: 8, relay: 1.5,
  firstElite: 40, firstSurge: 24, surgeEvery: 65, surgeSeconds: 12
});

export function createLanternRun() {
  return { trail: [], count: 0, chains: 0, goal: FESTIVAL.goal, streak: 0, maxStreak: 0, last: -Infinity,
    drum: null, drums: 0, perfect: 0, refresh: 0, until: 0, nextPulse: 0, bonus: 0,
    styles: 0, styleBonus: 0, score: 0, circuit: 0, bossCleared: false };
}

// Alternate arcs, slaloms and straights. Steer along the shoreline before
// turning inland, so a player following a string can see the next one.
function route(run, panda, time) {
  const radius = Math.hypot(panda.x, panda.z);
  const first = !run.circuit;
  let heading = first ? Math.PI : Math.atan2(panda.headingX, panda.headingZ);
  const flip = run.circuit % 2 ? 1 : -1;
  if (radius > 17) {
    const inward = Math.atan2(-panda.x, -panda.z);
    const turn = Math.atan2(Math.sin(heading - inward), Math.cos(heading - inward));
    const limit = Math.max(.54, 1.5 - (radius - 17) * .06);
    heading = inward + Math.max(-limit, Math.min(limit, turn));
  }
  const dx = Math.sin(heading), dz = Math.cos(heading);
  run.trail.length = 0;
  run.drum = null;
  for (let i = 0; i < FESTIVAL.length - run.count; i++) {
    const slot = run.count + i;
    const bend = first ? .62 * Math.sin(i * .82) : run.chains % 3 === 1 ? 2.4 * Math.sin(i * .78)
      : run.chains % 3 === 2 ? 1.7 * Math.sin(i * 1.5) : .45 * i;
    const lateral = flip * bend;
    const d = 3.7 + i * 2.8;
    const x = panda.x + dx * d + dz * lateral, z = panda.z + dz * d - dx * lateral;
    const gold = run.chains > 0 && slot === 2;
    const lamp = { x, z, y: groundHeight(x, z), slot, gold };
    run.trail.push(lamp);
    if (gold) run.drum = lamp;
  }
  run.circuit++;
  run.refresh = time + 8;
}

export function touchLanterns(game, panda, reach = 1.65) {
  const run = game.lantern;
  if (!run || !panda.human || panda.down || game.state !== 'play') return;
  // A launched panda can skim the rest of a string on the rising arc.
  // A gold drum can change the motion mid-loop. Score the landing that reached it.
  const style = panda.slamming ? 4 : panda.bumpT > 0 ? 2 : panda.rolling ? 1 : 0;
  const flying = panda.combo > 0 || panda.rainbow > 0;
  if (flying) reach = Math.max(reach, panda.rainbow > 0 ? 3 : 2.25);
  for (let i = run.trail.length - 1; i >= 0; i--) {
    const a = run.trail[i];
    const d2 = (panda.x - a.x) ** 2 + (panda.z - a.z) ** 2;
    if (d2 > reach * reach || Math.abs(panda.y - a.y) > (flying ? 6 : 2.9)) continue;
    run.trail.splice(i, 1);
    if (a.gold) {
      run.drum = null;
      // A long-range slam may collect the light, but never launches the
      // panda remotely. The drum and its reward are consumed together.
      if (d2 <= 2.15 ** 2 && panda.grounded && game.spring(panda)) {
        run.drums++;
        run.bonus += 80;
      }
    }
    // One light can credit only one action. A multi-light landing cannot
    // pay twice, and ordinary runs keep the original time and score rules.
    if (style && !(run.styles & style)) {
      const previous = run.styles;
      run.styles |= style;
      if (previous) {
        const points = run.styles === 7 ? 180 : 90;
        run.styleBonus += points;
        run.bonus += points;
        game.emit('lightStyle', a.x, a.y + .8, a.z, { points, panda: panda.index });
      }
    }
    run.count++;
    run.streak = run.count > 1 && game.t - run.last <= 2.1 ? run.streak + 1 : 1;
    run.maxStreak = Math.max(run.maxStreak, run.streak);
    run.last = game.t;
    run.refresh = game.t + 7;
    run.bonus += 40 + run.streak * 10 + (panda.rainbow > 0 ? 60 : flying ? 20 : 0);
    game.emit('lantern', a.x, a.y + .8, a.z, { count: run.count, streak: run.streak, panda: panda.index });
    if (run.count === FESTIVAL.length) {
      const perfect = run.streak === FESTIVAL.length;
      run.chains++;
      if (perfect) run.perfect++;
      run.count = 0;
      run.bonus += perfect ? 300 : 125;
      // Refresh a single pulse train, never stack overlapping area attacks.
      const stillLit = game.t < run.until;
      run.until = game.t + FESTIVAL.burst;
      run.nextPulse = game.t;
      run.refresh = game.t + FESTIVAL.relay;
      panda.hp = Math.min(panda.maxHp, panda.hp + (stillLit ? 2 : 8));
      panda.stamina = 2.5;
      game.emit('festival', panda.x, panda.y, panda.z, {
        duration: FESTIVAL.burst, perfect, styleBonus: run.styleBonus, panda: panda.index, goal: run.chains === run.goal,
        tier: run.chains === 12 ? 1 : run.chains === 25 ? 2 : 0
      });
      run.styles = run.styleBonus = 0;
    }
  }
}

export function advanceLanternRun(game) {
  const run = game.lantern;
  const p = game.pandas.find(a => a.human);
  if (!run || game.state !== 'play') return;
  if (p && !p.down) {
    if (game.t >= run.refresh) route(run, p, game.t);
    touchLanterns(game, p, p.rolling || p.bumpT > 0 ? 2.15 : 1.65);
    if (game.t < run.until && game.t >= run.nextPulse) {
      const first = run.until - game.t > FESTIVAL.burst - .1;
      run.nextPulse = game.t + 2;
      const radius = first ? 8 : 5;
      game.eachEnemyNear(p.x, p.z, radius, (enemy, d) => {
        const k = 10 / Math.max(.5, d);
        game.damage(enemy, (first ? 22 : 13) + game.level * 1.5, p, (enemy.x - p.x) * k, (enemy.z - p.z) * k, 4);
      });
      game.emit('lanternPulse', p.x, p.y, p.z, { radius });
    }
  }
  if (game.t >= FESTIVAL.seconds) {
    game.t = FESTIVAL.seconds;
    game.state = run.chains >= run.goal ? 'won' : 'lost';
    game.emit(game.state, p?.x ?? 0, p?.y ?? 0, p?.z ?? 0);
  }
  tally(game);
}

export function tally(game) {
  const r = game.lantern;
  // Bot companions clear crowds automatically. Split their shared candy
  // points so active lantern chains remain the best way to set a record.
  if (r) r.score = r.bonus + Math.floor(game.kills * 10 / game.pandas.length) +
    (r.bossCleared ? 1500 : 0) + (game.state === 'won' ? 1000 : 0);
}
