// One opponent, one bout. Only observable poses and resolved exchanges go in.
// Keep a direction long enough to be legible before allowing a response to it.
const SETTLE = .11;
const FORGET = 3.2;
const contacts = new Set(['hit', 'block', 'deflect']);

export function createDrillRival() {
  let lastEvent, lastAction, lastAt = -Infinity;
  const recent = [];
  let denied = 0, deniedAt = -Infinity, missAt = -Infinity;
  let raisedAt, guard, guardAt, seenGuard;
  let pose, posedAt, direction, observedAt, visible;
  let nextBait = 0, nextReply = 0;
  return {
    observe(game, man, target) {
      const now = game.time;
      if (now - lastAt > FORGET) recent.length = 0;
      if (now - deniedAt > FORGET) denied = 0;
      if (game.events !== lastEvent) {
        lastEvent = game.events;
        for (const e of game.events) {
          // A tap withdrawn before the animation settles leaves no readable cue.
          if (e.type === 'feint' && e.who === target.id && visible && now >= nextReply) {
            this.withdrawal = { time: now, line: visible };
            nextReply = now + 1.45;
          }
          if (e.type === 'whiff' && e.who === target.id) missAt = now;
          if (!contacts.has(e.type) || e.actionId == null || e.actionId === lastAction) continue;
          // A partial guard deals chip damage before it emits block.
          if (e.type === 'hit' && e.graze && game.events.some(b => b.type === 'block' && b.actionId === e.actionId)) continue;
          lastAction = e.actionId;
          if (e.by === target.id && e.who === man.id) {
            recent.unshift(e.direction ?? e.line);
            if (recent.length > 4) recent.pop();
            lastAt = now;
          } else if (e.by === man.id && e.who === target.id) {
            denied = e.type === 'hit' ? 0 : denied + 1;
            deniedAt = now;
          }
        }
      }
      const raised = target.guard ? target.guardDirection ?? target.guardLine : null;
      if (raised !== guard) {
        guardAt = now;
        guard = raised;
      }
      if (now - guardAt >= SETTLE) seenGuard = guard;
      if (!seenGuard) raisedAt = undefined;
      else raisedAt ??= now;
      this.cover = seenGuard;
      // The guess is locked when the next pose begins. Varying the third
      // repetition, or breaking a four-beat alternation, can draw a wrong read.
      const [a, b, c, d] = recent;
      this.expected = a && a === b ? a : d && a === c && b === d ? b : null;
      this.press = now - missAt >= SETTLE && now - missAt < .55;
      this.probe = !this.press && now >= nextBait && (denied >= 2 || (raisedAt != null && now - raisedAt > .78));
      const act = target.act;
      if (act !== pose) {
        pose = act;
        posedAt = now;
        direction = visible = null;
      }
      if (act?.kind === 'swing') {
        const current = act.direction ?? act.line;
        if (direction !== current) {
          direction = current;
          observedAt = now;
        }
        if (now - observedAt >= SETTLE) visible = direction;
      }
      if (this.withdrawal && now - this.withdrawal.time > .55) this.withdrawal = null;
      this.visible = visible;
      this.elapsed = now - posedAt;
      this.steady = now - observedAt;
    },
    bait(now) {
      nextBait = now + 2.4;
      denied = 0;
    }
  };
}
