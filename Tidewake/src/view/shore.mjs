// The expedition has its own short-lived scene. Combine the ground, masonry,
// leaves, and props by material so the number of palms never costs more draws.
import {
  Mesh3D,
  Object3D,
  Texture3D,
  createDirectionalLight3D,
  createHemisphereLight3D,
  createStandardMaterial3D,
  createUnlitMaterial3D,
  createWater3D,
  linearColor3D,
  setColor3D,
  disposeSubtree3D,
} from '@egret/engine/world3d';
import { groundHeight } from '../sim/shore.mjs';
import { seaSky, noiseField } from './sea-sky.mjs';
import { coastMaterials } from './sea-pigments.mjs';
import { buildHarbourIcon } from './sea-coasts.mjs';
import { coastalRock, shoreGrove } from './coastal-nature.mjs';
import { foreignRegions, foreignWaters, harbours } from './world-harbours.mjs';
import { celadonTray, coralRelic, landing, tideChest } from './shore-relics.mjs';
import { loft } from './ship.mjs';
import { tideSurface } from './tide.mjs';
const { sin, cos, PI, hypot } = Math,
  tau = 2 * PI;
const brass = 0xf4ba58,
  chalk = 0xffecc4,
  bark = 0x694532,
  wood = 0x924627,
  seaGreen = 0x187f85,
  iron = 0x26333b,
  tar = 0x352626,
  carmine = 0xae2826;
const palettes = [
  // bedrock, strand, woodland floor, leaves, new shoots, foam, sunlight, haze
  [0x626370, 0xead2a4, 0x859554, 0x1a5632, 0x7fad40, 0x57b4be, 0xffdbac, 0xeddcca],
  [0xbe8d65, 0xffe2b3, 0xb8b954, 0x277334, 0x9cce42, 0x5de2cc, 0xfff2dc, 0xa6dccc],
  [0x505365, 0xa69e8c, 0x778053, 0x294637, 0xceb042, 0x5096bc, 0xd3ebff, 0x96bad2],
  [0x73483d, 0xe2af76, 0x97903d, 0x327741, 0xd2b945, 0x41b4be, 0xffaa64, 0xffbb94],
  ...foreignRegions.map(([stone, sand, , leaf, spring], i) => {
    const [foam, , , haze, sun] = foreignWaters[i];
    return [stone, sand, spring, leaf, spring, foam, sun, haze];
  }),
];

function draw(parent, b, mat, shadow = true) {
  const obj = parent.addChild(new Mesh3D(b.build(), mat));
  obj.castShadow = shadow;
  return obj;
}

