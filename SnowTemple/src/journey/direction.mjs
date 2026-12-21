// Independent of the completed encounter. Let a last blow settle, without
// advancing hit boxes, projectiles, pickups or clear times under the titles.
export function closingShot(game, portrait = false) {
  const chapter = game.journey.chapter;
  const hero = { ...game.hero, state: 'free', freeze: 0, vx: 0, vz: 0, t: 0, counter: 0, shake: 0 };
  const fallen = game.foes.filter(actor => actor.state === 'dead').map(actor => ({ ...actor, freeze: 0, shake: 0 }));
  const picture = { ...game, hero, foes: fallen, shots: [], fires: [], drops: [] };
  const { x, z } = hero;
  return {
    advance(dt) {
      hero.t += dt;
      for (const actor of fallen) actor.t += dt;
      return picture;
    },
    at(k) {
      if (chapter === 2) return { eye: [4.6 - k * 2, 2.45, 4.4], look: [0, 1.3, 0] };
      if (portrait && chapter === 3) return {
        eye: [x + 1.45 - k * 0.8, 2.68 + k * 0.4, z + 6.1], look: [x * 0.73, 1.11, -8.35 - k * 1.25]
      };
      if (chapter === 3) return { eye: [x + 3.1 - k * 2, 2.45 + k, z + 4.7], look: [0, 1.15, -10 - k * 2] };
      return { eye: [x - 2.8 + k * 2, 2.1, z + 5.2], look: [x + 2.2, 2.5 + k * 1.6, z - 6] };
    }
  };
}
