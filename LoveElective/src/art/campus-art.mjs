import { HEROINE_IDS } from '../data/cast.mjs';
import { stops } from '../data/trips.mjs';
import { SCENE_W, SCENE_H, drawScene } from './scenes.mjs';
import { drawCampusMap } from './map.mjs';

const locations = new Set(["gate","classroom","library","field","artroom","musicroom","lab","cafe","rooftop","dorm","street","festival"]);
const imageRequests = new Map();
const remadeScenes = new Set([...locations, 'campus-map', 'pool', 'lounge', 'bath-lounge']);
const nightImages = new WeakSet();
const variants = { 'gate:night': 'gate-night', 'rooftop:day': 'rooftop-day', 'campus-map:night': 'campus-night' };

/** A lighting-specific painting can fall back to the same place at the base exposure. */
async function locationArt(id, light) {
  const variant = variants[id + ':' + light];
  if (variant) {
    const image = await campusImage('remake/' + variant);
    if (image) {
      if (light === 'night') nightImages.add(image);
      return image;
    }
  }
  return campusImage(id);
}

let phoneSky;
export function preparePhoneSky() {
  return campusImage('remake/phone-sky').then(image => { phoneSky = image; });
}
export function loadJournalArt(id) {
  return campusImage('remake/' + id);
}
export function paintPhoneSky(g, image = phoneSky) {
  g.fillStyle = '#142341';
  g.fillRect(0, 0, SCENE_W, SCENE_H);
  if (image) cover(g, image);
}
const outside = new Set(['gate', 'field', 'rooftop', 'street', 'festival']);
// These original paintings already carry their evening lighting and foreground.
const eveningPaintings = { pool: 'field', lounge: 'dorm', 'bath-lounge': 'cafe' };
// Interior paintings already include near-field props. Keep only the independent
// canopy at the gate and festival, where it passes above the characters.
const foreground = {
  gate: ['sakura', -52, -53, 300, 1],
  festival: ['sakura', -69, -52, 275, 0.72],
};

function campusImage(name) {
  // One decoded panorama occupies about six MiB. Retain nearby stops only.
  if (imageRequests.has(name)) {
    const active = imageRequests.get(name);
    imageRequests.delete(name);
    imageRequests.set(name, active);
  } else {
    const load = async key => {
      const image = new Image();
      image.src = new URL('../../assets/campus/' + key + '.webp', import.meta.url).href;
      return image.decode().then(() => image, () => null);
    };
    const request = remadeScenes.has(name)
      ? load('remake/' + name).then(image => image ?? load(name))
      : load(name);
    imageRequests.set(name, request);
    if (imageRequests.size > 8) imageRequests.delete(imageRequests.keys().next().value);
    request.then(image => {
      if (!image && imageRequests.get(name) === request) imageRequests.delete(name);
    });
  }
  return imageRequests.get(name);
}

function cover(g, image) {
  const scale = Math.max(SCENE_W / image.naturalWidth, SCENE_H / image.naturalHeight);
  const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, (SCENE_W - width) / 2, (SCENE_H - height) / 2, width, height);
}

function grade(g, light, outdoors) {
  if (light === 'day') return;
  g.save();
  const wash = g.createLinearGradient(0, 0, 0, SCENE_H);
  if (light === 'dusk') {
    wash.addColorStop(0, outdoors ? '#6e64a54b' : '#885b7659');
    wash.addColorStop(0.52, '#d2817a28');
    wash.addColorStop(1, '#4231566b');
    g.fillStyle = wash;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
    const reflection = g.createRadialGradient(905, 287, 20, 905, 287, 600);
    reflection.addColorStop(0, '#ffbe8354');
    reflection.addColorStop(1, '#ffbe8300');
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = reflection;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
  } else {
    wash.addColorStop(0, outdoors ? '#101735a0' : '#151d41ac');
    wash.addColorStop(0.6, '#25245492');
    wash.addColorStop(1, '#0c142fc1');
    g.fillStyle = wash;
    g.fillRect(0, 0, SCENE_W, SCENE_H);
  }
  g.restore();
}

function rim(g, light) {
  const shadow = g.createRadialGradient(670, 330, 220, 655, 350, 830);
  shadow.addColorStop(0, '#171c3e00');
  shadow.addColorStop(1, light === 'night' ? '#100d3f7a' : '#24214552');
  g.fillStyle = shadow;
  g.fillRect(0, 0, SCENE_W, SCENE_H);
}

function front(g, image, settings, light) {
  const [, x, y, w, opacity] = settings;
  g.save();
  g.globalAlpha = opacity;
  if (light === 'night') g.filter = 'brightness(0.57) saturate(0.71)';
  else if (light === 'dusk') g.filter = 'brightness(0.85) saturate(0.93)';
  g.drawImage(image, x, y, w, w * image.naturalHeight / image.naturalWidth);
  g.restore();
}

