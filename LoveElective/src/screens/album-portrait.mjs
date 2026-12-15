// A single bound page on narrow screens. The album, new-term choices and
// festival share the same paper, ribbon and native text and control layers.
import { THEME, SERIF } from '../engine/ui.mjs';
import { poly } from '../art/draw.mjs';
import { paintPhoneSky } from '../art/campus-art.mjs';
import { IVORY, GOLD, ROSE, FADED, glint, rule, seal, vignette, cameo, letter, pageTab } from '../art/album-page.mjs';
import { HEROINES, HEROINE_IDS } from '../data/cast.mjs';
import { ACHIEVEMENTS, PERKS } from '../data/memories.mjs';
import { MEMORY_SCENES } from '../memory-scenes.mjs';
import { drawKeepsake } from '../art/keepsakes.mjs';
import { KEEPSAKES } from '../story/keepsake-dates.mjs';
import { PLACES } from '../data/places.mjs';

export const bookLayout = ({ portrait, w, h }) => portrait ? { x: 0, y: 0, w, h } : undefined;
const heading = { family: SERIF, size: 20, weight: 700, color: IVORY };
const body = { size: 16, lineH: 21, color: FADED };
const leaf = { fill: '#141d3dda', stroke: '#ecc39a75', shadow: 0 };

export function bookCover(p, title, space = 0) {
  const { w, h } = p.panel, g = p.g;
  g.save();
  g.translate(w / 2, 0);
  g.scale(h / 720, h / 720);
  g.translate(-640, 0);
  paintPhoneSky(g);
  g.restore();
  const shade = g.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, '#0d1535e0');
  shade.addColorStop(.46, '#17183168');
  shade.addColorStop(1, '#10142bd6');
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#a84764';
  const ribbon = poly([[22, -2], [54, -2], [54, 56], [38, 46], [22, 56]]);
  g.fill(ribbon);
  g.strokeStyle = GOLD;
  g.stroke(ribbon);
  glint(g, 38, 25, 11, IVORY);
  glint(g, 46, 16, 3, ROSE);
  const size = Math.min(28, Math.floor(28 * (w - 87 - space) / p.measure(title, 28, 700, SERIF)));
  p.text(title, 68, 33 - size * .65, { ...heading, size });
}

// Keep the cursor in the open book, never in the save, across rotations.
function rows(p, L, items, { top, bottom, perPage, state, repaint, reserve = 0, key = 'index' }, draw) {
  const { w } = p.panel;
  const count = Math.ceil(items.length / perPage);
  const index = state[key] ?? 0;
  if (count > 1) {
    bottom -= 61;
    const turn = delta => { state[key] = index + delta; repaint(); };
    p.button(16, bottom + 4, 113, 54, L(['上一頁', 'Previous']), () => turn(-1), { kind: 'dark', size: 17, disabled: !index });
    p.text(`${index + 1} / ${count}`, w / 2, bottom + 18, { size: 18, align: 'center', color: GOLD });
    p.button(w - 129, bottom + 4, 113, 54, L(['下一頁', 'Next']), () => turn(1), { kind: 'dark', size: 17, disabled: index === count - 1 });
  }
  const step = Math.floor((bottom - reserve - top) / Math.min(perPage, items.length));
  const first = index * perPage;
  items.slice(first, first + perPage).forEach((item, i) => draw(item, top + i * step, step - 7, first + i));
}

