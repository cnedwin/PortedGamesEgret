import * as egret from '@egret/engine';
import { prepareBones } from '../../lib/egret-bones/bones-player.mjs';
import { drawFrames } from './living-accessories.mjs';
import { paintStoryCharacter } from './character-art.mjs';
import { portraits, portraitLayout } from './living-landmarks.mjs';
import { tones } from './avatar-finishes.mjs';
import { rgba, mix, ellipse } from './draw.mjs';
import { expressionName, portraitRig } from './living-rig.mjs';

const compiled = new Map();
const offsets = [150, 202, 254];

// Keep the speech patches and cheek tint on the figure's own texture page.
// The image stays untouched between lines, including when the expression changes.
function accents(g, [left, right, mouth], tone) {
  const cx = (left[0] + right[0]) / 2, cy = (left[1] + right[1]) / 2;
  const angle = Math.atan2(right[1] - left[1], right[0] - left[0]);
  const [,colour,light,ink] = tones[tone] && tone !== 'bare' ? tones[tone] : tones.rose;
  const blush = mix('#f36369', colour, .31);
  for (const eye of [left, right]) {
    g.save();
    g.translate(72 + eye[0] - cx, 636 + eye[1] - cy);
    g.rotate(angle);
    g.scale(1, .46);
    const tint = g.createRadialGradient(0, 0, 0, 0, 0, 19);
    tint.addColorStop(0, rgba(blush, .31));
    tint.addColorStop(1, rgba(blush, 0));
    g.fillStyle = tint;
    g.fillRect(-19, -19, 38, 38);
    g.strokeStyle = rgba(blush,.34);
    g.lineWidth = .86;
    for (const x of [-6,-2,2,6]) {
      g.beginPath();
      g.moveTo(x+2,-3);
      g.lineTo(x-1,3);
      g.stroke();
    }
    g.restore();
  }
  for (const [i, x] of offsets.entries()) {
    g.save();
    g.translate(x + 24, 620);
    g.rotate(angle);
    const half = mouth[2] * [.3, .38, .33][i];
    const depth = [2.45, 4.3, 6.35][i];
    const tint = g.createLinearGradient(0, -1, 0, depth);
    tint.addColorStop(0, mix('#71333f',ink,.29));
    tint.addColorStop(.57, mix('#a44659',colour,.19));
    tint.addColorStop(1, mix('#ff9890',light,.26));
    g.fillStyle = tint;
    g.beginPath();
    g.moveTo(-half, -.5);
    g.quadraticCurveTo(0, -depth * .34, half, -.5);
    g.bezierCurveTo(.45 * half, depth, -.6 * half, depth, -half, -.5);
    g.fill();
    g.clip();
    g.fillStyle = '#ffabae94';
    g.fill(ellipse(.7, depth*.89, .66*half, depth*.38));
    if (i > 0) {
      g.fillStyle = '#fff6e6cd';
      g.fill(ellipse(0, -.36*depth, half, depth*.4));
    }
    g.restore();
  }
}

function prepare(key, glasses) {
  const variant = glasses ? key + ':frames' : key;
  if (!compiled.has(variant)) {
    // At 1.5×, this page stays inside the stage's one megapixel texture limit.
    const atlas = ['living.png', 'size: 780,1008', 'filter: Linear,Linear', 'repeat: none', 'pma: false',
      'figure', 'bounds: 0,0,780,900', 'flush', 'bounds: 0,906,216,96',
      ...(glasses ? ['frames', 'bounds: 465,906,225,96'] : []),
      ...offsets.map((x, i) => 'lip' + (i + 1) + '\nbounds: ' + x * 1.5 + ',906,72,48'), ''].join('\n');
    const doc = portraitRig(key, glasses);
    if (compiled.size >= 6) compiled.delete(compiled.keys().next().value);
    compiled.set(variant, { mount: prepareBones(doc, atlas), format: doc.format,
      bones: doc.bones.map(b => b.name), slots: doc.slots.map(s => s.name) });
  }
  return compiled.get(variant);
}

export async function mountPortrait(stage, portrait, spec, active = () => true) {
  const key = portraitLayout(portrait);
  if (!active() || !Object.hasOwn(portraits, key)) return;
  const { mount, ...data } = prepare(key, !!portrait.frames);
  const page = stage.canvas(520, 672, 1.5, g => {
    paintStoryCharacter(g, portrait.underFrames ?? portrait.image, 520);
    if (portrait.frames) {
      g.save();
      g.translate(385, 636);
      g.scale(1, 64 / 90);
      drawFrames(g, key, portrait.frames, 0, 0);
      g.restore();
    }
    accents(g, portraits[key], spec.finish?.tone);
  });
  const node = new egret.DisplayObjectContainer();
  node.scaleX = node.scaleY = 1.24;
  let mounted, closed = false, clock = 0, level = 0;
  let mood = expressionName(spec.expr);
  try {
    mounted = await mount({
      egret, engine: stage.engine, parent: node, pageUrl: name => name,
      nativeTextures: { loadTexture: () => stage.texture(page) },
      initialize: actor => {
        actor.play('listen', { mix: 0 });
        actor.setExpression(mood + 0);
      },
    });
  } catch (error) {
    node.dispose();
    throw error;
  }
  function dispose() {
    if (closed) return;
    closed = true;
    mounted.dispose();
    node.parent?.removeChild(node);
    node.dispose();
  }
  if (!active()) { dispose(); return; }
  return {
    node, dispose,
    info: { ...data, key, clips: mounted.clips, get expression() { return mood; }, get mouth() { return level; } },
    tint(r, g, b) { node.sharedMaterial = stage.material(r, g, b, 1); },
    setExpression(expr) {
      const next = expressionName(expr);
      if (closed || next === mood) return;
      mood = next;
      mounted.setExpression(mood + level);
    },
    advance(dt, speaking, energy) {
      if (closed) return;
      clock = speaking ? clock + dt : 0;
      // The reader can also advance without a voice track. In that case
      // use a syllable rhythm with a short gap between groups of sounds.
      const syllable = .49 + .39 * Math.sin(32 * clock) + .17 * Math.sin(11 * clock);
      const value = Number.isFinite(energy) ? energy : syllable;
      const aperture = speaking ? Math.max(0, Math.min(3, Math.round(value * 3))) : 0;
      if (aperture !== level) {
        level = aperture;
        mounted.setExpression(mood + level);
      }
      mounted.update(dt);
    },
  };
}
