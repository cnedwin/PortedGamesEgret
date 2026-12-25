// Native Egret menu views. These describe presentation only; the controller owns all rules and saves.
import { CHAPTERS, OFFICERS } from './sim/campaign.mjs';
import { getLanguage, t } from './i18n.mjs';

const INK = 0x142625, DEEP = 0x1c332d, JADE = 0x2d4a3d, GOLD = 0xe6c58d,
  PAPER = 0xffebbd, MUTED = 0xd7ceb2, COPPER = 0xb5916b, LACQUER = 0x853c2e;
const skin = { text: PAPER, panel: INK, panelAlpha: .96, button: DEEP, buttonText: PAPER,
  accent: GOLD, track: 0x576158, disabled:INK, radius: 2, size: 21, dim: .67 };
const starsText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const panel = (name, x, y, width, height, options = {}) => ({ type: 'panel', name, x, y, width, height, ...options });
const text = (name, value, x, y, width, height, options = {}) => ({ type: 'text', name, text: value, x, y, width, height, size: 20, ...options });
const button = (name, value, x, y, width, height, options = {}) => ({ type: 'button', name, text: value, x, y, width, height,
  size: 20, color: DEEP, textColor: PAPER, border: { color: COPPER, width: 1 }, ...options });
const rule = (name, x, y, width) => panel(name, x, y, width, 1, { color: COPPER, alpha: .68 });
const settingValues = source => typeof source === 'function' ? source() : source;
const zh = () => getLanguage() === 'zh';

// Single-line native text parts do not require an additional paragraph provider. Wrap at language-aware breakpoints;
// a conservative width estimate leaves room for proportional fonts and avoids broken Han punctuation.
function wrap(value, width, size) {
  const tokens = zh() ? String(value).match(/\d+(?:[.,]\d+)*|[A-Za-z]+|./gu) ?? [] : String(value).split(/\s+/u);
  const measure = line => [...line].reduce((units, ch) => units + (/\s/u.test(ch) ? .34 : /[A-Z0-9★☆]/u.test(ch) ? .70 : /^[\x20-\x7e]$/u.test(ch) ? .59 : 1.05), 0) * size;
  const lines = [];
  let row = '';
  for (const token of tokens) {
    const next = row && !zh() ? row + ' ' + token : row + token;
    if (row && measure(next) > width && !(zh() && /^[，。；：、！？）」】]/u.test(token))) {
      lines.push(row.trim());
      row = token.trimStart();
    } else row = next;
  }
  if (row) lines.push(row.trim());
  return lines;
}

function paragraph(items, name, value, x, y, width, size, options = {}) {
  const h = Math.ceil(size * 1.36);
  const lines = wrap(value, width - 6, size);
  for (const [index, line] of lines.entries()) items.push(text(`${name}-${index}`, line, x, y + index * h, width, h,
    { color: MUTED, size, ...options }));
  return y + lines.length * h;
}

function action(bind, name, callback) { bind[name] = { tap: callback }; }

function appendSettings(items, bind, y, width, settings, actions, unit, minHeight = 0) {
  items.push(rule('settings-rule', 0, y, width));
  items.push(text('settings-heading', t('settings'), 0, y + 6 * unit, width, 32 * unit,
    { bold: true, size: 20 * unit, color: GOLD }));
  y += 42 * unit;
  const columns = width >= 520 * unit ? 4 : 2, gap = 8 * unit;
  const height = Math.max(minHeight, 48 * unit), span = (width - (columns - 1) * gap) / columns;
  ['sound', 'music', 'reducedMotion', 'language'].forEach((key, index) => {
    const name = `setting-${key}`, x = (index % columns) * (span + gap), top = y + Math.floor(index / columns) * (height + gap);
    const value = () => key === 'language' ? t('language') : t('switchState', {
      name: t(key), state: t(settingValues(settings)[key] ? 'on' : 'off')
    });
    const size = Math.min((zh() ? 18 : key === 'reducedMotion' ? 14 : 17) * unit,
      (span - 10) / Math.max(3, [...value()].reduce((sum, ch) => sum + (/^[\x20-\x7e]$/u.test(ch) ? .65 : 1.1), 0)));
    items.push(button(name, value(), x, top, span, height, { size }));
    bind[name] = { text: value, tap: key === 'language' ? actions.language : () => actions.toggle(key) };
  });
  return y + Math.ceil(4 / columns) * (height + gap) - gap;
}

