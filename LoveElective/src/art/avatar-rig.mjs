// All authored points use a centred 340 × 680 reference box. The source
// image is fitted proportionally. Capture the actual planted foot rather
// than stretching every illustration to a common body template.
export const RIG_W = 340, RIG_H = 680;
export const rigs = {
  'hero-hoodie': {
    top: 14, floor: 674, eyes: [184, 58, 26, -15], neck: [186, 104], waist: [192, 272],
    arms: [[127, 154, 111, 233, 116, 318], [248, 150, 264, 234, 272, 321]],
    legs: [[175, 332, 148, 461, 124, 594], [231, 332, 216, 461, 192, 589]],
    hem: 355, torso: [126, 115, 252, 311], hands: [.42, .49],
  },
  'qingge-casual': {
    top: 27, floor: 669, eyes: [167, 77, 26, -22], neck: [180, 115], waist: [207, 237],
    arms: [[148, 151, 149, 235, 137, 316], [223, 154, 246, 239, 269, 317]],
    legs: [[178, 308, 147, 450, 132, 596], [220, 308, 192, 450, 177, 597]],
    hem: 595, torso: [154, 126, 239, 237], hands: [.48, .62],
  },
  'linxia-casual': {
    top: 14, floor: 671, eyes: [175, 72, 25, 9], neck: [160, 116], waist: [186, 266],
    arms: [[117, 165, 104, 239, 91, 324], [205, 162, 224, 240, 244, 321]],
    legs: [[147, 321, 111, 453, 76, 612], [198, 321, 187, 455, 161, 608]],
    hem: 343, torso: [128, 134, 216, 300], hands: [.89, 1],
  },
  'wanqing-casual': {
    top: 32, floor: 673, eyes: [156, 78, 27, -20], neck: [157, 121], waist: [188, 247],
    arms: [[126, 154, 114, 245, 101, 333], [201, 161, 225, 244, 244, 337]],
    legs: [[154, 315, 160, 450, 90, 611], [203, 315, 188, 450, 162, 625]],
    hem: 345, torso: [128, 138, 220, 322], hands: [.82, .93],
  },
  'xinglan-casual': {
    top: 12, floor: 671, eyes: [192, 67, 30, -26], neck: [215, 115], waist: [219, 276],
    arms: [[173, 150, 148, 231, 128, 318], [264, 151, 278, 231, 293, 323]],
    legs: [[189, 320, 209, 454, 158, 579], [241, 320, 230, 459, 213, 578]],
    hem: 362, torso: [166, 128, 276, 299], hands: [.89, .81],
  },
  'zhiwei-casual': {
    top: 21, floor: 670, eyes: [181, 75, 27, 20], neck: [170, 116], waist: [199, 251],
    arms: [[116, 158, 109, 242, 98, 322], [224, 157, 244, 236, 258, 319]],
    legs: [[166, 311, 184, 445, 122, 595], [207, 312, 203, 445, 178, 602]],
    hem: 350, torso: [120, 140, 237, 315], hands: [.91, .87],
  },
  'tangmi-casual': {
    top: 16, floor: 670, eyes: [174, 74, 30, 0], neck: [163, 119], waist: [194, 230],
    arms: [[126, 152, 107, 234, 73, 304], [205, 153, 227, 229, 262, 305]],
    legs: [[162, 304, 146, 444, 83, 604], [210, 304, 182, 446, 163, 608]],
    hem: 449, torso: [140, 132, 228, 230], hands: [.43, .74],
  },
  'bailu-casual': {
    top: 21, floor: 671, eyes: [158, 67, 28, 23], neck: [141, 112], waist: [169, 238],
    arms: [[105, 149, 98, 233, 92, 331], [197, 149, 216, 234, 236, 330]],
    legs: [[138, 310, 127, 451, 105, 595], [187, 308, 174, 451, 158, 595]],
    hem: 588, torso: [108, 124, 203, 235], hands: [.48, .77],
  },
  'hero-blazer': {
    top: 15, floor: 670, eyes: [190, 58, 26, -16], neck: [194, 106], waist: [212, 269],
    arms: [[134, 151, 124, 245, 137, 338], [260, 151, 267, 243, 282, 334]],
    legs: [[180, 324, 161, 455, 137, 624], [242, 323, 224, 456, 199, 624]],
    hem: 352, torso: [143, 119, 264, 344], hands: [.45, .52],
  },
  'linxia-date': {
    top: 15, floor: 669, eyes: [182, 79, 27, 2], neck: [166, 125], waist: [185, 228],
    arms: [[128, 153, 114, 238, 88, 322], [215, 159, 226, 236, 250, 321]],
    legs: [[156, 309, 122, 443, 88, 614], [205, 310, 189, 443, 175, 614]],
    hem: 527, torso: [134, 142, 225, 231], hands: [.61, .65],
  },
  'wanqing-date': {
    top: 21, floor: 669, eyes: [144, 86, 28, -30], neck: [158, 127], waist: [197, 224],
    arms: [[125, 156, 114, 235, 99, 337], [211, 161, 223, 243, 253, 322]],
    legs: [[149, 311, 119, 444, 92, 613], [192, 310, 180, 444, 164, 611]],
    hem: 553, torso: [126, 133, 227, 305], hands: [.42, .78],
  },
  'xinglan-date': {
    top: 30, floor: 670, eyes: [113, 75, 28, -29], neck: [135, 112], waist: [158, 250],
    arms: [[85, 156, 68, 242, 66, 336], [191, 154, 206, 238, 229, 334]],
    legs: [[133, 318, 145, 449, 100, 595], [179, 318, 167, 448, 155, 600]],
    hem: 380, torso: [91, 127, 204, 273], hands: [.37, .42],
  },
  'zhiwei-date': {
    top: 18, floor: 668, eyes: [213, 74, 28, 18], neck: [197, 114], waist: [218, 234],
    arms: [[159, 154, 154, 235, 137, 321], [242, 153, 264, 231, 293, 316]],
    legs: [[193, 309, 187, 454, 137, 598], [239, 309, 226, 455, 214, 614]],
    hem: 448, torso: [159, 133, 253, 236], hands: [.85, .72],
  },
  'tangmi-date': {
    top: 10, floor: 675, eyes: [185, 67, 29, -10], neck: [176, 113], waist: [205, 223],
    arms: [[138, 150, 138, 222, 111, 318], [230, 151, 241, 228, 265, 318]],
    legs: [[164, 307, 150, 445, 131, 623], [208, 307, 194, 447, 184, 615]],
    hem: 639, torso: [144, 128, 249, 243], hands: [.84, .71],
  },
  'bailu-date': {
    top: 17, floor: 674, eyes: [182, 69, 26, 25], neck: [162, 111], waist: [188, 226],
    arms: [[124, 148, 121, 239, 100, 323], [208, 153, 230, 234, 258, 322]],
    legs: [[150, 308, 132, 450, 107, 623], [199, 306, 187, 450, 173, 619]],
    hem: 625, torso: [132, 135, 222, 235], hands: [.86, .86],
  },
  'bailu-lounge': {
    top: 17, floor: 671, eyes: [171, 70, 27, 23], neck: [147, 113], waist: [177, 235],
    arms: [[117, 151, 111, 237, 108, 316], [202, 150, 223, 237, 233, 320]],
    legs: [[142, 308, 125, 449, 118, 620], [192, 309, 186, 447, 173, 621]],
    hem: 620, torso: [119, 127, 218, 258], hands: [.34, .42],
  },
  'hero-pool': {
    top: 6, floor: 671, eyes: [190, 54, 29, -12], neck: [192, 101], waist: [190, 263],
    arms: [[128, 147, 121, 236, 116, 331], [265, 145, 278, 236, 245, 305]],
    legs: [[161, 329, 149, 456, 131, 617], [220, 328, 214, 456, 195, 614]],
    hem: 426, torso: [137, 113, 251, 302], hands: [1, .12],
  },
  'hero-pajama': {
    top: 6, floor: 671, eyes: [166, 54, 29, -12], neck: [169, 101], waist: [164, 266],
    arms: [[105, 147, 95, 236, 97, 331], [237, 145, 262, 231, 223, 304]],
    legs: [[139, 329, 124, 456, 109, 617], [200, 328, 192, 456, 181, 615]],
    hem: 350, torso: [112, 113, 233, 335], hands: [.95, .12],
  },
  'hero-lounge': {
    top: 6, floor: 671, eyes: [157, 54, 29, -12], neck: [161, 101], waist: [158, 263],
    arms: [[93, 147, 81, 236, 91, 331], [227, 145, 248, 231, 213, 300]],
    legs: [[130, 329, 116, 456, 104, 619], [190, 328, 182, 456, 167, 618]],
    hem: 618, torso: [108, 112, 221, 287], hands: [.76, .1],
  },
  'hero-sport': {
    top: 6, floor: 671, eyes: [139, 54, 29, -12], neck: [144, 101], waist: [142, 262],
    arms: [[80, 147, 72, 236, 68, 331], [216, 145, 231, 236, 195, 304]],
    legs: [[115, 329, 103, 456, 86, 602], [173, 328, 167, 456, 156, 601]],
    hem: 441, torso: [89, 113, 203, 326], hands: [1, .12],
  },
  'hero-tailored': {
    top: 1, floor: 667, eyes: [169, 50, 29, -12], neck: [170, 98], waist: [164, 258],
    arms: [[107, 143, 95, 232, 90, 326], [238, 144, 249, 232, 218, 309]],
    legs: [[136, 327, 124, 460, 113, 620], [197, 326, 189, 461, 173, 614]],
    hem: 361, torso: [106, 114, 230, 316], hands: [1, .16],
  },
  'qingge-festival': {
    top: 87, floor: 588, eyes: [155, 128, 20, -15], neck: [170, 160], waist: [174, 249],
    arms: [[126, 183, 133, 236, 139, 179], [212, 192, 217, 261, 185, 264]],
    legs: [[148, 308, 155, 428, 116, 556], [188, 306, 179, 430, 171, 552]],
    hem: 571, torso: [129, 170, 216, 308], hands: [.12, .13],
  },
  'tangmi-pajama': {
    top: 87, floor: 592, eyes: [169, 133, 22, -21], neck: [171, 163], waist: [177, 261],
    arms: [[136, 185, 112, 248, 82, 309], [206, 189, 216, 264, 235, 334]],
    legs: [[144, 310, 164, 408, 125, 523], [188, 311, 179, 417, 165, 550]],
    hem: 334, torso: [130, 174, 208, 306], hands: [1, 1],
  },
  'linxia-pool': {
    top: 88, floor: 590, eyes: [190, 135, 21, 15], neck: [177, 172], waist: [182, 262],
    arms: [[141, 202, 106, 253, 135, 288], [212, 205, 222, 266, 244, 334]],
    legs: [[154, 322, 135, 427, 110, 542], [198, 323, 191, 423, 179, 540]],
    hem: 342, torso: [141, 184, 218, 302], hands: [.19, 1],
  },
  hero: {
    top: 4, floor: 674, eyes: [171, 50, 29, -10], neck: [170, 97], waist: [164, 258],
    arms: [[108, 143, 95, 237, 91, 326], [238, 144, 255, 232, 218, 309]],
    legs: [[136, 327, 124, 460, 113, 626], [197, 326, 189, 461, 173, 620]],
    hem: 361, torso: [106, 114, 230, 316], hands: [1, .17],
  },
  qingge: {
    top: 88, floor: 592, eyes: [155, 128, 20, -15], neck: [170, 160], waist: [174, 252],
    arms: [[126, 183, 133, 236, 139, 179], [212, 192, 217, 261, 185, 264]],
    legs: [[148, 308, 155, 428, 116, 556], [188, 306, 179, 430, 171, 552]],
    hem: 362, torso: [129, 170, 216, 308], hands: [.12, .13],
  },
  linxia: {
    top: 88, floor: 593, eyes: [190, 136, 21, 15], neck: [177, 172], waist: [182, 262],
    arms: [[141, 202, 106, 253, 135, 288], [212, 205, 222, 266, 244, 334]],
    legs: [[154, 322, 135, 427, 110, 542], [198, 323, 191, 423, 179, 540]],
    hem: 354, torso: [141, 184, 218, 302], hands: [.19, 1],
  },
  wanqing: {
    top: 86, floor: 594, eyes: [161, 138, 21, -25], neck: [177, 169], waist: [171, 269],
    arms: [[143, 192, 121, 267, 108, 338], [211, 193, 215, 260, 236, 288]],
    legs: [[145, 317, 134, 439, 116, 544], [192, 318, 185, 441, 174, 545]],
    hem: 491, torso: [132, 177, 211, 273], hands: [.55, .86],
  },
  xinglan: {
    top: 88, floor: 591, eyes: [154, 129, 22, -22], neck: [170, 163], waist: [165, 279],
    arms: [[133, 187, 102, 236, 116, 193], [211, 190, 223, 264, 192, 305]],
    legs: [[131, 325, 132, 430, 137, 535], [182, 327, 193, 430, 176, 527]],
    hem: 358, torso: [119, 170, 207, 310], hands: [.1, .16],
  },
  zhiwei: {
    top: 88, floor: 591, eyes: [159, 136, 22, -12], neck: [168, 165], waist: [159, 266],
    arms: [[125, 188, 110, 240, 127, 172], [209, 185, 216, 261, 216, 341]],
    legs: [[134, 326, 149, 424, 151, 547], [183, 327, 184, 428, 193, 529]],
    hem: 367, torso: [119, 173, 208, 317], hands: [.1, .82],
  },
  tangmi: {
    top: 87, floor: 592, eyes: [170, 133, 22, -21], neck: [171, 163], waist: [177, 261],
    arms: [[136, 185, 112, 248, 82, 309], [206, 189, 216, 264, 235, 334]],
    legs: [[144, 310, 164, 408, 125, 523], [188, 311, 179, 417, 165, 550]],
    hem: 359, torso: [130, 174, 208, 301], hands: [1, 1],
  },
  bailu: {
    top: 4, floor: 675, eyes: [173, 53, 28, -19], neck: [176, 106], waist: [189, 238],
    arms: [[127, 136, 123, 227, 181, 191], [227, 146, 238, 243, 268, 330]],
    legs: [[149, 314, 130, 460, 101, 623], [212, 312, 191, 464, 164, 640]],
    hem: 582, torso: [123, 116, 232, 238], hands: [.2, 1],
  },
};

