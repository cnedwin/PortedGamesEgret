// Native control deck and tower picker. The rules and world geometry remain in their own modules.
import { getLanguage, t } from './i18n.mjs';
import { REFUND, TOWERS, TOWER_KINDS } from './sim/data.mjs';
import { crestWidth, TITLE_CREST, TOWER_INK } from './tower-insignia.mjs';
import { splitCallWords } from './hud-text-gate.mjs';

const INK = 0x142725, JADE = 0x274640, DEEP = 0x1b3330, IVORY = 0xffeed0,
  GOLD = 0xe8c185, DIM = 0xbcc5b4, RED = 0x9b3e2d, MUTE = 0x485650, LINE = 0x657263,
  SELECT = 0x796037, READY = 0x845f30;
const SKIN = { text: IVORY, panel: INK, panelAlpha: 0.96, button: JADE, buttonText: IVORY,
  disabled: MUTE, accent: GOLD, track: DEEP, radius: 7, size: 20 };
const clamp = (lo, hi, n) => Math.max(lo, Math.min(Math.max(lo, hi), n));
const box = (x, y, width, height) => ({ x, y, width: Math.max(1, width), height: Math.max(1, height) });
const panel = (x, y, width, height, color = INK, extra = {}) => ({
  type: 'panel', ...box(x, y, width, height), color, card: true, children: [], ...extra
});
const label = (name, x, y, width, height, text, size = 18, extra = {}) => ({
  type: 'text', ...(name ? { name } : {}), ...box(x, y, width, height), text, size, align: 'center', color: IVORY, ...extra
});
const button = (name, x, y, width, height, text, size = 18, color = JADE) => ({
  type: 'button', name, ...box(x, y, width, height), text, size, color, textColor: IVORY
});
const readColor = (value, fallback = GOLD) =>
  Number.isInteger(value) && value >= 0 && value <= 0xffffff ? value :
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? Number.parseInt(value.slice(1), 16) : fallback;

// Egret's ordinary label is a single line. Use a small allocation in game units
// instead of clipping long bilingual guidance when the phone changes shape.
function wrap(value, width, size, count) {
  const limit = Math.max(3, (width - 8) / size), out = [];
  for (const line of String(value ?? '').split(/\r?\n/)) {
    let row = '', weight = 0;
    const words = line.match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*|\s+|[^\s]/gu) ?? [];
    function push() { if (row.trim()) out.push(row.trim()); row = ''; weight = 0; }
    for (const word of words) {
      const cost = [...word].reduce((sum, c) => sum + (/\s/.test(c) ? 0.34 : /[\x00-\x7f]/.test(c) ? 0.61 : 1.04), 0);
      if (row && weight + cost > limit && !/^\s+$/.test(word)) push();
      if (!row && /^\s+$/.test(word)) continue;
      row += word; weight += cost;
    }
    push();
  }
  return out.slice(0, count);
}
// Play polls text bindings on every frame. Wrapping is shared by the two
// portrait rows and by the text / visibility bindings of a picker paragraph.
function paragraph(read, width, size, lines) {
  let source, rows;
  return i => {
    const next = read();
    if (!rows || source !== next) {
      source = next;
      rows = wrap(next, width, size, lines);
    }
    return rows[i] ?? '';
  };
}
const description = (layout, parts, title) => ({
  label: title, area: 'screen', root: { type: 'panel', ...box(0, 0, layout.width, layout.height), children: parts }, skin: SKIN
});

// Allocate portions of a row without giving its contents a second coordinate system.
function row(x, y, w, h, gap, names, widths, add) {
  const available = Math.max(1, w - (names.length - 1) * gap);
  const sum = widths.reduce((a, b) => a + b, 0);
  let at = x;
  names.forEach((name, i) => {
    const cw = available * widths[i] / sum;
    add(name, at, y, cw, h);
    at += cw + gap;
  });
}