// Investigation props fit the 0.75 m collision disc. All local axes point
// towards +Z (the approach camera). Batch into the strand's painted mesh.
function artefact(b, land, glow, port, second, x, y, z, stone, sand) {
  const pt = (u, v, w) => [x + u, y + v, z + w];
  const box = (u, v, w, a, h, d, c) => b.block(pt(u, v, w), a, h, d, c);
  const post = (u, v, w, r, h, c, end = r) => b.beam(pt(u, v, w), pt(u, v + h, w), r, c, end, 10, true);
  const cross = (v, r, c, span = 0.5) => b.beam(pt(-span, v, 0), pt(span, v, 0), r, c, r, 8, true);
  const coil = (v, c, r = 0.42) =>
    b.path(
      Array.from({ length: 17 }, (_, k) => pt(r * cos((k * PI) / 8), v, r * sin((k * PI) / 8))),
      0.041,
      c,
    );
  const base = () => {
    box(0, 0.14, 0, 0.91, 0.42, 0.75, wood);
    for (const v of [0.065, 0.207]) box(0, v, 0, 0.915, 0.022, 0.756, tar);
    for (const u of [-0.34, 0.34]) {
      box(u, 0.14, 0, 0.068, 0.44, 0.77, brass);
      for (const v of [0.08, 0.28]) b.oval(pt(u, v, 0.392), 0.023, 0.023, 0.014, iron, 5, 2);
    }
    box(0, 0.39, 0, 0.99, 0.08, 0.79, bark);
  };
  const marker = (c) => {
    post(0, -0.16, 0, 0.069, 1.77, bark);
    b.sheet(6, 1, (u, v) => pt(0.62 * u, 1.18 + v * 0.38 - 0.1 * u, 0.1 * sin(u * 7)), c);
  };
  const chart = (c) => {
    post(0, -0.15, 0, 0.078, 1.31, bark);
    box(0, 0.95, 0, 1.04, 0.74, 0.12, bark);
    box(0, 0.95, 0.067, 0.91, 0.6, 0.021, c);
  };
  const ticks = (c) => {
    box(0, 0.68, 0, 0.33, 1.58, 0.19, c);
    for (let i = 0; i < 11; i++) box(-0.05, 0.22 + i * 0.11, 0.101, i % 3 ? 0.1 : 0.23, 0.032, 0.02, i % 3 ? tar : carmine);
  };
  const copper = 0xc27742;
  switch (port) {
    case 4: // Manila · a broken hawser and the floodgate
      if (second) {
        for (const u of [-0.43, 0.43]) box(u, 0.51, 0, 0.21, 1.31, 0.5, stone);
        for (let i = 0; i < 4; i++) box(0, 0.19 + i * 0.2, 0, 0.75, 0.19, 0.13, bark);
        box(0, 1.17, 0, 1.16, 0.21, 0.53, sand);
        post(0, 0.82, 0, 0.046, 0.67, iron);
        cross(1.49, 0.043, brass, 0.23);
      } else {
        for (let k = 0; k < 5; k++) coil(0.08 + 0.085 * k, k % 2 ? brass : chalk);
        for (let k = -1; k < 2; k++) b.beam(pt(0.42, 0.4, k * 0.08), pt(0.58, 0.09, k * 0.17), 0.031, chalk);
      }
      break;
    case 5: // Makassar · drilled planks and swollen treenails
      if (second) {
        post(0, -0.08, 0, 0.41, 0.47, bark, 0.47);
        post(0, 0.39, 0, 0.4, 0.02, seaGreen);
        for (let i = -1; i < 2; i++) post(i * 0.22, 0.38, 0, 0.074, 0.47 + i * 0.08, sand);
      } else
        for (let i = 0; i < 5; i++) {
          box(0, 0.09 + i * 0.128, 0, 1.16, 0.12, 0.52, i % 2 ? wood : bark);
          for (const u of [-0.4, 0.4]) post(u, 0.15 + i * 0.128, 0, 0.057, 0.01, tar);
        }
      break;
    case 6: // Kozhikode · counterpoise
      if (second) {
        base();
        post(0, 0.43, 0, 0.31, 0.31, iron, 0.21);
        post(0, 0.74, 0, 0.083, 0.17, brass);
      } else {
        post(0, -0.08, 0, 0.27, 0.31, bark, 0.13);
        post(0, 0.23, 0, 0.049, 1.08, brass);
        cross(1.21, 0.04, brass, 0.43);
        for (const u of [-0.41, 0.41]) {
          for (const w of [-0.18, 0.18]) b.beam(pt(u, 1.21, 0), pt(u, 0.65, w), 0.015, iron);
          post(u, 0.58, 0, 0.12, 0.079, brass, 0.21);
          b.oval(pt(u, 0.661, 0), 0.14, 0.086, 0.14, u < 0 ? tar : chalk);
        }
      }
      break;
    case 7: // Galle · cinnamon quills and the missing light
      base();
      if (second) {
        post(0, 0.43, 0, 0.23, 0.48, brass, 0.14);
        post(0, 0.91, 0, 0.049, 0.15, tar);
        glow.oval(pt(0, 1.14, 0), 0.06, 0.12, 0.06, 0xffb54a);
      } else
        for (let k = 0; k < 9; k++) {
          const u = ((k % 3) - 1) * 0.176,
            v = 0.506 + Math.floor(k / 3) * 0.15;
          b.beam(pt(u, v, -0.38), pt(u, v, 0.39), 0.082, k % 2 ? copper : wood, 0.078, 8, true);
          b.oval(pt(u, v, 0.39), 0.046, 0.046, 0.009, tar);
        }
      break;
    case 8: // Muscat · incense burner with paired assay tags
      if (second) {
        chart(seaGreen);
        for (const u of [-0.19, 0.19]) {
          b.oval(pt(u, 0.96, 0.11), 0.133, 0.179, 0.033, brass);
          b.oval(pt(u, 0.99, 0.14), 0.036, 0.046, 0.017, tar);
        }
      } else {
        post(0, -0.07, 0, 0.33, 0.62, copper, 0.16);
        post(0, 0.55, 0, 0.2, 0.27, brass, 0.45);
        post(0, 0.82, 0, 0.36, 0.02, tar);
        for (let k = 0; k < 7; k++)
          glow.oval(pt(0.23 * cos(k), 0.84, 0.23 * sin(k)), 0.07, 0.032, 0.049, k % 2 ? carmine : brass);
      }
      break;
    case 9: // Aden · cut steps and the roof channel
      if (second) {
        box(0, 0.33, 0, 1.1, 0.7, 0.62, stone);
        for (const w of [-0.29, 0.29]) box(0, 0.73, w, 1.09, 0.22, 0.13, sand);
        b.oval(pt(-0.15, 0.71, 0), 0.31, 0.25, 0.19, bark);
        box(-0.15, 0.847, 0, 0.07, 0.202, 0.38, brass);
        for (const u of [-0.31, 0.015]) box(u, 0.738, 0, 0.034, 0.36, 0.35, copper);
      } else {
        for (let k = 0; k < 4; k++) {
          const w = 0.315 - 0.21 * k;
          box(0, k * 0.11 - 0.03, w, 0.93, 0.22 * (k + 1), 0.215, k % 2 ? sand : stone);
          box(0, k * 0.22 + 0.08, w, 0.97, 0.042, 0.234, sand);
          for (let i = 0; i < 3; i++)
            b.oval(pt(0.308 * cos(k * 1.91 + i), k * 0.22 + 0.135, w + 0.062 * sin(i)), 0.059, 0.034, 0.038, tar, 5, 3);
        }
      }
      break;
    case 10: // Kilwa · lime kiln and key stone
      coralRelic(land, b, second, x, y, z, stone, sand);
      break;
    case 11: // Mozambique · chart and reef beacon
      if (second) {
        chart(chalk);
        for (const sign of [-1, 1])
          b.path(
            [pt(-0.39, 0.79 + sign * 0.13, 0.1), pt(0, 0.99, 0.1), pt(0.36, 1.05 - sign * 0.16, 0.1)],
            0.021,
            sign === 1 ? carmine : seaGreen,
          );
      } else {
        marker(carmine);
        b.oval(pt(0, 0.28, 0), 0.42, 0.34, 0.42, chalk);
        coil(0.28, carmine);
      }
      break;
    case 12: // Cape Town · grape pannier and wind pennant
      if (second) marker(0xef9b37);
      else {
        post(0, -0.09, 0, 0.35, 0.62, bark, 0.44);
        coil(0.5, brass);
        for (let k = 0; k < 24; k++)
          b.oval(
            pt(0.31 * cos(k * 2.4) * (1 - k / 25), 0.57 + k * 0.008, 0.31 * sin(k * 2.4) * (1 - k / 25)),
            0.084,
            0.081,
            0.083,
            k % 2 ? 0x642f57 : 0x99ad36,
          );
      }
      break;
    case 13: // Elmina · cast net and floats
      if (second) {
        for (let i = -1; i < 2; i++) b.oval(pt(i * 0.32, 0.2, 0.18 * sin(i)), 0.155, 0.23, 0.151, i ? wood : chalk);
        cross(0.2, 0.029, bark);
      } else {
        for (const u of [-0.53, 0.53]) post(u, -0.08, 0, 0.057, 1.37, bark);
        for (let k = 0; k <= 6; k++) {
          const a = k / 6;
          b.path([pt(-0.53, 0.46 + 0.77 * a, 0), pt(0, 0.14 + 0.79 * a, 0.13), pt(0.53, 0.46 + 0.77 * a, 0)], 0.02, chalk);
          const h = Math.abs(a - 0.5) * 0.64;
          b.beam(pt(a - 0.5, 0.14 + h, 0), pt(a - 0.5, 0.93 + h, 0), 0.017, brass);
        }
      }
      break;
    case 14: // Lisbon · engraved sundial and compass
    case 27: // Papeete · rising stars and a scallop
      if (port === 27 && second) {
        base();
        for (let k = -4; k <= 4; k++)
          b.beam(
            pt(0, 0.46, 0.17),
            pt(0.42 * sin(k * 0.31), 0.46 + 0.61 * cos(k * 0.31), 0),
            0.043,
            k % 2 ? chalk : 0xe89e7d,
            0.082,
            7,
            true,
          );
      } else {
        post(0, -0.07, 0, 0.37, 0.63, stone, 0.24);
        post(0, 0.56, 0, 0.51, 0.12, brass);
        post(0, 0.68, 0, 0.46, 0.021, port === 27 ? 0x142e52 : chalk);
        for (let k = 0; k < 12; k++)
          if (port !== 27 || k !== 6)
            b.oval(
              pt(0.39 * sin((k * PI) / 6), 0.714, 0.39 * cos((k * PI) / 6)),
              0.035,
              0.022,
              0.038,
              port === 27 ? chalk : iron,
            );
        if (port === 14) {
          for (let k = 0; k < 8; k++) {
            const a = (PI * k) / 4;
            b.panel(pt(0, 0.708, 0), pt(0.076 * sin(a - 0.67), 0.708, 0.076 * cos(a - 0.67)),
              pt(0.304 * sin(a), 0.708, 0.304 * cos(a)), pt(0.076 * sin(a + 0.67), 0.708, 0.076 * cos(a + 0.67)),
              k % 2 ? brass : seaGreen);
          }
          b.beam(pt(0, 0.72, 0), pt(0.14, second ? 0.73 : 1.23, -0.29), 0.065, second ? carmine : brass, 0.01, 6, true);
        }
      }
      break;
    case 15: // Amsterdam · bridge gauge and pile
    case 23: // Callao · seabird on the tide staff
      if ((port === 23) === second) ticks(chalk);
      else {
        post(0, -0.13, 0, 0.22, 0.86, bark);
        post(0, 0.63, 0, 0.23, 0.12, iron);
        if (port === 23) {
          b.oval(pt(0, 0.94, 0), 0.35, 0.18, 0.17, chalk);
          b.oval(pt(0.23, 1.13, 0), 0.139, 0.142, 0.13, chalk);
          b.beam(pt(0.32, 1.13, 0), pt(0.59, 1.1, 0), 0.067, brass, 0.011, 5, true);
          b.oval(pt(0.26, 1.16, 0.117), 0.024, 0.024, 0.02, tar);
          for (const w of [-0.135, 0.135]) b.oval(pt(-0.14, 0.95, w), 0.27, 0.094, 0.06, iron);
        }
      }
      break;
    case 16: // Marseille · oil jar and soap mould
      if (second) {
        b.oval(pt(0, 0.46, 0), 0.37, 0.51, 0.37, copper, 12, 7);
        post(0, 0.87, 0, 0.17, 0.27, wood);
        post(0, 1.14, 0, 0.2, 0.077, brass);
        for (const u of [-1, 1]) b.path([pt(u * 0.15, 1.01, 0), pt(u * 0.42, 0.95, 0), pt(u * 0.33, 0.61, 0)], 0.05, wood);
      } else {
        base();
        for (let k = 0; k < 6; k++)
          box(((k % 3) - 1) * 0.292, 0.54, Math.floor(k / 3) * 0.34 - 0.17, 0.256, 0.21, 0.284, k % 2 ? chalk : 0x9fba70);
      }
      break;
    case 17: // Alexandria · stone anchor with a rope eye
      if (second) {
        for (let k = 0; k < 4; k++) coil(0.13 + k * 0.077, k % 2 ? sand : wood, 0.29);
        b.path([pt(-0.57, 0.19, 0.19), pt(0, 0.42, 0), pt(0.56, 0.08, 0.3)], 0.068, chalk);
      } else {
        post(0, -0.06, 0, 0.493, 0.93, stone, 0.26);
        b.oval(pt(0, 0.67, 0.31), 0.095, 0.107, 0.034, tar);
        for (let i = -1; i < 2; i++)
          b.beam(pt(i * 0.042, 0.69, 0.346), pt(i * 0.103, 0.57, 0.461), 0.019, chalk, 0.006, 4);
        b.path([pt(0, 0.67, 0.31), pt(0, 0.38, 0.45), pt(0.36, 0.086, 0.49)], 0.039, brass);
      }
      break;
    case 18: // Havana · ship frame and copper nails
      if (second) {
        base();
        for (let k = -1; k < 2; k++) {
          const h = 0.61 + 0.12 * k;
          post(k * 0.25, 0.43, 0, 0.052, h, copper);
          post(k * 0.25, h + 0.43, 0, 0.095, 0.066, brass);
        }
      } else
        for (const w of [-0.23, 0.23])
          b.path(
            [pt(-0.51, 1.3, w), pt(-0.39, 0.49, w), pt(0, 0.11, w), pt(0.39, 0.49, w), pt(0.51, 1.3, w)],
            0.095,
            bark,
            6,
          );
      break;
    case 19: // Cartagena · wave-stamped masonry
      if (second) {
        post(0, -0.07, 0, 0.36, 0.74, stone);
        box(0, 0.74, 0, 0.59, 0.37, 0.41, sand);
        post(0, 0.915, 0, 0.21, 0.054, copper);
        b.path([pt(-0.111, 0.976, -0.167), pt(0.05, 0.976, 0), pt(-0.044, 0.976, 0.179)], 0.022, tar);
      } else
        for (let k = 0; k < 4; k++)
          for (const u of [-0.27, 0.27]) box(u, 0.086 + k * 0.25, 0, 0.522, 0.236, 0.49, k % 2 ? stone : sand);
      {
        const face = second ? 0.219 : 0.26;
        b.path([pt(-0.22, 0.71, face), pt(-0.05, 0.81, face), pt(0.09, 0.68, face),
          pt(0.23, 0.77, face)], 0.027, seaGreen);
      }
      break;
    case 20: // Salvador · laced drum and beaters
      if (second) {
        base();
        for (const u of [-1, 1]) {
          b.beam(pt(-u * 0.32, 0.48, 0.16), pt(u * 0.29, 0.91, -0.11), 0.04, wood);
          b.oval(pt(u * 0.29, 0.91, -0.11), 0.09, 0.094, 0.095, chalk);
        }
      } else {
        post(0, -0.09, 0, 0.28, 0.95, wood, 0.421);
        post(0, 0.86, 0, 0.43, 0.094, chalk);
        for (let k = 0; k < 12; k++)
          b.beam(
            pt(0.31 * sin((k * PI) / 6), 0.09, 0.31 * cos((k * PI) / 6)),
            pt(0.443 * sin(((k + 0.5) * PI) / 6), 0.86, 0.443 * cos(((k + 0.5) * PI) / 6)),
            0.018,
            brass,
          );
      }
      break;
    case 21: // Montevideo · hides and branding iron
      if (second) {
        base();
        post(0, 0.43, 0, 0.046, 0.77, iron);
        b.path([pt(-0.22, 1, 0), pt(0, 1.29, 0), pt(0.22, 1, 0), pt(-0.22, 1, 0)], 0.037, iron);
      } else
        for (const u of [-0.24, 0.24]) {
          b.beam(pt(u, 0.21, -0.47), pt(u, 0.21, 0.47), 0.219, u < 0 ? copper : bark, 0.217, 10, true);
          b.oval(pt(u, 0.21, 0.48), 0.08, 0.08, 0.02, tar);
        }
      break;
    case 22: // Valparaíso · cable and bell
      if (second) {
        for (const u of [-0.4, 0.4]) post(u, -0.07, 0, 0.06, 1.52, bark);
        cross(1.41, 0.082, wood);
        post(0, 0.74, 0, 0.32, 0.63, brass, 0.116);
        b.oval(pt(0, 0.685, 0), 0.091, 0.099, 0.089, iron);
        post(0, 0.742, 0, 0.384, 0.082, copper, 0.302);
        post(0, 1.129, 0, 0.206, 0.044, copper);
        for (let i = 0; i < 3; i++) cross(1.34 + i * 0.064, 0.032, chalk, 0.073);
      } else {
        post(0, -0.08, 0, 0.51, 0.23, bark);
        for (let k = 0; k < 7; k++) coil(0.19 + k * 0.074, k % 2 ? iron : stone);
        post(0, 0.683, 0, 0.51, 0.103, wood);
      }
      break;
    case 24: // Acapulco · cochineal bath and skein
      if (second) {
        base();
        for (const v of [0.43, 1.04]) post(0, v, 0, 0.41, 0.077, bark);
        for (let k = 0; k < 7; k++) coil(0.54 + k * 0.075, k % 2 ? carmine : 0x9f213e, 0.29);
      } else {
        post(0, -0.08, 0, 0.38, 0.83, bark, 0.51);
        post(0, 0.75, 0, 0.45, 0.019, 0xa51237);
        b.beam(pt(-0.3, 0.76, 0), pt(0.32, 1.29, -0.16), 0.045, wood);
        for (let i = 0; i < 4; i++) coil(0.612 + 0.042 * i, i % 2 ? 0x9f213e : carmine, 0.485);
      }
      break;
    case 25: // Honolulu · tuff and driftwood
      if (second) {
        marker(seaGreen);
        post(0, 0.11, 0, 0.201, 0.27, carmine);
      } else {
        post(0, -0.09, 0, 0.53, 0.88, stone, 0.29);
        for (let k = 0; k < 4; k++) b.oval(pt(0.16 * cos(k * 2), 0.79, 0.15 * sin(k * 2)), 0.053, 0.02, 0.044, tar);
        b.beam(pt(-0.36, 0.67, 0.25), pt(0.41, 0.91, 0.17), 0.062, bark, 0.038, 6);
      }
      break;
    case 26: // Sydney · bollard and sheave
      if (second) {
        base();
        b.beam(pt(0, 0.89, -0.21), pt(0, 0.89, 0.21), 0.369, bark, 0.37, 16, true);
        b.beam(pt(0, 0.89, -0.26), pt(0, 0.89, 0.26), 0.092, brass, 0.092, 8, true);
      } else {
        post(0, -0.08, 0, 0.23, 0.87, iron);
        post(0, 0.79, 0, 0.36, 0.13, iron);
        for (let k = 0; k < 3; k++) coil(0.37 + k * 0.079, sand, 0.261);
      }
      break;
  }
}

