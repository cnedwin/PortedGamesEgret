// What is kept between terms: the album of endings, achievements and the
// perks they unlock, the perk picker at the start of a new term, and the
// card that shows what a finished term added.
import { bookLayout, portraitAlbum, portraitPerks, portraitUnlocks } from './album-portrait.mjs';
import { W } from '../engine/stage.mjs';
import { THEME, SERIF } from '../engine/ui.mjs';
import { poly, rrect } from '../art/draw.mjs';
import { IVORY, GOLD, ROSE, FADED, albumCover, pageTab, spread, glint, rule, seal, vignette, cameo, letter } from '../art/album-page.mjs';
import { HEROINES, HEROINE_IDS } from '../data/cast.mjs';
import { ACHIEVEMENTS, PERKS } from '../data/memories.mjs';
import { MEMORY_SCENES } from '../memory-scenes.mjs';
import { drawKeepsake } from '../art/keepsakes.mjs';
import { KEEPSAKES } from '../story/keepsake-dates.mjs';
import { PLACES } from '../data/places.mjs';
import * as sim from '../sim.mjs';

/** Every ending in album order: two for each senior, then the one for going alone. */
const ENDING_KEYS = [...HEROINE_IDS.flatMap(id => [`${id}:love`, `${id}:friend`]), 'solo'];
const ENDING_NAME = { love: ['戀愛結局', 'Love ending'], friend: ['未完待續', 'To be continued'], solo: ['獨自的星空', "A sky of one's own"] };
const achievementName = id => ACHIEVEMENTS.find(a => a.id === id)?.name;

/** How many endings have been seen, out of all of them. */
export const endingCount = m => `${ENDING_KEYS.filter(k => m.endings[k]).length} / ${ENDING_KEYS.length}`;

