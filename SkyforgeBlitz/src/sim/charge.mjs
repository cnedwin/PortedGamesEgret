// A human controls the duration. AI and recorded turns still provide an exact
// power through FIRE. Use total time so crossing the tap window costs no frame.
export function heldShotPower(heldSeconds, preset = null) {
  const duration = Math.max(0, heldSeconds - (preset === null ? 0 : 0.32));
  return Math.min(100, (preset ?? 6) + 40 * duration);
}
