import { chanceMeeting, forecast } from '../outings.mjs';
import { createAmbient } from '../engine/ambient.mjs';
import { classNotice } from '../electives.mjs';
import { nextDate } from '../partners.mjs';
import { nextMeeting, offerMeeting, plan } from '../life.mjs';
import { days } from '../data/life.mjs';
import { remember, thread } from '../bonds.mjs';
// Daily life on campus: the map, a visit to a place, and time with a senior
// (chatting with push-and-pull, presents, dates, picking her outfit).
import { W, H } from '../engine/stage.mjs';
import { THEME, SERIF } from '../engine/ui.mjs';
import { rgba, ellipse, rrect } from '../art/draw.mjs';
import { NAVY, IVORY, GOLD, PEACH, glint, mark, seal, letterhead, mapLabel, actionRow } from '../art/campus-ui.mjs';
import { loadCampusMap, paintCampusMap } from '../art/campus-art.mjs';
import { stopwatch } from '../art/lap-photo.mjs';
import { createCampusAvatar } from '../art/avatar.mjs';
import { drawItemIcon } from '../art/icons.mjs';
import { drawGarmentIcon } from '../art/garments.mjs';
import { drawMannequin } from '../art/figure.mjs';
import { HEROINES, HEROINE_IDS, STATS } from '../data/cast.mjs';
import { PLACES, PLACE_IDS, SLOTS_OF_DAY, DATE_SPOTS } from '../data/places.mjs';
import { GIFTS, CLOTHES } from '../data/items.mjs';
import { CHAPTERS_SCRIPT, linxiaChapterOneAfterMeeting, linxiaChapterOneAfterLap } from '../story/chapters.mjs';
import { bailuMainChapter } from '../story/bailu-zero.mjs';
import { qinggeFestivalRoute } from '../story/qingge-festival.mjs';
import { CHAT_LINES, GIFT_LINES, DATE_LINES, JEALOUS_LINES } from '../story/lines.mjs';
import { dateProgress, dateScript, completeDate } from '../story/keepsake-dates.mjs';
import * as sim from '../sim.mjs';
import { reunion, finishReunion, datePlan, inbox } from '../messages.mjs';
import { whenAndWhere } from './inbox.mjs';
import { playScript } from './story.mjs';
import { openPhone } from './phone.mjs';
import { openShop } from './shop.mjs';
import { openWardrobe } from './wardrobe.mjs';
import { openBailuZero } from './bailu-zero.mjs';
import { openSocialStory } from './social-stories.mjs';
import { qinggeChapterFour } from './qingge-festival.mjs';
import { openFirstEvening } from './first-evening.mjs';
import { FIRST_EVENING, firstEveningStatus, firstEveningTime, firstEveningAction } from '../first-evening.mjs';
import { SOCIAL_IDS } from '../data/social-stories.mjs';
import { BAILU_ZERO_TITLE } from '../data/bailu-zero.mjs';

import { portraitEntrance, drawStop, drawNotices, bottomSheet, portraitBox, drawPeople, actionSheet } from './portrait-campus.mjs';

const pickOne = list => list[Math.floor(Math.random() * list.length)];
const lightOf = s => SLOTS_OF_DAY[s.slot].light;

async function openCampusStory(game, id) {
  if (id === 'after'||id.startsWith('plans:')) {
    const { afterClass } = await import('./after-class.mjs');
    await afterClass(game,id.split(':')[1],id.startsWith('plans:'));
  } else if (id === 'bailu-zero') await openBailuZero(game);
  else if (id === 'first-evening') await openFirstEvening(game);
  else if (id.startsWith('social:')) await openSocialStory(game, id.slice(7));
  else return false;
  return true;
}

// A phone shortcut visits the real campus stop. Chapters, chance encounters
// and the date picker still run through their normal paths.
function destination(s, target) {
  if (!target?.startsWith('meet:')) return { place: target };
  const girl = target.slice(5);
  return { girl, place: sim.whereIs(s, girl) };
}

/** Play days on campus until the term ends or the player returns to the title. */
export async function campus(game) {
  game.quit = false;
  while (!game.state.finale && !game.quit) {
    let target = await mapScreen(game);
    while (target && !game.quit && !game.state.finale && !(await openCampusStory(game, target))) {
      const { place, girl } = destination(game.state, target);
      if (!PLACES[place] || !sim.placeOpen(game.state, place)) break;
      target = await placeScreen(game, place, girl);
    }
    game.save();
  }
  game.hideHud();
}

// ------------------------------------------------------------------ map

// Label centre X, roof Y and bottom of the tappable facade on the 1280 × 720 map.
// Stop before the next row of roofs or invitation card, even with three faces on a label.
const PIN_ANCHORS = {
  dorm: [155, 115, 240], library: [487, 95, 240], rooftop: [899, 96, 170], street: [1123, 180, 300],
  classroom: [297, 250, 398], field: [1025, 310, 398], artroom: [147, 408, 548], musicroom: [445, 408, 548],
  lab: [859, 408, 528], cafe: [1126, 427, 528], gate: [640, 569, 660],
};