function buildIsland(scene, s, paint, glow) {
  const { port, sites } = s;
  const [stone, sand, floor, leaf, spring] = palettes[port];
  const profile = harbours[port - 4];
  const arid = port === 8 || port === 9 || port === 23;
  const height = (x, z) => groundHeight(s, x, z);
  const mats = coastMaterials();
  const strand = loft(),
    land = loft(),
    props = loft(),
    foliage = loft(),
    roofs = loft(),
    lamps = loft();
  const noise = noiseField();
  let seed = 30371 + port;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const base = [{ x: 0, z: 8.4 }, ...sites];
  const pathGap = (x, z) => {
    let distance = Infinity;
    for (let i = 1; i < base.length; i++) {
      const p = base[i - 1],
        dx = base[i].x - p.x,
        dz = base[i].z - p.z;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)));
      distance = Math.min(distance, hypot(p.x + t * dx - x, p.z + t * dz - z));
    }
    return distance;
  };
  // The same function underpins movement, the tidal lens and the beach.
  strand.sheet(
    104,
    104,
    (u, v) => {
      const x = (u - 0.5) * 32,
        z = (0.5 - v) * 34;
      const n = noise(x * 0.68, z * 0.68),
        coarse = noise(x * 0.22, z * 0.22);
      const y = height(x, z);
      const edge = hypot(x / 10, z / 11);
      const trail = pathGap(x, z);
      const green = trail > 0.83 + n * 0.52 && y > 0.43 && edge < 0.93;
      const tone = y < -0.45 ? 0x768e76 : green ? (n + coarse * 0.6 < 0.47 ? leaf : floor) : y < 0.38 ? 0xccaa7c : sand;
      let ao = 1;
      for (const pt of sites) ao = Math.min(ao, 0.39 + 0.45 * hypot(x - pt.x, z - pt.z));
      const k = ao * (0.46 + 0.24 * n + 0.49 * coarse) * (0.74 + 0.26 * Math.min(1, Math.abs(y - 0.16) * 1.65));
      return [x, y + (n - 0.5) * 0.047, z, k, tone, [x * 0.36, z * 0.36]];
    },
    sand,
  );
  // Wind-etched strand with a fine grain and small wind ripples. A separate
  // draw keeps the squared cliff joints off the sand and grassy paths.
  const size = 192,
    sandLayer = new Uint8Array(size * size * 4);
  for (let j = 0, i = 0; j < size; j++)
    for (let k = 0; k < size; k++) {
      const u = k / size,
        v = j / size;
      const ripple = cos(tau * (v * 12 + sin(u * tau) * 0.78 + cos(tau * 3 * u + tau * v) * 0.25));
      const grain = noise(u * 128, v * 128);
      const value = 177 + 57 * grain + 12 * ripple + 18 * rand();
      sandLayer[i++] = value;
      sandLayer[i++] = value;
      sandLayer[i++] = value - 0.8;
      sandLayer[i++] = 255;
    }
  const map = new Texture3D({ data: sandLayer, width: size, height: size }, { colorSpace: 'srgb' });
  draw(scene, strand, createStandardMaterial3D({ side: 'double', vertexColors: true, map, roughness: 0.92 }));
  function bluff(x, y, z, r, h, tone = stone, n = 7) {
    const a = rand() * 0.6,
      scale = 0.76 + rand() * 0.49;
    const crest = port === 2 ? 0.95 : 0.47 + rand() * 0.38;
    if (n === 5) {
      const kind = port === 2 ? 'basalt' : tone === sand ? 'sandstone' : y < 0.25 ? 'cobble' : 'granite';
      coastalRock(land, kind, x, y, z, r, h, tone, a * 10, Math.min(1, scale * crest + 0.17), true);
      return;
    }
    const values = [1, 0.98, crest, crest * 0.76, 0.002];
    land.sheet(
      n,
      4,
      (u, v, i, j) => {
        const angle = a + tau * u;
        const radius = values[j] * r * (1 + 0.08 * cos(angle * 3 + x));
        const xx = x + radius * sin(angle) + v * r * 0.12;
        const zz = z + radius * cos(angle) * scale;
        const yy = y + h * ([0, 0.3, 0.9, 0.99, 1][j] + 0.033 * sin(angle + x) * (j === 4 ? 0 : 1));
        return [xx, yy, zz, 0.58 + v * 0.58, tone, [(xx + zz * 0.56) * 0.19, (yy + zz * 0.35) * 0.27]];
      },
      tone,
    );
  }
  // Leaves use the same alpha-tested atlas as the coast seen from the ship.
  function spray(x, y, z, w, h, angle, tile, tint, lean = 0.17) {
    const dx = w * cos(angle) * 0.5,
      dz = w * sin(angle) * 0.5;
    foliage.sheet(
      1,
      1,
      (u, v) => [
        x + (2 * u - 1) * dx - v * lean * dz,
        y + h * v,
        z + (2 * u - 1) * dz + v * lean * dx,
        0.67 + 0.67 * v,
        tint,
        [((tile % 4) + 0.015 + u * 0.97) / 4, ((tile >> 2) + 0.015 + v * 0.97) / 2],
      ],
      tint,
    );
  }
  function palm(x, y, z, h) {
    let start = [x, y, z];
    const angle = rand() * tau,
      dx = 0.7 * sin(angle),
      dz = 0.7 * cos(angle);
    for (let i = 1; i <= 9; i++) {
      const t = i / 9;
      const end = [x + dx * t * t, y + h * t, z + dz * t * t];
      props.beam(start, end, 0.147 - 0.055 * t, i % 2 ? 0x8a6041 : 0x745038, 0.121 - 0.052 * t, 7);
      start = end;
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.399 + angle,
        reach = 1.3 + rand(),
        rise = 0.4 + rand() * 0.85,
        drop = 0.8 + rand() * 1.3;
      const tip = i % 3 ? leaf : spring;
      foliage.sheet(
        1,
        6,
        (u, v) => [
          x + dx + sin(a) * v * reach + (u - 0.5) * 1.08 * cos(a),
          y + h + v * rise * 2 - v * v * drop,
          z + dz + cos(a) * v * reach - (u - 0.5) * 1.08 * sin(a),
          0.84 + 0.33 * v,
          tip,
          [(0.01 + u * 0.98) / 4, (1.01 + v * 0.98) / 2],
        ],
        tip,
      );
    }
    for (let i = 0; i < 4; i++)
      props.oval(
        [x + dx + 0.14 * cos(i * 1.6), y + h - 0.09, z + dz + 0.14 * sin(i * 1.6)],
        0.11,
        0.14,
        0.11,
        0xa47737,
        5,
        3,
      );
  }
  function tree(x, y, z, h) {
    if (port === 1 || profile?.[2] === 1) {
      palm(x, y, z, h);
      return;
    }
    const dx = rand() - 0.5;
    if (port === 2 || profile?.[2] === 2) {
      // Broken crowns of wind-shaped pines on exposed headlands.
      const fork = [x + dx, y + h * 0.63, z];
      props.beam([x, y, z], fork, 0.21, bark, 0.11, 7);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + x * 0.71,
          r = 0.37 + rand();
        const tip = [x + dx * 2 + r * sin(a), y + h * (0.7 + rand() * 0.26), z + r * cos(a)];
        props.beam(fork, tip, 0.08, bark, 0.022, 5);
        props.oval(tip, 0.91, 0.34, 0.68, leaf, 6, 3);
        for (let k = 0; k < 3; k++)
          spray(tip[0], tip[1] - 0.42, tip[2], 2.65, 0.87, a + k, 0, i % 3 ? leaf : spring);
      }
      return;
    }
    if (port === 3 || profile?.[2] === 3)
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8;
        const middle = [x + 0.58 * sin(a), y + 1.26, z + 0.58 * cos(a)];
        props.beam([x + 1.05 * sin(a), y - 0.5, z + 1.05 * cos(a)], middle, 0.065, bark, 0.11);
        props.beam(middle, [x, y + 1.55, z], 0.11, bark, 0.19);
      }
    props.beam([x, y, z], [x + dx, y + h, z], 0.23, bark, 0.08, 8);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.397 + x,
        t = 0.46 + 0.09 * i;
      const r = h * (0.32 - 0.022 * i);
      const end = [x + dx * t + r * sin(a), y + t * h, z + r * cos(a)];
      props.beam([x + dx * (t - 0.17), y + h * (t - 0.17), z], end, 0.105, bark, 0.036);
      for (let k = 0; k < 4; k++)
        spray(
          end[0],
          end[1] - 0.27,
          end[2],
          1.82 + 0.27 * rand(),
          0.97 + rand() * 0.82,
          a + (k * PI) / 4,
          (port === 3 ? 2 : 0) + (k % 2),
          i > 4 || rand() < 0.18 ? spring : leaf,
          1.42,
        );
    }
  }
  // The taller silhouettes sit beyond the walkable line so the camera
  // looking north has an unobstructed view of the way back to the beach.
  for (let i = 0; i < 26; i++) {
    const a = (i / 25 - 0.5) * 4.34,
      r = 1.08 + rand() * 0.15;
    const x = sin(a) * r * 10.3,
      z = -cos(a) * r * 11.55;
    if (Math.abs(x) < 5.6 && z < 0) continue;
    const h = port === 2 ? 3.5 + rand() * 4 : 2.21 + rand() * 1.26 * (profile?.[1] ?? 1);
    bluff(x, -1.85, z, port === 2 ? 1.36 : 1.35 + rand() * 0.46, h);
    if (arid ? port !== 23 && i % 6 === 0 : i % 2 === 0 || port === 1) tree(x, h - 2.08, z, 2.6 + rand() * 2.1);
  }
  // Leave a clear skyline behind the port landmark. Low estuaries need a
  // much lower horizon than volcanic headlands.
  const relief = Math.min(1, profile?.[1] ?? 1);
  for (let i = 0; i < 34; i++) {
    const a = (i / 33 - 0.5) * 3.85,
      r = 25 + rand() * 32;
    const x = r * sin(a),
      z = -r * cos(a);
    if (profile && Math.abs(a) < 0.56) continue;
    bluff(x, -4, z, 3 + rand() * 5, 3.6 + rand() * 8.8 * relief, i % 2 ? 0x526868 : stone, port === 2 ? 6 : 10);
  }
  // Close the last stretch of the horizon behind the individual cliffs.
  // Without this breakwater, a raised shore sees beneath the sky probe.
  land.sheet(
    76,
    3,
    (u, v) => {
      const x = (u - 0.5) * 170;
      const ridge = 6.2 + relief * 5 * noise(x * 0.106, port) + relief * 7 * noise(x * 0.04, 1.4 + port);
      return [x, -3 + v * ridge, -52 - 4 * v, 1, 0x53727b, [u * 20, v]];
    },
    stone,
  );
  for (let i = 0; i < 765; i++) {
    const x = rand() * 19.5 - 9.75,
      z = rand() * 20.8 - 10.4;
    const y = height(x, z),
      gap = pathGap(x, z);
    if (y < 0.44 || gap < 0.92 || hypot(x / 10, z / 11) > 0.93) continue;
    if (arid && i % 3 !== 0) continue;
    if (i % 6 === 0) {
      const r = 0.047 + rand() * 0.19;
      bluff(x, y - 0.13, z, r, r * 1.47, rand() > 0.4 ? stone : sand, 5);
    } else if (y > 0.25) {
      const size = (0.091 + rand() * 0.36) * (gap < 2 ? 0.5 : 1);
      if (rand() < 0.75) {
        for (let k = 0; k < 7; k++) {
          const a = k * 2.39,
            r = 0.07 + rand() * 0.18,
            v = size * (0.64 + rand() * 0.51);
          const dx = sin(a),
            dz = cos(a),
            xx = x + r * dx,
            zz = z + r * dz;
          const w = port === 1 ? 0.047 : 0.024;
          props.panel(
            [xx + dz * w, y - 0.034, zz - dx * w],
            [xx - dz * w, y - 0.034, zz + dx * w],
            [xx + dx * v * 0.61, y + v, zz + dz * v * 0.61],
            [xx + dx * v * 0.43 + dz * w, y + v * 0.62, zz + dz * v * 0.43 - dx * w],
            k % 4 === 0 ? leaf : spring,
            0.65 + rand() * 0.21,
          );
        }
        continue;
      }
      if (i % 7 === 0) {
        spray(x, y - 0.03, z, size * 1.8, size, x + z, 2, leaf);
        props.oval([x, y + size * 0.8, z], 0.056, 0.05, 0.056, port === 3 ? 0xff8456 : chalk, 5, 3);
      }
    }
  }
  for (const plant of shoreGrove(port, height, pathGap, arid)) {
    const x = plant.x / 100, z = plant.z / 100, y = plant.y / 100;
    const fern = plant.kind === 'fern', a = plant.heading * PI / 1800;
    const size = (fern ? 0.47 : 0.29) * plant.scale / 1000 * (plant.age === 1 ? 0.64 : 1);
    for (let k = 0; k < (fern ? 3 : 2); k++)
      spray(x, y - 0.05, z, size * (fern ? 1.86 : 1.22), size * (1 - 0.11 * k),
        a + k * 1.37, fern ? 2 + ((plant.variant + k) % 2) : 5, k || plant.tint < 960 ? leaf : spring, fern ? 0.72 : 0.29);
  }
  for (let i = 0; i < 240; i++) {
    const x = rand() * 18 - 9,
      z = rand() * 20 - 10;
    const y = height(x, z);
    if (y < 0.04) continue;
    const size = 0.016 + rand() * 0.054;
    // The pebbles are under 7 cm across. Share their four rim vertices
    // instead of repeating the two poles on every meridian.
    const c = rand() < 0.5 ? chalk : stone;
    const top = props.point([x, y + 0.012 + 0.49 * size, z], c, 1.17);
    const base = props.point([x, y + 0.012 - 0.49 * size, z], c, 0.61);
    for (let k = 0; k < 4; k++) {
      const theta = k * PI * 0.5 + i;
      props.point([x + size * sin(theta), y + 0.012, z + 0.81 * size * cos(theta)], c);
      const a = base + k + 1,
        b = base + (k + 1) % 4 + 1;
      props.triangle(top, a, b);
      props.triangle(base, b, a);
    }
  }
  // Waves leave ridges of shell and dark pebbles close to the high water mark.
  for (let i = 0; i < 185; i++) {
    const a = rand() * tau,
      r = 0.9 + rand() * 0.11;
    const x = sin(a) * r * 10,
      z = cos(a) * r * 11;
    const y = height(x, z);
    if (pathGap(x, z) < 1.28) continue;
    const size = 0.07 + rand() * 0.19;
    bluff(x, y - size * 0.88, z, size, size * (0.86 + rand()), i % 4 ? stone : sand, 5);
  }
  // Landmark geometry uses glazed tiles, copper, timber, or cold basalt.
  function lantern(x, y, z, h) {
    props.beam([x, y, z], [x, y + h, z], 0.18, wood, 0.1, 8, true);
    props.block([x, y + h, z], 0.5, 0.12, 0.5, tar);
    lamps.block([x, y + h + 0.24, z], 0.32, 0.4, 0.32, 0xffb23b);
    props.beam([x, y + h + 0.4, z], [x, y + h + 0.6, z], 0.43, iron, 0.1, 4, true);
  }
  function beacon(x, z, h) {
    bluff(x, -2, z, 2.2, 2.3);
    // Masonry octagon and framed vents. The pillars rise from the
    // wave-cut outcrop, even when the tide drops below its flat crest.
    land.sheet(8, 4, (u, v) => {
      const a = tau * u,
        r = 1.67 - 0.5 * v;
      return [x + r * sin(a), -0.28 + (h + 0.28) * v, z + r * cos(a), 0.68 + 0.56 * v, 0xe3c8a4, [u * 5, v * 2]];
    }, sand);
    for (let k = 0; k < 8; k++) {
      const a = tau * (k + 0.5) / 8;
      const face = (u, v, depth) => {
        const r = (1.67 - 0.5 * v) * cos(PI / 8) + depth;
        return [x + r * sin(a) + u * cos(a), -0.28 + (h + 0.28) * v, z + r * cos(a) - u * sin(a)];
      };
      for (const [w, lo, hi, tone, depth] of [[0.245, 0.48, 0.8, wood, 0.011], [0.18, 0.514, 0.765, tar, 0.023]])
        props.panel(face(-w, lo, depth), face(w, lo, depth), face(w, hi, depth), face(-w, hi, depth), tone);
      props.beam(face(0, 0.514, 0.039), face(0, 0.765, 0.039), 0.024, brass);
    }
    for (const t of [0.17, 0.28, 0.89])
      props.beam([x, h * t, z], [x, h * t + 0.16, z], 1.66 - 0.44 * t, wood, 1.66 - 0.44 * t, 8, true);
    props.beam([x, h, z], [x, h + 0.3, z], 1.63, tar, 1.64, 8, true);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      props.beam(
        [x + 1.19 * sin(a), h + 0.28, z + 1.19 * cos(a)],
        [x + 1.19 * sin(a), h + 1.89, z + 1.19 * cos(a)],
        0.088,
        carmine,
      );
    }
    for (const y of [h + 0.49, h + 1.69]) {
      const trim = Array.from({ length: 9 }, (_, i) =>
        [x + 1.24 * sin(i * PI / 4), y, z + 1.24 * cos(i * PI / 4)]);
      props.path(trim, 0.07, brass);
    }
    lamps.oval([x, h + 1.08, z], 0.72, 0.94, 0.72, 0xffc957);
    for (let i = 0; i < 8; i++) {
      roofs.sheet(
        6,
        4,
        (u, v) => {
          const a = (tau * (i + u)) / 8,
            r = 2.08 - 1.89 * v;
          return [
            x + r * sin(a),
            h + 1.88 + 1.38 * v * v + 0.37 * (1 - v) * Math.abs(2 * u - 1) ** 4,
            z + r * cos(a),
            1,
            0x25758a,
            [(1.04 + 0.92 * u) / 4, (0.04 + 0.92 * v) / 2],
          ];
        },
        iron,
      );
    }
    props.beam([x, h + 3, z], [x, h + 4.18, z], 0.24, brass, 0.015, 8, true);
  }
  if (port === 0) {
    beacon(-5.5, -16.4, 3.8);
    beacon(5.5, -18.6, 2.8);
  } else if (port === 2) {
    for (let i = 0; i <= 12; i++) {
      const a = (PI * i) / 12;
      const x = 5.48 * cos(a),
        y = 5.9 * sin(a) - 0.14;
      bluff(x, y - 1.36, -13.1, 0.98 + rand() * 0.34, 2.4 + rand() * 0.8, stone, 6);
    }
  } else if (port === 1) {
    for (let i = 0; i < 16; i++) {
      const x = sin(i * 2.39) * 3.1,
        z = -11 - rand() * 1.5;
      const y = height(x, z);
      for (let k = 0; k < 4; k++) {
        const base = [x, y, z],
          end = [x + 0.45 * sin(k * 1.7), y + 0.4 + rand() * 0.52, z + 0.43 * cos(k * 1.7)];
        props.beam(base, end, 0.08, i % 2 ? 0xf29460 : 0xe86463, 0.035, 5, true);
      }
    }
  } else if (profile) {
    // The same landmark and atlas as the approach from the sea, without the
    // rest of the town. The quay is well beyond the northern walking limit.
    const icon = scene.addChild(buildHarbourIcon(port, mats.quay));
    icon.setPosition(0, 0.86, -18);
    landing(land, props, port, sites[2], stone, sand, spray, leaf);
    for (let i = -6; i <= 6; i++) {
      bluff(i, -1.2, -14.7 + rand() * 0.31, 0.63 + rand() * 0.34, 1.37 + rand() * 0.48);
    }
  } else {
    for (let i = 0; i < 9; i++) lantern(i * 1.78 - 7, -1, -12.2 - sin(i), 2.5 + 0.45 * sin(i));
  }
  // Curved rows of timber, bevelled corners and straps make the chest
  // recognisable through the advancing water.
  for (let j = 0; j < 3; j++) {
    const { x, z } = sites[j],
      y = height(x, z);
    if (j === 2) {
      tideChest(props, x, y, z, port);
    } else if (profile) {
      artefact(props, land, lamps, port, j === 1, x, y, z, stone, sand);
    } else if (port === 0 && j === 0) {
      lantern(x, y, z, 1.28);
      for (const [h, r, tone] of [[-0.09, 0.44, stone], [0.09, 0.371, sand], [0.27, 0.29, stone]])
        props.beam([x, y + h, z], [x, y + h + 0.18, z], r, tone, r * 0.89, 8, true);
      props.block([x, y + 0.68, z + 0.152], 0.262, 0.38, 0.09, brass);
      props.block([x, y + 0.68, z + 0.206], 0.214, 0.33, 0.021, tar);
      for (let i = 0; i < 3; i++)
        props.block([x, y + 0.58 + 0.082 * i, z + 0.219], 0.11 + 0.026 * i, 0.025, 0.02, brass);
      for (const u of [-0.19, 0.19])
        for (const v of [-0.19, 0.19]) props.block([x + u, y + 1.52, z + v], 0.045, 0.41, 0.045, carmine);
      props.beam([x, y + 1.87, z], [x, y + 2.039, z], 0.092, brass, 0.012, 7, true);
    } else if (port === 0) {
      celadonTray(props, x, y, z);
    } else if (port === 1 && j === 0) {
      props.oval([x, y + 0.152, z], 0.442, 0.118, 0.49, 0xb99e49, 12, 5);
      props.oval([x, y + 0.166, z], 0.43, 0.263, 0.47, 0x6c773b, 12, 6);
      // Six plates follow the shell's curvature. The hatchling faces
      // the surveyor coming up the path, just short of the collision rim.
      for (let i = 0; i < 6; i++) {
        const a = i * PI / 3;
        const plate = (angle, r) =>
          [x + 0.434 * sin(angle) * r, y + 0.167 + 0.27 * Math.sqrt(1 - r * r), z + 0.478 * cos(angle) * r];
        props.sheet(4, 3, (u, v) => plate(a + (u - 0.5) * 0.94, 0.38 + v * 0.518), i % 2 ? 0x62492b : 0x75532a);
      }
      props.oval([x, y + 0.429, z], 0.14, 0.03, 0.15, 0x73512e, 6, 3);
      props.oval([x, y + 0.237, z + 0.525], 0.152, 0.143, 0.176, 0x91a264, 10, 5);
      for (const t of [-1, 1]) {
        props.oval([x + t * 0.101, y + 0.284, z + 0.625], 0.04, 0.043, 0.043, tar, 6, 3);
        for (const k of [-1, 1])
          props.oval([x + t * 0.403, y + 0.088, z + k * 0.25], 0.221, 0.055, 0.112, 0x81824a);
      }
    } else if (port === 2 && j === 0) {
      for (let i = -1; i < 2; i++) bluff(x + 0.31 * i, y - 0.2, z, 0.25, 1.65 - 0.34 * Math.abs(i), stone, 6);
    } else if (port === 2) {
      for (let k = 0; k < 5; k++) {
        const h = y + 1.41 - 0.317 * k,
          u = x + 0.077 * k,
          v = z - 0.086 * k;
        props.path(Array.from({ length: 11 }, (_, i) =>
          [u + (k % 2 ? 0 : 0.137 * sin(i * PI / 5)), h + 0.168 * cos(i * PI / 5),
            v + (k % 2 ? 0.137 * sin(i * PI / 5) : 0)]), 0.028, k === 0 ? brass : iron);
      }
      props.beam([x, y + 0.1, z], [x, y + 1.36, z], 0.078, iron);
      props.beam([x - 0.46, y + 1.1, z], [x + 0.46, y + 1.1, z], 0.066, iron);
      props.path(
        [
          [x - 0.6, y + 0.5, z],
          [x - 0.33, y + 0.18, z],
          [x, y + 0.1, z],
          [x + 0.33, y + 0.18, z],
          [x + 0.6, y + 0.5, z],
        ],
        0.081,
        iron,
        6,
      );
    } else if (port === 1) {
      props.oval([x, y + 0.3, z], 0.33, 0.32, 0.33, carmine);
      props.beam([x, y + 0.224, z], [x, y + 0.357, z], 0.337, chalk, 0.337, 14);
      for (let k = 0; k < 4; k++) {
        const u = x + 0.327 * sin(k * PI / 2),
          v = z + 0.327 * cos(k * PI / 2);
        props.path([[x, y, z], [u, y + 0.23, v], [u, y + 0.37, v], [x, y + 0.65, z]], 0.028, brass);
      }
      props.beam([x, y, z], [x, y + 1.38, z], 0.043, tar);
      props.block([x + 0.21, y + 1.22, z], 0.42, 0.28, 0.036, chalk);
    } else if (port === 3 && j === 0) {
      props.beam([x, y, z], [x, y + 1.5, z], 0.066, bark);
      props.block([x, y + 1.22, z], 0.95, 0.56, 0.09, wood);
      const stars = [[-0.31, 0.09], [-0.19, -0.04], [-0.055, 0.014], [0.22, -0.153], [0.14, 0.044], [0.34, 0.14]];
      props.block([x, y + 1.22, z + 0.045], 0.873, 0.482, 0.024, 0x243351);
      const line = stars.map(([u, v]) => [x + u, y + v + 1.22, z + 0.062]);
      props.path(line, 0.011, brass);
      for (const star of line) lamps.oval(star, 0.032, 0.033, 0.025, 0xffd567);
    } else {
      props.block([x, y + 0.21, z], 0.94, 0.42, 0.68, carmine);
      for (const u of [-0.381, 0.381]) props.block([x + u, y + 0.2, z], 0.078, 0.46, 0.708, brass);
      props.block([x, y + 0.436, z], 0.96, 0.04, 0.72, tar);
      props.block([x, y + 0.46, z], 0.83, 0.02, 0.63, chalk);
      props.path([[x - 0.35, y + 0.48, z], [x, y + 0.48, z - 0.12], [x + 0.38, y + 0.48, z + 0.19]], 0.017, carmine);
      for (let k = 0; k < 4; k++) {
        const u = x + 0.275 * sin(k * 1.57),
          v = z + 0.155 * cos(k * 1.57);
        props.oval([u, y + 0.606, v], 0.105, 0.18, 0.104, k % 2 ? seaGreen : chalk);
        props.beam([u, y + 0.74, v], [u, y + 0.83, v], 0.074, brass, 0.068, 8, true);
      }
      props.block([x, y + 0.21, z + 0.35], 0.25, 0.06, 0.02, chalk);
      props.block([x, y + 0.21, z + 0.35], 0.06, 0.25, 0.02, chalk);
    }
  }
  draw(scene, land, mats.shore);
  draw(scene, foliage, mats.leaf);
  draw(scene, props, paint);
  if (lamps.positions.length) draw(scene, lamps, glow, false);
  if (roofs.positions.length) draw(scene, roofs, mats.quay);
  else if (!profile) {
    for (const k of ['map', 'normalMap', 'metallicRoughnessMap']) mats.quay[k]?.dispose();
    mats.quay.dispose();
  }
}

