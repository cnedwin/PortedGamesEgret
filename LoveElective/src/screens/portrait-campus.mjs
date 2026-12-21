// Campus stops follow the portrait illustration. The same coordinates drive
// the tap targets, the destination badges and the walk to the next building.
import { SERIF, THEME } from '../engine/ui.mjs';
import { ellipse, rgba, rrect } from '../art/draw.mjs';
import { NAVY, IVORY, GOLD, PEACH, glint, letterhead, mapLabel, mark, seal } from '../art/campus-ui.mjs';
import { HEROINES } from '../data/cast.mjs';
import { PLACES } from '../data/places.mjs';
import { stopwatch } from '../art/lap-photo.mjs';
import { FIRST_EVENING, firstEveningTime } from '../first-evening.mjs';
import { BAILU_ZERO_TITLE } from '../data/bailu-zero.mjs';
import * as sim from '../sim.mjs';

const stops = {
  dorm: [.23, .16], rooftop: [.77, .16],
  library: [.25, .275], street: [.75, .275],
  classroom: [.23, .41], field: [.77, .41],
  artroom: [.25, .525], musicroom: [.75, .525],
  lab: [.23, .643], cafe: [.77, .643],
  gate: [.50, .75],
};

function centre(id, { w, h }) {
  const [x, y] = stops[id];
  // Even the smallest display leaves room for both a letter and tonight’s
  // appointment. On longer screens the foreground path is intentionally clear.
  const top = Math.max(111, h * .16);
  const end = Math.min(h * .75, h - 218);
  // Reserve six non-intersecting rows even with a tall system inset.
  const row = Math.round((y - .16) / .59 * 5);
  const centreY = Math.min(end - (5 - row) * 57,
    Math.max(top + row * 57, top + (end - top) * (y - .16) / .59));
  return [Math.round(w * x), Math.round(centreY)];
}

export function portraitEntrance(id, layout) {
  const [x, y] = centre(id, layout);
  const offset = id === 'gate' ? 118 : x < layout.w / 2 ? 88 : -88;
  return [x + offset, y + 18];
}

function fit(p, text, room, size = 16, weight = 600) {
  return Math.min(size, Math.floor(size * room / Math.max(1, p.measure(text, size, weight))));
}

export function drawStop(p, game, id, { open, here, faces=here, lap=false, story, current, go }) {
  const { g } = p;
  const { state, L, stage } = game;
  const [x, y] = centre(id, stage.layout);
  const name = L(PLACES[id].name);
  const faceSpace = faces.length ? 10 + 20 * faces.length + (lap?27:0) : 0;
  const space = Math.min(198, Math.floor(stage.layout.w * .45) - 7);
  const compact = game.lang === 'en' ? ({ rooftop: 'Observatory', street: 'Shops' }[id] ?? name) : name;
  const room = space - 51 - faceSpace;
  const stack = faces.length > 0 && fit(p, compact, room) < 14;
  const size = Math.max(13, fit(p, compact, stack ? space - 51 : room, 16));
  const width = Math.ceil(p.measure(compact, size, 600)) + 51 + (stack ? 0 : faceSpace);
  const top = y - 21 - (stack ? 8 : 0);
  const color = mapLabel(p, id, x, top, width, { open, story, current });
  p.text(compact, x - width / 2 + 42, top + 21 - size * .65, { color, size, weight: 600 });
  if (!open) {
    const label = L(['夜間關閉', 'Closed at night']);
    p.chip(label, x - p.measure(label, 13, 700) / 2 - 10, y + 19, { size: 13, h: 21, color: NAVY });
    return;
  }
  const left = stack ? x - faceSpace / 2 : x + width / 2 - faceSpace - 4;
  const ay = stack ? y + 3 : y - 13;
  if(lap)stopwatch(g,left+42,ay+14,11);
  faces.forEach((girl, i) => {
    const ax = left + i * 20;
    if (lap || state.girls[girl].met) game.avatar(p, girl, ax, ay, 26);
    else {
      g.fillStyle = rgba(NAVY, .84);
      g.fill(ellipse(ax + 13, ay + 13, 13, 13));
      p.text('?', ax + 13, ay + 1, { color: IVORY, size: 18, weight: 700, align: 'center', family: SERIF });
    }
    if (sim.wishFor(state, girl)) {
      p.heart(ax + 3, ay + 23, 8, IVORY);
      p.heart(ax + 3, ay + 23, 6, '#dc3768');
    }
    if (sim.chapterAt(state, girl, id)) {
      glint(g, ax + 22, ay + 2, 10, NAVY);
      glint(g, ax + 22, ay + 2, 8, '#ffe083');
    }
  });
  const hitW = Math.max(width + 5, 135);
  p.hit(x - hitW / 2, y - 27, hitW, 56, () => go(id), {
    label: [name, ...here.map(girl => state.girls[girl].met ? L(HEROINES[girl].name) : '?')].join(' · '),
  });
}