function mapScreen(game) {
  const { stage, ui, world, L } = game,
    s = game.state;
  return new Promise(resolve => {
    world.root.visible = false;
    const group = stage.group();
    stage.root.setChildIndex(group, 1);
    const map = stage.pic(group),
      air = createAmbient(stage, group, map.node),
      pinLayer = stage.group(group);
    const walker = createCampusAvatar(stage, pinLayer);
    const pins = ui.panel({
      res: 1.5, parent: pinLayer,
      layout: ({ portrait, w, h }) => ({ x: 0, y: 0, w, h, parent: portrait ? ui.layer : pinLayer }),
    });
    // Keep feet by the entrance and clear of the label, including on the lowest row.
    const entrance = id => {
      if (stage.layout.portrait) return portraitEntrance(id, stage.layout);
      const [x, y] = PLACES[id].map;
      const labelY = PIN_ANCHORS[id][1];
      // The gate arch sits in front of the path, well above the gate label.
      if (id === 'gate') return [x, labelY - 56];
      // The south entrances face north, away from the evening invitation cards.
      return [x, y >= 570 ? labelY - 13 : Math.max(y + 9, labelY + 150)];
    };
    const origin = Object.hasOwn(PLACES, s.place) ? s.place : 'gate';
    const dressWalker = () => walker.show(game.spec('hero'), ...entrance(origin), stage.layout.portrait ? 57 : 92);
    let walkerReady = dressWalker();
    let scene;

    async function paintMap() {
      const { w, h, portrait } = stage.layout;
      const light = lightOf(s);
      const key = portrait ? `map:${light}:${w}x${h}` : 'map:' + light;
      if (scene === key) return;
      scene = key;
      const image = await loadCampusMap(light, portrait);
      if (leaving || scene !== key) return;
      map.paint(w, h, portrait ? 1.7 : 1, g => paintCampusMap(g, light, image, w, h), key);
    }

    function paintPins() {
      pins.paint(p => {
        const g = p.g;
        const firstMeeting = firstEveningStatus(s);
        const meetingAction = firstEveningAction(firstMeeting);
        const dateId=nextMeeting(s);
        const letter = sim.bailuZeroStatus(s);
        const available = SOCIAL_IDS.map(id => sim.socialStatus(s, id)).filter(q => q.unlocked && (!q.complete || q.followupAvailable));
        const item = inbox(s).find(row => !row.read && row.lines);
        for (const id of PLACE_IDS) {
          const place = PLACES[id], open = sim.placeOpen(s, id);
          const [x, py, bottom] = PIN_ANCHORS[id];
          // Reveal new faces only at their usual hangout. A promise at a different
          // destination must never move someone away from her current classes.
          const here = open ? sim.girlsAt(s, id).filter(girl => s.girls[girl].met || HEROINES[girl].home === id) : [];
          const story = here.some(girl => sim.chapterAt(s, girl, id)) || (id === FIRST_EVENING.place && !!meetingAction);
          const lap=id===FIRST_EVENING.place && !!meetingAction;
          const booked=dateId && plan(s,dateId)?.due && plan(s,dateId).place===id;
          const faces=lap?['linxia']:booked?[dateId]:[];
          if (stage.layout.portrait) {
            drawStop(p, game, id, { open, here, faces, lap, story, current: origin === id, go });
            continue;
          }
          const name = L(place.name), size = game.lang === 'zh' ? 17 : 16;
          const nameW = p.measure(name, size, 600);
          const w = nameW + 57 + faces.length * 36 + (lap?32:0);
          const left = x - w / 2;
          const color = mapLabel(p, id, x, py, w, { open, story, current: origin === id });
          p.text(name, left + 43, py + 10, { size, weight: 600, color });
          if (!open) {
            const status = L(['夜間關閉', 'Closed at night']);
            p.chip(status, x - p.measure(status, 13, 700) / 2 - 10, py + 48, { size: 13, h: 23, color: NAVY });
            continue;
          }
          if(lap)stopwatch(g,left+w-18,py+21,13);
          faces.forEach((girl, i) => {
            const ax = left + nameW + 51 + i * 36, ay = py + 6;
            if (lap || s.girls[girl].met) game.avatar(p, girl, ax, ay, 31);
            else {
              g.fillStyle = rgba(NAVY, .8);
              g.fill(ellipse(ax + 15, ay + 15, 15, 15));
              p.text('?', ax + 15, ay + 2, { size: 20, weight: 600, color: IVORY, align: 'center', family: SERIF });
            }
            if (sim.wishFor(s, girl)) {
              p.heart(ax + 3, ay + 27, 10, IVORY);
              p.heart(ax + 3, ay + 27, 8, '#dd466b');
            }
            if (sim.chapterAt(s, girl, id)) {
              glint(g, ax + 28, ay + 2, 13, '#91502b');
              glint(g, ax + 28, ay + 2, 11, '#ffe078');
              glint(g, ax + 28, ay + 2, 6, IVORY);
            }
          });
          const area = Math.max(w + 6, 148);
          p.hit(x - area / 2, py - 3, area, bottom - py + 3, () => go(id), {
            label: [name, ...here.map(girl => s.girls[girl].met ? L(HEROINES[girl].name) : '?')].join(' · '),
          });
        }

        if (stage.layout.portrait) {
          drawNotices(p, game, { dateId, firstMeeting, meetingAction, letter, item, available, go, phone });
          return;
        }

        // Keep the key legible against the foreground foliage, outside the gate.
        const legends = [
          [L(['選擇想去的地方', 'Choose where to go']), 'arrow'],
          [L(['金星代表新故事', 'Gold star: a new story']), 'star'],
          [L(['粉紅愛心代表今日心願', 'Pink heart: a wish today']), 'heart'],
        ];
        const keyWidth = legends.reduce((sum, [label]) => sum + p.measure(label, 15, 500) + 48, 0);
        let keyX = (W - keyWidth) / 2;
        p.card(keyX, H - 54, keyWidth, 36, { r: 18, fill: rgba(NAVY, .92), stroke: GOLD, shadow: .18 });
        for (const [label, symbol] of legends) {
          if (symbol === 'heart') p.heart(keyX + 21, H - 36, 8, PEACH);
          else if (symbol === 'star') glint(g, keyX + 21, H - 36, 10, '#ffe078');
          else mark(g, symbol, keyX + 21, H - 36, 20, IVORY);
          p.text(label, keyX + 37, H - 46, { size: 15, weight: 500, color: IVORY });
          keyX += p.measure(label, 15, 500) + 48;
        }
        // The two invitations can be live together. Reserve the centre for the main gate.
        const notice = { r: 16, fill: rgba(NAVY, .97), stroke: GOLD, shadow: .27 };
        if (letter.unlocked && !letter.complete) {
          p.card(26, 560, 488, 94, notice);
          mark(g, 'letter', 57, 585, 22, GOLD);
          p.text(L(BAILU_ZERO_TITLE), 77, 573, { size: 18, weight: 600, color: GOLD });
          p.text(`${letter.stage + 1}/5 · ${L(letter.next.name)}`, 46, 602, { size: 15, color: IVORY, maxW: 262, lineH: 19 });
          p.button(316, 583, 182, 48, L(s.bailuZero.playback ? ['繼續特別篇', 'Resume interlude'] : ['前往特別篇', 'Go to interlude']),
            () => go('bailu-zero'), { kind: 'primary', size: 16 });
        }
        if (meetingAction) {
          p.card(752, 534, 502, 120, notice);
          game.avatar(p, FIRST_EVENING.girl, 765, 549, 44);
          p.text(L(FIRST_EVENING.title), 819, 545, { size: 16, weight: 600, color: '#ffccc4' });
          p.text(L(firstEveningTime(firstMeeting)) + ' · ' + L(FIRST_EVENING.venue), 819, 574,
            { size: 14, color: IVORY, maxW: 204, lineH: 18 });
          p.text(L(FIRST_EVENING.task), 768, 620, { size: 15, weight: 600, color: GOLD, maxW: 262 });
          p.hit(752, 534, 272, 120, () => phone('messages'), { label: L(FIRST_EVENING.title) });
          p.button(1029, 544, 211, 45, L(['查看消息', 'Read message']), () => phone('messages'), { kind: 'ghost', size: 15 });
          p.button(1029, 599, 211, 45, L(meetingAction), () => go('first-evening'), { kind: 'primary', size: 16 });
        } else if (dateId) {
          const m=plan(s,dateId);
          p.card(790,568,456,86,notice);
          game.avatar(p,dateId,804,583,56);
          p.text(L(HEROINES[dateId].name),872,579,{size:18,color:GOLD,weight:700});
          p.text(L(m.status==='yes'?m.when:days[dateId].title),872,608,{size:15,maxW:217,color:IVORY});
          p.button(1092,586,143,50,L(['查看約定','Plans']),()=>go('plans:'+dateId),{kind:'primary',size:16});
        } else if (item) {
          p.card(790, 572, 456, 80, notice);
          game.avatar(p, item.girl, 804, 585, 54);
          p.text(L(HEROINES[item.girl].name), 872, 581, { size: 19, weight: 600, color: '#ffccc4' });
          p.text(L(['傳來了新訊息', 'Sent you a message']), 872, 613, { size: 15, color: IVORY });
          p.button(1072, 587, 156, 48, L(['讀取訊息', 'Read message']), () => phone(), { kind: 'primary', size: 16 });
        } else if (available.length) {
          p.card(784, 560, 462, 94, notice);
          p.text(L(['課餘邀約', 'Social invitations']), 804, 573, { size: 19, weight: 600, color: '#ffccc4' });
          p.text(L([`${available.length} 段約定可繼續 · 自願參加`, `${available.length} invitations ready · participation is optional`]),
            804, 602, { size: 14, color: IVORY, maxW: 247, lineH: 19 });
          p.button(1066, 583, 162, 48, L(['查看邀約', 'View invitations']), () => phone('social'), { kind: 'primary', size: 16 });
        }
      });
    }

    const refresh = () => {
      air.show('campus-map', forecast(s), lightOf(s));
      paintMap();
      paintPins();
      game.showHud(phone);
    };
    async function phone(tab) {
      if (leaving || !pinLayer.visible) return;
      pins.node.visible = pinLayer.visible = false;
      game.hideHud();
      const result = await openPhone(game, typeof tab === 'string' ? tab : undefined);
      pins.node.visible = pinLayer.visible = true;
      if (result === 'quit') {
        game.quit = true;
        leave(null);
      } else if (typeof result === 'string') leave(result);
      else {
        walkerReady = dressWalker();
        refresh();
      }
    }
    // The map and its labels shift by different amounts as the pointer moves, so labels float above it.
    const rearrange = stage.onLayout(() => {
      if (leaving) return;
      pinLayer.x = pinLayer.y = map.node.x = map.node.y = 0;
      map.node.scaleX = map.node.scaleY = 1;
      walkerReady = dressWalker();
      paintMap();
    });
    const stop = stage.onTick(dt => {
      air.tick(dt, world.calm || !pinLayer.visible);
      if (stage.layout.portrait || stage.native.reducedMotion) return;
      const tx = (stage.pointer.x / W - 0.5) * 2,
        ty = (stage.pointer.y / H - 0.5) * 2;
      map.node.scaleX = map.node.scaleY = 1.05;
      map.node.x += (-W * 0.025 - tx * 14 - map.node.x) * Math.min(1, dt * 4);
      map.node.y += (-H * 0.025 - ty * 8 - map.node.y) * Math.min(1, dt * 4);
      pinLayer.x += (-tx * 22 - pinLayer.x) * Math.min(1, dt * 4);
      pinLayer.y += (-ty * 14 - pinLayer.y) * Math.min(1, dt * 4);
    });

    let leaving = false;
    async function leave(result) {
      if (leaving) return;
      leaving = true;
      const { place } = destination(s, result);
      if (place !== origin && PLACES[place]) {
        await walkerReady;
        await walker.walkTo(...entrance(place));
      }
      await game.fadeOut(0.3);
      stop();
      rearrange();
      walker.destroy();
      pins.close();
      air.destroy();
      map.destroy();
      stage.root.removeChild(group);
      group.dispose();
      world.root.visible = true;
      resolve(result);
    }
    const go = id => leave(id);

    refresh();
    game.fadeIn();
    // Announce the most urgent message once per state, not on every map visit.
    const alerts = { missed:['未接來電','Missed call'], jealous:['收回了一則訊息','Unsent message'], call:['想跟你通話','Would like to call'], week:['傳來紀念日照片','Anniversary photo'] };
    const announced = game.announced ??= new WeakMap();
    const seen = announced.get(s) ?? new Set();
    announced.set(s, seen);
    const page=nextDate(s,s.partner);
    if(Number.isInteger(page)&&!seen.has('diary-'+page)) {
      seen.add('diary-'+page);
      game.toast(L(HEROINES[s.partner].name)+' · '+L(['戀人日常有新的一頁  /  手機・心事','New diary page  /  Phone · Hearts']));
    }else for (const id of HEROINE_IDS) {
      const kind = thread(s,id);
      const key = [id,kind,s.girls[id].bond?.last].join('/');
      if (alerts[kind] && !seen.has(key)) {
        seen.add(key);
        game.toast(L(HEROINES[id].name)+' · '+L(alerts[kind])+'  /  '+L(['手機・心事','Phone · Hearts']));
        break;
      }
    }
  });
}

