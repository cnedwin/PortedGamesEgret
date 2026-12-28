import { tacticalFocus } from './board-viewport.mjs';
import { Bitmap, Sprite, createAssetRef, createAssetType, createSharedMaterial2D, createTexture, isTexture } from '@egret/engine';
import { combatArtGroup, combatPoseId, createCombatArt, impactArtId } from './jyx2/effects/combat-art.mjs';
import { createCombatCues } from './jyx2/effects/dream-cues.mjs';
import { loadActorArt } from './jyx2/actors/actor-art.mjs';
import { arrangeGauges, createProjectedGrid } from './projected-grid.mjs';
import { createFloatingLabels } from './jyx2/ui/native/fixed-labels.mjs';

const smap = 'smap';
const groupFor = role => role.fightGroup ?? `fight/fight${String(role.headId).padStart(3, '0')}`;
const effectGroup = id => `eft/eft${String(id).padStart(3, '0')}`;
const tileId = raw => Math.trunc(raw / 2);
const artKey = (group, id) => `battle:${group}:${id}`;
const battleTexture = createAssetType('kys-battle-texture', isTexture);
const actorGroup = 'jyx2-actor';
const artworkProviders = new WeakMap();
const bloodGroups = ['eft/bld000', 'eft/bld001', 'eft/bld002', 'eft/bld003', 'eft/bld004'];

function motion(role, tick) {
  if (role.dead) return ['defeat', (tick - (role.defeatFrame ?? tick)) * 27];
  const hitAge = tick - (role.hitFrame ?? -Infinity);
  if (role.action === 'stagger' || hitAge < 13) return ['hit', Number.isFinite(hitAge) ? hitAge * 42 : 0];
  if (role.action === 'guard') return ['guard', role.opCount * 38];
  if (role.action === 'attack') return ['attack', role.actFrame * 32];
  if (role.action === 'dodge') return ['dodge', role.actFrame * 95];
  if (role.action === 'walk') return ['walk', role.walkFrames * (1000 / 60)];
  return ['idle', tick * (1000 / 60)];
}

