import { observeDisplay } from '@egret/engine/display';
// 工地：搭桥和试通都在这一屏。网格上按住拖动搭杆件（键盘和手柄用光标），点「试通」后桥身和车队由 src/sim/run.mjs
// 一帧一帧地算，这里只把结果画出来：杆件挪到节点的位置、按受力染色，车按轮子的位置摆，断下来的木石跟着物理落水。
// The site: building and test crossings are both on this screen. Press and drag on the grid to lay a member (keys and
// gamepads use a cursor); on Test the frame and the carts are worked out frame by frame by src/sim/run.mjs, and this
// only draws the outcome: members moved to their nodes and washed by their load, carts set by their wheels, broken
// timber and stone falling into the water by the physics.
import { Sprite } from '@egret/engine';
import { chapterArt, treeArt, makeArtRetry } from './art.mjs';
import { createGestures } from '@egret/engine/web/gestures';
import { createBrowserHoverInput } from '@egret/engine/web/hover';
import { GRID, costOf, createHistory, fixedPoints, key, lengthOf, pontoonAllowed, sameMember, whyNot } from '../sim/design.mjs';
import { levelById, LEVELS } from '../sim/levels.mjs';
import { MATERIALS, memberPrice } from '../sim/materials.mjs';
import { createRun } from '../sim/run.mjs';
import { VEHICLES } from '../sim/vehicles.mjs';
import { designOf, keepDesign, recordCrossing } from '../saves.mjs';
import { travellerSheet } from './traveller-sheet.mjs';
import { benchLayout, instruments, markStroke, materialButton, recorder } from './workbench.mjs';
import { deckStatus, suggestStep } from '../sim/coach.mjs';
import { canBegin, compareTrial, trialOf, crossingLog, snapPoint, targetsOf } from '../sim/workshop.mjs';
import { C, hitBox } from './kit.mjs';
import { lay, paintBoat, paintDebris, paintGrid, paintMember, paintPart, paintPier, paintPontoon, paintScenery, showStrain, strainInk } from './paint.mjs';