// Inner sleeve contours where a hanging hand passes in front of the hip.
// Free wrists and the cloth underneath must not pull the same vertices.
// Each entry holds the arm side, three points on the gap, and fingertips.
const cuffs = new Map();
const cuff = (names, side, contour, tip) => {
  for (const name of names) cuffs.set(rigs[name], { side, contour, tip });
};
cuff(['hero-pool'], 0, [141, 220, 133, 307, 138, 383], [130, 382]);
cuff(['hero-pajama'], 0, [115, 220, 111, 307, 119, 383], [113, 382]);
cuff(['hero-lounge'], 0, [115, 220, 105, 307, 112, 383], [106, 382]);
cuff(['hero-sport'], 0, [93, 220, 79, 307, 90, 383], [82, 382]);
cuff(['hero', 'hero-tailored'], 0, [113, 219, 106, 309, 118, 373], [99, 373]);
cuff(['linxia', 'linxia-pool'], 1, [209, 242, 222, 307, 222, 371], [241, 375]);
cuff(['tangmi', 'tangmi-pajama'], 1, [210, 235, 217, 301, 216, 366], [244, 366]);
cuff(['wanqing'], 1, [206, 233, 220, 274, 241, 309], [262, 310]);
cuff(['zhiwei'], 1, [198, 252, 203, 316, 203, 369], [216, 367]);
cuff(['bailu'], 1, [230, 222, 246, 287, 248, 365], [271, 364]);

