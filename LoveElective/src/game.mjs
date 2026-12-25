import { normalizeSnapshots } from './snapshots.mjs';
import { unread } from './bonds.mjs';
// The game object shared by every screen: engine stage, scene, interface,
// current save, language, and the small pieces all screens use (top bar,
// pop-up messages, portraits, fades).
import { createStage, W, H } from './engine/stage.mjs';
import { createUI, THEME, SERIF } from './engine/ui.mjs';
import { createWorld } from './engine/world.mjs';
import { createAudio } from './audio.mjs';
import { drawFigure, FIGURE_TOP } from './art/figure.mjs';
import { paintPortrait } from './art/character-art.mjs';
import { loadItemArt } from './art/icons.mjs';
import { rgba, ellipse, rrect } from './art/draw.mjs';
import { NAVY, IVORY, GOLD, PEACH, glint, mark, seal } from './art/campus-ui.mjs';
import { HEROINES } from './data/cast.mjs';
import { avatarKey, characterSpec } from './art/story-looks.mjs';
import { SLOTS_OF_DAY, WEEKDAYS, DAYS_IN_TERM, DATE_SPOTS } from './data/places.mjs';
import { GIFTS, STYLES } from './data/items.mjs';
import * as sim from './sim.mjs';
import { inbox } from './messages.mjs';
import { readStorage, writeStorage, readPreferences } from './storage.mjs';
import { takeFirstEveningNotice } from './first-evening.mjs';
import { createMemoryScenes } from './memory-scenes.mjs';
import { alreadyRecorded } from './term-receipt.mjs';

const SAVE_KEY = 'love-elective-save-v1';
const PREFS_KEY = 'love-elective-prefs-v1';
const MEMORIES_KEY = 'love-elective-memories-v1';
const QINGGE_BRANCH_KEY = 'love-elective-qingge-branch-v1';