/** Break text into lines of at most `width` stage units at `size`: Chinese by the character, English by the word. */
export function wrap(text, width, size) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '',
      w = 0;
    const tokens = para.match(/[⺀-鿿＀-￯　-〿]|[^\s⺀-鿿＀-￯　-〿]+\s*|\s+/g) ?? [''];
    for (const tok of tokens) {
      const tw = [...tok].reduce((s, ch) => s + (/[⺀-鿿＀-￯　-〿]/.test(ch) ? size : ch === ' ' ? size * 0.3 : size * 0.55), 0);
      const lead = /^[，。、；：？！）》」』”’,.;:?!)]/.test(tok);
      if (w + tw > width && line && !lead) {
        out.push(line.trimEnd());
        line = tok.trimStart();
        w = tw;
      } else {
        line += tok;
        w += tw;
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

/** Lines of text one under another, from `wrap`. Returns the height used. */
export function lines(kit, parent, text, { x, y, width, size = 20, lineHeight = Math.round(size * 1.5), color = C.ink, align = 'left' }) {
  const rows = wrap(text, width, size);
  rows.forEach((row, i) => kit.text(parent, row, { x, y: y + i * lineHeight, size, color, align }));
  return rows.length * lineHeight;
}

export async function buildScreen(app, layer, levelId, resume) {
  const { game, kit, sound } = app;
  const level = levelById(levelId);
  const layout = benchLayout(game);
  const { W, H, tall, thumb, TOP, bottomH, viewRect, materialY, toolY, row, benchW } = layout;
  const { say } = app;

  // ---- the drawing and its history ----
  const startDesign = app.params.get('ref') === '1' && level.reference ? level.reference : designOf(app.data(), level.id);
  const history = resume?.history ?? createHistory(startDesign);
  let material = resume?.material ?? level.materials[0],
    mode = 'draw',
    mirror = false,
    running = null,
    slow = resume?.slow ?? false,
    resultInfo = null,
    result = null;

  // ---- the world: a container in metres, panned and zoomed ----
  const cam = new Sprite();
  layer.addChild(cam);
  const scenery = paintScenery(level);
  cam.addChild(scenery);
  const art = chapterArt(game, layer, level, viewRect, scenery.backdrop);
  const trees = treeArt(game, scenery, level);
  // Place the veil under the truss and carts so the strain glyphs keep full contrast.
  const veil=cam.addChild(new Sprite()), old=cam.addChild(new Sprite());
  veil.visible=false;
  let pin=resume?.pin ?? null;
  const grid = paintGrid(level);
  cam.addChild(grid);
  const piersLayer = new Sprite(),
    membersLayer = new Sprite(),
    pontoonLayer = new Sprite(),
    cartsLayer = new Sprite(),
    debrisLayer = new Sprite(),
    overLayer = new Sprite();
  const boat = level.channel ? paintBoat() : null;
  if (boat) {
    boat.x = (level.channel.x0 + level.channel.x1) / 2;
    boat.y = level.water - 0.1;
    boat.alpha = 0.85;
    cam.addChild(boat);
  }
  for (const l of [piersLayer, pontoonLayer, membersLayer, cartsLayer, debrisLayer, overLayer]) cam.addChild(l);

  const bounds = {
    x0: -3,
    x1: level.span + 3,
    y0: Math.min(level.area.y0 * GRID + 3, ...level.towers.map((t) => t[1] - 1.2)) - 0.5,
    y1: level.bed + 0.3
  };
  let zoom = 1;
  const fit = () => {
    zoom = Math.min(tall ? 92 : 80, viewRect.w / (bounds.x1 - bounds.x0), viewRect.h / (bounds.y1 - bounds.y0));
    cam.scaleX = cam.scaleY = zoom;
    cam.x = viewRect.x + (viewRect.w - (bounds.x1 - bounds.x0) * zoom) / 2 - bounds.x0 * zoom;
    cam.y = viewRect.y + (viewRect.h - (bounds.y1 - bounds.y0) * zoom) / 2 - bounds.y0 * zoom;
  };
  fit();
  const fitZoom = zoom;
  const fleet = () => (level.sandbox ? app.sandboxVehicles() : level.vehicles);
  const makeSheet = () => (app.miniGame ? null : travellerSheet(game, fleet(), fitZoom));
  let paper = makeSheet();
  const zoomAt = (factor, sx, sy) => {
    const next = Math.max(fitZoom * 0.7, Math.min(fitZoom * 4, zoom * factor));
    const p = layer.globalToLocal(sx, sy);
    const mx = (p.x - cam.x) / zoom,
      my = (p.y - cam.y) / zoom;
    zoom = next;
    cam.scaleX = cam.scaleY = zoom;
    cam.x = p.x - mx * zoom;
    cam.y = p.y - my * zoom;
    trace();
    game.invalidate?.();
  };
  /** Stage point to metres. */
  const toWorld = (sx, sy) => {
    const p = layer.globalToLocal(sx, sy);
    return { x: (p.x - cam.x) / zoom, y: (p.y - cam.y) / zoom };
  };
  const split=cam.addChild(new Sprite());
  function annotate(testing){
    const g=old.graphics;
    g.clear();
    split.graphics.clear();
    veil.visible=testing;
    if(testing){
      const {x0,x1}=bounds;
      const y=level.anchors[0][1]*GRID;
      veil.graphics.clear().beginLinearGradientFill(0,y-3.2,0,y+2.4,[
        {offset:0,color:0x132738,alpha:0},{offset:.51,color:0x132738,alpha:.32},{offset:1,color:0x132738,alpha:0}
      ]).drawRect(x0-32,y-3.2,x1-x0+64,5.6).endFill();
    }
    if(!pin)return;
    const delta=compareTrial(pin,trialOf(history.design,fleet(),0,report,false));
    if(delta.different)return;
    function dash([a,b,c,d],colour,weight) {
      const n=Math.ceil(Math.hypot(c-a,d-b)*GRID/.34);
      g.lineStyle(weight,colour,.86);
      for(let i=0;i<n;i++){
        const f=i/n,u=(i+.54)/n;
        g.moveTo((a+(c-a)*f)*GRID,(b+(d-b)*f)*GRID).lineTo((a+(c-a)*u)*GRID,(b+(d-b)*u)*GRID);
      }
    }
    if(pin.first)dash(pin.members[pin.first.member],0x762c25,.045);
    if(!testing){
      for(const m of delta.removed)dash(m,0x8b4a31,.065);
      for(const m of delta.added)dash(m,0xffc03e,.24);
    }
  }
  function splinter(){
    if(!report.first)return;
    const [a,b,c,d]=history.design.members[report.first.member],g=split.graphics;
    split.x=(a+c)*GRID/2;
    split.y=(b+d)*GRID/2;
    split.rotation=Math.atan2(d-b,c-a)*180/Math.PI;
    g.lineStyle(.045,0x4b2718).beginFill(0xffdc8c).moveTo(-.3,-.1).lineTo(.03,-.09).lineTo(-.09,0).lineTo(.04,.11).lineTo(-.3,.08).endFill();
    for(const k of [-1,1])g.moveTo(.14,k*.08).lineTo(.27,k*.21).moveTo(-.08,k*.2).lineTo(-.14,k*.3);
  }
  const snap = (m) => snapPoint(m, targets, zoom, thumb || tall ? 27 : 10);
  const toStageOf = (mx, my) => cam.localToGlobal(mx, my);

  // ---- members drawn ----
  // Reuse unchanged beams across edits. Geometry is keyed by the two endpoints and material.
  let beams = new Map();
  let memberSprites = [];
  const pierSprites = new Map();
  function drawDesign() {
    const next = new Map();
    memberSprites = [];
    const d = history.design;
    for (const m of d.members) {
      const id = m.join('/');
      const s = beams.get(id) ?? paintMember(m[4], lengthOf(m));
      s.visible = true;
      s.alpha = 1;
      lay(s, m[0] * GRID, m[1] * GRID, m[2] * GRID, m[3] * GRID);
      s.lastPose = null;
      showStrain(s, 0);
      if (!s.parent) membersLayer.addChild(s);
      next.set(id, s);
      memberSprites.push(s);
    }
    for (const [id, s] of beams) if (!next.has(id)) game.remove(s);
    beams = next;
    while (pontoonLayer.numChildren) game.remove(pontoonLayer.getChildAt(0));
    for (const [gx, gy] of d.pontoons) {
      const p = paintPontoon();
      p.x = gx * GRID;
      p.y = gy * GRID;
      pontoonLayer.addChild(p);
    }
    for (const [i, s] of pierSprites) if (!d.piers.includes(i)) (game.remove(s), pierSprites.delete(i));
    for (const i of d.piers)
      if (!pierSprites.has(i)) {
        const p = level.piers[i];
        const s = paintPier(p.x * GRID, p.top * GRID, level.bed, level.water);
        piersLayer.addChild(s);
        pierSprites.set(i, s);
      }
    annotate(false);
    updateCost();
    game.invalidate?.();
  }

  // ---- the interface ----
  const ui = new Sprite();
  layer.addChild(ui);
  const { bar, tray, meters, info, updateFleet: showFleet } = instruments(app, ui, level, layout);
  function updateFleet() {
    showFleet();
    paper?.dispose();
    paper = makeSheet();
    annotate(false);
    game.invalidate?.();
  }
  const hw = tall ? 96 : Math.max(125, thumb);
  const menuButton = kit.button(
    bar,
    say('menu'),
    { x: W - 16 - hw / 2, y: tall ? 52 : TOP / 2 - 2, w: hw, h: 48, size: 20, kind: 'dark', icon: 'menu', iconOnly: tall },
    () => app.pauseMenu(screen)
  );
  const helpButton = kit.button(
    bar,
    say('help'),
    { x: W - 26 - hw * 1.5, y: tall ? 52 : TOP / 2 - 2, w: hw, h: 48, size: 20, kind: 'dark', icon: 'help', iconOnly: tall },
    () => app.overlay('help')
  );

  const controls = new Sprite();
  tray.addChild(controls);
  const mats = level.materials;
  const stride = (benchW + 8) / mats.length;
  const matButtons = mats.map((m, i) =>
    materialButton(app, controls, m, { x: 12 + (i + 0.5) * stride, y: materialY, w: stride - 8, h: row - 8 }, () => chooseMaterial(m))
  );
  const tools = [
    ['draw', say('draw'), () => manualMode('draw')],
    ['erase', say('erase'), () => manualMode('erase')],
    ...(level.pontoons ? [['pontoon', say('pontoon'), () => manualMode('pontoon')]] : []),
    ...(level.piers.length ? [['pier', say('pier'), () => manualMode('pier')]] : []),
    ['mirror', say('mirror'), () => toggleMirror()],
    ['undo', say('undo'), () => change(() => history.undo())],
    ['redo', say('redo'), () => change(() => history.redo())],
    [
      'clear',
      say('clear'),
      () => app.confirm(say('clearAsk'), () => change(() => history.change((d) => ((d.members = []), (d.pontoons = []), (d.piers = [])))))
    ]
  ];
  // On the tall sandbox all eight slots are occupied. Double-tap still fits the drawing.
  if (!tall || tools.length < 8) tools.push(['fit', say('fit'), resetView]);
  const gap = tall ? 4 : 8;
  const spacing = (benchW + gap) / tools.length;
  const toolButtons = new Map(
    tools.map(([id, words, fn], i) => [
      id,
      kit.button(
        controls,
        words,
        {
          x: 16 - gap / 2 + (i + 0.5) * spacing,
          y: toolY,
          w: spacing - gap,
          h: row - 8,
          size: thumb ? 23 : 20,
          kind: 'dark',
          icon: id,
          iconOnly: tall
        },
        fn
      )
    ])
  );
  const optionButton = kit.button(
    controls,
    say(level.sandbox ? 'fleet' : 'guide'),
    { ...layout.option, icon: level.sandbox ? 'sandbox' : 'hint', size: tall ? 28 : 24, kind: 'dark' },
    () => {
      if (level.sandbox) app.editConvoy(updateFleet);
      else toggleGuide();
    }
  );
  const testButton = kit.button(tray, say('test'), { ...layout.test, size: tall ? 30 : 26, kind: 'primary', icon: 'test' }, () =>
    running ? stopTest() : startTest()
  );
  const slowButton = kit.button(tray, say('slow'), { ...layout.option, size: tall ? 28 : 24, kind: 'dark', icon: 'slow' }, () => {
    slow = !slow;
    showSpeed();
  });
  function showSpeed() {
    slowButton.setOn(slow);
    slowButton.setText(slow ? say('fast') : say('slow'));
    slowButton.setIcon(slow ? 'speed' : 'slow');
    game.invalidate?.();
  }
  if (slow) showSpeed();
  slowButton.visible = false;
  const readout = recorder(app, tray, layout);
  const retryArt = makeArtRetry(app, ui, [art.status, ...trees], {
    x: W - 102,
    y: TOP + (tall ? 60 : thumb ? thumb / 2 + 12 : 42),
    w: 164,
    h: 48,
    size: 17
  });

  const marks = new Sprite();
  overLayer.addChild(marks);
  let step = null,
    targets = [],
    fault = resume?.fault ?? null,
    deck;
  let guide = resume?.guide ?? (level.id === '1-1' && !app.data().progress[level.id]?.passed);
  let report = crossingLog();
  function setMode(next) {
    mode = next;
    for (const [id, b] of toolButtons) if (['draw', 'erase', 'pontoon', 'pier'].includes(id)) b.setOn(id === mode);
    for (const b of matButtons) b.setOn(mode === 'draw' && b.materialId === material);
    start = null;
    clearGhost();
  }
  function setMirror(on) {
    mirror = on;
    const b = toolButtons.get('mirror');
    b.setOn(on);
    b.setText(say('mirror'), say(on ? 'mirrorOn' : 'mirrorOff'));
  }
  function unguide() {
    guide = false;
    step = null;
    targets = [];
    fault = null;
    optionButton.setOn(false);
    marks.graphics.clear();
  }
  function manualMode(next) {
    if (running) return;
    unguide();
    setMode(next);
    describeMode();
  }
  function describeMode() {
    if (mode === 'draw') info.say(say('m_' + material) + '  ·  ' + say('d_' + material));
    else info.say(say({ erase: 'eraseTip', pier: 'pierTip', pontoon: 'boatTip' }[mode]));
  }
  function chooseMaterial(m) {
    if (running) return;
    if (guide && step?.kind === 'member' && m === step.member[4]) return;
    material = m;
    manualMode('draw');
  }
  function toggleMirror() {
    if (running) return;
    unguide();
    setMode('draw');
    setMirror(!mirror);
    info.say(say(mirror ? 'mirrorOn' : 'mirrorOff'));
  }
  function toggleGuide() {
    if (running || level.sandbox) return;
    if (guide) {
      manualMode('draw');
      return;
    }
    fault = null;
    guide = true;
    setMirror(false);
    refreshGuide();
    if (step) resetView();
  }
  function trace() {
    if (fault) markStroke(marks.graphics, [fault.slice(0, 2), fault.slice(2, 4)], zoom, true);
    else markStroke(marks.graphics, targets, zoom);
  }
  function resetView() {
    start = null;
    clearGhost();
    fit();
    trace();
    game.invalidate?.();
  }
  function explainStep() {
    if (step?.kind === 'member') {
      info.say(say(MATERIALS[material].deck ? 'drawNow' : 'braceNow', { mat: say('item_' + material) }));
    } else if (step) info.say(say(step.kind === 'pier' ? 'putPier' : 'putBoat'));
    else if (fault) info.say(say('lastBreak'));
    else if (deck.connected) info.say(say('readyToTest'));
    else describeMode();
  }
  function refreshGuide() {
    step = guide ? suggestStep(level, history.design) : null;
    targets = targetsOf(level, step);
    trace();
    if (step) {
      if (step.kind === 'member') material = step.member[4];
      setMode(step.kind === 'member' ? 'draw' : step.kind);
      optionButton.setOn(true);
      explainStep();
    } else {
      if (guide && !deck.connected) info.say(say('ownPlan'));
      else explainStep();
      guide = false;
      optionButton.setOn(false);
    }
    game.invalidate?.();
  }
  function updateCost() {
    deck = deckStatus(level, history.design);
    meters(costOf(history.design), deck);
    toolButtons.get('undo').setEnabled(history.canUndo);
    toolButtons.get('redo').setEnabled(history.canRedo);
  }
  function change(fn) {
    if (running || fn() === false) return false;
    start = null;
    clearGhost();
    hovered = -1;
    fault = null;
    app.update((data) => keepDesign(data, level.id, history.design));
    drawDesign();
    refreshGuide();
    return true;
  }

  // ---- laying and taking down ----
  let lastPreview = null;
  let start = null,
    ghost = null;
  const cursor = new Sprite();
  overLayer.addChild(cursor);
  let cur = resume?.cur ?? { gx: 0, gy: level.anchors[0][1] };
  cursor.visible = resume?.cursorVisible ?? false;
  const drawCursor = () => {
    const g = cursor.graphics;
    g.clear();
    g.lineStyle(0.05, C.cinnabar, 1).moveTo(-0.35, 0).lineTo(0.35, 0).moveTo(0, -0.35).lineTo(0, 0.35);
    g.drawCircle(0, 0, 0.2);
    g.lineStyle(0, 0, 0);
    cursor.x = cur.gx * GRID;
    cursor.y = cur.gy * GRID;
  };
  const startMark = new Sprite();
  overLayer.addChild(startMark);
  function clearGhost() {
    lastPreview = null;
    if (ghost) game.remove(ghost);
    ghost = null;
    startMark.graphics.clear();
    game.invalidate?.();
  }
  function showGhost(a, b) {
    const preview = [a.gx, a.gy, b?.gx, b?.gy, material].join('/');
    if (preview === lastPreview) return;
    lastPreview = preview;
    if (ghost) game.remove(ghost);
    ghost = null;
    startMark.graphics.clear();
    startMark.graphics
      .beginFill(C.cinnabar, 0.9)
      .drawCircle(a.gx * GRID, a.gy * GRID, 0.14)
      .endFill();
    if (!b || (a.gx === b.gx && a.gy === b.gy)) return game.invalidate?.();
    const why = whyNot(level, history.design, a.gx, a.gy, b.gx, b.gy, material);
    const m = [a.gx, a.gy, b.gx, b.gy, material];
    ghost = paintMember(material, Math.max(0.05, lengthOf(m)), { ghost: true, bad: !!why });
    lay(ghost, a.gx * GRID, a.gy * GRID, b.gx * GRID, b.gy * GRID);
    overLayer.addChild(ghost);
    const price = memberPrice(material, lengthOf(m));
    const mid = (level.gap.x0 + level.gap.x1) / GRID;
    const symmetric = mirror && a.gx + b.gx === mid && a.gy === b.gy;
    const pair = mirror && !symmetric && !whyNot(level, history.design, mid - a.gx, a.gy, mid - b.gx, b.gy, material);
    info.say(why ? whySaid(why) : pair ? say('mirrorPrice', { price: price * 2 }) : say('length', { len: lengthOf(m).toFixed(1), price }));
    game.invalidate?.();
  }
  const whySaid = (why) => say('why_' + why, { name: say('m_' + material), max: MATERIALS[material].maxLength });
  /** Lay a member from a to b, and its mirror when mirroring. */
  function layMember(a, b) {
    const why = whyNot(level, history.design, a.gx, a.gy, b.gx, b.gy, material);
    if (why) {
      sound.play('deny');
      info.say(whySaid(why));
      return false;
    }
    const ok = change(() =>
      history.change((d) => {
        d.members.push([a.gx, a.gy, b.gx, b.gy, material]);
        if (mirror) {
          const mid = (level.gap.x0 + level.gap.x1) / GRID;
          const n = [mid - a.gx, a.gy, mid - b.gx, b.gy];
          if (!whyNot(level, d, n[0], n[1], n[2], n[3], material)) d.members.push([...n, material]);
        }
      })
    );
    if (ok) sound.play('knock', { material, rate: 0.9 + Math.random() * 0.2 });
    return ok;
  }
  /** The member nearest a point (metres), within reach. */
  function memberAt(m, reach = 0.35) {
    let best = -1,
      bestD = reach;
    history.design.members.forEach((mem, i) => {
      const ax = mem[0] * GRID,
        ay = mem[1] * GRID,
        bx = mem[2] * GRID,
        by = mem[3] * GRID,
        dx = bx - ax,
        dy = by - ay,
        t = Math.max(0, Math.min(1, ((m.x - ax) * dx + (m.y - ay) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(m.x - ax - dx * t, m.y - ay - dy * t);
      if (d < bestD) ((bestD = d), (best = i));
    });
    return best;
  }
  function eraseAt(m) {
    const i = memberAt(m, 0.45);
    if (i < 0) return false;
    const mem = history.design.members[i];
    change(() =>
      history.change((d) => {
        d.members.splice(i, 1);
        if (mirror) {
          const mid = (level.gap.x0 + level.gap.x1) / GRID;
          const j = d.members.findIndex((o) => sameMember(o, mid - mem[0], mem[1], mid - mem[2], mem[3]));
          if (j >= 0) d.members.splice(j, 1);
        }
      })
    );
    sound.play('pull', { material: mem[4] });
    return true;
  }
  function togglePontoon(p) {
    if (!pontoonAllowed(level, p.gx, p.gy)) {
      sound.play('deny');
      info.say(say('why_pontoon'));
      return;
    }
    change(() =>
      history.change((d) => {
        const i = d.pontoons.findIndex(([x, y]) => x === p.gx && y === p.gy);
        if (i >= 0) d.pontoons.splice(i, 1);
        else d.pontoons.push([p.gx, p.gy]);
      })
    );
    sound.play('knock', { material: 'pontoon', rate: 0.9 });
  }
  function togglePier(m) {
    const i = level.piers.findIndex((p) => Math.abs(p.x * GRID - m.x) < 1 && m.y > p.top * GRID - 1);
    if (i < 0) return false;
    change(() =>
      history.change((d) => {
        const k = d.piers.indexOf(i);
        if (k >= 0) {
          d.piers.splice(k, 1);
        } else d.piers.push(i);
      })
    );
    sound.play('knock', { material: 'stone', rate: 0.9 });
    return true;
  }
  /** A tap at a stage point, in the current mode. */
  let fitTap = false;
  function tapAt(sx, sy) {
    fitTap = false;
    if (running || result || app.overlayOpen()) return;
    const m = toWorld(sx, sy),
      p = snap(m);
    if (mode === 'erase') return void (eraseAt(m) || sound.play('deny'));
    if (mode === 'pontoon') return togglePontoon(p);
    if (mode === 'pier') return void (togglePier(m) || sound.play('deny'));
    // Two taps also lay a member: the first marks an end, the second lays it.
    if (!start) {
      if (!canBegin(level, history.design, p)) {
        fitTap = true;
        return;
      }
      start = p;
      showGhost(p, null);
    } else {
      fitTap = start.gx === p.gx && start.gy === p.gy;
      if (!fitTap) layMember(start, p);
      else explainStep();
      start = null;
      clearGhost();
    }
  }

  // Pointer gestures over the world: drag lays a member (or pans from empty sky with two fingers), pinch zooms, a
  // long press takes down, a double tap fits the view again.
  const pad = new Sprite();
  hitBox(pad, 0, TOP, W, viewRect.h);
  pad.touchEnabled = true;
  layer.addChildAt(pad, layer.numChildren - 1);
  let dragging = null;
  function suspend() {
    dragging = null;
    start = null;
    fitTap = false;
    panning = false;
    pinchFrom = null;
    clearGhost();
  }
  const scope = game.engine.createScope();
  const warning = strainInk(scope);
  // An interrupted span or pinch must not carry over on return to the workbench.
  scope.use({ dispose: observeDisplay(pad, { removedFromStage: suspend }) });
  if (game.browser?.pointer)
    scope.use(
      createGestures({
        engine: game.engine,
        scope,
        input: game.browser.pointer,
        target: pad,
        onTap: (at) => tapAt(at.x, at.y),
        onSecondaryTap: (at) => {
          if (!running && !result && !app.overlayOpen()) eraseAt(toWorld(at.x, at.y));
        },
        onDoubleTap: () => {
          if (fitTap && !start && !running && !app.overlayOpen()) resetView();
        },
        onHold: (at) => {
          if (running || app.overlayOpen()) return;
          eraseAt(toWorld(at.x, at.y));
        },
        onDrag: (d) => {
          if (running || result || app.overlayOpen()) return;
          if (d.phase === 'start') {
            const from = toWorld(d.x - d.totalX, d.y - d.totalY);
            const p = snap(from);
            const near = canBegin(level, history.design, p);
            dragging = mode === 'draw' && near && !panning ? { kind: 'lay', from: p } : { kind: 'pan' };
            start = null;
          }
          if (!dragging) return;
          if (dragging.kind === 'pan') {
            cam.x += d.dx;
            cam.y += d.dy;
            game.invalidate?.();
          } else showGhost(dragging.from, snap(toWorld(d.x, d.y)));
          if (d.phase === 'end') {
            if (dragging.kind === 'lay') {
              const to = snap(toWorld(d.x, d.y));
              if (to.gx !== dragging.from.gx || to.gy !== dragging.from.gy) layMember(dragging.from, to);
              clearGhost();
            }
            dragging = null;
          } else if (d.phase === 'cancel') {
            clearGhost();
            dragging = null;
          }
        },
        onPinch: (p) => {
          if (app.overlayOpen()) return;
          panning = p.phase !== 'end' && p.phase !== 'cancel';
          if (p.phase === 'start') {
            start = null;
            clearGhost();
            pinchFrom = { zoom, x: p.x, y: p.y };
          } else if (pinchFrom) {
            zoomAt((pinchFrom.zoom * p.scale) / zoom, p.x, p.y);
            cam.x += p.x - pinchFrom.x;
            cam.y += p.y - pinchFrom.y;
            pinchFrom.x = p.x;
            pinchFrom.y = p.y;
          }
        }
      })
    );
  let panning = false,
    pinchFrom = null;
  // A mouse: hovering shows a member's length and price; the wheel zooms where it points; the right button takes down.
  if (game.canvas?.addEventListener && !app.miniGame) {
    try {
      const hover = scope.use(
        createBrowserHoverInput({
          engine: game.engine,
          scope,
          canvas: game.canvas,
          width: game.width,
          height: game.height,
          size: () => ({ width: game.width, height: game.height }),
          onHover: (n) => {
            if (running || dragging || result || app.overlayOpen()) return;
            if (n.kind === 'leave') return hoverMember(-1);
            const m = toWorld(n.point.globalX, n.point.globalY),
              i = memberAt(m);
            hoverMember(i);
            if (mode === 'draw' && start) showGhost(start, snap(m));
          },
          onWheel: (n) => {
            if (app.overlayOpen()) return false;
            zoomAt(n.point.deltaY < 0 ? 1.12 : 1 / 1.12, n.point.globalX, n.point.globalY);
            return true;
          }
        })
      );
      // A lost WebGL context suspends this adapter, and the restored context does not resume it.
      const resume = () => {
        if (hover.state === 'suspended') hover.setInteractive(true);
      };
      game.canvas.addEventListener('webglcontextrestored', resume);
      scope.use({ dispose: () => game.canvas.removeEventListener('webglcontextrestored', resume) });
    } catch (cause) {
      console.warn('hover', cause);
    }
    const contextMenu = (e) => e.preventDefault();
    game.canvas.addEventListener('contextmenu', contextMenu);
    scope.use({ dispose: () => game.canvas.removeEventListener('contextmenu', contextMenu) });
  }
  let hovered = -1;
  function hoverMember(i) {
    if (i === hovered) return;
    if (hovered >= 0 && memberSprites[hovered]) memberSprites[hovered].alpha = 1;
    hovered = i;
    if (i < 0 && !running && !start) explainStep();
    if (i >= 0 && memberSprites[i]) {
      memberSprites[i].alpha = 0.7;
      const m = history.design.members[i];
      info.say(`${say('m_' + m[4])} · ${say('length', { len: lengthOf(m).toFixed(1), price: memberPrice(m[4], lengthOf(m)) })}`);
    }
    game.invalidate?.();
  }

  // ---- test crossings ----
  let partSprites = [],
    debrisSprites = new Map(),
    endAt = 0,
    frameDebt = 0,
    creakAt = 0;
  function startTest(saved) {
    if (running || result) return;
    suspend();
    hoverMember(-1);
    running = saved?.run ?? createRun(level, history.design, { seed: app.seed, vehicles: fleet() });
    // Members follow the frame: the same sprites, in the frame's order (that of the drawing).
    for (const s of memberSprites) s.visible = true;
    partSprites = [];
    for (const cart of running.carts)
      for (const part of cart.parts) {
        const s = paintPart(part);
        cartsLayer.addChild(s);
        partSprites.push({ s, part });
      }
    report = saved?.report ?? crossingLog();
    annotate(true);
    splinter();
    controls.visible = false;
    marks.visible = false;
    readout.reset(saved?.samples);
    frameDebt = saved?.frameDebt ?? 0;
    creakAt = saved?.creakAt ?? 0;
    testButton.setIcon('stop');
    testButton.setText(say('stop'));
    slowButton.visible = true;
    grid.visible = false;
    cursor.visible = false;
    drawRun(true);
    info.say(say('crossing'));
    endAt = saved?.endAt ?? 0;
    if (!saved) app.sound.play('roll', { volume: 0.5 });
    game.invalidate?.();
  }
  function stopTest() {
    if (!running) return;
    resultInfo = null;
    running.dispose();
    running = null;
    for (const { s } of partSprites) game.remove(s);
    partSprites = [];
    for (const s of debrisSprites.values()) game.remove(s);
    debrisSprites.clear();
    controls.visible = true;
    marks.visible = true;
    readout.hide();
    testButton.setIcon('test');
    testButton.setText(say('test'));
    slowButton.visible = false;
    grid.visible = true;
    drawDesign();
    if (report.first) {
      unguide();
      fault = history.design.members[report.first.member];
      resetView();
    } else trace();
    explainStep();
    if (!game.reducedMotion) scenery.advance?.(0);
    if (boat) {
      boat.x = (level.channel.x0 + level.channel.x1) / 2;
      boat.y = level.water - 0.1;
    }
    if (app.keyboardUsed) cursor.visible = true;
  }
  function stepTest(dt) {
    if (!running) return;
    // One crossing frame each 1/60 s of play (a quarter as many when slowed).
    frameDebt += Math.min(dt, 0.1) * 60 * (slow ? 0.25 : 1);
    let steps = 0,
      peak;
    while (frameDebt >= 1 && steps < 3 && !running.outcome) {
      frameDebt -= 1;
      steps++;
      for (const e of running.step()) onEvent(e);
      peak = running.peak();
      report.sample(peak);
    }
    if (running.outcome && !endAt) endAt = game.time + 1.4;
    if (steps) drawRun(!!running.outcome, peak);
    if (endAt && game.time > endAt) finish();
  }
  function onEvent(e) {
    report.record(e);
    const p = toStageOf(e.x ?? 0, e.y ?? 0),
      w = game.world.globalToLocal(p.x, p.y);
    if (e.type === 'break') {
      if(report.broken===1)splinter();
      sound.play('crack', { material: e.material, rate: 0.8 + Math.random() * 0.4 });
      if (!game.reducedMotion) {
        game.burst(w.x, w.y, { color: MATERIALS[e.material].colour, count: 14, speed: 120, life: 0.6, size: 3, gravity: 400 });
        game.shake(3, 0.2);
      }
    } else if (e.type === 'splash') {
      sound.play('splash', { volume: Math.min(1, 0.4 + e.size * 0.4) });
      if (!game.reducedMotion)
        game.burst(w.x, w.y, { color: 0xdde8e4, count: Math.round(8 + e.size * 10), speed: 90, life: 0.7, size: 3, gravity: 300 });
    } else if (e.type === 'arrive') sound.play('seal', { volume: 0.6 });
  }
  function drawRun(force = false, peak = running.peak()) {
    if (!game.reducedMotion) scenery.advance?.(running.time, viewRect);
    const t = running.truss;
    const tolerance = (0.18 * game.width) / ((game.canvas?.width || game.width) * zoom);
    t.members.forEach((m, i) => {
      const s = memberSprites[i];
      if (!s) return;
      if (m.broken) {
        s.visible = false;
        return;
      }
      const a = t.nodes[m.a],
        b = t.nodes[m.b];
      // Keep sub-pixel solver chatter out of the GPU geometry queue. Accumulated
      // movement is compared against the *last rendered* pose, never the last step.
      const last = s.lastPose;
      if (!last || Math.abs(a.x - last[0]) + Math.abs(a.y - last[1]) > tolerance || Math.abs(b.x - last[2]) + Math.abs(b.y - last[3]) > tolerance) {
        lay(s, a.x, a.y, b.x, b.y);
        const pose = (s.lastPose ??= new Float64Array(4));
        pose[0] = a.x;
        pose[1] = a.y;
        pose[2] = b.x;
        pose[3] = b.y;
      }
      showStrain(s, t.strain(m), warning);
    });
    // Creaking when the frame works hard.
    readout.update(running.time, peak, report, running.carts.length, force);
    if (peak > 0.7 && game.time > creakAt) {
      creakAt = game.time + 1.2;
      sound.play(level.materials.includes('rope') || level.materials.includes('chain') ? 'thrum' : 'creak', { volume: Math.min(1, peak) * 0.7 });
    }
    // Pontoons follow their nodes.
    let k = 0;
    for (const n of t.nodes)
      if (n.pontoon) {
        const s = pontoonLayer.getChildAt(k++);
        if (s) ((s.x = n.x), (s.y = n.y));
      }
    for (const { s, part } of partSprites) {
      const [front, rear] = part.wheels;
      if (front.state === 'removed') {
        s.visible = false;
        continue;
      }
      const center = (front.x + rear.x) / 2;
      // Leave a full part length for the carrier, horns, pole and hitch outside the axle.
      const margin = part.base / 2 + 1.5;
      s.visible = (center + margin) * zoom + cam.x >= 0 && (center - margin) * zoom + cam.x <= W;
      if (!s.visible) continue;
      paper?.sync(s, part.look, zoom);
      s.x = center;
      s.y = (front.y + rear.y) / 2;
      s.rotation = (Math.atan2(front.y - rear.y, front.x - rear.x) * 180) / Math.PI;
      if (!game.reducedMotion) s.advance?.(s.x);
    }
    const alive = new Set();
    for (const d of running.debris) {
      alive.add(d);
      let s = debrisSprites.get(d);
      if (!s) {
        s = paintDebris(d.material, d.length, d.thick);
        debrisLayer.addChild(s);
        debrisSprites.set(d, s);
      }
      s.x = d.body.x;
      s.y = d.body.y;
      s.rotation = d.body.angle;
      s.alpha = Math.max(0, Math.min(1, 9 - d.life));
    }
    for (const [d, s] of debrisSprites)
      if (!alive.has(d)) {
        game.remove(s);
        debrisSprites.delete(d);
      }
    if (boat && running.time > 2 && running.time < 8) {
      boat.x = level.channel.x0 + ((running.time - 2) / 6) * (level.channel.x1 - level.channel.x0);
      boat.y = level.water - 0.1 + Math.sin(running.time * 2) * 0.05;
    }
    game.invalidate?.();
  }
  function finish() {
    const outcome = running.outcome;
    const cost = costOf(history.design);
    let fresh = {};
    if (!level.sandbox) app.update((data) => (fresh = recordCrossing(data, level, { won: outcome.won, cost, broken: outcome.broken ?? 0 })));
    sound.play(outcome.won ? 'won' : 'lost');
    const diagnosis = outcome.won
      ? ''
      : say(report.diagnosis(outcome.reason, deck.connected), {
          mat: report.first ? say('item_' + report.first.material) : ''
        });
    const trial=trialOf(history.design,fleet(),cost,report,outcome.won);
    resultInfo = { level, outcome, cost, fresh, diagnosis, broken: report.broken, trial, baseline:pin, delta:compareTrial(pin,trial) };
    result = app.showResult(screen, resultInfo);
    endAt = 0;
  }

  // ---- keys and gamepad ----
  const held = { left: 0, right: 0, up: 0, down: 0 };
  function moveCursor(dx, dy) {
    game.focusVisible = false;
    app.keyboardUsed = true;
    cursor.visible = true;
    const a = level.area;
    cur = { gx: Math.max(a.x0, Math.min(a.x1, cur.gx + dx)), gy: Math.max(a.y0, Math.min(a.y1, cur.gy + dy)) };
    drawCursor();
    info.say(say('cursor', { x: (cur.gx * GRID).toFixed(1), y: (-cur.gy * GRID).toFixed(1) }));
    if (start) showGhost(start, cur);
    game.invalidate?.();
  }
  const keyActions = {
    place() {
      if (running || result) return;
      app.keyboardUsed = true;
      cursor.visible = true;
      drawCursor();
      const m = { x: cur.gx * GRID, y: cur.gy * GRID };
      if (mode === 'erase') return void (eraseAt(m) || sound.play('deny'));
      if (mode === 'pontoon') return togglePontoon(cur);
      if (mode === 'pier') return void (togglePier(m) || sound.play('deny'));
      if (!start) {
        start = { ...cur };
        showGhost(start, null);
      } else {
        if (layMember(start, cur) && !step) start = { ...cur };
        else start = null;
        if (start) showGhost(start, null);
        else clearGhost();
      }
    },
    erase() {
      if (!running) eraseAt({ x: cur.gx * GRID, y: cur.gy * GRID });
    },
    cancel() {
      if (start) {
        start = null;
        clearGhost();
        return true;
      }
      return false;
    },
    material(step) {
      const i = mats.indexOf(material);
      chooseMaterial(mats[(i + step + mats.length) % mats.length]);
    }
  };
  function update(dt) {
    if (result || app.overlayOpen()) return;
    if (running) {
      if (game.keys.pressed('t', 'pad:y')) stopTest();
      else stepTest(dt);
      return;
    }
    const k = game.keys;
    for (const [dir, [dx, dy]] of Object.entries({ left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] })) {
      const down = k.down(dir, 'pad:' + dir);
      if (!down) held[dir] = 0;
      else if (held[dir] === 0) {
        moveCursor(dx, dy);
        held[dir] = 0.35;
      } else if ((held[dir] -= dt) <= 0) {
        moveCursor(dx, dy);
        held[dir] = 0.07;
      }
    }
    if (k.pressed('space', 'enter', 'pad:a')) keyActions.place();
    if (k.pressed('Delete', 'Backspace', 'x', 'pad:x')) keyActions.erase();
    if (k.pressed('t', 'pad:y')) return startTest();
    if (k.pressed('m')) toggleMirror();
    if (k.pressed('h')) level.sandbox ? app.editConvoy(updateFleet) : toggleGuide();
    if (k.pressed('z')) change(() => history.undo());
    if (k.pressed('y')) change(() => history.redo());
    if (k.pressed('pad:l1', 'q')) keyActions.material(-1);
    if (k.pressed('pad:r1', 'e')) keyActions.material(1);
    if (k.pressed('Equal', 'NumpadAdd')) zoomAt(1.2, W / 2, (TOP + H - bottomH) / 2);
    if (k.pressed('Minus', 'NumpadSubtract')) zoomAt(1 / 1.2, W / 2, (TOP + H - bottomH) / 2);
    for (let i = 0; i < mats.length; i++) if (k.pressed(`Digit${i + 1}`)) chooseMaterial(mats[i]);
  }

  const screen = {
    name: 'build',
    get travellerCache() {
      return paper?.state ?? 'vector';
    },
    art: art.status,
    trees,
    level,
    update,
    focus: [...matButtons, ...toolButtons.values(), optionButton, testButton, slowButton, helpButton, menuButton, retryArt].map((b) => b.focusRecord),
    focusStart: matButtons.length,
    suspend,
    updateFleet,
    pinTrial(trial){pin=trial;},
    takeLayout() {
      // Transfer ownership of the live solver. Disposing the old view must not stop a crossing.
      const run = running;
      running = null;
      return {
        history,
        pin,
        material,
        mode,
        mirror,
        guide,
        fault,
        cur,
        cursorVisible: cursor.visible,
        slow,
        run,
        report,
        resultInfo,
        frameDebt,
        creakAt,
        endAt,
        samples: readout.samples()
      };
    },
    back() {
      if (keyActions.cancel()) return;
      if (running) return stopTest();
      app.pauseMenu(screen);
    },
    get guideStep() {
      return step;
    },
    get running() {
      return running;
    },
    get design() {
      return history.design;
    },
    /** Where a grid point is on the stage (global units): for the mini game walk. */
    stagePoint(gx, gy) {
      return toStageOf(gx * GRID, gy * GRID);
    },
    get testRecord() {
      return testButton.focusRecord;
    },
    /** Where a grid point is on the page, in CSS pixels: for the acceptance walk, which lays members with the mouse. */
    pagePoint(gx, gy) {
      const p = toStageOf(gx * GRID, gy * GRID),
        r = game.canvas.getBoundingClientRect();
      return { x: r.left + (p.x / game.width) * r.width, y: r.top + (p.y / game.height) * r.height };
    },
    startTest,
    stopTest,
    /** The result card closed: back to the drawing. */
    closeResult() {
      result = null;
      stopTest();
    },
    /** The same crossing again: it ends the same way, so it can be watched once more. */
    replay() {
      result = null;
      stopTest();
      startTest();
    },
    dispose() {
      paper?.dispose();
      art.status.dispose();
      for (const tree of trees) tree.dispose();
      running?.dispose();
      running = null;
      scope.dispose();
    }
  };
  setMode(resume?.mode ?? 'draw');
  setMirror(resume?.mirror ?? false);
  drawDesign();
  drawCursor();
  if (guide || resume) refreshGuide();
  else info.say(level.sandbox || history.design.members.length ? level.tip[app.lang()] : say('inspect'));
  if (resume?.run) {
    startTest(resume);
    if (resume.resultInfo) {
      resultInfo = resume.resultInfo;
      result = app.showResult(screen, { ...resultInfo, fresh: {} });
    }
  }
  if (!resume && !level.sandbox && !app.tipSeen.has(level.id) && !app.tipSeen.has('*')) {
    app.tipSeen.add(level.id);
    app.showTip(screen, level);
  }
  return screen;
}

/** Who crosses, by name, for a level's card. */
export const crossingList = (app, level) => level.vehicles.map((v) => app.say('v_' + v)).join('、');
export { LEVELS, VEHICLES, fixedPoints, key };
