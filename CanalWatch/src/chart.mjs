// Game-space overlays are drawn in screen coordinates by Egret. The river camera
// supplies the same projection to native buttons, ranges and boat selection.
import { Sprite, Bitmap } from '@egret/engine';
import { bake } from './art-cache.mjs';
import { PLOTS, TOWERS, RAIDERS } from './sim/data.mjs';
import { grainRisk, remainingWait, waitLimit } from './sim/campaign.mjs';
import { WAYS } from './sim/world.mjs';
import { stageToField } from './native-layout.mjs';
import { createView } from './view.mjs';
import { paintGround } from './ground.mjs';
import { t } from './i18n.mjs';
import { TOWER_INK } from './tower-insignia.mjs';
import { markScale, plateDrop } from './tower-hit.mjs';

const GOLD = 0xffd386, WHEAT = 0xfff0bd, INK = 0x0b2424, JADE = 0x89f8d8, SCARLET = 0xff8566;
function stroke(g, points, color, width, alpha = 1) {
  if (!points.length) return;
  g.lineStyle(width, color, alpha, { caps: 'round', joints: 'round' }).moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) g.lineTo(p.x, p.y);
  g.lineStyle(0);
}
function seal(g, x, y, radius, color) {
  g.beginFill(color).moveTo(x, y - radius).lineTo(x + radius, y).lineTo(x, y + radius)
    .lineTo(x - radius, y).lineTo(x, y - radius).endFill();
}
export function createChart({ game, sound, app, ground, canvas, params, mapRoot, onChange }) {
  const flat = createView(game, { sound, parent: mapRoot, current: () => app.world });
  const root = game.sprite(), path = game.sprite(undefined, root), signs = game.sprite(undefined, root);
  const marks = game.sprite(undefined, root), bars = game.sprite(undefined, root);
  let scene, layout, warmed = false, reach, trace, landing, painted, disconnect, markKey = '', last = 0;
  let countdown;
  const words = [], numbers = [], spare = [], damage = new WeakMap();
  // The bronze sample rings for just over one second. During fast-forward,
  // let a strike decay even if another gong pulses on the adjacent plot.
  let nextStrike = 0;
  function onGong() {
    const now = performance.now();
    if (now < nextStrike) return;
    nextStrike = now + 1000;
    sound('gong');
  }
  const active = () => app.screen !== 'title' && !!app.world;
  function refreshScene() {
    const show = active();
    ground.hidden = !(mapRoot.visible = show && !scene);
    canvas.hidden = !show || !scene;
    root.visible = show;
    if (!show) return;
    if (!scene && painted !== app.world) {
      disconnect?.();
      disconnect = paintGround(ground, app.world);
      painted = app.world;
    }
    app.three = !!scene;
    canvas.parentElement.dataset.view = scene ? '3d' : '2d';
    if (scene) scene.resize({ ...layout, field: layout.river });
    draw();
  }
  function fallback(reason) {
    if (reason) console.warn('Canal renderer switched to the cached map', reason);
    const previous = scene;
    scene = null;
    clearAtlas(); markKey = '';
    previous?.dispose();
    if (!active()) return;
    refreshScene();
    flat.show(app.world, []);
    if (reach) flat.showReach(...reach);
    onChange();
  }
  async function prepare() {
    if (warmed) return;
    warmed = true;
    if (params.get('view') === '2d' || params.get('quality') === '2d') return;
    try {
      const { createRiverScene } = await import('./river/scene.mjs');
      scene = await createRiverScene(canvas, { quality: params.get('quality') || undefined, onError: fallback });
    } catch (reason) { fallback(reason); }
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (scene) fallback();
  });
  function project(x, y, h = 0) {
    if (scene) return scene.project(x, y, h);
    const f = layout.field;
    return { x: f.x + f.scale * x, y: f.y + f.scale * y };
  }
  function ring(g, x, y, radius, color) {
    const points = [];
    for (let i = 0; i <= 56; i++) {
      const angle = Math.PI * i / 28;
      points.push(project(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius));
    }
    stroke(g, points, INK, 4, .55);
    stroke(g, points, color, 2, .94);
  }
  function draw() {
    if (!active()) return;
    const g = path.graphics;
    g.clear();
    if (scene && reach && !trace) {
      const [plot, kind, level] = reach, [x, y] = (app.world.plots ?? PLOTS)[plot], stats = TOWERS[kind].levels[level];
      ring(g, x, y, stats.range, TOWER_INK[kind].light);
      if (stats.minRange) ring(g, x, y, stats.minRange, SCARLET);
      if (stats.aura && stats.aura !== stats.range) ring(g, x, y, stats.aura, JADE);
    }
    if (scene && landing) {
      const [boat, point] = landing;
      const from = project(boat.x, boat.y), to = project(point.x, point.y);
      stroke(g, [from, to], INK, 5);
      stroke(g, [from, to], JADE, 2.3);
      seal(g, to.x, to.y, 9, JADE);
      ring(g, boat.x, boat.y, 30, JADE);
    }
    if (trace) {
      for (const track of trace.traces) {
        const points = track.points.map(([x,y]) => project(x, y, 4));
        if (!points.length) continue;
        const color = track.friendly ? GOLD : SCARLET;
        if (!track.blocked) {
          stroke(g, points, color, 2, .45);
          continue;
        }
        if (!track.friendly) {
          const {x,y}=points[0];
          g.lineStyle(2,INK).moveTo(x,y).lineTo(x,y-28).beginFill(SCARLET)
            .lineTo(x+18,y-22).lineTo(x,y-15).endFill().lineStyle(0);
        }
        stroke(g, points, INK, 6, .78);
        stroke(g, points, color, 3);
        const end = points.at(-1);
        for (const [i,point] of points.entries()) if (i % 2 === 0) seal(g, point.x, point.y, 3, WHEAT);
        if (track.blocked) {
          g.beginFill(INK).drawCircle(end.x, end.y, 10).endFill();
          g.beginFill(color).drawRect(end.x - 7, end.y - 2, 14, 4).endFill();
        } else seal(g, end.x, end.y, 7, color);
        if (track.landing) {
          const at = project(track.landing.x, track.landing.y);
          stroke(g, [end, at], JADE, 1.5);
          seal(g, at.x, at.y, 8, JADE);
        }
      }
    }
  }
  // Keep the precise projected pixel phase of each seal. Only the unzoomed
  // layout is static. A changing camera and highlighted plots stay vectors.
  // All twelve plots and their four levels share one small native texture.
  let atlas, job;
  function clearAtlas() {
    job?.abort();
    job = null;
    if (atlas) {
      for (const tile of atlas.tiles) tile.dispose();
      atlas.lease.release();
      atlas = null;
    }
  }
  async function prepareAtlas(world, plots, scale) {
    const density = Math.min(2, globalThis.devicePixelRatio || 1);
    if (!Number.isInteger(density) || density < 1 || density > 2) return;
    const size = 34*density, width = world.plots.length*34;
    const task = job = new AbortController();
    const source = game.engine.createScope();
    const art = source.use(new Sprite());
    let lease;
    try {
      for (let i=0; i<world.plots.length; i++) {
        const at = project(...world.plots[i]);
        const dx = at.x - Math.floor(at.x*density)/density;
        const dy = at.y - Math.floor(at.y*density)/density;
        for (let level=0; level<4; level++) {
          paintPlot(art.graphics, i*34+17+dx, level*34+17+dy, {built:level>0,text:String(level)}, scale);
        }
      }
      lease = await bake(game, art, {width, height:136, density, signal:task.signal});
      if (task.signal.aborted) { lease.release(); return; }
      atlas = { lease, size, density, tiles:[] };
      for (let i=0; i<world.plots.length; i++) {
        const tile = new Bitmap(lease);
        atlas.tiles.push(tile);
        tile.scaleX = tile.scaleY = 1/density;
        marks.addChild(tile);
      }
      markKey = '';
      drawMarks(world,plots);
    } catch {
      // The vector source is always usable if the device refuses a texture.
      if (!task.signal.aborted && atlas) clearAtlas();
    } finally { source.dispose(); }
  }
  function paintPlot(ink,cx,cy,state,scale) {
    const focus = state.selected || state.recommended;
    if (scene && state.built) {
      const count = Number(state.text), h = 5.6*scale, w = (6+count*1.9)*scale;
      const edge = focus ? WHEAT : GOLD;
      ink.lineStyle(1.2,edge,.97).beginFill(focus?0xa63820:INK,.94)
        .moveTo(cx-w,cy).lineTo(cx-w+3,cy-h).lineTo(cx+w-3,cy-h)
        .lineTo(cx+w,cy).lineTo(cx+w-3,cy+h).lineTo(cx-w+3,cy+h)
        .lineTo(cx-w,cy).endFill().lineStyle(0);
      ink.beginFill(edge);
      for (let j=0;j<count;j++) ink.drawRect(cx+((j-(count-1)*.5)*4-1)*scale,cy-3.2*scale,2*scale,6.4*scale);
      ink.endFill();
      if (focus) for (const d of [-1,1]) seal(ink,cx+d*(w+3),cy,2.6,GOLD);
      return;
    }
    const r = scale * (state.built ? 9 : focus ? 16 : 11);
    const color = focus ? WHEAT : GOLD;
    ink.beginFill(focus ? 0xa63820 : INK, focus ? .98 : .75).drawCircle(cx,cy,r).endFill();
    ink.lineStyle(1.4,color,.96).drawCircle(cx,cy,r).lineStyle(0);
    if (focus) {
      ink.lineStyle(1.3,GOLD,.9).drawCircle(cx,cy,r + 4).lineStyle(0);
      for (const v of [-1,1]) seal(ink,cx+v*(r+4),cy,3,GOLD);
    }
    if (!state.built) {
      const s = r * .52;
      ink.beginFill(color).drawRect(cx-1,cy-s,2,s*2).drawRect(cx-s,cy-1,s*2,2).endFill();
    } else {
      const count = Number(state.text);
      for (let j = 0; j < count; j++) ink.beginFill(color).drawRect(cx + (j-(count-1)*.5)*4-1,cy-4,2,8).endFill();
    }
  }
  function drawMarks(world, plots) {
    const key = (trace?.gate ?? '-') + t('gateMark0') + plots.map(p => [p.built, p.recommended, p.selected, p.text].join()).join('|');
    if (markKey === key) return;
    const g = signs.graphics;
    g.clear();

    const scale = markScale(layout.mode), drop = plateDrop(scene,scale);
    const anchors = (world.plots ?? PLOTS).map(([x,y]) => project(x,y));
    for (const [index, gate] of world.gates.entries()) {
      const p = (world.ways ?? WAYS).water.at(gate.at), at = project(p.x,p.y,35);
      let x = at.x;
      const yy = at.y - (scene ? 6 : 22);
      const width = t('gateMark' + index).length > 2 ? 54 : 42;
      // A nearby plot can sit under the longer gate label on a narrow river.
      // Keep its clearance even when swapping an empty seal for a level plate.
      const gap = width/2 + 16*scale;
      if (scene) for (const a of anchors) {
        if (a.y-yy < -drop-18 || a.y-yy > 11+14*scale || Math.abs(a.x-x)>=gap) continue;
        x = a.x + (a.x>x ? -gap : gap);
      }
      if (trace?.gate === index) {
        ring(g,p.x,p.y,42,GOLD);
        g.beginFill(GOLD).drawRoundRect(x-width/2-2, yy-13, width+4, 26, 5).endFill();
      }
      g.beginFill(INK, .88).drawRoundRect(x-width/2, yy-11, width, 22, 4).endFill();
      g.beginFill(GOLD).drawRect(x-width/2, yy+10, width, 1).endFill();
      const title=t('gateMark' + index);
      const label=words[index] ??= game.text(title, { layer: root, size: 15, align: 'center', color: WHEAT, bold: true });
      label.x=x; label.y=yy-8;
      if(label.text!==title)label.text=title;
    }
    const ink = marks.graphics;
    ink.clear();
    anchors.forEach((at, i) => {
      const state = plots[i];
      const cx = at.x, cy = at.y + (state.built ? drop : 0);
      const tile = atlas?.tiles[i], level = state.built ? Number(state.text) : 0;
      if (trace && !state.built) { if (tile) tile.visible=false; return; }
      if (tile && !state.selected && !state.recommended && level < 4 && scene?.zoom === 1) {
        const {size, density} = atlas;
        tile.visible = true;
        tile.sourceRect = { x:i*size, y:level*size, width:size, height:size };
        tile.x = (Math.floor(cx*density)-size/2)/density;
        tile.y = (Math.floor(cy*density)-size/2)/density;
      } else {
        if (tile) tile.visible = false;
        paintPlot(ink, cx, cy, state, scale);
      }
    });
    markKey = key;
    if (!job && scene?.zoom === 1 && game.browser.textureFromStaticGraphics) void prepareAtlas(world, plots, scale);
  }
  function number(x,y,text,color,time){
    if (numbers.length >= 12 || game.reducedMotion) return;
    const index = spare.findIndex(node => node.text === text && node.color === color);
    const node = index >= 0 ? spare.splice(index,1)[0] : spare.pop();
    if (node) {
      node.color = color;
      node.text = text;
      node.visible = true;
      root.addChild(node);
    }
    numbers.push({ x,y,time, node: node ?? game.text(text,{layer:root,align:'center',color,size:17,bold:true,stroke:1.6,strokeColor:0x211811}) });
  }
  function combat(world, events) {
    const g = bars.graphics;
    g.clear();
    if (!scene && world.campaign) {
      const c=world.campaign;
      const side=c.canal.map(([x,y])=>project(x,y));
      stroke(g,side,INK,13,.85);
      stroke(g,side,0x609d94,10,.94);
      if(c.floodLeft>0){
        const water=[];
        for(let s=c.flood[0];s<=c.flood[1];s+=12){
          const p=world.ways.road.at(s);
          water.push(project(p.x,p.y));
        }
        stroke(g,water,0x55b8ab,layout.field.scale*30,.46);
      }
      const dock=project(c.dock.x,c.dock.y);
      g.beginFill(INK).drawRect(dock.x-13,dock.y-7,26,14).endFill();
      for(let i=0;i<c.dock.level;i++)seal(g,dock.x+8*(i-(c.dock.level-1)/2),dock.y,3,GOLD);
    }
    if (scene) for (const unit of world.raiders) {
      const hp = Math.max(0, Math.ceil(unit.hp)), previous = damage.get(unit);
      if (previous > hp + 2) number(unit.x,unit.y,'−'+(previous-hp),WHEAT,world.time);
      damage.set(unit, hp);
      if (unit.hp >= unit.max && unit.kind !== 'flagship') continue;
      const boss = unit.kind === 'flagship';
      const p = project(unit.x,unit.y,boss ? 58 : unit.way === 'water' ? 35 : 23);
      const r = boss ? 36 : unit.way === 'water' ? 16 : 11;
      g.beginFill(INK,.95).drawRect(p.x-r-1,p.y-1,r*2+2,6).endFill();
      g.beginFill(unit.slow > 0 ? JADE : SCARLET).drawRect(p.x-r,p.y,2*r*Math.max(0,unit.hp)/unit.max,4).endFill();
    }
    const risk = world.campaign && grainRisk(world.campaign,trace);
    if (countdown && !risk) countdown.visible = false;
    for (const barge of world.campaign?.barges ?? []) {
      const p = project(barge.x,barge.y,37);
      const color = barge.blocked ? SCARLET : GOLD;
      const front = risk?.id === barge.id;
      const x=p.x, y=p.y-6;
      // Striped canvas awning, distinct from the triangular raider pennant.
      g.lineStyle(2,INK).beginFill(color).moveTo(x-12,y+4).lineTo(x-7,y-7)
        .lineTo(x+7,y-7).lineTo(x+12,y+4).lineTo(x-12,y+4).endFill();
      for (const d of [-1,1]) g.moveTo(x+d*3,y-7).lineTo(x+d*5,y+4);
      g.lineStyle(0);
      if (front) {
        const narrow=layout.mode==='portrait';
        const cx=Math.min(layout.width-32,Math.max(32,x+(narrow?56:0))), cy=y+(narrow?0:-32);
        stroke(g,[{x,y:y-4},{x:cx,y:cy}],INK,3);
        stroke(g,[{x,y:y-4},{x:cx,y:cy}],GOLD,1);
        g.beginFill(INK,.97).drawRoundRect(cx-29,cy-13,58,31,9).endFill();
        const end=cx-21+42*risk.fraction;
        stroke(g,[{x:cx-21,y:cy+10},{x:cx+21,y:cy+10}],0x5f5145,4);
        stroke(g,[{x:cx-21,y:cy+10},{x:end,y:cy+10}],GOLD,3);
        seal(g,end,cy+10,5,WHEAT);
        seal(g,end,cy+10,2,INK);
        countdown ??= game.text('',{layer:root,size:16,align:'center',color:WHEAT,bold:true,stroke:1.5,strokeColor:0x211811});
        countdown.x=cx; countdown.y=cy-11; countdown.visible=true;
        const label=risk.seconds+'s';
        if(countdown.text!==label) countdown.text=label;
      }
      if (!scene) {
        const pos = project(barge.x,barge.y);
        g.lineStyle(2,INK).beginFill(GOLD).drawRoundRect(pos.x-14,pos.y-6,28,12,8).endFill().lineStyle(0);
      }
      if (!front && barge.wait) {
        const left=remainingWait(world.campaign,barge)/waitLimit(world.campaign);
        g.beginFill(INK).drawRect(x-15,y+6,30,6).endFill();
        g.beginFill(color).drawRect(x-14,y+7,28*left,4).endFill();
      }
    }
    if (scene) for (let i=0;i<events.length && i<12;i++) {
      const event = events[i];
      if (event.type === 'kill') {
        number(event.x,event.y,'+'+event.bounty,GOLD,world.time);
        sound(RAIDERS[event.kind].way === 'water' ? 'sink' : 'down',event.kind);
      } else if(event.type==='shot'||event.type==='hit') sound(event.type,event.tower);
      else if(event.type==='ashore'||event.type==='leak') sound(event.type);
      else if(event.type==='gate' && event.open) sound('gate-open');
    }
    for(let i=numbers.length-1;i>=0;i--){
      const item=numbers[i], age=world.time-item.time;
      if(age>.72){item.node.visible=false;spare.push(item.node);numbers.splice(i,1);continue;}
      const pos=project(item.x,item.y,36);
      item.node.x=pos.x; item.node.y=pos.y-12-age*43; item.node.alpha=Math.min(1,(.72-age)*3);
    }
  }
  function show(world,events) {
    if (!active()) return;
    if (scene) {
      try {
        scene.render(world,{ dt:Math.max(0,world.time-last), screen:app.screen, reducedMotion:game.reducedMotion,
          selected:app.selected, events, onGong });
      } catch(error) { fallback(error); }
    } else flat.show(world, events);
    last = world.time;
    combat(world, events);
  }
  return {
    prepare, show, project, drawMarks,
    get scene() { return scene; },
    unproject: (x,y) => scene ? scene.unproject(x,y) : stageToField(layout,x,y),
    resize(next) { clearAtlas(); markKey = ''; layout = next; root.x = game.screen.x; root.y = game.screen.y; refreshScene(); },
    moved() { markKey = ''; draw(); },
    trace(value) { trace = value; draw(); },
    showLanding(boat, destination) {
      if (!scene) return flat.showLanding(boat,destination);
      landing = boat && [boat, destination]; draw();
    },
    showReach(plot, kind, level) {
      if (scene && (plot == null ? !reach : reach?.[0]===plot && reach[1]===kind && reach[2]===level)) return;
      reach = plot == null ? null : [plot,kind,level];
      if (scene) draw(); else flat.showReach(plot,kind,level);
    },
    clear() {
      clearAtlas(); flat.clear(); scene?.reset();
      for (const node of spare.splice(0)) game.remove(node);
      for (const item of numbers.splice(0)) game.remove(item.node);
      bars.graphics.clear();
      markKey = ''; reach = trace = landing = null; last = nextStrike = 0; refreshScene();
    },
    dispose() { clearAtlas(); disconnect?.(); scene?.dispose(); scene = null; }
  };
}
