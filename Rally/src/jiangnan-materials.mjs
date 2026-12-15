// Painted architectural details share a 4 x 4 atlas. Edges are filled right
// to the gutter so the smallest mip levels don't acquire bright seams.
import { canvasTexture, scatterSource } from './shapes.mjs';

export const SILKS = ['茶', '绸', '酒', '墨', '伞', '香'];
const BRANDS = ['听雨楼', '织云坊', '春水酿', '映月斋', '竹影堂', '桂香阁'];

const brush = (size) => `700 ${size}px "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "Noto Serif SC", serif`;

function wash(c, top, middle, bottom) {
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top);
  g.addColorStop(0.52, middle);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
}

function frame(c, inset, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.strokeRect(inset, inset, 256 - 2 * inset, 256 - 2 * inset);
}

function lattice(c, cool) {
  wash(c, '#432631', cool ? '#88a6a1' : '#ffd695', cool ? '#445153' : '#c16135');
  frame(c, 10, 23, '#482628');
  frame(c, 20, 4, '#a35e39');
  for (let n = 0; n < 2; n++) {
    c.fillStyle = '#5d3128';
    for (let x = 47; x < 230; x += 27) {
      c.fillRect(x - 2, 20, 4, 216);
      c.fillRect(x - 10, 20, 20, 7);
      c.fillRect(x - 10, 229, 20, 7);
    }
    for (const x of [48, 208]) c.fillRect(20, x - 3, 216, 6);
    c.translate(256, 0);
    c.rotate(Math.PI / 2);
  }
  c.translate(128, 128);
  c.rotate(Math.PI / 4);
  c.fillStyle = '#743629';
  c.fillRect(-28, -28, 56, 56);
  c.strokeStyle = '#dda15c';
  c.lineWidth = 3;
  c.strokeRect(-23, -23, 46, 46);
  c.rotate(-Math.PI / 4);
  c.font = brush(30);
  c.fillStyle = '#f9db8b';
  c.fillText('吉', 0, 1);
}

function tiles(c, random) {
  // Long ribs with shorter, overlapping curved roll tiles.
  for (let x = -4; x < 256; x += 8) {
    const roll = c.createLinearGradient(x, 0, x + 8, 0);
    roll.addColorStop(0, '#192231');
    roll.addColorStop(0.26, '#56646a');
    roll.addColorStop(0.4, '#93a2a4');
    roll.addColorStop(0.51, '#334756');
    roll.addColorStop(1, '#162436');
    c.fillStyle = roll;
    c.fillRect(x, 0, 8, 256);
    for (let y = 0; y < 256; y += 24) {
      c.fillStyle = random() > 0.5 ? '#e0e6d60f' : '#00092129';
      c.fillRect(x, y, 8, 23);
      c.fillStyle = '#1b2733';
      c.fillRect(x, y + 22, 8, 2);
      c.fillStyle = '#95a09d';
      c.fillRect(x + 1, y + 21, 3, 1);
    }
  }
}

function plaster(c, random) {
  wash(c, '#897c71', '#f5efdb', '#b6b4a1');
  for (let i = 0; i < 920; i++) {
    const x = random() * 256,
      y = random() * 256;
    c.fillStyle = random() > 0.52 ? '#fff8d919' : '#4739280c';
    c.fillRect(x, y, random() * 13, 0.8 + random() * 2.8);
    if (i < 150) c.fillRect(x, 0, random() * 2.5, 64 * random());
  }
}

function stone(c, random) {
  c.fillStyle = '#363d40';
  c.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    for (let x = -(row % 2) * 64; x < 256; x += 128) {
      c.fillStyle = ['#748280', '#536364', '#576667', '#647173'][Math.floor(random() * 4)];
      c.fillRect(x + 1, y + 1, 126, 30);
      c.fillStyle = '#b6b8a8';
      c.fillRect(x + 1, y + 1, 126, 1);
    }
  }
}

