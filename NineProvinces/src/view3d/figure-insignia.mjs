const BRASS = 0x9b7041,
  HIDE = 0x553629,
  IVORY = 0xccb897,
  DYE = 0xfff6e6,
  INK = 0x22222a,
  GOLD = 0xb49358,
  RED = 0x8a2820,
  EDGE = 0x879292;
export function insignia({ plain: p, coat: c }, kind, y, detail) {
  // Each class has its own silhouette, including above the shoulder line.
  const braced = kind === 'spear-braced',
    mounted = y > 0;
  if (kind === 'bow' || kind === 'bow-loose') {
    const loose = kind === 'bow-loose',
      h = y + (loose ? 0.431 : 0.369),
      z = loose ? 0.212 : 0.145;
    for (const s of [-1, 1]) {
      const elbow = [-0.108 + s * 0.041, h + s * 0.146, z - 0.022],
        end = [-0.108 + s * 0.075, h + s * 0.234, z - 0.104];
      p.limb(BRASS, [-0.108, h, z], elbow, 0.009, 0.008, 4);
      p.limb(HIDE, elbow, end, 0.008, 0.005, 4);
      if (detail) p.limb(IVORY, end, [loose ? 0.045 : -0.108, h, loose ? 0.104 : z - 0.104], 0.001, 0.001, 3);
    }
    p.limb(HIDE, [0.022, y + 0.251, -0.081], [0.117, y + 0.485, -0.098], 0.044, 0.051, 5, true);
    if (detail) p.limb(GOLD, [0.111, y + 0.461, -0.096], [0.119, y + 0.481, -0.098], 0.052, 0.053, 5);
    for (const d of [-1, 1]) p.limb(IVORY, [0.111 + d * 0.021, y + 0.476, -0.097], [0.148 + d * 0.021, y + 0.549, -0.1], 0.007, 0.01, 3, true);
  } else if (kind === 'sword') {
    // The unit's lacquered crest. Apply the same slant and wear to every
    // layer, keeping small details on the opaque, shared character mesh.
    const outer = [
      [-0.105, -0.12],
      [0, -0.158],
      [0.105, -0.12],
      [0.103, 0.109],
      [0, 0.159],
      [-0.103, 0.109]
    ];
    const motif = (u, v, depth) => [-0.124 + 0.89 * u - 0.09 * v, y + 0.308 + 0.9 * v + 0.09 * u, depth + 0.31 * u - 0.105 * v];
    const panel = (scale, depth) => outer.map(([u, v]) => motif(scale * u, scale * v, depth));
    const rim = panel(1, 0.145),
      back = panel(1, 0.124);
    p.face(HIDE, ...back.slice().reverse());
    p.band(INK, back, rim);
    p.face(0x59432f, ...rim);
    c.face(DYE, ...panel(0.955, 0.148));
    p.face(0x302321, ...panel(0.866, 0.151));
    if (detail) {
      p.band([0x543323, 0x6e4627, 0x463021], panel(0.872, 0.152), panel(0.832, 0.154));
      p.face(0x361d1a, ...panel(0.833, 0.154));
    }
    // Worn pairs of hooked cloud scrolls above and below a dark inset.
    for (const d of [-1, 1]) {
      for (const h of [-1, 1]) {
        const line = (points) => points.map(([u, v]) => motif(d * u, h * v, 0.157));
        const inside = line(
          detail
            ? [
                [0.002, 0.113],
                [0.056, 0.087],
                [0.049, 0.061],
                [0.035, 0.071],
                [0.047, 0.078]
              ]
            : [
                [0.001, 0.111],
                [0.046, 0.081],
                [0.03, 0.057]
              ]
        );
        const outside = line(
          detail
            ? [
                [0.002, 0.127],
                [0.074, 0.093],
                [0.052, 0.04],
                [0.024, 0.071],
                [0.044, 0.085]
              ]
            : [
                [0.001, 0.123],
                [0.07, 0.089],
                [0.05, 0.043]
              ]
        );
        const tint = h === 1 ? 0x7d512f : 0x613722;
        p.loft(tint, h * d > 0 ? [inside, outside] : [outside, inside], false, true);
      }
    }
    const centre = motif(0, 0, 0.182),
      inset = panel(0.37, 0.159);
    for (let i = 0; i < 6; i++) p.face(i < 3 ? 0x342b22 : 0x58452f, inset[i], inset[(i + 1) % 6], centre);
    p.limb(0x5a6264, [0.12, y + 0.36, 0.102], [0.171, y + 0.562, 0.233], 0.017, 0.009, 4, true);
    p.limb(0x62452f, [0.089, y + 0.38, 0.139], [0.181, y + 0.366, 0.132], 0.01, 0.01, 4, true);
  } else {
    const angle = braced ? 1.43 : mounted ? 0.76 : 0.19,
      rise = Math.cos(angle),
      reach = Math.sin(angle);
    const point = (t) => [0.12 + t * 0.071, y + (braced ? 0.34 : 0.373) + t * rise, 0.104 + t * reach];
    p.limb(HIDE, point(-0.34), point(0.515), 0.009, 0.006, 4, true);
    p.limb(0x828f92, point(0.483), point(0.605), 0.016, 0.001, 4);
    p.limb(RED, point(0.435), point(0.487), 0.018, 0.013, 4, true);
    if (kind === 'halberd') p.limb(EDGE, point(0.465), [0.244, y + 0.862, 0.232], 0.033, 0.004, 4, true);
    if (detail) p.limb(RED, point(0.46), [0.168, y + 0.359 + 0.33 * rise, 0.064 + 0.44 * reach], 0.01, 0.002, 3);
  }
}