/** The album: endings, achievements and perks. Resolves when it is closed. */
export function openAlbum(game, tab = 'endings', girl = HEROINE_IDS[0]) {
  const { ui, stage, L } = game,
    m = game.memories;
  return new Promise(resolve => {
    const PW = W;
    const panel = ui.panel({ w: PW, h: 720, res: 1, modal: true, layout: bookLayout, title: L(['回憶冊', 'Memories']) });
    const view = { tab, girl, pages: {} };
    const collected = new Map(KEEPSAKES.map(scene => [scene.id, game.memoryScenes.read(scene.id)]));
    const finish = result => {
      panel.close();
      resolve(result);
    };
    const close = () => finish(null);
    panel.dismiss = close;
    const repaint = () => panel.paint(paint);

    const pages = {
      endings(p) {
        // Two endings share a portrait, but each keeps its own seen count.
        spread(p.g);
        [...HEROINE_IDS, null].forEach((id, i) => {
          const x = 70 + (i % 4) * 281 + (i % 4 >= 2 ? 17 : 0);
          const y = 142 + Math.floor(i / 4) * 264;
          const known = !id || m.endings[id + ':love'] || m.endings[id + ':friend'];
          const name = id ? (known ? L(HEROINES[id].name) : '？？？') : L(['獨自', 'Alone']);
          const color = id ? HEROINES[id].color : THEME.violet;
          vignette(p.g, id ?? 'hero', x, y, 260, 139, color, Boolean(known));
          p.text(name, x + 12, y + 104, { size: 22, family: SERIF, color: IVORY, weight: 700 });
          if (id && game.memoryScenes.read('future-'+id)) {
            p.button(x+123,y+83,132,50,L(['畢業後','Afterwards']),()=>finish('future-'+id),
              {kind:'dark',size:16,accessibleName:L(['畢業後 · ','Replay · '])+name});
          }
          const kinds = id ? ['love', 'friend'] : ['solo'];
          kinds.forEach((kind, j) => {
            const seen = m.endings[id ? id + ':' + kind : 'solo'];
            const row = y + 150 + j * 33;
            seal(p.g, x + 15, row + 13, 13, Boolean(seen));
            p.text(L(ENDING_NAME[kind]), x + 37, row, { size: 16, weight: 600, color: seen ? GOLD : IVORY });
            const count = seen ? `${L(['已見', 'Seen'])} ×${seen}` : L(['尚未見到', 'Not seen yet']);
            const stacked = p.measure(L(ENDING_NAME[kind]), 16, 600) + p.measure(count, 14) > 209;
            p.text(count, x + (stacked ? 37 : 256), row + (stacked ? 28 : 2),
              { align: stacked ? 'left' : 'right', size: 14, color: seen ? ROSE : FADED });
          });
          if (id && !m.endings[id + ':love']) {
            p.text(L(['交往或四章＋好感 88', 'Partners or 4 ch. + 88 affinity']),
              x + 38, y + 217, { size: 14, color: ROSE });
          }
        });
      },
      achievements(p) {
        spread(p.g);
        ACHIEVEMENTS.forEach((a, i) => {
          const x = 78 + (i % 2) * 586;
          const y = 141 + Math.floor(i / 2) * 58;
          const got = Boolean(m.achievements[a.id]);
          seal(p.g, x + 25, y + 25, 20, got);
          p.text(L(a.name), x + 62, y, { size: 19, family: SERIF, weight: 700, color: got ? GOLD : IVORY });
          p.text(L(a.desc), x + 62, y + 26, { size: 15, color: got ? IVORY : FADED, maxW: 480 });
          if (i < ACHIEVEMENTS.length - 2) rule(p.g, x, y + 53, 534, '#c7b1c846');
        });
      },
      perks(p) {
        spread(p.g, 166);
        p.text(L(['新學期開始時，可以從已解鎖的天賦中選一項。',
          'When a new term begins, you may bring one perk you have unlocked.']),
        PW / 2, 122, { size: 18, color: IVORY, align: 'center' });
        PERKS.forEach((perk, i) => {
          const x = 78 + (i % 2) * 586;
          const y = 189 + Math.floor(i / 2) * 96;
          const open = !perk.needs || m.achievements[perk.needs];
          seal(p.g, x + 35, y + 36, 27, open);
          p.text(L(perk.name), x + 84, y, { size: 23, family: SERIF, weight: 700, color: open ? GOLD : IVORY });
          p.text(L(perk.desc), x + 84, y + 32, { size: 17, color: open ? IVORY : FADED, maxW: 451 });
          if (!open) p.text(`${L(['解鎖條件', 'Unlocked by'])}: ${L(achievementName(perk.needs))}`,
            x + 84, y + 56, { size: 15, color: ROSE });
          if (i < PERKS.length - 2) rule(p.g, x, y + 84, 525);
        });
      },
      keepsakes(p) {
        const count = KEEPSAKES.filter(scene => collected.get(scene.id)).length;
        const g = p.g;
        p.text(L(['她寄來的紀念物', 'Keepsakes from her']) + '   ' + count + ' / ' + KEEPSAKES.length,
          70, 119, { color: GOLD, size: 23, weight: 700, family: SERIF });
        p.text(L(['同一學期赴約兩次。換個回答，下個學期就有不同的故事。',
          'Two dates in one term. Try a different answer next term to see the other story.']),
        PW - 70, 124, { align: 'right', size: 17, color: IVORY });
        HEROINE_IDS.forEach((id, index) => {
          const cx = 145 + index * 165;
          const friend = HEROINES[id], active = view.girl === id;
          const pair = KEEPSAKES.filter(scene => scene.girl === id);
          const seen = pair.filter(scene => collected.get(scene.id)).length;
          if (active) {
            g.fillStyle = '#803d68bd';
            g.fill(rrect(cx - 72, 165, 144, 148, 24));
          }
          cameo(g, id, cx, 214, friend.color, active);
          p.text(L(friend.name), cx, 259, { size: 19, weight: 700, family: SERIF, color: active ? GOLD : IVORY, align: 'center' });
          pair.forEach(({ side, id }) => glint(g, cx - 11 + side * 22, 297, 8,
            collected.get(id) ? GOLD : '#a8a3bb'));
          p.hit(cx - 72, 165, 144, 148, () => { view.girl = id; repaint(); },
            { label: L(friend.name) + ' · ' + seen + '/2', selected: active });
        });
        spread(g, 329);
        KEEPSAKES.filter(item => item.girl === view.girl).forEach(scene => {
          const x = 91 + scene.side * 590;
          const diary = collected.get(scene.id)?.girls[view.girl].keepsake;
          const unlocked = Boolean(diary);
          seal(g, x + 20, 382, 19, unlocked);
          p.text(unlocked ? L(['已收藏', 'Collected']) : L(['相約線索', 'A hint']),
            x + 55, 369, { color: unlocked ? GOLD : ROSE, size: 18, weight: 600 });
          p.text(unlocked ? L(['第 ' + diary.first.day + ' 天  →  第 ' + diary.second.day + ' 天',
            'Day ' + diary.first.day + '  →  Day ' + diary.second.day]) : L(PLACES[scene.spot].name),
          x + 506, 369, { size: 17, weight: 500, align: 'right', color: FADED });
          rule(g, x, 418, 508);
          const name = unlocked ? L(scene.name) : L(['第一次約會，試著這樣回答', 'On the first date, try saying…']);
          const nameSize = Math.min(24, Math.floor(24 * 344 / Math.max(1, p.measure(name, 24, 700, SERIF))));
          p.text(name, x + 4, 446, { size: nameSize, weight: 700, family: SERIF, color: IVORY });
          if (unlocked) drawKeepsake(g, scene, x + 351, 419, 156);
          else letter(g, x + 434, 501);
          const quote = L(unlocked ? scene.ink : scene.hint);
          // Keep short quotations and their closing punctuation together. Longer passages wrap at full size.
          const fit = Math.floor(20 * 350 / Math.max(1, p.measure(quote, 20)));
          p.text(quote, x + 4, 493, { size: fit < 17 ? 20 : Math.min(20, fit), lineH: 27,
            maxW: 354, weight: 500, color: unlocked ? GOLD : IVORY });
          if (unlocked) {
            p.button(x + 4, 586, 501, 60, L(['重溫兩次約會', 'Replay both dates']), () => finish(scene.id),
              { color: '#ac5271', kind: 'primary', size: 20, accessibleName: L(['重溫', 'Replay']) + ' · ' + L(scene.name) });
          } else {
            rule(g, x, 587, 512);
            p.text(L(['下次約會記得選她說的地點。', 'Meet her at the place she asks for next time.']),
              x + 4, 608, { size: 17, color: FADED, maxW: 506 });
          }
        });
      },
      branches(p) {
        const snapshot = game.readQinggeBranch();
        const g = p.g;
        p.text(L(['回看不會影響學期進度。快轉只會跳過已讀對白，看到新對白或選項就會停下。',
          'Replays are separate from your term. Fast-forward pauses for unread lines and choices.']),
        PW / 2, 124, { align: 'center', size: 18, color: IVORY });
        spread(g, 167, 542);
        MEMORY_SCENES.forEach((scene, index) => {
          const x = 80 + index % 2 * 592;
          const y = 191 + Math.floor(index / 2) * 174;
          const open = game.memoryScenes.read(scene.id);
          const color = HEROINES[scene.girl].color;
          vignette(g, scene.girl, x, y, 154, 149, color, true, index === 1);
          p.text(L(scene.name), x + 176, y + 6, { size: 26, weight: 700, family: SERIF, color: IVORY });
          p.text(L(scene.detail), x + 176, y + 49, { size: 16, color: FADED, maxW: 350 });
          if (open) {
            p.button(x + 176, y + 88, 346, 55, L(scene.open), () => finish(scene.id),
              { color: '#a34c70', kind: 'primary', size: 18 });
          } else {
            seal(g, x + 192, y + 113, 16, false);
            p.text(L(['完成對應劇情後解鎖', 'Complete this story to unlock']), x + 218, y + 101,
              { size: 17, color: ROSE, maxW: 298 });
          }
          if (index < 2) rule(g, x, y + 161, 522);
        });
        g.fillStyle = '#151c39ed';
        g.fill(rrect(51, 566, PW - 102, 108, 14));
        g.strokeStyle = '#c6a278bf';
        g.lineWidth = 1.2;
        g.stroke(rrect(51, 566, PW - 102, 108, 14));
        g.fillStyle = '#a74c6a';
        g.fill(poly([[84, 561], [119, 561], [119, 645], [101.5, 630], [84, 645]]));
        glint(g, 101, 594, 10);
        p.text(L(['星空祭籌備 · 預算會書籤', 'Star Festival · Budget meeting bookmark']),
          146, 584, { size: 23, color: GOLD, weight: 700, family: SERIF });
        if (snapshot) {
          p.text(L([`第 ${snapshot.day} 天的書籤。可以試另一種回答，解鎖對應尾聲。`,
            `Day ${snapshot.day}. Try a different answer to unlock the other epilogue.`]),
          146, 622, { size: 17, color: IVORY, maxW: 640 });
          p.button(818, 593, 371, 56, L(['從預算會前回看', 'Review from the budget meeting']), () => finish('qingge-festival'),
            { kind: 'primary', size: 18 });
        } else {
          p.text(L(['在圖書館開啟清歌第三章時，會自動儲存預算會前進度。',
            'Start Qingge’s third chapter at the library to bookmark the moment before the budget meeting.']),
          146, 622, { size: 17, color: IVORY, maxW: 1040 });
        }
      },
    };

    const tabs = [
      ['endings', ['結局', 'Endings']],
      ['achievements', ['成就', 'Achievements']],
      ['perks', ['開學天賦', 'Perks']],
      ['branches', ['名場面回看', 'Scene replays']],
      ['keepsakes', ['約會紀念', 'Keepsakes']],
      ['cinema', ['光影集', 'Films']],
    ];
    function paint(p) {
      if (stage.layout.portrait)
        return portraitAlbum(p, game, view, collected, finish, repaint, tabs, ENDING_NAME, endingCount(m));
      albumCover(p.g);
      p.text(L(['回憶冊', 'Memories']), 121, 20, { size: 35, weight: 700, color: IVORY, family: SERIF });
      const summary = [
        `${L(['已修完', 'Terms finished'])} ${m.terms}${L([' 個學期', ''])}`,
        `${L(['結局', 'Endings'])} ${endingCount(m)}`,
        `${L(['成就', 'Achievements'])} ${Object.keys(m.achievements).length} / ${ACHIEVEMENTS.length}`,
      ].join(' · ');
      const summarySize = Math.min(14, Math.floor(14 * 320 / p.measure(summary, 14)));
      p.text(summary, 121, 73, { size: summarySize, color: GOLD });
      // The cover extends to the stage edges. Keep a tap in the outer margin as a way to put it away.
      p.hit(0, 0, 44, 720, close, { hover: false });
      p.hit(PW - 44, 0, 44, 720, close, { hover: false });
      p.hit(44, 0, PW - 88, 22, close, { hover: false });
      p.hit(44, 694, PW - 88, 26, close, { hover: false });
      tabs.forEach(([id, label], i) => {
        const x = 454 + i * 109;
        const active = view.tab === id;
        const text = L(label);
        pageTab(p.g, x, 105, active);
        const size = Math.min(19, Math.floor(19 * 98 / Math.max(1, p.measure(text, 19, 600))));
        p.text(text, x + 52.5, 62 - size * .7, { size, weight: 600, align: 'center', color: active ? GOLD : IVORY });
        p.hit(x, 32, 105, 61, () => { if(id==='cinema')return finish(id); view.tab = id; repaint(); }, { label: text, selected: active });
      });
      p.button(1124, 34, 110, 56, L(['關閉', 'Close']), close, { kind: 'dark', size: 18 });
      pages[view.tab](p);
    }
    repaint();
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.25);
  });
}

