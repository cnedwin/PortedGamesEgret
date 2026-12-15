import { createCampusAvatar } from '../art/avatar.mjs';
import { characterSpec, sceneSpec } from '../art/story-looks.mjs';
import { ambient } from '../art/scenes.mjs';
import { cameraLayout, paintStudio, printArea } from './souvenir-frame.mjs';
import { keepPhoto, removePhoto, PHOTO_PLACES } from '../snapshots.mjs';

// Play a short entrance into an authored hold, then freeze the actual Bones
// meshes. Camera and album use the same local time even when the device turns.
const holds = { idle: .63, pose: .87, greet: .61, walk: .22 };
function model(stage, root) {
  let tick, remaining = 0;
  const clock = Object.create(stage);
  clock.onTick = animate => {
    tick = animate;
    return stage.onTick(dt => {
      if (remaining <= 0) return;
      const step = Math.min(remaining, dt);
      animate(step);
      remaining -= step;
    });
  };
  const actor = createCampusAvatar(clock, root);
  function settle() {
    while (remaining > 0) {
      const step = Math.min(remaining, 1 / 30);
      tick(step);
      remaining -= step;
    }
  }
  return {
    actor, settle,
    play(pose, frozen) {
      actor.preview(pose);
      remaining = holds[pose];
      if (frozen) settle();
    },
  };
}

function frameCanvas(stage) {
  // Read the current composed frame before the browser discards the WebGL
  // back buffer. Nothing outside the print border belongs in the download.
  const { canvasElement: canvas, layout, native } = stage;
  const rect = printArea(cameraLayout(stage)).outer;
  const sx = canvas.width / native.screen.width, sy = canvas.height / native.screen.height;
  const copy = document.createElement('canvas');
  copy.width = Math.round(rect.w * sx);
  copy.height = Math.round(rect.h * sy);
  const g = copy.getContext('2d');
  g.drawImage(canvas, Math.round((layout.x + rect.x) * sx), Math.round((layout.y + rect.y) * sy),
    copy.width, copy.height, 0, 0, copy.width, copy.height);
  // The caption area is always ivory, including night scenes.
  const [r, green] = g.getImageData(copy.width / 2, copy.height - 5 * sy, 1, 1).data;
  return r > 180 && green > 170 ? copy : null;
}

async function exportPrint(stage, shot, active) {
  let picture;
  for (let i = 0; i < 6 && !picture; i++) {
    picture = await new Promise(resolve => requestAnimationFrame(() => {
      if (!active()) return resolve(null);
      try { resolve(frameCanvas(stage)); } catch { resolve(null); }
    }));
    if (!active()) return false;
  }
  if (!picture) return false;
  const blob = await new Promise(resolve => picture.toBlob(resolve, 'image/png'));
  if (!active() || !blob) return false;
  const file = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.download = 'LoveElective-' + shot.day + '-' + shot.scene + '-' + shot.girl + '.png';
    link.href = file;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(file), 30000);
  }
  return true;
}