// Keep the map readable and the invitation actions near the thumb. The two
// notices use separate rows so both can be opened without dismissing either.
import { plan } from '../life.mjs';
import { days } from '../data/life.mjs';
export function drawNotices(p, game, { dateId, firstMeeting, meetingAction, letter, item, available, go, phone }) {
  const { L, state } = game;
  const { w, h } = game.stage.layout;
  const width = Math.min(w - 20, 510), x = (w - width) / 2;
  const notice = { r: 16, fill: rgba(NAVY, .96), stroke: GOLD, shadow: .25 };
  let y = h - 10;
  if (meetingAction) {
    y -= 112;
    p.card(x, y, width, 112, notice);
    game.avatar(p, FIRST_EVENING.girl, x + 11, y + 8, 43);
    const time = L(firstEveningTime(firstMeeting)) + ' · ' + L(FIRST_EVENING.venue);
    const task = L(FIRST_EVENING.task);
    p.text(time, x + 64, y + 6, { size: fit(p, time, width - 78, 16), weight: 600, color: GOLD });
    p.text(task, x + 64, y + 29, { size: 15, color: IVORY });
    const split = Math.round(width * .36);
    p.button(x + 6, y + 54, split - 8, 52, L(['查看消息', 'Read message']), () => phone('messages'), { size: 15, kind: 'dark' });
    p.button(x + split + 3, y + 54, width - split - 9, 52, L(meetingAction), () => go('first-evening'), { kind: 'primary', size: 16 });
  } else if (dateId) {
    const m=plan(state,dateId);
    y-=72;
    p.card(x,y,width,72,notice);
    game.avatar(p,dateId,x+10,y+12,46);
    const sub=L(m.status==='yes'?m.when:days[dateId].title);
    p.text(L(HEROINES[dateId].name),x+64,y+9,{size:17,weight:700,color:GOLD});
    p.text(sub,x+64,y+36,{size:fit(p,sub,width-194,15),color:IVORY});
    p.button(x+width-119,y+9,110,54,L(['查看約定','Plans']),()=>go('plans:'+dateId),{kind:'primary',size:16});
  } else if (item || available.length) {
    y -= 72;
    p.card(x, y, width, 72, notice);
    if (item) game.avatar(p, item.girl, x + 12, y + 13, 46);
    else seal(p.g, 'date', x + 36, y + 36, 22, GOLD, NAVY);
    const heading = item ? L(HEROINES[item.girl].name) : L(['課餘邀約', 'Social invitations']);
    const note = item ? L(['傳來了新訊息', 'Sent you a message']) : L([available.length + ' 段約定可繼續', available.length + ' invitations ready']);
    p.text(heading, x + 69, y + 9, { size: fit(p, heading, width - 230, 18), color: GOLD, weight: 600 });
    p.text(note, x + 69, y + 37, { size: fit(p, note, width - 230, 15), color: IVORY });
    p.button(x + width - 151, y + 9, 142, 54, item ? L(['讀取訊息','Read message']) : L(['查看邀約','View invitations']),
      () => phone(item ? undefined : 'social'), { kind: 'primary', size: 16 });
  }
  if (letter.unlocked && !letter.complete) {
    y -= 64;
    p.card(x, y, width, 58, notice);
    const title = L(BAILU_ZERO_TITLE);
    const hint = `${letter.stage + 1}/5 · ${L(letter.next.name)}`;
    p.text(title, x + 16, y + 6, { size: fit(p, title, width - 184, 16), weight: 600, color: GOLD });
    p.text(hint, x + 16, y + 29, { size: fit(p, hint, width - 184, 15), color: IVORY });
    p.button(x + width - 155, y + 3, 150, 52, L(state.bailuZero.playback ? ['繼續特別篇', 'Resume interlude'] : ['前往特別篇', 'Go to interlude']),
      () => go('bailu-zero'), { kind: 'primary', size: 16 });
  }
  if (y < h - 10) return;
  y = h - 81;
  const title = L(['選擇想去的地方', 'Choose where to go']);
  const legend = L(['金星代表新故事', 'Gold star: a new story']);
  const wish = L(['粉紅愛心代表今日心願', 'Pink heart: a wish today']);
  p.card(x, y, width, 68, notice);
  mark(p.g, 'arrow', x + 24, y + 18, 17, IVORY);
  p.text(title, x + 42, y + 6, { size: 17, weight: 700, color: IVORY });
  glint(p.g, x + 24, y + 47, 9, GOLD);
  p.text(legend, x + 42, y + 37, { size: 14, color: GOLD });
  p.heart(x + width / 2, y + 47, 8, PEACH);
  p.text(wish, x + width / 2 + 14, y + 37, { size: 14, color: '#ffccc4' });
}