/** Load only the currently requested location and its foreground cutout. */
export async function loadCampusScene(id, light = 'day') {
  if(/^room-[0-3]$/.test(id)){
    const painting=await loadJournalArt('rooms');
    return painting?{painting,cell:Number(id.at(-1))}:loadCampusScene('dorm','dusk');
  }
  if (id.startsWith('memory-') || id==='after-home') {
    const [,girl,index] = id.split('-'), i = id==='after-home'?7:HEROINE_IDS.indexOf(girl);
    if (i>=0 && (index==='6' || i===7)) {
      const painting=await loadJournalArt('highlight-'+(i<4?1:2));
      if(painting)return {painting,cell:i%4};
    }
    if (i>=0 && i<7 && /^[0-7]$/.test(index)) {
      const painting=await loadJournalArt('film-'+girl);
      if(painting)return {painting,cell:Number(index),rows:4};
    }
    return loadCampusScene('commencement','day');
  }
  if (id.startsWith('future-')) {
    const index = HEROINE_IDS.indexOf(id.slice(7));
    if (index >= 0) {
      const painting = await campusImage('remake/graduation-' + (index < 4 ? 1 : 2));
      if (painting) return { painting, cell: index % 4 };
    }
    return loadCampusScene('commencement', 'day');
  }
  const cell = stops.indexOf(id);
  if (cell !== -1) {
    const painting = await campusImage('remake/excursion-' + (cell < 4 ? 1 : 2));
    return painting ? { painting, cell: cell % 4 } : null;
  }
  if (Object.hasOwn(eveningPaintings, id)) {
    const painting = await campusImage(id);
    return painting ? { painting } : null;
  }
  if (!locations.has(id)) return null;
  const settings = light === 'night' ? null : foreground[id];
  const [painting, prop] = await Promise.all([locationArt(id, light), settings && campusImage(settings[0])]);
  return painting ? { painting, prop, settings } : null;
}

/** A matte painting behind the actor, and a transparent independent near plane. */
export function paintCampusScene(g, id, plane, light, art) {
  if (!art) {
    drawScene(g, id.startsWith('future-') ? 'festival' : stops.includes(id) ? 'street' : eveningPaintings[id] ?? id, plane, light);
    return;
  }
  if (plane === 'mid') {
    if (Number.isInteger(art.cell)) {
      const w = art.painting.naturalWidth / 2, h = art.painting.naturalHeight / (art.rows ?? 2);
      // Inset the atlas crop to exclude adjacent artwork at the filtering edge.
      const factor = Math.max(SCENE_W / (w - 6), SCENE_H / (h - 6));
      const dw = (w - 6) * factor, dh = (h - 6) * factor;
      g.drawImage(art.painting, art.cell % 2 * w + 3, Math.floor(art.cell / 2) * h + 3,
        w - 6, h - 6, (SCENE_W - dw) / 2, (SCENE_H - dh) / 2, dw, dh);
      rim(g, light);
      return;
    }
    cover(g, art.painting);
    const lit = nightImages.has(art.painting) || id === 'festival' || Object.hasOwn(eveningPaintings, id)
      || (id === 'rooftop' && light !== 'day');
    if (!lit) grade(g, light, outside.has(id));
    rim(g, light);
  } else if (plane === 'near' && art.prop) front(g, art.prop, art.settings, light);
}

export async function loadCampusMap(light = 'day', tall = false) {
  if (tall) {
    const image = await campusImage(light === 'night' ? 'remake/campus-tall-night' : 'remake/campus-tall');
    if (image && light === 'night') nightImages.add(image);
    if (image) return image;
  }
  return locationArt('campus-map', light);
}

const lamps = [[640, 412], [670, 435], [620, 439], [640, 611], [581, 606], [699, 605],
  [269, 406], [375, 405], [518, 253], [744, 276], [923, 452], [1119, 539], [994, 525], [844, 564]];

export function paintCampusMap(g, light, image, w = SCENE_W, h = SCENE_H) {
  if (h > w) {
    // The eleven entrances are painted at matching fractions of the tall atlas.
    // Extend the sky and avenue on long cover screens, keeping pin positions fixed.
    if (image) {
      g.imageSmoothingQuality = 'high';
      g.drawImage(image, 0, 0, w, h);
    } else {
      g.save();
      g.scale(w / SCENE_W, h / SCENE_H);
      drawCampusMap(g, light);
      g.restore();
    }
    if (light === 'dusk') {
      const hour = g.createLinearGradient(0,0,0,h);
      hour.addColorStop(0,'#7e417447');
      hour.addColorStop(.4,'#ff902b1c');
      hour.addColorStop(1,'#53194c55');
      g.fillStyle=hour;
      g.fillRect(0,0,w,h);
    }
    return;
  }
  if (!image) {
    drawCampusMap(g, light);
    return;
  }
  cover(g, image);
  if (nightImages.has(image)) return;
  grade(g, light, true);
  if (light !== 'day') {
    for (const [x, y] of lamps) {
      const halo = g.createRadialGradient(x, y, 0, x, y, 24);
      halo.addColorStop(0, light === 'night' ? '#ffe6a9a8' : '#ffdf965b');
      halo.addColorStop(1, '#ffd48f00');
      g.fillStyle = halo;
      g.fillRect(x - 24, y - 24, 48, 48);
    }
  }
  rim(g, light);
}