const letter = 'STKaiti, Kaiti SC, KaiTi, Songti SC, Fangsong, Georgia, serif';
const local = (record, note = false) => record[zh() ? (note ? 'desc' : 'title') : (note ? 'descEn' : 'en')];

export function buildTitle({ layout, app, actions }) {
  const safe = layout.safe, tall = layout.mode === 'portrait', wide = layout.mode === 'wide';
  const items = [], bind = {}, width = Math.min(tall ? 448 : wide ? 470 : 408, safe.width - 60);
  const left = safe.x + (tall ? (safe.width-width)/2 : safe.width*.062);
  const top = safe.y + (tall ? safe.height*.11 : (safe.height - 518)/2);
  const cap = Math.max(layout.target,tall ? 66 : wide ? 80 : 54);
  const center = {align:'center'}, title = local(CHAPTERS[app.chapter]);
  const heading = (name, words, y, h, size, color, options={}) =>
    items.push(text(name,words,left,y,width,h,{...center,size,color,...options}));
  const buttonPart = (name,label,x,y,w,h,fn,primary=false) => {
    items.push(panel(name,x,y,w,h,{role:'button',label,
      children:[text(name+'-label',label,0,0,w,h,{...center,size: primary?29:wide?23:tall?22:19,
        color:primary?0xffefd1:0xf5ddb4,bold:primary})]}));
    action(bind,name,fn);
  };
  heading('era', t('era'), top, 27, 16, GOLD);
  const citySize = zh() ? 144 : 92, h = 157;
  heading('shadow',t('city'),top+25,h,citySize,0x0b1719,{fontFamily:letter,bold:true,semantic:false});
  heading('title',t('city'),top+21,h,citySize,0xffedbf,{fontFamily:letter,bold:true});
  items.push(panel('red-seal',left+width/2+(zh()?143:152),top+48,32,41,{color:0xb63c26,
    children:[text('seal-word',t('seal'),2,2,28,37,{size:22,color:PAPER,bold:true,...center,fontFamily:letter})]}));
  heading('subtitle',t('subtitle'),top+179,53,zh()?36:25,GOLD,{bold:true,fontFamily:letter});
  for (const side of [0,1]) {
    const x=left+side*(width-59);
    items.push(rule('end-'+side,x,top+205,59));
    items.push(text('diamond-'+side,'◆',x+(side?-6:51),top+194,13,22,{...center,size:11,color:GOLD,semantic:false}));
  }
  if(app.backdropMissing) buttonPart('retry-art',t('retryArt'),left,top+236,width,Math.max(52,layout.target),()=>location.reload());
  else heading('tagline', t('tagline'), top+238,36,zh()?19:17, MUTED);
  const startY = tall ? safe.y + safe.height-324 : top + 351;
  heading('chapter-caption',t('chapterLabel',{n:app.chapter+1,title}),startY-47,38,zh()?21:19,0xffeac2);
  buttonPart('campaign',t('campaign'),left,startY,width,cap+16,()=>actions.start(app.difficulty,'campaign'),true);
  buttonPart('campaignBook',t('campaignBook'),left,startY+cap+29,width*.5-5,cap,()=>actions.open('campaignBook'));
  buttonPart('training',t('training'),left+width*.5+5,startY+cap+29,width*.5-5,cap,()=>actions.open('training'));
  const utility = [['help',t('howTitle'),actions.help],['settings',t('settings'),()=>actions.open('settings')],
    ['setting-language',t('language'),actions.language]];
  const step = tall ? width/3 : wide ? 164 : 128;
  const rx = tall ? left : safe.x+safe.width-3*step-24, ry = tall ? safe.y+safe.height-cap-21 : safe.y+22;
  utility.forEach(([name,label,fn],i)=>buttonPart(name,label,rx+i*step,ry,step-5,cap,fn));
  if(app.notice) paragraph(items,'notice',t(app.notice),left,startY+2*cap+37,width,15,{color:0xffc695,...center});
  return {description:{label:t('title'),area:'screen',skin,root:panel('screen',0,0,layout.width,layout.height,{children:items})},bind};
}

