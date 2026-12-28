// A single Egret Play host, native UI/input and the game's layered illustration textures.
import {
  Bitmap,
  Sprite,
  DisplayObjectContainer,
  after,
  createAssetRef,
  createAssetType,
  createImageData2D,
  createTexture,
  isTexture,
  createSharedMaterial2D,
} from '@egret/engine';
import { observeDisplay } from '@egret/engine/display';
import { play } from '@egret/engine/play';
import { createUiSemantics } from '@egret/engine/ui/semantics';

export const W = 1280;
export const H = 720;
const FALLBACK_FONTS = '"PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", "Microsoft YaHei", sans-serif';
const CAMPUS_FONT = '500 16px "Love Campus TC"', SAMPLE = '心動選修課';
export let UI_FONT = 'Arial, "Love Campus TC", ' + FALLBACK_FONTS;

// A change to the orientation media query can give Chromium a fresh, unloaded
// FontFace even though document.fonts.status is still "loaded". The text host
// checks the entire family list, including that face for Latin-only labels.
function prepareUiFont() {
  const fonts = document.fonts;
  if (!fonts || fonts.check(CAMPUS_FONT, SAMPLE)) return;
  return fonts.load(CAMPUS_FONT, SAMPLE).then(
    () => 'Arial, "Love Campus TC", ' + FALLBACK_FONTS,
    () => 'Arial, ' + FALLBACK_FONTS,
  );
}

/** Game budget for UI and characters. Backdrops have a separate, bounded allowance. */
export const MAX_IMAGE_PIXELS = 1000000;

