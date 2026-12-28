// Keep the fixed logical board independent of the native UI's expanded stage.
// Only presentation geometry is transformed; tile and battle coordinates stay fixed.
export function containBoard(screen, width, height) {
  const scale = Math.min(screen.width / width, screen.height / height);
  const w = width * scale, h = height * scale;
  return { x: screen.x + (screen.width - w) / 2,
    y: screen.y + (screen.height - h) / 2, width: w, height: h, scale };
}

export function boardPoint(board, x, y) {
  return { x: board.x + x * board.scale, y: board.y + y * board.scale };
}

export function designPoint(board, x, y) {
  if (board.clip) {
    const u = (x - board.x) / board.scale, v = (y - board.y) / board.scale, c = board.clip;
    return u < c.x || v < c.y || u > c.x + c.width || v > c.y + c.height ? undefined : { x: u, y: v };
  }
  if (x < board.x || y < board.y || x > board.x + board.width || y > board.y + board.height) return undefined;
  return { x: (x - board.x) / board.scale, y: (y - board.y) / board.scale };
}

// The tactical map keeps the same logical centre across rotations. Expand
// what the lens sees instead of stretching the square-grid projection.
export function battleLens(screen, width, height) {
  const aspect = screen.width / screen.height;
  const designWidth = width * Math.min(1, Math.max(.72, aspect * height / width));
  const scale = Math.min(screen.width / designWidth, screen.height / height);
  const w = screen.width / scale, h = screen.height / scale;
  return {
    x: screen.x + (screen.width - width * scale) * .5,
    y: screen.y + (screen.height - height * scale) * .5, scale,
    width: width * scale, height: height * scale,
    clip: { x: (width - w) * .5, y: (height - h) * .5, width: w, height: h },
  };
}

export function tacticalFocus(state, project, width, height, lens, preferred) {
  const { focus } = state.presentation;
  let [x, y] = project(focus.x, focus.y);
  let zoom = preferred;
  // Portrait framing also needs both sides during enemy and auto turns.
  // Track the selected opponent across movement rather than switching to
  // another neighbour as the actor crosses an equidistant tile.
  const actor = state.turn;
  const w = lens?.width ?? width, h = lens?.height ?? height;
  const narrow = w < width - .01;
  if (actor && (state.canAct || narrow) && !state.presentation.closeUp) {
    const target = !state.canAct && state.target;
    let nearest = Infinity, dx = 0, dy = 0;
    for (const other of state.roles) {
      if (other.side === actor.side || other.dead || other.hp === 0) continue;
      const d = Math.abs(actor.x - other.x) + Math.abs(actor.y - other.y);
      if (d < nearest || other === target) {
        nearest = d;
        const [tx, ty] = project(other.x, other.y);
        dx = tx - x; dy = ty - y;
        if (other === target) break;
      }
    }
    const span = w * (state.canAct ? .56 : .78);
    zoom = Math.max(.78, Math.min(preferred, span / Math.abs(dx), h * .44 / Math.abs(dy)));
    const bias = Math.min(.5, span * .5 / (zoom * Math.abs(dx)), h * .22 / (zoom * Math.abs(dy)));
    x += dx * bias;
    y += dy * bias - Math.min(h * .035 / zoom, 16);
    if (narrow) {
      // A formation can fit even when the duel midpoint puts its last
      // member outside one edge. Pan only as far as that edge requires.
      let left = Infinity, right = -Infinity;
      for (const role of state.roles) {
        if (role.dead || role.hp === 0) continue;
        const [px] = project(role.x, role.y);
        left = Math.min(left, px);
        right = Math.max(right, px);
      }
      const half = w * .45 / zoom;
      if (right - left <= 2 * half) {
        const offset = Math.max(right - half, Math.min(x, left + half)) - x;
        const spare = Math.max(0, w * .39 / zoom - Math.abs(dx) / 2);
        x += Math.max(-spare, Math.min(offset, spare));
      }
    }
  }
  return { x, y, zoom };
}
