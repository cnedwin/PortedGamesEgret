import { diary, direction, homes } from '../partners.mjs';
import { togetherFinale } from './affinity.mjs';
import { togetherCount } from '../life.mjs';
import { finishTerm } from '../term-receipt.mjs';
import { futureScript } from '../story/future.mjs';
// The last night of term: choose whom to tell, play the ending, and show a
// summary of the thirty days.
import { bookCover, bookLayout } from './album-portrait.mjs';
import { IVORY, ROSE, GOLD, FADED, rule, cameo } from '../art/album-page.mjs';
import { W } from '../engine/stage.mjs';
import { THEME, SERIF } from '../engine/ui.mjs';
import { HEROINES, HEROINE_IDS, LEVELS, STATS } from '../data/cast.mjs';
import { FINALE_INTRO, ENDINGS, ENDING_SOLO } from '../story/scenes.mjs';
import { qinggeFestivalEpilogue, qinggeFestivalRoute } from '../story/qingge-festival.mjs';
import * as sim from '../sim.mjs';
import { playScript } from './story.mjs';
import { showUnlocks } from './memories.mjs';
import { keepsakeEpilogue } from '../story/keepsake-dates.mjs';

export async function finale(game) {
  if (game.quit || !game.state?.finale) return;
  const s = game.state;
  game.hideHud();
  const intro = playScript(game, FINALE_INTRO, { light: 'night' });
  await game.fadeIn();
  await intro;
  const girl = s.partner ?? await chooseSomeone(game);
  const required = [];
  let result = 'solo';
  if (girl) {
    result = s.partner ? 'love' : sim.confess(s, girl);
    const ending = [...(s.partner?togetherFinale(s,girl):ENDINGS[girl][result]), ...keepsakeEpilogue(s, girl, result)];
    await playScript(game, ending, { girl, light: 'night', keepActor: true });
    if (girl === 'qingge') {
      const epilogue = qinggeFestivalEpilogue(s);
      if (epilogue.length) {
        const id = `qingge-${qinggeFestivalRoute(s)}`;
        const seen = await playScript(game, epilogue, {
          girl, light: 'night', keepActor: true, reader: game.memoryScenes.track(id),
        });
        if (seen.completed) required.push(id);
      }
    }
    if (result === 'love') {
      const key = 'future-' + girl;
      const seen = await playScript(game, futureScript(s,girl), {
        girl, occasion:'future', prefetchOpeningVoice:true, reader:game.memoryScenes.track(key),
      });
      if (seen.completed) required.push(key, 'highlight-'+girl+'-6', 'highlight-'+girl+'-7');
      game.audio.setMusic('campus');
    }
  } else {
    await playScript(game, ENDING_SOLO, { light: 'night' });
  }
  await summary(game, girl, result);
  // The term goes into the memories: endings, achievements and the perks they unlock.
  const fresh = finishTerm(game, girl, result, required);
  await game.world.hideActor();
  if (fresh) await showUnlocks(game, fresh);
  else game.toast(game.L(['回憶冊未能寫入，學期存檔已保留。','Album unavailable. The term save has been kept.']),'bad');
}

/** The seniors close enough to confess to, and the choice to stay silent. */
function chooseSomeone(game) {
  const { ui, L } = game,
    s = game.state,
    list = sim.confessable(s);
  return new Promise(resolve => {
    const w = Math.max(520, list.length * 150 + 60),
      panel = ui.panel({ x: (W - w) / 2, y: 150, w, h: 400, res: 1.25, modal: true, layout: bookLayout });
    const done = id => {
      panel.close();
      resolve(id);
    };
    panel.paint(p => {
      if (game.stage.layout.portrait) return portraitConfession(p, game, list, done);
      p.sheet(0, 0, w, 392, { accent: THEME.violet });
      p.text(L(['把心意告訴誰？', 'Whom will you tell?']), w / 2, 26, { size: 28, weight: 800, align: 'center', family: SERIF });
      if (!list.length)
        p.text(L(['這學期，還沒有誰走進你的心裡。', 'This term, nobody has yet found a way into your heart.']), w / 2, 150, {
          size: 18,
          color: THEME.soft,
          align: 'center',
        });
      list.forEach((id, i) => {
        const x = (w - list.length * 150) / 2 + i * 150,
          h = HEROINES[id];
        game.avatar(p, id, x + 25, 92, 100);
        p.text(L(h.name), x + 75, 200, { size: 18, weight: 800, color: h.color, align: 'center' });
        p.text(`♥ ${s.girls[id].aff}`, x + 75, 226, { size: 15, weight: 700, color: THEME.rose, align: 'center' });
        p.hit(x + 8, 84, 134, 174, () => done(id), { r: 20, label:L(h.name) });
      });
      p.button(w / 2 - 150, 310, 300, 52, L(['今晚，誰也不說', 'Tonight, tell no one']), () => done(null), { kind: 'dark', size: 18 });
    });
  });
}