export async function openSouvenir(game, girl, location) {
  const { stage, world, state, L, ui } = game;
  const entry = { scene: world.scene, light: world.light, calm: world.calm };
  const id = typeof location === 'string' ? location : location?.scene ?? location?.id;
  const scene = Object.hasOwn(PHOTO_PLACES, id) ? id : entry.scene;
  const current = {
    girl, scene, light: location?.light ?? world.light, day: location?.day ?? state.day,
    cast: 'pair', pose: 'idle', filter: 'clear', frame: 'full',
    hero: sceneSpec(game.spec('hero', 'smile'), { snapshot: location?.hero }),
    lead: sceneSpec(game.spec(girl, 'smile'), {
      snapshot: location?.lead, occasion: location?.occasion, dyes: state.girls[girl].dyes,
    }),
  };
  const originalKeys = ui.keys, background = ui.background;
  game.hideHud();
  await world.hideActor();
  world.calm = true;
  const root = stage.group(world.root);
  const models = [model(stage, root), model(stage, root)];
  const panel = ui.panel({ layout: ({ w, h }) => ({ w, h }), modal: true,
    title: L(['校園合照館', 'Campus studio']), res: 1.25 });
  let tab = 'cast', viewing = -1, busy = false, deleting = false;
  let closed = false, revision = 0, notice = '';
  const photo = () => viewing < 0 ? current : state.snapshots[viewing];
  const count = () => state.snapshots?.length ?? 0;
  ui.background = null;

  function paint(p) {
    paintStudio(p, cameraLayout(stage), { L, shot: photo(), current: viewing, count: count(), tab, busy, notice,
      chooseTab(value) { tab = value; notice = ''; redraw(); }, choose, gallery, take, leave, drop, cancel, deleting, download });
  }
  function redraw() {
    if (!closed) panel.paint(paint);
  }
  function pose() {
    const shot = photo();
    for (const item of models) if (item.actor.node.visible) item.play(shot.pose, viewing >= 0);
  }
  async function stageCast() {
    const request = ++revision;
    const active = () => !closed && request === revision;
    busy = true;
    const shot = photo();
    redraw();
    try {
      const { photo: rect } = printArea(cameraLayout(stage));
      const pair = shot.cast === 'pair';
      const full = Math.min(rect.w * (pair ? 1.21 : 1.73), rect.h * .885);
      const height = shot.frame === 'close'
        ? Math.min(rect.w * (pair ? 1.82 : 2.58), rect.h * 1.57)
        : shot.frame === 'wide' ? full * .69 : full;
      const baseline = rect.y + (shot.frame === 'close' ? Math.max(rect.h * .945, height + rect.h * .047) : rect.h * .95);
      const gap = pair ? Math.min(height * .173, rect.w * .216) : 0;
      await Promise.all([
        world.setScene(shot.scene, shot.light),
        ...models.map(async ({ actor }, i) => {
          actor.node.visible = false;
          if (shot.cast === (i ? 'hero' : 'girl')) return;
          const piece = i ? shot.lead : shot.hero;
          const spec = sceneSpec(characterSpec(i ? shot.girl : 'hero', 'smile'), { snapshot: piece });
          await actor.show(spec, rect.x + rect.w / 2 + (i ? gap : -gap), baseline, height * (i && pair ? .944 : 1));
          if (!active()) return;
          actor.tint(...ambient(shot.light));
          actor.node.visible = true;
        }),
      ]);
      if (!active()) return;
      pose();
    } catch {
      if (active()) notice = L(['影像載入失敗，請換個構圖重試。', 'Could not load. Try another frame.']);
    } finally {
      if (active()) { busy = false; redraw(); }
    }
  }
  function choose(key, value) {
    current[key] = value;
    notice = '';
    if (key === 'cast' || key === 'frame') return void stageCast();
    if (key === 'pose') pose();
    redraw();
  }
  function gallery(index) {
    viewing = index;
    deleting = false;
    notice = '';
    void stageCast();
  }
  function take() {
    if (busy) return;
    if (!keepPhoto(state, current)) {
      notice = L(['請確認穿搭與相簿空間。', 'Check the outfit and album space.']);
      return redraw();
    }
    for (const item of models) item.settle();
    game.audio.play('good');
    world.effect('flash');
    notice = game.save() ? L(['已收進相簿', 'Saved to album']) : L(['未能寫入存檔', 'Progress not saved']);
    redraw();
  }
  function drop() {
    if (!deleting) { deleting = true; notice = ''; return redraw(); }
    if (!removePhoto(state, viewing)) return;
    game.save();
    gallery(Math.min(viewing, count() - 1));
  }
  function cancel() {
    deleting = false;
    redraw();
  }
  async function download() {
    if (busy) return;
    const request = revision;
    busy = true;
    notice = L(['正在沖印…', 'Printing…']);
    redraw();
    const active = () => !closed && request === revision;
    await stage.wait(.16);
    const saved = active() && await exportPrint(stage, photo(), active).catch(() => false);
    if (!active()) return;
    busy = false;
    notice = saved ? L(['已送出下載', 'Download requested']) : L(['無法下載，可先截圖留存。', 'Download unavailable. Try a screenshot.']);
    redraw();
  }

  const stop = stage.onLayout(() => { void stageCast(); });
  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  function leave() {
    if (closed) return;
    closed = true;
    finish();
  }
  ui.keys = key => {
    if (key !== 'Escape') return;
    if (deleting) cancel();
    else if (viewing >= 0) gallery(-1);
    else leave();
  };
  try {
    void stageCast();
    await done;
  } finally {
    closed = true;
    stop();
    panel.close();
    for (const item of models) item.actor.destroy();
    root.parent?.removeChild(root);
    root.dispose();
    ui.keys = originalKeys;
    ui.background = background;
    world.calm = entry.calm;
    if (entry.scene) await world.setScene(entry.scene, entry.light);
  }
}