export function buildFieldUi({ layout, app, uiState:s, actions }) {
  const parts = [], captions = [], bind = {}, safe = layout.safe;
  const tall = layout.mode === 'portrait', wide = layout.mode === 'wide', zh = getLanguage() === 'zh';
  const c = app.world.campaign, text = info => zh ? info.title : info.en, desc = info => zh ? info.desc : info.descEn;
  const x = safe.x + 12, y = safe.y + 11, width = safe.width - 24, end = safe.y+safe.height-12;
  const unit = Math.max(wide?1.17:1,Math.min(1.24,layout.target/74));
  const size = (zh ? 21 : 19) * unit, h = Math.max(layout.target, wide ? 78 : tall ? 63 : 55);
  const line = (name,left,top,w,hh,get,style={}) => {
    parts.push(label(name,left,top,w,hh,get(),size,style));
    bind[name]={text:get};
  };
  // Native plot targets follow the projected ground plane. Their painted seals
  // are independent of hit size so a fingertip need not cover the tower.
  const plots=app.world.plots, f=app.three ? layout.river : layout.field;
  plots.forEach(([px,py],i)=>{
    const name='plot-'+i, nearest=Math.min(...plots.filter((_,n)=>n!==i)
      .map(([a,b])=>Math.max(Math.abs(px-a),Math.abs(py-b))));
    const hit=Math.min(wide?82:tall?63:57,nearest*(app.three?(tall?.50:.61):f.scale)*.94);
    parts.push({type:'panel',name,role:'button',...box(0,0,hit,hit),label:s.plots[i].label,children:[]});
    bind[name]={label:()=>s.plots[i].label,tap:()=>actions.plot(i)};
  });
  const control=(name,xx,yy,w,hh,caption,fn,options={})=>{
    const {sub,fill,captionSize=size,visible,access}=options;
    const sp=options.lineHeight??(sub ? hh*.58 : hh);
    const inset=sub&&w>=127?30:0;
    const children=[label(name+'-caption',inset+1,0,w-inset-2,sp,caption(),captionSize,{bold:true,color:options.color??IVORY})];
    bind[name+'-caption']={text:caption};
    if(sub){
      const detail = name==='call'?'call-bonus':name+'-detail';
      children.push(label(detail,inset+1,sp-3,w-inset-2,hh-sp,sub(),(zh?15:14)*unit,{color:0xf2cd90}));
      bind[detail]={text:sub,retainLastText:true};
    }
    // The buttons have fixed non-overlapping boxes. Submit their native
    // graphics together, then their text together. Keep the same single
    // accessible button, location, visibility and individual text handles.
    parts.push({type:'panel',name,role:'button',...box(xx,yy,w,hh),label:caption(),children:[]});
    for(const child of children){
      captions.push({...child,x:xx+child.x,y:yy+child.y,semantic:false});
      if(visible)bind[child.name].visible=visible;
    }
    bind[name]={tap:fn,label:access??caption,...(visible?{visible}:{}),...(fill?{color:fill}:{})};
  };
  const insetNote = layout.target && c ? Math.round(h*.35) : 0;
  const topH=tall?58:h-insetNote, controlW=Math.max(layout.target,tall?68:wide?105:85);
  const statusW=tall?width:Math.min(710*unit,width-controlW*3-46);
  const statusNames=c?['silver','lives','grain','water']:['silver','lives'];
  const span=tall?statusW:statusW*.74;
  parts.push(panel(x,y,statusW,topH+insetNote,INK,{name:'status-strip',alpha:.90}));
  const sw=span/statusNames.length;
  statusNames.forEach((name,i)=>{
    line(name,x+i*sw,y,sw,topH,()=>s[name],{color:name==='silver'?GOLD:name==='lives'?0xffb298:name==='grain'?IVORY:0x99e1d7,
      bold:true,size:(zh?20:17)*unit});
    // Keep only the read-only counter raster visible until its replacement is ready.
    bind[name].retainLastText=true;
    if(i)parts.push(panel(x+i*sw,y+topH*.27,1,topH*.46,GOLD,{alpha:.48}));
  });
  const waveX=tall?x:x+span, waveY=tall?y+topH+5:y;
  const waveW=tall?width-3*controlW-19:statusW-span;
  if(tall)parts.push(panel(waveX,waveY,waveW,h,INK,{alpha:.85}));
  line('wave-time',waveX,waveY,waveW,topH,()=>s.waveText,{bold:true,size:Math.min(18*unit,waveW/(zh?8:10.3))});
  if(c){
    const forecast=()=>s.forecast;
    const noteWidth=insetNote?statusW:tall?width:Math.min(478,statusW);
    const top=insetNote?y+topH:waveY+h+5;
    if(insetNote)parts.push(panel(x+12,top-1,noteWidth-24,1,GOLD,{alpha:.38}));
    else parts.push(panel(x,top,noteWidth,32,INK,{alpha:.76}));
    line('conditions',x+4,top,noteWidth-8,insetNote||32,()=>text(forecast().weather)+'   ·   '+desc(forecast().objective),
      {size:(zh?17:15)*(insetNote?unit:1),color:0xf0d9ac});
  }
  const utilityY=tall?waveY:y;
  ['reset','speed','menu'].forEach((name,i)=>{
    const title=()=>name==='reset'?t(!app.three?'guidebook':app.zoom>1.001?'resetCamera':'zoomIn'):s[name];
    control(name,x+width-(3-i)*(controlW+5)+5,utilityY,controlW,h,title,actions[name],{
      captionSize:(zh?20:16)*unit,fill:()=>name==='menu'?0x552f26:INK
    });
  });
  const active =()=>s.callReady;
  const cmdY=end-h, deckW=Math.min(width, (c?1050:680)*unit), deckX=x+(width-deckW)/2;
  const top=tall&&c ? cmdY-h-6 : cmdY;
  const add=(name,xx,yy,w,hh)=>{
    const gate = name.startsWith('gate-'), index=Number(name.slice(-1));
    if(gate){
      const info=()=>s.forecast?.gates[index], item=()=>s.gates[index];
      const caption=()=>c?text(info()):t(index?'gateMark1':'gateMark0');
      const sub=()=>{
        const g=app.world.gates[index], left=g.shutLeft || g.cooldownLeft;
        if(left>0)return Math.ceil(left)+'s';
        if(c)return t('gateTotals',{foes:info().boats,grain:info().grain});
        return item().near?'◇ '+item().near:'◆';
      };
      control(name,xx,yy,w,hh,caption,()=>actions.gate(index),{sub,captionSize:zh?size:16*unit,
        fill:()=>s.held===name?READY:item().shut?RED:item().cooling?MUTE:JADE,
        access:()=>c?caption()+' · '+desc(info()):item().label});
    }else if(name==='call'){
      control(name,xx,yy,w,hh,()=>active()?t(app.world.state==='ready'?'callShort':'nextShort'):t('underwayShort'),
        actions.call,{fill:()=>active()?RED:DEEP,access:()=>s.call,sub:()=>active()?splitCallWords(s.callText).value:
          t('wave',{n:Math.max(1,app.world.wave+1),total:app.world.waves.length})});
    }else if(name==='landing-preview'){
      control(name,xx,yy,w,hh,()=>t('landingPreview'),actions.landing,
        {visible:()=>s.landingVisible,fill:()=>s.landingPressed?SELECT:JADE});
    }else{
      const key=name==='bypass'?'canal':name, info=()=>s.forecast[key], available=()=>info().ok;
      const caption=()=>text(info()), sub=()=>{
        const data=info();
        if(key==='skill'&&c.skillLeft>0)return '★ '+Math.ceil(c.skillLeft)+'s';
        if(data.cooldown>0)return Math.ceil(data.cooldown)+'s';
        if(key==='dock')return data.cost?t('silver',{n:data.cost}):t('topLevel');
        if(key==='dispatch')return t('dockLevel',{n:c.dock.level});
        if(key==='skill')return t('rank',{n:c.rank});
        return '↓ '+(c.lock?50:35);
      };
      control(name,xx,yy,w,hh,caption,()=>actions.campaignAction(key),{sub,
        access:()=>caption()+' · '+desc(info()),
        fill:()=>s.held===name?READY:!available()?MUTE:key==='skill'?0x765326:key==='canal'?0x23575a:DEEP});
    }
  };
  const fields=['gate-0','gate-1','bypass','dispatch','dock','skill','call'];
  if(c&&tall) {
    row(deckX,top,deckW,h,6,fields.slice(0,3),[1,1,1],add);
    row(deckX,cmdY,deckW,h,6,fields.slice(3),[1,1,1,1.1],add);
  } else {
    const names=c?fields:app.mode==='intercept'?['gate-0','gate-1','landing-preview','call']:['gate-0','gate-1','call'];
    row(deckX,cmdY,deckW,h,8,names,names.map(n=>n==='landing-preview'?1.35:n==='call'?1.15:1),add);
  }
  parts.push(...captions);
  const guideH=tall?56:layout.target||wide?39:34, guideW=tall?width:Math.min(width,720*unit), gx=x+(width-guideW)/2, gy=top-guideH-6;
  parts.push(panel(gx,gy,guideW,guideH,INK,{alpha:.87}));
  const lines=tall?2:1, font=(tall?18:zh?18:16)*unit;
  const guide=paragraph(()=>s.guide,guideW-14,font,lines);
  for(let i=0;i<lines;i++){
    const id=i?'guide-'+i:'guide';
    line(id,gx+6,gy+i*guideH/lines,guideW-12,guideH/lines,()=>guide(i),{size:font});
    bind[id].color=()=>readColor(s.guideColor);
  }
  return { description:description(layout,parts,t('stage')),bind };
}

