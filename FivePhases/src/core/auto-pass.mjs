import { canPlay } from './battle.mjs';

const PREFERENCE = 'fivephases.autoPass';

// Evaluate the resolved hand, including cards drawn, discounted or charged by
// the last cascade. An affordable heal, shield or zero-cost card is a choice.
export function outOfActions(battle) {
  return battle?.phase === 'player' && battle.over === null && battle.steps === 0
    && !battle.hand.some(card => canPlay(battle, card.uid));
}

export function createAutoPass() {
  let enabled = true;
  try { enabled = globalThis.localStorage?.getItem(PREFERENCE) !== '0'; } catch { /* session only */ }
  let delay = 0;
  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      delay = 0;
      try { globalThis.localStorage?.setItem(PREFERENCE, enabled ? '1' : '0'); } catch { /* session only */ }
      return enabled;
    },
    // Use the presentation clock. A modal, manual pass, attack, new encounter
    // or other input lock cancels the grace period, including its last frame.
    advance(battle, blocked, dt) {
      if (!enabled || blocked || !outOfActions(battle)) {
        delay = 0;
        return false;
      }
      delay += dt;
      if (delay < .6) return false;
      delay = 0;
      return true;
    }
  };
}