// ------------------------------------------------------------------ a place

/** Short text for what an activity gives and costs. */
function actSummary(game, act) {
  if(act.special==='electives')return game.L(classNotice(game.state)??['七門選兩門 · 同桌實作','Pick two · Work together']);
  const { L } = game,
    parts = [];
  for (const [stat, n] of Object.entries(act.gain ?? {})) parts.push(`${L(STATS[stat])} +${n}`);
  if (act.pay) parts.push(`¥ +${Math.round(act.pay[0] + sim.statValue(game.state, act.pay[1]) * act.pay[2])}`);
  if (act.cost) parts.push(`¥ −${act.cost}`);
  if (act.energy) parts.push(`${L(['體力', 'Energy'])} ${act.energy > 0 ? '+' : '−'}${Math.abs(act.energy)}`);
  return parts.join('  ·  ');
}

async function placeScreen(game, placeId, visiting) {
  const { world, L } = game,
    s = game.state,
    place = PLACES[placeId];
  sim.enter(s, placeId);
  await world.setScene(place.scene, lightOf(s));
  game.showHud(null);
  await game.fadeIn(0.3);

  let eventChecked = false;
  let nextStory;
  for (;;) {
    // Story chapters come first: meeting a senior whose next chapter is ready plays it.
    for (const girl of sim.girlsAt(s, placeId)) {
      const chapter = sim.chapterAt(s, girl, placeId);
      if (!chapter) continue;
      game.hideHud();
      let script = CHAPTERS_SCRIPT[girl][chapter];
      if (girl === 'bailu') script = bailuMainChapter(s, chapter) || script;
      if (girl === 'linxia' && chapter === 1 && firstEveningStatus(s)?.phase === 'completed') {
        script = linxiaChapterOneAfterMeeting();
      }
      const lap=girl==='linxia' && chapter===1 && reunion(s,girl);
      if(lap?.id==='linxia-lap')script=linxiaChapterOneAfterLap(lap.line);
      let reader;
      if (girl === 'qingge' && chapter === 3) {
        game.saveQinggeBranch();
        reader = game.memoryScenes.track('qingge-budget');
      } else if (girl === 'qingge' && chapter === 4) {
        script = qinggeChapterFour(s);
        reader = game.memoryScenes.track(`qingge-preparation-${qinggeFestivalRoute(s)}`);
      }
      const seen=await playScript(game, script, { girl, reader });
      if(lap?.id==='linxia-lap' && seen.completed)finishReunion(s,girl,lap.id);
      sim.finishChapter(s, girl, chapter);
      game.save();
      game.toast(`${L(HEROINES[girl].name)} · ${L(['故事第 ', 'Story chapter '])}${chapter}${L([' 章 完成', ' complete'])}`, 'good');
      await world.setScene(place.scene, lightOf(s));
    }

    // Then, sometimes, a small campus event (at most one each time the hero arrives).
    if (!eventChecked) {
      eventChecked = true;
      const encounter = chanceMeeting(s, placeId);
      const ev = encounter ? null : sim.rollEvent(s, placeId);
      if (encounter) {
        s.encounterDay=s.day;
        game.hideHud();
        await playScript(game,encounter.script,{girl:encounter.girl,occasion:'outing',
          onPick:reply=>{
            remember(s,encounter.girl,reply?'space':'steady');
            if(reply && offerMeeting(s,encounter.girl,placeId))game.toast(L(plan(s,encounter.girl).when),'good','story');
          }});
        game.save();
        game.showHud(null);
      } else if (ev) {
        game.hideHud();
        await playScript(game, ev.script, { girl: ev.girl ?? null });
        game.save();
        await world.setScene(place.scene, lightOf(s));
        game.showHud(null);
      }
    }

    const before = sim.clock(s).absolute;
    const choice = visiting && s.girls[visiting].met && sim.whereIs(s, visiting) === placeId
      ? { type: 'girl', id: visiting } : await placeMenu(game, placeId);
    visiting = null;
    if (choice.type === 'leave') break;
    if (choice.type === 'story') {
      nextStory = choice.id;
      break;
    }
    if (choice.type === 'quit') {
      game.quit = true;
      break;
    }
    if (choice.type === 'girl') {
      const moved = await girlScreen(game, choice.id);
      if (moved) break;
    } else if (choice.type === 'act') {
      const act = choice.act;
      if (act.special==='electives') {
        game.hideHud();
        const {openElectives}=await import('./electives.mjs');
        await openElectives(game);
        if(!s.finale)await world.setScene(place.scene,lightOf(s));
      } else if (act.special === 'quests') {
        game.hideHud();
        const result = await openPhone(game, 'quests');
        if (result === 'quit') { game.quit = true; break; }
        if (typeof result === 'string') { nextStory = result; break; }
      }
      else if (act.special === 'wardrobe') await openWardrobe(game, 'hero');
      else if (act.special?.startsWith('shop:')) await openShop(game, act.special.slice(5));
      else if (act.special === 'sleep') {
        const invite = firstEveningAction(firstEveningStatus(s));
        if (invite) {
          const action = await beforeSleep(game, invite);
          if (action === 'meet') { nextStory = 'first-evening'; break; }
          if (action !== 'sleep') continue;
        }
        await game.fadeOut(0.5);
        sim.sleep(s);
        game.toast(
          s.finale
            ? L(['學期的最後一夜到了', 'The last night of term has come'])
            : L(['睡得很好，新的一天開始了', "A good night's sleep. A new day begins"]),
          'info',
        );
      } else {
        // Practice and work start with a short focus challenge that can raise what they give.
        const focus = sim.hasFocus(act) && !sim.actBlocked(s, act) ? await focusChallenge(game, act) : 'ok';
        const r = sim.act(s, placeId, act.id, focus);
        if (r) {
          const parts = Object.entries(r.gain).map(([k, n]) => `${L(STATS[k])} +${n}`);
          if (r.pay) parts.push(`¥ +${r.pay}`);
          if (r.energy > 0) parts.push(`${L(['體力', 'Energy'])} +${r.energy}`);
          if (r.focus && r.focus !== 'ok') game.toast(FOCUS_NOTE[r.focus][game.lang === 'zh' ? 0 : 1], 'good');
          game.toast(`${L(act.name)}  →  ${parts.join('  ·  ')}`, 'good');
          game.audio.play('good');
          if (!act.free) await game.fadeOut(0.3);
        }
      }
    }
    game.save();
    if (s.finale) break;
    if (sim.clock(s).absolute !== before) {
      // Time moved on: the light changes, and the place may have closed for the night.
      if (!sim.placeOpen(s, placeId)) {
        game.toast(L(['天黑了，這裡要關門了', 'It is dark, and this place is closing']), 'info');
        break;
      }
      await world.setScene(place.scene, lightOf(s));
      await game.fadeIn(0.3);
    }
    game.showHud(null);
  }
  await game.fadeOut(0.3);
  await world.hideActor();
  return nextStory;
}

