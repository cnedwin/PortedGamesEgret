import { quayRows } from './sea-pigments.mjs';
import { Attribute3D } from '@egret/engine/world3d';

// Salvage and coastal finds use the same one-draw loft as the ship. Dimensions
// here are relative to the lookout patch, +Y up, +Z towards the approaching boat.
const { sin, cos, PI } = Math;
const both = [-1, 1];
const oak = 0x88442b, pine = 0xce894a, pitch = 0x392b2a, flax = 0xf1cf89, cream = 0xffefc6;
const brass = 0xffb346, copper = 0x9c542e, verdigris = 0x328577, tile = 0x284d63;
const cloth = [0x2fd5b5, 0xe6572a, 0x427fdc, 0xffb232];

// Reuse the quay's relief and roughness atlas. A triangle stays on one
// swatch because the loft splits strips at every change of pigment.
export function weathered(b) {
  const geometry = b.build();
  const uv = new Float32Array(geometry.vertexCount * 2);
  for (let i = 0; i < b.pigments.length; i++) {
    const c = b.pigments[i];
    const wood = c === oak || c === pitch || c === pine;
    const cell = wood ? 2 : c === flax ? 7 : c === tile || c === copper ? 1 : 4;
    const x = b.positions[i * 3], y = b.positions[i * 3 + 1], z = b.positions[i * 3 + 2];
    const u = (wood ? y : x) + 0.39 * z, v = (wood ? x : y) - 0.53 * z;
    uv[i * 2] = ((cell % 4) + 0.5 + 0.432 * sin(u * 2.8)) / 4;
    uv[i * 2 + 1] = ((cell >> 2) + 0.5 + 0.432 * sin(v * 2.5)) / quayRows;
  }
  geometry.setAttribute('uv', new Attribute3D(uv, 2));
  return geometry;
}

function post(b, x, y, z, r, h, c, top = r) {
  b.beam([x, y, z], [x, y + h, z], r, c, top, 10, true);
}

// Offset panels keep the swallowtail visible past the ribs, even from above.
function pennant(b, x, y, z, tint) {
  b.beam([x, y - 0.48, z], [x, y, z], 0.021, pitch, 0.014);
  b.oval([x, y, z], 0.037, 0.045, 0.037, brass, 6, 3);
  for (let i = 0; i < 3; i++) {
    b.sheet(6, 1, (u, v) => {
      const t = (i + v) / 3;
      return [x - (0.43 - 0.21 * Math.min(t, 1 - t)) * u, y - 0.034 - 0.21 * t - 0.034 * u, z + 0.055 * sin(7 * u)];
    }, i === 1 ? cream : tint);
  }
}

function hull(b) {
  // Sagged keel, broken ribs and a dipped sheer line. Open up the starboard
  // bulwark so the cargo can also be read from a low chase camera.
  function frame(i, s, h) {
    const x = -1.01 + i * 0.204;
    return [x, -0.2 + h + 0.24 * x * x - 0.1 * s, s * (0.45 + 0.16 * h - x * x * 0.33) - 0.05 * h];
  }
  for (let i = 0; i < 10; i++) {
    b.panel(frame(i, 1, 0.38), frame(i, -1, 0.38), frame(i + 1, -1, 0.38), frame(i + 1, 1, 0.38), i % 2 ? pine : oak);
    for (const s of both) {
      const count = s > 0 && i >= 2 && i < 8 ? 3 : 5;
      for (let j = 0; j < count; j++) {
        const y = 0.121 * j;
        b.panel(frame(i, s, y), frame(i + 1, s, y), frame(i + 1, s, y + 0.12), frame(i, s, y + 0.12), j === 3 ? copper : j % 2 ? oak : pitch);
      }
      b.beam(frame(i, s, 0), frame(i, s, 0.135 * count + 0.06 * sin(5 * i)), 0.036, pine, 0.024, 5, true);
      b.line(frame(i, s, count * 0.121), frame(i + 1, s, count * 0.121), 0.024, brass);
    }
  }
  for (const end of [0, 10]) {
    b.panel(frame(end, 1, 0), frame(end, -1, 0), frame(end, -1, 0.605), frame(end, 1, 0.605), oak);
    b.line(frame(end, 1, 0.605), frame(end, -1, 0.605), 0.035, pine);
  }
}