/** Choose a perk for the new term. Resolves with its id, or null for none. Skipped when none are unlocked. */
export function pickPerk(game) {
  const { ui, stage, L } = game,
    open = sim.unlockedPerks(game.memories);
  if (!open.length) return Promise.resolve(null);
  return new Promise(resolve => {
    const cols = Math.min(3, open.length),
      rows = Math.ceil(open.length / 3),
      PW = 60 + cols * 330,
      PH = 200 + rows * 104;
    const panel = ui.panel({ x: (W - PW) / 2, y: Math.max(30, (720 - PH) / 2), w: PW, h: PH, res: 1.25, modal: true, layout: bookLayout });
    const done = id => {
      panel.close();
      resolve(id);
    };
    const state = {};
    panel.paint(function paint(p) {
      if (stage.layout.portrait) return portraitPerks(p, L, open, state, done, () => panel.paint(paint));
      p.sheet(0, 0, PW, PH - 8, { accent: THEME.violet });
      p.text(L(['選一項開學天賦', 'Bring a perk into the new term']), PW / 2, 24, { size: 26, weight: 800, align: 'center', family: SERIF });
      p.text(L(['從前幾個學期裡學到的東西。', 'Something you learned in terms gone by.']), PW / 2, 66, { size: 15, color: THEME.soft, align: 'center' });
      open.forEach((perk, i) => {
        const x = 30 + (i % 3) * 330,
          y = 104 + Math.floor(i / 3) * 104;
        p.button(x, y, 318, 92, L(perk.name), () => done(perk.id), { kind: 'primary', color: THEME.violet, sub: L(perk.desc), size: 19, r: 18 });
      });
      p.button(PW / 2 - 130, PH - 76, 260, 48, L(['不帶天賦', 'No perk']), () => done(null), { kind: 'dark', size: 16 });
    });
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.25);
  });
}

