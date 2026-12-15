// The full-length preview sits above the sheet on phones and to its left on desktop.
// A single native view owns the wardrobe and colour pages, including story visits.
import { fittingRibbon, line, dot, portraitLooks, portraitDye, portraitRack } from './wardrobe-portrait.mjs';
import { drawDrawer, mirrorTools, albumDrawer, compareDrawer } from './wardrobe-mirror.mjs';
import { studioDrawer } from './wardrobe-studio.mjs';
import { signature, setFinish } from '../art/avatar-finishes.mjs';
import { saveLook, starLook, loadLook } from '../lookbook.mjs';
import { fittingFrame, fittingDensity } from '../engine/fitting-frame.mjs';
import { THEME, SERIF } from '../engine/ui.mjs';
import { rrect, hsl, shade } from '../art/draw.mjs';
import { drawGarmentIcon, GARMENTS } from '../art/garments.mjs';
import { drawMannequin } from '../art/figure.mjs';
import { HEROINES } from '../data/cast.mjs';
import { CLOTHES, SLOTS, STYLES, HAIRSTYLES, DYES, HAIR_DYES } from '../data/items.mjs';
import * as sim from '../sim.mjs';

const PAGE_SIZE = 8;
const FIT_X = 238;
const PRESETS = [
  ['uniform', ['常服', 'Usual'], 0],
  ['casual', ['日常', 'Casual'], sim.DRESS_AFFECTION],
  ['date', ['約會', 'Date'], 60],
];

function colourAt(x, y) {
  return hsl(x * 360, 0.72 - y * 0.12, 0.82 - y * 0.54);
}

