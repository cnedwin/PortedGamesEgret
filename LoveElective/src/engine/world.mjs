// The scene behind the interface: three background layers that slide against
// each other as the pointer moves, a character standing between them, drifting
// particles in front, and a few stage effects. This is what gives the flat
// paintings their sense of depth.
import { W, H } from './stage.mjs';
import { prepareScene, sceneQuality } from './scene-quality.mjs';
import { createAmbient } from './ambient.mjs';
import { makeFittingLight } from '../art/fitting-light.mjs';
import { fittingFrame } from './fitting-frame.mjs';
import { ambient, SCENE_W, SCENE_H } from '../art/scenes.mjs';
import { loadCampusScene, paintCampusScene } from '../art/campus-art.mjs';
import { loadStoryPortrait, paintStoryCharacter } from '../art/character-art.mjs';
import { FIGURE_W, FIGURE_H } from '../art/body.mjs';
import { createCampusAvatar, AVATAR_FLOOR, AVATAR_HEIGHT } from '../art/avatar.mjs';
import { avatarKey } from '../art/story-looks.mjs';
import { heart, star, ellipse, rgba } from '../art/draw.mjs';

/** How far each layer shifts with the pointer, and how much it is enlarged so its edges never show. */
const DEPTH = { far: { shift: 10, zoom: 1.03 }, mid: { shift: 24, zoom: 1.06 }, actor: { shift: 34 }, near: { shift: 58, zoom: 1.14 } };
/** Painting resolution of each layer: distant and blurred layers need fewer pixels. */
const LAYER_RES = { far: 0.5, near: 0.48 };

const PARTICLES = {
  petal: {
    size: 26,
    count: 22,
    draw(g) {
      g.fillStyle = '#ffc4d8';
      g.beginPath();
      g.moveTo(13, 2);
      g.bezierCurveTo(24, 6, 22, 20, 13, 24);
      g.bezierCurveTo(4, 20, 2, 6, 13, 2);
      g.fill();
      g.fillStyle = rgba('#ffffff', 0.5);
      g.fill(ellipse(11, 10, 3, 6));
    },
  },
  dust: {
    size: 32,
    count: 16,
    draw(g) {
      const r = g.createRadialGradient(16, 16, 0, 16, 16, 15);
      r.addColorStop(0, rgba('#fff6d8', 0.9));
      r.addColorStop(1, rgba('#fff6d8', 0));
      g.fillStyle = r;
      g.fillRect(0, 0, 32, 32);
    },
  },
  spark: {
    size: 28,
    count: 18,
    draw(g) {
      g.fillStyle = '#ffffff';
      g.fill(star(14, 14, 13, 3.6, 4));
    },
  },
  heart: {
    size: 40,
    count: 14,
    draw(g) {
      g.fillStyle = '#ff6f9c';
      g.fill(heart(20, 19, 13));
      g.fillStyle = rgba('#ffffff', 0.6);
      g.fill(ellipse(13, 13, 3, 4.5));
    },
  },
};

/** Which drifting particles suit each place and time of day. */
function particlesFor(scene, light) {
  if (['gate','commencement','springs'].includes(scene)) return 'petal';
  if (['lanterns','wheel','xmas','coast'].includes(scene)) return 'spark';
  if (light === 'night' && (scene === 'rooftop' || scene === 'field' || scene === 'festival')) return 'spark';
  return scene === 'street' || scene === 'field' || scene === 'rooftop' ? null : 'dust';
}