export function buildPicker({ layout, app, position, picker, actions }) {
  const safe = layout.safe, f = layout.field, portrait = layout.mode === 'portrait', wide = layout.mode === 'wide',
    margin = clamp(8, 16, Math.min(safe.width, safe.height) * 0.016);
  const tower = picker.tower ?? null, empty = !tower;
  const three = app.three, english = getLanguage()==='en';
  const desiredWidth = portrait ? safe.width - 2 * margin :
    wide ? Math.min(520, Math.max(three && english ? 476 : 420, safe.width * 0.30)) :
      Math.min(three && english ? 430 : 390, Math.max(310, safe.width * 0.35));
  const w = Math.min(desiredWidth, safe.width - 2 * margin);
  const roomBelow = safe.y + safe.height - (f.y + f.height) - 2 * margin;
  // The English upgrade and refund labels need two lines. A short landscape
  // phone also needs room for the same touch targets used by the field.
  const target = three ? layout.target : 0;
  const builtHeight = portrait ? (three ? 259 : 245) : Math.max(wide ? 310 : three ? 255 : 205, 132 + 2*target);
  const wantedHeight = empty ? (portrait ? 424 : wide ? 530 : target ? 460 : 372) : builtHeight;
  const allowedHeight = portrait ? Math.max(1, roomBelow) : safe.height - 2 * margin;
  const h = Math.max(1, Math.min(wantedHeight, allowedHeight));
  const ratio = clamp(0.5, 1, h / wantedHeight), pad = Math.max(6, 12 * ratio), gap = Math.max(4, 8 * ratio);
  let x, y;
  if (portrait) {
    x = safe.x + (safe.width - w) / 2;
    y = app.three && position.y > safe.y + safe.height*.56 ? safe.y+145 : safe.y + safe.height - h - margin;
  }
  else if (wide && safe.x + safe.width - f.x - f.width >= w + 2 * margin) {
    x = f.x + f.width + margin; y = safe.y + margin;
  } else if (wide && roomBelow >= h) {
    x = clamp(safe.x + margin, safe.x + safe.width - w - margin, f.x + (f.width - w) / 2); y = f.y + f.height + margin;
  } else {
    const {x:cx,y:cy} = position;
    x = clamp(safe.x + margin, safe.x + safe.width - w - margin,
      cx > f.x + f.width * 0.55 ? cx - w - 24 : cx + 24);
    y = clamp(Math.max(safe.y + margin, f.y + margin), safe.y + safe.height - h - margin, cy - h * 0.42);
  }
  const parts = [], bind = {}, inner = w - 2 * pad;
  // Nonmodal so the action deck and other plots keep their own input. This paper
  // absorbs clicks in its blank space without adding a bogus keyboard focus item.
  parts.push(panel(x, y, w, h, INK, { name: 'picker-paper', label: t('plotName', { n: picker.plot + 1 }),
    border: { color: 0xa58b5f, width: 2 } }));
  bind['picker-paper'] = { pointerOnly: true, tap: () => {} };
  const title = empty ? t('plotName', { n: picker.plot + 1 }) : t(tower.kind) + ' · ' + t('level', { n: tower.level + 1 });
  const titleH = Math.max(24, 36 * ratio),
    actionH = portrait ? (h >= (empty ? 320 : 225) ? 62 : Math.max(30, 62 * ratio)) :
      wide ? (h >= (empty ? 420 : 290) ? Math.max(target,88) : Math.max(36, 88 * ratio)) : Math.max(target,26,46 * ratio);
  const inset = three && tower ? TITLE_CREST + 12 : 0;
  parts.push(label('picker-heading', x + pad + inset, y + pad, inner - inset, titleH, title, Math.max(15, 24 * ratio),
    { color: GOLD, bold: true, align: 'left' }));
  if (inset) {
    const color = () => TOWER_INK[tower.kind].light;
    parts.push({type:'panel',name:'picker-crest',semantic:false,...box(x+pad+6,y+pad,TITLE_CREST,titleH),children:[]});
    bind['picker-heading'] = { text:()=>title, color };
  }
  const affordable = cost => (app.world?.silver ?? 0) >= cost;
  const actionRowY = y + h - pad - actionH;
  const statH = Math.max(23, (empty ? (portrait ? 88 : wide ? 96 : 76) : portrait ? 41 : 48) * ratio),
    statTop = actionRowY - gap - statH, statLines = 2, noteLines = empty ? 2 : 0,
    lineH = statH / (statLines + noteLines),
    statSize = clamp(11, portrait || wide ? 22 : 18, lineH * 0.84);
  parts.push(panel(x + pad, statTop, inner, statH, DEEP, { alpha: 0.95 }));
  const previewLine = (id, index, words, color) => {
    parts.push(label(id, x + pad + 5, statTop + index * lineH, inner - 10,
      lineH, '', statSize, { color, align: 'left' }));
    bind[id] = { text: words, visible: () => Boolean(words()) };
  };
  const stats = paragraph(() => picker.stats, inner - 10, statSize, statLines);
  const notes = paragraph(() => t((picker.previewKind ?? TOWER_KINDS[0]) + 'Note'), inner - 10, statSize, noteLines);
  for (let i = 0; i < statLines; i++) {
    const id = i ? 'picker-stats-1' : 'picker-stats';
    previewLine(id, i, () => stats(i), IVORY);
  }
  // The selected tower's complete description has its own readable preview;
  // avoid tiny incomplete notes underneath all four touch targets.
  for (let i = 0; i < noteLines; i++) {
    const id = i ? 'picker-note-1' : 'picker-note';
    previewLine(id, statLines + i,
      () => notes(i), GOLD);
  }
  const addAction = (name, xx, yy, ww, hh, words, callback, color) => {
    if (three && english && (name==='upgrade' || name==='sell')) {
      // Keep the full phrase on one native button. Both visible lines have
      // live bindings because the upgrade view is reused for another tower.
      const full=words(), [caption,price]=full.split(/,?\s+(?=\d+\s+\S+$)/);
      const font=Math.min(21*ratio,(ww-12)/10.4,hh*.32);
      parts.push({type:'panel',role:'button',name,...box(xx,yy,ww,hh),label:full,children:[
        label(name+'-caption',3,3,ww-6,hh*.51,caption,font,{bold:true,semantic:false}),
        label(name+'-price',3,hh*.51,ww-6,hh*.42,price,font,{color:0xffdc99,semantic:false})
      ]});
      bind[name]={label:()=>full,color,tap:callback};
      bind[name+'-caption']={text:()=>caption};
      bind[name+'-price']={text:()=>price};
      return;
    }
    parts.push(button(name, xx, yy, ww, hh, '', Math.max(12, Math.min((wide ? 24 : portrait ? 22 : 19) * ratio, ww / 9))));
    bind[name] = { text: words, color, tap: callback };
  };
  if (empty) {
    const start = y + pad + titleH + gap, area = Math.max(1, statTop - gap - start),
      cardH = Math.max(1, (area - gap) / 2), cardW = (inner - gap) / 2;
    TOWER_KINDS.forEach((kind, i) => {
      const xx = x + pad + i % 2 * (cardW + gap), yy = start + Math.floor(i / 2) * (cardH + gap),
        cost = TOWERS[kind].levels[0].cost, name = 'kind-' + kind, selected = () => picker.previewKind === kind;
      const titleSize = clamp(12, (wide ? 24 : portrait ? 22 : 18) * ratio,
        (cardW - 10) / (english ? 11 : 8));
      const caption=(i+1)+' · '+(english?t(kind).replace(/ tower$/i,''):t(kind));
      const costSize=clamp(12,(wide?21:portrait?19:16)*ratio,cardH*.30);
      const offset=three ? crestWidth(cardW,cardH)+11 : 0, textW=cardW-offset-(three?5:0);
      const activeColor=three?TOWER_INK[kind].selected:SELECT;
      parts.push({type:'panel',role:'button',name,...box(xx,yy,cardW,cardH),label:caption,children:[
        label(null,offset,2,textW,cardH*.54,caption,titleSize,{bold:true}),
        label(null,offset,cardH*.51,textW,cardH*.42,t('silver',{n:cost}),costSize,{color:GOLD})
      ]});
      bind[name] = {
        color: () => !affordable(cost) ? MUTE : selected() ? activeColor : three ? DEEP : JADE,
        label: () => t('buildFor', { tower: t(kind), cost }) + '. ' + t(kind + 'Note'),
        tap: (_state, activation) => actions.choose(kind, activation)
      };
    });
    row(x + pad, actionRowY, inner, actionH, gap, ['build-confirm', 'cancel'], [1.65, 1], (name, xx, yy, ww, hh) => {
      if (name === 'cancel') addAction(name, xx, yy, ww, hh, () => t('cancel'), actions.cancel, () => DEEP);
      else {
        const cost = () => TOWERS[picker.previewKind ?? TOWER_KINDS[0]].levels[0].cost;
        addAction(name, xx, yy, ww, hh, () => t('confirmBuild', { cost: cost() }), actions.confirm, () => affordable(cost()) ? RED : MUTE);
      }
    });
  } else {
    const next = TOWERS[tower.kind].levels[tower.level + 1],
      at = y + pad + titleH + gap, buttonsH = Math.max(1, statTop - gap - at);
    if (next) {
      const plotName = parts[0].label;
      bind['picker-paper'].label = () => plotName;
      bind['picker-heading'] ??= {text: () => title};
    }
    const names = next ? ['upgrade', 'sell'] : ['sell'];
    if (!next) parts.push(label(null, x + pad, at, inner / 2, buttonsH, t('topLevel'), Math.max(13, 19 * ratio), { color: GOLD }));
    const sx = next ? x + pad : x + pad + inner / 2, sw = next ? inner : inner / 2;
    row(sx, at, sw, buttonsH, gap, names, names.map(() => 1), (name, xx, yy, ww, hh) => {
      if (name === 'upgrade') addAction(name, xx, yy, ww, hh, () => t('upgradeFor', { n: tower.level + 2, cost: next.cost }),
        actions.upgrade, () => affordable(next.cost) ? SELECT : MUTE);
      else addAction(name, xx, yy, ww, hh, () => t('sellFor', { n: Math.floor(tower.paid * REFUND) }), actions.sell, () => JADE);
    });
    addAction('cancel', x + pad, actionRowY, inner, actionH, () => t('cancel'), actions.cancel, () => DEEP);
  }
  return { description: description(layout, parts, title), bind };
}

