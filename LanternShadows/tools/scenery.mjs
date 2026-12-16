// The stage the puppets play on: the lit cloth, the wooden front of the booth, and the scenery pieces that hang
// between the lamp and the cloth. Each is a drawing in SVG; tools/author.mjs takes their pictures.
import { DYE, beads, blob, crescent, dot, leather, poly, slit } from './leather.mjs';

const W = 960,
  H = 540;

/** The cloth, lit from behind: brightest where the lamp hangs, darker toward the frame, with the weave showing. */
export const screen = {
  file: 'screen.jpg',
  width: W,
  height: H,
  scale: 1,
  svg: `<defs>
    <radialGradient id="lamp" cx="50%" cy="49%" r="69%"><stop offset="0" stop-color="#fffde9"/><stop offset="0.3" stop-color="#fff0c3"/><stop offset="0.66" stop-color="#f4be77"/><stop offset="1" stop-color="#9e412d"/></radialGradient>
    <radialGradient id="corner" cx="50%" cy="51%" r="76%"><stop offset="0.62" stop-color="#3a1c0c" stop-opacity="0"/><stop offset="1" stop-color="#2a1208" stop-opacity="0.62"/></radialGradient>
    <filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.34" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0 0.08  0.5 0.4 0.1 0 -0.34"/></filter>
    <filter id="warp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.3 1.1" numOctaves="2" seed="19"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.8  0.4 0.4 0.1 0 -0.36"/></filter>
    <filter id="stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.25  0 0 0 0 0.1  0.9 0.6 0 0 -0.62"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#lamp)"/>
  <rect width="${W}" height="${H}" filter="url(#stain)" opacity="0.34"/>
  <rect width="${W}" height="${H}" filter="url(#weave)" opacity="0.43"/>
  <rect width="${W}" height="${H}" filter="url(#warp)" opacity="0.27"/>
  <!-- The cloth is three widths sewn together. -->
  <path d="M320 0V${H}M640 0V${H}" stroke="#7a4a22" stroke-opacity="0.09" stroke-width="1.2"/>
  <rect width="${W}" height="${H}" fill="url(#corner)"/>`
};

// The valance and corner brackets hug the frame so they leave the upper jump lane open.
const valance = Array.from({ length: 8 }, (_, i) => {
  const x = i * 120;
  return `<path d="M${x} 24Q${x + 60} 61 ${x + 120} 24Z" fill="url(#silk)" stroke="#a07544" stroke-width="1.1"/>
  <path d="M${x + 7} 26Q${x + 60} 52 ${x + 113} 26M${x + 23} 25Q${x + 60} 49 ${x + 97} 25" fill="none" stroke="#d6ac79" stroke-opacity=".34" stroke-width=".7"/>
  <path d="M${x + 60} 42v6m-2 2-.9 11h5.8l-.9-11Z" fill="#852d28" stroke="#b8884b" stroke-width=".7"/>
  <circle cx="${x + 60}" cy="49" r="2" fill="#c2a064"/>`;
}).join('');

const carpentry = side => `<g${side === 'right' ? ` transform="translate(${W} 0) scale(-1 1)"` : ''}>
  <path d="M2 27H46L42 39Q32 38 26 61H2Z" fill="#251311" stroke="#93633f" stroke-width="1.5"/>
  <path d="M4 30H40L37 35Q28 36 22 55H4Z" fill="#543027" stroke="#c39362" stroke-width=".75"/>
  <path d="M6 44H14Q14 34 20 34q6 0 6 5t-8 5h-3m-8 8 12-1" fill="none" stroke="#c19766" stroke-width="1.1"/>
  <path d="M16 32H80L75 39H59L37 61V74L18 91Z" stroke="#c9904e" fill="#321519" stroke-width="1.3"/>
  <path d="M18 37H65M21 44H43L27 60V51H33M19 67L36 51 46 42H52L31 63V72H26" stroke="#f7c679" stroke-width="1.5" fill="none"/>
  <path d="M6 70V518M11 73V514" stroke="#ac794d" stroke-opacity=".42" stroke-width=".75"/>
  <path d="M11 121V152L6 166 11 180 16 166 11 152M11 180V378L6 392 11 406 16 392 11 378M11 406V440"
    stroke="#cb9452" stroke-width="1.3" fill="none"/>
  <path d="M18 70V523" stroke="#d0a46d" stroke-opacity=".7" stroke-width="1"/>
</g>`;

/** The front of the booth is lacquered wood, carved brackets and a short scalloped silk valance. */
export const frame = {
  file: 'frame.png',
  width: W,
  height: H,
  scale: 1.5,
  svg: `<defs>
    <linearGradient id="wood" x2="0%" y2="100%"><stop stop-color="#211210"/><stop offset=".45" stop-color="#482923"/><stop offset="1" stop-color="#21120e"/></linearGradient>
    <linearGradient id="post" x2="100%" y2="0%"><stop stop-color="#190f0d"/><stop offset=".52" stop-color="#503029"/><stop offset="1" stop-color="#221310"/></linearGradient>
    <linearGradient id="silk" x2="0%" y2="100%"><stop stop-color="#55141c"/><stop offset=".76" stop-color="#a83228"/><stop offset="1" stop-color="#7d2025"/></linearGradient>
    <pattern id="inlay" width="78" height="15" patternUnits="userSpaceOnUse">
      <path d="M0 7.5h10l4-4 4 4-4 4-4-4m8 0h13l8-5 8 5-8 5-8-5m16 0h13l4-4 4 4-4 4-4-4m8 0h10" fill="none" stroke="#bb8f59" stroke-opacity=".65" stroke-width=".8"/>
      <circle cx="39" cy="7.5" r="1.7" fill="#b8915e"/>
    </pattern>
  </defs>
  <rect x="0" y="0" width="${W}" height="26" fill="url(#wood)"/>
  <path d="M0 3H${W}M0 21H${W}" stroke="#b2834e" stroke-opacity=".65" stroke-width="1"/>
  <rect x="0" y="3" width="${W}" height="15" fill="url(#inlay)"/>
  ${valance}
  <path d="M0 24H${W}" stroke="#c49962" stroke-width="1.1"/>
  <rect x="0" y="0" width="20" height="${H}" fill="url(#post)"/><rect x="${W - 20}" y="0" width="20" height="${H}" fill="url(#post)"/>
  ${carpentry('left')}${carpentry('right')}
  <rect x="0" y="${H - 16}" width="${W}" height="16" fill="url(#wood)"/>
  <path d="M0 524H${W}M0 528H${W}M0 537H${W}" stroke="#b2834e" stroke-opacity=".6" stroke-width=".85"/>
  <rect x="22" y="526" width="${W - 44}" height="13" fill="url(#inlay)" opacity=".55"/>`
};