function summary(game, girl, result) {
  const { ui, stage, L } = game,
    s = game.state;
  return new Promise(resolve => {
    const panel = ui.panel({ x: 200, y: 50, w: 880, h: 620, res: 1.2, modal: true, layout: bookLayout });
    const title =
      result === 'love' ? ['戀愛結局', 'Love Ending'] : result === 'friend' ? ['未完待續', 'To Be Continued'] : ['獨自的星空', "A Sky of One's Own"];
    const line =
      result==='love' && diary(game.state,girl).length===6 ? homes[direction(diary(game.state,girl))] : result === 'love'
        ? ['作業完成。成績：滿分。', 'Assignment complete. Grade: full marks.']
        : result === 'friend'
          ? ['心意已經送到。答案，留給下一個學期。', 'Your feelings have been delivered. The answer waits for next term.']
          : ['這堂課可以重修喔。', 'This course may be retaken.'];
    const done = () => {
      panel.close();
      resolve();
    };
    panel.paint(p => {
      if (stage.layout.portrait) return portraitSummary(p, game, girl, L(title), L(line), done);
      p.sheet(0, 0, 880, 612, { accent: result === 'love' ? THEME.rose : THEME.violet });
      p.text(L(title), 440, 30, { size: 44, weight: 800, family: SERIF, align: 'center', color: result === 'love' ? THEME.rose : THEME.ink });
      if (girl) p.text(L(HEROINES[girl].name), 440, 92, { size: 22, weight: 700, color: HEROINES[girl].color, align: 'center' });
      p.text(L(line), 440, 128, { size: 17, color: THEME.soft, align: 'center' });
      p.text(L(['三十天的成績單', 'Thirty days in review']), 50, 178, { size: 18, weight: 800 });
      Object.keys(STATS).forEach((k, i) => {
        p.text(L(STATS[k]), 50, 214 + i * 34, { size: 16, weight: 600 });
        p.bar(120, 220 + i * 34, 220, 12, sim.statValue(s, k), 100, { color: THEME.violet, color2: THEME.sky });
        p.text(String(sim.statValue(s, k)), 352, 212 + i * 34, { size: 16, weight: 800 });
      });
      p.text(`${L(['約會', 'Dates'])} ${togetherCount(s)}  ·  ${L(['送禮', 'Presents'])} ${s.counters.gift ?? 0}  ·  ¥ ${s.money}`, 50, 396, {
        size: 15,
        color: THEME.soft,
      });
      p.text(L(['與學姊們', 'With the seniors']), 470, 178, { size: 18, weight: 800 });
      HEROINE_IDS.forEach((id, i) => {
        const g = s.girls[id],
          y = 210 + i * 42;
        if (g.met) game.avatar(p, id, 470, y, 34);
        p.text(g.met ? L(HEROINES[id].name) : '？？？', 514, y + 6, { size: 15, weight: 700, color: g.met ? HEROINES[id].color : THEME.faint });
        p.bar(600, y + 12, 150, 10, g.aff, 100, { color: THEME.rose, color2: THEME.pink });
        p.text(g.met ? L(sim.relationshipLabel(s,g)) : '', 762, y + 6, { size: 13, color: THEME.soft });
      });
      p.button(
        300,
        536,
        280,
        54,
        L(['回到標題', 'Back to the title']),
        done,
        { kind: 'primary', size: 20 },
      );
    });
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.5);
  });
}