export function portraitAlbum(p, game, view, collected, finish, repaint, tabs, endingName, endingCount) {
  const { w, h } = p.panel, { L, memories: m } = game;
  bookCover(p, L(['回憶冊', 'Memories']), 90);
  p.button(w - 98, 6, 83, 54, L(['關閉', 'Close']), () => finish(null), { kind: 'dark', size: 18 });
  const awards = Object.keys(m.achievements).length + ' / ' + ACHIEVEMENTS.length;
  p.text(L([`學期 ${m.terms}   ·   結局 ${endingCount}   ·   成就 ${awards}`,
    `Terms ${m.terms}   ·   Endings ${endingCount}   ·   Awards ${awards}`]),
  w / 2, 65, { ...body, align: 'center', color: GOLD });
  rule(p.g, 8, 92, w - 16);
  const tabW = (w - 18) / tabs.length;
  const names = L([['結局', '成就', '天賦', '回看', '紀念', '光影'], ['Endings', 'Awards', 'Perks', 'Replay', 'Gifts', 'Films']]);
  tabs.forEach(([key, title], i) => {
    const x = 9 + i * tabW, active = key === view.tab;
    p.g.save();
    p.g.translate(0, h - 108);
    pageTab(p.g, x, tabW - 2, active);
    p.g.restore();
    p.text(names[i], x + tabW / 2 - 1, h - 57, { size: game.lang==='en'?13:16, weight: 700, color: active ? GOLD : IVORY, align: 'center' });
    p.hit(x, h - 76, tabW - 2, 61, () => { if(key==='cinema')return finish(key); view.tab = key; repaint(); }, { label: L(title), selected: active });
  });
  const page = { top: 100, bottom: h - 85, state: view.pages, key: view.tab, repaint };
  if (view.tab === 'endings') {
    rows(p, L, [...HEROINE_IDS, null], { ...page, perPage: 4 }, (id, y, rh) => {
      const known = !id || m.endings[id + ':love'] || m.endings[id + ':friend'];
      const name = id ? (known ? L(HEROINES[id].name) : '？？？') : L(['獨自', 'Alone']);
      p.card(14, y, w - 28, rh, leaf);
      const pw = Math.min(135, w - 313);
      const ph = Math.min(rh - 14, pw * 1.3);
      vignette(p.g, id ?? 'hero', 21, y + (rh - ph) / 2, pw, ph, id ? HEROINES[id].color : THEME.violet, known);
      const left = pw + 34, top = y + (rh - 93) / 2;
      p.text(name, left, top, heading);
      if (id && game.memoryScenes.read('future-'+id)) {
        p.text(L(['畢業後  ›','Replay  ›']),left,top+71,{...body,color:GOLD});
        p.hit(14,y,w-28,rh,()=>finish('future-'+id),{label:L(['畢業後 · ','Replay · '])+name});
      }
      (id ? ['love', 'friend'] : ['solo']).forEach((kind, i) => {
        const seen = m.endings[id ? id + ':' + kind : 'solo'];
        const line = top + 27 + i * 22;
        seal(p.g, left + 10, line + 10, 10, !!seen);
        p.text(L(endingName[kind]), left + 25, line, { ...body, color: seen ? GOLD : IVORY });
        p.text(seen ? L(['已見', 'Seen']) + ' ×' + seen : L(['尚未見到', 'Not seen']),
          w - 25, line, { ...body, align: 'right', color: seen ? ROSE : FADED });
      });
      if (id && !m.endings[id + ':love'])
        p.text(L(['交往或四章＋好感 88', 'Partners or 4 ch. + 88']), left, top + 71, { ...body, color: ROSE });
    });
  } else if (view.tab === 'achievements') {
    rows(p, L, ACHIEVEMENTS, { ...page, perPage: 5 }, (a, y, rh) => {
      const got = !!m.achievements[a.id];
      p.card(14, y, w - 28, rh, leaf);
      seal(p.g, 47, y + rh / 2, 22, got);
      const top = y + (rh - 69) / 2;
      p.text(L(a.name), 83, top, { ...heading, color: got ? GOLD : IVORY });
      p.text(L(a.desc), 83, top + 27, { ...body, maxW: w - 106, color: got ? IVORY : FADED });
    });
  } else if (view.tab === 'perks') {
    p.text(L(['新學期開始時，可以從已解鎖的天賦中選一項。', 'Bring one unlocked perk into the next term.']),
      w / 2, 102, { ...body, maxW: w - 36, align: 'center', color: IVORY });
    rows(p, L, PERKS, { ...page, top: 145, perPage: 3 }, (perk, y, rh) => {
      const open = !perk.needs || m.achievements[perk.needs];
      p.card(14, y, w - 28, rh, leaf);
      seal(p.g, 47, y + rh / 2, 22, open);
      const top = y + (rh - (open ? 66 : 94)) / 2;
      p.text(L(perk.name), 83, top, { ...heading, color: open ? GOLD : IVORY });
      p.text(L(perk.desc), 83, top + 28, { ...body, maxW: w - 106, color: open ? IVORY : FADED });
      if (!open) p.text(L(['解鎖條件', 'Unlocked by']) + ' · ' + L(ACHIEVEMENTS.find(a => a.id === perk.needs).name),
        83, top + 73, { ...body, color: ROSE });
    });
  } else if (view.tab === 'branches') {
    const snapshot = game.readQinggeBranch();
    p.text(L(['回看不會影響學期進度。快轉只會跳過已讀對白，遇到新對白或選項就會停下。',
      'Replays keep your term intact. Fast-forward stops at new lines and choices.']), 20, 101, { ...body, color: IVORY, maxW: w - 40 });
    const bookmark = h - 253;
    rows(p, L, MEMORY_SCENES, { ...page, top: 150, perPage: 2, reserve: 106 }, (scene, y, rh, i) => {
      const open = !!game.memoryScenes.read(scene.id);
      p.card(14, y, w - 28, rh, leaf);
      const ph = Math.min(rh - 16, 121);
      vignette(p.g, scene.girl, 22, y + (rh - ph) / 2, 91, ph, HEROINES[scene.girl].color, true, i === 1);
      const top = y + (rh - 113) / 2;
      p.text(L(scene.name), 125, top, { ...heading, size: 18 });
      p.text(L(scene.detail), 125, top + 26, { ...body, maxW: w - 149 });
      p.text(open ? L(['重溫劇情   ›', 'Replay   ›']) : L(['完成對應劇情後解鎖', 'Complete this story to unlock']),
        125, top + 86, { ...body, weight: 700, color: open ? GOLD : ROSE });
      if (open) p.hit(14, y, w - 28, rh, () => finish(scene.id), { label: L(scene.open) });
    });
    p.card(14, bookmark, w - 28, 99, { ...leaf, fill: '#532e51ec', stroke: GOLD });
    p.text(L(['星空祭籌備 · 預算會書籤', 'Star Festival · Budget bookmark']), 28, bookmark + 9, { ...heading, size: 18, color: GOLD });
    p.text(snapshot ? L([`第 ${snapshot.day} 天 · 換個回答，解鎖另一段尾聲。`, `Day ${snapshot.day} · Try another answer to unlock the other epilogue.`]) :
      L(['在圖書館開啟清歌第三章時，會自動儲存預算會前進度。', 'Start Qingge’s third chapter at the library to save a bookmark before the meeting.']),
    28, bookmark + 36, { ...body, maxW: w - 58, lineH: 20, color: IVORY });
    if (snapshot) {
      p.text('›', w - 39, bookmark + 3, { ...heading, size: 22, color: GOLD });
      p.hit(14, bookmark, w - 28, 99, () => finish('qingge-festival'), { label: L(['從預算會前回看', 'Review from the budget meeting']) });
    }
  } else if (view.tab === 'keepsakes') {
    portraitKeepsakes(p, L, view, collected, finish, repaint);
  }
}