const EASE = {
  linear: t => t,
  out: t => 1 - (1 - t) ** 3,
  in: t => t ** 3,
  inOut: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

/** A place in the display tree that shows one painted picture and can swap it for another. */
export class Pic {
  constructor(stage) {
    this.stage = stage;
    this.node = new DisplayObjectContainer();
    this.bitmap = null;
    this.lease = null;
    this.token = 0;
    this.dead = false;
    // During navigation a whole parent can be retired while an illustration
    // is decoding. Reparenting a live portrait must keep its texture.
    observeDisplay(this.node, { disposed: () => {
      this.dead = true;
      this.token++;
      this.lease?.release();
      this.bitmap = this.lease = null;
    } });
  }

  /**
   * Show a painted canvas. `res` is how many canvas pixels there are per game
   * unit. A `key` names a picture that can be reused; without one the picture is unique.
   */
  async show(canvas, res = 1, key) {
    if (this.dead) return;
    const token = ++this.token;
    let lease;
    try {
      lease = await this.stage.texture(canvas, key);
    } catch (error) {
      if (!this.dead && token === this.token) this.stage.fail(error);
      return;
    }
    if (token !== this.token || this.dead) {
      lease.release();
      return;
    }
    const bitmap = new Bitmap(lease);
    bitmap.scaleX = bitmap.scaleY = 1 / res;
    const old = this.bitmap,
      oldLease = this.lease;
    // The picture goes underneath anything else attached to this node.
    this.node.addChildAt(bitmap, 0);
    this.bitmap = bitmap;
    this.lease = lease;
    if (old) {
      this.node.removeChild(old);
      old.dispose();
      oldLease.release();
    }
  }

  /** Paint and show in one step: draw(g) works in game units. */
  paint(w, h, res, draw, key) {
    return this.show(this.stage.canvas(w, h, res, draw), res, key);
  }

  clear() {
    this.token++;
    if (this.bitmap) {
      this.node.removeChild(this.bitmap);
      this.bitmap.dispose();
      this.lease.release();
      this.bitmap = this.lease = null;
    }
  }

  /** Multiply the picture by a colour (linear light) and choose how it blends. */
  tint(r = 1, g = 1, b = 1, a = 1, blend = 'normal') {
    this.node.sharedMaterial = this.stage.material(r, g, b, a, blend);
  }

  destroy() {
    if (!this.dead) this.node.dispose();
  }
}

/** Start the engine on a canvas. backend is 'webgl2' or 'webgpu'. */
export async function createStage(parent, { backend = 'webgl2', pixelRatio = 1, onError } = {}) {
  const semantics = createUiSemantics({ maxNodes: 4096 });
  let stage;
  let processInput = () => {};
  // Register the same local glyphs before the engine measures or rasterizes any dialogue.
  UI_FONT = (await prepareUiFont()) ?? UI_FONT;
  const native = await play({
    parent, width: W, height: H, fit: 'expand', portrait: { width: 400, height: 672 }, fontFamily: UI_FONT,
    backend, pixelRatio, background: 0x14122a, renderMode: 'on-demand',
    // The existing game mixer owns music/voices. Do not create a second one.
    audio: false, blendSpace: 'linear', semantics,
    onError(error) { if (stage) stage.fail(error); else onError?.(error); },
    update() { processInput(); },
  });
  const { engine, canvas } = native;
  canvas.id = 'stage';
  canvas.tabIndex = 0;
  canvas.dataset.backend = backend;
  canvas.setAttribute('aria-label', parent.getAttribute('aria-label'));
  const { host, scope } = native.browser;
  // World artwork remains below native controls. The curtain is a separate
  // stage child above both of these layers, including any active native modal.
  const overlay = engine.stage.addChild(scope.use(new DisplayObjectContainer()));
  // Painted canvases reach the engine as textures through its asset manager.
  const type = createAssetType('love-elective-picture', isTexture);
  const waiting = new Map();
  engine.assets.register(type, {
    async load(ref) {
      const source = waiting.get(ref.id);
      waiting.delete(ref.id);
      const image = source instanceof ImageData ? source
        : source.getContext('2d').getImageData(0, 0, source.width, source.height);
      const pixels = new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength);
      return createTexture(createImageData2D({ width: source.width, height: source.height, pixels }));
    },
    dispose(texture) {
      texture.dispose();
    },
  });

  const materials = new Map();
  const tweens = new Set();
  const tickers = new Set();
  const kept = [];
  let serial = 0,
    failed = false,
    started = false;

  // A single clock, world and input surface survive every change of orientation.
  // Play centres its design. The campus uses the entire safe rectangle instead.
  const root = native.world.addChild(scope.use(new DisplayObjectContainer()));
  const layoutListeners = new Set();
  function measure(screen) {
    const portrait = screen.design.width === 400;
    const area = portrait ? screen.safe : screen.designRect;
    root.x = area.x - screen.designRect.x;
    root.y = area.y - screen.designRect.y;
    return { portrait, w: area.width, h: area.height, x: area.x, y: area.y };
  }

  stage = {
    engine,
    layout: measure(native.browser.screen),
    onLayout(fn) {
      layoutListeners.add(fn);
      return () => layoutListeners.delete(fn);
    },
    host,
    backend,
    canvasElement: canvas,
    native,
    semantics,
    root,
    overlay,
    pointer: {
      get x() { return native.pointer.x - root.x; },
      get y() { return native.pointer.y - root.y; },
    },

    /** A new offscreen canvas of w x h game units at `res` pixels per unit, already scaled for drawing. */
    canvas(w, h, res, draw, pixelBudget = MAX_IMAGE_PIXELS) {
      const fit = Math.min(1, 4096 / (w * res), 4096 / (h * res), Math.sqrt(pixelBudget / (w * h * res * res)));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * res * fit));
      c.height = Math.max(1, Math.round(h * res * fit));
      const g = c.getContext('2d', { willReadFrequently: true });
      g.scale(c.width / w, c.height / h);
      draw(g);
      c.res = c.width / w;
      return c;
    },

    /** Turn a canvas into a texture lease. Pictures with the same key share one texture. */
    texture(source, key) {
      const id = key ?? 'p' + ++serial;
      if (!waiting.has(id)) waiting.set(id, source);
      return engine.assets.acquire(createAssetRef(type, id)).finally(() => waiting.delete(id));
    },

    /** Keep a keyed picture loaded for a while so returning to it is instant. */
    async keep(source, key, limit = 10) {
      if (kept.some(k => k.key === key)) return;
      const entry = { key, lease: null };
      kept.push(entry);
      entry.lease = await stage.texture(source, key);
      while (kept.length > limit) kept.shift().lease?.release();
    },

    material(r, g, b, a, blend) {
      const key = [r, g, b, a].map(v => Math.round(v * 100)).join(',') + blend;
      let m = materials.get(key);
      if (!m) materials.set(key, (m = createSharedMaterial2D({ light: [r, g, b, a], blend, filter: 'linear' })));
      return m;
    },

    pic(parent) {
      const p = new Pic(stage);
      (parent ?? stage.root).addChild(p.node);
      return p;
    },

    group(parent) {
      return (parent ?? stage.root).addChild(new DisplayObjectContainer());
    },

    /** A solid rectangle, for fades and bars; costs no texture. */
    rect(parent, color, w = W, h = H) {
      const s = (parent ?? stage.root).addChild(new Sprite());
      s.graphics.beginFill(color).drawRect(0, 0, w, h).endFill();
      return s;
    },

    /**
     * Animate numeric properties of a display object (or any object).
     * Returns a promise that resolves when the tween ends or is replaced.
     */
    tween(target, to, seconds, { ease = 'out', delay = 0 } = {}) {
      const properties = Object.keys(to);
      for (const active of tweens) {
        if (active.target === target && properties.some(key => key in active.to)) active.cancel();
      }
      return new Promise(resolve => {
        let deferred, motion;
        const finish = () => {
          tweens.delete(entry);
          resolve();
        };
        const entry = { target, to, cancel() {
          deferred?.cancel();
          motion?.dispose();
          finish();
        } };
        const start = () => {
          const from = properties.map(key => target[key]);
          // The engine owns the time and lifecycle. Retain the game's existing easing curves.
          motion = engine.createTween(scope, {
            from: 0,
            to: 1,
            durationSeconds: Math.max(0.0001, seconds),
            onUpdate(progress) {
              const value = EASE[ease](progress);
              try {
                for (const [index, key] of properties.entries()) {
                  target[key] = progress === 1 ? to[key] : from[index] + (to[key] - from[index]) * value;
                }
              } catch {
                // A screen may dispose a display object before its transition completes.
                queueMicrotask(entry.cancel);
              }
              return undefined;
            },
            onComplete: finish,
          });
          motion.start();
        };
        tweens.add(entry);
        if (delay > 0) deferred = after(engine, scope, delay, start);
        else start();
      });
    },

    wait(seconds) {
      return new Promise(resolve => after(engine, scope, seconds, resolve));
    },

    /** Call fn(dt, time) every frame until the returned function is called. */
    onTick(fn) {
      tickers.add(fn);
      return () => tickers.delete(fn);
    },

    fail(error) {
      if (failed) return;
      failed = true;
      onError?.(error);
    },

    start() {
      if (started) return;
      started = true;
      // Play already owns the frame loop. Keep world motion on its engine
      // clock; no additional renderer, requestAnimationFrame or input device.
      stage.root.sharedMaterial = stage.material(1, 1, 1, 1, 'normal');
      engine.clock.onTick(scope, tick => {
        const dt = Math.min(0.05, tick.deltaSeconds);
        for (const fn of [...tickers]) fn(dt, tick.elapsedSeconds);
        return undefined;
      });
    },
  };

  const handlers = { down: new Set(), up: new Set(), move: new Set(), key: new Set() };
  stage.on = (kind, fn) => {
    handlers[kind].add(fn);
    return () => handlers[kind].delete(fn);
  };
  const emit = (kind, ...args) => {
    for (const fn of [...handlers[kind]]) fn(...args);
  };

  // Native controls consume their own pointer taps. Expose only an unconsumed
  // background press/release for full-scene story advancement; preserve the
  // background pointer position for the existing parallax artwork.
  let backgroundContact = false;
  let lastX = native.pointer.x, lastY = native.pointer.y;
  processInput = () => {
    const p = native.pointer;
    const { x, y } = stage.pointer;
    const point = { pointerType: native.device === 'touch' ? 'touch' : 'mouse' };
    if (p.pressed) {
      backgroundContact = true;
      emit('down', x, y, point);
    }
    if (x !== lastX || y !== lastY) {
      lastX = x; lastY = y;
      emit('move', x, y, point);
    }
    if (backgroundContact && p.released) {
      backgroundContact = false;
      emit('up', x, y, point);
    } else if (backgroundContact && !p.down) {
      backgroundContact = false;
      emit('up', -1, -1, point);
    }
  };
  // Only the latest size may replace the active layout if the device turns
  // again while the bundled font is being reattached.
  let layoutRequest = 0;
  const arrange = screen => {
    const before = stage.layout;
    stage.layout = measure(screen);
    for (const fn of [...layoutListeners]) {
      if (layoutListeners.has(fn)) fn(stage.layout, before);
    }
    stage.afterLayout?.();
  };
  const unsubscribe = native.browser.onScreenChange(screen => {
    backgroundContact = false;
    const request = ++layoutRequest;
    const ready = prepareUiFont();
    if (!ready) return arrange(screen);
    ready.then(family => {
      if (scope.signal.aborted || request !== layoutRequest) return;
      UI_FONT = native.fontFamily = family;
      arrange(screen);
    }).catch(stage.fail);
  });
  scope.use({ dispose: unsubscribe });

  // The native Play listener runs first; a shortcut is forwarded only when
  // Play admitted the key rather than a focused control/modal consuming it.
  // Keep the actual event timing for hold-to-skip reader mode.
  const shortcut = event => {
    if (!event.repeat && native.keys.pressed(event.code)) emit('key', event.key, event);
  };
  const contextmenu = event => event.preventDefault();
  canvas.addEventListener('keydown', shortcut);
  canvas.addEventListener('contextmenu', contextmenu);
  scope.use({ dispose() {
    canvas.removeEventListener('keydown', shortcut);
    canvas.removeEventListener('contextmenu', contextmenu);
  } });
  if (document.activeElement === document.body) canvas.focus({ preventScroll: true });
  return stage;
}
