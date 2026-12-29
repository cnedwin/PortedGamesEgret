// The main topmast parts just above the lookout. Turn the upper section
// around its stump first, then list the entire rig around the mast step.
const level = (value) => Math.ceil((value ?? 0) * 16) / 16;
const severe = (wear) => Math.max(0, (wear - 0.625) / 0.375);
const fold = (lean) => Math.sign(lean) * severe(Math.abs(lean) / 0.22) * 1.05;

export function flagHead(mesh, head, height, lean, joint) {
  if (!lean) return mesh.setPosition(...head);
  const angle = fold(lean);
  const x = -(head[1] - joint) * Math.sin(angle);
  const y = joint - height + (head[1] - joint) * Math.cos(angle);
  mesh.setPosition(x * Math.cos(lean) - y * Math.sin(lean), height + x * Math.sin(lean) + y * Math.cos(lean), head[2]);
}

// Ease in at the foot to keep the shrouds at the rail. Only the mainmast
// station folds. The moving yards and sail cuts already know their own mast.
export function leanRig(points, normals, start, end, height, angle, rest = points, joint = 0, station) {
  if (!angle) return;
  const c = Math.cos(angle), s = Math.sin(angle);
  const bend = joint ? fold(angle) : 0, cb = Math.cos(bend), sb = Math.sin(bend);
  for (let i = start; i < end; i += 3) {
    const dy = rest[i + 1] - height;
    if (dy <= 0) continue;
    const weight = Math.min(1, dy / 1.25);
    const a = 1 + weight * (c - 1), b = weight * s;
    const upper = rest[i + 1] - joint;
    const w = bend && upper > 0 && (station == null || Math.abs(rest[i + 2] - station) < 0.4)
      ? Math.min(1, upper / 0.48) : 0;
    const ca = 1 + w * (cb - 1), sa = w * sb;
    if (points) {
      const x = ca * points[i] - sa * upper;
      const y = dy + sa * points[i] + (ca - 1) * upper;
      points[i] = a * x - b * y;
      points[i + 1] = height + b * x + a * y;
    }
    if (normals) {
      const x = ca * normals[i] - sa * normals[i + 1];
      const y = sa * normals[i] + ca * normals[i + 1];
      normals[i] = a * x - b * y;
      normals[i + 1] = b * x + a * y;
    }
  }
}

// Triangular rope sections have interleaved end rings. Move their centres, keeping
// the original cross-section, with a separate free end on each broken half.
function ring(xyz, i, x, y, z) {
  for (let j = 0; j < 3; j++, i++) {
    const d = (j === 0 ? x : j === 1 ? y : z) - (xyz[i] + xyz[i + 6] + xyz[i + 12]) / 3;
    xyz[i] += d;
    xyz[i + 6] += d;
    xyz[i + 12] += d;
  }
}