cuff(['hero-hoodie'], 1, [251, 236, 254, 314, 250, 374], [263, 376]);
cuff(['qingge-casual'], 1, [234, 226, 255, 303, 258, 369], [273, 367]);
cuff(['linxia-casual'], 1, [212, 227, 222, 301, 218, 372], [245, 373]);
cuff(['wanqing-casual'], 1, [214, 225, 227, 304, 219, 375], [241, 375]);
cuff(['xinglan-casual'], 0, [159, 216, 146, 294, 135, 372], [121, 372]);
cuff(['zhiwei-casual'], 0, [119, 234, 117, 302, 118, 377], [99, 377]);
cuff(['tangmi-casual'], 1, [211, 213, 237, 288, 257, 360], [272, 356]);
cuff(['bailu-casual'], 1, [202, 221, 221, 306, 229, 375], [245, 376]);
cuff(['hero-blazer'], 1, [255, 231, 263, 320, 256, 387], [270, 389]);
cuff(['linxia-date'], 1, [213, 222, 230, 296, 235, 378], [253, 380]);
cuff(['wanqing-date'], 1, [220, 238, 237, 319, 240, 374], [262, 373]);
cuff(['xinglan-date'], 1, [192, 215, 207, 301, 211, 385], [223, 387]);
cuff(['zhiwei-date'], 0, [177, 230, 164, 315, 152, 371], [136, 373]);
cuff(['tangmi-date'], 0, [159, 230, 135, 305, 124, 372], [106, 372]);
cuff(['bailu-date'], 1, [218, 234, 234, 298, 250, 374], [266, 370]);
cuff(['bailu-lounge'], 1, [207, 220, 224, 302, 224, 372], [245, 371]);