export function buildPanel({layout,app,settings,actions,panel:page}) {
  const { width, unit } = modalMetrics(layout), items=[], bind={}, h=layout.mode==='wide'?78:66;
  const label=t(page==='campaignBook'?'campaignTitle':page==='training'?'trainingTitle':'settings');
  let focus='back', y=59;
  items.push(text('heading',label,3,0,width-6,47,{size:31,bold:true,color:GOLD,fontFamily:letter}));
  if(page==='settings') {
    y=appendSettings(items,bind,0,width,settings,actions,unit,h);
    items.shift();
    focus='setting-sound';
  } else if(page==='training') {
    focus='start-normal';
    for(const mode of ['normal','hard','intercept']) {
      const name=mode==='intercept'?mode:'start-'+mode;
      const best=app.save.data.best[mode];
      items.push(button(name,t(mode)+(best?'   '+starsText(best):''),0,y,width,h,{size:24,color:mode==='normal'?LACQUER:JADE}));
      action(bind,name,()=>mode==='intercept'?actions.start('normal','intercept'):actions.start(mode,'standard'));
      y=paragraph(items,name+'-note',t(mode+'Note'),4,y+h+3,width-8,18,{align:'center'})+13;
    }
  } else {
    const progress=app.save.data.campaign;
    focus='chapter-'+app.chapter;
    CHAPTERS.forEach((chapter,i)=>{
      const locked=i>=progress.unlocked, current=app.chapter===i;
      const label=local(chapter)+'  ·  '+(locked?t('chapterLocked'):starsText(progress.stars[i]));
      const name='chapter-'+i;
      items.push(button(name,label,0,y,width,h,{size:zh()?23:21,color:current?LACQUER:locked?INK:JADE}));
      bind[name]={disabled:()=>locked,tap:()=>{if(!locked)actions.select('chapter',i);}};
      y+=h+7;
    });
    y=paragraph(items,'objective',local(CHAPTERS[app.chapter],true),3,y+2,width-6,20,{color:GOLD})+15;
    items.push(rule('hr',0,y,width));
    y=paragraph(items,'officers',t('chooseOfficer'),3,y+10,width-6,18)+7;
    const span=width/2-4;
    for(const [index,[key,officer]] of Object.entries(OFFICERS).entries()){
      const name='officer-'+key;
      items.push(button(name,t('rankTitle',{title:local(officer),n:progress.ranks[key]}),index*(span+8),y,span,h,
        {size:19,color:app.officer===key?LACQUER:JADE}));
      action(bind,name,()=>actions.select('officer',key));
    }
    y=paragraph(items,'officer-note',local(OFFICERS[app.officer],true),3,y+h+6,width-6,18)+10;
    action(bind,'begin',()=>actions.start('normal','campaign'));
  }
  action(bind,'back',actions.back);
  return modalFrame(layout,label,items,bind,y,width,focus,{name:'back',label:t('return'),height:h,size:21,begin:page==='campaignBook'});
}

export function buildIncident({layout,app,actions}) {
  const {width}=modalMetrics(layout), items=[],bind={}, event=app.world.campaign.event;
  items.push(text('heading',t('eventHeading'),0,0,width,34,{size:18,color:GOLD}));
  items.push(text('event-title',local(event),0,34,width,54,{size:34,bold:true,color:PAPER,fontFamily:letter}));
  let y=98;
  event.options.forEach((option,i)=>{
    const name='choice-'+i;
    items.push(button(name,local(option),0,y,width,72,{size:24,color:i?JADE:LACQUER}));
    bind[name]={tap:()=>actions.choose(i),label:()=>local(option)+' · '+local(option,true)};
    y=paragraph(items,name+'-note',local(option,true),3,y+75,width-6,20,{align:'center'})+15;
  });
  return modalFrame(layout,local(event),items,bind,y,width,'choice-0');
}