function walker(scene, material, id) {
  const root = scene.addChild(new Object3D());
  const [coat, skin, hair, scarfColor] = [
    [0x1f4162, 0xde9171, 0x23171c, 0xae2826],
    [0xeee1cb, 0x81442c, 0x211117, 0xdd9a37],
    [0x962322, 0xffbe92, 0x9e4229, 0xf7e4d6],
    [0x723e60, 0xa9653e, 0x211515, 0xd8a141],
    [0x283956, 0xf3ae8b, 0x231820, 0xede6d3],
    [0xb55a2e, 0xa65438, 0x392722, 0xfbde9d],
    [0xe0d0b2, 0xad6b4c, 0x66535a, 0x195664],
    [0x39385e, 0xffbf94, 0x21171a, 0x982b32],
  ][id];
  const body = loft();
  // Fitted coat, brocade, sword belt, wrapped scarf and a windswept topknot.
  body.sheet(
    18,
    6,
    (u, v, i, j) => {
      const [h, w, r] = [
        [0.54, 0.265, 0.205],
        [0.59, 0.257, 0.2],
        [0.94, 0.165, 0.125],
        [1.08, 0.173, 0.138],
        [1.35, 0.242, 0.148],
        [1.43, 0.21, 0.13],
        [1.49, 0.102, 0.08],
      ][j];
      return [w * sin(tau * u), h, r * cos(tau * u), 0.85 + 0.22 * v, j === 0 ? brass : coat];
    },
    coat,
  );
  body.beam([0, 0.937, 0], [0, 1.018, 0], 0.178, tar, 0.18, 15, true);
  body.block([0, 0.974, 0.178], 0.134, 0.082, 0.029, brass);
  for (const side of [-1, 1]) {
    body.path(
      [
        [0.18 * side, 1.345, -0.099],
        [0, 1.148, -0.142],
        [-0.18 * side, 1.345, 0.1],
      ],
      0.015,
      brass,
    );
    body.oval([0.209 * side, 1.391, 0], 0.097, 0.075, 0.12, coat);
  }
  body.beam([-0.159, 0.91, 0.145], [-0.278, 0.584, -0.367], 0.046, tar, 0.031, 8, true);
  body.beam([-0.16, 0.95, 0.145], [-0.146, 1.08, 0.32], 0.036, brass, 0.027, 8, true);
  body.oval([0, 1.44, 0], 0.232, 0.106, 0.172, scarfColor, 14, 5);
  body.oval([0, 1.622, 0.008], 0.122, 0.154, 0.121, skin, 12, 8);
  body.oval([0, 1.66, -0.039], 0.136, 0.154, 0.126, hair, 14, 7);
  body.oval([0, 1.72, 0.024], 0.137, 0.094, 0.127, hair, 15, 6);
  switch (id) {
    case 1:
    case 3:
    case 6: {
      const wrap = id === 3 ? 0xe8d8ac : scarfColor;
      for (let j = 0; j < 4; j++)
        body.oval([0, 1.718 + j * 0.041, -0.042], 0.187 - 0.009 * j, 0.066, 0.183 - 0.009 * j, wrap, 12, 5);
      body.beam([-0.076, 1.74, -0.176], [0.101, 1.394, -0.192], 0.076, wrap, 0.045, 6, true);
      if (id !== 1) body.oval([0, 1.539, 0.047], 0.131, 0.11, 0.113, hair, 10, 6);
      else
        for (let j = -1; j <= 1; j++)
          body.line([-0.159, 1.716 + j * 0.012, -0.064], [0.067, 1.822 + j * 0.012, -0.122], 0.011, iron);
      break;
    }
    case 2: {
      for (let j = 0; j < 6; j++) body.oval([0.112 * sin(j), 1.56 - 0.02 * j, -0.13], 0.06, 0.19, 0.063, hair, 9, 5);
      body.beam([0, 1.744, -0.021], [0, 1.9, -0.021], 0.294, iron, 0.174, 3, true);
      body.beam([0, 1.878, -0.021], [0, 1.907, -0.021], 0.19, brass, 0.178, 3, true);
      body.oval([0, 1.914, -0.026], 0.145, 0.055, 0.131, iron, 10, 4);
      break;
    }
    case 5:
      for (let j = 0; j < 10; j++)
        body.oval([0.144 * sin(j), 1.571 - 0.015 * j, -0.104 - 0.05 * cos(j)], 0.05, 0.232, 0.061, hair, 7, 4);
      break;
    case 7:
      body.oval([0, 1.734, -0.041], 0.152, 0.042, 0.167, scarfColor, 12, 4);
      body.path(
        [
          [0.126, 1.72, -0.062],
          [0.157, 1.694, -0.167],
          [0.196, 1.52, -0.25],
        ],
        0.029,
        scarfColor,
      );
      break;
    default:
      body.oval([0, id === 4 ? 1.68 : 1.816, id === 4 ? -0.17 : -0.045], 0.093, 0.086, 0.093, hair, 10, 6);
      body.beam(
        [-0.132, id === 4 ? 1.705 : 1.81, id === 4 ? -0.178 : -0.072],
        [0.178, id === 4 ? 1.692 : 1.794, id === 4 ? -0.178 : -0.072],
        0.01,
        brass,
        0.015,
      );
  }
  for (const side of [-1, 1]) {
    body.oval([0.045 * side, 1.637, 0.124], 0.018, 0.007, 0.006, tar, 6, 3);
    body.oval([side * 0.12, 1.616, -0.006], 0.018, 0.031, 0.018, skin);
  }
  draw(root, body, material);
  const legs = [],
    arms = [];
  for (const side of [-1, 1]) {
    const thigh = loft(),
      shin = loft(),
      arm = loft();
    thigh.beam([0, 0, 0], [0, -0.41, 0], 0.106, iron, 0.077, 10, true);
    shin.beam([0, 0, 0], [0, -0.36, 0], 0.084, tar, 0.065, 9, true);
    shin.beam([0, -0.035, 0], [0, -0.081, 0], 0.089, wood, 0.09, 9, true);
    shin.oval([0, -0.384, 0.044], 0.078, 0.067, 0.142, tar, 9, 4);
    const hip = draw(root, thigh, material).setPosition(0.099 * side, 0.86, 0);
    const knee = draw(hip, shin, material).setPosition(0, -0.41, 0);
    legs.push([hip, knee]);
    arm.beam([0, 0, 0], [side * 0.083, -0.345, 0], 0.102, coat, 0.079, 9, true);
    arm.beam([side * 0.083, -0.34, 0], [side * 0.077, -0.545, 0.206], 0.077, wood, 0.052, 9, true);
    arm.beam([side * 0.079, -0.502, 0.162], [side * 0.078, -0.514, 0.187], 0.062, brass, 0.061, 9, true);
    arm.oval([side * 0.077, -0.583, 0.24], 0.052, 0.074, 0.055, skin);
    arms.push(draw(root, arm, material).setPosition(0.206 * side, 1.36, 0));
  }
  const scarf = loft();
  scarf.sheet(
    3,
    10,
    (u, v) => [
      0.156 * (u - 0.5) + 0.047 * sin(4 * v),
      -0.42 * v - 0.09 * v * v - 0.08 * u * v,
      -0.35 * v + 0.06 * sin(7 * v),
    ],
    scarfColor,
  );
  const tail = draw(root, scarf, material).setPosition(0.083, 1.461, -0.144);
  return (p, y, time) => {
    const move = Math.min(1, p.speed / 4.4);
    const bob = (1 - cos(p.stride * 2)) * 0.027 * move;
    root.setPosition(p.x, y + bob, p.z).setRotation(0.105 * move, p.yaw, 0);
    for (let k = 0; k < 2; k++) {
      const a = p.stride + k * PI;
      const swing = sin(a) * move;
      legs[k][0].setRotation(-0.55 * swing - 0.21 * move, 0, 0);
      legs[k][1].setRotation(move * (0.17 + 0.74 * Math.max(0, -cos(a))), 0, 0);
      arms[k].setRotation(0.46 * swing + 0.052 * sin(time * 2.1), 0, 0);
    }
    tail.setRotation(0.11 * sin(6 * time) + 0.33 * move, 0.15 * sin(time * 4.3), 0);
  };
}