function portraitKeepsakes(p, L, view, collected, finish, repaint) {
  const { w, h } = p.panel, g = p.g;
  const cell = (w - 24) / 4;
  HEROINE_IDS.forEach((id, i) => {
    const cx = w / 2 + ((i % 4) - (i >= 4 ? 1 : 1.5)) * cell;
    const y = 99 + Math.floor(i / 4) * 75;
    const pair = KEEPSAKES.filter(scene => scene.girl === id);
    const active = id === view.girl, name = L(HEROINES[id].name);
    if (active) p.card(cx - cell / 2 + 2, y, cell - 4, 72, { ...leaf, fill: '#803d68bd', stroke: GOLD });
    g.save();
    g.translate(cx, y + 26);
    g.scale(.5, .5);
    cameo(g, id, 0, 0, HEROINES[id].color, active);
    g.restore();
    pair.forEach(scene => glint(g, cx + (scene.side ? 32 : -32), y + 29, 6, collected.get(scene.id) ? GOLD : '#888fa8'));
    const seen = pair.filter(scene => collected.get(scene.id)).length;
    const visible = p.measure(name, 16, 600) > cell - 10 ? name.split(' ').at(-1) : name;
    p.text(visible, cx, y + 49, { size: 16, align: 'center', weight: 600, color: active ? GOLD : IVORY });
    p.hit(cx - cell / 2 + 2, y, cell - 4, 72, () => { view.girl = id; repaint(); },
      { label: name + ' · ' + seen + '/2', selected: active });
  });
  const count = [...collected.values()].filter(Boolean).length;
  p.text(L(['她寄來的紀念物', 'Keepsakes from her']) + '   ' + count + ' / ' + KEEPSAKES.length,
    w / 2, 256, { ...heading, align: 'center', color: GOLD });
  p.text(L(['同一學期赴約兩次。下個學期換個回答，再赴她指定的地點，便會有不同的故事。',
    'Two dates in one term. Next term, change your answer and meet her where she asks.']),
  22, 285, { ...body, maxW: w - 44, lineH: 20, color: IVORY });
  const step = Math.floor((h - 418) / 2);
  KEEPSAKES.filter(scene => scene.girl === view.girl).forEach(scene => {
    const y = 335 + scene.side * step, rh = step - 7;
    const diary = collected.get(scene.id)?.girls[view.girl].keepsake;
    p.card(14, y, w - 28, rh, { ...leaf, fill: diary ? '#4d2849e3' : leaf.fill, stroke: diary ? GOLD : leaf.stroke });
    const cy = y + rh / 2;
    if (diary) drawKeepsake(g, scene, 17, cy - 44, 88);
    else {
      g.save();
      g.translate(61, cy);
      g.scale(.57, .57);
      letter(g, 0, 0);
      g.restore();
    }
    const top = cy - 53;
    const headingText = diary ? L(scene.name) : L(['第一次約會，試著這樣回答', 'On the first date, try saying…']);
    p.text(headingText, 108, top, { ...heading, size: 17, color: diary ? GOLD : IVORY });
    const quote = L(diary ? scene.ink : scene.hint);
    // Keep the closing quote with its clause on narrow pages.
    const lines = p.measure(quote, 16) > w - 135 ? quote.replace(/([。，])(?=.{3})/u, '$1\n') : quote;
    p.text(lines, 108, top + 25, { ...body, maxW: w - 135, lineH: 19, color: IVORY });
    const detail = diary ? L([`第 ${diary.first.day} 天 → 第 ${diary.second.day} 天`, `Day ${diary.first.day} → Day ${diary.second.day}`]) :
      L(['下次赴約', 'Next date']) + ' · ' + L(PLACES[scene.spot].name);
    p.text(detail, 108, top + 86, { ...body, color: ROSE });
    if (diary) {
      p.text(L(['重溫兩次約會 ›', 'Replay both ›']), w - 26, top + 86, { ...body, align: 'right', weight: 700, color: GOLD });
      p.hit(14, y, w - 28, rh, () => finish(scene.id), { label: L(['重溫', 'Replay']) + ' · ' + L(scene.name) });
    }
  });
}

