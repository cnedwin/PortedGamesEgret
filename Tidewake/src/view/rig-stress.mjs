// Local roll about the mast step. A stay is fixed at the rail and paid
// out at the head. Ease in just above deck to keep its lower end in place.
// The same transform follows the running gear *after* the yard is braced.
export function leanRig(points, normals, start, end, height, angle, rest = points) {
  if (!angle) return;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let i = start; i < end; i += 3) {
    const dy = rest[i + 1] - height;
    if (dy <= 0) continue;
    const weight = Math.min(1, dy / 1.25);
    const a = 1 + weight * (c - 1), b = weight * s;
    if (points) {
      const x = points[i];
      points[i] = a * x - b * dy;
      points[i + 1] = height + b * x + a * dy;
    }
    if (normals) {
      const x = normals[i], y = normals[i + 1];
      normals[i] = a * x - b * y;
      normals[i + 1] = b * x + a * y;
    }
  }
}

// Keep a local copy only of the fittings that have moved. The gunports and
// standing rig are separate runs within the existing batched hull geometry.
function saveRun(attribute, from, to) {
  const data = attribute.data.subarray(from, to);
  const rest = data.slice();
  return () => data.set(rest);
}

const level = (value) => Math.ceil((value ?? 0) * 16) / 16;

export function createRigStress(geometry, height, rigStart, ports) {
  const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
  const colors = geometry.getAttribute('color');
  const xyz = positions.data, n = normals.data, dye = colors.data;
  let lastLeft = 0, lastRight = 0, angle = 0, owner, direction;
  let resetMast, resetNormals;

  return (systems, wind) => {
    const rig = level(systems?.rig), left = level(systems?.left), right = level(systems?.right);
    // A dislodged mast falls to leeward and stays there through the tack.
    if (rig && owner !== systems) direction = Math.sin(wind) < 0 ? 1 : -1;
    owner = rig ? systems : null;
    const lean = rig ? direction * rig * 0.22 : 0;
    if (lean === angle && left === lastLeft && right === lastRight) return angle;
    if (lean !== angle) {
      angle = lean;
      resetMast ??= saveRun(positions, rigStart);
      resetNormals ??= saveRun(normals, rigStart);
      resetMast();
      resetNormals();
      leanRig(xyz, n, rigStart, xyz.length, height, angle);
    }
    if (left !== lastLeft || right !== lastRight) {
      for (const port of ports) {
        const { start, barrel, end, x, y, side } = port;
        const wear = side < 0 ? left : right;
        if (wear === (side < 0 ? lastLeft : lastRight)) continue;
        port.resetDye ??= saveRun(colors, start, end);
        port.resetBarrel ??= saveRun(positions, barrel, end);
        port.resetNormals ??= saveRun(normals, barrel, end);
        port.resetDye();
        port.resetBarrel();
        port.resetNormals();
        if (!wear) continue;
        // Powder stains the shutter. The iron barrel drops on its trunnion.
        for (let i = start; i < end; i += 3) {
          dye[i] *= 1 - 0.66 * wear;
          dye[i + 1] *= 1 - 0.85 * wear;
          dye[i + 2] *= 1 - 0.91 * wear;
        }
        const drop = -side * wear * 0.7, c = Math.cos(drop), s = Math.sin(drop);
        for (let i = barrel; i < end; i += 3) {
          const dx = xyz[i] - x, dy = xyz[i + 1] - y;
          xyz[i] = x + c * dx - s * dy;
          xyz[i + 1] = y + s * dx + c * dy;
          const nx = n[i], ny = n[i + 1];
          n[i] = c * nx - s * ny;
          n[i + 1] = s * nx + c * ny;
        }
      }
      colors.touch();
      lastLeft = left;
      lastRight = right;
    }
    positions.touch();
    normals.touch();
    geometry.invalidateBounds();
    return angle;
  };
}