function wood(c, random) {
  wash(c, '#3d2530', '#a35c34', '#47242b');
  for (let x = 0; x < 256; x += 32) {
    c.fillStyle = '#361c21';
    c.fillRect(x, 0, 3, 256);
    c.fillStyle = '#e5975b8c';
    c.fillRect(x + 3, 0, 1.5, 256);
    for (let i = 0; i < 24; i++) {
      c.fillStyle = random() < 0.5 ? '#281a211a' : '#ffc0881a';
      c.fillRect(x + random() * 32, random() * 256, 1, random() * 140);
    }
  }
  frame(c, 15, 9, '#502123');
  frame(c, 21, 2, '#c5834f');
}

function silk(c, i, signs, shops) {
  const tint = ['#4d8a80', '#df5940', '#e68b32', '#2c5672', '#ac3840', '#86739b'][i];
  wash(c, '#481b29', tint, tint);
  frame(c, 12, 4, '#ffcf84');
  frame(c, 20, 1.5, '#ffcc87');
  c.strokeStyle = '#ffdc94';
  c.lineWidth = 2;
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.ellipse(128, 119, 88 - j * 7, 54 - j * 4, 0, 0, 2 * Math.PI);
    c.stroke();
    for (const y of [20, 236]) {
      c.beginPath();
      c.ellipse(128, y, 80 - j * 20, 26 - j * 7, 0, 0, 2 * Math.PI);
      c.stroke();
    }
  }
  c.fillStyle = '#fff0bc';
  c.font = brush(126);
  c.save();
  c.translate(128, 122);
  c.scale(1, 0.52);
  c.fillText(signs[i], 0, 0);
  c.restore();
  c.font = brush(28);
  c.fillText(shops[i], 128, 197);
}

function boards(c, row, shops) {
  for (let j = 0; j < 3; j++) {
    const y = Math.round((j * 256) / 3);
    c.fillStyle = row ? '#571d21' : '#172e39';
    c.fillRect(0, y, 256, 86);
    c.strokeStyle = '#d79650';
    c.lineWidth = 3;
    c.strokeRect(7, y + 7, 242, 71);
    c.strokeStyle = '#795733';
    c.lineWidth = 1;
    c.strokeRect(12, y + 12, 232, 61);
    c.fillStyle = '#ffdc93';
    c.font = brush(47);
    [...shops[row * 3 + j]].forEach((letter, i) => c.fillText(letter, 128 + (i - 1) * 62, y + 44));
    for (const x of [24, 232]) {
      c.save();
      c.translate(x, y + 43);
      c.rotate(Math.PI / 4);
      c.fillRect(-5, -5, 10, 10);
      c.restore();
    }
  }
}

export function townAtlas(id) {
  const autumn = id === 'longjing',
    night = id === 'qiantang';
  const signs = autumn ? '茶桂茗秋泉栗' : night ? '潮灯舟鱼月酒' : SILKS;
  const shops = autumn
    ? ['龙井茶', '桂花坊', '品茗居', '秋山阁', '虎跑泉', '炒栗铺']
    : night
      ? ['观潮楼', '花灯铺', '画舫坊', '鱼市街', '望月阁', '醉江楼']
      : BRANDS;
  const random = scatterSource(1366);
  return canvasTexture(
    1024,
    1024,
    (c) => {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (let i = 0; i < 16; i++) {
        c.save();
        c.translate((i % 4) * 256, Math.floor(i / 4) * 256);
        c.beginPath();
        c.rect(0, 0, 256, 256);
        c.clip();
        if (i === 0) {
          c.fillStyle = '#ffffff';
          c.fillRect(0, 0, 256, 256);
        } else if (i === 1) plaster(c, random);
        else if (i === 2) tiles(c, random);
        else if (i === 3 || i === 4) lattice(c, i === 4);
        else if (i === 5) stone(c, random);
        else if (i === 6) wood(c, random);
        else if (i === 7) {
          wash(c, '#1c202c', '#39444b', '#1e2530');
          for (let x = 0; x < 256; x += 8) {
            c.fillStyle = '#85745a';
            c.fillRect(x, 144, 3, 74);
            c.fillStyle = '#ad9065';
            c.fillRect(x, 84, 5, 9);
          }
        } else if (i < 14) silk(c, i - 8, signs, shops);
        else boards(c, i - 14, shops);
        c.restore();
      }
    },
    { anisotropy: 4, name: 'Jiangnan painted woodwork' },
  );
}

