// The port owns the gold. Keep orders and temporary fittings on the voyage.
export function outfit(v, station = 0) {
  const s = v.ships[v.active];
  v.strait.station = station;
  if (station === 1) {
    // Deck space goes to the swivel guns, at the cost of agility.
    if (!s.mods.includes('heavy')) s.mods.push('heavy');
    s.helm *= 0.86;
  } else if (station === 2) {
    // Shorten the chase but leave fewer men to serve the battery.
    s.grapnels = true;
    s.topSpeed *= 1.08;
    s.reload *= 1.14;
  }
}

export function rescueTarget(v) {
  const h = v.strait?.rescue;
  return h && !h.saved ? h : null;
}

export function liftCrew(v, dt) {
  const h = rescueTarget(v);
  if (!h) return;
  const q = v.ships[v.active];
  const near = Math.hypot(h.x - q.x, h.z - q.z) <= 12;
  h.near = near;
  h.progress = near && q.hp > 0 && q.sail <= 0.51 ? h.progress + dt : 0;
  if (h.progress + 1e-8 < 1.25) return;
  h.saved = true;
  h.at = v.t;
  v.events.push({ type: 'rescue', shipIndex:q.index, x:h.x, z:h.z });
}

// One fixed commission per stamped order. A captured ship never also counts
// as floating loot. Fleet escorts alone cannot collect a personal bounty.
export function commissionSilver(o) {
  if (!o.strait || o.route !== 2) return 0;
  const log = o.action;
  if (!log) return 0;
  if (log.style === 1) return log.rescued ? 62 : 0;
  if (log.style === 2) return log.seconds > 0 && log.seconds <= 68 ? 54 : 0;
  if (log.style !== 0 || o.kills + o.prizes !== 3) return 0;
  if (log.capturedLeader && o.prizes) return 68;
  return log.manualHits > 0 || log.rakes > 0 ? 36 : 0;
}

export function signOrders(v,o) {
  const s=v.strait;
  if (!s || v.status !== 'won') return;
  o.action = {style:s.style, seconds:v.t, rakes:s.rakes, manualHits:s.manualHits,
    capturedLeader:!!s.capturedLeader, rescued:!!s.rescue?.saved};
}