export async function createGame(parent, options) {
  const [stage] = await Promise.all([createStage(parent, options), loadItemArt()]);
  const world = createWorld(stage);
  const uiLayer = stage.group();
  const ui = createUI(stage, uiLayer);
  const curtain = stage.rect(stage.overlay, 0x1d192a);
  const placeCurtain = () => {
    curtain.scaleX = stage.native.screen.width / W;
    curtain.scaleY = stage.native.screen.height / H;
  };
  placeCurtain();
  stage.onLayout(placeCurtain);
  curtain.alpha = 1;
  const audio = createAudio();
  ui.onTap = () => audio.play('tap');

  const prefs = readPreferences(PREFS_KEY);
  const params = new URLSearchParams(location.search);
  const game = {
    stage,
    world,
    ui,
    audio,
    state: null,
    lang: params.get('lang') ?? prefs.lang ?? (navigator.language?.startsWith('zh') ? 'zh' : 'en'),
    /** Pick the current language from a [中文, English] pair. */
    L: pair => (Array.isArray(pair) ? pair[game.lang === 'zh' ? 0 : 1] : pair),
  };
  audio.setMuted(prefs.muted ?? false);

  game.savePrefs = () => writeStorage(PREFS_KEY, JSON.stringify({ lang: game.lang, muted: audio.muted }));
  game.setLang = (lang, persist = true) => {
    game.lang = /^zh(?:[-_]|$)/i.test(lang) ? 'zh' : 'en';
    document.documentElement.lang = game.lang === 'zh' ? 'zh-TW' : 'en';
    document.title = game.L(['心動選修課', 'Love Elective']);
    const description = game.L([
      '心動選修課：點選或輕觸畫面操作，按空白鍵或換行鍵繼續對話。',
      'Love Elective: click or tap to play. Press Space or Enter to continue.',
    ]);
    parent.setAttribute('aria-label', description);
    stage.canvasElement.setAttribute('aria-label', description);
    if (persist) game.savePrefs();
  };
  game.setLang(game.lang, false);

  // ---- saving
  const activeSlot = () => {
    const state = sim.deserialize(readStorage(SAVE_KEY) ?? '');
    return alreadyRecorded(state, game.memories) ? null : state;
  };
  game.hasSave = () => !!activeSlot();
  game.save = () => {
    if (!game.state) return false;
    const saved = writeStorage(SAVE_KEY, sim.serialize(game.state));
    if (!saved && !game.saveFailed) {
      game.toast(game.L(['無法儲存進度，請先別離開遊戲。', 'Could not save. Keep the game open.']), 'bad');
    }
    if(saved && !game.memoryScenes.collect(game.state) && !game.albumWarning) {
      game.albumWarning=true;
      game.toast(game.L(['學期已儲存，光影集待重試。','Term saved. Album update pending.']),'bad');
    }
    game.saveFailed = !saved;
    return saved;
  };
  game.load = () => {
    game.state = activeSlot();
    game.memoryScenes.importCompleted(game.state);
    return !!game.state;
  };
  // Each replay loads a fresh copy of the bookmark, which survives the end of a term.
  game.saveQinggeBranch = () => writeStorage(QINGGE_BRANCH_KEY, sim.serialize(game.state));
  game.readQinggeBranch = () => {
    const snapshot = sim.deserialize(readStorage(QINGGE_BRANCH_KEY) ?? '');
    return snapshot?.girls.qingge?.chapter === 2 && !snapshot.finale ? snapshot : null;
  };
  /** Start a term, with one of the perks earned in earlier terms if one was chosen. */
  game.newGame = perk => {
    game.state = sim.newGame({ perk });
    // A print may carry a former outfit, but it grants no clothes to the new term.
    if (game.memories.photos?.length) {
      game.state.snapshots = structuredClone(game.memories.photos);
      normalizeSnapshots(game.state);
    }
  };

  // ---- memories kept between terms: endings, achievements and perks
  game.memories = sim.readMemories(readStorage(MEMORIES_KEY) ?? '');
  game.saveMemories = (album = game.memories) => writeStorage(MEMORIES_KEY, JSON.stringify(album));
  game.memoryScenes = createMemoryScenes(readStorage, writeStorage);
  game.importMemoryScenes = () => game.memoryScenes.importCompleted(sim.deserialize(readStorage(SAVE_KEY) ?? ''));

  /** Today's wish in a few words, e.g. "想要：熱可可". */
  game.wishText = w => {
    const L = game.L;
    if (w.kind === 'gift') return `${L(['想要', 'Wants'])}: ${L(GIFTS[w.item].name)}`;
    if (w.kind === 'date') return `${L(['想去', 'Would love'])}: ${L(DATE_SPOTS.find(d => d.id === w.spot).name)}`;
    if (w.kind === 'style') return `${L(['想看你穿', 'Wants to see you in'])}: ${L(STYLES[w.style])}${L(['風', ' style'])}`;
    const approach = { closer: ['你主動一點', 'you to be bolder'], steady: ['自然地聊聊', 'an easy talk'], space: ['安靜地待著', 'some quiet company'] };
    return `${L(['想要', 'Wants'])}: ${L(approach[w.approach])}`;
  };
  game.clearSave = () => {
    game.state = null;
    return writeStorage(SAVE_KEY, '');
  };

  // ---- characters
  /** The description the character painter needs for the hero or a senior, as currently dressed. */
  game.spec = (who, expr = 'normal', s = game.state) => characterSpec(who, expr, s);

  const faces = new Map();
  /** A square head-and-shoulders portrait as a canvas, for drawing into panels. `change` overrides parts of the look. */
  game.face = (who, expr = 'smile', change) => {
    const spec = { ...game.spec(who, expr), ...change },
      key = avatarKey(spec);
    let c = faces.get(key);
    if (!c) {
      if (faces.size > 80) faces.clear();
      c = document.createElement('canvas');
      c.width = c.height = 160;
      const g = c.getContext('2d');
      if (who !== 'hero' || !paintPortrait(g, who, 0, 0, 160, 160, spec)) {
        g.scale(160 / 256, 160 / 256);
        g.translate(-72, -(FIGURE_TOP + 43));
        drawFigure(g, spec);
      }
      faces.set(key, c);
    }
    return c;
  };

  /** Draw a character portrait in a compact paper frame. */
  game.avatar = (p, who, x, y, size, { ring, expr, spec = game.spec(who, expr) } = {}) => {
    const g = p.g;
    const tint = ring ?? (who === 'hero' ? THEME.sky : HEROINES[who].color);
    const radius = Math.round(size * .23);
    const frame = rrect(x, y, size, size, radius);
    g.save();
    g.clip(frame);
    g.fillStyle = rgba(tint, .22);
    g.fillRect(x, y, size, size);
    if (!paintPortrait(g, who, x, y, size, size, spec)) p.image(game.face(who, expr, spec), x, y, size, size);
    g.restore();
    g.lineWidth = Math.max(1.5, size * .045);
    g.strokeStyle = tint;
    g.stroke(frame);
  };

  // ---- fades
  game.fadeOut = (seconds = 0.35) => {
    stage.overlay.setChildIndex(curtain, stage.overlay.numChildren - 1);
    return stage.tween(curtain, { alpha: 1 }, seconds, { ease: 'in' });
  };
  game.fadeIn = (seconds = 0.45) => stage.tween(curtain, { alpha: 0 }, seconds, { ease: 'out' });

  // ---- pop-up messages
  const toasts = [];
  /** Show a short message near the top of the screen. tone: 'good' | 'bad' | 'info'. */
  game.toast = (text, tone = 'info', placement = 'center') => {
    // Keep the centre of the portrait clear when a choice lands.
    const story = placement === 'story';
    const color = tone === 'good' ? THEME.rose : tone === 'bad' ? THEME.soft : THEME.violet;
    const row = toasts.length;
    const panel = ui.panel({ res: 1.25, layout: ({portrait,w}) => portrait
      ? {x: 6, y: (story ? 8 : 74) + row * 46, w: w-12, h: 46}
      : {x: story ? W - 650 : (W - 620) / 2, y: (story ? 30 : 92) + row * 58, w: 620, h: 52} });
    panel.paint(p => {
      if (stage.layout.portrait) {
        const font = Math.min(16, Math.max(13, Math.floor(16*(panel.w-50)/p.measure(text,16,700))));
        const width = Math.min(panel.w - 4, p.measure(text, font, 700)+46);
        const left = story ? panel.w - width - 2 : (panel.w-width)/2;
        p.card(left, 3, width, 40, { fill:'#18223cee',stroke:GOLD,r:16,shadow:0 });
        glint(p.g,left+17,23,6,tone==='bad'?PEACH:GOLD);
        const multiline = p.measure(text,font,700)>width-36;
        p.text(text,left+27,multiline?5:12,{size:font,maxW:width-35,lineH:17,weight:700,color:IVORY});
        return;
      }
      const w = Math.min(600, p.measure(text, 19, 700) + 56);
      const x = story ? 610 - w : (620 - w) / 2;
      p.card(x, 4, w, 42, { r: 18, fill: story ? '#1c233fe8' : rgba(THEME.paper, 0.96),
        stroke: story ? '#ffe2aeac' : THEME.line, shadow: .22 });
      if (story) glint(p.g, x + 22, 25, 8, tone === 'bad' ? PEACH : GOLD);
      else {
        p.g.fillStyle = color;
        p.g.fill(ellipse(x + 22, 25, 6, 6));
      }
      p.text(text, x + w / 2 + 8, 13, { size: 19, weight: 700, color: story ? IVORY : THEME.ink, align: 'center' });
    });
    toasts.push(panel);
    panel.node.alpha = 0;
    stage
      .tween(panel.node, { alpha: 1 }, 0.2)
      .then(() => stage.wait(1.7))
      .then(() => stage.tween(panel.node, { alpha: 0 }, 0.35))
      .then(() => {
        toasts.splice(toasts.indexOf(panel), 1);
        panel.close();
      });
  };

  // ---- top bar
  let hud = null;
  /** Show or refresh the bar with the date, energy, money and the phone button. */
  game.showHud = onPhone => {
    const s = game.state,
      c = sim.clock(s),
      L = game.L;
    const newMessage = inbox(s).some(item => !item.read) || unread(s).length > 0;
    hud ??= ui.panel({ layout: ({w})=>({x:0,y:0,w,h:76}), res:1.6, track:'#4a5263' });
    if (onPhone !== undefined) hud.onPhone = onPhone;
    hud.paint(p => {
      const g = p.g, light = SLOTS_OF_DAY[c.slot].light;
      const clockTint = light === 'night' ? '#c5d6ff' : light === 'dusk' ? PEACH : GOLD;
      if (stage.layout.portrait) {
        const w = hud.w, end = w - (hud.onPhone ? 80 : 10);
        p.card(10,9,end-10,57,{fill:p.gradient(10,end-10,'#162136f5','#303756f2'),stroke:GOLD,r:17,shadow:.17});
        if (light==='night') mark(g,'moon',34,36,27,clockTint);
        else { g.fillStyle=clockTint;g.fill(ellipse(34,36,8,8));
          for(let i=0;i<8;i++)glint(g,34+Math.cos(i*.7854)*13,36+Math.sin(i*.7854)*13,2.2,clockTint);
        }
        p.text(L(['第 '+c.day+' 天','Day '+c.day])+' / '+DAYS_IN_TERM,55,14,{size:16,weight:700,color:IVORY});
        p.text(L(WEEKDAYS[c.weekday])+' · '+L(SLOTS_OF_DAY[c.slot].name),55,39,{size:14,color:clockTint});
        const x = end-149;
        p.text(L(['體力','Energy']),x,16,{size:14,color:IVORY});
        p.text(String(s.energy),x+81,15,{size:15,color:IVORY,align:'right',weight:700});
        p.bar(x,41,81,7,s.energy,100,{color:s.energy<25?'#ff978a':'#92e2bb'});
        p.text('¥',end-34,15,{size:15,align:'center',color:GOLD,weight:700});
        p.text(String(s.money),end-34,34,{size:16,align:'center',color:IVORY,weight:650});
        if(hud.onPhone) {
          const label=L(newMessage?['手機 · 新訊息','Phone · New message']:['手機','Phone']);
          p.card(w-70,9,60,57,{fill:newMessage?'#ffddd8':IVORY,stroke:GOLD,r:16,shadow:.17});
          mark(g,newMessage?'letter':'phone',w-40,27,23,newMessage?'#8b244b':NAVY);
          p.text(L(['手機','Phone']),w-40,39,{size:14,align:'center',weight:700,color:NAVY});
          if(newMessage){g.fillStyle='#e6506c';g.fill(ellipse(w-18,15,6,6));}
          p.hit(w-70,9,60,57,hud.onPhone,{label});
        }
        return;
      }
      p.card(34, 12, 664, 52, { fill: p.gradient(34, 664, NAVY, '#30415c'), stroke: GOLD, r: 18, shadow: .26 });
      // A day/night dial keeps the time legible without relying on colour.
      g.fillStyle = NAVY;
      g.fill(ellipse(52, 38, 32, 32));
      g.strokeStyle = GOLD;
      g.lineWidth = 1.25;
      g.stroke(ellipse(52, 38, 31, 31));
      g.strokeStyle = rgba(clockTint, .42);
      g.stroke(ellipse(52, 38, 27, 27));
      if (light === 'night') mark(g, 'moon', 52, 38, 34, clockTint);
      else {
        g.fillStyle = clockTint;
        g.fill(ellipse(52, 38, 9, 9));
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4;
          glint(g, 52 + Math.cos(angle) * 15, 38 + Math.sin(angle) * 15, i % 2 ? 2.5 : 4, clockTint);
        }
      }
      glint(g, 77, 19, 5, IVORY);
      p.text(L(['第', 'Day ']) + c.day + L([' 天', '']) + ' / ' + DAYS_IN_TERM, 99, 25, { size: 18, weight: 600, color: IVORY });
      p.text(L(WEEKDAYS[c.weekday]) + ' · ' + L(SLOTS_OF_DAY[c.slot].name), 217, 26, { size: 16, weight: 500, color: clockTint });
      for (const x of [361, 571]) {
        g.fillStyle = rgba(GOLD, .38);
        g.fillRect(x, 25, 1, 26);
        glint(g, x + .5, 38, 3.5);
      }
      p.text(L(['體力', 'Energy']), 378, 27, { size: 15, weight: 500, color: IVORY });
      p.bar(442, 34, 74, 8, s.energy, 100, { color: s.energy < 25 ? '#ff938a' : '#94ddb9' });
      p.text(String(s.energy), 555, 25, { size: 18, weight: 600, color: IVORY, align: 'right' });
      g.fillStyle = GOLD;
      g.fill(ellipse(597, 38, 12, 12));
      p.text('¥', 597, 27, { size: 17, weight: 700, color: NAVY, family: SERIF, align: 'center' });
      p.text(String(s.money), 617, 25, { size: 18, weight: 600, color: IVORY });
      if (hud.onPhone) {
        const label = L(newMessage ? ['手機 · 新訊息', 'Phone · New message'] : ['手機', 'Phone']);
        const size = newMessage ? 16 : 18, width = p.measure(label, size, 600) + 85, x = W - width - 22;
        const ink = newMessage ? '#923959' : NAVY;
        p.card(x, 12, width, 52, { fill: p.gradient(x, width, IVORY, newMessage ? '#ffe0dc' : '#ffeeca'), stroke: GOLD, r: 18, shadow: .2 });
        seal(g, newMessage ? 'letter' : 'phone', x + 29, 38, 21, ink, IVORY);
        p.text(label, x + 59, newMessage ? 27 : 25, { size, color: ink, weight: 600 });
        glint(g, W - 36, 38, 6, '#b78157');
        if (newMessage) {
          g.fillStyle = '#e95573';
          g.fill(ellipse(x + 44, 22, 6, 6));
          glint(g, x + 44, 22, 4, IVORY);
        }
        p.hit(x, 12, width, 52, hud.onPhone, { label });
      }
    });
    hud.node.visible = true;
    if (takeFirstEveningNotice(s)) {
      game.toast(L(['林夏傳來一則新訊息', 'A new message from Lin Xia']), 'good');
      game.save();
    }
  };
  game.hideHud = () => {
    if (hud) hud.node.visible = false;
  };

  stage.start();
  return game;
}

export { W, H, sim };
