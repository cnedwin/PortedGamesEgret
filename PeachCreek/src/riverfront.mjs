import { groveTree, pleasureBoat, roadsideLantern } from './county-landscape.mjs';

// The south quay is outside every buildable parcel. No scenic feature claims a plot.
const docks = [1286, 1360, 1600, 1674];
const lamps = [750, 868, 986, 1104, 1222, 1418, 1542, 1738, 1856, 1974, 2092, 2210];
export const quayCenter = id => docks[id] ?? 1480;
function display(state, id) {
  const n = state.neighbors?.[id]?.tile;
  return Number.isInteger(n) && Math.floor(n / 6) === id && state.mail?.[id]?.album?.includes(n) ? n : null;
}
export function landmarkKey(state) {
  return JSON.stringify([state.rank, ...docks.map((_, id) => display(state, id))]);
}

function post(g, x, y, color) {
  g.fillStyle = '#3d301ed1';
  g.fillRect(x - 3, y, 6, 17);
  g.fillStyle = color;
  g.fillRect(x - 2, y - 1, 4, 15);
  g.fillStyle = '#efd592';
  g.fillRect(x - 3, y - 2, 6, 3);
}

function garland(g, x, y, span, rank) {
  g.strokeStyle = '#674733';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x, y); g.quadraticCurveTo(x + span / 2, y + 23, x + span, y); g.stroke();
  for (let i = 1; i < 6; i++) {
    const t = i / 6, a = x + t * span, b = y + t * (1 - t) * 46;
    g.fillStyle = '#7f3623';
    g.fillRect(a - 1, b, 2, 17);
    g.fillStyle = i % 2 || rank < 6 ? '#d55030' : '#f2b248';
    g.beginPath();
    g.ellipse(a, b + 7, 5, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f9df91';
    g.fillRect(a - 2, b + 3, 1.5, 7);
  }
}

export function drawQuay(g, state, season, drawLot, gifts) {
  const rank = state.rank;
  for (const side of [-1, 1]) {
    const center = 1480 + side * 166;
    // Willow bank and uneven paving tie the landing to the road above it.
    for (let i = -6; i <= 6; i++) {
      const x = center + i * 17, y = 1046 + Math.sin(i * 3) * 2;
      g.fillStyle = i % 2 === 0 ? '#b4aa7e' : '#a3a178';
      g.beginPath(); g.ellipse(x, y, 20, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ceb98b'; g.fillRect(x - 8, y - 7, 16, 6);
    }
    g.fillStyle = '#59473091'; g.fillRect(center - 85, 1074, 170, 10);
    for (let j = 0; j < 9; j++) {
      const y = 1040 + j * 4;
      const seam = center + Math.sin(j * 4.2) * 52;
      g.fillStyle = ['#9d6d49','#946a4c','#ae8257','#a67550'][j % 4];
      g.fillRect(center - 86, y, 172, 4);
      g.fillStyle = '#654e36'; g.fillRect(center - 86, y + 3.4, 172, .7); g.fillRect(seam, y, 1, 4);
      g.fillStyle = '#edc38a'; g.fillRect(seam - 13, y + 1, 11, .5);
    }
    for (let j = -2; j <= 2; j++) {
      const x = center + 41 * j;
      post(g, x, 1065, '#967047');
      if (j !== 2) {
        g.beginPath(); g.moveTo(x, 1067); g.quadraticCurveTo(x + 20, 1076, x + 41, 1067);
        g.strokeStyle = '#795132'; g.lineWidth = 1.4; g.stroke();
      }
      if (j % 2 === 0) {
        g.fillStyle = '#c45534'; g.fillRect(x - 3, 1070, 6, 3);
      }
    }
    g.fillStyle = '#856348'; g.fillRect(center + side * 114 - 40, 1036, 80, 9);
    for (let j = 0; j < 6; j++) {
      g.fillStyle = j % 2 ? '#63754d' : '#85885d';
      g.beginPath(); g.ellipse(center + side * (84 + j * 13), 1043 + j % 2 * 3, 16, 6, 0, 0, Math.PI * 2); g.fill();
    }
    for (let j = 0; j < 3; j++) groveTree(g, center + side * (94 + j * 24), 1047, 14 + j * 4, season, true);
    if (rank >= 1) {
      // A shared stone embankment grows outwards with the shops.
      const width = rank >= 4 ? 415 : rank >= 2 ? 288 : 170;
      const left = center + (side > 0 ? 143 : -143 - width);
      g.fillStyle = '#3a584f68'; g.fillRect(left + 3, 1064, width, 17);
      g.fillStyle = '#b4aa86'; g.fillRect(left, 1039, width, 34);
      for (let j = 0; j < width - 2; j += 17) {
        g.fillStyle = j % 2 ? '#97886a' : '#aa9979';
        g.fillRect(left + j, 1066, Math.min(16, width - j), 8);
        g.fillStyle = '#ebd7ac';
        g.fillRect(left + j, 1064, Math.min(16, width - j), 3);
      }
      drawLot('market', center + side * 235, 1066, 100);
    }
    if (rank >= 2) drawLot(side > 0 ? 'teahouse' : 'inn', center + side * 361, 1064, 105);
    if (rank >= 3) pleasureBoat(g, center + side * 151, side > 0 ? 1112 : 1146, .93, side < 0, false);
    if (rank >= 4) drawLot(side > 0 ? 'theatre' : 'garden', center + side * 481, 1062, 102);
    if (rank >= 5) {
      for (const off of [37, 519]) {
        const x = center + side * off;
        g.fillStyle = '#7c4a2c';
        g.fillRect(x - 1, 1012, 3, 50);
        g.fillRect(x + side * 115 - 1, 1012, 3, 50);
        garland(g, x, 1012, side * 115, rank);
      }
    }
  }
  for (let i = 0; i < lamps.length; i++) {
    if (rank >= 5 || Math.abs(i - 5.5) <= rank + .5) roadsideLantern(g, lamps[i], 1065);
  }
  docks.forEach((x, id) => {
    const tile = display(state, id);
    if (tile === null) return;
    g.fillStyle = '#85482e';
    g.fillRect(x - 18, 1051, 36, 16);
    g.fillStyle = '#e3b247'; g.fillRect(x - 20, 1050, 40, 4);
    g.save();
    g.beginPath(); g.arc(x, 1037, 19, 0, Math.PI * 2);
    g.fillStyle = '#fff1c8'; g.fill();
    g.clip();
    if (gifts) g.drawImage(gifts, tile % 6 * 256, id * 256, 256, 256, x - 20, 1017, 40, 40);
    else roadsideLantern(g, x, 1054);
    g.restore();
    g.beginPath(); g.arc(x, 1037, 19, 0, Math.PI * 2);
    g.lineWidth = 3; g.strokeStyle = '#864127'; g.stroke();
  });
}

function glow(g, x, y, r, color) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color); grad.addColorStop(1, 'transparent');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