export function shipwreck(b, id) {
  hull(b);
  const x = 0.65;
  post(b, x, 0.16, -0.13, 0.064, 1.08, oak, 0.037);
  for (const y of [0.72, 0.78, 1.15]) post(b, x, y, -0.13, 0.055, 0.035, flax);
  b.line([-0.99, 0.72, -0.15], [x, 1.13, -0.13], 0.011, flax);
  b.line([x, 1.16, -0.13], [0.98, 0.57, 0.19], 0.012, flax);
  pennant(b, x, 1.56, -0.13, cloth[id - 8]);
  if (id === 8) {
    // Celadon pieces with dark interiors, glazed lips and graduated feet.
    for (let i = 0; i < 3; i++) {
      const x = -0.42 + 0.45 * i, z = i === 1 ? 0.22 : 0.08;
      for (let j = 0; j < 4 - i; j++) {
        const y = 0.22 + 0.124 * j;
        post(b, x, y, z, 0.09, 0.15, 0x43aba3, 0.202);
        post(b, x, y + 0.15, z, 0.207, 0.026, 0xb6ffdb);
        post(b, x, y + 0.176, z, 0.164, 0.003, verdigris);
      }
    }
  } else if (id === 9) {
    // A rudder blade with a square-holed cash coin, lashed to its stock.
    b.beam([-0.48, 0.14, 0.19], [-0.65, 1.05, 0.09], 0.07, oak, 0.048, 6, true);
    for (let i = 0; i < 4; i++) b.block([-0.448 + i * 0.134, 0.54, 0.11], 0.13, 0.85 - 0.12 * i, 0.12, i % 2 ? oak : pine);
    for (const y of [0.36, 0.76]) b.block([-0.32, y, 0.188], 0.64, 0.045, 0.032, pitch);
    b.beam([-0.22, 0.56, 0.16], [-0.22, 0.56, 0.24], 0.16, brass, 0.16, 16, true);
    b.block([-0.22, 0.56, 0.247], 0.1, 0.1, 0.018, pitch);
  } else if (id === 10) {
    b.block([-0.16, 0.39, 0.075], 0.96, 0.37, 0.57, oak);
    b.block([-0.16, 0.72, -0.21], 0.97, 0.52, 0.086, pitch);
    b.block([-0.16, 0.74, -0.159], 0.81, 0.36, 0.025, pine);
    for (const dx of [-0.51, 0.19]) {
      b.block([dx, 0.39, 0.075], 0.066, 0.39, 0.59, brass);
      b.block([dx, 0.72, -0.21], 0.066, 0.536, 0.094, brass);
    }
    for (let j = 0; j < 3; j++) b.oval([-0.38 + 0.22 * j, 0.56, 0.08], 0.19, 0.132, 0.21, j % 2 ? 0x538bff : 0x3145a8);
    b.oval([-0.16, 0.49, 0.373], 0.084, 0.08, 0.032, 0xff4521);
  } else {
    for (let j = 0; j < 6; j++) {
      const y = 0.34 + j * 0.073, z = j % 2 ? 0.2 : -0.03;
      b.beam([-0.67, y, z], [0.4, y + 0.1, z + 0.07], 0.104, j % 2 ? pine : oak, 0.102, 8, true);
    }
    for (const dx of [-0.49, 0.194]) {
      b.path([[dx, 0.26, 0.36], [dx, 0.82, 0.34], [dx, 0.83, -0.15], [dx, 0.26, -0.21]], 0.036, flax);
    }
  }
}

