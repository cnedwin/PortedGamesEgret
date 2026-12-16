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
      p.limb(BRASS, [-0.108, h, z], elbow, 0.013, 0.013, 4);
      p.limb(HIDE, elbow, end, 0.013, 0.007, 4);
      if (detail) p.limb(IVORY, end, [loose ? 0.045 : -0.108, h, loose ? 0.104 : z - 0.104], 0.003, 0.003, 3);
    }
    p.limb(HIDE, [0.022, y + 0.251, -0.081], [0.117, y + 0.485, -0.098], 0.044, 0.051, 5, true);
    if (detail) p.limb(GOLD, [0.111, y + 0.461, -0.096], [0.119, y + 0.481, -0.098], 0.052, 0.053, 5);
    for (const d of [-1, 1]) p.limb(IVORY, [0.111 + d * 0.021, y + 0.476, -0.097], [0.148 + d * 0.021, y + 0.549, -0.1], 0.011, 0.015, 3, true);
  } else if (kind === 'sword') {
    const outer = [
      [-0.23, 0.19],
      [-0.111, 0.145],
      [-0.01, 0.19],
      [-0.012, 0.421],
      [-0.113, 0.488],
      [-0.228, 0.42]
    ];
    const panel = (scale, z) => outer.map(([x, h]) => [-0.12 + (x + 0.12) * scale, y + 0.315 + (h - 0.315) * scale, z + (x + 0.12) * 0.16]);
    const rim = panel(1, 0.15),
      back = panel(1, 0.118);
    p.face(HIDE, ...back.slice().reverse());
    p.band(INK, back, rim);
    p.face(GOLD, ...rim);
    c.face(DYE, ...panel(0.9, 0.155));
    p.face(INK, ...panel(0.69, 0.16));
    const centre = [-0.12, y + 0.316, 0.207];
    const diamond = panel(0.43, 0.166);
    for (let i = 0; i < 6; i++) p.face(i % 2 ? GOLD : BRASS, diamond[i], diamond[(i + 1) % 6], centre);
    p.limb(0xc5d5d4, [0.133, y + 0.349, 0.123], [0.171, y + 0.562, 0.233], 0.017, 0.009, 4, true);
    p.limb(GOLD, [0.089, y + 0.38, 0.139], [0.181, y + 0.366, 0.132], 0.01, 0.01, 4, true);
  } else {
    const angle = braced ? 1.43 : mounted ? 0.76 : 0.19,
      rise = Math.cos(angle),
      reach = Math.sin(angle);
    const point = (t) => [0.134 + t * 0.071, y + (braced ? 0.344 : 0.361) + t * rise, 0.109 + t * reach];
    p.limb(HIDE, point(-0.34), point(0.515), 0.014, 0.01, 4, true);
    p.limb(0xd5d9c6, point(0.483), point(0.605), 0.024, 0.001, 4);
    p.limb(RED, point(0.435), point(0.487), 0.029, 0.021, 4, true);
    if (kind === 'halberd') p.limb(EDGE, point(0.465), [0.244, y + 0.862, 0.232], 0.033, 0.004, 4, true);
    if (detail) p.limb(RED, point(0.46), [0.168, y + 0.359 + 0.33 * rise, 0.064 + 0.44 * reach], 0.017, 0.002, 3);
  }
}