/** Anchor interaction sheets below the portrait, keeping the scenery visible above. */
export function bottomSheet(height) {
  return ({ w, h }) => {
    const width = Math.min(500, w - 24);
    return { x: (w - width) / 2, y: h - height - 10, w: width, h: height };
  };
}

export function portraitBox(landscape, height, maxWidth = 480) {
  return ({ portrait, w, h }) => {
    if (!portrait) return landscape;
    const width = Math.min(w - 24, maxWidth);
    return { x: (w - width) / 2, y: (h - height) / 2, w: width, h: height };
  };
}

export function drawPeople(p, game, id, here, evening, done) {
  const { w, h } = p.panel, { L, state } = game;
  p.sheet(0, 0, w, h - 3);
  letterhead(p, w, 62);
  seal(p.g, id, 37, 31, 21, IVORY, NAVY);
  p.text(L(PLACES[id].name), 72, 15, { size: 22, family: SERIF, color: IVORY, weight: 650 });
  if (!here.length) {
    const hint = evening ? FIRST_EVENING.task : ['這裡暫時沒有認識的人。', 'Nobody you know is here right now.'];
    glint(p.g, 25, 85, 6, THEME.gold);
    p.text(L(hint), 43, 74, { size: 16, color: THEME.soft });
    return 105;
  }
  const one = here.length === 1;
  const stride = (w - 22) / here.length;
  here.forEach((girl, i) => {
    const x = 14 + stride * i, width = stride - 6;
    const name = L(HEROINES[girl].name);
    const ax = one ? x + 9 : x + (width - 42) / 2;
    p.card(x, 72, width, one ? 66 : 75, { fill: '#fff2ec', stroke: '#e1b4ae', shadow: 0 });
    game.avatar(p, girl, ax, one ? 80 : 77, one ? 50 : 42);
    if (one) {
      p.text(name, x + 70, 79, { size: 18, color: NAVY, weight: 650 });
      const role = L(HEROINES[girl].role);
      p.text(role, x + 70, 106, { size: fit(p, role, width - 83, 15, 500), color: THEME.soft });
      mark(p.g, 'arrow', w - 40, 94, 17, THEME.rose);
    } else {
      p.text(name, x + width / 2, 122, { size: fit(p, name, width - 8, 15), align: 'center', weight: 600, color: NAVY });
    }
    if (sim.wishFor(state, girl)) p.heart(ax + 42, 81, 8, '#dd466b');
    p.hit(x, 72, width, one ? 66 : 75, () => done({ type: 'girl', id: girl }), { label: name });
  });
  return one ? 148 : 157;
}