// Each land discovery carries its original port number. The four colours
// still mark the old families, but the visible relic follows the local story.
function slip(b, port, rock, sand) {
  const timber = [5, 15, 18, 26].includes(port);
  for (let row = 0; row < 6; row++) {
    const z = 0.64 - row * 0.18;
    b.block([-0.11, 0.04 + row * 0.065, z], 0.89, 0.15, 0.177, timber ? pine : row % 2 ? rock : sand);
  }
  for (const s of both) {
    const x = -0.11 + 0.44 * s;
    b.beam([x, 0.14, 0.7], [x, 0.47, -0.28], 0.039, timber ? pitch : cream);
    if (port === 19 || port === 9) continue;
    post(b, x, 0.17, -0.23, 0.042, 0.92, oak);
    b.line([x, 1.04, -0.23], [x, 0.19, 0.62], 0.015, flax);
    for (let i = 0; i < 4; i++) {
      b.beam([-0.11, 0.18 + i * 0.067, 0.54 - i * 0.18], [x, 0.34 + i * 0.11, 0.55 - i * 0.18], 0.032, pine, 0.024);
    }
  }
  if (port === 19 || port === 9) {
    // Mason's ramp and the stepped channel.
    for (const s of both) b.block([-0.11 + 0.54 * s, 0.44, -0.15], 0.21, 0.49, 0.51, rock);
    if (port === 9) b.panel([-0.24, 0.125, 0.71], [0.02, 0.125, 0.71], [0.02, 0.47, -0.26], [-0.24, 0.47, -0.26], 0x5dd6db);
    return;
  }
  b.beam([-0.67, 1.04, -0.23], [0.46, 1.04, -0.23], 0.052, oak);
  if (port === 15 || port === 18) {
    const ramp = port === 15;
    for (let i = 0; i < 5; i++) {
      const x = -0.35 + 0.122 * i;
      if (ramp) b.beam([x, 0.12, 0.757], [x, 0.51, -0.23], 0.058, i % 2 ? pine : oak, 0.059, 7, true);
      else b.path([[x, 1.04, -0.23], [x, 0.71, -0.14], [x, 0.56, 0.06]], 0.028, oak);
    }
  }
  if (port === 2 || port === 26) {
    b.beam([-0.11, 1.06, -0.28], [-0.11, 1.06, -0.14], 0.16, copper, 0.16, 12, true);
    b.line([-0.11, 0.94, -0.13], [-0.11, 0.62, -0.13], 0.014, flax);
    b.oval([-0.11, 0.65, -0.13], 0.06, 0.092, 0.072, brass);
    b.beam([-0.11, 1.06, -0.14], [-0.11, 1.06, -0.08], 0.064, brass, 0.044, 8, true);
    if (port === 26) b.block([-0.11, 0.535, 0.06], 0.362, 0.242, 0.29, pine);
  }
}

function arch(b, port, rock, sand) {
  // The inner arch and intrados are open. Missing corner blocks reveal the
  // thickness of the wall, and the steps continue below the tide.
  const x = -0.12;
  for (let i = 0; i < 4; i++) {
    b.block([x, 0.02 + 0.067 * i, 0.58 - i * 0.144], 0.87 + 0.045 * i, 0.18, 0.145, i % 2 ? rock : sand);
  }
  for (const s of both) {
    for (let i = 0; i < 4; i++)
      b.block([x + 0.395 * s, 0.31 + i * 0.118, -0.11], i === 3 ? 0.28 : 0.225, 0.113, 0.43, i % 2 ? sand : rock);
    for (let i = 0; i < (s === 1 ? 2 : 3); i++)
      b.block([x + 0.6 * s, 0.28 + 0.153 * i, -0.12], 0.18, 0.146, 0.34, rock);
  }
  for (let i = 0; i < 11; i++) {
    const p = (edge, outer, z) => {
      const a = PI * (i + (edge ? 0.99 : 0.01)) / 11, r = outer ? (i === 5 ? 0.56 : 0.502) : 0.285;
      return [x + r * cos(a), 0.722 + r * sin(a), z];
    };
    const c = i === 5 ? brass : i % 2 ? sand : rock;
    for (const z of [0.1, -0.32]) b.panel(p(0, 0, z), p(0, 1, z), p(1, 1, z), p(1, 0, z), c);
    for (const r of [0, 1]) b.panel(p(0, r, 0.1), p(1, r, 0.1), p(1, r, -0.32), p(0, r, -0.32), c, r ? 1 : 0.6);
  }
  if (port === 10 || port === 1) {
    b.line([x, 1, -0.04], [x, 0.76, -0.04], 0.012, pitch);
    post(b, x, 0.58, -0.04, 0.124, 0.18, port === 10 ? cream : brass, 0.047);
  }
}

