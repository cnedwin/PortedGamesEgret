// Foot-level sight line stays at 45°. A wider frustum above the player keeps
// the skyline visible without trading away the readable foreground silhouette.
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
export function positionCamera(camera, { x, z, district }, zoom = 1) {
  const river = district === 'river';
  const arch = district === 'huizhou' ? smooth((-z - 2) / 7.5) : 0;
  const bend = river ? smooth((z + 6) / 8) : 0;
  // From the left quay, pivot toward the tower so the sketch has a live reference.
  const study = river ? bend * smooth((-x - .35) / 3.3) : 0;
  const yaw = (river ? 3 + 8.7 * bend - 11 * study : 8 - 6 * arch) * Math.PI / 180;
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  const range = (7.45 + 4.25 * Math.sqrt(arch)) / zoom;
  const tilt = (28.7 + 3.2 * arch) * Math.PI / 180;
  const side = river ? (-.36 * bend + 1.1 * study) / zoom : district === 'huizhou' ? (.90 - .86 * arch) / zoom : 0;
  const cx = x + dx * range + dz * side;
  const cz = z + dz * range - dx * side;
  camera.fov = 64;
  camera.zoom = 1;
  camera.setPosition(cx, range, cz);
  camera.lookAt(cx - dx * range, range * (1 - Math.tan(tilt)), cz - dz * range);
}

// A small cone around each axis keeps a one-thumb walk on the narrow bridge.
// Outside the cone the full analog angle and magnitude are retained.
export function walkAxes(x, y) {
  const d = Math.min(1, Math.hypot(x, y));
  if (!d) return [0,0];
  if (Math.abs(x) < Math.abs(y) * .29) return [0,Math.sign(y)*d];
  if (Math.abs(y) < Math.abs(x) * .21) return [Math.sign(x)*d,0];
  return [x, y];
}

// Egret reports drag totals in the 400 × 860 design space. A short, reversed,
// horizontal or low joystick stroke must never turn into a crossing.
export function inkStroke({ x, y, totalX, totalY }) {
  const startX=x-totalX, startY=y-totalY;
  if(startY<350 || startY>610 || startX<68 || startX>374 || Math.abs(totalX)>-totalY*.83) return 0;
  return clamp(-totalY / 104);
}

// Some Safari pointer sequences report the press coordinates again on lift.
// Keep only the most recent motion. Returning to the start, a pinch or a
// cancellation must not commit an earlier, longer stroke.
export function createDragTrace() {
  let last;
  return event => {
    if (event.phase === 'start' || event.phase === 'move') {
      last = event;
      return event;
    }
    const moved = last;
    last = undefined;
    if (event.phase !== 'end' || !moved || Math.hypot(moved.totalX,moved.totalY) < 8 || event.totalX !== 0 || event.totalY !== 0) return event;
    return { ...moved, phase: 'end' };
  };
}

// A journal portrait is a camera view of the same skinned actor at the quay.
export function positionPortrait(camera, {x,z}, detail=0) {
  const focus = clamp(detail);
  camera.fov = 45 - 2*focus;
  camera.zoom = 1;
  // Set the distant spire beside the hairpin at both phone aspect ratios.
  const radius=3.878-2.338*focus;
  camera.setPosition(x+.1573*radius,1.64+.07*focus,z+.98755*radius);
  camera.lookAt(x,1.065+.559*focus,z);
}