export async function createBattleView({ engine, browser, worldParent = engine.stage, overlayParent = engine.stage,
  spec, width, height, scale, loadArt, bakeGround, json, itemEffectIds, textPressure,
  visualStyle, arena }) {
  const project = (x, y) => [(x - y) * 18 * scale, (x + y) * 9 * scale];
  const floor = [];
  const buildings = [];
  for (let index = 0; !arena && index < spec.width * spec.height; index++) {
    const x = index % spec.width;
    const y = Math.floor(index / spec.width);
    const [px, py] = project(x, y);
    const earth = tileId(spec.layers.earth[index]);
    const building = tileId(spec.layers.building[index]);
    if (earth > 0) floor.push({ key: `g${index}`, group: smap, id: earth, px, py, depth: py });
    if (building > 0) buildings.push({ key: `b${index}`, group: smap, id: building, px, py, depth: py });
  }
  const roles = [...spec.team, ...spec.enemy];
  const usedMagics = [1, ...roles.flatMap(role => (role.learnedMagics ?? []).map(magic => magic.id))];
  const effects = new Set(usedMagics.map(id => spec.magics[id]?.effectId).filter(id => Number.isInteger(id) && id >= 0));
  const spriteRoles = arena ? roles.filter(role => !arena.hasRole(role.id)) : roles;
  const actorsPromise = visualStyle === 'jyx2' ? loadActorArt(spriteRoles.map(role => role.id), scale) : undefined;
  for (const id of itemEffectIds) if (id >= 0) effects.add(id);
  const names = [...new Set([...spriteRoles.map(groupFor), ...[...effects].map(effectGroup), ...bloodGroups])];
  const tiles = new Set(arena ? [] : await json('/api/art/smap'));
  const terrain = [...new Set([...floor, ...buildings].map(item => item.id))].filter(id => tiles.has(id));
  const groups = await Promise.all(names.map(async name => [name, (await json(`/api/art/${name}`)).sort((a, b) => a - b)]));
  groups.push([smap, terrain], ['title', [203, 205]], ['title-red', [203]]);
  const available = new Map(groups);
  const art = new Map((await Promise.all(groups.map(async ([group, ids]) =>
    [...await loadArt(group === 'title-red' ? 'title' : group, ids, group === 'title-red', group.includes('/') ? 256 : 1024)]
      .map(([id, texture]) => [artKey(group, id), texture]),
  ))).flat());
  const actors = await actorsPromise;
  if (actors) for (const [id, texture] of actors.textures) art.set(artKey(actorGroup, id), texture);
  const combatArt = visualStyle === 'jyx2' ? createCombatArt(usedMagics, arena ? 2 : 1, !arena) : new Map();
  for (const [id, texture] of combatArt) art.set(artKey(combatArtGroup, id), texture);
  const combatCues = createCombatCues(combatArt, spec.magics);
  const motionPreference = combatArt.size ? globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;
  const inkMaterial = combatArt.size && !arena ? createSharedMaterial2D({ filter: 'linear' }) : undefined;
  const glowMaterial = combatArt.size && !arena ? createSharedMaterial2D({ blend: 'add-accumulate', filter: 'linear' }) : undefined;
  arena?.setSpriteArt(art);
  // Keep a wide view for crowds. A small skirmish needs enough room to read
  // the leading foot and the two hands before committing to the next tile.
  const encounterZoom = arena ? roles.length >= 13 ? .91 : roles.length >= 9 ? .98 : roles.length >= 7 ? 1.13 : roles.length > 3 ? 1.43 : 1.76 : 1;
  const groundArt = new Map(terrain.map(id => [id, art.get(artKey(smap, id))]));
  const groundGroup = `field${spec.battlefieldId}`;
  let groundIndex = 0;
  const floorOrder = bakeGround(floor.sort((a, b) => a.depth - b.depth || a.px - b.px), groundArt, () => --groundIndex)
    .map(item => ({ ...item, group: groundGroup, key: `floor${item.id}` }));
  for (const item of floorOrder) art.set(artKey(groundGroup, item.id), groundArt.get(item.id));

  const scope = engine.createScope();
  try {
    let provider = artworkProviders.get(engine);
    if (!provider) {
      provider = {
        async load(ref) {
          const { image, region } = this.art.get(ref.id);
          return createTexture(image, region);
        },
        dispose(texture) { texture.dispose(); },
      };
      engine.assets.register(battleTexture, provider);
      artworkProviders.set(engine, provider);
    }
    provider.art = art;
    const keys = [...art.keys()].filter(key => !arena || /^battle:title(?:-red)?:/.test(key));
    const leases = new Map();
    for (let offset = 0; offset < keys.length; offset += 128) {
      const batch = keys.slice(offset, offset + 128);
      const group = engine.createAssetGroup(scope, batch.map(key => createAssetRef(battleTexture, key)));
      const values = await group.ready;
      batch.forEach((key, index) => leases.set(key, values[index]));
    }

    // Warm the first hit and its flash during battle setup, once per
    // atlas page. The 3D arena owns its own combat sprites. A false
    // result leaves ordinary first-use upload in place on a busy host.
    if (browser?.prepareTextures) {
      const pages = new Map();
      const include = key => {
        const lease = leases.get(key);
        if (lease) pages.set(lease.value.imageData, lease);
      };
      include(artKey('title', 203));
      include(artKey('title-red', 203));
      include(artKey('title', 205));
      if (!arena) for (const id of combatArt.keys()) include(artKey(combatArtGroup, id));
      if (pages.size) await browser.prepareTextures([...pages.values()]);
    }

    const root = worldParent.addChild(scope.use(new Sprite()));
    const ground = root.addChild(scope.use(new Sprite()));
    const objects = root.addChild(scope.use(new Sprite()));
    const gauges = root.addChild(scope.use(new Sprite()));
    const overlays = overlayParent.addChild(scope.use(new Sprite()));
    const gridSprite = overlays.addChild(scope.use(new Sprite()));
    gridSprite.touchEnabled = false;
    const grid = createProjectedGrid(gridSprite.graphics, { width, height, project, root, scale, groundSeals: arena?.groundSeals });
    const flash = overlays.addChild(scope.use(new Bitmap(leases.get(artKey('title', 203)))));
    flash.visible = false;
    // Prepare one fixed signed-digit page in the existing battle loading phase.
    // Arbitrary words and an unavailable glyph page retain native atlas labels.
    const numberLabels = await createFloatingLabels({ engine, browser, scope, parent: overlays, textPressure,
      onError: error => console.warn('Battle presentation label unavailable', error), });
    const groundNodes = new Map();
    const objectNodes = new Map();
    const gaugeNodes = new Map();

    function put(container, nodes, items) {
      const next = [];
      for (const item of items) {
        const key = artKey(item.group, item.id);
        const texture = art.get(key);
        if (!texture) continue;
        const { dx, dy, region } = texture;
        const artScale = texture.scale ?? 1;
        const cue = item.dream;
        const radius = cue ? Math.hypot(dx * cue.sx, dy * cue.sy) * scale : 0;
        const x = Math.round(item.px - (radius || dx)), y = Math.round(item.py - (radius || dy)), zoom = root.scaleX;
        if (x * zoom + root.x >= width || y * zoom + root.y >= height
          || (x + (2 * radius || region.width * artScale)) * zoom + root.x <= 0
          || (y + (2 * radius || region.height * artScale)) * zoom + root.y <= 0) continue;
        const lease = leases.get(key);
        let node = nodes.get(item.key);
        if (!node) {
          node = scope.use(new Bitmap(lease));
          if (cue) node.sharedMaterial = cue.key === 'wake' ? glowMaterial : inkMaterial;
          nodes.set(item.key, node);
        } else if (node.textureLease !== lease) node.textureLease = lease;
        node.anchorOffsetX = item.rotation || cue ? region.width / 2 : 0;
        node.anchorOffsetY = item.rotation || cue ? region.height / 2 : 0;
        node.x = cue ? item.px : x + node.anchorOffsetX * artScale;
        node.y = cue ? item.py : y + node.anchorOffsetY * artScale;
        node.scaleX = cue ? artScale * scale * cue.sx : artScale;
        node.scaleY = cue ? artScale * scale * cue.sy * (Math.cos(cue.angle * Math.PI / 180) < 0 ? -1 : 1) : artScale;
        node.rotation = item.rotation ?? 0;
        node.alpha = item.alpha ?? 1;
        next.push(node);
      }
      const keep = new Set(next);
      for (let index = container.numChildren - 1; index >= 0; index--) {
        const node = container.getChildAt(index);
        if (!keep.has(node)) container.removeChild(node);
      }
      next.forEach((node, index) => {
        if (node.parent !== container) container.addChild(node);
        if (container.getChildAt(index) !== node) container.setChildIndex(node, index);
      });
    }

    function drawGauge({role, index, x, y, span, emphasized}) {
      let gauge = gaugeNodes.get(index);
      if (!gauge) {
        gauge = { node: gauges.addChild(scope.use(new Sprite())) };
        gaugeNodes.set(index, gauge);
      }
      gauge.node.visible = role.hp > 0;
      gauge.node.alpha = emphasized ? 1 : .89;
      gauge.node.x = Math.round(x - span / 2);
      gauge.node.y = Math.round(y);
      const hp = Math.max(0, Math.min(span, Math.ceil(span * role.hp / role.maxHp)));
      const posture = emphasized ? Math.max(0, Math.min(span, Math.ceil(span * role.posture / role.maxPosture))) : 0;
      if (gauge.hp === hp && gauge.posture === posture && gauge.span === span) return;
      Object.assign(gauge, { hp, posture, span });
      const g = gauge.node.graphics;
      g.clear();
      const thickness = emphasized ? 3 : 2;
      g.beginFill(0x171f1e, .90).drawRect(-1, -1, span + 2, thickness + (posture ? 4 : 2)).endFill();
      if (hp) {
        g.beginFill(role.side === 0 ? 0x4dc6ac : 0xc45642).drawRect(0, 0, hp, thickness).endFill();
        g.beginFill(role.side === 0 ? 0xa3efd0 : 0xffb085).drawRect(0, 0, hp, .7).endFill();
      }
      if (posture) g.beginFill(0xf1c065).drawRect(0, thickness + 1, posture, 1).endFill();
    }

    function drawNumbers(texts, zoom) {
      numberLabels.update(texts, entry => {
        const [px, py] = project(entry.x, entry.y);
        return [Math.round(root.x + px * zoom), Math.round(root.y + py * zoom)];
      });
    }

    function tileAt(px, py) {
      const x = (px - root.x) / (18 * scale * root.scaleX);
      const y = (py - root.y) / (9 * scale * root.scaleY);
      return { x: Math.round((y + x) / 2), y: Math.round((y - x) / 2) };
    }

    function opponentAt(px, py, state) {
      let best, score = Infinity;
      for (const role of state.roles) {
        if (role.dead || role.hp <= 0 || role.side === state.turn?.side) continue;
        const [x, y] = project(role.x, role.y);
        const dx = (px - root.x) / root.scaleX - x;
        const dy = (py - root.y) / root.scaleY - y + (role.z ?? 0);
        if (Math.abs(dx) > 10 * scale || dy > 6 * scale || dy < -48 * scale) continue;
        const d = dx * dx + ((dy + 17 * scale) * .46) ** 2;
        if (d < score) { score = d; best = role; }
      }
      return best;
    }

    function draw(state, cursor, preview) {
      const { focus, closeUp, shakeX, shakeY, swordLight, swordLightColor, texts, blood } = state.presentation;
      const lens = arena?.lens ?? { x:0, y:0, width, height };
      const framing = arena ? tacticalFocus(state, project, width, height, lens, encounterZoom) : undefined;
      const zoom = state.presentation.zoom * (closeUp ? 1 : framing?.zoom ?? encounterZoom);
      const [cameraX, cameraY] = framing ? [framing.x, framing.y] : project(focus.x, focus.y);
      root.scaleX = root.scaleY = zoom;
      root.x = Math.round(width / 2 + (shakeX - cameraX) * zoom);
      root.y = Math.round(height / 2 + (shakeY - cameraY + (closeUp ? 20 * scale : 0)) * zoom);
      if (cursor && state.selection) {
        const [px, py] = project(cursor.x, cursor.y);
        const x = root.x + px * zoom, y = root.y + py * zoom;
        root.x += Math.min(lens.x + lens.width * .82, Math.max(lens.x + lens.width * .18, x)) - x;
        root.y += Math.min(lens.y + lens.height * .79, Math.max(lens.y + lens.height * .21, y)) - y;
      }
      put(ground, groundNodes, floorOrder);
      const sorted = [...buildings];
      const frames = [];
      function paint(item, position) {
        if (arena) {
          frames.push({ key: item.key, art: artKey(item.group, item.id), alpha: item.alpha ?? 1,
            rotation: item.rotation, ...position });
        } else sorted.push(item);
      }
      for (const [index, gauge] of gaugeNodes) if (index >= state.roles.length) gauge.node.visible = false;
      const bars = [];
      const dense = state.roles.filter(role => !role.dead).length >= 8;
      for (const [index, role] of state.roles.entries()) {
        const [px, py] = project(role.x, role.y);
        const height = role.z ?? 0;
        if (!arena?.hasRole(role.id)) {
          const [clip, elapsed] = motion(role, state.frame);
          const renderedActor = actors?.frame(role.id, clip, role.facing, elapsed);
          const group = renderedActor === undefined ? groupFor(role) : actorGroup;
          const ids = available.get(group);
          const id = renderedActor ?? (art.has(artKey(group, role.picture)) ? role.picture : ids?.[0]);
          paint({ key: `r${index}`, group, id, px: px + role.shakeX, py: py - height, depth: py, alpha: role.alpha,
            rotation: renderedActor === undefined ? role.rotation : 0 }, { x: role.x, y: role.y, z: height, shakeX: role.shakeX });
        }
        if (role.breathless && role.hp > 0) sorted.push({ key: `stagger${index}`, group: 'title', id: 205,
          px: px - 5, py: py - height - 36 * scale, depth: py + 1, rotation: role.cooldown });
        const emphasized = !dense || role === state.turn || (preview?.targets ? preview.targets.includes(role) : role === state.target);
        if (role.hp > 0) bars.push({role, index, emphasized, span: emphasized ? 26 : 18,
          x: px, y: py - height - (arena ? 63 : 55)});
        else if (gaugeNodes.has(index)) gaugeNodes.get(index).node.visible = false;
      }
      for (const bar of arrangeGauges(bars, !!arena)) drawGauge(bar);
      function originalEffect(effect, index, alpha) {
        const group = effectGroup(effect.effectId);
        const ids = available.get(group);
        const [px, py] = project(effect.x, effect.y);
        if (ids?.length) paint({ key: `f${index}`, group, id: ids[effect.frame % ids.length],
          px, py: py - (effect.z ?? 0), depth: py, alpha },
          { x: effect.x, y: effect.y, z: effect.z, effect: true });
      }
      function gesture(cue) {
        const { key, x, y, magicId, phase, alpha, angle } = cue;
        const id = arena ? (phase === 'hit' ? impactArtId(magicId) : magicId) : combatPoseId(cue);
        const [px, py] = project(x, y);
        const z = cue.z + (phase === 'gather' ? 21 : 17) * scale;
        paint({ key, group: combatArtGroup, id, px, py: py - z, depth: py + (phase === 'hit' ? 1.1 : .1),
          alpha, rotation: angle, dream: cue }, { x, y, z, effect: true, dream: cue });
      }
      const reduced = Boolean(motionPreference?.matches);
      combatCues(state, reduced, gesture, originalEffect);
      // Reuse slots by simultaneous splashes, not the battle's ever-growing
      // event counter. Keep the original sheets behind the new contact.
      for (const [index, entry] of blood.entries()) {
        if (reduced) break;
        const [px, py] = project(entry.x, entry.y);
        const id = available.get(entry.group)?.[entry.frame];
        const alpha = entry.alpha * (combatArt.has(state.effects[0]?.magicId) ? .54 : 1);
        if (id !== undefined) paint({ key: `blood${index}`, group: entry.group, id, px, py: py - entry.z, depth: py + 1, alpha },
          { x: entry.x, y: entry.y, z: entry.z, effect: true });
      }
      // The arena draws an extra expanding ground ring from impacts.
      // Suppress that pass only, leaving the model and contact cues intact.
      const hideRings = arena && reduced && state.presentation.impacts.length;
      arena?.draw(hideRings ? { ...state, presentation: { ...state.presentation, impacts: [] } } : state,
        root.x, root.y, zoom, frames);
      sorted.sort((a, b) => a.depth - b.depth || a.px - b.px);
      put(objects, objectNodes, sorted);
      flash.visible = swordLight > 0;
      if (flash.visible) {
        const group = swordLightColor === 0xffffff ? 'title' : 'title-red';
        const lease = leases.get(artKey(group, 203));
        if (flash.textureLease !== lease) flash.textureLease = lease;
        flash.scaleX = flash.scaleY = width * swordLight / (20 * flash.naturalWidth);
        flash.x = width / 2 - flash.naturalWidth * flash.scaleX / 2;
        flash.y = height / 2 - flash.naturalHeight * flash.scaleY / 2 - 40;
      }
      drawNumbers(texts, zoom);
      grid.draw(state, cursor, preview, lens);
    }

    return { draw, tileAt, opponentAt, getNumberLabelStats: () => numberLabels.getStats(), close() { scope.dispose(); art.clear(); combatArt.clear(); } };
  } catch (error) {
    scope.dispose();
    art.clear();
    combatArt.clear();
    throw error;
  }
}