function beforeSleep(game, invite) {
  const { ui, L } = game;
  return new Promise(resolve => {
    const panel = ui.panel({ layout: portraitBox({ x: 300, y: 211, w: 680, h: 302 }, 308), res: 1.5, modal: true });
    const finish = action => { panel.close(); resolve(action); };
    panel.dismiss = () => finish('back');
    panel.paint(p => {
      if (game.stage.layout.portrait) {
        const width = panel.w;
        const half = (width - 40) / 2;
        p.sheet(0, 0, width, 304);
        game.avatar(p, 'linxia', 22, 20, 62);
        p.title(L(['林夏還在等你', 'Lin Xia is waiting']), 100, 27, { size: 22 });
        p.text(L(['睡到明天就會錯過今晚的櫻花道之約。', 'Sleeping now means missing your walk with Lin Xia.']),
          22, 97, { size: 17, maxW: width - 44, lineH: 24 });
        p.button(16, 157, width - 32, 58, L(invite), () => finish('meet'), { kind: 'primary', size: 18 });
        p.button(16, 226, half, 56, L(['再想一下', 'Go back']), () => finish('back'), { size: 16 });
        p.button(24 + half, 226, half, 56, L(['還是睡到明天', 'Sleep anyway']), () => finish('sleep'), { size: 16 });
        return;
      }
      p.sheet(0, 0, 680, 294);
      game.avatar(p, 'linxia', 28, 28, 74);
      p.title(L(['林夏還在等你', 'Lin Xia is waiting']), 119, 28, { size: 24 });
      p.text(L(['睡到明天就會錯過今晚的櫻花道之約。', 'Sleeping now means missing your walk with Lin Xia.']),
        119, 76, { size: 18, maxW: 537 });
      p.button(28, 126, 624, 68, L(invite), () => finish('meet'), { kind: 'primary', size: 20 });
      p.button(28, 208, 304, 60, L(['再想一下', 'Go back']), () => finish('back'));
      p.button(348, 208, 304, 60, L(['還是睡到明天', 'Sleep anyway']), () => finish('sleep'));
    });
  });
}