export function actionSheet(game, girl, p, done, { invitation, dateWhy }) {
  const { L, state: s } = game, g = s.girls[girl], h = HEROINES[girl];
  const { w, h: height } = p.panel;
  const room = w - 32, ctx = p.g;
  p.sheet(0, 0, w, height - 4, { accent: h.color });
  letterhead(p, w, 68, h.color);
  p.text(L(h.name), 18, 7, { size: 22, weight: 650, family: SERIF, color: IVORY });
  const role = L(h.role);
  p.text(role, 18, 39, { size: fit(p, role, room, 15, 500), color: GOLD });
  const level = L(sim.relationshipLabel(s,g));
  const width = p.measure(level, 15, 600) + 38;
  p.card(w - width - 14, 8, width, 29, { r: 14, fill: IVORY, stroke: GOLD, shadow: 0 });
  p.heart(w - width + 2, 22, 7, THEME.rose);
  p.text(level, w - 25, 12, { size: 15, weight: 600, align: 'right', color: NAVY });

  p.heart(25, 90, 8);
  p.bar(43, 85, room - 110, 10, g.aff, 100, { color: THEME.rose });
  p.text(g.aff + ' / 100', w - 17, 79, { size: 16, align: 'right', weight: 600, color: NAVY });
  const wish = sim.wishFor(s, girl);
  const note = wish ? game.wishText(wish) : null;
  const knows = g.chats >= 3 || s.perk === 'mindreader';
  const caption = note ?? L(knows ? ['綠色範圍是她覺得自在的距離', 'Green marks her comfort zone'] : ['多聊幾次，就能看出她喜歡的距離', 'Chat more to discover her comfort zone']);
  p.text(caption, w / 2, 104, { size: fit(p, caption, room, 15), weight: 600, align: 'center', color: note ? THEME.rose : THEME.soft });
  const at = v => 89 + (v + 50) * (w - 178) / 100;
  ctx.fillStyle = rgba(NAVY, .12);
  ctx.fill(rrect(at(-50), 133, w - 178, 10, 5));
  if (knows) {
    ctx.fillStyle = rgba(THEME.mint, .77);
    ctx.fill(rrect(at(h.pace[0]), 133, at(h.pace[1]) - at(h.pace[0]), 10, 5));
  }
  ctx.fillStyle = THEME.rose;
  ctx.fill(ellipse(at(g.pull), 138, 8, 8));
  ctx.fillStyle = IVORY;
  ctx.fill(ellipse(at(g.pull), 138, 4, 4));
  p.text(L(['← 留白', '← Space']), 16, 128, { size: 14, color: THEME.soft });
  p.text(L(['靠近 →', 'Closer →']), w - 16, 128, { size: 14, color: THEME.soft, align: 'right' });

  const canChat = sim.canChat(s, girl);
  const prompt = !canChat ? ['這個時段已經聊過了', 'You have already talked this part of the day']
    : sim.socialFollowUpReady(s, girl) ? ['聊天 · 接續上次的約定', 'Chat · continue your shared promise']
      : ['聊天 · 選擇這次的距離', 'Chat · choose your distance this time'];
  glint(ctx, 23, 168, 7, THEME.gold);
  p.text(L(prompt), 38, 157, { size: 15, color: NAVY, weight: 600 });
  const step = (room + 6) / 3;
  const chats = [
    ['space', ['留點餘白', 'Give space'], ['不急著靠近', 'hold back'], THEME.sky],
    ['steady', ['自然相處', 'Stay easy'], ['保持現在的距離', 'keep our pace'], THEME.mint],
    ['closer', ['靠近一步', 'Step closer'], ['主動一點', 'be forward'], THEME.rose],
  ];
  chats.forEach(([approach, name, sub, color], i) => {
    p.button(16 + i * step, 184, step - 6, 60, L(name), () => done({ type: 'chat', approach }),
      { kind: 'primary', color, sub: L(sub), disabled: !canChat, size: 16 });
  });
  const canDate = sim.canDate(s, girl), canGift = sim.canGift(s, girl), canDress = g.aff >= sim.DRESS_AFFECTION;
  const cost = canDate ? L(['會用掉這段時間', 'Uses this part of the day']) : dateWhy;
  p.button(16, 252, room, 59, invitation, () => done({ type: 'date' }),
    { kind: 'primary', disabled: !canDate, sub: cost, size: 17 });

  const half = (room - 8) / 2;
  const giftHint = !canGift ? ['今天已經送過了', 'Already given today']
    : g.dayGain >= sim.DAILY_CAP ? ['好感已滿 · 心願另計', 'Only wishes count']
      : ['今日還可增加 +' + (sim.DAILY_CAP - g.dayGain), 'Daily gain +' + (sim.DAILY_CAP - g.dayGain)];
  p.button(16, 319, half, 58, L(['送禮物', 'Give a present']), () => done({ type: 'gift' }),
    { disabled: !canGift, sub: L(giftHint), size: 16 });
  p.button(24 + half, 319, half, 58, L(['幫她搭配衣服', 'Choose her outfit']), () => done({ type: 'dress' }),
    { disabled: !canDress, sub: canDress ? undefined : L([`好感達到 ${sim.DRESS_AFFECTION}`, `Needs ${sim.DRESS_AFFECTION} affection`]), size: 16 });
  p.button(16, 385, room, 52, L(['下次再聊', 'See you later']), () => done({ type: 'bye' }), { kind: 'dark', size: 17 });
}