function payOut(xyz, { start, foot, side }, lean) {
  const x = (xyz[start] + xyz[start + 6] + xyz[start + 12]) / 3;
  const y = (xyz[start + 1] + xyz[start + 7] + xyz[start + 13]) / 3;
  const z = (xyz[start + 2] + xyz[start + 8] + xyz[start + 14]) / 3;
  const [fx, fy, fz] = foot;
  const snapped = fold(lean) * side > 0;
  for (let j = 1; j < 8; j++) {
    const t = Math.ceil(j / 2) / 4;
    const index = start + 18 * (j >> 1) + 3 * (j & 1);
    if (snapped && j < 4) {
      // The head half hangs from the falling spar.
      ring(xyz, index, x - side * (j === 3 ? 0.18 : 0.36), y - t * (y - fy), z + t * 0.65);
    } else if (snapped) {
      // The foot half spills outboard over its chainplate.
      ring(xyz, index, fx + side * (1 - t) * 0.85, fy - (1 - t) * (y - fy), fz + (1 - t) * 1.4);
    } else {
      ring(xyz, index, x + t * (fx - x), y + t * (fy - y), z + t * (fz - z));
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

// The lower ports and the optional heavy deck mounts share these repairs.
export function batteryStress(geometry, ports) {
  const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
  const colors = geometry.getAttribute('color');
  const xyz = positions.data, n = normals.data, dye = colors.data;
  let lastLeft = 0, lastRight = 0;
  return (systems) => {
    const left = level(systems?.left), right = level(systems?.right);
    if (left === lastLeft && right === lastRight) return;
    for (const port of ports) {
      const { start, barrel, muzzle, end, x, y, z, side, shutter } = port;
      const wear = side < 0 ? left : right;
      if (wear === (side < 0 ? lastLeft : lastRight)) continue;
      port.resetDye ??= saveRun(colors, start, end);
      port.resetBarrel ??= saveRun(positions, start, end);
      port.resetNormals ??= saveRun(normals, barrel, end);
      port.resetDye();
      port.resetBarrel();
      port.resetNormals();
      if (!wear) continue;
      // Powder stains the shutter. Some trunnions give out before others.
      const broken = severe(wear) * (0.77 + 0.23 * Math.cos(3 * z));
      for (let i = start; i < end; i += 3) {
        dye[i] *= 1 - 0.66 * wear;
        dye[i + 1] *= 1 - 0.85 * wear;
        dye[i + 2] *= 1 - 0.91 * wear;
        if (broken && shutter != null && i >= shutter && i < barrel) {
          const lift = Math.max(0, side * (xyz[i] - x));
          xyz[i + 1] -= broken * lift * (xyz[i + 2] < z ? 2.1 : 0.7);
          xyz[i] += side * broken * lift * 0.5;
        }
      }
      const drop = -side * (wear * 0.62 + broken * 0.52), c = Math.cos(drop), s = Math.sin(drop);
      for (let i = barrel; i < end; i += 3) {
        let dx = xyz[i] - x, dy = xyz[i + 1] - y;
        if (i >= muzzle && broken) {
          // A torn lip exposes a bright jagged edge of bare metal.
          const dz = xyz[i + 2] - z;
          if (dy + 0.64 * dz > 0.034) {
            dx *= 1 - 0.47 * broken;
            dy += broken * 0.046;
            dye[i] += 0.56 * broken;
            dye[i + 1] += 0.23 * broken;
            dye[i + 2] += 0.08 * broken;
          }
        }
        xyz[i] = x + c * dx - s * dy;
        xyz[i + 1] = y + s * dx + c * dy;
        const nx = n[i], ny = n[i + 1];
        n[i] = c * nx - s * ny;
        n[i + 1] = s * nx + c * ny;
      }
    }
    colors.touch();
    positions.touch();
    normals.touch();
    geometry.invalidateBounds();
    lastLeft = left;
    lastRight = right;
  };
}

export function createRigStress(geometry, p, rigStart) {
  const positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
  const xyz = positions.data, n = normals.data;
  const guns = batteryStress(geometry, p.ports);
  let angle = 0, owner, direction, resetMast, resetNormals;
  return (systems, wind) => {
    guns(systems);
    const rig = level(systems?.rig);
    // A dislodged mast falls to leeward and stays there through the tack.
    if (rig && owner !== systems) direction = Math.sin(wind) < 0 ? 1 : -1;
    owner = rig ? systems : null;
    const lean = rig ? direction * rig * 0.22 : 0;
    if (lean === angle) return angle;
    angle = lean;
    resetMast ??= saveRun(positions, rigStart);
    resetNormals ??= saveRun(normals, rigStart);
    resetMast();
    resetNormals();
    leanRig(xyz, n, rigStart, xyz.length, p.H, angle, xyz, p.joint, p.mainZ);
    if (angle) for (const stay of p.stays) payOut(xyz, stay, angle);
    positions.touch();
    normals.touch();
    geometry.invalidateBounds();
    return angle;
  };
}