function modalFrame(layout, label, items, bind, y, width, initialFocus, footer = undefined) {
  const safe = layout.safe, margin = Math.max(8, Math.min(24, safe.width * .04)), inset = 19;
  const footerHeight = footer ? footer.height + 12 : 0;
  const paneWidth = width + inset * 2, paneHeight = Math.min(y + inset * 2 + footerHeight, safe.height - margin * 2);
  const x = safe.x + (safe.width - paneWidth) / 2, top = safe.y + (safe.height - paneHeight) / 2;
  const contentHeight = Math.max(1, paneHeight - inset * 2 - footerHeight);
  const content = panel('modal-scroll', inset, inset, width, contentHeight,
    { ...(y > contentHeight ? { scroll: 'vertical' } : {}), children: items });
  const outer = panel('sheet', x, top, paneWidth, paneHeight,
    { card: true, color: INK, border: { color: COPPER, width: 2 }, children: [content,
      ...(footer?.begin ? [button('begin',t('campaignBegin'),inset,paneHeight-inset-footer.height,width*.65-4,footer.height,
        {color:LACQUER,size:23})]:[]),
      ...(footer ? [button(footer.name, footer.label, inset + (footer.begin ? width*.65+4 : 0), paneHeight - inset - footer.height,
        footer.begin ? width*.35-4 : width, footer.height, { color: LACQUER, size: footer.size })] : [])] });
  return { description: { label, area: 'screen', modal: true, skin,
    root: panel('screen', 0, 0, layout.width, layout.height, { children: [outer] }) }, bind, initialFocus };
}

function modalMetrics(layout) {
  const width = Math.max(1, Math.min(620, layout.safe.width - Math.max(16, Math.min(48, layout.safe.width * .08)) - 38));
  const unit = Math.max(.85, Math.min(1.14, width / 345));
  return { width, unit };
}

function modalButtons(items, bind, buttons, y, width, unit) {
  const gap = 8 * unit, height = 50 * unit;
  const columns = width >= 470 * unit && buttons.length < 4 ? buttons.length : Math.min(2, buttons.length);
  const span = (width - (columns - 1) * gap) / columns;
  buttons.forEach(([name, label, callback], index) => {
    items.push(button(name, label, (index % columns) * (span + gap), y + Math.floor(index / columns) * (height + gap), span, height,
      { color: index === 0 ? LACQUER : DEEP, size: (zh() ? 20 : label.length > 16 ? 15 : 18) * unit }));
    action(bind, name, callback);
  });
  return y + Math.ceil(buttons.length / columns) * (height + gap) - gap;
}

export function buildMenu({ layout, settings, actions }) {
  const { width, unit } = modalMetrics(layout), items = [], bind = {};
  items.push(text('menu-title', t('paused'), 0, 0, width, 48 * unit, { color: GOLD, bold: true, size: 32 * unit }));
  let y = modalButtons(items, bind, [['resume', t('resume'), actions.resume], ['help',t('guidebook'),actions.help], ['restart', t('restart'), actions.restart],
    ['quit', t('quit'), actions.quit]], 60 * unit, width, unit);
  y = appendSettings(items, bind, y + 18 * unit, width, settings, actions, unit);
  return modalFrame(layout, t('paused'), items, bind, y, width, 'resume');
}

export function buildHelp({ layout, actions }) {
  const { width, unit } = modalMetrics(layout), items = [], bind = {};
  items.push(text('help-title', t('howTitle'), 0, 0, width, 48 * unit, { color: GOLD, bold: true, size: 32 * unit }));
  let y = 54 * unit;
  const points = ['how1', 'helpClassic', 'helpCampaign', 'helpWater', 'riverRules', 'helpCamera'];
  for (const [index, key] of points.entries()) {
    items.push(text(`help-number-${index}`, String(index + 1).padStart(2, '0'), 0, y, 34 * unit, 28 * unit,
      { bold: true, size: 18 * unit, color: GOLD }));
    y = paragraph(items, key, t(key), 38 * unit, y, width - 38 * unit, 20 * unit) + 13 * unit;
  }
  items.push(rule('help-rule', 0, y, width));
  y = paragraph(items, 'keys', t('keysLine'), 0, y + 13 * unit, width, 17 * unit) + 16 * unit;
  action(bind, 'close-help', actions.closeHelp);
  // Keep dismissal visible without revealing the bottom of the instructional scroll viewport on open.
  return modalFrame(layout, t('howTitle'), items, bind, y, width, 'close-help',
    { name: 'close-help', label: t('close'), height: 50 * unit, size: 20 * unit });
}