/** After the summary: what this term added to the memories. Skipped when nothing is new. */
export function showUnlocks(game, fresh) {
  const { ui, stage, L } = game;
  const lines = [
    ...fresh.endings.map(key => {
      const [girl, kind] = key.includes(':') ? key.split(':') : [null, 'solo'];
      return ['♥', `${L(['新結局', 'New ending'])}: ${girl ? L(HEROINES[girl].name) + ' · ' : ''}${L(ENDING_NAME[kind])}`, THEME.rose];
    }),
    ...fresh.achievements.map(id => ['★', `${L(['成就', 'Achievement'])}: ${L(achievementName(id))}`, THEME.gold]),
    ...fresh.perks.map(id => ['✦', `${L(['解鎖天賦', 'Perk unlocked'])}: ${L(PERKS.find(x => x.id === id).name)}`, THEME.violet]),
  ];
  if (!lines.length) return Promise.resolve();
  return new Promise(resolve => {
    const PW = 640,
      shown = lines.slice(0, 10),
      PH = 190 + shown.length * 40;
    const panel = ui.panel({ x: (W - PW) / 2, y: Math.max(30, (720 - PH) / 2), w: PW, h: PH, res: 1.25, modal: true, layout: bookLayout });
    const done = () => {
      panel.close();
      resolve();
    };
    panel.dismiss = done;
    const state = {};
    panel.paint(function paint(p) {
      if (stage.layout.portrait) return portraitUnlocks(p, L, lines, state, done, () => panel.paint(paint));
      p.sheet(0, 0, PW, PH - 8, { accent: THEME.gold });
      p.text(L(['寫進回憶冊', 'Added to your memories']), PW / 2, 24, { size: 26, weight: 800, align: 'center', family: SERIF });
      shown.forEach(([mark, text, color], i) => {
        p.text(mark, 50, 86 + i * 40, { size: 20, weight: 800, color });
        p.text(text, 84, 88 + i * 40, { size: 17, weight: 700, maxW: PW - 120 });
      });
      if (lines.length > shown.length)
        p.text(`… +${lines.length - shown.length}`, 84, 88 + shown.length * 40, { size: 15, color: THEME.soft });
      p.button(PW / 2 - 110, PH - 74, 220, 48, L(['好', 'OK']), done, { kind: 'primary', size: 18 });
    });
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.3);
    game.audio.play('heart');
  });
}
