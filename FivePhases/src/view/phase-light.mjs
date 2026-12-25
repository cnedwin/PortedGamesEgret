import { Sprite } from '@egret/engine';
import { createShader2D, createShaderMaterial2D, prepareShaders2D } from '@egret/engine/shader2d';
import { phaseShader } from './phase-shader.mjs';
import compiled from './phase-shader-built.mjs';
import { cellCentre } from './layout.mjs';

const TAU = Math.PI * 2;
const INTRO_SECONDS = 1.4;
const GOLD = 0xffc057;
const IVORY = 0xfff7c9;
const INK = 0x201809;
const PIGMENTS = [0xff7645, 0xffbd4a, 0xe3ecff, 0x64caff, 0x85f4a9, GOLD];

export async function preparePhaseLight(game) {
  const shader = createShader2D({ ...phaseShader, compiled });
  const material = createShaderMaterial2D(game.scope, { shader });
  try {
    const [report] = await prepareShaders2D(game, [material]);
    if (report.state === 'ready') return material;
    console.warn('FivePhasesInlay', report.messages);
  } catch (error) {
    if (error?.code !== 'SHADER2D_UNSUPPORTED') throw error;
  }
  material.dispose();
  return null;
}

function point(radius, angle) {
  return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
}

// Keep the five hand-painted medallions and the centre of the dial uncovered.
function engrave(g) {
  for (let i = 0; i < 100; i++) {
    const a = i * TAU / 100;
    const b = a + TAU / 100;
    const ray = i % 10 === 0 ? 33 : i % 2 ? 7 : 13;
    g.beginFill(GOLD, 0.91).moveTo(...point(190, a)).lineTo(...point(190, b))
      .lineTo(...point(188, b)).lineTo(...point(188, a)).endFill();
    g.beginFill(IVORY, 0.92).moveTo(...point(195, a - 0.009)).lineTo(...point(195 + ray, a))
      .lineTo(...point(195, a + 0.009)).endFill();
    if (i % 20 < 5 || i % 20 > 14) continue;
    g.beginFill(IVORY, 0.94).moveTo(...point(94, a)).lineTo(...point(94, b))
      .lineTo(...point(92, b)).lineTo(...point(92, a)).endFill();
  }
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5;
    g.beginFill(IVORY).moveTo(...point(162, a)).lineTo(...point(178, a - 0.037))
      .lineTo(...point(194, a)).lineTo(...point(178, a + 0.037)).endFill();
  }
}

// A thin annulus follows each painted seal. The translucent ink outside
// it is a band of linear gradients, with no offscreen blur or extra images.
function medallions(g) {
  const centres = [[0,-125,0xff6120], [123,-39,0xdadfff], [81,95,0x98ef75],
    [-80,95,0x59dcff], [-124,-40,0xffba36]];
  for (const [x, y, color] of centres) {
    const at = (radius, angle) => [x + Math.sin(angle) * radius, y - Math.cos(angle) * radius];
    for (let i = 0; i < 28; i++) {
      const a = i * TAU / 28, b = (i + 1) * TAU / 28, mid = (a + b) / 2;
      g.beginLinearGradientFill(...at(34, mid), ...at(57, mid), [
        { offset: 0, color, alpha: .79 }, { offset: 1, color, alpha: 0 },
      ]).moveTo(...at(34, a)).lineTo(...at(57, a)).lineTo(...at(57, b)).lineTo(...at(34, b)).endFill();
      g.beginFill(IVORY, .97).moveTo(...at(36, a)).lineTo(...at(39, a))
        .lineTo(...at(39, b)).lineTo(...at(36, b)).endFill();
    }
    for (const turn of [-1, 1]) {
      const cx = x + turn * 31, cy = y - 20;
      g.beginFill(IVORY).moveTo(cx - 12, cy).lineTo(cx, cy - 3)
        .lineTo(cx + 12, cy).lineTo(cx, cy + 3).endFill();
      g.beginFill(IVORY).moveTo(cx, cy - 15).lineTo(cx + 3, cy)
        .lineTo(cx, cy + 15).lineTo(cx - 3, cy).endFill();
    }
  }
}

function brackets(g, index, color, big) {
  const { x, y } = cellCentre(index);
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    for (const back of [true, false]) {
      const r = (big ? 47 : 44) + Number(back);
      const w = (big ? 7 : 5) + 2 * Number(back);
      const length = big ? 29 : 18;
      g.beginFill(back ? INK : color, back ? .85 : 1)
        .moveTo(x + dx * r, y + dy * (r - length))
        .lineTo(x + dx * r, y + dy * (r - 7))
        .lineTo(x + dx * (r - 7), y + dy * r)
        .lineTo(x + dx * (r - length), y + dy * r)
        .lineTo(x + dx * (r - 5), y + dy * (r - w))
        .endFill();
    }
  }
}