function vat(b, x, z, c) {
  post(b, x, 0.2, z, 0.164, 0.32, copper, 0.214);
  for (const h of [0.35, 0.496]) post(b, x, h, z, h === 0.35 ? 0.2 : 0.228, 0.046, pitch);
  post(b, x, 0.54, z, 0.185, 0.005, c);
}

function bough(b, x, y, z, h) {
  for (const s of both) {
    const start = [x, y + h * 0.66, z];
    b.beam([x + s * 0.23, y, z + s * 0.12], start, 0.029, oak, 0.057);
    b.beam(start, [x + s * 0.16, y + h, z], 0.048, oak, 0.021);
    for (let i = 0; i < 3; i++) {
      b.oval([x + s * (0.12 + i * 0.058), y + h + 0.065 * (i === 0) + s * 0.06, z + 0.111 * cos(i * 3)], 0.2, 0.118, 0.21, i === 0 ? 0x9ec458 : 0x43884b, 6, 3);
    }
  }
}

function scaffold(b, port) {
  for (const s of both) {
    const x = -0.08 + s * 0.51;
    post(b, x, 0.1, -0.11, 0.054, 0.98, oak);
    b.line([x, 0.7, -0.11], [x - 0.21 * s, 0.98, -0.11], 0.031, pine);
    for (const y of [0.24, 0.91]) post(b, x, y, -0.11, 0.063, 0.041, flax);
  }
  b.beam([-0.7, 1, -0.11], [0.53, 1, -0.11], 0.05, pine);
  if (port === 13 || port === 4) {
    for (let i = 0; i < 7; i++) {
      const x = -0.461 + 0.125 * i, y = 0.36 + (x + 0.08) ** 2;
      b.line([x, y, 0], [x, 1, -0.11], 0.009, flax);
      if (port === 13) {
        if (i < 6) {
          b.line([x, y, 0], [x + 0.125, 1, -0.11], 0.007, flax);
          b.line([x + 0.125, y, 0], [x, 1, -0.11], 0.007, flax);
        }
        b.oval([x, y, 0], 0.028 + 0.006 * i, 0.056, 0.052, copper, 6, 3);
        b.line([-0.56, y, 0.01], [0.42, y, 0.01], 0.008, flax);
      }
    }
    if (port === 4) {
      for (let j = 0; j < 3; j++) {
        b.beam([-0.45, 0.32, 0.14 + 0.09 * j], [0.22, 0.32, 0.14 + 0.09 * j], 0.038, flax, 0.038, 6, true);
      }
      b.block([-0.13, 0.24, 0.23], 0.82, 0.12, 0.38, tile);
    }
    return;
  }
  for (const s of both) {
    const roof = (u, v) => [-0.08 + 0.74 * u, 1.27 - v * 0.29, -0.1 + s * v * 0.43];
    b.panel(roof(-1, 0), roof(1, 0), roof(1, 1), roof(-1, 1), port === 14 ? tile : copper);
    for (let i = -4; i <= 4; i++) b.line(roof(i / 4, 0), roof(i / 4, 1), 0.018, port === 14 ? verdigris : pine);
  }
  if (port === 6 || port === 22) {
    b.line([-0.08, 1, 0.02], [-0.08, 0.77, 0.02], 0.018, flax);
    if (port === 22) post(b, -0.08, 0.52, 0.02, 0.188, 0.26, brass, 0.08);
    else {
      b.line([-0.44, 0.8, 0.02], [0.28, 0.8, 0.02], 0.024, brass);
      for (const x of [-0.38, 0.22]) {
        for (const s of both) b.line([x, 0.8, 0.02], [x + 0.132 * s, 0.536, 0.02], 0.011, flax);
        b.oval([x, 0.535, 0.02], 0.148, 0.056, 0.16, brass);
      }
    }
  }
  if (port === 20) {
    vat(b, -0.07, 0.21, cream);
    for (const s of both) b.beam([s * 0.32, 0.58, 0.27], [-0.07, 0.56, 0.13], 0.019, pine, 0.009);
  }
  if (port === 17) {
    b.block([-0.09, 0.39, 0.13], 0.44, 0.34, 0.26, 0x857664);
    b.oval([-0.09, 0.445, 0.261], 0.068, 0.064, 0.015, pitch);
    b.path([[-0.09, 0.44, 0.265], [-0.09, 0.66, 0.33], [0.2, 0.77, 0.01], [0.32, 0.99, -0.094]], 0.021, flax);
  }
  if (port === 23) {
    for (let i = 0; i < 7; i++) b.block([-0.49 + 0.139 * i, 0.405, 0], 0.132, 0.43, 0.08, i % 2 ? pine : oak);
    b.block([-0.09, 0.631, 0.03], 1.1, 0.072, 0.175, pine);
    for (const s of both) {
      b.beam([0.13, 0.73, 0.15], [0.13 + 0.167 * s, 0.819, 0.095], 0.036, cream, 0.004);
    }
    b.oval([0.13, 0.73, 0.15], 0.04, 0.045, 0.088, cream, 6, 3);
  }
  if (port === 14) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++)
    b.block([-0.42 + i * 0.14, 0.32 + j * 0.145, 0], 0.137, 0.14, 0.11, (i + j) % 2 ? cream : 0x3867bf);
}