export function buildEnd({ layout, app, actions }) {
  const { width, unit } = modalMetrics(layout), items = [], bind = {}, r = app.result;
  if(r.campaign) {
    const c=r.campaign, title=t(r.won?'chapterComplete':'chapterFailed');
    let y=paragraph(items,'result-title',title,0,0,width,37,{bold:true,color:r.won?GOLD:0xffaa84})+5;
    if(r.won){
      items.push(text('stars',starsText(r.stars),0,y,width,52,{size:38,bold:true,align:'center',color:GOLD}));
      y+=62;
    }else y=paragraph(items,'result-note',t('defeat'+c.defeat[0].toUpperCase()+c.defeat.slice(1)),0,y,width,21,{color:0xffc39a})+15;
    y=paragraph(items,'review',t('cargoReview',{n:c.delivered,quota:c.quota,lost:c.lost,flood:c.overflows}),0,y,width,21)+6;
    y=paragraph(items,'review-combat',t('combatReview',{lives:r.lives,held:c.held,kills:r.kills}),0,y,width,20)+16;
    items.push(rule('officer-rule',0,y,width));
    y=paragraph(items,'rank',t('earned',{name:local(OFFICERS[c.officer]),n:app.save.data.campaign.ranks[c.officer]}),0,y+15,width,22,{color:GOLD})+8;
    if(r.unlocked)y=paragraph(items,'unlock',t('chapterUnlock',{title:local(CHAPTERS[c.chapter+1])}),0,y,width,21,{color:GOLD})+6;
    if(!r.kept)y=paragraph(items,'notice',t('saveRefused'),0,y,width,18)+6;
    const choices=[['again',t('again'),actions.again],['quit',t('quit'),actions.quit]];
    if(r.won&&c.chapter+1<CHAPTERS.length)choices.unshift(['next',t('next'),actions.next]);
    y=modalButtons(items,bind,choices,y+15,width,unit);
    return modalFrame(layout,title,items,bind,y,width,choices[0][0]);
  }
  const title = t(r.intercept ? (r.won ? 'interceptWon' : 'interceptLost') : r.won ? 'won' : 'lost');
  const note = t(r.won ? (r.intercept ? 'interceptWonNote' : 'wonNote') : 'lostNote', r);
  let y = paragraph(items, 'result-title', title, 0, 0, width, 33 * unit, { color: r.won ? GOLD : 0xe8a38f, bold: true });
  y = paragraph(items, 'result-note', note, 0, y + 8 * unit, width, 20 * unit) + 12 * unit;
  if (r.intercept) {
    const rows = [['interceptedUpper', r.intercept.held[0]], ['interceptedLower', r.intercept.held[1]],
      ['crewLanded', r.intercept.landed], ['crewStopped', r.intercept.crewStopped], ['crewLeaked', r.intercept.crewLeaked]];
    const cols = width >= 510 * unit ? 2 : 1, gap = 6 * unit, span = (width - (cols - 1) * gap) / cols, h = 44 * unit;
    rows.forEach(([key, value], index) => {
      const x = index % cols * (span + gap), top = y + Math.floor(index / cols) * (h + gap), rowSpan = index === 4 ? width : span;
      items.push(panel(`${key}-card`, x, top, rowSpan, h, { color: DEEP, border: { color: 0x587369, width: 1 } }));
      items.push(text(key, t(key), x + 8 * unit, top, rowSpan - 76 * unit, h, { size: (zh() ? 18 : cols === 2 ? 14 : 17) * unit }));
      items.push(text(`${key}-value`, String(value), x + rowSpan - 66 * unit, top, 58 * unit, h, { size: 22 * unit, color: GOLD, bold: true, align: 'right' }));
    });
    y += Math.ceil(rows.length / cols) * (h + gap) + 3 * unit;
  } else {
    if (r.won) {
      items.push(text('stars', starsText(r.stars), 0, y, width, 47 * unit, { color: GOLD, bold: true, align: 'center', size: 40 * unit }));
      y += 54 * unit;
    }
    if (r.best) y = paragraph(items, 'new-best', t('newBest'), 0, y, width, 21 * unit, { bold: true, color: GOLD }) + 5 * unit;
    y = paragraph(items, 'kills', t('kills', { n: r.kills }), 0, y, width, 19 * unit) + 7 * unit;
  }
  if (!r.kept) y = paragraph(items, 'save-refused', t('saveRefused'), 0, y, width, 17 * unit, { color: 0xf6b38c }) + 8 * unit;
  items.push(rule('result-rule', 0, y, width));
  y = modalButtons(items, bind, [['again', t('again'), actions.again], ['quit', t('quit'), actions.quit]], y + 15 * unit, width, unit);
  return modalFrame(layout, title, items, bind, y, width, 'again');
}