function arrow(g, from, to, main) {
  const a = cellCentre(from), b = cellCentre(to);
  const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  const at = (u, v) => [cx + dx * u - dy * v, cy + dy * u + dx * v];
  const k = main ? 1 : 0.66;
  for (const [radius, color] of [[25, INK], [21, main ? GOLD : IVORY]]) {
    const r = radius * k;
    g.beginFill(color).moveTo(...at(-r, 0)).lineTo(...at(0, -r))
      .lineTo(...at(r, 0)).lineTo(...at(0, r)).endFill();
  }
  g.beginFill(INK).moveTo(...at(-5*k,-12*k)).lineTo(...at(9*k,0)).lineTo(...at(-5*k,12*k))
    .lineTo(...at(-5*k,4*k)).lineTo(...at(-12*k,4*k)).lineTo(...at(-12*k,-4*k))
    .lineTo(...at(-5*k,-4*k)).endFill();
}

export function createPhaseLight({ scope, title, board, material, reduced }) {
  const dial = title.addChild(scope.use(new Sprite()));
  dial.x = 411;
  dial.y = 321;
  engrave(dial.graphics);
  medallions(dial.graphics);
  const marks = board.addChild(scope.use(new Sprite()));
  marks.visible = false;
  const shining = [], dimmed = [];
  const hits = new Map();
  let dialTime = 0, age = 0;

  function bind(sprite, mode, pigment, progress) {
    if (!material) return;
    sprite.material = material;
    sprite.setShaderParameter('mode', mode);
    sprite.setShaderParameter('pigment', pigment);
    sprite.setShaderParameter('progress', progress);
  }
  function detach(sprite) {
    if (!material || sprite.material !== material) return;
    sprite.setShaderParameter('progress', undefined);
    sprite.setShaderParameter('pigment', undefined);
    sprite.setShaderParameter('mode', undefined);
    sprite.material = null;
  }

  function clearPath() {
    marks.visible = false;
    for (const sprite of shining) detach(sprite);
    for (const sprite of dimmed) sprite.alpha = 1;
    dimmed.length = shining.length = 0;
  }
  function path(view, boardState, from, options, move) {
    clearPath();
    age = 0;
    const g = marks.graphics;
    g.clear();
    if (move) {
      const focus = new Set([from, ...options, ...move.first]);
      view.sprites.forEach((sprite, i) => {
        if (!sprite || focus.has(i)) return;
        sprite.alpha = .44;
        dimmed.push(sprite);
      });
    }
    for (const index of move?.first ?? []) {
      const sprite = view.sprites[index];
      if (!sprite) continue;
      // The bracket is the destination cell. For a swap its pigment comes
      // from the tile that WILL be there, not the one still standing in it.
      const origin = index === from ? move.to : index === move.to ? from : index;
      const pigment = PIGMENTS[boardState.kind[origin]] ?? GOLD;
      const { x, y } = cellCentre(index);
      g.beginFill(pigment, .13).drawRect(x-43, y-43, 86, 86).endFill();
      if (index !== from) brackets(g, index, pigment, false);
      if (material) {
        const piece = view.sprites[origin];
        bind(piece, 0, pigment, reduced() ? 0.4 : 0);
        shining.push(piece);
      }
    }
    brackets(g, from, options.length ? IVORY : 0xff8661, true);
    for (const index of options) arrow(g, from, index, index === move?.to);
    marks.visible = true;
  }

  bind(dial, 3, GOLD, 0);
  return {
    path, clearPath, detach,
    clear() {
      clearPath();
      for (const sprite of hits.keys()) detach(sprite);
      hits.clear();
    },
    hit(sprite, player) {
      if (material && !reduced()) {
        bind(sprite, 2, player ? 0xff7358 : IVORY, 1);
        hits.set(sprite, 0);
      }
    },
    get supported() { return !!material; },
    charge(sprite, kind) {
      if (!reduced()) bind(sprite, 1, PIGMENTS[kind] ?? GOLD, 0);
    },
    dissolve(sprite, t) {
      if (material && sprite.material === material) sprite.setShaderParameter('progress', t);
    },
    tick(dt) {
      if (!material) return;
      if (title.visible) {
        if (reduced() || dialTime >= INTRO_SECONDS) return;
        dialTime = Math.min(INTRO_SECONDS, dialTime + dt);
        dial.setShaderParameter('progress', dialTime / INTRO_SECONDS);
        return;
      }
      if (shining.length && age < 1.2 && !reduced()) {
        age = Math.min(1.2, age + dt);
        for (const sprite of shining) sprite.setShaderParameter('progress', age / 1.2);
      }
      if (hits.size) for (const [sprite, time] of hits) {
        const next = time + dt;
        if (next >= .23 || reduced()) {
          detach(sprite);
          hits.delete(sprite);
        } else {
          hits.set(sprite, next);
          sprite.setShaderParameter('progress', (1 - next / .23) ** 2);
        }
      }
    },
  };
}