function portraitConfession(p, game, list, done) {
  const { w, h } = p.panel, { L } = game;
  bookCover(p, L(['把心意告訴誰？', 'Whom will you tell?']));
  rule(p.g, 16, 73, w - 32);
  if (!list.length) {
    p.text(L(['這學期，還沒有誰走進你的心裡。', 'This term, nobody has yet found a way into your heart.']),
      w / 2, h * .43, { size: 19, color: IVORY, align: 'center', maxW: w - 60 });
  } else {
    const rows = Math.ceil(list.length / 3);
    const step = Math.min(205, Math.floor((h - 180) / rows));
    const cell = (w - 24) / 3;
    list.forEach((id, i) => {
      const row = Math.floor(i / 3);
      const n = Math.min(list.length - 3 * row, 3);
      const x = w / 2 + (i % 3 - (n - 1) / 2) * cell;
      const y = (h - rows * step) / 2 + row * step;
      const name = L(HEROINES[id].name), aff = '♥ ' + game.state.girls[id].aff;
      p.card(x - cell / 2 + 4, y, cell - 8, step - 9, { fill: '#18203fd6', stroke: '#e7b787ab' });
      cameo(p.g, id, x, y + (step - 54) / 2, HEROINES[id].color, true);
      p.text(name, x, y + step - 57, { size: 17, lineH: 22, color: IVORY, weight: 700, align: 'center' });
      p.text(aff, x, y + step - 34, { size: 16, color: ROSE, weight: 700, align: 'center' });
      p.hit(x - cell / 2 + 4, y, cell - 8, step - 9, () => done(id), { label: name + ' · ' + aff });
    });
  }
  p.button(18, h - 76, w - 36, 58, L(['今晚，誰也不說', 'Tonight, tell no one']), () => done(null), { kind: 'dark', size: 18 });
}

function portraitSummary(p, game, girl, title, line, done) {
  const { w, h } = p.panel, { L, state: s } = game;
  bookCover(p, L(title), girl ? 118 : 0);
  if (girl) p.text(L(HEROINES[girl].name), w - 19, 21, { size: 17, weight: 700, color: ROSE, align: 'right' });
  p.text(L(line), w / 2, 65, { maxW: w - 38, size: 17, color: IVORY, align: 'center', lineH: 22 });
  const extra = h - 672;
  const statH = 24 + extra * .035, rowH = 35 + extra * .09;
  const top = 117 + extra * .05;
  const sub = { size: 19, family: SERIF, weight: 700, color: GOLD };
  p.card(14, top - 3, w - 28, h - top - 78, { fill: '#131e3ee8', stroke: '#e9c38674' });
  p.text(L(['三十天的成績單', 'Thirty days in review']), 30, top + 5, sub);
  Object.keys(STATS).forEach((k, i) => {
    const y = top + 35 + i * statH, value = sim.statValue(s, k);
    p.text(L(STATS[k]), 30, y, { size: 16, color: IVORY });
    p.bar(112, y + 7, w - 190, 9, value, 100, { color: '#877fc6' });
    p.text(String(value), w - 32, y - 1, { size: 16, weight: 700, align: 'right', color: IVORY });
  });
  const recap = top + 37 + 5 * statH;
  p.text(`${L(['約會', 'Dates'])} ${togetherCount(s)}   ·   ${L(['送禮', 'Presents'])} ${s.counters.gift ?? 0}   ·   ¥ ${s.money}`,
    w / 2, recap, { size: 16, color: FADED, align: 'center' });
  rule(p.g, 28, recap + 27, w - 56);
  p.text(L(['與學姊們', 'With the seniors']), 30, recap + 32, sub);
  const nameWidth = Math.max(...HEROINE_IDS.map(id => p.measure(L(HEROINES[id].name), 16, 700)));
  const labelWidth = Math.max(...LEVELS.map(level => p.measure(L(level.name), 16)));
  const size = Math.min(45, rowH - 4);
  const left = Math.ceil(47 + size + nameWidth);
  const right = Math.floor(w - 43 - labelWidth);
  HEROINE_IDS.forEach((id, i) => {
    const girl = s.girls[id], y = recap + 62 + i * rowH;
    if (girl.met) game.avatar(p, id, 28, y, size);
    p.text(girl.met ? L(HEROINES[id].name) : '？？？', 33 + size, y + size / 2 - 11,
      { size: 16, weight: 700, color: girl.met ? IVORY : FADED });
    p.bar(left, y + size / 2 - 4, right - left, 8, girl.aff, 100, { color: THEME.pink });
    if (girl.met) p.text(L(sim.relationshipLabel(s,girl)), w - 30, y + size / 2 - 11, { size: 16, color: ROSE, align: 'right' });
  });
  p.button(16, h - 71, w - 32, 56, L(['回到標題', 'Back to the title']), done, { kind: 'primary', size: 18 });
}