function guidance(scene, material) {
  const outline = loft();
  for (let i = 0; i < 4; i++) {
    const a = PI * 0.5 * i;
    const p = [0.313 * cos(a), 0.41 * sin(a), 0],
      q = [0.313 * cos(a + PI * 0.5), 0.41 * sin(a + PI * 0.5), 0];
    outline.beam(p, q, 0.026, 0xffc340, 0.026, 6, true);
  }
  outline.oval([0, 0, 0], 0.077, 0.097, 0.076, 0xfff8bc);
  const mark = draw(scene, outline, material, false);
  const steps = [];
  for (let i = 0; i < 5; i++) {
    const step = loft();
    step.oval([0, 0, 0], 0.088, 0.085, 0.088, 0xf4a21a);
    steps.push(draw(scene, step, material, false));
  }
  return (s, time) => {
    const { player: p, target } = s;
    const h = groundHeight(s, target.x, target.z);
    const altitude = s.stage === 2 ? 1.37 : s.port === 0 && s.stage === 0 ? 2.58 : 2.17;
    mark.setPosition(target.x, h + altitude + sin(time * 3) * 0.077, target.z).setRotation(0, 0.26 * sin(time * 0.91), 0);
    const gap = hypot(p.x - target.x, p.z - target.z);
    for (let i = 0; i < steps.length; i++) {
      const item = steps[i],
        d = 1.07 + 0.81 * i;
      item.visible = d < gap - 0.69 && !s.near;
      if (!item.visible) continue;
      const x = p.x + ((target.x - p.x) * d) / gap,
        z = p.z + ((target.z - p.z) * d) / gap;
      item.setPosition(x, Math.max(groundHeight(s, x, z), s.water) + 0.14, z).setScale(0.87 + 0.31 * sin(time * 4 - i));
    }
  };
}