const round = n => Math.round(n * 10000) / 10000;
const clamp = t => Math.max(0, Math.min(1, t));
const blend = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const interpolate = (a, b, t) => a + t * (b - a);
const along = ([x, y, x2, y2, x3, y3], py) => py <= y2
  ? interpolate(x, x2, clamp((py - y) / (y2 - y)))
  : interpolate(x2, x3, clamp((py - y2) / (y3 - y2)));

function bonesFor(rig) {
  const { neck: [nx, ny], waist: [wx, wy], arms, legs } = rig;
  const bones = [], joints = {};
  const add = (name, parent, x, y) => {
    const p = joints[parent];
    joints[name] = { x, y, index: bones.length };
    bones.push({ name, ...(p ? { parent, x: x - p.x, y: p.y - y } : {}) });
  };
  add('root', null, wx, rig.floor);
  add('hips', 'root', Math.round((legs[0][0] + legs[1][0]) / 2), legs[0][1]);
  add('spine', 'hips', wx, wy);
  add('chest', 'spine', Math.round((nx + wx) / 2), Math.round((ny + wy) / 2));
  add('head', 'chest', nx, ny);
  const [eyeX, eyeY] = rig.eyes;
  add('ribbon', 'head', eyeX, eyeY);
  add('pendant', 'chest', nx, ny + 12);
  add('sash', 'chest', nx, ny + 7);
  add('satchel', 'chest', nx, ny + 22);
  add('cape', 'chest', nx, ny + 6);
  for (const side of [0, 1]) {
    const [sx, sy, ex, ey, hx, hy] = arms[side];
    const [px, py, kx, ky, ax, ay] = legs[side];
    add('arm' + side, 'chest', sx, sy);
    add('forearm' + side, 'arm' + side, ex, ey);
    add('hand' + side, 'forearm' + side, hx, hy);
    add('thigh' + side, 'hips', px, py);
    add('shin' + side, 'thigh' + side, kx, ky);
    add('shoe' + side, 'shin' + side, ax, ay);
    add('hem' + side, 'hips', px, py);
    add('hair' + side, 'head', eyeX + (side ? 1 : -1) * rig.eyes[2], eyeY + 15);
    add('pleat' + side, 'hem' + side, px, Math.max(py, (rig.hem+py)/2));
  }
  return { bones, joints };
}

