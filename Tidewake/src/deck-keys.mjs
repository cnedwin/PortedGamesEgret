// Q/E and the shoulder buttons change roles at the rail. A cut must not
// turn into a broadside (or vice versa) until that action has been released.
const shared = ['port', 'starboard'];
export function deckKeys(actions, taps) {
  const blocked = new Set();
  const dispose = actions.subscribe((key, down) => {
    if (!down) blocked.delete(key);
  });
  return {
    dispose,
    cross() {
      for (const key of shared) {
        taps.delete(key);
        if (actions.pressed(key)) blocked.add(key);
      }
    },
    pressed: key => !blocked.has(key) && actions.pressed(key),
    latch(duel, waiting) {
      // The display can take several frames between two physics steps.
      for (const key of shared)
        if (!blocked.has(key) && actions.justPressed(key)) taps.add(key);
      if (duel && !waiting && actions.justPressed('interact')) taps.add('interact');
    },
  };
}