/** The list of people and things to do at a place. Resolves with the player's choice. */
function placeMenu(game, placeId) {
  const { ui, stage, L } = game,
    s = game.state,
    place = PLACES[placeId];
  return new Promise(resolve => {
    const here = sim.girlsAt(s, placeId).filter(id => s.girls[id].met);
    const evening = placeId === FIRST_EVENING.place ? firstEveningAction(firstEveningStatus(s)) : null;
    const actionsY = here.length > 1 ? 229 : here.length ? 216 : 163;
    const h = actionsY + place.acts.length * 70 + (evening ? 70 : 0) + 74;
    const smallSheet = bottomSheet((here.length > 1 ? 157 : here.length ? 148 : 105)
      + (place.acts.length + Number(!!evening)) * 66 + 71);
    const panel = ui.panel({ res: 1.5, title: L(place.name), layout: screen => screen.portrait
      ? smallSheet(screen) : { x: 36, y: 92, w: 450, h } });
    // Only the free-location menu owns the forecast. Scripted scenes and
    // memories choose their own weather, even at the same place.
    game.world.campusWeather(forecast(s));
    const done = result => {
      // The outgoing menu must release its Phone action before the map fades in.
      game.showHud(null);
      game.world.campusWeather(null);
      panel.close();
      resolve(result);
    };
    game.showHud(async () => {
      game.hideHud();
      const result = await openPhone(game);
      if (result === 'quit') done({ type: 'quit' });
      else if (typeof result === 'string') done({ type: 'story', id: result });
      else {
        game.showHud();
        panel.paint(paint);
      }
    });

    function paint(p) {
      const portrait = stage.layout.portrait;
      const width = panel.w;
      const inset = portrait ? 14 : 20, rowW = width - 2 * inset, step = portrait ? 66 : 70;
      let y = portrait ? drawPeople(p, game, placeId, here, evening, done) : actionsY;
      if (!portrait) drawLandscapePeople(p);
      drawActions(p, y, inset, rowW, step, portrait);
    }

    function drawLandscapePeople(p) {
      p.sheet(0, 0, 450, h - 6);
      letterhead(p, 450, 78);
      seal(p.g, placeId, 47, 39, 26, IVORY, NAVY);
      p.text(L(place.name), 91, 20, { size: 27, weight: 600, family: SERIF, color: IVORY });
      glint(p.g, 29, 106, 6, '#b17147');
      p.text(!here.length && evening ? L(FIRST_EVENING.title) : L(['誰在這裡', 'Who is here']), 44, 96, { size: 16, weight: 600, color: THEME.soft });
      if (here.length) {
        const stride = 410 / here.length;
        here.forEach((girl, i) => {
          const centre = 20 + stride * (i + .5), name = L(HEROINES[girl].name);
          const one = here.length === 1;
          const x = one ? 32 : centre - 29;
          if (one) p.card(20, 124, 410, 78, { fill: '#fff2ec', stroke: '#ebc2b4', shadow: 0 });
          game.avatar(p, girl, x, 134, 58);
          if (one) {
            p.text(name, x + 76, 139, { size: 21, weight: 600, color: NAVY });
            p.text(L(HEROINES[girl].role), x + 76, 170, { size: 14, color: THEME.soft });
            mark(p.g, 'arrow', 407, 163, 20, THEME.rose);
          } else {
            const size = Math.min(15, Math.floor(15 * (stride - 4) / p.measure(name, 15)));
            p.text(name, centre, 196, { size: Math.max(12, size), align: 'center', color: NAVY });
          }
          if (sim.wishFor(s, girl)) p.heart(x + 56, 138, 9, '#dd466b');
          p.hit(20 + i * stride, 124, stride, one ? 78 : 92, () => done({ type: 'girl', id: girl }), { label: name });
        });
      } else {
        const hint = evening ? FIRST_EVENING.task : ['這裡暫時沒有認識的人。', 'Nobody you know is here right now.'];
        p.text(L(hint), 25, 124, { size: 16, color: THEME.faint });
      }
    }

    function drawActions(p, y, inset, rowW, step, portrait) {
      if (evening) {
        p.button(inset, y, rowW, 58, L(['林夏', 'Lin Xia']) + ' · ' + L(evening),
          () => done({ type: 'story', id: 'first-evening' }), { kind: 'primary', size: 17 });
        y += step;
      }
      for (const act of place.acts) {
        const blocked = sim.actBlocked(s, act);
        const sub =
          blocked === 'energy'
            ? L(['體力不足', 'Not enough energy'])
            : blocked === 'money'
              ? L(['錢不夠', 'Not enough money'])
              : actSummary(game, act) || undefined;
        actionRow(p, inset, y, rowW, portrait ? 58 : 60, act.id, L(act.name), () => done({ type: 'act', act }),
          { disabled: !!blocked, sub, featured: !act.special });
        y += step;
      }
      p.button(inset, y, rowW, portrait ? 54 : 48, L(['回到校園地圖', 'Back to the campus map']), () => done({ type: 'leave' }), { kind: 'dark', size: 17 });
    }
    panel.paint(paint);
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.3);
  });
}

// ------------------------------------------------------------------ time with a senior

const ZONE_NOTE = {
  sweet: [['正合她的心意！', 'Exactly how she likes it!'], 'good'],
  near: [null, 'info'],
  forward: [['她後退了半步……你太著急了。', 'She steps back half a pace... you are rushing her.'], 'bad'],
  distant: [['她覺得你有些疏遠。', 'She finds you a little distant.'], 'bad'],
};

const DATE_STORY = {
  cafe: ['你們點了同一款蛋糕，用了兩把叉子。', 'You order the same cake, and ask for two forks.'],
  street: ['你們逛了一家又一家店，她在一面櫥窗前停了很久。', 'You wander from shop to shop. She lingers a long while at one window.'],
  gate: ['櫻花落在她的髮梢上。你們走得比平時慢。', 'Cherry petals settle in her hair. You walk more slowly than usual.'],
  rooftop: ['頂樓的風很大。她往你這邊靠了半步。', 'It is windy on the roof. She moves half a step closer to you.'],
};