// From shoulder to elbow or elbow to wrist. A folded forearm can point up
// or cross the torso, so select by distance along the actual painted limb.
function segment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return { t, distance: Math.hypot(x - ax - t * dx, y - ay - t * dy) };
}

const legSeam = (rig, y) => (along(rig.legs[0], y) + along(rig.legs[1], y)) / 2;

function weights(rig, x, y) {
  const { waist: [wx, wy], neck: [, ny], arms, legs } = rig;
  const scale = (rig.floor - rig.top) / 500;
  const edge = (a, b) => blend(a - b * scale, a + b * scale, y);
  const weights = [];
  const add = (name, amount) => { if (amount > .0001) weights.push([name, amount]); };

  const head = 1 - edge(ny, 15);
  add('head', head);
  let rest = 1 - head;
  const side = x < wx ? 0 : 1;
  const [sx, sy, ex, ey, hx, hy] = arms[side];
  if (rest && y >= sy - 26 * scale && y < Math.max(hy, ey) + 77 * scale) {
    const upper = segment(x, y, sx, sy, ex, ey);
    const fore = segment(x, y, ex, ey, hx, hy);
    const cuff = cuffs.get(rig);
    const tip = cuff?.side === side ? cuff.tip : null;
    const hand = tip ? segment(x, y, hx, hy, ...tip).distance : Infinity;
    const dist = Math.min(upper.distance, fore.distance, hand);
    let coverage = 1 - blend(13 * scale, 57 * scale, dist);
    if (tip) {
      const margin = (side ? 1 : -1) * (x - along(cuff.contour, y));
      const inside = 1 - blend(-5 * scale, 14 * scale, margin);
      coverage *= 1 - edge(cuff.contour[1], 25) * inside;
    }
    const amount = rest * coverage * edge(sy, 21) * (1 - edge(Math.max(hy, ey) + 60 * scale, 17));
    const elbow = blend(-9 * scale, 9 * scale, upper.distance - fore.distance);
    // Keep a hand touching the cheek or holding a book close to its anchor.
    const wrist = blend(.68, .99, fore.t);
    add('arm' + side, amount * (1 - elbow));
    add('forearm' + side, amount * elbow * (1 - wrist));
    add('hand' + side, amount * elbow * wrist);
    rest -= amount;
  }

  // The two leg slots share seam weights down to the shoes. Clothing hanging
  // below the hips follows the pelvic sway before blending into each knee.
  const hipY = (legs[0][1] + legs[1][1]) / 2;
  const lower = edge(hipY, 39) * rest;
  const skirt = rig.hem > hipY + 28 ? 1 - edge(rig.hem, 24) : 0;
  const seam = legSeam(rig, y);
  const split = blend(seam - 18 * scale, seam + 18 * scale, x);
  for (const i of [0, 1]) {
    const amount = lower * (i === 0 ? 1 - split : split);
    const leg = amount * (1 - skirt);
    const knee = edge(legs[i][3], 26), ankle = edge(legs[i][5], 16);
    add('hem' + i, amount * skirt);
    add('thigh' + i, leg * (1 - knee));
    add('shin' + i, leg * knee * (1 - ankle));
    add('shoe' + i, leg * knee * ankle);
  }
  const upper = rest - lower;
  const spine = edge(wy, 38);
  const chest = edge((ny + wy) / 2 + 12, 30);
  add('hips', upper * spine);
  add('spine', upper * (1 - spine) * chest);
  add('chest', upper * (1 - spine) * (1 - chest));

  // Four influences keep even the cloth transition rows palette-compatible.
  return weights.length > 4 ? weights.sort((a, b) => b[1] - a[1]).slice(0, 4) : weights;
}

