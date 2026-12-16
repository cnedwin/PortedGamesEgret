// The seven companions wear miniature festival ornaments on one ear.
// Coordinates are ear-local so petals, stems and tassels inherit its spring.
const gold = 0xffaf21,
  honey = 0xffdc51,
  red = 0xf12632,
  jade = 0x008f77;

export function earCharm(key, bead) {
  // Positive angle leans a vertical petal to the left.
  const jewel = (x, y, z, radius, tint, angle = 0) => [bead, [x, y, z], radius, tint, [0, 0, angle]];
  const leaf = (x, y, z, size, tint, angle) => [bead, [x, y, z], [size * 0.44, size, size * 0.29], tint, [0, 0, angle]];
  const parts = [];
  switch (key) {
    case 'peach':
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        parts.push(
          jewel(
            -0.116 - Math.sin(a) * 0.102,
            0.078 + Math.cos(a) * 0.102,
            0.185,
            [0.079, 0.103, 0.051],
            i % 2 ? 0xff7f8e : 0xffb9c5,
            a,
          ),
        );
      }
      parts.push(jewel(-0.116, 0.078, 0.237, 0.071, gold));
      break;
    case 'ocean': // A golden koi with a forked tail.
      parts.push(
        leaf(0.083, 0.135, 0.188, 0.105, red, -0.77),
        leaf(0.092, -0.014, 0.188, 0.093, red, 0.77),
        jewel(-0.102, 0.052, 0.188, [0.155, 0.106, 0.057], gold, 0.06),
        jewel(-0.19, 0.065, 0.231, 0.026, 0x481737),
        jewel(-0.051, 0.022, 0.235, [0.066, 0.035, 0.022], 0xff5f1b, -0.33),
      );
      break;
    case 'mango': // A lucky bottle gourd.
      parts.push(
        leaf(-0.15, 0.196, 0.128, 0.102, jade, 0.62),
        jewel(-0.078, 0.102, 0.167, 0.091, honey),
        jewel(-0.113, 0.032, 0.176, [0.078, 0.044, 0.079], red, 0.35),
        jewel(-0.139, -0.058, 0.176, [0.122, 0.129, 0.118], gold),
      );
      break;
    case 'grape': // A cluster of amethyst beads on a gilt pin.
      parts.push(leaf(-0.204, 0.18, 0.151, 0.114, jade, 0.79), jewel(-0.08, 0.143, 0.169, [0.12, 0.034, 0.045], honey, -0.2));
      for (const [x, y] of [
        [-0.165, 0.034],
        [0.009, 0.019],
        [-0.09, -0.107],
      ])
        parts.push(jewel(x, y, 0.208, 0.093, 0xba6dff));
      break;
    case 'classic': // Ribbed red lantern, gold collars and tassel.
      parts.push(
        jewel(-0.096, 0.174, 0.189, [0.07, 0.044, 0.056], gold),
        jewel(-0.096, 0.052, 0.19, [0.17, 0.133, 0.087], 0xca1628),
        jewel(-0.096, 0.052, 0.222, [0.09, 0.133, 0.087], 0xff4020),
        jewel(-0.096, -0.07, 0.193, [0.071, 0.04, 0.061], gold),
        jewel(-0.096, -0.159, 0.193, [0.035, 0.079, 0.033], red),
      );
      break;
    case 'cherry': // A small skewer of candied hawthorns.
      parts.push(jewel(-0.105, 0.073, 0.174, [0.017, 0.292, 0.017], honey, -0.36));
      for (let i = -1; i <= 1; i++) parts.push(jewel(-0.105 + i * 0.055, 0.073 + i * 0.144, 0.182, 0.092, i ? 0xff282c : gold));
      break;
    case 'mint': // A lotus resting on a jade pad.
      parts.push(jewel(-0.106, -0.048, 0.172, [0.208, 0.045, 0.084], 0x78c616));
      for (let i = -2; i <= 2; i++)
        parts.push(
          leaf(
            -0.106 + i * 0.062,
            0.098 - Math.abs(i) * 0.033,
            0.175 + Math.abs(i) * 0.023,
            0.131,
            i ? 0xff4c83 : 0xffb3d2,
            -0.499 * i,
          ),
        );
      parts.push(jewel(-0.106, -0.012, 0.246, 0.045, honey));
      break;
  }
  return parts;
}