/** Returns true if the two of them left the place together (a date). */
async function girlScreen(game, girl) {
  const { world, L } = game,
    s = game.state;
  const X = 380;
  await world.showActor(game.spec(girl, 'smile'), { x: X });
  const callback = reunion(s, girl);
  if (callback) {
    game.showHud(null);
    const seen = await playScript(game, [[girl, 'shy', ...callback.line]], {
      girl, keepActor: true, reader: game.memoryScenes.track('reunion-' + callback.id),
    });
    if (seen.completed && finishReunion(s, girl, callback.id)) game.save();
    await world.showActor(game.spec(girl, 'smile'), { x: X });
  }
  const line = async (step, toastText, tone) => {
    await playScript(game, [step], { girl, keepActor: true });
    if (toastText) game.toast(toastText, tone);
    await world.showActor(game.spec(girl, 'smile'), { x: X });
  };
  const gainText = n =>
    n > 0
      ? `♥ ${L(['好感', 'Affection'])} +${n}`
      : n < 0
        ? `${L(['好感', 'Affection'])} ${n}`
        : L(['這次好感沒有變化', 'No change in affection']);

  for (;;) {
    const choice = await girlMenu(game, girl);
    if (choice.type === 'bye') break;
    if (choice.type === 'chat') {
      const followup=sim.socialFollowUpReady(s,girl);
      const r = sim.chat(s, girl, choice.approach);
      const [expr, zh, en] = pickOne(CHAT_LINES[girl][r.zone]);
      const [note, tone] = ZONE_NOTE[r.zone];
      if (note) game.toast(L(note), tone);
      if (r.gain > 0) game.audio.play('good');
      await line([girl, expr, zh, en], gainText(r.gain), r.gain > 0 ? 'good' : 'bad');
      if (r.wish) wishGranted(game, girl, r.wish);
      if(followup){await openSocialStory(game,followup,{returnToPlace:true});await world.showActor(game.spec(girl,'smile'),{x:X});}
    } else if (choice.type === 'gift') {
      const item = await giftPicker(game);
      if (!item) continue;
      const r = sim.give(s, girl, item);
      const [expr, zh, en] = GIFT_LINES[girl][r.taste];
      if (r.taste === 'love') world.effect('heart');
      game.audio.play(r.gain > 0 ? 'good' : 'bad');
      await line([girl, expr, zh, en], gainText(r.gain), r.gain > 0 ? 'good' : 'bad');
      if (r.clothes) game.toast(L(['她把衣服收進衣櫥了', 'It has joined her wardrobe']), 'info');
      if (r.wish) wishGranted(game, girl, r.wish);
    } else if (choice.type === 'date') {
      const spot = await datePicker(game, girl);
      if (!spot) continue;
      const light = lightOf(s);
      const day = s.day;
      const r = sim.date(s, girl, spot.id);
      if (!r) continue;
      // Seniors who are fond of the hero and see him leave with someone else react first.
      for (const other of r.jealous) {
        const [expr, zh, en] = JEALOUS_LINES[other];
        await playScript(
          game,
          [
            ['in', other, expr],
            [other, expr, zh, en],
          ],
          { girl: other },
        );
        game.toast(`${L(HEROINES[other].name)} · ${L(['好感', 'Affection'])} −4`, 'bad');
      }
      await game.fadeOut(0.35);
      const [expr, zh, en] = DATE_LINES[girl][r.zone === 'sweet' ? 'good' : 'ok'];
      game.hideHud();
      const episode = dateScript(s, girl, spot.id);
      const step = dateProgress(s, girl).step;
      const script = episode.length ? episode : [
        ['bg', spot.id],
        ['in', girl, 'smile'],
        ['n', ...DATE_STORY[spot.id]],
        ['fx', r.zone === 'sweet' ? 'heart' : 'none'],
        [girl, expr, zh, en],
      ];
      const reader = episode.length ? game.memoryScenes.track('date-' + girl + '-' + step) : null;
      const playing = playScript(game, script, { girl, light, reader, occasion: 'date', prefetchOpeningVoice: true });
      await game.fadeIn(0.4);
      const seen = await playing;
      if (episode.length && seen.completed) {
        const next = completeDate(s, girl, spot.id, light, day);
        if (next?.step === 'complete') {
          game.memoryScenes.unlock(next.scene.id, s);
          game.toast(L(['紀念物入冊', 'Keepsake saved']) + ' · ' + L(next.scene.name), 'good');
        } else if (next) {
          game.toast(L(['下次之約', 'Next date']) + ' · ' + L(PLACES[next.scene.spot].name), 'good');
        }
        game.save();
      }
      game.toast(gainText(r.gain), 'good');
      if (r.wish) wishGranted(game, girl, r.wish);
      return true;
    } else if (choice.type === 'dress') {
      await openWardrobe(game, girl);
      await world.showActor(game.spec(girl, 'smile'), { x: X });
    }
    game.save();
  }
  await world.hideActor();
  return false;
}