// Scalloped ochre silt, thin wet edges and pairs of rain rings. The main
// patch has a mean radius of 198px to coincide with the simulation circle.
export function mudPatch() {
  const random = scatterSource(1258);
  return canvasTexture(
    512,
    512,
    (c) => {
      c.translate(256, 256);
      function puddle(x, y, r, seed) {
        c.beginPath();
        for (let k = 0; k < 128; k++) {
          const a = (k * Math.PI) / 64;
          const radius =
            r *
            (1 +
              0.055 * Math.sin(a * 6 + seed) +
              0.061 * Math.cos(a * 3 - seed) +
              0.034 * Math.sin(a * 14 + seed) +
              0.013 * Math.cos(a * 27));
          c.lineTo(x + radius * Math.sin(a), y + radius * Math.cos(a));
        }
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#4e3734';
      puddle(0, 0, 198, 1);
      c.fillStyle = '#8f583a';
      puddle(1, -1, 193, 1);
      const g = c.createLinearGradient(0, -182, 0, 190);
      g.addColorStop(0, '#693e33');
      g.addColorStop(0.53, '#925e42');
      g.addColorStop(1, '#593d37');
      c.fillStyle = g;
      puddle(2, -6, 174, 2.3);
      c.save();
      c.clip();
      for (let i = 0; i < 12; i++) {
        const x = (random() - 0.5) * 312,
          y = (random() - 0.5) * 312;
        const radius = 8 + random() * 32;
        for (const dy of [0, 2]) {
          c.strokeStyle = dy ? '#f9d4ac88' : '#29151a99';
          c.lineWidth = dy ? 1.85 : 2.65;
          c.beginPath();
          c.arc(x, y + dy, radius, 0.2, Math.PI * 1.83);
          c.stroke();
          c.beginPath();
          c.arc(x, y + dy, radius * 0.63, 2.08, Math.PI * 2.26);
          c.stroke();
        }
      }
      c.restore();
      for (let i = 0; i < 75; i++) {
        const theta = random() * Math.PI * 2,
          d = 179 + random() * 61;
        c.fillStyle = i % 3 ? '#5f3e32' : '#754831';
        c.beginPath();
        c.ellipse(d * Math.sin(theta), d * Math.cos(theta), 2 + 6 * random(), 3 + 8 * random(), -theta, 0, 2 * Math.PI);
        c.fill();
      }
    },
    { name: 'Mud and rain', wrapS: 'clamp', wrapT: 'clamp', anisotropy: 4 },
  );
}

// One bay between bamboo ribs, repeated around the lantern. The thin gold
// and red bands follow the shape of the paper instead of adding new rings.
export function ribbedSilk() {
  return canvasTexture(
    64,
    128,
    (c) => {
      const wash = c.createLinearGradient(0, 0, 64, 0);
      wash.addColorStop(0, '#903129');
      wash.addColorStop(0.04, '#e2ab74');
      wash.addColorStop(0.13, '#f1d4b2');
      wash.addColorStop(0.5, '#fff5e8');
      wash.addColorStop(0.87, '#f1d4b2');
      wash.addColorStop(0.96, '#e2ab74');
      wash.addColorStop(1, '#903129');
      c.fillStyle = wash;
      c.fillRect(0, 0, 64, 128);
      for (let y = 23; y <= 102; y += 4) {
        c.fillStyle = '#922d252d';
        c.fillRect(0, y, 64, 1);
      }
      for (const y of [19, 105]) {
        c.fillStyle = '#621b12';
        c.fillRect(0, y, 64, 2);
        c.fillStyle = '#ffd48b';
        c.fillRect(0, y + 2, 64, 1);
      }
    },
    { wrapS: 'clamp', wrapT: 'clamp', name: 'Lantern ribs' },
  );
}