export function openWardrobe(game, who, options = {}) {
  const { ui, world, L, state: s } = game;
  const hero = who === 'hero', actor = hero ? s.hero : s.girls[who];
  const slots = hero ? ['top','bottom','outer','shoes','legs','acc','hair'] : ['top','bottom','dress','outer','shoes','legs','acc'];
  const name = hero ? L(['我的衣櫥', 'My closet']) : L(HEROINES[who].name);
  const palette = hero ? THEME.violet : shade(HEROINES[who].color, -0.45);
  const wear = () => sim.wearOf(s, who);
  const worn = id => sim.pieces(wear()).find(piece => piece.id === id);
  const hair = () => tab === 'hair';
  const owns = id => hair() ? s.hero.hair.bangs === id : Boolean(worn(id));
  const title = id => L((hair() ? HAIRSTYLES : CLOTHES)[id].name);
  const items = () => hair() ? Object.keys(s.hero.hairs) : sim.closet(s, who).filter(id => CLOTHES[id]?.slot === tab);
  const channels = id => hair() || CLOTHES[id].singleDye ? 1 : 2;
  const presets = hero ? [] : Object.values(HEROINES[who].outfits).flatMap(sim.pieces);
  const colours = id => {
    if (hair()) return [s.hero.hair.color];
    const defaults = presets.find(piece => piece.id === id && piece.c)?.c;
    return GARMENTS[id].c.slice(0, channels(id)).map((fallback, i) =>
      worn(id)?.c?.[i] ?? actor.dyes?.[id]?.[i] ?? defaults?.[i] ?? fallback);
  };
  const currentItem = () => hair() ? s.hero.hair.bangs : sim.pieces(wear()).find(p => CLOTHES[p.id].slot === tab)?.id;
  let tab = slots.includes(options.tab) ? options.tab : 'top';
  let selected = currentItem(), anchor = 0, mode = 'rack', closed = false;
  const initial = game.spec(who, 'smile');
  let camera = 'full', comparing = false, album = false, pending = null, notice = '';
  let channel = 0, swatchStart = 0, original = [], marks = [];

  return new Promise(resolve => {
    const back = ui.background, keys = ui.keys;
    const panel = ui.panel({ layout: ({ w, h }) => ({ w, h }), title: name, res: 1.25, modal: Boolean(options.invited) });
    panel.solid = true;
    game.hideHud();
    // A tap in the fitting area must not advance the suspended conversation.
    ui.background = null;
    // An invited fitting is modal. Keep the preview area inert, so touching
    // the model cannot close it or advance the story. Esc goes through ui.keys.
    ui.keys = key => { if (key === 'Escape') dismiss(); };
    const redress = () => world.showActor(comparing ? initial : game.spec(who, 'smile'), { view: 'full', x: FIT_X, enter: false });
    const hidden = world.hideActor();
    let revision = 0;

    function zoom(id) {
      world.setWardrobeFocus(camera = id);
      refresh();
    }
    function leaveStudio() {
      if (camera === 'beauty') world.setWardrobeFocus(camera = 'full');
    }
    function openStudio() {
      if (!album && !comparing && mode === 'studio') return openRack();
      const restore = comparing;
      album = comparing = false;
      mode = 'studio';
      pending = null;
      world.setWardrobeFocus(camera = 'beauty');
      refresh(false, restore);
    }
    function applyFinish(next) {
      setFinish(actor, next);
      world.setWardrobeFocus(camera = 'beauty');
      refresh(true);
    }
    function compare() {
      comparing = !comparing;
      pending = null;
      refresh(false, true);
    }
    function toggleAlbum() {
      const returnToCurrent = comparing;
      if (!comparing) album = !album;
      else album = true;
      pending = null;
      notice = '';
      comparing = false;
      refresh(false, returnToCurrent);
    }
    function store(index, confirmed = false) {
      if (s.lookbook?.[who]?.slots[index] && !confirmed) {
        pending = index;
      } else if (saveLook(s, who, index)) {
        pending = null;
        notice = L(['已儲存搭配 ', 'Saved look ']) + '0' + (index + 1);
        game.save();
      } else notice = L(['請先穿好整套服裝', 'Complete this outfit first']);
      refresh();
    }
    function pin(index) {
      if (!starLook(s, who, index)) return;
      pending = null;
      notice = '';
      game.save();
      refresh();
    }
    function recall(index) {
      if (!loadLook(s, who, index, sim.closet(s, who))) {
        const returnToCurrent = comparing;
        comparing = false;
        album = true;
        pending = null;
        notice = L(['衣櫥還缺少這套的單品', 'Some pieces are unavailable']);
        return refresh(false, returnToCurrent);
      }
      album = comparing = false;
      pending = null;
      browse(wear().dress ? 'dress' : 'top', true);
    }
    function refresh(change = false, preview = false) {
      if (closed) return;
      if (change && options.invited) game.save();
      if (change || preview) {
        const token = ++revision;
        hidden.then(() => { if (!closed && token === revision) return redress(); }).catch(error => game.stage.fail(error));
      }
      panel.paint(paint);
    }
    function openRack() {
      leaveStudio();
      mode = 'rack';
      album = false;
      pending = null;
      if (comparing) compare();
      else refresh();
    }
    const frameFor = () => fittingFrame(game.stage.layout, fittingDensity(game.stage));
    function dismiss() {
      if (pending !== null) { pending = null; return refresh(); }
      if (comparing) return compare();
      if (album) return toggleAlbum();
      if (mode === 'studio' || mode === 'dye' || (mode === 'looks' && (game.stage.layout.portrait || frameFor().compact))) openRack();
      else close();
    }
    async function close() {
      if (closed) return;
      closed = true;
      world.setWardrobeFocus('full');
      panel.close();
      game.save();
      if (hero) await world.hideActor();
      else if (comparing) { comparing = false; await redress(); }
      ui.keys = keys;
      ui.background = back;
      resolve();
    }
    function browse(slot, change = false) {
      leaveStudio();
      tab = slot;
      selected = currentItem();
      anchor = Math.max(0, items().indexOf(selected));
      mode = 'rack';
      channel = 0;
      refresh(change);
    }
    function putOn(id) {
      if (hair()) s.hero.hair.bangs = id;
      else if (!owns(id) && !sim.toggleWear(s, who, id)) return;
      selected = id;
      anchor = items().indexOf(selected);
      channel = 0;
      refresh(true);
    }
    function removePiece() {
      if (!selected || !owns(selected) || !['outer','legs','acc'].includes(tab)) return;
      if (sim.toggleWear(s, who, selected)) browse(tab, true);
    }
    function mix() {
      if (!selected || !owns(selected)) return;
      if (mode === 'dye') {
        album = false;
        pending = null;
        return comparing ? compare() : refresh();
      }
      leaveStudio();
      original = colours(selected);
      marks = [];
      channel = 0;
      mode = 'dye';
      swatchStart = 0;
      album = false;
      pending = null;
      if (comparing) compare();
      else refresh();
    }
    function setColour(colour, point) {
      if (hair()) s.hero.hair.color = colour;
      else if (!sim.dye(s, who, selected, channel, colour)) return;
      marks[channel] = point;
      refresh(true);
    }
    function usePreset(id) {
      if (!sim.wearPreset(s, who, id)) return;
      const pieces = sim.pieces(wear());
      const slot = pieces.some(piece => CLOTHES[piece.id].slot === tab) ? tab : wear().dress ? 'dress' : 'top';
      browse(slot, true);
    }

    function icon(p, id, cx, y, size) {
      if (hair()) {
        p.image(game.face('hero', 'smile', { hair: { ...s.hero.hair, bangs: id } }), cx - size / 2, y, size, size, { r: 14 });
      } else {
        const g = p.g;
        g.save();
        g.translate(cx - size / 2, y);
        // Keep the original catalogue illustration when a custom dye is chosen.
        // Colour chips and the live fitting stage reflect the actual saved swatches.
        drawGarmentIcon(g, id, size, undefined, drawMannequin);
        g.restore();
      }
    }

    const walk = () => world.previewWardrobeWalk();
    const pose = world.previewWardrobePose && (() => world.previewWardrobePose('pose'));
    const greet = world.previewWardrobePose && (() => world.previewWardrobePose('greet'));

    function paint(p) {
      const layout = game.stage.layout, frame = frameFor();
      drawDrawer(p, frame, local => paintSheet(local, layout.portrait || frame.compact));
      mirrorTools(p, frame, { L, portrait: layout.portrait, focus: camera, zoom, comparing,
        compare, album: album && !comparing, toggleAlbum, openStudio,
        studio: mode === 'studio' && !album && !comparing, favourite: s.lookbook?.[who]?.star, recall });
    }

    function paintSheet(p, portrait = false) {
      // A landscape rack always shows its style summary and outfits.
      const page = comparing ? 'compare' : album ? 'album' : !portrait && mode === 'looks' ? 'rack' : mode;
      p.sheet(0, 0, p.panel.w, p.panel.h, { accent: palette });
      fittingRibbon(p, { L, name: comparing ? L(['試穿前', 'Before']) : name,
        charm: sim.outfitCharm(comparing ? initial.wear : wear()), portrait, mode: page, openRack,
        mix, canMix: selected && owns(selected), showLooks: () => {
          leaveStudio();
          mode = 'looks'; album = false; pending = null;
          if (comparing) compare();
          else refresh();
        }, close, walk, pose, greet });
      if (comparing) compareDrawer(p, { L, portrait, before: initial, after: game.spec(who, 'smile'), compare, palette });
      else if (album) albumDrawer(p, { L, portrait, row: s.lookbook?.[who], recall, store, pin, pending,
        cancel: () => { pending = null; refresh(); }, notice, palette, back: toggleAlbum });
      else if (page === 'studio') studioDrawer(p, { L, who, portrait, palette, finish: actor.finish, back: openRack,
        choose: (slot, value) => applyFinish({ ...actor.finish, [slot]: value }),
        suggest: () => {
          const [tone, stud] = signature[who];
          applyFinish({ tone, stud });
        },
      });
      else if (page === 'dye') paintDye(p, portrait);
      else if (page === 'looks') portraitLooks(p, { L, stats: sim.outfitStyles(wear()), palette, presets: PRESETS,
        apply: usePreset, aff: actor.aff, likes: hero ? null : HEROINES[who].likes.map(k => L(STYLES[k])).join(' · '), openRack });
      else paintCloset(p, portrait);
    }

    function paintCloset(p, portrait) {
      const list = items();
      const limit = portrait ? 3 : PAGE_SIZE;
      const pages = Math.max(1, Math.ceil(list.length / limit));
      const page = Math.min(pages - 1, Math.floor(anchor / limit));
      const visible = list.slice(page * limit, (page + 1) * limit);
      const turn = offset => {
        anchor = (page + pages + offset) % pages * limit;
        selected = list.slice(anchor, anchor + limit).find(owns);
        // When rotating back to the shorter rack, keep that accessory in view.
        if (selected) anchor = list.indexOf(selected);
        refresh();
      };
      const details = !selected ? '' : hair() ? L(['自由調整髮色', 'Choose a hair colour']) : [
        L(['魅力','Charm']) + ' +' + CLOTHES[selected].charm,
        ...Object.entries(CLOTHES[selected].styles).map(([k, n]) => L(STYLES[k]) + ' +' + n),
      ].join('  ·  ');
      const remove = ['outer', 'legs', 'acc'].includes(tab) && selected && owns(selected) ? removePiece : null;
      if (portrait) return portraitRack(p, { L, slots, tab, browse, palette, selected, visible, owns, page, pages, turn,
        edit: mix, remove, title, details, walk, pose, greet, hero, icon, colours, select: putOn });
      slots.forEach((slot, i) => {
        const label = L(SLOTS[slot]);
        p.segment(24 + i * 107, 90, 102, 50, label, tab === slot, () => browse(slot), {
          size: p.measure(label, 16, 700) > 93 ? 14 : 16,
        });
      });
      const compact = visible.length > 4;
      if (!visible.length) {
        p.well(24, 160, 744, 262);
        p.star(396, 225, 22, THEME.gold);
        p.text(L(['這裡還沒有衣服', 'Nothing in this section yet']), 396, 265,
          { family: SERIF, size: 23, weight: 750, align: 'center' });
        p.text(L(hero ? ['到商店街的花漾衣櫥看看吧。','Find more pieces at Bloom Boutique on the shopping street.']
          : ['送她一件新衣，或解鎖新的套裝。','Give her something to wear or unlock another outfit.']),
          396, 317, { size: 17, align: 'center', color: THEME.soft });
      }
      const columns = compact ? 4 : Math.max(2, visible.length);
      const step = 756 / columns, h = compact ? 126 : 262;
      visible.forEach((id, i) => {
        const w = step - 12;
        const x = 24 + i % columns * step, y = 160 + Math.floor(i / columns) * 136;
        const on = owns(id), picked = selected === id, tone = picked ? palette : on ? THEME.mint : THEME.faint;
        p.card(x, y, w, h, { r: 13, fill: picked ? '#fffdf7' : '#f6ece0', stroke: picked ? palette : THEME.line,
          lineW: picked ? 2.5 : 1, shadow: picked ? 0.13 : 0 });
        const size = compact ? 81 : Math.min(176, w - 22);
        icon(p, id, x + w / 2, y + (compact ? 6 : 22), size);
        if (on) p.chip(L(['穿著中', 'Worn']), x + 10, y + 9, { size: 13, color: tone, h: 23, padX: 8 });
        line(p, title(id), x + w / 2, y + h - (compact ? 33 : 57), w - 14,
          { size: compact ? 16 : 19, weight: 750, color: tone === THEME.faint ? THEME.ink : tone, align: 'center' });
        const swatches = colours(id);
        swatches.forEach((c, j) => {
          if (compact) dot(p.g, x + w - 15, y + 16 + 17 * j, 6, c);
          else dot(p.g, x + w / 2 + (j - (swatches.length - 1) / 2) * 21, y + h - 18, 7, c);
        });
        const label = on ? title(id) + ' · ' + L(['穿著中', 'Worn']) : title(id);
        p.hit(x, y, w, h, () => putOn(id), { label, selected: picked });
      });
      if (visible.length === 1) {
        p.text(L(['試穿小提醒', 'Fitting tip']), 440, 227, { size: 22, weight: 750, family: SERIF });
        p.text(L(hair() ? ['到商店街的髮廊換髮型，在這裡調整髮色。', 'Visit the Hair Studio for new cuts. Choose hair colours here.']
          : ['先穿上喜歡的款式，再切到染色。每件衣服都會記住你挑的顏色。','Try it on, then open Dye. Each piece remembers its own colours.']),
          440, 273, { size: 17, maxW: 302, lineH: 26, color: THEME.soft });
      }

      if (selected) {
        line(p, title(selected), 26, 442, 415, { size: 21, weight: 750, family: SERIF });
        line(p, details, 26, 476, 407, { size: 16, color: THEME.soft, weight: 550 });
        if (remove) {
          p.button(448, 444, 148, 50, L(['卸下這件','Remove piece']), removePiece, { size: 16 });
        }
      } else if (visible.length) {
        p.text(L(['選一件試穿，再替它配色。','Pick a piece to try on, then choose its colours.']), 26, 455, { size: 17, color: THEME.soft });
      }
      if (pages > 1) {
        p.button(608, 444, 52, 52, '‹', () => turn(-1), { accessibleName: L(['上一頁','Previous page']), size: 24 });
        p.text((page + 1) + ' / ' + pages, 688, 458, { align: 'center', size: 15 });
        p.button(716, 444, 52, 52, '›', () => turn(1), { accessibleName: L(['下一頁','Next page']), size: 24 });
      } else if (selected) {
        p.button(608, 444, 160, 50, L(['調整配色','Edit colours']), mix, { kind: 'dark', size: 16 });
      }
      paintSummary(p);
    }

    function paintSummary(p) {
      const stats = Object.entries(sim.outfitStyles(wear())).sort((a,b) => b[1] - a[1]);
      p.card(24, 511, 744, 85, { fill: '#efe2d2', shadow: 0, stroke: null });
      const twoRows = stats.length > 6, step = 716 / (twoRows ? 4 : Math.max(1, stats.length));
      stats.forEach(([key, n], i) => {
        const x = 39 + (twoRows ? i % 4 : i) * step;
        if (twoRows) {
          const y = 524 + Math.floor(i / 4) * 37;
          line(p, L(STYLES[key]), x, y, 67, { color: THEME.soft, size: 15, weight: 650 });
          p.bar(x + 68, y + 6, 59, 8, n, 10, { color: palette });
          p.text(String(n), x + 156, y, { size: 15, weight: 750, align: 'right', color: palette });
          return;
        }
        line(p, L(STYLES[key]), x, 529, step - 54, { color: THEME.soft, size: 16, weight: 650 });
        p.text(String(n), x + step - 26, 527, { size: 18, weight: 750, align: 'right', color: palette });
        p.bar(x, 562, step - 26, 9, n, 10, { color: palette });
      });
      if (hero) {
        p.heart(43, 639, 10);
        p.text(L(['搭配學姊喜歡的風格，聊天時更容易拉近距離。', 'Match her favourite style to grow closer when you talk.']),
          70, 626, { size: 18, color: THEME.soft });
      } else {
        p.text(L(['她偏愛','She likes']), 26, 613, { size: 15, color: THEME.soft });
        line(p, HEROINES[who].likes.map(style => L(STYLES[style])).join(' · '), 26, 639, 265,
          { size: 18, weight: 700, color: palette });
        PRESETS.forEach(([id, label, need], i) => {
          const locked = need > s.girls[who].aff;
          p.button(304 + i * 158, 609, 148, 58, L(label), () => usePreset(id), {
            size: 16, disabled: locked, sub: locked ? '♥ ' + need : undefined,
          });
        });
      }
    }

    function spectrum(p, x, y, w, h) {
      const g = p.g;
      g.save();
      g.clip(rrect(x, y, w, h, 12));
      // A slight overlap keeps neighbouring tints flush on fractional viewports.
      for (let dx = 0; dx < w; dx += 2) {
        const grad = g.createLinearGradient(0, y, 0, y + h);
        for (const t of [0, .25, .5, .75, 1]) grad.addColorStop(t, colourAt(dx / w, t));
        g.fillStyle = grad;
        g.fillRect(x + dx, y, 3, h);
      }
      // The ring tracks the actual sample, independently for main and trim.
      // Normalised coordinates survive rotating the phone while still mixing.
      const point = marks[channel];
      if (point) {
        g.beginPath();
        g.arc(x + point.u * w, y + point.v * h, 10, 0, Math.PI * 2);
        g.lineWidth = 5; g.strokeStyle = '#192345ba'; g.stroke();
        g.lineWidth = 2.5; g.strokeStyle = '#fffef7'; g.stroke();
      }
      g.restore();
      p.hit(x, y, w, h, (px, py) => {
        const u = px / w, v = py / h;
        setColour(colourAt(u, v), { u, v });
      }, { hover: false, label: L(['自訂顏色','Custom colour']) });
    }

    function paintDye(p, portrait) {
      const swatches = hair() ? HAIR_DYES : DYES;
      const coloursNow = colours(selected), current = coloursNow[channel];
      if (portrait) return portraitDye(p, {
        L, title: title(selected), icon: (p, cx, y, size) => icon(p, selected, cx, y, size),
        colours: coloursNow, channel, setChannel(i) { channel = i; refresh(); },
        swatches, start: swatchStart, next() { swatchStart = swatchStart ? 0 : 12; refresh(); },
        setColour, hair: hair(), undo: current === original[channel] ? null : () => setColour(original[channel]), dismiss, spectrum,
      });
      p.card(24, 96, 744, 170, { fill: '#f4e9da', shadow: 0 });
      icon(p, selected, 117, 106, 146);
      line(p, title(selected), 219, 118, 480, { size: 24, family: SERIF, weight: 750 });
      if (coloursNow.length > 1) {
        [['主色','Main'],['輔色','Trim']].forEach((label, i) => {
          const x = 219 + i * 150;
          p.segment(x, 177, 140, 60, L(label), i === channel, () => { channel = i; refresh(); }, { size: 18 });
        });
      } else {
        p.text(L(hair() ? ['髮色','Hair colour'] : ['單色款','Single colour']), 220, 190,
          { size: 18, color: THEME.soft });
      }
      dot(p.g, 585, 205, 26, current);
      p.text(current.toUpperCase(), 625, 193, { size: 18, weight: 700 });
      p.text(L(['常用顏色','Colour palette']), 24, 288, { size: 20, weight: 750 });
      const cols = Math.ceil(swatches.length / 2), step = 750 / cols;
      swatches.forEach((colour, i) => {
        const x = 24 + (i % cols) * step, y = 329 + Math.floor(i / cols) * 62;
        const on = current.toLowerCase() === colour.toLowerCase();
        p.card(x, y, step - 6, 54, { fill: colour, stroke: on ? THEME.ink : '#d6c8bd', shadow: 0, lineW: on ? 3 : 1 });
        if (on) {
          dot(p.g, x + (step - 6) / 2, y + 27, 9, '#fffdf9');
          dot(p.g, x + (step - 6) / 2, y + 27, 5, THEME.ink);
        }
        p.hit(x, y, step - 6, 54, () => setColour(colour), { label: L(['色票 ','Colour ']) + colour, selected: on });
      });
      p.text(L(['自訂顏色','Custom colour']), 24, 464, { size: 19, weight: 750 });
      p.text(L(['左右選色，上淺下深','Hue across, lighter at the top']), 766, 468,
        { size: 15, align: 'right', color: THEME.soft });
      spectrum(p, 24, 505, 744, 80);
      p.button(24, 610, 240, 54, L(['復原這個顏色','Undo colour']), () => setColour(original[channel]),
        { size: 16, disabled: current === original[channel] });
      p.button(541, 610, 227, 54, L(['回衣櫥繼續搭配','Back to wardrobe']), dismiss, { size: 17, kind: 'dark' });
    }

    // Pick the page containing the active item, including a borrowed outfit from an invitation.
    browse(tab, true);
  });
}