/** Her card with affection, the push-and-pull gauge and what the hero can do. */
function girlMenu(game, girl) {
  const { ui, stage, L } = game,
    s = game.state,
    g = s.girls[girl],
    h = HEROINES[girl];
  return new Promise(resolve => {
    const panel = ui.panel({ res: 1.5, title: L(h.name), layout: screen => screen.portrait
      ? bottomSheet(455)(screen) : { x: 700, y: 92, w: 540, h: 600 } });
    const done = result => {
      panel.close();
      resolve(result);
    };
    game.showHud(null);
    panel.paint(p => {
      const canDate = sim.canDate(s, girl),
        dateWhy =
          g.aff < sim.DATE_AFFECTION
            ? L([`好感達到 ${sim.DATE_AFFECTION} 才能邀約`, `Needs ${sim.DATE_AFFECTION} affection`])
            : s.day - g.dateDay < sim.DATE_EVERY
              ? (datePlan(s, girl) ? whenAndWhere(L, datePlan(s, girl).meeting)
                : L(['剛約會過，過兩天再約吧', 'You went out recently; ask again in a day or two']))
              : s.energy < 20
                ? L(['體力不足', 'Not enough energy'])
                : undefined;
      const progress = dateProgress(s, girl);
      const invitation = progress.step === 'second'
        ? L(['上回的約定', 'Our promise']) + ' · ' + L(PLACES[progress.scene.spot].name)
        : L(['邀她出去走走', 'Ask her out']);
      if (stage.layout.portrait) {
        actionSheet(game, girl, p, done, { invitation, dateWhy });
        return;
      }
      const c = p.g;
      p.sheet(0, 0, 540, 596, { accent: h.color });
      letterhead(p, 540, 88, h.color);
      p.text(L(h.name), 29, 10, { size: 30, weight: 650, family: SERIF, color: IVORY });
      p.text(L(h.role), 30, 54, { size: 15, color: '#fff0d7' });
      // Bright character colours are decorative. Text always has a dark or ivory ground.
      const status = L(sim.relationshipLabel(s,g));
      const statusW = p.measure(status, 15, 600) + 42;
      p.card(488 - statusW, 27, statusW, 32, { r: 16, fill: IVORY, stroke: GOLD, shadow: 0 });
      p.heart(505 - statusW, 43, 8, THEME.rose);
      p.text(status, 475, 33, { size: 15, weight: 600, align: 'right', color: NAVY });
      p.heart(40, 112, 10);
      p.bar(64, 106, 353, 12, g.aff, 100, { color: THEME.rose });
      p.text(`${g.aff} / 100`, 510, 100, { size: 17, weight: 600, align: 'right', color: NAVY });
      const wish = sim.wishFor(s, girl);
      if (wish) {
        const text = L(['今日心願', 'Wish today']) + ' · ' + game.wishText(wish);
        const size = Math.min(14, Math.floor(14 * 359 / p.measure(text, 14)));
        p.text(text, 510, 140, { size: Math.max(size, 12), align: 'right', color: THEME.rose });
      }
      // Push-and-pull gauge: her comfortable range appears after a few talks.
      p.text(L(['拉扯', 'Push and pull']), 30, 139, { size: 15, weight: 600, color: THEME.soft });
      const gx = 30,
        gw = 480,
        gy = 166,
        at = v => gx + ((v + 50) / 100) * gw;
      c.fillStyle = rgba('#2b2a4a', 0.1);
      c.fill(rrect(gx, gy, gw, 12, 6));
      const knowsPace = g.chats >= 3 || s.perk === 'mindreader';
      if (knowsPace) {
        c.fillStyle = rgba(THEME.mint, 0.75);
        c.fill(rrect(at(h.pace[0]), gy, at(h.pace[1]) - at(h.pace[0]), 12, 6));
      }
      c.fillStyle = THEME.rose;
      c.fill(ellipse(at(g.pull), gy + 6, 10, 10));
      c.fillStyle = '#ffffff';
      c.fill(ellipse(at(g.pull), gy + 6, 4.5, 4.5));
      p.text(L(['← 留白', '← Space']), gx, gy + 18, { size: 13, color: THEME.faint });
      p.text(L(['靠近 →', 'Closer →']), gx + gw, gy + 18, { size: 13, color: THEME.faint, align: 'right' });
      p.text(
        knowsPace
          ? L(['綠色範圍是她覺得自在的距離', 'Green marks the distance she is comfortable with'])
          : L(['多聊幾次，就能看出她喜歡的距離', 'Talk a few more times to learn the distance she likes']),
        gx + gw / 2,
        gy + 18,
        { size: 13, color: THEME.soft, align: 'center' },
      );

      // Chat: three ways to approach her.
      const canChat = sim.canChat(s, girl);
      glint(c, 36, 230, 7, '#be7651');
      p.text(
        canChat
          ? L(sim.socialFollowUpReady(s,girl)?['聊天 · 接續上次的約定','Chat · continue your shared promise']:['聊天 · 選擇這次的距離', 'Chat · choose your distance this time'])
          : L(['這個時段已經聊過了', 'You have already talked this part of the day']),
        51, 219,
        { size: 15, weight: 600, color: NAVY },
      );
      [
        ['space', ['留點餘白', 'Give space'], ['不急著靠近', 'hold back'], THEME.sky],
        ['steady', ['自然相處', 'Stay easy'], ['保持現在的距離', 'keep things as they are'], THEME.mint],
        ['closer', ['靠近一步', 'Step closer'], ['主動一點', 'be forward'], THEME.rose],
      ].forEach(([approach, name, sub, color], i) =>
        p.button(30 + i * 164, 248, 152, 62, L(name), () => done({ type: 'chat', approach }), {
          kind: 'primary',
          color,
          disabled: !canChat,
          sub: L(sub),
          size: 18,
          r: 18,
        }),
      );

      const canGift = sim.canGift(s, girl);
      actionRow(p, 30, 325, 480, 58, 'gift', L(['送禮物', 'Give a present']), () => done({ type: 'gift' }), {
        disabled: !canGift,
        sub: !canGift ? L(['今天已經送過了', 'Already given one today'])
          : g.dayGain >= sim.DAILY_CAP ? L(['今日聊天送禮好感已滿，心願另計', 'Daily gains full · wishes still count'])
            : L(['聊天與送禮今日還可增加 ', 'Chat & presents today: up to +']) + (sim.DAILY_CAP - g.dayGain),
      });
      actionRow(p, 30, 392, 480, 58, 'date', invitation, () => done({ type: 'date' }), {
        featured: canDate,
        disabled: !canDate,
        sub: canDate ? L(['會用掉這段時間', 'uses this part of the day']) : dateWhy,
      });
      const canDress = g.aff >= sim.DRESS_AFFECTION;
      actionRow(p, 30, 459, 480, 58, 'dress', L(['幫她搭配衣服', 'Choose her outfit']), () => done({ type: 'dress' }), {
        disabled: !canDress,
        sub: canDress ? undefined : L([`好感達到 ${sim.DRESS_AFFECTION} 後她才願意聽你的建議`, `Needs ${sim.DRESS_AFFECTION} affection`]),
      });
      p.button(30, 530, 480, 46, L(['下次再聊', 'See you later']), () => done({ type: 'bye' }), { kind: 'dark', size: 17 });
    });
    panel.node.alpha = 0;
    stage.tween(panel.node, { alpha: 1 }, 0.25);
  });
}

/** Choose a present from the bag. Resolves with the item id, or null. */
function giftPicker(game) {
  const { ui, L } = game,
    s = game.state;
  return new Promise(resolve => {
    const items = Object.keys(s.bag).filter(id => GIFTS[id] || CLOTHES[id]);
    const panel = ui.panel({ layout: portraitBox({ x: 240, y: 130, w: 800, h: 470 }, 551), res: 1.5, modal: true });
    let first = 0;
    const done = result => {
      panel.close();
      resolve(result);
    };
    panel.dismiss = () => done(null);
    function paint(p) {
      const { w, h } = panel;
      const portrait = game.stage.layout.portrait;
      const columns = portrait ? 2 : 5;
      const perPage = portrait ? 6 : 10;
      const page = Math.floor(first / perPage);
      const pages = Math.ceil(items.length / perPage);
      const step = portrait ? (w - 28) / columns : 150;
      p.sheet(0, 0, w, h - 8);
      p.title(L(['送什麼好呢', 'What to give']), 26, 18, { size: portrait ? 24 : 29 });
      if (pages > 1) p.text(`${page + 1} / ${pages}`, w - 24, 23, { align: 'right', size: 16, weight: 600, color: THEME.soft });
      if (!items.length)
        p.text(
          L([
            '背包裡沒有可以送的禮物。去商店街的禮物小舖看看吧。',
            'There is nothing to give in your bag. Try The Gift Nook on the shopping street.',
          ]),
          30,
          110,
          { size: 18, color: THEME.soft, maxW: w - 60 },
        );
      const start = page * perPage;
      items.slice(start, start + perPage).forEach((id, i) => {
        const x = (portrait ? 18 : 30) + (i % columns) * step;
        const y = (portrait ? 71 : 92) + Math.floor(i / columns) * (portrait ? 133 : 150);
        const width = portrait ? step - 8 : 138, height = portrait ? 124 : 138;
        const size = portrait ? 65 : 76, left = x + (width - size) / 2;
        const def = GIFTS[id] ?? CLOTHES[id];
        p.card(x, y, width, height, { r: 18, fill: '#fffaf1', shadow: 0.1 });
        if (GIFTS[id]) drawItemIcon(p.g, def.icon, left, y + 8, size);
        else {
          p.g.save();
          p.g.translate(left, y + 8);
          drawGarmentIcon(p.g, id, size, null, drawMannequin);
          p.g.restore();
        }
        p.text(L(def.name), x + width / 2, y + size + 14, { size: portrait ? 15 : 14, weight: 700, align: 'center', maxW: width - 8, lineH: 18 });
        p.chip('×' + s.bag[id], x + width - 42, y + 8, { color: THEME.violet, size: 13, h: 20, padX: 7 });
        p.hit(x, y, width, height, () => done(id), { r: 18, label: L(def.name) + ' ×' + s.bag[id] });
      });
      const foot = h - 74;
      if (pages > 1) {
        const turn = offset => { first = start + offset * perPage; panel.paint(paint); };
        const width = portrait ? (w - 176) / 2 : 165;
        p.button(18, foot, width, 52, L(['上一頁', 'Previous']), () => turn(-1), { disabled: !page, size: 16 });
        p.button(26 + width, foot, width, 52, L(['下一頁', 'Next']), () => turn(1), { disabled: page + 1 >= pages, size: 16 });
      }
      p.button(portrait ? w - 142 : 620, foot, portrait ? 124 : 150, 52, L(['算了', 'Never mind']), () => done(null), { kind: 'dark', size: 16 });
    }
    panel.paint(paint);
  });
}