// Bind the top of each loose attachment to its socket. Only the free
// span trails the motion. The contact edge of each cut retains body weights.
function partWeights(rig,layer,x,y) {
  const bind=layer.binding;
  if (bind==='head' || bind==='ribbon') return [[bind,1]];
  const basis=weights(rig,x,y);
  if (!bind || bind==='original' || bind==='torso') return basis;
  const [nx,ny]=rig.neck;
  const [wx,wy]=rig.waist;
  if (bind==='satchel' || bind==='pendant' || bind==='sash' || bind==='cape') {
    const tip=bind==='satchel' ? wy+34 : ny+62;
    const k=blend(ny+5,tip,y);
    if (!k) return [['chest',1]];
    if (k===1) return [[bind,1]];
    return [['chest',1-k],[bind,k]];
  }
  const skirt=bind==='skirt';
  const side=x<wx?0:1;
  const joint=skirt?'pleat'+side:bind;
  const amount=skirt ? .34*blend(.03,.62,(y-layer.y)/layer.h)*blend(0,.23,(layer.y+layer.h-y)/layer.h)*blend(22,77,Math.abs(x-wx)) :
    .53*blend(ny,ny+93,y)*blend(40,96,Math.abs(x-nx));
  if (amount < .0001) return basis;
  const parts=basis.map(([name,v])=>[name,v*(1-amount)]);
  return [...parts,[joint,amount]].sort((a,b)=>b[1]-a[1]).slice(0,4);
}

function mesh(rig, joints, layer) {
  const uvs = [], triangles = [], vertices = [];
  const { x, y, w, h, legSide } = layer;
  // Rigid clips follow one joint. Spend mesh vertices on articulating
  // shoulders and knees, not on the transparent borders of small trims.
  const spacing = (!layer.binding || layer.binding==='skirt') ? 14 : ['head','ribbon'].includes(layer.binding) ? 48 : 23;
  const half = Math.max(1, Math.round(w / (2*spacing)));
  const cols = legSide == null ? half * 2 : half;
  const rows = Math.max(1, Math.round(h / spacing));
  for (let row = 0; row <= rows; row++) {
    const py = y + h * row / rows;
    // The waist and the split leg layers must meet at the same vertices,
    // including when the ankle targets pull in opposite directions.
    const seam = legSeam(rig, py) - x;
    const center = layer.name === 'lids' || (layer.binding && layer.binding!=='skirt') || seam <= 0 || seam >= w ? w / 2 : seam;
    for (let col = 0; col <= cols; col++) {
      const j = (legSide === 1 ? half : 0) + col;
      const dx = j <= half ? center * j / half : center + (w - center) * (j - half) / half;
      const px = x + dx;
      const parts = partWeights(rig,layer,px,py);
      const total = parts.reduce((sum, [, amount]) => sum + amount, 0);
      vertices.push(parts.length);
      for (const [name, amount] of parts) {
        const joint = joints[name];
        vertices.push(joint.index, px - joint.x, joint.y - py, amount / total);
      }
      uvs.push(dx / w, row / rows);
      if (row < rows && col < cols) {
        const i = row * (cols + 1) + col;
        triangles.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2);
      }
    }
  }
  return { type: 'mesh', path: layer.name, width: w, height: h, uvs, triangles, vertices };
}

