// Labels stay in the same Egret overlay as the controls. The engine projects, clips to the safe area,
// and turns the station pointer toward an off-screen target without moving any DOM elements.
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { createOverlayScreenMarkers3D } from '@egret/engine/webgl2/world3d';
import { glyph } from './engraving.mjs';
import { createScreenKit, controlScale, INK, SAFFRON, TURQUOISE, PAPER, SANS } from './kit.mjs';

export function nearStation(distance) {
  return distance >= -10 && distance <= 130;
}

export function createMarkers(overlay, camera, { sceneCanvas, stations, followers, calls=[], english=false }) {
  const { game } = overlay, scope = game.engine.createScope();
  const kit = createScreenKit(game, scope);
  const layer = createOverlayScreenMarkers3D({ overlay, sceneCanvas, camera });
  const margin = { left: 10, top: 88, right: 10, bottom: 112 };
  function badge(zh, destination) {
    const display = scope.use(new DisplayObjectContainer()),
      back = display.addChild(scope.use(new Sprite())).graphics,
      pin = display.addChild(scope.use(new Sprite())),
      width = destination ? 132 : 106, tint = destination ? SAFFRON : TURQUOISE;
    back.smoothing = 0.8;
    back.lineStyle(1.4, tint, 0.88).beginFill(INK, 0.86).drawRoundRect(0, 0, width, 34, 9).endFill().lineStyle(0);
    pin.x = 17;
    pin.y = 17;
    pin.graphics.smoothing = 0.8;
    if (destination) pin.graphics.beginFill(tint).moveTo(-7, -6).lineTo(8, 0).lineTo(-7, 6).lineTo(-4, 0).endFill();
    else pin.graphics.beginFill(tint).drawCircle(0, 0, 4.5).endFill();
    // A distant station must not cost a label raster during title start-up.
    display.alpha = 0;
    const prepare = async () => {
      await kit.label(display, zh, { x: 29, y: 5.5, color: PAPER, family: SANS, size: 18, weight: 600,
        width: width - 39, align: 'center' });
      if (!display.isDisposed) display.alpha = 1;
    };
    return { display, pin, prepare };
  }

  const stops = stations.map((stop) => {
    const mark = badge(stop.zh, true);
    const entry = layer.add(mark.display, { target: [stop.x, stop.y + 8, stop.z], clampToEdge: true, margin });
    entry.setVisible(false);
    return { ...mark, entry, s: stop.s };
  });
  const crew = followers.map(({ node, zh }) => {
    const mark = badge(zh, false);
    const entry = layer.add(mark.display, { target: node, offset: [0, 3.6, 0], maxDistance: 115, margin });
    return { ...mark, entry };
  });
  // Keep speed signs beside the road. Only the next unclaimed sign is
  // projected and its label is prepared lazily on the first driving frame.
  const signals = calls.map(call => {
    const mark = badge(call.zh, false);
    mark.pin.graphics.clear();
    glyph(mark.pin.graphics, 'horn', 0, 0, SAFFRON, .64);
    const entry = layer.add(mark.display, { target: [call.x, call.y, call.z], margin });
    entry.setVisible(false);
    return { ...mark, entry };
  });
  // A single roadside transfer flag, retargeted for each
  // leg. Its label is only rasterised if the player takes a job.
  const drop = badge(english?'Unload':'交货', false);
  drop.pin.graphics.clear();
  glyph(drop.pin.graphics, 'crate', 0, 0, SAFFRON, .74);
  drop.entry = layer.add(drop.display, { target:[0,0,0], margin });
  drop.entry.setVisible(false);
  let unloading = false;
  const all = [...stops, ...crew, ...signals, drop];
  kit.onScreenChange((screen) => {
    const f = controlScale(screen);
    for (const { display } of all) display.scaleX = display.scaleY = f;
  });
  let shown = true, active, signal;
  return {
    setDrop(point) { drop.entry.retarget(point); },
    update(nextIndex, s, callIndex, showDrop=false) {
      if (!shown) return;
      if (unloading !== showDrop) {
        unloading = showDrop;
        drop.entry.setVisible(showDrop);
      }
      if (signals[callIndex] !== signal) {
        signal?.entry.setVisible(false);
        signal = signals[callIndex];
        signal?.entry.setVisible(true);
      }
      const stop = stops[nextIndex], next = stop && nearStation(stop.s - s) ? stop : undefined;
      if (active !== next) {
        active?.entry.setVisible(false);
        active = next;
        active?.entry.setVisible(true);
      }
      layer.update();
      for (const mark of all) {
        if (!mark.prepare || !mark.entry.visible) continue;
        void mark.prepare().catch((err) => {
          if (scope.state === 'open') console.warn('Station marker', err);
        });
        mark.prepare = null;
      }
      if (active) active.pin.rotation = active.entry.onEdge ? active.entry.angle * 180 / Math.PI : 90;
    },
    set visible(on) {
      shown = on;
      for (const { entry } of crew) entry.setVisible(on);
      if (!on) {
        unloading = false;
        drop.entry.setVisible(false);
        signal?.entry.setVisible(false);
        signal = undefined;
        active?.entry.setVisible(false);
        active = undefined;
      }
    },
    dispose() {
      layer.dispose();
      kit.dispose();
      scope.dispose();
    }
  };
}
