import { avatarKey } from './story-looks.mjs';
import { fitAtlas, loadFullFigure, outfitIllustration } from './avatar-atlas.mjs';
import { loadStoryPortrait, paintStoryCharacter } from './character-art.mjs';

export const AVATAR_FLOOR = 986;
export const AVATAR_HEIGHT = 874;

// Keep the optional animation runtime off the first title frame.
let runtime;
function loadRuntime() {
  return runtime ??= import('./avatar-bones.mjs').catch(error => { runtime = undefined; throw error; });
}

export function createCampusAvatar(stage, parent) {
  const node = stage.group(parent);
  const position = { x: 0, y: 0 };
  const shadow = stage.pic(node);
  const shade = stage.canvas(136, 24, 2, g => {
    g.scale(1, 24 / 136);
    const stop = g.createRadialGradient(68, 68, 0, 68, 68, 68);
    stop.addColorStop(0, 'rgba(38,22,49,.32)');
    stop.addColorStop(1, 'rgba(38,22,49,0)');
    g.fillStyle = stop;
    g.fillRect(0, 0, 136, 136);
  });
  shadow.node.x = -68;
  shadow.node.y = -12;
  shadow.show(shade, 2, 'avatar:floor');
  let costume, key, revision = 0, motion = 0, disposed = false;
  let direction = 1, walking = false, error = null;
  const animate = dt => {
    node.x = position.x;
    node.y = position.y;
    node.scaleX = walking ? direction * node.scaleY : node.scaleY;
    if (dt) costume?.advance?.(dt);
  };
  const stop = stage.onTick(animate);

  const changeClip = name => {
    const clip = name === 'preview' ? 'walk' : name;
    costume?.play?.(clip, name === 'walk' || name === 'idle');
  };

  return {
    node,
    get animation() { return costume?.animation; },
    get faceAnchor() {
      const rig = costume?.rig;
      if (!rig?.eyes) return null;
      const h = rig.floor - rig.top;
      return { x: (rig.eyes[0] - rig.waist[0]) / h, y: (rig.floor - rig.eyes[1]) / h, span: rig.eyes[2] / h };
    },
    get atlasFingerprint() { return costume?.fingerprint; },
    get info() { return costume?.info; },
    get error() { return error; },
    preview(name = 'preview') { if (!disposed && !walking) changeClip(name); },
    async show(spec, x, y, height = 98) {
      if (disposed) return;
      const version = ++revision;
      const active = () => !disposed && version === revision;
      Object.assign(position, { x, y });
      animate(0);
      const next = avatarKey(spec);
      const name = outfitIllustration(spec);
      const scale = c => { node.scaleX = node.scaleY = height / (c.rig.floor - c.rig.top); };
      if (key === next) { scale(costume); return; }
      let fresh;
      try {
        const [image, { loadRig }, bottom] = await Promise.all([
          loadFullFigure(name), loadRuntime(),
          (name === 'hero' && spec.wear.bottom?.id === 'slacks') || (name === 'hero-tailored' && spec.wear.bottom?.id === 'jeans')
            ? loadFullFigure(name === 'hero-tailored' ? 'hero' : 'hero-tailored') : null,
        ]);
        if (!active()) return;
        fresh = await loadRig(stage, fitAtlas(stage, image, name, spec, bottom), active);
        if (!active()) { fresh?.dispose(); return; }
        error = null;
        key = next;
      } catch (cause) {
        if (!active()) return;
        error = cause;
        console.warn('Wardrobe animation unavailable', cause);
        const portrait = await loadStoryPortrait(spec);
        if (!active() || !portrait) return;
        const picture = stage.pic(node);
        await picture.paint(370, 555, 1.5, g => paintStoryCharacter(g, portrait.image, 370));
        if (!active()) { picture.destroy(); return; }
        picture.node.x = -185;
        picture.node.y = -555;
        fresh = { node: picture.node, rig: { top: 0, floor: 555 }, dispose: () => picture.destroy() };
        key = null;
      }
      costume?.dispose();
      costume = fresh;
      if (!costume.node.parent) node.addChild(costume.node);
      scale(fresh);
      if (walking) changeClip('walk');
      animate(0);
    },
    async walkTo(x, y, seconds = .38) {
      if (disposed) return;
      const version = ++motion;
      direction = x < position.x ? -1 : 1;
      walking = true;
      changeClip('walk');
      await stage.tween(position, { x, y }, seconds, { ease: 'linear' });
      if (!disposed && version === motion) {
        walking = false;
        changeClip('idle');
        animate(0);
      }
    },
    tint(r, g, b) { node.sharedMaterial = stage.material(r, g, b, 1); },
    destroy() {
      if (disposed) return;
      disposed = true;
      stop();
      costume?.dispose();
      shadow.destroy();
      parent.removeChild(node);
      node.dispose();
    },
  };
}