// Keyframe the projected stride at bind time. A planted foot keeps a fixed
// world-space target while the pelvis rises and shifts over the other knee.
function stepLeg(leg, sway, rise, stride, lift, pitch) {
  const [hx, hy, kx, ky, ax, ay] = leg;
  const kneeX = .38 * sway + .62 * stride + .53 * lift;
  const kneeY = .46 * rise + .38 * lift;
  const angle = (dx, dy, moveX, moveY) =>
    Math.atan2(dx * moveY - dy * moveX, dx * (dx + moveX) + dy * (dy + moveY));
  const thigh = angle(kx - hx, hy - ky, kneeX - sway, kneeY - rise);
  const shin = angle(ax - kx, ky - ay, stride - kneeX, lift - kneeY);
  const degrees = 180 / Math.PI;
  // Solve each child offset in its parent's rotated coordinates. Avoid
  // non-uniform scaling, which would also squash shoes and their decoration.
  function child(dx, dy, x, y, parent, rotate) {
    const c = Math.cos(parent), s = Math.sin(parent);
    return {
      translatex: c * (dx + x) + s * (dy + y) - dx,
      translatey: c * (dy + y) - s * (dx + x) - dy,
      rotate: rotate - parent * degrees,
    };
  }
  return [
    { rotate: thigh * degrees },
    child(kx - hx, hy - ky, kneeX - sway, kneeY - rise, thigh, shin * degrees),
    child(ax - kx, ky - ay, stride - kneeX, lift - kneeY, shin, pitch),
  ];
}

// Keep foot timing common to the campus walking speed. The upper body
// leads a greeting at a different beat for each person, then cloth settles.
// [bow, wrist beats, wrist lift, inclination, flyaway, response delay]
const phrasing = {
  hero:    [1.08, 1.7, .67, .82, .51, .36],
  qingge:  [1.19, 1.4, .45, .88, .91, .69],
  linxia:  [1.00, 2.9, 1.1, 1.07, 1.3, .81],
  wanqing: [1.12, 1.9, .68, 1.08, 1.1, .66],
  xinglan: [.94, 2.2, .84, 1.21, .76, .49],
  zhiwei:  [1.17, 1.6, .58, .93, .9, .55],
  tangmi:  [.96, 3.6, 1.14, 1.16, 1.04, .51],
  bailu:   [1.21, 1.2, .4, 1, 1.17, .86],
};
const phrases = new Map(Object.entries(rigs).map(([id, rig]) => [rig, phrasing[id.split('-')[0]]]));
const durations = { idle: 4.1, walk: .84, pose: 1.92, greet: 1.68 };
function movement(rig, mode) {
  const walk = mode === 'walk', greet = mode === 'greet', pose = mode === 'pose';
  const seconds = durations[mode], count = walk ? 24 : 36;
  const [bow, beats, liftHand, lean, locks, lagTime] = phrases.get(rig) ?? phrasing.hero;
  const scale = (rig.floor - rig.top) / 500;
  const lead = rig.hands[0] > rig.hands[1] ? 0 : 1;
  const bones = {};
  for (let frame = 0; frame <= count; frame++) {
    const t = frame / count, phase = 2 * Math.PI * t;
    const write = (bone, values) => {
      const channels = bones[bone] ??= {};
      for (const [channel, value] of Object.entries(values)) {
        (channels[channel] ??= []).push({ time: round(t * seconds), value: round(value) });
      }
    };
    const ease = (start, end, out, stop) => blend(start, end, t) * (1 - blend(out, stop, t));
    const breath = mode === 'idle' ? Math.sin(phase) : 0;
    const turn = pose ? ease(.04, .36, .64, .98) : 0;
    const nod = greet ? bow * (ease(.05, .26, .28, .46) - .28 * ease(.35, .5, .65, .94)) : 0;
    const greeting = greet ? ease(.06, .31, .65, .96) : 0;
    const wave = liftHand * greeting * Math.sin((phase - 1.8) * beats);
    const glance = mode === 'idle' ? ease(.17, .3, .4, .62) : 0;
    const settle = pose || greet ? Math.sin(phase * 3 - lagTime) * ease(.57, .71, .88, 1) : 0;
    const sway = scale * (walk ? 3.2 * Math.sin(phase) : lean * (1.05 * breath + 4.5 * turn - 2 * greeting));
    const rise = scale * (walk ? -1.1 * Math.cos(phase * 2) : .3 * breath + .65 * turn - 1.15 * nod);
    write('hips', { translatex: sway, translatey: rise });
    write('spine', { rotate: walk ? .8 * Math.sin(phase) : .34 * breath + 2.75 * turn - .95 * nod });
    write('chest', {
      rotate: walk ? -.97 * Math.sin(phase - .42) : lean * (-.45 * breath - 1.4 * turn + 1.35 * greeting) + .22 * settle,
      translatey: scale * (walk ? -.69 * Math.cos(2 * phase - .48) : 1.45 * breath + turn - 1.9 * nod),
    });
    write('head', {
      rotate: walk ? .85 * Math.sin(phase - .4) : lean * (.95 * breath - 5.4 * turn + (lead ? -.78 : .78) * glance) + 3.9 * nod - 2 * greeting,
      translatey: scale * (walk ? .3 * Math.cos(2 * phase) : -.4 * breath + .7 * turn - 3.2 * nod),
    });

    const drift = delay => walk ? Math.sin(phase - delay) :
      mode === 'idle' ? .32 * Math.sin(phase - delay) + .16 * glance :
        turn * Math.sin(phase - delay) + greeting * Math.sin(phase * 2 - delay) + .28 * settle;
    write('ribbon', { rotate: 2.8*drift(.72) });
    write('sash', { rotate: 2.5*drift(.91) });
    write('pendant', { rotate: 2.1*drift(.52) });
    write('satchel', { rotate: 1.45*drift(.48), translatey: walk ? Math.cos(phase*2-.7)*1.2 : 0 });
    write('cape', { rotate: 1.15*drift(.7) });
    for (const i of [0, 1]) {
      const side = i ? 1 : -1;
      const follow = drift(lagTime + .17 * i);
      write('hair' + i, {
        rotate: locks * (1.35 * follow + .36 * side * nod),
        translatex: locks * side * drift(lagTime * .42),
        translatey: .9 * locks * (walk ? Math.cos(2 * phase - lagTime) : nod - .6 * settle),
      });
      write('pleat'+i, { rotate: 1.98*drift(1.1+.1*i), translatex: side*1.6*drift(.67) });
      const free = rig.hands[i] * (i === 0 && rig.hands[1] < .18 ? .38 : rig.hem > 410 ? .49 : .71);
      const hand = i === lead ? greeting * liftHand : 0, flick = i === lead ? wave : 0;
      const step = phase + i * Math.PI;
      const swing = walk ? Math.cos(step) : 0;
      // Hands in pockets, or against the face, travel with the torso.
      // A greeting starts with a nod, followed by the free wrist.
      write('arm' + i, { rotate: free * (.55 * breath + swing * 1.7 + side * (turn * 1.65 + 2.1 * hand)) });
      write('forearm' + i, { rotate: free * (.65 * breath + swing * 1.4 + side * (turn * 1.9 + 4 * hand + 1.8 * flick)) });
      write('hand' + i, { rotate: free * (.55 * breath - swing * .97 + side * (turn * 2.6 + 3 * hand + 8 * flick)) });
      const lift = walk ? scale * 10 * Math.max(0, Math.sin(step)) ** 2 : 0;
      const stride = -scale * 8 * swing;
      const pitch = walk ? -4.5 * Math.max(0, Math.sin(step)) * Math.cos(step) : 0;
      const chain = stepLeg(rig.legs[i], sway, rise, stride, lift, pitch);
      write('thigh' + i, chain[0]);
      write('shin' + i, chain[1]);
      write('shoe' + i, chain[2]);
      const lag = walk ? 1.5 * Math.sin(phase - .62) : .26 * breath - .92 * turn + .43 * greeting;
      write('hem' + i, { rotate: lag + side * (walk ? .35 * Math.cos(phase * 2) : .25 * turn) });
    }
  }
  return { bones };
}

