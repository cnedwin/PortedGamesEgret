import { fittingDensity } from '../engine/fitting-frame.mjs';
import { THEME, SERIF } from '../engine/ui.mjs';
import { blossom, glint, NAVY, GOLD, IVORY } from '../art/campus-ui.mjs';
import { HEROINES } from '../data/cast.mjs';
import { PHOTO_OPTIONS, PHOTO_LIMIT, PHOTO_PLACES } from '../snapshots.mjs';

const captions = {
  cast: ['人物', 'Cast'], pose: ['動作', 'Pose'], filter: ['色調', 'Tone'], frame: ['構圖', 'Framing'],
  pair: ['雙人', 'Together'], girl: ['學姊', 'Her'], hero: ['自己', 'Me'],
  idle: ['自然', 'Relax'], poseChoice: ['側身', 'Turn'], greet: ['致意', 'Greet'], walk: ['漫步', 'Walk'],
  clear: ['原色', 'Clear'], sun: ['暖陽', 'Sunset'], rose: ['櫻粉', 'Blush'], night: ['月光', 'Moon'],
  full: ['全身', 'Full'], close: ['近景', 'Close'], wide: ['遠景', 'Scenic'],
};
const filters = {
  clear: ['#fff2c600', '#5f509000'], sun: ['#ffd98a32', '#b6521520'],
  rose: ['#ffb6ca22', '#c472cd12'], night: ['#846de844', '#0c1a4c50'],
};

export function cameraLayout(stage) {
  const { layout } = stage;
  return { ...layout, compact: !layout.portrait && fittingDensity(stage) > 1.15 };
}

export function printArea({ w, h, portrait, compact }) {
  const outer = portrait ? { x: 9, y: 11, w: w - 18, h: h - 250 } : { x: 24, y: 26, w: compact ? 726 : 848, h: 668 };
  const edge = portrait ? 7 : 13;
  const photo = { x: outer.x + edge, y: outer.y + edge, w: outer.w - 2 * edge, h: outer.h - (portrait ? 55 : 88) };
  return { outer, photo };
}

function title(p, words, x, y, width, size, colour, family) {
  const fitted = Math.min(size, size * width / Math.max(1, p.measure(words, size, 700, family)));
  p.text(words, x, y, { size: fitted, family, weight: 700, color: colour });
}

function print(p, layout, shot, L) {
  const { outer, photo } = printArea(layout);
  const { x, y, w, h } = photo, { portrait } = layout;
  const g = p.g;
  p.card(outer.x, outer.y, outer.w, outer.h, { fill: IVORY, r: 6, shadow: .22, stroke: '#eddbbc' });
  g.clearRect(x, y, w, h);
  const gradient = g.createLinearGradient(x, y, x + w * .55, y + h);
  filters[shot.filter].forEach((colour, i) => gradient.addColorStop(i, colour));
  g.fillStyle = gradient;
  g.fillRect(x, y, w, h);
  const shade = g.createRadialGradient(x + w / 2, y + h * .45, h * .22, x + w / 2, y + h * .45, Math.max(w,h) * .74);
  shade.addColorStop(0, '#1f172e00');
  shade.addColorStop(1, '#1f172e55');
  g.fillStyle = shade; g.fillRect(x, y, w, h);
  g.strokeStyle = '#fffdf1a6'; g.lineWidth = 1; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  glint(g, x + 7, y + 7, 5, IVORY);
  glint(g, x + w - 7, y + h - 7, 5, IVORY);
  const baseline = y + h + (portrait ? 12 : 22);
  const place = L(PHOTO_PLACES[shot.scene]);
  const name = shot.cast === 'hero' ? L(['我的獨照', 'Solo']) : L(HEROINES[shot.girl].name);
  const day = 'DAY ' + String(shot.day).padStart(2, '0');
  const space = portrait ? 85 : 150;
  title(p, name + '  /  ' + place, x + 6, baseline, w - space - 14, portrait ? 17 : layout.compact ? 29 : 24, NAVY, SERIF);
  p.text(day, x + w - 6, baseline + 1, { size: portrait ? 15 : layout.compact ? 26 : 20, weight: 700, color: THEME.rose, align: 'right' });
}

function row(p, x, y, w, keys, active, choose, L, tabs = false) {
  const step = (w + 5) / keys.length;
  keys.forEach((key, i) => {
    const label = L(captions[key === 'pose' && !tabs ? 'poseChoice' : key]);
    p.button(x + step * i, y, step - 5, 54, label, () => choose(key), {
      size: 16, kind: active === key ? tabs ? 'primary' : 'dark' : 'plain', selected: active === key,
    });
  });
}