/** A curl of auspicious cloud: the outline, and the spiral cut into it. */
function cloud(x, y, s) {
  const shape = blob([[x - 46 * s, y + 6 * s], [x - 40 * s, y - 8 * s], [x - 22 * s, y - 12 * s], [x - 12 * s, y - 24 * s], [x + 8 * s, y - 26 * s], [x + 20 * s, y - 14 * s], [x + 40 * s, y - 12 * s], [x + 48 * s, y + 2 * s], [x + 30 * s, y + 10 * s], [x - 20 * s, y + 12 * s]], 0.6);
  const spiral = (cx, cy, r, turn) => [crescent(cx, cy, r, turn), crescent(cx, cy, r * 0.5, turn + 150)];
  return { shape, holes: [...spiral(x - 24 * s, y - 2 * s, 7 * s, 200), ...spiral(x + 2 * s, y - 12 * s, 9 * s, 250), ...spiral(x + 26 * s, y - 2 * s, 7 * s, 320), slit([x - 30 * s, y + 6 * s], [x + 30 * s, y + 6 * s], 1.2 * s)] };
}
const cloudPiece = (x, y, s, dye, opacity = 0.8) => leather({ ...cloud(x, y, s), fill: dye, opacity, edge: 1.1 });

const blurred = (art, amount) => `<defs><filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${amount}"/></filter></defs><g filter="url(#soft)">${art}</g>`;

const scalesRow = (x, y, width, size) => Array.from({ length: Math.floor(width / (size * 2)) }, (_, i) => crescent(x + size + i * size * 2, y, size * 0.7, 90));

/** Each backdrop is hung twice, with a small overlap. Its edges fade before the adjoining copy starts. */
const backdrop = art => `<defs>
  <linearGradient id="join"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".06" stop-color="#fff"/>
  <stop offset=".94" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="seams"><rect width="1400" height="360" fill="url(#join)"/></mask>
</defs><g mask="url(#seams)">${art}</g>`;

