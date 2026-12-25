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
const inInkArea = (x,y) => y >= 350 && y <= 610 && x >= 68 && x <= 374;
export function inkStroke({ x, y, totalX, totalY }) {
  const startX=x-totalX, startY=y-totalY;
  if(!inInkArea(startX,startY) || Math.abs(totalX)>-totalY*.83) return 0;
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

// Gesture positions are stage units (including the expanded screen margins).
// Only project once per tap, then follow a fixed point as the camera eases.
export function groundPoint(camera, screen, x, y) {
  const origin = [], ray = [];
  camera.updateViewMatrices();
  camera.screenPointToRay(2*x/screen.width-1, 1-2*y/screen.height, origin, ray);
  if (ray[1] >= -.05) return null;
  const distance = -origin[1]/ray[1];
  if (!(distance > 0 && distance < 48)) return null;
  return { x: origin[0]+distance*ray[0], z: origin[2]+distance*ray[2] };
}

// Use the expedition's normal, collision-limited steps. A stroke is owned by
// either the brush or movement from its start until release, never both.
export function createWalkInput() {
  let target = null, dragX = 0, dragY = 0, owner = '';
  function clear() {
    target = null;
    dragX = dragY = 0;
    owner = '';
  }
  return {
    clear,
    get target() { return target; },
    go(point) { clear(); target = point; },
    drag({phase,x,y,totalX,totalY}, canPaint) {
      if (phase === 'start') {
        clear();
        owner = canPaint && inInkArea(x-totalX,y-totalY) ? 'ink' : 'walk';
      }
      const brush = owner === 'ink';
      if (phase === 'end' || phase === 'cancel') clear();
      else if (owner === 'walk') {
        const distance = Math.hypot(totalX,totalY);
        const scale = distance <= 8 ? 0 : Math.min(1,(distance-8)/41)/distance;
        dragX = totalX*scale;
        dragY = totalY*scale;
      }
      return brush;
    },
    axes(state,x,y) {
      if (x || y) { clear(); return walkAxes(x,y); }
      if (!target) return walkAxes(dragX,dragY);
      const dx = target.x-state.x, dz = target.z-state.z;
      const distance = Math.hypot(dx,dz);
      if (distance < .07) { clear(); return [0,0]; }
      // The longest simulated frame covers .405 m. Ease through the last step.
      const reach = Math.max(distance,.43);
      return [dx/reach,dz/reach];
    },
    settle(state) {
      if (target && (!state.moving || state.pace < .01)) clear();
    },
  };
}

// Keep touch devices on the original budget. Extra desktop resolution is
// limited to a 1.35 MP viewport, never dropping below the previous limit.
export function sceneRatio(width, height, finePointer) {
  return finePointer && width && height
    ? Math.max(1.45,Math.min(2,Math.sqrt(1350000/(width*height)))) : 1.45;
}