// Landscape phones keep the full-height finder and give a thumb four large
// choices at a time. Even the shortest 325 CSS pixel screen has 98-unit keys.
function sideControls(p, ctx) {
  const { L, shot, current, count, tab, chooseTab, choose, gallery, take, leave, drop, cancel, deleting, download, notice, busy } = ctx;
  const x = 788, w = 458;
  const replay = current >= 0;
  p.card(x - 14, 16, w + 28, 688, { fill: '#fff9f1fa', stroke: GOLD, r: 14 });
  title(p, L(replay ? ['回憶相簿', 'Our photos'] : ['校園合照館', 'Campus studio']), x + 7, 28, 266, 34, NAVY, SERIF);
  p.text(replay ? current + 1 + ' / ' + count : count + ' / ' + PHOTO_LIMIT, x + w - 8, 35,
    { size: 26, color: THEME.rose, align: 'right', weight: 700 });
  const grid = (top, values, selected, pick, tabs) => {
    values.forEach((key, i) => {
      const label = L(captions[key === 'pose' && !tabs ? 'poseChoice' : key]);
      const active = key === selected;
      p.button(x + i % 2 * 234, top + Math.floor(i / 2) * 105,
        i === 2 && values.length === 3 ? w : 224, 98, label, () => pick(key),
        { size: 29, kind: active ? tabs ? 'primary' : 'dark' : 'plain', selected: active });
    });
  };
  const note = notice || (replay ? L(['相片會保留當天穿著', 'Original outfits preserved'])
    : count >= PHOTO_LIMIT ? L(['相簿已滿，請先刪除一張。', 'Album full. Remove a print.'])
    : L(['按下快門，留住今天的穿搭。', 'Capture this look for your album.']));
  title(p, note, x + 5, 536, w - 10, 24, THEME.rose);
  if (replay) {
    if (deleting) {
      title(p, L(['要刪除這張相片嗎？','Delete this photo?']), x + 25, 185, 396, 31, NAVY);
    } else {
      [L(['上一張', 'Previous photo']), L(['下一張', 'Next photo'])].forEach((name, i) => {
        p.button(x + i * 234, 128, 224, 110, name, () => gallery((current + (i ? 1 : -1) + count) % count),
          { size: 26, disabled: busy || count < 2 });
      });
    }
    p.button(x, 260, w, 110, L(deleting ? ['取消','Cancel'] : ['下載相片','Download']), deleting ? cancel : download,
      { size: 29, disabled: busy, kind: 'dark' });
    p.button(x, 390, w, 110, L(deleting ? ['確定刪除','Delete photo'] : ['刪除','Delete']), drop,
      { size: 29, disabled: busy, kind: deleting ? 'primary' : 'plain' });
    p.button(x, 586, 317, 102, L(['繼續拍照','Back to camera']), () => gallery(-1),
      { size: 29, disabled: busy, kind: 'primary' });
  } else {
    grid(87, Object.keys(PHOTO_OPTIONS), tab, chooseTab, true);
    grid(316, PHOTO_OPTIONS[tab], shot[tab], value => choose(tab, value), false);
    p.button(x, 586, 150, 102, L(['相簿','Album']), () => gallery(0), { size: 29, kind: 'dark',
      disabled: !count || busy, accessibleName: L(['回憶相簿', 'Open album']) });
    p.button(x + 158, 586, 159, 102, L(['拍下來','Shoot']), take, { size: 29, disabled: busy || count >= PHOTO_LIMIT, kind: 'primary' });
  }
  p.button(x + 325, 586, w - 325, 102, L(['離開','Leave']), leave, { size: 27 });
}

