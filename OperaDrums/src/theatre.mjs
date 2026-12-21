// An opaque scene below the native views. The stills and the twelve poses share the
// same texture leases as the programme cards; a strike never fetches an image.
import { Bitmap, createSharedMaterial2D } from '@egret/engine';
import { LEAD } from './sim/chart.mjs';

export const SCENERY = ['assets/phoenix.webp', 'assets/stage.webp', 'assets/roles.webp', 'assets/brush-title.webp'];
const smooth = createSharedMaterial2D({ filter: 'linear' });
const gold = 0xffdb88;
const ink = 0x080f1c;

function box(g, color, x, y, width, height, alpha = 1) {
  g.beginFill(color, alpha).drawRect(x, y, width, height).endFill();
}
function disc(g, color, x, y, r, alpha) {
  g.beginFill(color, alpha).drawCircle(x, y, r).endFill();
}

export function createTheatre(game, leases) {
  const hall = game.sprite();
  const picture = (parent, lease) => {
    const b = game.scope.use(new Bitmap(lease));
    b.sharedMaterial = smooth;
    parent.addChild(b);
    return b;
  };
  const dark = game.sprite(g => box(g, ink, 0, 0, 1, 1), hall);
  // Extend the wings across wide displays. Crop a dim slice on either side so
  // the stage, the timing window and the distance travelled by a note stay fixed.
  const wings = [picture(hall, leases[1]), picture(hall, leases[1])];
  const hero = picture(hall, leases[0]);
  const dim = game.sprite(g => {
    for (let i = 0; i < 36; i++) box(g, ink, 0, i, 1, 1, Math.min(1, (i + 1) / 36));
  }, hall);
  const shade = game.sprite(g => {
    for (let i = 0; i < 24; i++) box(g, ink, i, 0, 1, 1, Math.min(.85, i * .065));
  }, hall);
  // Scaling by height alone would put the lead out of frame on an upright phone.
  function fit(performing) {
    const { x, y, width: w, height: h } = game.screen;
    const tall = game.orientation === 'portrait';
    dark.x = x; dark.y = y; dark.scaleX = w; dark.scaleY = h;
    hero.visible = dim.visible = !performing;
    shade.visible = tall && !performing;
    shade.x = x + w - 360; shade.y = y;
    shade.scaleX = 15; shade.scaleY = h;
    for (const [i, wing] of wings.entries()) {
      wing.visible = performing && !tall && w > 960;
      if (!wing.visible) continue;
      const span = (w - 960) * .5, crop = Math.min(390, Math.ceil(span * 1.25));
      wing.sourceRect = { x: i ? 1536 - crop : 0, y: 0, width: crop, height: 864 };
      wing.x = i ? x + w - span : x; wing.y = y;
      wing.scaleX = span / crop; wing.scaleY = h / 864;
      wing.alpha = .29;
    }
    if (performing) return;
    const height = tall ? Math.max(h * 0.51, w * 0.78) : Math.max(h, w * 941 / 1672);
    const width = height * 1672 / 941;
    hero.scaleY = hero.scaleX = height / 941;
    const center = tall ? w * 0.26 : Math.max(170, (w - 590) / 2);
    hero.x = x + Math.max(w - width, Math.min(0, center - width * .27));
    hero.y = y + (tall ? 0 : (h - height) * .38);
    dim.x = x; dim.scaleX = w;
    dim.scaleY = (tall ? height * .29 : h * .48) / 36;
    dim.y = y + (tall ? height : h) - 36 * dim.scaleY;
  }

  function dress(parent) {
    const backdrop = picture(parent, leases[1]);
    backdrop.scaleX = backdrop.scaleY = 960 / 1536;
    game.sprite(g => {
      box(g, ink, 0, 0, 960, 540, .12);
      box(g, ink, 0, 265, 960, 63, .56);
      box(g, ink, 0, 328, 960, 14, .22);
      box(g, ink, 0, 488, 960, 52, .46);
      for (let i = 0; i < 5; i++) {
        box(g, gold, 372 + 10 * i, 474 + i, 216 - 20 * i, 1, .15);
      }
    }, parent);
    const footlight = game.sprite(g => {
      for (let r = 1; r <= 6; r++) disc(g, gold, 0, 0, r * 15, .052);
    }, parent);
    footlight.y = 408;
    const actor = picture(parent, leases[2]);
    // The sheet has four poses per role. Crop above the adjoining row's crown.
    const frames = [ [1, 245], [248, 259], [512, 252] ].map(([y, height]) =>
      [0, 1, 2, 3].map(i => ({ x: 256 * i, y, width: 256, height })));
    const stamp = game.sprite(g => {
      box(g, ink, -113, -61, 226, 122, .81);
      for (const y of [-59, 59]) {
        box(g, gold, -111, y, 222, 1, .85);
        box(g, gold, -97, y > 0 ? y - 4 : y + 4, 194, 1, .4);
      }
      for (let i = 0; i < 5; i++) {
        const x = -76 + i * 38;
        box(g, gold, x - 1, -19, 2, 38, .8);
        box(g, gold, x - 7, -15, 14, 30, .72);
        disc(g, 0xb47938, x, 0, 13, 1);
        disc(g, 0x471e21, x, 0, 12, 1);
      }
    }, parent);
    stamp.x = 743; stamp.y = 404;
    const lamps = Array.from({ length: 5 }, (_, i) => {
      const lamp = game.sprite(g => {
        disc(g, 0xff6d25, 0, 0, 18, .32);
        disc(g, 0xdd3f20, 0, 0, 12, 1);
        disc(g, gold, 0, 0, 6, 1);
        disc(g, 0xfffbce, 0, 0, 3, 1);
      }, stamp);
      lamp.x = -76 + i * 38;
      return lamp;
    });
    const name = game.text('', { layer: parent, x: 742, y: 368, align: 'center', baseline: 'middle', size: 20, bold: true, color: gold });
    const caption = game.text('', { layer: parent, x: 742, y: 440, align: 'center', baseline: 'middle', size: 16, bold: true, color: 0xfff3d3 });
    let role = 0, last = -1, accentAt = -10, stepAt = -10, step = 0, big = false;
    function start(id, title, tip) {
      role = id === 'jijifeng' || id === 'encore' ? 2 : id === 'tangma' ? 1 : 0;
      last = -1; accentAt = stepAt = -10; step = 0; big = false;
      name.text = title; caption.text = tip;
      frame(0, 1, 0);
    }
    function strike(time, result) {
      if (result.type === 'empty' || result.judgement === 'miss') return;
      if (result.type === 'double' || result.note?.big) {
        accentAt = time;
        big = result.type === 'double';
      } else if (time - stepAt > .12) {
        stepAt = time;
        step = result.note?.kind === 'gong' ? 1 : 2;
      }
    }
    function frame(time, bpm, combo,space=true) {
      const beat = (time - LEAD.seconds) * bpm / 60 - LEAD.beats;
      const calm = game.reducedMotion, phase = Math.max(0, beat);
      const accent = space && !calm && time - accentAt < .44, mark = Math.floor(phase);
      const pose = calm || beat < 0 ? 0 : accent ? 3 : time - stepAt < .22 ? step : [0,1,2,1,0,2,1,3][mark % 8];
      if (pose !== last) {
        actor.sourceRect = frames[role][pose];
        actor.scaleX = actor.scaleY = 160 / frames[role][pose].height;
        last = pose;
      }
      const progress = phase - mark;
      const travel = calm ? 0 : (role === 1 ? 56 : 32) * Math.sin(phase * Math.PI / 4);
      const lift = calm || beat < 0 ? 0 : (pose === 2 ? 9 : 3) * Math.sin(progress * Math.PI);
      footlight.x = 480 + travel;
      footlight.alpha = !space ? .28 : accent ? 1 : .45 + Math.min(1, combo / 15) * .32;
      actor.x = footlight.x - actor.scaleX * 128;
      actor.y = 479 - actor.scaleY * frames[role][pose].height - lift;
      for (let i = 0; i < lamps.length; i++) {
        const lamp = lamps[i];
        lamp.visible = space && (i < Math.min(5, combo) || big && accent);
        lamp.scaleX = lamp.scaleY = accent && big ? 1.28 : 1;
      }
    }
    return { start, strike, frame, relabel(title, tip) { name.text = title; caption.text = tip; } };
  }
  return { fit, dress };
}