// Cut ornaments repeat along a single strip of leather. All of these are baked at authoring time.
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const place = (x, y, s, art, flip = false) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${art}</g>`;

// A long tail under a double ruyi scroll. The same carving appears at three depths in the play.
function vapor(x, y, scale, color, opacity, flip = false) {
  return place(x, y, scale, `<g opacity="${opacity}" fill="${color}">
    <path d="M-89 9Q-16 10-29-2C-39-13-19-24-8-16C5-39 36-32 36-16C62-23 69 10 43 10L1 11Q-1 19-56 18Q-7 14-23 12Z"/>
    <path d="M-48 3H-95L-63 1Z M48 15H15L31 13Z"/>
    <path d="M-35 7Q-13 5-22-3C-27-9-18-15-13-10M-7-9C2-32 30-26 27-12C24 0 9-3 12-11Q14-16 19-12M31 4C52 6 57-9 44-10Q37-11 38-6"
      fill="none" stroke="#fff5cd" stroke-width="2.5" stroke-linecap="round"/></g>`, flip);
}

function sun(x, y, r, dye) {
  return place(x, y, r / 78, `<circle r="84" stroke="${dye}" fill="none" opacity=".6" stroke-width="1.7"/>
    <circle r="78" fill="${dye}" opacity=".8"/>
    <path d="M-97 19H26L-87 22ZM-40 34H101L64 37ZM-68 41H21L-77 44Z" fill="#fff6d8" opacity=".8"/>`);
}

function mountains(color, opacity, x, y, s, flip = false) {
  return place(x, y, s, `<g opacity="${opacity}">
    <path fill="${color}" d="M-269 2Q-228-2-196-62L-176-68-149-112-132-101-123-78-85-137-80-151-53-168-23-218-14-213-9-228 2-234 32-190 46-180 70-114 93-100 109-72 141-115 155-105 173-73 188-68 195-48Q235-1 289 2Z"/>
    <path d="M-172-60L-146-108-150-86-124-56-146-72ZM-106-75L-47-161-33-158-17-204-65-86-57-118ZM-4-225L4-221 27-183 11-191 17-146 6-164 2-145-13-161ZM35-171L60-107 42-124 30-153ZM142-108L136-73 108-46Z" fill="#fff8dc" opacity=".46"/>
    <path d="M-136-40L-84-96-111-54M-54-62L-15-146-19-104 10-133-7-65 42-113 71-59 108-36Z" fill="#fff8dc" opacity=".3"/>
  </g>`, flip);
}

// The two broad eaves lift at the tips. Keep their fine edges above the action.
function cloudHall(x, y, scale, opacity, tiers = 2) {
  const roof = (height, half) => place(0, height, half / 98, `
    <path fill="#166473" d="M-128-20Q-114-11-99-15L-102-24Q-86-8-44-43L-54-55Q-41-48 0-48Q41-48 54-55L44-43Q86-8 102-24L99-15Q114-11 128-20C111 14 62 2 0 3C-62 2-111 14-128-20"/>
    <path d="M-107-12Q-60-5-43-41Q0-37 43-41Q60-5 107-12M-113-8Q-85-2 0-4T113-8" fill="none" stroke="#f4de9e" stroke-width="2.6"/>
    <path d="${repeat(13, i => `M${(i - 6) * 6} -37L${(i - 6) * 11} -9`)}" stroke="#8eb59e" stroke-width="1.8"/>
    <path fill="#cc6a31" d="M-110-5l-5 18 5 6 5-6ZM110-5l-5 18 5 6 5-6Z"/>
    <path d="M-93 0H93L82 9H-82Z" fill="#8a473e"/>`);
  const upper = tiers - 1;
  return place(x, y, scale, `<g opacity="${opacity}">
    <path fill="#286879" d="M-78-9H78L96 0H-96ZM-84 5H84L63 14H-63Z"/>
    <path d="M-66-78H66V-63H-66Z M-49-63H49V-11H-49Z" fill="#b96740" opacity=".56"/>
    ${repeat(6, i => `<path d="M${i * 24 - 63}-73h6v62h-6Zm-4 0h14v9h-14Z" fill="#984436"/>`)}
    <path d="M-76-20H76M-76-14H76${repeat(15, i => `M${i * 10 - 70}-25v15`)}" stroke="#376b72" stroke-width="2.5"/>
    ${roof(-79, 98)}
    ${repeat(upper, i => place(0, -118 - i * 38, 1, `
      <path d="M-43-12H43V10H-43Z" fill="#a4613e"/>
      <path d="${repeat(7, k => `M${k * 11 - 33}-6v12`)}" stroke="#ffdda0" stroke-width="5"/>
      ${roof(-8, 72 - i * 11)}`))}
    <path d="M0-118l-5-15 5-18 5 18Z" transform="translate(0 ${-upper * 36})" fill="#ca6335"/>
  </g>`);
}

function flyingBird(x, y, s) {
  return place(x, y, s, `<path fill="#54362e" opacity=".76" d="M-32-9Q-12-10 1 1Q9-17 36-21Q19-17 15-8L22-11 8 2 17 4 27 2 18 6 3 6-17 14-4 5-21-2-15-3Z"/>`);
}

/** Southern Heaven. The far bank is lighter where the players cross it. */
export const far = {
  file: 'far.png',
  width: 1400,
  height: 360,
  scale: 0.6,
  svg: backdrop(`
    ${sun(526, 104, 79, '#f36931')}
    ${mountains('#619baf', .46, 237, 331, 1.22)}
    ${mountains('#619baf', .38, 464, 354, .79, true)}
    ${mountains('#619baf', .44, 993, 320, 1.13, true)}
    ${mountains('#547b95', .32, 1254, 346, .89)}
    ${vapor(383, 146, 1.35, '#a9cbc6', .85)}
    ${vapor(947, 138, 1.25, '#a9cbc6', .75, true)}
    ${flyingBird(423, 60, .56)}${flyingBird(393, 89, .32)}${flyingBird(374, 76, .39)}
    ${flyingBird(1120, 129, .42)}${flyingBird(1170, 112, .66)}
    ${cloudHall(128, 316, .64, .55, 1)}${cloudHall(340, 298, .83, .82)}
    ${cloudHall(703, 252, 1.09, .94, 3)}${cloudHall(974, 301, .65, .79)}
    ${cloudHall(1220, 291, .99, .85, 3)}
    <path d="M595 256H811L795 268H611ZM649 266H760L818 327H579Z" fill="#54868e" opacity=".48"/>
    <path d="M0 313Q134 289 246 310T500 308T810 305T1132 312T1400 304V360H0Z" fill="#82a8ac" opacity=".45"/>
    ${repeat(11, i => vapor(44 + 137 * i, 304 + 26 * Math.sin(i * 2.2), 1.7 + .4 * Math.cos(i), '#659399', .52, i % 2))}
    ${repeat(8, i => vapor(70 + 175 * i, 347 - 12 * Math.cos(i * 1.8), 1.92, '#519196', .42, !(i % 2)))}
  `)
};

/** The Southern Gate of Heaven: a ceremonial arch, carved through, with its name on the board. */
export const gate = {
  file: 'gate.png',
  width: 420,
  height: 400,
  scale: 1.5,
  svg: (() => {
    const pillar = x => leather({ shape: poly([[x - 13, 396], [x + 13, 396], [x + 11, 120], [x - 11, 120]]), fill: DYE.crimson, opacity: 0.86, holes: [slit([x, 150], [x, 250], 2.4), slit([x, 270], [x, 370], 2.4), ...beads([x - 6, 132], [x + 6, 132], 3, 1.6)] }) + leather({ shape: poly([[x - 20, 400], [x + 20, 400], [x + 15, 384], [x - 15, 384]]), fill: DYE.black, opacity: 0.9 });
    const roof = (cx, y, half, rise, dye) =>
      leather({
        shape: blob([[cx - half - 30, y - 8], [cx - half, y + 2], [cx - half * 0.55, y - rise], [cx, y - rise - 6], [cx + half * 0.55, y - rise], [cx + half, y + 2], [cx + half + 30, y - 8], [cx + half + 6, y + 14], [cx, y + 12], [cx - half - 6, y + 14]], 0.35),
        fill: dye,
        opacity: 0.88,
        holes: [...scalesRow(cx - half, y + 3, half * 2, 7), ...scalesRow(cx - half * 0.7, y - rise * 0.5, half * 1.4, 6)]
      });
    const board = leather({ shape: poly([[150, 96], [270, 96], [270, 134], [150, 134]]), fill: DYE.teal, opacity: 0.9, holes: beads([156, 100.6], [264, 100.6], 12, 1.3).concat(beads([156, 129.4], [264, 129.4], 12, 1.3)), over: `<text x="210" y="124" text-anchor="middle" font-family="'Noto Serif CJK SC','Songti SC','SimSun',serif" font-weight="900" font-size="25" letter-spacing="5" fill="#f6dc9c">南天門</text>` });
    const beam = (y, h, dye) => leather({ shape: poly([[62, y], [358, y], [358, y + h], [62, y + h]]), fill: dye, opacity: 0.88, holes: Array.from({ length: 11 }, (_, i) => crescent(80 + i * 26, y + h / 2, h * 0.36, 90)).concat(Array.from({ length: 11 }, (_, i) => crescent(80 + i * 26, y + h / 2, h * 0.36, 270))) });
    const brackets = [90, 330].map(x => place(x, 96, 1, `
      <path d="M-35 0H35L26 12H16L13 39H-13L-16 12H-26Z" fill="#812824" stroke="#331513" stroke-width="1.4"/>
      <path d="M-28 5H28M-17 11H17M-17 35H17M-9 22L0 14 9 22 0 30Z M-10 80H10 M-11 257H11" stroke="#ffcd65" stroke-width="2.2" fill="none"/>
      <path d="M-10 79L0 107 10 79Z M-10 258L0 230 10 258Z" fill="#e9a143"/>
    `)).join('');
    const lamps = [56, 364].map(x => lantern(x, 124, .31)).join('');
    return pillar(90) + pillar(330) + brackets + lamps + beam(138, 18, DYE.green) + beam(160, 10, DYE.gold) + roof(210, 84, 150, 34, DYE.green) + roof(210, 44, 96, 30, DYE.teal) +
      `<path d="M47 87Q210 81 373 87M107 47Q210 44 313 47M165 14H255" stroke="#ffcb71" stroke-width="2.3" fill="none"/>
      <path d="M161 16L153 6 168 12H252L267 6 259 16Z" fill="#a53023" stroke="#f3ba51" stroke-width="1.4"/>` + board + cloudPiece(60, 388, 1.1, DYE.hide, 0.7) + cloudPiece(360, 388, 1.1, DYE.hide, 0.7);
  })()
};

/** A small cloud to drift by. */
export const wisp = { file: 'wisp.png', width: 120, height: 50, scale: 1.5, svg: blurred(vapor(71, 28, .78, '#d47849', .56), .35) };

/** A spark: a soft bright point for the particles. */
export const spark = { file: 'spark.png', width: 32, height: 32, scale: 1, svg: `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.4" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="16" fill="url(#g)"/>` };
/** A scrap of straw, for what flies off the practice post. */
export const chaff = { file: 'chaff.png', width: 16, height: 6, scale: 2, svg: `<path d="${slit([1, 3], [15, 3], 2)}" fill="#fff"/>` };

// One continuous border along each floor. Every stroke meets the adjacent 48-unit tile.
const terraceBand = `<path fill="#107370" fill-opacity=".74" d="M0 8H48V31H0Z"/>
  <path d="M0 2H48M0 9H48M0 30H48M0 35H48" stroke="#ffe29f" stroke-width="1.4"/>
  <path d="M0 19L12 12 24 19 12 26ZM24 19L36 12 48 19 36 26Z" fill="none" stroke="#ecb764" stroke-width="2"/>
  <path d="M6 19Q12 12 18 19Q12 26 6 19M30 19Q36 12 42 19Q36 26 30 19" fill="#f4d695" opacity=".68"/>
  <path d="M12 35V42H36V35" fill="none" stroke="#96643d" stroke-width="1.4"/>`;
const brick = `<path d="M48 17H96M48 41H96M72 17V41M52 0V17M52 41V48" stroke="#dfbf78" stroke-opacity=".19" stroke-width="1.4"/>`;
const gardenBand = `<path d="M0 3H48" stroke="#a6d873" stroke-width="2"/>
  <path d="M0 24Q9 15 24 23T48 24M0 32H48" fill="none" stroke="#e3a755" stroke-width="1.6"/>
  <path d="M18 21Q7 20 5 10Q15 10 18 21M27 27Q34 15 43 16Q39 28 27 27" fill="#7cc984"/>
  ${flower(22, 19, 8, '#eb7168')}`;
const roots = `<path d="M50 0Q56 14 71 16Q92 18 96 26Q81 22 69 22Q58 22 50 0M55 45Q62 27 82 34Q67 35 55 45" fill="#daa15a" opacity=".21"/>`;
const palaceBand = `<path fill="#94192a" d="M0 9H48V32H0Z"/>
  <path d="M0 9H48M0 32H48M0 36H48M0 21H6L12 15 18 21 12 27 6 21M18 21H30L36 15 42 21 36 27 30 21M42 21H48"
    stroke="#f9c668" fill="none" stroke-width="1.7"/>
  <path d="M11 21H13M35 21H37" stroke-width="3" stroke="#ffdb87" stroke-linecap="round"/>`;

/** The tiles a level is built of, side by side in the order tools/level.mjs names them; each is 48 units square. */
export const tiles = {
  file: 'tiles.png',
  width: 240,
  height: 48,
  scale: 2,
  svg: (() => {
    const stone = x => `<rect x="${x}" y="0" width="48" height="48" fill="${DYE.black}" fill-opacity="0.9"/>`;
    const top =
      stone(0) +
      `<rect x="0" y="0" width="48" height="6" fill="${DYE.gold}" fill-opacity="0.94"/><path d="M0 0.5H48M0 6H48" stroke="${DYE.ink}" stroke-width="1"/>`;
    const fill = stone(48) + `<g fill="#f4d9a0" fill-opacity="0.18"><path d="${slit([54, 14], [72, 15.4], 1.3)}${slit([70, 36], [90, 37], 1.3)}"/></g>`;
    // A bank of cloud to stand on: flat above, scalloped below, with an end piece for each side.
    const bank = (x, left, right) => {
      const x0 = x + (left ? 5 : 0),
        x1 = x + 48 - (right ? 5 : 0);
      const under = `Q${x1 - 6} 33 ${x + 36} 27Q${x + 30} 35 ${x + 24} 27Q${x + 18} 35 ${x + 12} 27Q${x0 + 6} 33 ${x0} ${left ? 18 : 27}`;
      const shape = `M${x0} ${left ? 12 : 4}${left ? `Q${x0} 4 ${x0 + 8} 4` : ''}H${right ? x1 - 8 : x1}${right ? `Q${x1} 4 ${x1} 12V18` : 'V27'}${under}Z`;
      return (
        `<path d="${shape}" fill="${DYE.hide}" fill-opacity="0.84"/>` +
        `<path d="${shape}" fill="none" stroke="${DYE.ink}" stroke-width="1.1" stroke-linejoin="round"/>` +
        `<path d="M${x0 + (left ? 6 : 0)} 4H${x1 - (right ? 6 : 0)}" stroke="${DYE.ink}" stroke-width="1.6"/>` +
        place(x + 24, 17, .87, `<path d="M-18 6C-7 6-12-7 0-7S10 6 18 6M-18 0Q-18-8-12-5M18 0Q18-8 12-5M-2 0Q0-5 3 0T-3 4" fill="none" stroke="#513820" stroke-width="1.7"/>`)
      );
    };
    // Each tile is clipped to its own square, so that none bleeds into its neighbour.
    return [top + terraceBand, fill + brick, bank(96, true, false), bank(144, false, false), bank(192, false, true)].map((art, i) => `<svg x="${i * 48}" y="0" width="48" height="48" viewBox="${i * 48} 0 48 48">${art}</svg>`).join('');
  })()
};

/** An arrow in flight, pointing right. */
export const arrow = {
  file: 'arrow.png',
  width: 46,
  height: 10,
  scale: 2,
  svg: `<path d="M3 5H38" stroke="${DYE.ink}" stroke-width="1.6"/><path d="M36 1.6L45 5L36 8.4Z" fill="${DYE.ink}"/><path d="M1 1.4L9 5L1 8.6M5 1.8L12 5L5 8.2" fill="none" stroke="${DYE.crimson}" stroke-width="1.5"/>`
};

/** A pennant on a pole: where he comes back to if he falls. It stands on the bottom edge of the picture. */
export const pennant = {
  file: 'pennant.png',
  width: 56,
  height: 120,
  scale: 1.5,
  svg:
    leather({ shape: poly([[12, 6], [15, 6], [15, 120], [12, 120]]), fill: DYE.black, opacity: 0.94, edge: 1 }) +
    leather({ shape: poly([[15, 10], [52, 16], [40, 26], [52, 36], [15, 42]]), fill: DYE.red, holes: [dot(24, 26, 3.2), slit([30, 20], [40, 22], 1.2), slit([30, 32], [40, 30], 1.2)], edge: 1 }) +
    leather({ shape: dot(13.5, 5, 3.4), fill: DYE.gold, edge: 1 })
};

/** The Universe Ring in flight: a hoop of gold, carved through all the way round. */
export const ring = {
  file: 'ring.png',
  width: 40,
  height: 40,
  scale: 2,
  svg: leather({ shape: dot(20, 20, 18), fill: DYE.gold, holes: [dot(20, 20, 11.5), ...Array.from({ length: 10 }, (_, i) => dot(20 + 14.8 * Math.cos((i * Math.PI) / 5), 20 + 14.8 * Math.sin((i * Math.PI) / 5), 1.3))], opacity: 0.95, edge: 1.2 }) + `<circle cx="20" cy="20" r="11.5" fill="none" stroke="${DYE.ink}" stroke-width="1.1"/>`
};

// ---- The orchard of the peaches of immortality: the second act -------------------------------------------------
const LEAF = '#2f7d4a',
  FRUIT = '#f45644';
/** Five lobes and five stamens. Leave small pale cuts between the petals. */
function flower(x, y, r, dye, turn = 0) {
  return place(x, y, r / 12, `<g transform="rotate(${turn})">
    ${repeat(5, i => `<g transform="rotate(${i * 72})">
      <path d="M0 0C-10-6-4-15 0-11C5-15 9-6 0 0" fill="${dye}" stroke="#912d30" stroke-width=".8"/>
      <path d="M0-1V-6" stroke="#ffdda4" stroke-width="1.4"/>
    </g>`)}
    <circle r="3.2" fill="#ffe9b6"/>
  </g>`);
}

// Each spray follows one stem to its tip. Only the separate peach pickup hangs low enough to reach.
function spray(x, y, size, turn) {
  return place(x, y, size, `<g transform="rotate(${turn})">
    <path d="M0 0Q25 6 67-21Q37 8 0 4" fill="#632e1e"/>
    ${[[7, 51], [15, -41], [24, 26], [32, -56], [39, 16], [51, -54], [56, -10]].map(([a, angle], i) => `
      <g transform="translate(${a} ${1 - a * a / 226}) rotate(${angle})">
        <path d="M0 0Q13-17 37-3Q14 12 0 0Z" fill="${i % 2 ? '#629752' : '#287b55'}" stroke="#352111" stroke-width="1.1"/>
        <path d="M4 0Q17-4 30-3Q15-1 4 1" fill="#ffedac"/>
      </g>`).join('')}
  </g>`);
}

function peachTree() {
  const trunk = 'M127 380Q167 354 139 294Q138 285 143 271Q168 222 128 189L99 159 65 164 15 142 56 151 77 143 42 117 94 138 125 140 156 167 149 129 125 96 80 73 121 83 138 49 138 91 169 123 199 82 245 75 212 94 176 143 176 196Q204 166 238 159L272 107 265 152 305 133 279 163 237 175Q178 204 172 253Q161 278 182 310Q171 371 205 380Z';
  const grain = 'M154 367Q165 343 151 307L157 331ZM166 312L149 285 160 248 156 282ZM140 183L98 147 124 158ZM159 172L168 201 162 222ZM165 245Q191 178 237 169Q186 189 165 245';
  const boughs = [[76,154,.79,-147], [92,144,.81,144], [84,106,.7,-105], [130,94,1.15,-142],
    [137,72,.8,-32], [155,118,.99,-118], [171,134,.98,-20], [202,92,.94,-11],
    [235,165,.95,-52], [231,171,.84,19], [102,149,.86,105], [276,153,.76,133]];
  const blooms = [[34,129,13], [56,141,15], [68,126,10], [54,169,12], [82,179,15], [83,154,13],
    [101,98,16], [77,79,12], [69,62,9], [114,69,15], [122,87,9], [133,53,16], [155,74,11],
    [182,91,15], [201,83,12], [219,64,16], [240,74,9], [163,122,10], [195,132,14],
    [241,164,12], [259,156,16], [282,141,11], [271,123,14], [284,164,8], [220,181,14], [110,158,12]];
  return `<g opacity=".88">
    ${leather({shape: trunk, fill:'#905338', holes:[grain, slit([178, 373], [170, 328], 2.5), slit([158, 154], [157, 122], 2.3)], edge:1.6})}
    ${boughs.map(args => spray(...args)).join('')}
    ${blooms.map(([x, y, r], i) => flower(x, y, r, ['#e95148', '#f69588', '#f87d70'][i % 3], 29 * i)).join('')}
    ${spray(153, 373, .64, 209)}${spray(176, 375, .53, -24)}
    ${flower(145, 369, 9, '#f88566')}${flower(186, 365, 8, '#e95148')}
  </g>`;
}

/** A grove in three tints with curling boughs, small blooms and a few petals blowing across the bridge. */
function blossomTree(x, y, scale, paint, flip = false) {
  const branches = [[-68, -109, 30], [-39, -137, 29], [-2, -151, 28], [24, -134, 24], [54, -106, 31], [91, -123, 22]];
  return place(x, y, scale, `
    <path fill="#78433d" d="M-19 0Q8-37-16-70L-46-94-91-106-51-103-68-125-31-99-12-91-25-124-47-138-25-132-11-162-12-122 1-87 25-127 12-148 36-126 21-100 39-103 78-138 65-114 102-126 83-111 33-91 9-68Q3-34 13 0Z"/>
    ${branches.map(([a, b, r], i) => place(a, b, r / 30, `
      <path d="M-33 4Q-48-13-27-13Q-26-27-14-23Q-4-42 11-24Q34-29 28-15Q48-17 40-1Q56 13 26 11Q19 26 9 17Q0 28-14 12Q-32 25-33 4Z" fill="${paint}"/>
      ${flower(i % 2 ? -8 : 11, -5, 11, '#ffdaac', i * 37)}
      <path d="M-24 0Q-18-12-14-4L-18 0Q-22 5-24 0M22 0Q28-8 30-1L26 2Z" fill="#f9b08a"/>`, i % 2)).join('')}
  `, flip);
}

function gardenBridge(x, y, scale) {
  return place(x, y, scale, `<path d="M-184 0Q0-194 184 0H124Q0-145-124 0Z" fill="#a75b49"/>
    <path d="M-168-31Q0-221 168-31M-168-38Q0-228 168-38${repeat(15, i => `M${(i - 7) * 24} ${-137 + 95 * ((i - 7) / 7) ** 2}v46`)}" stroke="#985442" stroke-width="4" fill="none"/>`);
}

export const far2 = {
  file: 'far2.png',
  width: 1400,
  height: 360,
  scale: 0.6,
  svg: backdrop(`
    ${mountains('#4c9ca4', .38, 430, 350, 1.08)}
    ${mountains('#4c9ca4', .45, 830, 315, .9, true)}
    ${mountains('#489697', .43, 1120, 332, 1.14)}
    <path d="M0 300Q150 206 300 257T645 274T921 257T1400 255V360H0Z" fill="#539b74" opacity=".36"/>
    <g opacity=".57">
      ${repeat(9, i => blossomTree(46 + 159 * i, 292, .73 + Math.cos(i * 4) * .19, '#d06465', !!(i % 2)))}
      ${gardenBridge(846, 330, .89)}${gardenBridge(348, 336, .64)}
    </g>
    <path d="M0 324Q176 293 372 330T709 319T1058 326T1400 301V360H0Z" fill="#3b876c" opacity=".48"/>
    ${blossomTree(127, 331, 1.37, '#d04864', true)}${blossomTree(549, 343, 1.17, '#ea6060')}
    ${blossomTree(680, 333, .84, '#fc907d', true)}${blossomTree(1110, 326, 1.42, '#d04e64')}
    ${blossomTree(1308, 355, .99, '#db6454', true)}
    ${repeat(35, i => place(46 + 1300 * ((i * 23) % 47) / 47, 55 + 170 * (1 + Math.sin(i * 3.7)) / 2, .75 + .3 * Math.sin(i), `
      <path d="M0 0Q-4-10 17-9Q10-5 15-6Q12 2 0 0" fill="#e84863" transform="rotate(${i * 41})"/>`))}
  `)
};

export const tree = { file: 'tree.png', width: 320, height: 380, scale: 1.5, svg: peachTree() };

/** A peach of immortality, with its leaf. */
export const peach = {
  file: 'peach.png',
  width: 28,
  height: 30,
  scale: 3,
  svg:
    leather({ shape: blob([[21, 4], [26, 7], [22, 11], [16, 9]], 0.5), fill: LEAF, holes: [slit([18, 8], [24, 7], 0.4)], edge: 0.9 }) +
    leather({ shape: blob([[14, 8], [22, 9], [25, 18], [20, 25], [14, 28.4], [8, 25], [3, 18], [6, 9]], 0.5), fill: FRUIT, opacity: 0.99, holes: [slit([14, 11], [13, 24], 1.1), crescent(9, 17, 3.6, 170)], edge: 1.35, over: `<path d="M6 19Q7 22 14 26Q21 22 22 19Q13 26 6 19Z" fill="#ffcf74" stroke="#ffdd75" stroke-width="1.1"/>` })
};

/** The way out of the orchard: a moon gate in a tiled wall, with the orchard's name over it. */
export const moongate = {
  file: 'moongate.png',
  width: 380,
  height: 380,
  scale: 1.5,
  svg: (() => {
    const wall = leather({
      shape: poly([[24, 380], [356, 380], [356, 84], [24, 84]]),
      fill: '#cdb07c',
      opacity: 0.82,
      holes: [dot(190, 248, 112), ...[70, 310].flatMap(x => [slit([x - 16, 120], [x + 16, 120], 3), slit([x - 16, 136], [x + 16, 136], 3), slit([x - 16, 152], [x + 16, 152], 3)])],
      over: `<circle cx="190" cy="248" r="112" fill="none" stroke="${DYE.ink}" stroke-width="1.6"/><circle cx="190" cy="248" r="121" fill="none" stroke="${DYE.crimson}" stroke-opacity="0.85" stroke-width="6"/>`
    });
    const roof = leather({ shape: blob([[4, 78], [24, 66], [110, 52], [190, 46], [270, 52], [356, 66], [376, 78], [356, 92], [190, 88], [24, 92]], 0.3), fill: DYE.green, opacity: 0.88, holes: [...scalesRow(30, 80, 320, 7), ...scalesRow(60, 64, 260, 6)] });
    const board = leather({ shape: poly([[136, 98], [244, 98], [244, 130], [136, 130]]), fill: DYE.crimson, opacity: 0.92, holes: beads([141, 102], [239, 102], 11, 1.2).concat(beads([141, 126], [239, 126], 11, 1.2)), over: `<text x="190" y="122" text-anchor="middle" font-family="'Noto Serif CJK SC','Songti SC','SimSun',serif" font-weight="900" font-size="21" letter-spacing="4" fill="#f6dc9c">蟠桃園</text>` });
    const vines = [false, true].map(flip => place(flip ? 380 : 0, 0, 1, `
      <path d="M31 367V99H122M36 361V106H118M62 368V306M26 356H75" fill="none" stroke="#a14a2f" stroke-width="2"/>
      ${spray(42, 366, .86, -66)}${spray(54, 354, .73, -35)}
      ${flower(51, 329, 13, '#ed7164')}${flower(67, 345, 9, '#f9907d')}
      ${spray(49, 106, .9, -15)}${flower(58, 101, 15, '#ed7164')}${flower(78, 109, 11, '#fca483')}
    `, flip)).join('');
    return wall + roof + vines + board;
  })()
};

/** The ground of the orchard, in the order tools/level.mjs names the tiles: turf over dark earth, and boughs to stand on. */
export const orchard = {
  file: 'orchard.png',
  width: 240,
  height: 48,
  scale: 2,
  svg: (() => {
    const earth = x => `<rect x="${x}" y="0" width="48" height="48" fill="#3a2414" fill-opacity="0.92"/>`;
    const top =
      earth(0) +
      `<rect x="0" y="0" width="48" height="7" fill="${LEAF}" fill-opacity="0.95"/><path d="M0 0.5H48M0 7H48" stroke="${DYE.ink}" stroke-width="1"/>`;
    const fill = earth(48) + `<g fill="#f4d9a0" fill-opacity="0.16"><path d="${dot(60, 14, 2.4)}${dot(80, 30, 2)}${dot(68, 40, 1.6)}${slit([84, 10], [92, 12], 1.2)}"/></g>`;
    // A bough: a round limb with leaves hanging from it. An end piece is the same limb pushed in from its side.
    const bough = (x, from, to) =>
      [[8, 3], [20, -2], [33, 4], [43, -3]].map(([at, lean]) => `<path d="${slit([x + at, 14], [x + at + lean, 31], 3.2)}" fill="${LEAF}" fill-opacity="0.85" stroke="${DYE.ink}" stroke-width="0.7"/>`).join('') +
      `<rect x="${x + from}" y="4" width="${to - from}" height="12" rx="6" fill="${DYE.fur}" fill-opacity="0.92" stroke="${DYE.ink}" stroke-width="1.1"/>` +
      `<path d="M${x + Math.max(from, 0) + 6} 7.4H${x + Math.min(to, 48) - 6}" stroke="#f4d9a0" stroke-opacity="0.5" stroke-width="1"/>`;
    return [top + gardenBand, fill + roots, bough(96, 3, 62), bough(144, -14, 62), bough(192, -14, 45)].map((art, i) => `<svg x="${i * 48}" y="0" width="48" height="48" viewBox="${i * 48} 0 48 48">${art}</svg>`).join('');
  })()
};

// ---- The Tushita Palace, where Laozi refines his elixir: the third act ------------------------------------------
/** A bronze ding. Only the live one has the red flame and dark cut edges. */
function furnacePiece(x, base, s, lit = true) {
  const bronze = lit ? '#258678' : '#705460';
  const gold = lit ? '#eca445' : '#db8748';
  const edge = lit ? DYE.ink : '#824744';
  const handle = `<path d="M31-69Q39-95 46-84Q49-80 45-75L36-61M22-33Q37-17 32-6L38-1H22L15-23" fill="${bronze}" stroke="${edge}" stroke-width="2"/>
    <path d="M39-76L44-82M25-19L28-7" stroke="${gold}" stroke-width="2"/>`;
  return place(x, base, s, `
    ${handle}${place(0, 0, 1, handle, true)}
    <path d="M-28-87C-38-72-47-54-35-32C-26-14 26-14 35-32C47-54 38-72 28-87Z" fill="${bronze}" stroke="${edge}" stroke-width="1.8"/>
    <path d="M-31-90Q-27-102-7-107L0-121 7-107Q27-102 31-90Z" fill="#b04733" stroke="${edge}" stroke-width="1.5"/>
    <path d="M-36-90H36L32-84H-32ZM-35-35Q0-29 35-35L30-27Q0-21-30-27Z" fill="${gold}" stroke="${edge}" stroke-width="1.4"/>
    <path d="M-24-92Q-17-101-8-103M24-92Q17-101 8-103M-9-92L-4-103M9-92L4-103M-30-79H30"
      fill="none" stroke="${gold}" stroke-width="2.6" stroke-linecap="round"/>
    ${[-1, 1].map(side => place(0, 0, 1, `
      <path d="M25-40Q36-41 35-56Q35-73 25-73Q19-72 23-66Q31-47 23-47Q21-52 25-54" stroke="#f7d885" fill="none" stroke-width="2.2"/>
      <circle cx="29" cy="-64" r="2.5" fill="#ffe198"/>`, side < 0)).join('')}
    <path d="M-17-64L-7-74H7L17-64V-49L7-39H-7L-17-49Z" stroke="${gold}" stroke-width="3" fill="${lit ? '#611724' : '#e35e26'}"/>
    <path d="M0-42Q-15-46-10-61Q-4-52-7-58Q0-61-1-71Q9-63 6-53L11-59Q17-47 0-42" fill="${lit ? '#ff5924' : '#ffa345'}"/>
    <path d="M0-43Q-9-46-3-53Q1-54 1-60Q12-46 0-43" fill="#fffac4"/>
    <circle cy="-112" r="6.5" fill="${gold}" stroke="${edge}" stroke-width="1.5"/>`);
}

// Eight trigrams surround a pierced roundel. Read from the top clockwise in the earlier-heaven arrangement.
function roundel(x, y, s) {
  const trigrams = [7, 6, 2, 4, 0, 1, 5, 3];
  return place(x, y, s, `
    <circle r="104" fill="none" stroke="#772e48" stroke-width="5"/>
    <circle r="95" fill="none" stroke="#be4f3c" stroke-width="3"/>
    <circle r="60" fill="none" stroke="#862f3a" stroke-width="4"/>
    <g stroke="#62314a" stroke-width="5">
      ${trigrams.map((bits, i) => `<g transform="rotate(${i * 45})">
        <path d="${repeat(3, k => `M-20 ${-68 - k * 9}${bits & (1 << k) ? 'h40' : 'h16m8 0h16'}`)}"/>
        <path d="M0-94V-104" stroke-width="9"/><path d="M0-61V-95" stroke-width="2" transform="rotate(22.5)"/>
      </g>`).join('')}
    </g>
    <circle r="47" stroke="#762e3d" fill="#ffb755" stroke-width="3"/>
    <path d="M0-47A47 47 0 1 0 0 47A23.5 23.5 0 0 1 0 0A23.5 23.5 0 0 0 0-47" fill="#742c42"/>
    <circle cy="-23.5" r="7.5" fill="#ffdb84"/><circle cy="23.5" r="7.5" fill="#742c42"/>
  `);
}

function lantern(x, y, s) {
  return place(x, y, s, `
    <path d="M0-70V56" stroke="#6c1730" stroke-width="3"/>
    <path d="M0 35L-6 71L0 66 6 71Z" fill="#a92730"/>
    <path d="M-20-35H20V35H-20Z" fill="#792934"/>
    <ellipse rx="37" ry="30" fill="#e52731"/>
    <ellipse rx="24" ry="30" fill="#ff6732" stroke="#ac2231" stroke-width="2"/>
    <ellipse rx="9" ry="29" fill="#ffb942"/>
    <path d="M-20-30H20M-20 29H20" stroke="#ffd557" stroke-width="3"/>
  `);
}

function incense(x, y, size, flip) {
  return place(x, y, size, `
    <path d="M0 0C81-36-78-40-41-79C-19-102 21-80-4-70Q7-79-11-82Q-35-81-31-70C-21-45 71-35 0 0M18-52C-10-66 48-70 33-90Q46-83 29-71Q12-60 18-52Z" fill="#9a4351" opacity=".7"/>
    <path d="M-18-17C-91-41-71-24-104-48Q-92-42-74-41Q-32-36-18-17" fill="#a86d4f" opacity=".8"/>
  `, flip);
}

/** The Tushita Palace. The pillars, roundel and lamps share the centreline of the rear hall. */
export const far3 = {
  file: 'far3.png',
  width: 1400,
  height: 360,
  scale: 0.6,
  svg: backdrop(`
    <defs>
      <linearGradient id="soot" x2="0%" y2="100%">
        <stop stop-color="#77314b" stop-opacity="0"/>
        <stop offset=".2" stop-color="#77314b" stop-opacity=".64"/>
        <stop offset=".6" stop-color="#e74f42" stop-opacity=".14"/>
        <stop offset="1" stop-color="#ff5627" stop-opacity=".53"/>
      </linearGradient>
      <pattern id="grille" width="61" height="61" patternUnits="userSpaceOnUse">
        <path d="M0 0H61V61H0Z M30.5 0L61 30.5 30.5 61 0 30.5Z M16 16H45V45H16Z" fill="none" stroke="#83273e" stroke-width="3"/>
      </pattern>
    </defs>
    <rect width="1400" height="360" fill="url(#soot)"/>
    <path d="M60 43H477V68H60Z M641 43H1330V68H641Z M30 303H1370V328H30Z" fill="#501d38" opacity=".59"/>
    <path d="M60 51H481M60 61H470M638 51H1330M648 61H1330M30 309H1370" stroke="#f28d4e" stroke-width="2.5"/>
    <path d="M0 61H322V303H0ZM798 61H1400V303H798Z" fill="url(#grille)" opacity=".33"/>
    <g opacity=".68">
      ${roundel(559, 155, 1.24)}
      ${[89, 325, 792, 1060, 1307].map(x => place(x, 65, 1, `
        <path d="M-12 0H12L17 247H-17Z M-66 0H66L48 17H27L14 34H-14L-27 17H-48Z" fill="#783044"/>
        <path d="M-21 27H21V36H-21Z M-22 230H22V243H-22Z" fill="#dd623b"/>
        <path d="M-7 40V229M7 40V229" stroke="#bf6c41" stroke-width="2"/>
      `)).join('')}
    </g>
    ${lantern(175, 123, .92)}${lantern(256, 111, .74)}
    ${lantern(861, 111, .74)}${lantern(941, 123, .92)}${lantern(1180, 126, 1)}
    <path d="M0 267H1400M0 280H1400${repeat(35, i => `M${i * 40} 259v47`)}" stroke="#80314b" stroke-width="5" opacity=".36"/>
    <g opacity=".57">
      ${[[186, .93], [374, 1.28], [722, 1.28], [949, .86], [1187, 1.24]].map(([x, size], i) =>
        incense(x, 340 - 118 * size, size, i % 2) + furnacePiece(x, 340, size, false)).join('')}
    </g>
    ${repeat(8, i => vapor(62 + i * 175, 344 - 8 * Math.sin(i), 1.7, '#ff7929', .5, i % 2))}
  `)
};

/** A small furnace that stands in his way and can be knocked over. It stands on the bottom edge of the picture, in the middle. */
export const furnace = { file: 'furnace.png', width: 96, height: 124, scale: 2, svg: furnacePiece(48, 124, 1) };

/** A pill from the alchemist's gourd. */
export const pill = { file: 'pill.png', width: 20, height: 20, scale: 3, svg: leather({ shape: dot(10, 10, 8), fill: DYE.red, opacity: 0.95, holes: [crescent(8, 8, 2.4, 220)], edge: 1.2 }) + `<circle cx="10" cy="10" r="2" fill="${DYE.gold}"/>` };

/** A grate in the floor that the furnace under it breathes fire through. It lies on the bottom edge of the picture. */
export const vent = {
  file: 'vent.png',
  width: 64,
  height: 16,
  scale: 2,
  svg: leather({ shape: poly([[2, 16], [62, 16], [56, 4], [8, 4]]), fill: DYE.black, opacity: 0.95, holes: Array.from({ length: 6 }, (_, i) => slit([13 + i * 7.6, 7], [12 + i * 7.6, 14], 1.3)), over: `<path d="M8 4H56" stroke="${DYE.gold}" stroke-width="1.6"/>` })
};

/** His staff, standing where it was flung: gold at either end. It stands on the bottom edge of the picture. */
export const staff = {
  file: 'staff.png',
  width: 14,
  height: 124,
  scale: 2,
  svg: leather({ shape: poly([[5.4, 4], [8.6, 4], [8.6, 124], [5.4, 124]]), fill: DYE.crimson, opacity: 0.95, edge: 1 }) + leather({ shape: poly([[4.4, 2], [9.6, 2], [9.6, 18], [4.4, 18]]), fill: DYE.gold, holes: [slit([7, 5], [7, 15], 0.6)], edge: 0.9 }) + leather({ shape: poly([[4.4, 106], [9.6, 106], [9.6, 122], [4.4, 122]]), fill: DYE.gold, edge: 0.9 })
};

/** The way out of the furnace room: a doorway under the palace's name. */
export const door = {
  file: 'door.png',
  width: 340,
  height: 380,
  scale: 1.5,
  svg: (() => {
    const post = x => leather({ shape: poly([[x - 14, 380], [x + 14, 380], [x + 12, 96], [x - 12, 96]]), fill: DYE.crimson, opacity: 0.88, holes: [slit([x, 130], [x, 240], 2.4), slit([x, 260], [x, 366], 2.4)] });
    const lintel = leather({ shape: poly([[30, 60], [310, 60], [318, 100], [22, 100]]), fill: DYE.black, opacity: 0.9, holes: beads([44, 92], [296, 92], 15, 1.5), over: `<path d="M30 60H310" stroke="${DYE.gold}" stroke-width="2.4"/>` });
    const board = leather({ shape: poly([[112, 16], [228, 16], [228, 52], [112, 52]]), fill: DYE.teal, opacity: 0.92, holes: beads([118, 21], [222, 21], 11, 1.2).concat(beads([118, 47], [222, 47], 11, 1.2)), over: `<text x="170" y="43" text-anchor="middle" font-family="'Noto Serif CJK SC','Songti SC','SimSun',serif" font-weight="900" font-size="22" letter-spacing="4" fill="#f6dc9c">兜率宮</text>` });
    const hanging = side => `<path d="M${170 + side * 112} 100Q${170 + side * 96} 190 ${170 + side * 118} 300L${170 + side * 80} 300Q${170 + side * 60} 190 ${170 + side * 40} 100Z" fill="${DYE.red}" fill-opacity="0.6" stroke="${DYE.ink}" stroke-width="1"/>`;
    const drapes = [false, true].map(flip => place(flip ? 340 : 0, 0, 1, `
      <path d="M20 58L45 42H133V58Z" fill="#872521" stroke="#52150d" stroke-width="1.3"/>
      <path d="M28 55H124M45 48H130M44 117H64M43 349H65" stroke="#efae43" stroke-width="3"/>
      <path d="M60 100Q76 164 72 207Q78 267 66 303L78 296L93 305 88 294Q88 171 119 100Z" stroke="#f4ac4c" fill="#901c23" stroke-width="1.4"/>
      <path d="M97 100Q78 167 81 278M70 104L77 141" stroke="#e6a342" stroke-width="1.5" fill="none"/>
      ${lantern(24, 124, .5)}
      ${roundel(71, 78, .15)}
      ${roundel(114, 78, .15)}
    `, flip)).join('');
    return hanging(-1) + hanging(1) + post(54) + post(286) + lintel + drapes + board;
  })()
};

/** The floor of the palace, in the order tools/level.mjs names the tiles: boards over dark stone, and galleries to stand on. */
export const palace = {
  file: 'palace.png',
  width: 240,
  height: 48,
  scale: 2,
  svg: (() => {
    const stone = x => `<rect x="${x}" y="0" width="48" height="48" fill="#2c1a14" fill-opacity="0.93"/>`;
    const top = stone(0) + `<rect x="0" y="0" width="48" height="7" fill="${DYE.crimson}" fill-opacity="0.95"/><path d="M0 0.5H48M0 7H48" stroke="${DYE.ink}" stroke-width="1"/><path d="M0 3.6H48" stroke="${DYE.gold}" stroke-opacity="0.8" stroke-width="1"/>`;
    const fill = stone(48) + `<g fill="#f4d9a0" fill-opacity="0.14"><path d="${slit([52, 16], [92, 16], 1)}${slit([52, 36], [92, 36], 1)}${slit([72, 2], [72, 14], 1)}${slit([60, 18], [60, 34], 1)}${slit([84, 18], [84, 34], 1)}"/></g>`;
    // A gallery: a rail of boards with a carved skirt under it. An end piece is the same rail pushed in from its side.
    const gallery = (x, from, to) =>
      [6, 18, 30, 42].map(at => `<path d="${crescent(x + at, 17, 4.6, 90)}" fill="${DYE.gold}" fill-opacity="0.85" stroke="${DYE.ink}" stroke-width="0.6"/>`).join('') +
      `<rect x="${x + from}" y="4" width="${to - from}" height="11" rx="2" fill="${DYE.crimson}" fill-opacity="0.93" stroke="${DYE.ink}" stroke-width="1.1"/>` +
      `<path d="M${x + Math.max(from, 0) + 3} 7.4H${x + Math.min(to, 48) - 3}" stroke="${DYE.gold}" stroke-opacity="0.8" stroke-width="1.1"/>`;
    return [top + palaceBand, fill, gallery(96, 3, 62), gallery(144, -14, 62), gallery(192, -14, 45)].map((art, i) => `<svg x="${i * 48}" y="0" width="48" height="48" viewBox="${i * 48} 0 48 48">${art}</svg>`).join('');
  })()
};

export const SCENERY = [screen, frame, far, gate, wisp, spark, chaff, tiles, arrow, pennant, ring, far2, tree, peach, moongate, orchard, far3, furnace, pill, vent, door, palace, staff];