/** Choose where to go on a date. Resolves with the spot, or null. */
function datePicker(game, girl) {
  const { ui, L } = game,
    s = game.state;
  const progress = dateProgress(s, girl);
  return new Promise(resolve => {
    const panel = ui.panel({ layout: portraitBox({ x: 390, y: 150, w: 500, h: 420 }, 474), res: 1.5, modal: true });
    const done = result => {
      panel.close();
      resolve(result);
    };
    panel.dismiss = () => done(null);
    panel.paint(p => {
      const portrait = game.stage.layout.portrait;
      const { w, h } = panel;
      const inset = portrait ? 16 : 30;
      p.sheet(0, 0, w, h - 8);
      p.title(L(['想去哪裡？', 'Where to?']), 30, 18);
      const hint = progress.step === 'second'
        ? ['赴約可收藏紀念物，換個地方也能保留約定。', 'Collect a keepsake here, or save the promise for later.']
        : progress.step === 'first'
          ? ['她今天有話想問你。你的回答會改變下次的約定。', 'Your answer today decides where she invites you next.']
          : ['每次約會花費 20 體力和一個時段。', 'A date takes 20 energy and one part of the day.'];
      p.text(L(hint), inset, 64, { size: portrait ? 16 : 15, color: THEME.soft, maxW: w - 2 * inset });
      DATE_SPOTS.forEach((spot, i) => {
        const closed = !PLACES[spot.id].night && s.slot >= 3,
          poor = s.money < spot.cost;
        const promised = progress.step === 'second' && progress.scene.spot === spot.id;
        const label = promised ? L(['赴約', 'Our promise']) + ' · ' + L(spot.name) : L(spot.name);
        p.button(inset, (portrait ? 123 : 94) + i * 66, w - 2 * inset, portrait ? 60 : 54, label, () => done(spot), {
          kind: promised || progress.step !== 'second' ? 'primary' : 'plain',
          color: promised ? THEME.rose : THEME.pink,
          disabled: closed || poor,
          sub: spot.cost ? `¥ ${spot.cost}` : L(['免費', 'Free']),
          size: 18,
          r: 18,
        });
      });
      p.button(portrait ? inset : 320, portrait ? 395 : 356, portrait ? w - 2 * inset : 150, portrait ? 54 : 44, L(['算了', 'Never mind']), () => done(null), { kind: 'dark', size: 16 });
    });
  });
}

// ------------------------------------------------------------------ wishes

function wishGranted(game, girl, gain) {
  const { L, world } = game;
  world.effect('heart');
  game.audio.play('heart');
  game.toast(`${L(HEROINES[girl].name)} · ${L(['心願達成', 'Wish granted'])} ♥ +${gain}`, 'good');
}

// ------------------------------------------------------------------ focus challenge

const FOCUS_NOTE = {
  perfect: ['完美專注！收穫 ×1.5', 'Perfect focus! Gains ×1.5'],
  good: ['狀態不錯！收穫 ×1.2', 'Good focus! Gains ×1.2'],
};

/**
 * A short timing challenge before practice or work: a marker sweeps along a
 * track, and stopping it inside the bright band raises what the activity
 * gives. Tap, Space or Enter stops it; "Just do it" skips the challenge.
 * Resolves with 'perfect', 'good' or 'ok'.
 */
export function focusChallenge(game, act) {
  const { ui, stage, L } = game;
  return new Promise(resolve => {
    const TY = 128;
    const trackLeft = () => game.stage.layout.portrait ? 28 : 50;
    // Where the bands sit changes every time, so it cannot be learned by rhythm alone.
    const centre = 0.25 + Math.random() * 0.5,
      perfect = 0.055,
      good = 0.15;
    const panel = ui.panel({ layout: portraitBox({ x: (W - 560) / 2, y: 236, w: 560, h: 250 }, 266), res: 1.5, modal: true });
    let finished = false,
      t = Math.random() * 2,
      result = null;
    const keysBefore = ui.keys;
    const speed = 0.62 + Math.random() * 0.18;
    const marker = stage.rect(panel.node, 0x2b2140, 6, 46);
    marker.y = TY - 9;
    const pos = () => 1 - Math.abs(((t * speed) % 2) - 1);

    const finish = outcome => {
      if (finished) return;
      finished = true;
      stop();
      ui.keys = keysBefore;
      result = outcome;
      paint();
      stage.wait(outcome === 'ok' ? 0.05 : 0.45).then(() => {
        panel.close();
        resolve(result);
      });
    };
    const judge = () => {
      const d = Math.abs(pos() - centre);
      finish(d <= perfect ? 'perfect' : d <= good ? 'good' : 'ok');
    };

    function paint() {
      panel.paint(p => {
        const g = p.g;
        const PW = panel.w, PH = panel.h;
        const TX = trackLeft(), TW = PW - TX * 2;
        p.sheet(0, 0, PW, PH - 8, { accent: THEME.violet });
        p.text(L(act.name), PW / 2, 22, { size: 24, weight: 800, align: 'center', family: SERIF });
        p.text(
          result
            ? L(result === 'perfect' ? ['完美！', 'Perfect!'] : result === 'good' ? ['不錯！', 'Good!'] : ['一般般', 'So-so'])
            : L(['在光帶裡點一下，集中精神', 'Tap inside the bright band to focus']),
          PW / 2,
          66,
          { size: 16, weight: 700, color: result === 'perfect' ? THEME.rose : THEME.soft, align: 'center' },
        );
        g.fillStyle = rgba('#2b2a4a', 0.12);
        g.fill(rrect(TX, TY, TW, 28, 14));
        g.fillStyle = rgba(THEME.sky, 0.55);
        g.fill(rrect(TX + (centre - good) * TW, TY, good * 2 * TW, 28, 10));
        g.fillStyle = rgba(THEME.rose, 0.9);
        g.fill(rrect(TX + (centre - perfect) * TW, TY, perfect * 2 * TW, 28, 8));
        if (!result) {
          p.hit(0, 0, PW, 182, judge, { label: L(['專注', 'Focus']) });
          p.button(PW / 2 - 90, 186, 180, game.stage.layout.portrait ? 54 : 40, L(['直接開始', 'Just do it']), () => finish('ok'), { kind: 'plain', size: 15 });
        }
      });
    }
    panel.blank = judge;
    ui.keys = key => {
      if (key === ' ' || key === 'Enter') judge();
    };
    const positionMarker = () => {
      const left = trackLeft();
      marker.x = left + pos() * (panel.w - 2 * left) - 3;
    };
    const stop = stage.onTick(dt => {
      t += dt;
      positionMarker();
    });
    paint();
    positionMarker();
  });
}
