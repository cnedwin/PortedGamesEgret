import { Sprite } from '@egret/engine';
import { createGestures } from '@egret/engine/web/gestures';
import { createDragTrace } from './framing.mjs';
import { plateAngle, TRAVELER_NAME } from './expedition.mjs';
import { INK, BLUE, PAPER, RED, GOLD, fill, line, oval, landscape, impression, skiff, griddle } from './scroll-prints.mjs';

export const WIDTH = 400;
export const HEIGHT = 860;
const SONG = 'Songti SC, Source Han Serif SC, Noto Serif CJK SC, serif';
const SANS = 'PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif';
const COOKING = {
  raw: ['下锅', '摊主把铁鏊烧热，递来一碟毛豆腐。'],
  first: ['翻面', '等豆腐边缘煎成金色，再轻轻翻面。'],
  second: ['慢煎中', '再煎一面，让香气透出来。'],
  ready: ['分一碟', '两面金黄，分给同行人尝一口。'],
};

export function createScrollUI(game, actions) {
  function node(parent, x = 0, y = 0) {
    const sprite = parent.addChild(game.scope.use(new Sprite()));
    sprite.x = x;
    sprite.y = y;
    sprite.graphics.smoothing = 0.72;
    return sprite;
  }
  function label(parent, words, x, y, size, color = INK, serif = true, align = 'center') {
    const text = game.text(words, {
      layer: parent, x, y, size, align, color, baseline: 'middle', locale: 'zh',
      fontFamily: serif ? SONG : SANS, fontWeight: serif ? 600 : 500,
    });
    text.touchEnabled = false;
    return text;
  }
  function tap(parent, x, y, w, h, press) {
    const sprite = node(parent, x, y);
    sprite.hitArea = { x: -w / 2, y: -h / 2, width: w, height: h };
    game.onTap(sprite, press);
    return sprite;
  }
  function seal(parent, x, y, words, size = 17) {
    const mark = node(parent, x, y);
    mark.rotation = -4;
    const g = mark.graphics, h = words.length*size+6, w = size+6;
    g.beginFill(RED,0.95).drawRoundRect(-w/2,-h/2,w,h,5).endFill();
    g.lineStyle(0.65,PAPER,0.86).drawRoundRect(-w/2+1.7,-h/2+1.7,w-3.4,h-3.4,4).lineStyle(0);
    for (const [i, char] of [...words].entries()) label(mark,char,0,(i-(words.length-1)/2)*size,size-1,PAPER);
    return mark;
  }
  function rule(g, x, y, length, color = GOLD) {
    for (const sign of [-1,1]) {
      line(g,color,0.65,0.78,x+sign*7,y,x+sign*length,y);
      const cx = x+sign*(length+4);
      fill(g,color,0.86,cx-2,y,cx,y-1.6,cx+2,y,cx,y+1.6);
    }
    fill(g,color,0.95,x-4,y,x,y-2.8,x+4,y,x,y+2.8);
  }
  function button(parent, words, x, y, w, action, primary = false, h = 46) {
    const face = tap(parent, x,y,w,Math.max(h,50),action);
    const g = face.graphics;
    const r = 8;
    const edge = (d) => {
      const l = w/2-d, t = h/2-d;
      return [-l+r,-t, l-r,-t, l,-t+r, l,t-r, l-r,t, -l+r,t, -l,t-r, -l,-t+r, -l+r,-t];
    };
    if (primary) {
      fill(g,0x712718,1,...edge(0));
      fill(g,RED,1,...edge(1));
      fill(g,0xd8573b,0.55,-w/2+2,-h/2+r,-w/2+r,-h/2+2,w/2-r,-h/2+2,w/2-2,-h/2+r,w/2-2,0,-w/2+2,4);
    } else fill(g,PAPER,0.94,...edge(0));
    line(g,primary ? 0xfad697 : GOLD,0.85,0.95,...edge(primary ? 3.25 : 0.5));
    const text = label(face,words,0,-1,h > 50 ? 20 : w < 90 ? 16 : 17,primary ? PAPER : INK);
    return { face, text };
  }
  function medallion(g, r, primary = false) {
    oval(g,0,2,r+1,r+1,0x102614,0.17);
    oval(g,0,0,r,r,primary ? RED : PAPER,0.96);
    const color = primary ? 0xf6cf8c : GOLD;
    g.lineStyle(0.8,color,0.84).drawCircle(0,0,r-3).lineStyle(0);
    for (const a of [0,Math.PI]) {
      g.lineStyle(1.3,color,0.83).drawArc(0,0,r-0.9,a-0.73,a+0.73).lineStyle(0);
    }
  }

  const title = node(game.ui), hud = node(game.ui), overlay = node(game.ui), mist = node(game.ui);
  const titleFade = node(title);
  titleFade.graphics.beginLinearGradientFill(0,0,0,272,[
    { offset: 0, color: PAPER },{ offset: 0.65,color: PAPER,alpha: 0.94 },{ offset: 1,color: PAPER,alpha: 0 },
  ]).drawRect(0,0,WIDTH,276).endFill();
  const titleBrush = node(title,192,108);
  titleBrush.rotation = -2.3;
  const alternate = label(titleBrush,'墨印徽州',0,0,66,INK);
  const markUrl = new URL('../assets/art/huizhou-title.png',import.meta.url).href;
  void game.image(markUrl,{layer:titleBrush,width:342}).then(()=>{
    alternate.visible=false;
  }).catch(error=>{
    if (game.scope.state==='open') console.warn('Title lettering',error);
  });
  seal(title,364,138,'入画',14);
  const chapter = node(title,200,190);
  for (const sign of [-1,1]) {
    line(chapter.graphics,GOLD,0.75,0.89,sign*57,0,sign*103,0);
    const x = sign*51;
    fill(chapter.graphics,RED,1,x-3,0,x,-2.4,x+3,0,x,2.4);
  }
  label(chapter,'雨 后 开 卷',0,-1,17,0x714431);
  const start = button(title,'展 开 游 记',200,709,190,actions.start,true,54);
  for (const d of [-1,1]) {
    const x = d*72;
    line(start.face.graphics,0xffd799,1,0.94,x-5,0,x,-4,x+5,0,x,4,x-5,0);
    oval(start.face.graphics,x,0,1.2,1.2,0xffd799);
  }
  const sound = tap(title,326,795,96,52,actions.sound);
  sound.graphics.beginFill(PAPER,0.9).drawRoundRect(-41,-17,82,34,34).endFill();
  const speaker = node(sound,-20,0);
  fill(speaker.graphics,INK,1,-9,-3,-5,-3,0,-8,0,8,-5,3,-9,3);
  const waves = node(speaker), muted = node(speaker);
  for (const radius of [5,8.5]) waves.graphics.lineStyle(1.2,INK).drawArc(0,0,radius,-0.83,0.83).lineStyle(0);
  line(muted.graphics,RED,1.6,1,3,-3,9,3);
  line(muted.graphics,RED,1.6,1,9,-3,3,3);
  const soundLabel = label(sound,'静音',13,-1,14,INK,false);

  // The scenery between the location and the small journal tab stays unobscured.
  const place = node(hud,15,40);
  const placeWash = place.graphics;
  placeWash.beginLinearGradientFill(0,0,173,0,[
    {offset:0,color:PAPER,alpha:0.98},{offset:0.71,color:PAPER,alpha:0.96},{offset:1,color:PAPER,alpha:0},
  ]).drawRoundRect(0,0,176,47,7).endFill();
  const chapterMarks = ['壹','贰','叁'].map(char => seal(place,19,23,char,18));
  const district = label(place,'',38,22,18,INK,true,'left');
  line(placeWash,GOLD,0.8,0.74,10,42,107,42);
  const journal = tap(hud,348,66,70,66,actions.journal);
  medallion(journal.graphics,29);
  const book = journal.graphics;
  for (const side of [-1,1]) {
    const x = side*13;
    book.lineStyle(1.45,INK).moveTo(0,-14).curveTo(x*0.4,-18,x,-16).lineTo(x,-2)
      .curveTo(x*0.4,-4,0,0).lineTo(0,-14).lineStyle(0);
    for (let i=0;i<3;i++) line(book,INK,0.7,0.8,side*3,-12+i*3,side*10,-13+i*3);
  }
  fill(book,RED,1,5,-16,9,-16,9,-7,7,-9,5,-7);
  label(journal,'游记',0,10,13);

  const prompt = node(hud,200,662);
  const wash = prompt.graphics;
  wash.beginLinearGradientFill(-157,0,157,0,[
    {offset:0,color:PAPER,alpha:0},{offset:0.16,color:PAPER,alpha:0.93},
    {offset:0.84,color:PAPER,alpha:0.93},{offset:1,color:PAPER,alpha:0},
  ]).drawRect(-157,-20,314,40).endFill();
  const hint = label(prompt,'',0,-2,16);
  for (const side of [-1,1]) {
    const x = side*113;
    fill(wash,RED,1,x-3.8,0,x,-3.8,x+3.8,0,x,3.8);
    line(wash,GOLD,0.75,0.9,x+side*7,0,x+side*24,0);
  }
  const stick = node(hud,82,747);
  const rim = stick.graphics;
  oval(rim,0,0,42,42,0x133831,0.16);
  rim.lineStyle(0.9,PAPER,0.86).drawCircle(0,0,42).lineStyle(0);
  rim.lineStyle(1.1,PAPER,0.7,{dash:[2,4]}).drawCircle(0,0,35).lineStyle(0);
  oval(rim,0,0,14,14,PAPER,0.76);
  for (let i=0;i<4;i++) {
    const arrow = node(stick);
    arrow.rotation = 90*i;
    line(arrow.graphics,PAPER,1.6,0.94,-4,-25,0,-29,4,-25);
  }
  const moveHelp = node(stick,0,62);
  moveHelp.graphics.beginFill(PAPER,0.83).drawRoundRect(-39,-13,78,26,26).endFill();
  label(moveHelp,'拖动行走',0,-1,13,INK,false);
  const context = tap(hud,324,728,106,78,actions.act);
  medallion(context.graphics,40,true);
  const contextText = label(context,'落笔',0,-1,20,PAPER);
  const zoom = node(hud,324,826);
  for (const sign of [-1,1]) {
    const control = tap(zoom,sign*28,0,50,52,() => actions.zoom(sign > 0 ? 1.2 : 0.83));
    medallion(control.graphics,20);
    line(control.graphics,INK,1.9,1,-7,0,7,0);
    if (sign > 0) line(control.graphics,INK,1.9,1,0,-7,0,7);
  }

  const shade = tap(overlay,200,430,WIDTH*3,HEIGHT*2,() => {});
  shade.graphics.beginFill(0x102725,0.56).drawRect(-600,-860,WIDTH*3,HEIGHT*2).endFill();
  const sheet = node(overlay);
  const paper = sheet.graphics;
  paper.beginFill(0x1c241e,0.19).drawRoundRect(20,152,364,494,12).endFill();
  paper.beginLinearGradientFill(0,144,0,636,[
    {offset:0,color:0xe7d5af},{offset:0.06,color:0xfff9eb},{offset:0.81,color:0xfaf3df},{offset:1,color:0xf0e0bb},
  ]).drawRoundRect(20,144,360,490,8).endFill();
  paper.lineStyle(0.8,GOLD,0.76).drawRect(28,152,344,474).lineStyle(0);
  for (const x of [28,372]) for (const y of [152,626]) {
    const sx = x===28 ? 1 : -1, sy = y===152 ? 1 : -1;
    line(paper,GOLD,1,0.83,x,y+sy*21,x+sx*7,y+sy*21,x+sx*7,y+sy*7,x+sx*21,y+sy*7,x+sx*21,y);
    line(paper,GOLD,0.65,0.73,x+sx*11,y+sy*11,x+sx*11,y+sy*16,x+sx*16,y+sy*16,x+sx*16,y+sy*11,x+sx*11,y+sy*11);
  }
  const heading = label(sheet,'',200,191,29);
  rule(paper,200,218,112);
  const subtitle = label(sheet,'',200,243,15,0x86502f);
  const picture = node(sheet,200,368);
  const frame = picture.graphics;
  frame.beginFill(0xfffae9).drawRect(-149,-101,298,202).endFill();
  frame.lineStyle(0.68,GOLD,0.71).drawRect(-149,-101,298,202).lineStyle(0);
  landscape(frame);
  const key = node(picture), ghost = node(picture), plate = node(picture);
  impression(key.graphics,INK);
  impression(ghost.graphics,BLUE,true);
  impression(plate.graphics,BLUE,true);
  const boatSketch = node(picture);
  skiff(boatSketch.graphics);
  const signed = seal(picture,123,68,'水影',13);
  const firstProof = seal(picture,-122,-66,'初拓',14);
  const colourSkiff = node(plate);
  skiff(colourSkiff.graphics,BLUE);
  // One recognizer owns both interactions. A drag, a pinch or a cancelled
  // contact must never fire the tap that makes an impression.
  const paperTouch = node(picture);
  paperTouch.touchEnabled = true;
  paperTouch.hitArea = { x: -149, y: -101, width: 298, height: 202 };
  let previewAngle = 0;
  const tracePlate = createDragTrace();
  if (game.browser.pointer) createGestures({
    engine: game.engine, scope: game.scope, input: game.browser.pointer, target: paperTouch,
    onTap() { if (overlay.visible && paperTouch.visible) actions.press(); },
    onDrag(raw) {
      const { phase, totalX, totalY } = tracePlate(raw);
      const horizontal = Math.abs(totalX) > Math.abs(totalY);
      const canTurn = overlay.visible && paperTouch.visible && plate.visible && horizontal;
      const released = phase === 'end' || phase === 'cancel';
      previewAngle = canTurn && !released ? Math.max(-75, Math.min(75, totalX)) : 0;
      if (phase === 'end' && canTurn && Math.abs(totalX) >= 28) actions.rotate(Math.sign(totalX));
    },
  });
  const note = label(sheet,'',200,498,15,INK,false);
  const footnote = label(sheet,'',200,523,13,0x855233,false);
  const keyPress = button(sheet,'压墨版',190,572,155,actions.press,true);
  const left = button(sheet,'逆转',80,572,66,() => actions.rotate(-1));
  const right = button(sheet,'顺转',156,572,66,() => actions.rotate(1));
  const press = button(sheet,'压色版',238,572,83,actions.press,true);
  const back = button(sheet,'返回',323,572,62,actions.back);
  const collect = button(sheet,'收入游记',200,572,156,actions.back,true);
  const dish = node(sheet);
  const cook = griddle(node,dish);
  const track = node(dish,91,464);
  track.graphics.beginFill(0xd9c8a9).drawRoundRect(0,0,218,5,5).endFill();
  const progress = node(track);
  progress.graphics.beginFill(0xb05628).drawRoundRect(0,0,218,5,5).endFill();
  const food = button(dish,'下锅',187,572,157,actions.food,true);
  const boat = button(sheet,'渡工的口述',116,572,140,() => actions.end('boat'),true);
  const artist = button(sheet,'刻版匠的底稿',283,572,144,() => actions.end('artist'));
  const again = button(sheet,'重游画卷',200,572,160,actions.restart,true);
  const journalRows = node(sheet);
  button(journalRows,`${TRAVELER_NAME}小像`,145,572,148,actions.portrait,true);
  const portrait = node(game.ui);
  const head = node(portrait,200,66);
  head.graphics.beginLinearGradientFill(-145,0,145,0,[
    {offset:0,color:PAPER,alpha:0},{offset:.25,color:PAPER,alpha:.96},
    {offset:.75,color:PAPER,alpha:.96},{offset:1,color:PAPER,alpha:0},
  ]).drawRect(-145,-31,290,62).endFill();
  label(head,[...TRAVELER_NAME].join(' '),-9,-6,24);
  seal(head,53,-7,'修书',11);
  label(head,'一管笔，半匣书，行过江南。',0,17,13,0x704933);
  const lens=tap(portrait,354,66,65,66,actions.portraitZoom);
  medallion(lens.graphics,27);
  lens.graphics.lineStyle(1.65,INK).drawCircle(-2,-9,6.4).lineStyle(0);
  line(lens.graphics,INK,2,1,3,-4,9,2);
  line(lens.graphics,INK,.95,1,-5,-9,1,-9);
  const lensPlus=node(lens);
  line(lensPlus.graphics,INK,.95,1,-2,-12,-2,-6);
  const lensLabel=label(lens,'近看',0,11,13);
  button(portrait,'回到旅途',200,791,146,actions.back,true);
  const spin = node(portrait,200,733);
  spin.graphics.beginFill(0x1d3334,.75).drawRoundRect(-68,-14,136,28,28).endFill();
  label(spin,'‹   左右滑动转身   ›',0,-1,14,PAPER,false);
  portrait.visible = false;
  const records = Array.from({length:4}, (_,i) => {
    const y = 283+i*62;
    const mark = node(journalRows,65,y+6);
    mark.graphics.lineStyle(1.1,GOLD).drawCircle(0,0,9).lineStyle(0);
    const dot = node(mark);
    oval(dot.graphics,0,0,5.5,5.5,RED);
    if (i < 3) line(journalRows.graphics,GOLD,0.85,0.68,65,y+16,65,y+58);
    const name = label(journalRows,'',90,y-4,18,INK,true,'left');
    const memo = label(journalRows,'',90,y+19,14,0x5e6453,false,'left');
    return { dot, name, memo };
  });
  const story = node(sheet);
  const lines = [419,449,479,509].map(y => label(story,'',200,y,16));
  mist.graphics.beginFill(0xfff4d9).drawRect(-400,-430,WIDTH*3,HEIGHT*2).endFill();

  function drawPanel(view) {
    const { panel, observed } = view;
    const printing = panel === 'print', colour = printing && view.printPass === 'color';
    const cooking = panel === 'food', reading = panel === 'journal';
    const reflection = panel === 'reflection', ending = panel === 'ending', complete = panel === 'complete';
    const misprint = colour && view.printFeedback === 'misaligned';
    const turn = plateAngle(view.turn, observed);
    picture.visible = printing || reflection || ending || complete;
    picture.y = ending || complete ? 327 : 368;
    picture.scaleX = picture.scaleY = ending || complete ? 0.76 : 1;
    key.alpha = printing && !colour ? 0.49 : 1;
    ghost.visible = colour && Number.isInteger(view.offsetTurn);
    ghost.rotation = ghost.visible ? plateAngle(view.offsetTurn,observed) : 0;
    ghost.alpha = misprint ? 0.42 : 0.13;
    plate.visible = colour || complete || reflection;
    paperTouch.visible = printing;
    if (!colour) previewAngle = 0;
    plate.rotation = colour ? turn + previewAngle : 0;
    plate.alpha = colour ? 0.77 : 0.47;
    boatSketch.visible = Boolean(observed) || (complete && view.ending === 'boat');
    colourSkiff.visible = Boolean(observed) && colour;
    signed.visible = Boolean(observed);
    firstProof.visible = complete && view.printAttempts === 1;
    keyPress.face.visible = printing && !colour;
    left.face.visible = right.face.visible = press.face.visible = colour;
    dish.visible = cooking;
    journalRows.visible = reading;
    story.visible = ending || complete;
    boat.face.visible = artist.face.visible = ending;
    again.face.visible = complete;
    back.face.visible = reading || printing || cooking;
    collect.face.visible = reflection;
    note.visible = !ending && !complete && !reading;
    note.color = misprint ? RED : INK;
    // Play rasterizes each new string asynchronously. Choose the final copy
    // before assigning it so that one frame cannot cancel its own text.
    let titleText = view.heading, subText = '', smallText = '';
    if (printing) {
      titleText = '两色套印';
      subText = !colour ? '壹  ·  墨版勾形' : observed ? '贰  ·  水影花青版' : '贰  ·  花青设色';
      note.text = !colour ? '先压墨版，留下水亭门与天王塔的轮廓。'
        : !misprint ? '转动花青版，让楼檐和塔影贴合墨线。'
        : turn === 180 ? '塔影与城门错了位，水路也断开了。' : '檐线留下了重影，花青还没套准。';
      smallText = !colour ? '轻点画纸，压下墨版' : misprint ? '底稿已保留，横划转版后再试' : '左右轻划转版，轻点画纸压印';
    } else if (reflection) {
      titleText = '水中一景';
      subText = '信安湖  ·  倒影笺';
      note.text = '笺上水亭门居左，右上是天王塔影。';
      smallText = '记下这叶小舟，到印坊试试水影版。';
    } else if (cooking) {
      const stage = view.foodStage, amount = view.foodProgress;
      titleText = '煎毛豆腐';
      subText = '徽州  ·  巷口小摊';
      cook(stage,amount);
      track.visible = stage !== 'raw';
      progress.scaleX = amount;
      food.text.text = COOKING[stage][0];
      food.face.alpha = stage === 'second' ? 0.53 : 1;
      note.text = view.foodFeedback === 'too-soon' ? '火候还早，等边缘泛金再翻。'
        : view.foodFeedback === 'flip-ready' ? '这一面泛金了，可以翻面。' : COOKING[stage][1];
    } else if (reading) {
      titleText = '行旅手记';
      subText = observed ? '已收录  ·  信安湖倒影笺' : '墨 印 徽 州';
      const entries = [
        ['衢州 · 水亭门',observed ? '收下倒影笺，记住了水面的小舟。' : view.inked ? '一笔落下，旧栈桥在水面铺开。' : '沿岸向左走，找一页倒影笺。', view.inked || observed],
        ['徽州 · 印坊',view.printed ? '两色套准，花青小路通向石坊。' : '先印墨线，再叠上花青色版。',view.printed],
        ['徽州 · 巷口小摊',view.foodShared ? '分了一碟金黄的毛豆腐。' : '进巷往左，摊主正生火热锅。',view.foodShared],
        ['衢州 · 南孔书屋','带着补好的末页，给故事落款。',view.district.includes('南孔')],
      ];
      records.forEach(({ name,memo,dot },i) => {
        name.text = entries[i][0];
        memo.text = entries[i][1];
        dot.visible = Boolean(entries[i][2]);
      });
      smallText = '地标取材于实景，画中道路与人物为虚构。';
    } else if (ending || complete) {
      if (complete) subText = '墨印徽州  ·  卷末';
      titleText = complete ? (view.ending === 'artist' ? '刻版匠留稿' : '渡工留记') : '南孔夜读';
      for (const [i,text] of lines.entries()) {
        text.y = (complete ? 449 : 419) + 30*i;
        text.text = view.lines[i] ?? '';
      }
    }
    heading.text = titleText;
    subtitle.text = subText;
    footnote.text = smallText;
  }

  function draw(view) {
    title.visible = view.mode === 'title';
    titleFade.visible = !view.coverReady;
    waves.visible = !view.muted;
    muted.visible = view.muted;
    soundLabel.text = view.muted ? '开声' : '静音';
    hud.visible = view.mode === 'game' && !view.panel;
    portrait.visible = view.panel === 'portrait';
    if (portrait.visible) {
      lensLabel.text = view.closePortrait ? '全身' : '近看';
      lensPlus.visible = !view.closePortrait;
    }
    overlay.visible = Boolean(view.panel) && !portrait.visible;
    if (hud.visible) {
      const section = view.district.includes('南孔') ? 2 : view.district.includes('徽州') ? 1 : 0;
      chapterMarks.forEach((mark,i) => { mark.visible = i === section; });
      district.text = view.district.replaceAll(' ','');
      const nearShore = section === 0 && !view.observed && !view.inked && view.z > 3;
      const nearStall = section === 1 && !view.foodShared && view.z > 1.3;
      hint.text = view.context === '观倒影' ? '岸边有一页倒影笺'
        : view.context === '落笔' ? '沿水面向上划，补一座桥'
        : view.context === '套印' ? '印坊到了，试试两色套印'
        : view.context === '尝毛豆腐' ? '火正旺，来煎一碟毛豆腐'
        : section === 1 && view.printed && view.z > -5 ? (view.printAttempts === 1 ? '一印即合 · 穿过石坊' : '两版已合 · 穿过石坊')
        : nearShore ? '走近系船石 · 左岸可观景'
        : nearStall ? '前往印坊 · 左巷有毛豆腐' : view.hint;
      stick.visible = !view.moving;
      context.visible = Boolean(view.context);
      contextText.text = view.context;
      contextText.size = view.context.length > 3 ? 14 : view.context.length > 2 ? 17 : 20;
    }
    if (overlay.visible) drawPanel(view);
    else previewAngle = 0;
    mist.visible = view.transition > 0.015;
    mist.alpha = view.transition;
  }
  // Play may submit a frame between setup and the first update.
  overlay.visible = hud.visible = mist.visible = false;
  return { draw, get letteringReady() { return !alternate.visible; } };
}