function beacon(b, port, sand) {
  const x = -0.13;
  post(b, x, 0.16, 0, 0.417, 0.56, port === 0 ? 0xc46636 : sand, 0.29);
  post(b, x, 0.71, 0, 0.348, 0.074, port === 8 ? brass : pitch);
  post(b, x, 0.78, 0, 0.174, 0.285, port === 0 ? 0x703525 : port === 8 ? 0xff8426 : 0xffcc54, 0.135);
  if (port === 0) {
    post(b, x, 1.025, 0, 0.195, 0.07, pitch);
    for (let i = 0; i < 5; i++) {
      const r = 0.406 - 0.023 * i;
      post(b, x, 0.226 + 0.102 * i, 0, r + 0.006, 0.086, i % 2 ? 0xb85b36 : 0x9b492d, r - 0.009);
    }
    post(b, x, 1.095, 0, 0.131, 0.005, 0x1b171a);
    b.block([x, 0.33, 0.384], 0.229, 0.25, 0.042, pitch);
    b.oval([x, 0.46, 0.346], 0.112, 0.096, 0.032, pitch);
    for (const s of both) b.line([x + s * 0.21, 0.35, 0.309], [x + s * 0.14, 0.716, 0.259], 0.019, pitch);
    return;
  }
  if (port === 8) {
    for (const s of both) {
      b.path([[x + 0.147 * s, 0.83, 0], [x + 0.32 * s, 0.92, 0], [x + 0.33 * s, 1.109, 0], [x + 0.187 * s, 1.03, 0]], 0.025, copper, 6);
    }
    post(b, x, 1.065, 0, 0.195, 0.065, copper, 0.237);
    b.oval([x, 1.144, 0], 0.129, 0.081, 0.13, brass);
    for (const s of both) b.line([x + s * 0.05, 1.165, 0], [x + s * 0.13, 1.44, 0], 0.013, pitch);
    return;
  }
  for (let i = 0; i < 6; i++) post(b, x + 0.22 * sin(PI * i / 3), 0.78, 0.22 * cos(PI * i / 3), 0.018, 0.28, oak);
  post(b, x, 1.06, 0, 0.333, 0.23, port === 7 ? tile : verdigris, 0.031);
  b.oval([x, 1.31, 0], 0.05, 0.06, 0.05, brass, 6, 3);
}