export function createShoreView(scene, s) {
  const [, , , , , foam, sun, fog] = palettes[s.port];
  const sky = seaSky(96);
  scene.background = sky;
  scene.environment = sky;
  scene.environmentIntensity = 0.31;
  scene.backgroundIntensity = 0.93;
  scene.fog = { kind: 'linear', color: linearColor3D(fog), near: 21, far: 57 };
  const key = scene.addChild(
    createDirectionalLight3D({ color: sun, intensity: s.port === 3 ? 1.18 : 1.55, castShadow: true }),
  );
  Object.assign(key.shadow, { mapSize: 1024, near: 1, far: 77, extent: 15, normalBias: 0.025, bias: 0.00067, radius: 1.25 });
  key.setPosition(-21, 21, -13).lookAt(0, 0, 0);
  scene.addChild(createHemisphereLight3D({ color: 0xb1deff, groundColor: 0xb08b72, intensity: 0.74 }));
  const bounce = scene.addChild(createDirectionalLight3D({ color: 0xffefd5, intensity: 0.38 }));
  bounce.setPosition(3, 5, 12).lookAt(0, 0, 0);
  const water = createWater3D({
    width: 158,
    depth: 192,
    segments: 85,
    foamWidth: 0.18,
    caustics: 0.14,
    clarity: 0.9,
    thickness: 0.35,
    wavelength: 4,
    amplitude: 0.054,
    rippleStrength: 0.024,
    roughness: 0.21,
    reflectionSize: 0,
  });
  water.material.setColor(foam);
  const waters = foreignWaters[s.port - 4];
  setColor3D(water.material.attenuationColor, waters?.[1] ?? 0x154263);
  water.material.attenuationDistance = waters ? waters[2] * 0.55 : 4.4;
  const tide = tideSurface(water);
  scene.addChild(water);
  const paint = createStandardMaterial3D({ side: 'double', vertexColors: true, roughness: 0.77, metallic: 0.03 });
  const gold = createUnlitMaterial3D({ side: 'double', vertexColors: true });
  buildIsland(scene, s, paint, gold);
  const walk = walker(scene, paint, s.captain),
    guide = guidance(scene, gold);
  // Soft contact at the feet, even when the sun is below the high cliffs.
  const n = 48,
    data = new Uint8Array(n * n * 4);
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = Math.max(0, 1 - hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2);
      data[i++] = 24;
      data[i++] = 19;
      data[i++] = 23;
      data[i++] = Math.round(249 * v);
    }
  const blob = loft();
  blob.sheet(1, 1, (u, v) => [(u - 0.5) * 1.7, 0, (v - 0.5) * 1.56, 1, 0xffffff, [u, v]], 0xffffff);
  const shadow = draw(
    scene,
    blob,
    createUnlitMaterial3D({
      map: new Texture3D({ width: n, height: n, data }),
      side: 'double',
      alphaMode: 'blend',
      depthWrite: false,
    }),
    false,
  );
  shadow.receiveShadow = false;
  let disposed = false;
  return {
    update(s, camera, time = s.t) {
      if (disposed) return;
      water.setPosition(0, s.water, 0);
      water.time = time;
      tide(0, 0.92, true);
      const p = s.player;
      const y = groundHeight(s, p.x, p.z);
      walk(p, y, time);
      const sx = (groundHeight(s, p.x + 0.15, p.z) - groundHeight(s, p.x - 0.15, p.z)) / 0.3;
      const sz = (groundHeight(s, p.x, p.z + 0.15) - groundHeight(s, p.x, p.z - 0.15)) / 0.3;
      shadow.setPosition(p.x, y + 0.04, p.z).setRotation(-Math.atan(sz), 0, Math.atan(sx));
      guide(s, time);
      const portrait = camera.aspect < 1;
      camera.fov = portrait ? 55 : 46;
      camera.near = 0.17;
      camera.far = 120;
      const x = p.x * 0.92,
        z = p.z - (portrait ? 1.34 : 2.68);
      const d = portrait ? 1.36 : 1;
      camera.setPosition(x, 1 + (portrait ? 6.2 : 5.0) * d, p.z + 8.7 * d).lookAt(x, 0.92, z);
      camera.updateViewMatrices();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      water.dispose();
      disposeSubtree3D(scene);
    },
  };
}