/** Keep all options readable even when ten perks have been earned. */
export function portraitPerks(p, L, open, state, done, repaint) {
  const { w, h } = p.panel;
  bookCover(p, L(['選一項開學天賦', 'Bring a perk into the new term']));
  p.text(L(['從前幾個學期裡學到的東西。', 'Something you learned in terms gone by.']),
    w / 2, 68, { ...body, align: 'center', color: GOLD });
  const perPage = 4;
  const capacity = Math.min(perPage, open.length);
  const top = open.length > perPage ? 108 : Math.max(110, (h - capacity * 124) / 2);
  const bottom = Math.min(h - 80, top + capacity * 124 + (open.length > perPage ? 61 : 0));
  rows(p, L, open, { top, bottom, perPage, state, repaint }, (perk, y, rh) => {
    p.card(16, y, w - 32, rh, { ...leaf, fill: '#442b4ee6', stroke: '#eed09dad' });
    const center = y + rh / 2;
    seal(p.g, 51, center, 22, true);
    p.text(L(perk.name), 87, center - 33, { ...heading, color: GOLD });
    p.text(L(perk.desc), 87, center - 4, { ...body, maxW: w - 117, color: IVORY });
    p.hit(16, y, w - 32, rh, () => done(perk.id), { label: L(perk.name) + ' · ' + L(perk.desc) });
  });
  p.button(16, h - 71, w - 32, 57, L(['不帶天賦', 'No perk']), () => done(null), { kind: 'dark', size: 18 });
}

export function portraitUnlocks(p, L, lines, state, done, repaint) {
  const { w, h } = p.panel;
  bookCover(p, L(['寫進回憶冊', 'Added to your memories']));
  rule(p.g, 18, 69, w - 36);
  const count = Math.min(lines.length, 7);
  const top = Math.max(86, (h - count * 95) / 2);
  rows(p, L, lines, { top, bottom: Math.min(h - 80, top + count * 95), perPage: 7, state, repaint }, ([mark, text], y, rh) => {
    p.card(16, y, w - 32, rh, leaf);
    p.text(mark, 37, y + rh / 2 - 14, { size: 21, color: mark === '♥' ? ROSE : GOLD });
    const center = p.measure(text, 17, 600) > w - 100 ? 21 : 11;
    p.text(text, 72, y + rh / 2 - center, { ...body, size: 17, weight: 600, color: IVORY, maxW: w - 100 });
  });
  p.button(16, h - 71, w - 32, 57, L(['好', 'OK']), done, { kind: 'primary', size: 18 });
}