/** A fitted look is one atomic skin. Item-to-slot provenance stays on the
 * document for the wardrobe, without replacing the active skin per item. */
export function outfitSkeleton(rig, layers) {
  const { bones, joints } = bonesFor(rig);
  const slots = [], attachments = {}, garments = {};
  for (const layer of layers) {
    const { name, skin = 'default' } = layer;
    slots.push({ name, bone: name === 'lids' ? 'head' : 'root', ...(name === 'lids' ? {} : { attachment: name }) });
    attachments[name] = { [name]: mesh(rig, joints, layer) };
    garments[name] = skin;
  }
  const animations = {};
  for (const name of ['idle', 'walk', 'pose', 'greet']) animations[name] = movement(rig, name);
  if (garments.lids) {
    const blink = (start, end) => ({ lids: { attachment: [{ time: start, name: 'lids' }, { time: end, name: null }] } });
    animations.idle.slots = blink(2.48, 2.59);
    animations.greet.slots = blink(.4, .53);
    animations.pose.slots = blink(.29, .39);
  }
  return {
    format: 'egret.bones/1', skeleton: { width: RIG_W, height: RIG_H, fps: 30 },
    bones, slots, skins: [{ name: 'default', attachments }], animations,
    _wingBonesMeta: { garments },
  };
}
