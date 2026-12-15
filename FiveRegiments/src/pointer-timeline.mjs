// The browser can dispatch delayed touch samples. Egret 2bc1c8a3's router
// requires nondecreasing time across the entire surface. Keep both clocks:
// per-contact for motion ordering, per-surface for submission to the router.
// Only the browser adapter in this game's release imports this compatibility code.
export function createPointerTimeline(input, bridge) {
  const previous = new WeakMap();
  let time = 0;
  function submit(sample) {
    if (sample.timestamp < time) return { ...sample, timestamp: time };
    time = sample.timestamp;
    return sample;
  }
  return {
    begin(sample, claim) {
      const session = bridge.begin(submit(sample), claim);
      if (session) previous.set(session, sample);
      return session;
    },
    move(session, sample) {
      const last = previous.get(session);
      if (last && sample.timestamp < last.timestamp) return;
      previous.set(session, sample);
      return input.move(session, submit(sample));
    },
    end(session, sample) {
      const last = previous.get(session);
      previous.delete(session);
      // An up still ends its contact, even when a newer move arrived first.
      // Use the latest aim point but preserve release pressure and buttons.
      if (last && sample.timestamp < last.timestamp)
        sample = { ...sample, globalX: last.globalX, globalY: last.globalY };
      return input.end(session, submit(sample));
    }
  };
}