export function paintAtmosphere(g, { weather, season, night, state }) {
  const mist = weather === 'mist', rain = weather === 'rain', snow = weather === 'snow';
  const light = g.createLinearGradient(250, 0, 820, 1620);
  light.addColorStop(0, night ? '#91bbf01f' : mist ? '#fff3c981' : rain ? '#67858a26' : '#ffdc8a2b');
  light.addColorStop(.43, 'transparent');
  light.addColorStop(.8, snow ? '#e9f8ff3f' : mist ? '#d6ebe839' : rain ? '#26486432' : '#85cbdd09');
  light.addColorStop(1, '#1446601d');
  g.fillStyle = light;
  g.fillRect(0, 0, 2960, 1620);
  if (rain || mist) {
    g.save();
    g.scale(1, .15);
    for (let i = 0; i < 13; i++) glow(g, i * 257, (i % 2 ? 1150 : 180) / .15, 377, mist ? '#fcf9ed70' : '#d6f2f21d');
    g.restore();
  }
  if (rain) {
    g.strokeStyle = '#d8f0e782'; g.lineWidth = 1.1;
    g.beginPath();
    for (let i = 0; i < 205; i++) {
      const x = (i * 173) % 2960, y = 1073 + i * 57 % 115;
      g.moveTo(x + 4 + i % 9, y);
      g.ellipse(x, y, 4 + i % 9, 1 + i % 3, 0, 0, Math.PI * 2);
    }
    g.stroke();
  }
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = night || .12;
  lamps.forEach((x, i) => {
    if (state.rank < 5 && Math.abs(i - 5.5) > state.rank + .5) return;
    glow(g, x, 1047, rain || mist ? 55 : 32, '#ff9f3996');
    for (let k = 0; k < 16; k++) {
      g.fillStyle = k % 2 ? '#fab85a81' : '#ffd7774a';
      g.fillRect(x - 6 + Math.sin(k * 17 + i) * 6, 1080 + 4 * k, 14 - .6 * k, 1.6);
    }
  });
  if (night) docks.forEach((x, id) => {
    if (display(state, id) === null) return;
    glow(g, x, 1035, 48, '#ffbc64b0');
    for (const dx of [-20, 20]) {
      glow(g, x + dx, 1053, 17, '#fd923bbb');
      g.fillStyle = '#ffa85c';
      g.fillRect(x + dx - 2, 1050, 4, 6);
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? '#fad57573' : '#ffab483a';
      g.fillRect(x - 5 + 4 * Math.sin(7 * i), 1085 + 4 * i, 14 - i, 1.7);
    }
  });
  if (state.rank >= 5 && night) for (const dir of [-1, 1]) {
    const center = 1480 + dir * 166;
    for (const offset of [37, 519]) for (let i = 1; i < 6; i++) {
      const t = i / 6, x = center + dir * (offset + t * 115), y = 1019 + t * (1 - t) * 46;
      glow(g, x, y, 21, '#ff852e95');
      glow(g, x, y, 7, '#ff9748c1');
    }
    for (const off of [235,361,481]) glow(g, center + dir * off, 1044, 63, '#fbae5789');
  }
  if (state.rank >= 6 && night) {
    for (let i = 0; i < 44; i++) {
      const x = 620 + i * 161 % 1710, y = 1093 + i * 63 % 88;
      if (Math.abs(x - 1480) < 58) continue;
      glow(g, x, y, 22, '#ff963f69');
      g.fillStyle = '#dc6427'; g.beginPath();
      g.ellipse(x, y - 1, 6, 2, 0, 0, 2 * Math.PI); g.fill();
      g.fillStyle = '#ffb646'; g.beginPath();
      g.ellipse(x, y - 4, 2, 3, 0, 0, 2 * Math.PI); g.fill();
      g.fillStyle = '#fcb87483'; g.fillRect(x - 2, y + 5, 5, 1);
    }
  }
}
