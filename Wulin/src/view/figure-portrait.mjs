// One small shared atlas. The eyes and lips follow the skull itself, including
// a profile view. No decals, transparent planes or separate face draw.
import { Texture3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { shade as tint } from './shapes.mjs';

const SIDE = 256, HALF = SIDE / 2;
const clamp = v => Math.min(1, Math.max(0, v));
const stroke = (d, width) => clamp(.5 + width - Math.abs(d));

// Pigment in distances from the midline and the chin, in millimetres.
// Colour is multiplied by the skin tone. The other texture stores the
// roughness of the skin, eyes and fabric independently.
function paintFace(colour, surface, female, elder) {
  const ox = female ? HALF : 0, oy = elder ? HALF : 0;
  let r, g, b;
  const wash = (rgb, a) => {
    if (a <= 0) return;
    r += ((rgb >> 16) - r) * a;
    g += (((rgb >> 8) & 255) - g) * a;
    b += ((rgb & 255) - b) * a;
  };
  for (let j = 10; j < 102; j++) for (let i = 11; i < HALF - 11; i++) {
    const index = ((j + oy) * SIDE + i + ox) * 4;
    const x = (i + .5 - 64) * 1.5, d = Math.abs(x);
    const y = (j + .5) * 1.5 - 20;
    r = 255; g = 255; b = 255;
    // Cheek wash and warmer shadows around the eye.
    const soft = (cx, cy, w, h) => clamp(1 - ((d - cx) / w) ** 2 - ((y - cy) / h) ** 2);
    wash(0xff7c7b, soft(46, 48, 33, 22) * (female ? .28 : .16));
    wash(0x954942, soft(34, 79, 32, 15) * .35);
    wash(0xa56457, soft(13, 58, 7, 18) * .21);
    if (elder) {
      // Brow ridge, eye bags and a hollow below each cheekbone.
      wash(0x653c32, soft(32, 79, 28, 10) * .34);
      wash(0xac6650, soft(44, 62, 23, 7) * .31);
      wash(0x864537, soft(57, 32, 28, 18) * .24 * clamp((79-d)/15));
      wash(0x62382f, soft(14, 64, 7, 20) * .36);
      wash(0x834837, soft(22, 24, 7, 19) * .26);
      for (let height = 107; height <= 116; height += 9) {
        const crease = y - height - 3 * Math.cos(.091*d);
        wash(0x97543f, stroke(crease, 1.45) * soft(0,height,59,10) * .36);
      }
      wash(0x703b31, stroke(d-6-.20*(y-98),1.3)*soft(6,94,8,13)*.49);
    }
    const t = (d - 33) / (female ? 18 : 17);
    const lid = clamp(1 - t * t);
    const line = 72 + t * (female ? 3.1 : 2.4) - (elder ? 1.4 : 0);
    const upper = line + lid * (female ? 6.5 : elder ? 4.4 : 5);
    const lower = line - lid * (female ? 3.8 : 3.1);
    if (Math.abs(t) < 1.35) {
      const wing = clamp((1.3 - t) * 4) * clamp((1 + t) * 4);
      const cover = clamp(y - lower + .65) * clamp(upper - y + .65) * wing;
      wash(0xfffefe, cover);
      // The pupil meets the upper eyelid. Its highlight stays on one side
      // of the iris on both eyes, rather than mirroring the light.
      const radius = Math.hypot(d - 32, y - 73);
      wash(0x361c1b, clamp((female ? 7.6 : 7) - radius) * cover);
      wash(0x925d4a, soft(32, 69, 5, 3) * cover);
      wash(0x170f17, clamp(4.4 - radius) * cover);
      wash(0xffffff, clamp(2 - Math.hypot(d - 32 + Math.sign(x) * 2, y - 74)) * cover);
      wash(0x8e4e49, stroke(y - lower, .9) * lid);
      wash(0x49242a, stroke(y - upper - 3.5, .63) * lid * .58);
      wash(0x231522, stroke(y - upper - .5, (female ? 1.7 : 1.3) * wing) * wing);
      wash(0xb67965, stroke(y - lower + 4, .8) * lid * (elder ? .8 : .35));
      surface[index + 1] = 202 - 83 * cover;
    }
    const brow = (d - 10) / (elder ? 66 : 50);
    if (brow > 0 && brow < 1) {
      const a = Math.sin(Math.PI * Math.pow(brow, .74));
      const arch = (female ? 87 : 84) + 6 * a + (elder ? -2 + 12 * brow - 11 * brow**6 : 6 * brow);
      wash(elder ? 0x3c302c : 0x39222a, stroke(y - arch, (.6 + a) * (female ? 1.72 : elder ? 3.35 : 2.4)) * clamp(6 * a));
      if (elder) wash(0xded5bc, clamp(1 - Math.abs(y - arch - 2) / 4.4) * clamp(5 * a) * .78);
    }
    wash(0x9d5552, soft(0, 42, 13, 3.7) * .63);
    wash(0x582c27, soft(7, 43.2, 3.8, 1.9));
    if (d < 25) {
      const u = d / 25, fullness = 1 - u * u;
      const centre = 24 - .48 * Math.cos(6 * u) + 1.3 * u;
      wash(female ? 0xce5866 : 0xab6258, clamp(centre - y + fullness * (4 + soft(6, 27, 6, 6))) *
        clamp(y - centre + fullness * 5) * (female ? .95 : .74));
      wash(0x873d43, stroke(y - centre, .8) * clamp(4 * fullness));
      wash(0xffdfc3, soft(3, 21.8, 6, 1.65) * .8);
    }
    wash(0xa06758, soft(0, 16, 14, 2.8) * .33);
    if (elder) {
      wash(0x9c6453, stroke(y - 67 + .3 * (d - 53), .8) * soft(54, 67, 11, 7) * .66);
      wash(0x874331, stroke(y - 41 + 1.4 * (d - 16), 2.2) * soft(23, 32, 16, 19) * .65);
    }
    colour[index] = r; colour[index + 1] = g; colour[index + 2] = b;
  }
}

export function costumeMaterial() {
  const colour = new Uint8Array(SIDE * SIDE * 4).fill(255);
  const surface = new Uint8Array(SIDE * SIDE * 4).fill(255);
  for (let i = 1; i < surface.length; i += 4) surface[i] = 202;
  paintFace(colour, surface, false, false);
  paintFace(colour, surface, true, false);
  paintFace(colour, surface, false, true);
  for (let y = HALF; y < SIDE; y++) for (let x = HALF; x < SIDE; x++) {
    const at = (y * SIDE + x) * 4;
    // Fine slubs in the cloth become an even shade when the figure recedes.
    const shade = 248 + ((x * 31 + y * 11 + x * y) % 7) - (y % 3 ? 0 : 3);
    colour[at] = colour[at+1] = colour[at+2] = shade;
    surface[at+1] = 242;
  }
  const texture = (data, colorSpace) => new Texture3D({width:SIDE,height:SIDE,data}, {
    wrapS:'clamp', wrapT:'clamp', colorSpace, flipY:false,
  });
  return createStandardMaterial3D({ color:0xffffff,vertexColors:true,metallic:0,roughness:1,
    map:texture(colour,'srgb'), metallicRoughnessMap:texture(surface,'linear') });
}

// From chin to crown. Short rows at the nose tip and under the brow make
// these shapes part of the shaded surface, not stand-alone solid pieces.
// y, cheek width, forward extent, back of skull, nose, eye socket
const skull = [
  [-.006, .0001, .052, .0518, 0, 0],
  [0, .019, .082, .034, 0, 0],
  [.011, .043, .094, -.009, 0, 0],
  [.024, .061, .096, -.043, 0, 0],
  [.040, .074, .091, -.069, .008, 0],
  [.047, .077, .090, -.078, .023, 0],
  [.055, .081, .090, -.085, .021, .002],
  [.071, .084, .089, -.093, .011, .007],
  [.086, .084, .092, -.099, .004, .002],
  [.115, .084, .087, -.105, 0, 0],
  [.142, .079, .077, -.097, 0, 0],
  [.168, .062, .058, -.080, 0, 0],
  [.187, .035, .027, -.060, 0, 0],
  [.193, .0001, -.012, -.0122, 0, 0],
];

export function sculptHead(cloth, head, style, low) {
  const {skin, female, shaved, elder} = style;
  const share = [[head, 1]];
  const narrow = (female ? .94 : 1) * (.97 + Math.abs(style.seed % 5) * .015);
  const angles = low ? [0,.12,.36,.68,1.1,1.57,2.27,Math.PI] : [0,.09,.18,.34,.49,.68,.91,1.20,1.57,1.92,2.37,2.76,Math.PI];
  const sweep = [...angles.slice(1).reverse().map(a=>-a), ...angles];
  const base = 1.541;
  const mature = elder && !female;
  // A mature face has a longer mid-face, a pronounced brow ridge and
  // less fullness around the lower cheek. Keep lips and beard aligned.
  const rise = [0,0,0,0,.001,.004,.007,.011,.012,.008,0,-.005,-.008,-.009];
  const jaw = [1,1,1,.95,.89,.90,.93,.97,.98,.95,.94,.95,1,1];
  const rings = skull.map(([h, width, front, back, bridge, socket], i) => {
    const y = h + base + (mature ? rise[i] : 0);
    if (mature) {
      width *= jaw[i];
      if (i === 8) front += .003;
      if (i === 7) socket += .002;
      if (i === 5 || i === 6) bridge += .003;
    }
    return sweep.map(a => {
      const side = Math.sin(a), depth = Math.cos(a), rad = Math.abs(a);
      const x = width * side * narrow * (female && i < 5 ? .92 : 1);
      const nose = clamp(1 - rad / .226);
      const orbit = clamp(1 - Math.abs(rad - .405) / .3);
      const z = depth > 0 ? front - (1 - depth) * width * .85 +
        bridge * nose * (female ? .84 : 1) - socket * orbit : front - width * .85 + depth * (front - width * .85 - back);
      const shade = (i <= 1 ? .68 : i === 2 ? .86 : .98) * (shaved && h > .14 ? .94 : 1);
      const temple = mature ? 1 - Math.min(1, rad) * (i === 7 || i === 4 ? .12 : .06) : 1;
      const pigment = tint(skin,shade*temple);
      // Both rear quarters stay inside the clear gutter, avoiding a second
      // set of features at the back of a shaved head.
      const texX = Math.sign(a) * Math.min(90,rad*(79+Math.abs(style.seed%6)));
      const u = (female ? .75 : .25) + texX / 384;
      const v = (!female && elder ? .5 : 0) + Math.min(182,h*1000+20) / 384;
      return [[x,y,z],pigment,share,undefined,[u,v]];
    });
  });
  cloth.panel(rings,[1]);
}
