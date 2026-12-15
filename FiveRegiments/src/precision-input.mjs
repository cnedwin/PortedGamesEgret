// Clockwise in screen space. 'O' and 'T' retain the original simulation's up/down codes.
export const OCTANTS = ['R', 'DR', 'T', 'DL', 'L', 'UL', 'O', 'UR'];
export const ARROWS = { R: '→', DR: '↘', T: '↓', DL: '↙', L: '←', UL: '↖', O: '↑', UR: '↗' };
export const KEYPAD = { Numpad8: 'O', Numpad2: 'T', Numpad4: 'L', Numpad6: 'R', Numpad7: 'UL', Numpad1: 'DL', Numpad9: 'UR', Numpad3: 'DR' };
export const baseLine = direction => direction?.length === 2 ? direction[1] : direction;

const sector = Math.PI / 4;
export function octant(dx, dy, previous) {
  const theta = Math.atan2(dy, dx) / sector;
  // Keep a selected line for another ~5 degrees beyond either 22.5 degree boundary.
  const old = OCTANTS.indexOf(previous);
  if (old !== -1 && Math.abs((theta - old + 12) % 8 - 4) <= 0.61) return previous;
  return OCTANTS[(Math.round(theta) + 8) % 8];
}

// CSS pixels relative to this contact's actual press point, independent of device density.
// Crossing the centre can still change direction. Only releasing inside it withdraws.
export function startAim(x, y) {
  return { x, y, direction: null, canWithdraw: false, withdraw: false };
}

export function updateAim(aim, x, y) {
  const dx = x - aim.x, dy = y - aim.y, radius = Math.hypot(dx, dy);
  if (radius >= 15) aim.direction = octant(dx, dy, aim.direction);
  if (radius >= 33) aim.canWithdraw = true;
  aim.withdraw = aim.canWithdraw && radius <= (aim.withdraw ? 13 : 9);
}
