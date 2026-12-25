// The Chinese film includes baked-in text. Reuse the original illustrations and
// story cues for the English reel, without downloading a second encoded movie.
import { Sprite } from '@egret/engine';
import { placeIllustration } from './art/illustrations.mjs';
import { enIntro } from './language.mjs';
import { INTRO_LINES } from './story.mjs';

export async function englishPrologue({ app, scope, kit, reel, loading, skip, done }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const captions = await Promise.all(enIntro.map((text, index) => kit.label(reel, text, index === enIntro.length - 1
    ? { x: 0, y: 200, width: 960, align: 'center', size: 64, weight: 800, color: 0xffe3a5 }
    : { x: 28, y: 479, width: 756, align: 'center', size: 23, weight: 600, color: 0xffebca })));
  captions.forEach(caption => { caption.display.visible = false; });
  let shots, start, active = -1;
  kit.own(app.semantics.add({
    id: 'film-words', role: 'status',
    describe: () => ({
      name: enIntro[active] ?? '',
      bounds: active === enIntro.length - 1
        ? { x: 0, y: 200, width: 960, height: 90 }
        : { x: 28, y: 479, width: 756, height: 40 }
    })
  }));
  // The skip control remains available during a slow or failed fetch.
  Promise.all([app.art.cover(), app.art.heart(), app.art.chapter(1)]).then(([gate, heart, water]) => {
    if (scope.signal.aborted) return;
    shots = [[0, gate], [4.58, heart], [7.93, water], [9.70, heart], [14.15, gate]].map(([at, texture]) => {
      const image = placeIllustration(reel, scope, texture);
      image.visible = false;
      return { at, image, sx: image.scaleX, sy: image.scaleY };
    });
    const shade = reel.addChild(scope.use(new Sprite()));
    shade.graphics.beginLinearGradientFill(0, 344, 0, 540, [
      { offset: 0, color: 0x071419, alpha: 0 }, { offset: 1, color: 0x071419, alpha: 1 }
    ]).drawRect(0, 344, 960, 196).endFill();
    const veil = reel.addChild(scope.use(new Sprite()));
    veil.graphics.beginFill(0x061516, 0.65).drawRect(0, 0, 960, 540).endFill();
    veil.visible = false;
    for (const caption of captions) reel.addChild(caption.display);
    loading.display.visible = false;
    start = performance.now();
    shots.at(-1).veil = veil;
  }).catch(done);
  return {
    kit,
    update() {
      if (start === undefined) return;
      const t = (performance.now() - start) / 1000;
      if (t >= 22) return done();
      const next = INTRO_LINES.filter(([at]) => at <= t).length - 1;
      if (next !== active) {
        active = next;
        captions.forEach((caption, i) => { caption.display.visible = i === active; });
        app.semantics.publish();
      }
      for (const [i, { at, image, sx, sy, veil }] of shots.entries()) {
        image.visible = t >= at && t < (shots[i + 1]?.at ?? 22) + 0.55;
        if (!image.visible) continue;
        const zoom = reduced ? 1 : 1 + 0.016 * (t - at);
        image.scaleX = sx * zoom;
        image.scaleY = sy * zoom;
        image.x = 480 * (1 - zoom);
        image.y = 270 * (1 - zoom);
        image.alpha = reduced ? 1 : Math.min(1, (t - at) / 0.55);
        if (veil) veil.visible = active === enIntro.length - 1;
      }
    },
    escape: done,
    focusFirst: () => skip.focus(),
    dispose() {
      kit.dispose();
      scope.dispose();
    }
  };
}