const sites = [
  'kiln', 'arch', 'ribs', 'dye', 'lines', 'slip', 'scale', 'lamp',
  'incense', 'channel', 'arch', 'lamp', 'arch', 'net', 'tiles', 'slip',
  'dye', 'shed', 'ribs', 'steps', 'drum', 'dye', 'bell', 'hide',
  'dye', 'view', 'hoist', 'circle',
];

export function coastalFind(b, port) {
  const stone = [0xb77651, 0xd19c71, 0x586778, 0xa17c62][port % 4], sand = [0xedd59d, 0xfad79b, 0xa3acb0, 0xedad71][port % 4];
  // Broken tide shelf. The underside extends into the wave troughs.
  post(b, 0, -0.34, -0.05, 0.83, 0.55, stone, 0.71);
  for (let i = 0; i < 15; i++) {
    const a = 2 * PI * i / 15, r = 0.744 + 0.049 * sin(17 * i + port);
    b.oval([r * cos(a), 0.008 + 0.07 * sin(i * 7 + port), 0.82 * r * sin(a)], 0.24, 0.176, 0.21, i % 3 ? stone : sand, 6, 3);
  }
  for (let j = 0; j < 6; j++) {
    const x = 0.66 * cos(j * 2.2 + port), z = 0.54 * sin(j * 2.2 + port);
    for (let k = -2; k <= 2; k++) {
      b.beam([x, 0.149, z], [x + k * 0.052, 0.29 + 0.088 * cos(k), z + 0.05 * cos(k * 4)], 0.023, k % 2 ? 0x476836 : 0x99a741, 0.002, 4);
    }
  }
  switch (sites[port]) {
    case 'arch':
      arch(b, port, stone, sand);
      if (port === 12) bough(b, -0.56, 0.16, -0.28, 0.68);
      break;
    case 'slip': case 'ribs': case 'steps': case 'channel': case 'hoist':
      slip(b, port, stone, sand);
      break;
    case 'lamp': case 'incense': case 'kiln':
      beacon(b, port, sand);
      break;
    case 'circle': case 'view':
      for (let i = 0; i < 9; i++) {
        const a = 0.26 + i * PI / 5;
        const h = (port === 27 ? 0.5 : 0.23) + 0.21 * cos(a * 2) - 0.22 * sin(a);
        post(b, 0.545 * cos(a), 0.135, 0.545 * sin(a), 0.104, Math.max(h, 0.19), stone, 0.086);
      }
      post(b, 0, 0.149, 0, 0.321, 0.12, port === 27 ? tile : oak);
      for (let i = 0; i < 8; i++) b.line([0, 0.28, 0], [0.3 * cos(PI * i / 4), 0.28, 0.3 * sin(PI * i / 4)], 0.019, brass);
      break;
    case 'dye':
      for (let i = 0; i < 3; i++) vat(b, 0.24 - i * 0.34, 0.31 - i * 0.22, [0xd0282b, 0x824b31, 0x9ebd62, 0x3854a7][port === 24 ? 0 : port === 16 ? 2 : port % 4]);
      if (port === 3) bough(b, -0.26, 0.32, -0.18, 0.69);
      else {
        scaffold(b, port);
        b.sheet(6, 5, (u, v) => [-0.41 + u * 0.46, 0.99 - 0.42 * v - 0.05 * sin(PI * u), 0.02 + 0.05 * sin(16 * u)],
          port === 24 ? 0xd23828 : port === 16 ? 0x9eb344 : 0xab6934);
      }
      break;
    default:
      scaffold(b, port);
  }
  for (let i = 0; i < 3; i++) {
    b.oval([-0.53 + 0.31 * i, 0.182, 0.61], 0.034, 0.021, 0.03, cream, 5, 3);
  }
  pennant(b, 0.613, 1.46, 0.37, cloth[port % 4]);
  post(b, 0.613, 0.057, 0.37, 0.034, 1, oak);
}