export function createWorld(stage) {
  const root = stage.group();
  const layers = {};
  for (const name of ['far', 'mid']) layers[name] = stage.pic(root);
  const air = createAmbient(stage, root);
  const partnerGroup = stage.group(root);
  const actorGroup = stage.group(root);
  layers.near = stage.pic(root);
  const fxGroup = stage.group(root);
  const flash = stage.rect(root, 0xffffff);
  flash.alpha = 0;

  const world = { root, scene: null, light: 'day', actor: null, zoom: 1, shakeTime: 0, calm: false };
  let particles = [],
    particleKind = null,
    sceneToken = 0,
    actorToken = 0;
  const cam = { x: 0, y: 0 };

  let weatherKind;
  world.campusWeather = weather => {
    weatherKind = air.show(world.scene, weather, world.light);
  };

  function place(name) {
    const d = DEPTH[name],
      node = layers[name].node,
      z = d.zoom * world.zoom;
    const {portrait,w,h}=stage.layout;
    if (portrait) {
      // Keep the entire attraction above the travel guide on a narrow screen.
      // The opaque page covers the bottom half while the guide is open.
      const preview = world.tripPreview;
      const reunion = /^(room-|future-|memory-|after-home)/.test(world.scene);
      const available = preview ? h - 466 : reunion ? Math.max(h * .61, h - 284) : h;
      const zoom = Math.max(w/W,available/H) * z;
      const centre = {dorm:.68, field:.56, gate:.56, classroom:.52, rooftop:.64, street:.54, library:.44}[world.scene] ?? .5;
      node.scaleX=node.scaleY=zoom;
      const aim = { coast:.84, arcade:.34, xmas:.29, wheel:.62, springs:.39,
        'future-bailu':.39, 'future-zhiwei':.49, 'future-tangmi':.52 }[world.scene] ?? centre;
      node.x=(w-W*zoom)*aim-cam.x*d.shift*.55;
      node.y=(available-H*zoom)*.5-cam.y*d.shift*.33;
      return;
    }
    node.scaleX = node.scaleY = z;
    node.x = (W - W * z) / 2 - cam.x * d.shift;
    node.y = (H - H * z) / 2 - cam.y * d.shift * 0.5;
  }

  /** Change the place and light. Layers are cached by the engine under scene keys. */
  world.setScene = async (scene, light = 'day') => {
    if (world.scene === scene && world.light === light) return;
    world.campusWeather(null);
    const token = ++sceneToken,
      first = !world.scene;
    world.scene = scene;
    world.light = light;
    if (!first) await stage.tween(root, { alpha: 0 }, 0.22, { ease: 'in' });
    if (token !== sceneToken) return;
    const art = await loadCampusScene(scene, light);
    if (token !== sceneToken) return;
    const quality = sceneQuality(stage.host.getTextureStatus?.(), stage.canvasElement, art);
    await Promise.all(
      ['far', 'mid', 'near'].map(name => {
        if ((name === 'far' && art) || (name === 'near' && art && !art.prop)) {
          layers[name].clear();
          return;
        }
        const res = LAYER_RES[name] ?? quality.density;
        const key = `scene:${scene}:${light}:${name}:${res}`;
        const canvas = stage.canvas(SCENE_W, SCENE_H, res,
          g => paintCampusScene(g, scene, name, light, art), 1536 * 864);
        stage.keep(canvas, key, quality.keep);
        return layers[name].show(canvas, canvas.res, key);
      }),
    );
    if (token !== sceneToken) return;
    await prepareScene(stage.native.browser, layers);
    if (token !== sceneToken) return;
    world.setParticles(particlesFor(scene, light));
    if (world.actor) tintActor();
    stage.tween(root, { alpha: 1 }, 0.3);
  };

  function tintActor() {
    const [r, g, b] = ambient(world.light);
    world.actor?.pic.tint(r, g, b, 1);
    world.actor?.rig?.tint(r, g, b);
    world.actor?.live?.tint(r, g, b);
    world.partner?.tint(r, g, b);
  }

  let pairRequest = 0, focus = 'full';
  world.setWardrobeFocus = value => { focus = value; };
  world.clearPair = () => {
    pairRequest++;
    world.partner?.dispose();
    world.partner = null;
  };
  world.pairWith = async spec => {
    const actor = world.actor;
    if (!actor?.live || actor.full || world.partner) return;
    const id = ++pairRequest;
    const active = () => world.actor === actor && pairRequest === id;
    try {
      const [portrait, { mountPortrait }] = await Promise.all([loadStoryPortrait(spec), import('../art/living-portrait.mjs')]);
      if (!active() || !portrait) return;
      const live = await mountPortrait(stage, portrait, spec, active);
      if (!active()) return live?.dispose();
      if (!live) return;
      partnerGroup.addChild(live.node);
      world.partner = live;
      tintActor();
      partnerGroup.alpha = 0;
      stage.tween(partnerGroup, { alpha: 1 }, .24);
    } catch (error) { world.pairError = error.message; }
  };

  /**
   * Conversations use painted portraits. The full view is the wardrobe's
   * live fitting preview. x is the centre in stage units.
   */
  world.showActor = async (spec, { view = 'bust', x = W / 2, key, enter = true } = {}) => {
    const full = view === 'full';
    const token = ++actorToken;
    const portrait = full ? null : await loadStoryPortrait(spec);
    if (token !== actorToken) return;
    if (!full && !portrait) {
      await world.hideActor();
      return;
    }
    const scale = full ? 0.665 : 1.24,
      crop = full ? FIGURE_H : 600;
    const frameWidth = portrait ? 520 : FIGURE_W;
    const id = portrait ? 'portrait:' + portrait.key : 'fitting:' + (key ?? avatarKey(spec));
    if (!world.actor) {
      const group = stage.group(actorGroup);
      world.actor = { group, pic: stage.pic(group), id: null, x, t: 0, offset: 0 };
      group.alpha = 0;
    }
    const a = world.actor, fresh = a.id === null;
    a.character = spec.id;
    a.expr = spec.expr;
    if (a.id === id) a.live?.setExpression(spec.expr);
    if (a.id === id && a.x === x && !a.pending) return;
    if (a.id !== id || a.pending) {
      a.pending = true;
      if (full) {
        a.light ??= makeFittingLight(stage, a.group, FIGURE_W * scale / 2, AVATAR_FLOOR * scale);
        a.light.node.visible = true;
        a.rig ??= createCampusAvatar(stage, a.group);
        await a.rig.show(spec, FIGURE_W * scale / 2, AVATAR_FLOOR * scale, AVATAR_HEIGHT * scale);
        if (token !== actorToken) return;
        a.pic.clear();
        world.clearPair();
        a.live?.dispose();
        a.live = null;
      } else {
        const active = () => token === actorToken && a === world.actor;
        let next;
        try {
          const { mountPortrait } = await import('../art/living-portrait.mjs');
          if (!active()) return;
          next = await mountPortrait(stage, portrait, spec, active);
        } catch (error) { a.liveError = error.message; }
        if (!active()) return next?.dispose();
        if (next) {
          a.pic.clear();
          a.group.addChild(next.node);
        } else {
          const body = stage.canvas(frameWidth * scale, crop * scale, 1.2, g => {
            g.scale(scale, scale);
            paintStoryCharacter(g, portrait.image, frameWidth);
          });
          await a.pic.show(body, body.res, 'actor:' + id);
          if (!active()) return;
        }
        a.live?.dispose();
        a.live = next;
        if (a.light) a.light.node.visible = false;
        a.rig?.destroy();
        a.rig = null;
      }
      a.pending = false;
    }
    a.full = full;
    a.usesPortrait = Boolean(portrait);
    a.portraitKey = portrait?.name;
    a.scale = scale;
    a.id = id;
    tintActor();
    a.w = frameWidth * scale;
    a.h = crop * scale;
    a.baseY = full ? H - a.h - 6 : 64;
    if (fresh || a.x !== x) {
      const from = a.x ?? x;
      a.x = x;
      if (fresh && enter) {
        a.offset = 40;
        stage.tween(a, { offset: 0 }, 0.45);
        stage.tween(a.group, { alpha: 1 }, 0.35);
      } else {
        a.offset = from - x;
        stage.tween(a, { offset: 0 }, 0.35);
        a.group.alpha = 1;
      }
    } else a.group.alpha = 1;
  };

  world.previewWardrobeWalk = () => world.actor?.rig?.preview('preview');
  world.previewWardrobePose = (action = 'pose') => world.actor?.rig?.preview(action);

  world.hideActor = async () => {
    actorToken++;
    const a = world.actor;
    if (!a) return;
    world.actor = null;
    world.clearPair();
    focus = 'full';
    await stage.tween(a.group, { alpha: 0 }, 0.25, { ease: 'in' });
    a.live?.dispose();
    a.pic.destroy();
    a.light?.destroy();
    a.rig?.destroy();
    actorGroup.removeChild(a.group);
    a.group.dispose();
  };

  /** Slide the character sideways to a new centre x. */
  world.moveActor = x => {
    const a = world.actor;
    if (!a || a.x === x) return;
    a.offset = (a.offset ?? 0) + a.x - x;
    a.x = x;
    stage.tween(a, { offset: 0 }, 0.35);
  };

  /** A little hop, used when a character is startled or delighted. */
  world.hop = () => {
    const a = world.actor;
    if (!a) return;
    a.hop = 0;
    stage.tween(a, { hop: 1 }, 0.4, { ease: 'linear' });
  };

  world.setParticles = kind => {
    if (kind === particleKind) return;
    particleKind = kind;
    for (const p of particles) p.pic.destroy();
    particles = [];
    if (!kind) return;
    const def = PARTICLES[kind],
      canvas = stage.canvas(def.size, def.size, 2, g => def.draw(g));
    for (let i = 0; i < def.count; i++) {
      const pic = stage.pic(fxGroup),
        depth = 0.5 + Math.random() * 1.1;
      pic.show(canvas, canvas.res, 'particle:' + kind);
      pic.node.anchorOffsetX = pic.node.anchorOffsetY = def.size / 2;
      particles.push({ pic, depth, x: Math.random() * W, y: Math.random() * H, phase: Math.random() * 6.28, spin: (Math.random() - 0.5) * 80 });
    }
  };

  /** One-off effects: 'heart' bursts hearts, 'shake' jolts the camera, 'flash' whites out for a moment. */
  world.effect = kind => {
    if (kind === 'shake') world.shakeTime = 0.45;
    if (kind === 'flash') {
      flash.alpha = 0.85;
      stage.tween(flash, { alpha: 0 }, 0.7);
    }
    if (kind === 'heart') {
      const def = PARTICLES.heart,
        canvas = stage.canvas(def.size, def.size, 2, g => def.draw(g));
      for (let i = 0; i < def.count; i++) {
        const pic = stage.pic(fxGroup),
          node = pic.node,
          s = 0.6 + Math.random() * 1.1;
        pic.show(canvas, canvas.res, 'particle:heart');
        node.anchorOffsetX = node.anchorOffsetY = def.size / 2;
        node.x = stage.layout.w / 2 + (Math.random() - 0.5) * Math.min(stage.layout.w*.8,420);
        node.y = stage.layout.h*.46 + Math.random() * 160;
        node.scaleX = node.scaleY = 0.1;
        node.alpha = 0.95;
        stage.tween(node, { scaleX: s, scaleY: s }, 0.35, { ease: 'back', delay: i * 0.04 });
        stage
          .tween(node, { y: node.y - 190 - Math.random() * 140, alpha: 0 }, 1.5 + Math.random() * 0.6, { ease: 'out', delay: i * 0.04 })
          .then(() => pic.destroy());
      }
      world.hop();
    }
  };

  /** Slowly push the camera in (1 = normal). */
  world.zoomTo = (z, seconds = 0.8) => stage.tween(world, { zoom: z }, seconds, { ease: 'inOut' });

  stage.onTick((dt, time) => {
    // An opaque title or the separate campus map owns the screen. Moving
    // hidden particles here would invalidate an otherwise idle native frame.
    if (!root.visible) return;
    air.tick(dt, world.calm);
    // The camera eases towards the pointer and drifts a little by itself.
    const {w,h,portrait} = stage.layout;
    flash.scaleX = w / W;
    flash.scaleY = h / H;
    const still = world.calm || stage.native.reducedMotion;
    const tx = still ? 0 : (stage.pointer.x / w - 0.5) * 2 + Math.sin(time * 0.31) * 0.18;
    const ty = still ? 0 : (stage.pointer.y / h - 0.5) * 2 + Math.cos(time * 0.23) * 0.12;
    cam.x += (tx - cam.x) * Math.min(1, dt * 3.2);
    cam.y += (ty - cam.y) * Math.min(1, dt * 3.2);
    let sx = 0,
      sy = 0;
    if (world.shakeTime > 0) {
      world.shakeTime -= dt;
      const k = world.shakeTime * 26;
      sx = Math.sin(time * 90) * k;
      sy = Math.cos(time * 70) * k * 0.6;
    }
    root.x = sx;
    root.y = sy;
    for (const name of ['far', 'mid', 'near']) place(name);

    const a = world.actor;
    if (a?.id) {
      a.t += dt;
      const speech = world.speaking;
      const energy = speech?.energy() ?? 0;
      a.live?.advance(dt, speech?.id === a.character, speech?.id === a.character ? energy : 0);
      world.partner?.advance(dt, speech?.id === 'hero', speech?.id === 'hero' ? energy : 0);
      const mix = 1 - Math.exp(-dt * 9);
      a.two = (a.two ?? 0) + ((world.partner ? 1 : 0) - (a.two ?? 0)) * mix;
      const into = !a.full && a.live && ['shy','sad','blush','surprise'].includes(a.expr) && !world.calm ? .064 : 0;
      a.close = (a.close ?? 0) + (into - (a.close ?? 0)) * mix;
      const breathe = a.full || a.live ? 0 : Math.sin(a.t * 1.7) * 0.004,
        hop = a.hop !== undefined && a.hop < 1 ? -Math.sin(a.hop * Math.PI) * 26 : 0;
      const scale = !portrait ? 1 : a.full
        ? (fittingFrame(stage.layout).y - 12) / a.h
        : Math.min(w * 1.32 / a.w, h * .74 / a.h);
      const pair = a.full ? 0 : a.two;
      const z = world.zoom * scale * (1 + a.close - (portrait ? .36 : .08) * pair),
        g = a.group;
      g.scaleX = z;
      g.scaleY = z * (1 + breathe);
      const parallax = a.full ? 0 : DEPTH.actor.shift;
      if (portrait) {
        g.x = (w - a.w*z)/2 + (a.offset ?? 0)*.18 - cam.x*parallax*.25;
        g.y = (a.full ? 6 : Math.max(28,h*.085) - (world.zoom-1)*a.h*.14 + hop*.55) - cam.y*parallax*.15;
      } else {
        g.x = a.x - (a.w * z) / 2 + (a.offset ?? 0) - cam.x * parallax;
        g.y = a.baseY - (z - 1) * a.h * 0.3 - breathe * a.h + hop - cam.y * parallax * 0.4;
      }
      if (a.full) {
        // In the makeup mirror, frame the painted eyes rather than the waist.
        // Leave the side tools clear even for a short, folded display.
        const face = focus === 'beauty' && a.rig?.faceAnchor;
        const zoom = face ? Math.min(4.3, (portrait ? w - 145 : 280) / (z * a.scale * AVATAR_HEIGHT * face.span * 2.6))
          : focus === 'full' ? 1 : focus === 'body' ? 1.52 : 1.86;
        const target = face ? (AVATAR_FLOOR - AVATAR_HEIGHT * face.y) / FIGURE_H : 0;
        const pivot = face ? (target * zoom - .43) / Math.max(.1,zoom - 1)
          : { head: .065, body: .38, feet: .96 }[focus] ?? .5;
        a.pan = (a.pan ?? 0) + ((face ? face.x * AVATAR_HEIGHT * a.scale * zoom : 0) - (a.pan ?? 0)) * mix;
        a.lens = (a.lens ?? 1) + (zoom - (a.lens ?? 1)) * mix;
        a.pivot = (a.pivot ?? pivot) + (pivot - (a.pivot ?? pivot)) * mix;
        g.x -= a.w * z * (a.lens - 1) * .5 + a.pan * z;
        g.y -= a.h * z * (a.lens - 1) * a.pivot;
        g.scaleX = g.scaleY = z * a.lens;
      } else if (pair > .001) {
        const shift = (portrait ? w * .215 : W * .17) * pair;
        g.x += shift;
        if (portrait) g.y += h * .07 * pair;
        const other = scale * (portrait ? .64 : .92);
        partnerGroup.scaleX = partnerGroup.scaleY = other;
        partnerGroup.x = w / 2 - (portrait ? w * .215 : W * .17) - a.w * other * .5;
        partnerGroup.y = portrait ? h * .139 : 51;
      }
    }

    const showParticles = weatherKind !== 'rain' && !stage.native.reducedMotion;
    for (const p of particles) {
      const node = p.pic.node;
      if (node.visible !== showParticles) node.visible = showParticles;
      if (!showParticles) continue;
      if (particleKind === 'petal') {
        p.y += dt * 46 * p.depth;
        p.x += dt * (26 + Math.sin(time * 1.3 + p.phase) * 34) * p.depth;
        node.rotation += dt * p.spin;
      } else if (particleKind === 'spark') {
        node.alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + p.phase));
      } else {
        p.y -= dt * 9 * p.depth;
        p.x += Math.sin(time * 0.5 + p.phase) * dt * 10;
        node.alpha = 0.25 + 0.3 * Math.abs(Math.sin(time * 0.6 + p.phase));
      }
      if (p.y > H + 30) {
        p.y = -30;
        p.x = Math.random() * W;
      }
      if (p.y < -40) {
        p.y = H + 20;
        p.x = Math.random() * W;
      }
      if (p.x > W + 30) p.x = -30;
      const s = particleKind === 'spark' ? 0.4 * p.depth : particleKind === 'dust' ? 0.9 * p.depth : 0.7 * p.depth;
      node.scaleX = node.scaleY = s;
      node.x = p.x * (w/W) - cam.x * 40 * p.depth;
      node.y = p.y * (h/H) - cam.y * 16 * p.depth;
    }
  });

  return world;
}