export function paintStudio(p, layout, ctx) {
  const { L, shot, current, count, tab, chooseTab, choose, gallery, take, leave, drop, cancel, deleting, download, notice, busy } = ctx;
  const { portrait, w, h } = layout, replay = current >= 0;
  const x = portrait ? 12 : 917, width = portrait ? w - 24 : 320;
  const g = p.g;
  const mat = g.createLinearGradient(0, 0, w * .7, h);
  mat.addColorStop(0, '#223252');
  mat.addColorStop(.7, '#242944');
  mat.addColorStop(1, '#482e49');
  g.fillStyle = mat; g.fillRect(0, 0, w, h);
  blossom(g, w - 10, h - 175, 106, '#fba3b410');
  blossom(g, 0, h, 122, '#f9cc9c14');
  print(p, layout, shot, L);
  if (layout.compact) return sideControls(p, ctx);
  if (!portrait) {
    p.card(x - 20, 26, width + 40, 668, { fill: '#fff9f1f7', stroke: GOLD, r: 16 });
    blossom(g, x + width - 9, 54, 34, '#f8bcc360');
    title(p, L(replay ? ['回憶相簿', 'Our photos'] : ['校園合照館', 'Campus studio']), x, 46, width - 25, 27, NAVY, SERIF);
    p.g.fillStyle = '#cead8991'; p.g.fillRect(x, 92, width, 1);
  }
  const first = portrait ? h - 227 : 114, bottom = h - (portrait ? 68 : 108);
  if (replay) {
    if (!portrait) {
      Object.keys(PHOTO_OPTIONS).forEach((key, i) => {
        const y = first + i * 51;
        title(p, L(captions[key]), x, y, 145, 17, THEME.soft);
        const value = shot[key] === 'pose' ? 'poseChoice' : shot[key];
        p.text(L(captions[value]), x + width, y - 2, { size: 20, weight: 700, color: THEME.rose, align: 'right' });
      });
    }
    const at = portrait ? first : 344;
    const page = delta => gallery((current + delta + count) % count);
    const fg = portrait ? IVORY : NAVY;
    if (deleting) {
      p.text(L(['要刪除這張相片嗎？', 'Delete this photo?']), x + width / 2, at + 12,
        { size: 20, family: SERIF, weight: 750, color: fg, align: 'center' });
    } else {
      const paging = (z, label, delta) => p.button(z, at, 69, 54, delta < 0 ? '‹' : '›', () => page(delta),
        { disabled: count <= 1 || busy, size: 27, accessibleName: L(label) });
      paging(x, ['上一張', 'Previous photo'], -1);
      p.text((current + 1) + '  /  ' + count, x + width / 2, at + 12, { size: 20, weight: 750, color: fg, align: 'center' });
      paging(x + width - 69, ['下一張', 'Next photo'], 1);
    }
    const mid = at + (portrait ? 62 : 82), half = (width - 8) / 2;
    p.button(x, mid, half, 54, L(deleting ? ['取消', 'Cancel'] : ['下載相片', 'Download']), deleting ? cancel : download,
      { size: 17, kind: 'dark', disabled: busy });
    p.button(x + half + 8, mid, half, 54, L(deleting ? ['確定刪除', 'Delete photo'] : ['刪除', 'Delete']), drop,
      { size: 17, kind: deleting ? 'primary' : 'plain', disabled: busy });
    p.button(x, bottom, width - 102, 58, L(['繼續拍照', 'Back to camera']), () => gallery(-1),
      { kind: 'primary', disabled: busy, size: 17 });
  } else {
    if (portrait) {
      row(p, x, first, width, Object.keys(PHOTO_OPTIONS), tab, chooseTab, L, true);
      row(p, x, first + 62, width, PHOTO_OPTIONS[tab], shot[tab], value => choose(tab, value), L);
    } else {
      Object.entries(PHOTO_OPTIONS).forEach(([key, options], i) => {
        const y = first + i * 109;
        p.text(L(captions[key]), x, y, { size: 17, color: THEME.soft, weight: 700 });
        row(p, x, y + 31, width, options, shot[key], value => choose(key, value), L);
      });
    }
    const albumW = portrait ? 105 : 96;
    p.button(x, bottom, albumW, 58, L(['相簿 ', 'Album ']) + count + '/' + PHOTO_LIMIT, () => gallery(0),
      { kind: 'dark', disabled: !count || busy, size: 16, accessibleName: L(['回憶相簿', 'Open album']) });
    p.button(x + albumW + 7, bottom, width - albumW - 109, 58, L(['拍下來', 'Shoot']), take,
      { kind: 'primary', disabled: busy || count >= PHOTO_LIMIT, size: 18 });
  }
  const note = notice || (replay ? L(['相片會保留當天穿著', 'Original outfits preserved'])
    : count >= PHOTO_LIMIT ? L(['相簿已滿，請先刪除一張。', 'Album full. Remove a photo first.'])
    : L(['按下快門，留住今天的穿搭。', 'Capture this look for your album.']));
  const textW = p.measure(note, 16, 650);
  p.text(note, x + width / 2, bottom - (portrait ? 33 : 54),
    { size: Math.min(16, 16 * width / Math.max(1, textW)), color: portrait ? IVORY : THEME.rose, align: 'center', weight: 650 });
  p.button(x + width - 95, bottom, 95, 58, L(['離開', 'Leave']), leave, { size: 16 });
}
