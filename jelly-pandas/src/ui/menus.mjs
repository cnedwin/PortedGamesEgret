// The island's menus are genuine Egret display trees. One managed root per
// page follows the safe screen plan; native controls, focus and semantics
// are registered only for committed leaves.
import { Bitmap, Sprite } from '@egret/engine';
import { createActionControl, createControlKeys, createHoverControl, createSelectionGroup, createUiRoot, createUiScreenStack } from '@egret/engine/ui';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { CHARMS, CHARM_BY_KEY, PLAY_STYLES, RUN, SKINS, TOY_BY_KEY, TOYS } from '../data.mjs';

const C = { ink: 0x073d49, panel: 0x0a5964, panelInner: 0x073f50, border: 0x57b8b2, cream: 0xfff9dc, hint: 0xb9f3e6,
  gold: 0xffdf7d, green: 0x99f6c9, grove: 0xab3838, surface: 0x126e77, hover: 0x218783, held: 0x09495b,
  red: 0xffb1a7, blue: 0x8fd4ff };
const TRICKS = ['slam', 'bump', 'roll'];
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const DELTA = {
  damage:(v,zh)=>zh?`伤害 +${v}`:`+${v} damage`, cooldown:(v,zh)=>zh?`冷却 ${v} 秒`:`Fires ${-v} s sooner`,
  amount:(v,zh)=>zh?`数量 +${v}`:`+${v} more`, area:(v,zh)=>zh?`范围 +${Math.round(v*100)}%`:`${Math.round(v*100)}% bigger`,
  duration:(v,zh)=>zh?`持续 +${v} 秒`:`Lasts ${v} s longer`, range:(v,zh)=>zh?`射程 +${v}`:`Reaches ${v} m farther`,
  speed:(v,zh)=>zh?`速度 +${v}`:'Faster', knock:(v,zh)=>zh?`击退 +${v}`:'Harder shove',
  pierce:(v,zh)=>zh?`穿透 +${v}`:`Passes through ${v} more`, extra:(_v,zh)=>zh?'效果增强':'Stronger effect'
};

const rect = (g, x, y, w, h, fill, radius = 10, alpha = 1) => {
  if (w <= 0 || h <= 0) return;
  g.beginFill(fill, alpha).drawRoundRect(x, y, w, h, radius, radius).endFill();
};
const box = (x, y, width, height) => ({ x, y, width, height });
const sum = (arr, key, gap) => arr.reduce((v,a)=>v+a[key],0) + Math.max(0,arr.length-1)*gap;
const row = (id, children, gap = 6) => ({
  id, kind:'row', explicitWidth:sum(children,'explicitWidth',gap),
  explicitHeight:Math.max(...children.map(c=>c.explicitHeight)), gap, crossAlign:'center', children
});
const column = (id, children, gap = 6) => ({
  id, kind:'column', explicitWidth:Math.max(...children.map(c=>c.explicitWidth)),
  explicitHeight:sum(children,'explicitHeight',gap), gap, crossAlign:'center', children
});
const evenly = (width, count, gap = 6) => Math.floor((width-(count-1)*gap)/count);

// Paragraph wrapping and font fallback are owned by the engine. The card retains
// its authored rectangle and scales the committed paragraph to keep every line.
function textLine(text,x,y,w,h,size=16,color=C.cream,options={}) {
  return {text,x,y,w,h,size,color,...options};
}
function paragraph(text,x,y,w,h,size=14,color=C.hint,options={}) {
  return [{...textLine(text,x,y,w,h,size,color,options),paragraph:true}];
}
export function createMenus(game, { semantics, atlas, poster, locale, hover=game.hover, onError, onTitleLayout,
  getTouchMode=()=>false, getGamepadMode=()=>false, onChanged=()=>{}, focusCanvas=()=>{} } = {}) {
  const t=key=>locale.t(key),name=def=>locale.name(def),describe=def=>locale.describe(def),zh=()=>locale.zh();
  const stack=game.scope.use(createUiScreenStack({onError}));
  const pages=new Map();
  let wanted, generation=0, ready=Promise.resolve(), closed=false, titleModel, lastFocus='',lastDevice='';
  let offerStatus='',offerStatusBounds=box(0,0,1,1);
  // Keep the live region alive between offers: an existing polite status
  // changes on the first offer and on rerolls rather than inserting an
  // already-filled region only when the sheet is shown.
  const statusHandle=semantics?.add({id:'menu-offer-status',role:'status',
    describe:()=>({name:offerStatus,bounds:offerStatusBounds})});
  if(statusHandle)game.scope.use({dispose:()=>statusHandle.remove()});
  const current=()=>pages.get(stack.snapshot().active);
  const words=(en,cn)=>zh()?cn:en;
  const publish=()=>{onChanged();game.invalidate();};
  function guide() {
    if (getGamepadMode()) return words('Left stick move · Right stick look · A jump · B slam · X roll · D-pad choose · Y reroll · Start menu',
      '左摇杆移动 · 右摇杆转视角 · A 跳跃 · B 下砸 · X 翻滚 · 方向键选卡 · Y 重抽 · Start 菜单');
    return t(getTouchMode()?'touchControls':'controls');
  }
  function queue(work) {
    ready=ready.catch(()=>{}).then(()=>closed?undefined:work());
    void ready.catch(cause=>{if(!closed)onError?.(cause);});
    return ready;
  }
  const record=(page,id)=>page.records.get(id);
  function refresh(page) {
    for(const group of page.groups.values()) {
      if(group.control.enabled!==page.active)group.control.setEnabled(page.active);
      for(const id of group.ids){
        const enabled=!page.specs.get(id)?.disabled;
        if(group.control.isItemEnabled(id)!==enabled)group.control.setItemEnabled(id,enabled);
      }
    }
    for(const [id,rec] of page.records) {
      const spec=page.specs.get(id);
      if(!spec)continue;
      if(rec.control||rec.groupName) {
        const enabled=page.active && !spec.disabled;
        if(rec.control&&rec.control.enabled!==enabled)rec.control.setEnabled(enabled);
        if(rec.hover?.enabled!==enabled)rec.hover?.setEnabled(enabled);
        if(rec.enabled!==enabled){rec.enabled=enabled;rec.registration?.update({disabled:!enabled});}
      }
      rec.paint();
    }
    publish();
  }
  function drawCard(rec, spec) {
    const {surface,w,h,control,hover:pointed,enabled}=rec;
    const snapshot=game.keyboard?.getSnapshot();
    const focused=snapshot?.focusedId===rec.id && snapshot.focusVisible;
    const pressed=!!control?.pressed||!!rec.keyHeld, over=!!pointed?.hovered, selected=!!spec.checked;
    const flags=[enabled,focused,pressed,over,selected,spec.primary,spec.evo,spec.accent,spec.panel].join(':');
    if(rec.last===flags)return;
    rec.last=flags;
    const g=surface.graphics;g.clear();
    if(!spec.action && !spec.panel)return;
    const primary=spec.primary, hot=primary||selected, edge=spec.accent??C.border;
    const rim=focused?0xffffff:hot||spec.evo?C.gold:edge;
    const fill=primary?(pressed?C.grove:over?0xff7942:0xe44731):
      !enabled&&spec.action?C.held:pressed?C.held:over?C.hover:selected?0x12755c:spec.panel?C.panelInner:C.surface;
    const r=Math.min(17,h*.35);
    rect(g,0,2,w,h-2,primary?0x84312b:C.ink,r);
    rect(g,0,0,w,h-3,rim,r,(!enabled&&spec.action)?.4:1);
    const d=focused?3:hot?2.6:1.4;
    rect(g,d,d,w-2*d,h-3-2*d,fill,r-1);
    if(!spec.panel&&!pressed){
      rect(g,4,3,w-8,h*.39,0xffffff,r-3,primary?.125:.058);
      rect(g,r,3,w-r*2,1.5,0xffffff,2,hot?.57:.21);
    }
    if(selected)rect(g,w-14,5,9,9,C.gold,9);
  }
  async function addText(scope,surface,line) {
    if(line.paragraph){
      const label=await game.createParagraphLabel({scope,text:String(line.text),width:Math.max(1,line.w),
        fontFamilies:zh()?['Microsoft YaHei','Noto Sans CJK SC','sans-serif']:['Arial','sans-serif'],
        fontSize:Math.max(8,line.size),lineHeight:Math.max(10,line.size*1.25),
        color:line.color,locale:locale.lang,textAlign:line.align==='left'?'left':'center'});
      await label.ready;
      const bounds=label.bounds,scale=Math.min(1,line.w/Math.max(1,bounds.width),Math.max(1,line.h)/Math.max(1,bounds.height));
      label.display.scaleX=label.display.scaleY=scale;
      label.display.x=line.x+(line.align==='left'?0:(line.w-bounds.width*scale)/2)-bounds.x*scale;
      label.display.y=line.y+(line.vcenter?(line.h-bounds.height*scale)/2:0)-bounds.y*scale;
      surface.addChild(label.display);
      return label;
    }
    // Some platforms expose the heavy Arial face as a separate family.
    const fontFamily=zh()?'Microsoft YaHei':line.bold?'Arial Black, Arial, sans-serif':'Arial';
    const label=await game.createAtlasLabel({scope,text:String(line.text),fontFamily,
      // A regular CJK body avoids the synthetic-heavy 1x raster observed
      // with small 600-weight Chinese descriptions; headings remain bold.
      fontSize:Math.min(60,Math.round(Math.max(8,line.size)*2)),fontWeight:line.bold?800:zh()?400:600,color:line.color,locale:locale.lang,
      ...(line.stroke?{strokeWidth:Math.round(line.stroke*4)*.5,strokeColor:line.outline??C.ink}:{})});
    await label.ready;
    // 7.2.4 scopes the atlas sprite but not its raster children. Each menu
    // line is immutable, so the leaf can own the finished display tree.
    for(let i=0;i<label.display.numChildren;i++)scope.use(label.display.getChildAt(i));
    const bounds=label.bounds;
    const scale=Math.min(.5,line.w/Math.max(1,bounds.width),line.h/Math.max(1,bounds.height));
    label.display.scaleX=label.display.scaleY=scale;
    label.display.x=line.x+(line.align==='left'?0:(line.w-bounds.width*scale)/2)-bounds.x*scale;
    label.display.y=line.y+(line.h-bounds.height*scale)/2-bounds.y*scale;
    surface.addChild(label.display);
    return label;
  }
  async function addPortrait(scope,surface,image) {
    const lease=await Promise.resolve(atlas).catch(()=>undefined);
    if(!lease) {
      const placeholder=scope.use(new Sprite());
      rect(placeholder.graphics,image.x,image.y,image.w,image.h,SKINS[image.index].body,12);
      surface.addChild(placeholder);
      return;
    }
    const bitmap=scope.use(new Bitmap(lease));
    bitmap.sourceRect={x:image.index%4*256+2,y:Math.floor(image.index/4)*256+2,width:252,height:252};
    const factor=Math.min(image.w/bitmap.naturalWidth,image.h/bitmap.naturalHeight);
    bitmap.scaleX=bitmap.scaleY=factor;
    bitmap.x=image.x+(image.w-bitmap.naturalWidth*factor)/2;
    bitmap.y=image.y+(image.h-bitmap.naturalHeight*factor)/2;
    surface.addChild(bitmap);
  }
  function leaf(page, key, w, h, spec={}) {
    w=Math.floor(w);h=Math.floor(h);
    const id=`menu-${page.kind}-${key}`;
    spec={...spec,id,w,h};
    page.nextSpecs.set(id,spec);
    const signature=JSON.stringify([w,h,spec.lines,spec.image,spec.action?true:false,!!spec.panel,spec.group,locale.lang]);
    let source=page.sources.get(id);
    if(source?.signature!==signature) {
      const content={
        revision:(source?.content.revision??-1)+1,
        async prepare({scope}) {
          const surface=scope.use(new Sprite());
          const rec={surface,w,h,id,enabled:false,last:''};
          // The drawing and hit geometry are exactly this leaf's own box.
          if(spec.action){surface.hitArea=box(0,0,w,h);surface.touchEnabled=true;surface.touchChildren=false;}
          rec.paint=()=>drawCard(rec,page.specs.get(id)??spec);
          drawCard(rec,spec);
          const lines=(spec.lines??[]).map(line=>addText(scope,surface,line));
          const [labels]=await Promise.all([Promise.all(lines),spec.image?addPortrait(scope,surface,spec.image):undefined]);
          rec.labels=labels.map(label=>label.display);
          // Draw a background even for a fallback portrait after preparing.
          rec.last='';drawCard(rec,spec);
          page.prepared.set(surface,rec);
          return {content:surface,measuredHeight:h};
        },
        onAttach({scope,content:surface}) {
          const rec=page.prepared.get(surface);
          if(!rec)return;
          page.records.set(id,rec);
          scope.use({dispose:()=>{if(page.records.get(id)===rec)page.records.delete(id);}});
          if(spec.action) {
            const activate=()=>{const s=page.specs.get(id);if(page.active&&wanted&&s?.action&&!s.disabled)s.action();};
            rec.groupName=spec.group;
            if(!spec.group)rec.control=scope.use(createActionControl({input:game.pointer,target:surface,onActivate:activate,
              onPressChange:pressed=>{
                if(pressed&&page.active)game.keyboard?.focus(id,{visible:false,reason:'pointer'});
                rec.paint();publish();
              }}));
            // SelectionGroup is the only pointer/activation authority for
            // roster, party and upgrade choices. The documented keyboard
            // action facade simply selects that same native item by key.
            const choose=()=>page.groups.get(rec.groupName)?.control.select(id);
            const keyAction=rec.control??{
              get enabled(){return rec.enabled;},press(){},release(){if(rec.enabled)choose();}
            };
            if(hover)rec.hover=scope.use(createHoverControl({hover,target:surface,onHoverChange:()=>{rec.paint();publish();}}));
            if(game.keyboard) {
              rec.registration=scope.use(game.keyboard.registerTarget({id,target:surface,disabled:!page.active||!!spec.disabled}));
              scope.use(createControlKeys({keyboard:game.keyboard,target:surface,kind:'action',control:keyAction,
                onPressChange:pressed=>{rec.keyHeld=pressed;rec.paint();publish();}}));
            }
            const semantic=semantics?.add({id,role:spec.role??'button',parent:spec.parent??page.semanticId,
              describe:()=>{
                const s=page.specs.get(id)??spec;
                const info={name:s.name,bounds:semanticBoundsOf(surface),disabled:!page.active||!!s.disabled,
                  focused:game.keyboard?.getSnapshot().focusedId===id};
                if(s.role==='radio'||s.role==='switch')info.checked=!!s.checked;
                return info;
              },
              onActivate:()=>{if(rec.enabled){if(rec.groupName)choose();else {rec.control.press();rec.control.release();}}},
              onFocus:()=>game.keyboard?.focus(id,{visible:true})});
            if(semantic)scope.use({dispose:()=>semantic.remove()});
          }
          // Published from the same committed leaf that draws these words.
          // A button's effect is a sibling, not an illegal child of its
          // leaf semantic role. Button names remain exact for focus/testing.
          const text=spec.semanticText??(spec.lines??[]).map(line=>line.text).filter(Boolean).join(' ');
          if(text&&(!spec.action||spec.semanticDetail)){
            const role=spec.action?'text':spec.semanticRole??'text';
            const semanticId=spec.action?id+'-detail':id;
            const detail=semantics?.add({id:semanticId,role,parent:page.semanticId,describe:()=>{
              const s=page.specs.get(id)??spec;
              const content=s.semanticText??(s.lines??[]).map(line=>line.text).filter(Boolean).join(' ');
              const displays=rec.labels.slice(s.semanticDetail??0);
              const boxes=displays.filter(d=>!d.isDisposed&&d.visible).map(semanticBoundsOf).filter(b=>b.width>0&&b.height>0);
              const x=boxes.length?Math.min(...boxes.map(b=>b.x)):0,y=boxes.length?Math.min(...boxes.map(b=>b.y)):0;
              const bounds=boxes.length?box(x,y,Math.max(...boxes.map(b=>b.x+b.width))-x,Math.max(...boxes.map(b=>b.y+b.height))-y):semanticBoundsOf(surface);
              return {name:String(content),bounds,...(role==='heading'?{level:1}:{})};
            }});
            if(detail)scope.use({dispose:()=>detail.remove()});
          }
        }
      };
      source={signature,content};page.sources.set(id,source);
    }
    return {id,kind:'leaf',explicitWidth:w,explicitHeight:h,content:source.content};
  }
  function label(page,key,w,h,text,size=18,color=C.cream,opts={}) {
    return leaf(page,key,w,h,{semanticText:text,semanticRole:['heading','logo'].includes(key)?'heading':'text',
      lines:[textLine(text,0,0,w,h,size,color,{bold:true,...opts})]});
  }
  function button(page,key,w,h,text,action,opts={}) {
    return leaf(page,key,w,h,{...opts,name:opts.name??text,action,
      lines:opts.lines??[textLine(text,8,4,w-16,h-8,opts.size??17,opts.primary?0xffffff:C.cream,{bold:true})]});
  }
  function textBlock(page,key,w,h,text,size=14,color=C.hint,options={}) {
    return leaf(page,key,w,h,{semanticText:text,lines:paragraph(text,2,1,w-4,h-2,size,color,options)});
  }
  function partyButtons(page,w,h,count,first=1) {
    const state=page.model.state;
    return row(`party-${first}`,Array.from({length:count},(_,n)=>{
      const size=first+n, text=size===1?t('solo'):`+${size-1} ${t(size===2?'friend':'friends')}`;
      return button(page,`party-${size}`,evenly(w,count),h,text,()=>{
        page.live=true;state.party=size;page.model.handlers.onChange?.();rerender(page);
      },{role:'radio',group:'party',parent:'menu-title-party',checked:state.party===size,size:13});
    }));
  }
  function roster(page,w,cardH) {
    const state=page.model.state;
    const cardW=evenly(w,4,5);
    const cards=SKINS.map((skin,index)=>{
      const toy=TOYS[TOY_BY_KEY[skin.start]], ownName=name(skin), toyName=name(toy);
      const face=Math.min(cardH-24,cardW-10);
      return button(page,`skin-${skin.key}`,cardW,cardH,ownName,()=>{
        page.live=true;state.skin=index;page.model.handlers.onChange?.();rerender(page);
      },{name:`${ownName} · ${toyName}`,role:'radio',group:'skin',parent:'menu-title-skins',checked:state.skin===index,accent:skin.body,
        image:{index,x:0,y:4,w:cardW,h:face},
        lines:[textLine(ownName,3,face+3,cardW-6,cardH-face-7,14,C.cream,{bold:true})]});
    });
    return column('roster',[row('roster-row-a',cards.slice(0,4),5),row('roster-row-b',cards.slice(4),5)],5);
  }
  function profile(page,w,h) {
    const index=page.model.state.skin,skin=SKINS[index],toy=TOYS[TOY_BY_KEY[skin.start]];
    const imageW=Math.min(54,h-10);
    return leaf(page,'profile',w,h,{panel:true,accent:skin.body,
      semanticText:`${name(skin)} · ${name(toy)} · ${name(PLAY_STYLES[skin.key])}`,
      image:{index,x:6,y:4,w:imageW,h:h-9},
      lines:[textLine(`${name(skin)}  ·  ${name(toy)}`,imageW+14,4,w-imageW-22,18,16,C.gold,{bold:true,align:'left'}),
        ...paragraph(name(PLAY_STYLES[skin.key]),imageW+14,24,w-imageW-22,h-28,13,C.cream,{align:'left'})]});
  }
  function titleLayout(page,safe) {
    const sw=safe.width,sh=safe.height,portrait=sh>sw,short=sh<405&&!portrait;
    const w=Math.floor(portrait?Math.min(498,sw-38):Math.min(short?505:500,sw*.56,sw-120));
    const gap=short?5:7,margin=short?10:13,cap=short?44:52;
    const tool=Math.min(short?78:90,Math.floor(w*.205)),logoW=w-2*tool-12;
    const logo=(dy,fill,stroke,outline)=>textLine(t('title'),0,dy,logoW,cap-4,zh()?39:34,fill,{bold:true,stroke,outline});
    const children=[row('mast',[
      button(page,'settings',tool,44,words('Settings','设置'),()=>openPopup('settings'),{size:14}),
      leaf(page,'logo',logoW,cap,{semanticText:t('title'),semanticRole:'heading',
        lines:[logo(3,0xffb330,2,0x052d3e),logo(0,0xfff9dc,1.7,0xb24223)]}),
      button(page,'help',tool,44,words('How to play','玩法说明'),()=>openPopup('help'),{size:14})
    ])];
    if(short) {
      const left=Math.floor(w*.56),right=w-left-6;
      const info=column('summary-short',[profile(page,right,56),partyButtons(page,right,44,2,1),partyButtons(page,right,44,2,3)],4);
      children.push(row('title-body',[roster(page,left,73),info]));
    } else {
      const available=portrait?sh*.64:sh-16;
      const cardH=Math.max(61,Math.min(94,Math.floor((available-294)/2)));
      children.push(roster(page,w,cardH));
      children.push(profile(page,w,56));
      children.push(partyButtons(page,w,45,4));
    }
    const h=short?55:64, half=evenly(w,2),best=page.model.handlers.best();
    const mode=(id,word,detail,fn,primary)=>button(page,id,half,h,word,fn,{
      name:primary?words('Lantern Run','追灯赛'):t('play'),primary,accent:primary?C.gold:0x70e7c5,
      lines:[textLine(word,6,3,half-12,h*.52,short?19:22,C.cream,{bold:true,stroke:.65,outline:primary?0x982c1d:C.ink}),
        textLine(detail,6,h*.52,half-12,h*.4,13,primary?0xfff2ad:C.hint,{bold:true})]});
    children.push(row('title-actions',[
      mode('rush',words('Lantern Run  3:00','追灯赛  3:00'),best?words('Best  ','最佳  ')+best:words('Chain 5 for a burst!','集齐五灯 · 开启狂欢'),()=>page.model.handlers.onRush(),true),
      mode('play',words('Survival  15:00','经典生存  15:00'),words('Face 3 candy bosses','守住小岛 · 挑战三首领'),()=>page.model.handlers.onPlay(),false)
    ]));
    if(!short&&!portrait&&sh>=503)children.push(textBlock(page,'guide',w,33,guide(),12,C.hint,{vcenter:true}));
    const tree=column('body',children,gap),W=tree.explicitWidth+margin*2,H=tree.explicitHeight+margin*2;
    const x=portrait?safe.x+(sw-W)/2:safe.x+sw-W-Math.max(8,sw*.023);
    const y=portrait?safe.y+sh-H-7:safe.y+(sh-H)/2;
    return {tree,panel:box(x,y,W,H),origin:box(x+margin,y+margin,tree.explicitWidth,tree.explicitHeight),
      preview:portrait?box(safe.x,safe.y,sw,Math.max(0,y-safe.y-4)):box(safe.x,safe.y,Math.max(0,x-safe.x-6),sh),portrait};
  }
  function cardInfo(card,panda) {
    if(card.type==='heal')return {icon:'🎋',title:t('heal'),tag:'',text:t('healDesc')};
    if(card.type==='bonus')return {icon:'✨',title:t('bonus'),tag:'',text:t('bonusDesc')};
    let info;
    if(card.type==='charm') {const def=CHARMS[card.id];info={icon:def.icon,title:name(def),tag:card.level===1?t('newCharm'):`${t('level')} ${card.level}`,text:describe(def)};}
    else {
      const def=TOYS[card.id];
      if(card.type==='evo')info={icon:def.icon,title:name(def.evo),tag:t('evolve'),text:describe(def.evo),evo:true};
      else if(card.level===1)info={icon:def.icon,title:name(def),tag:t('newToy'),text:describe(def)};
      else info={icon:def.icon,title:name(def),tag:`${t('level')} ${card.level}${card.level===RUN.maxToyLevel?' · '+t('toyMax'):''}`,
        text:Object.entries(def.levels[card.level-2]).map(([key,v])=>DELTA[key]?.(v,zh())??key).join(zh()?'，':', ')};
    }
    if(panda.openingOffer) {
      const starter=TOYS[TOY_BY_KEY[SKINS[panda.skin].start]];
      if(card.type==='toy'&&card.id===TOY_BY_KEY[starter.key])info.tag=t('starterUpgrade')+' · '+info.tag;
      if(card.type==='charm'&&card.id===CHARM_BY_KEY[starter.charm]){
        info.tag=t('starterEvolution');
        info.text+=zh()?`。配合满级${name(starter)}可进化为${name(starter.evo)}。`:
          ` With max-level ${name(starter)}, evolves into ${name(starter.evo)}.`;
      }
    }
    return info;
  }
  function upgradeLayout(page,safe) {
    const panda=page.model.panda,portrait=safe.height>safe.width&&safe.width<650,
      w=Math.floor(Math.min(portrait?520:790,safe.width-34)),cardW=portrait?w:evenly(w,3,8);
    const cardH=portrait?Math.max(111,Math.min(142,Math.floor((safe.height-142)/3))):Math.min(254,Math.floor(safe.height-140));
    const cards=panda.offer.map((card,i)=>{
      const info=cardInfo(card,panda), number=getTouchMode()?'':`${i+1} · `,icon=info.icon;
      const lines=portrait?[
        textLine(icon,9,11,58,60,34,C.cream),
        textLine(number+info.title,73,6,cardW-82,24,17,C.cream,{bold:true,align:'left'}),
        textLine(info.tag,73,31,cardW-82,18,11,C.gold,{align:'left'}),
        ...paragraph(info.text,73,51,cardW-84,cardH-55,13,C.cream,{align:'left',vcenter:true})
      ]:[
        textLine(icon,4,5,cardW-8,Math.min(70,cardH*.29),Math.min(47,cardH*.22)),
        textLine(number+info.title,6,Math.min(75,cardH*.29+7),cardW-12,25,17,C.cream,{bold:true}),
        textLine(info.tag,6,Math.min(101,cardH*.29+33),cardW-12,22,11,C.gold),
        ...paragraph(info.text,9,Math.min(126,cardH*.29+57),cardW-18,cardH-Math.min(126,cardH*.29+57)-8,13,C.cream,{vcenter:true})
      ];
      return button(page,`offer-${i+1}`,cardW,cardH,info.title,()=>page.model.handlers.onPick(i),
        {name:`${i+1}. ${info.title}`,group:'offer',evo:info.evo,lines,semanticDetail:2,
          semanticText:[info.title,info.tag,info.text].filter(Boolean).join(' · ')});
    });
    const children=[label(page,'heading',w,34,t('levelUp'),30,C.gold),portrait?column('deck',cards,7):row('deck',cards,8)];
    children.push(button(page,'reroll',Math.min(w,250),46,`${t(getTouchMode()?'rerollTouch':'reroll')} ×${panda.rerolls}`,
      ()=>page.model.handlers.onReroll(),{disabled:panda.rerolls<=0,size:16}));
    if(panda.openingOffer)children.push(label(page,'reroll-tip',w,16,t('starterReroll'),12,C.hint));
    return centerPanel(column('body',children,5),safe,8);
  }
  function centerPanel(tree,safe,padding=12) {
    const w=tree.explicitWidth+padding*2,h=tree.explicitHeight+padding*2;
    const x=safe.x+(safe.width-w)/2,y=safe.y+(safe.height-h)/2;
    return {tree,panel:box(x,y,w,h),origin:box(x+padding,y+padding,tree.explicitWidth,tree.explicitHeight)};
  }
  function simpleLayout(page,safe) {
    const w=Math.floor(Math.min(440,safe.width-42)),h=46, children=[];
    const model=page.model, kind=page.kind, compact=safe.height<405;
    if(kind==='settings') {
      const state=titleModel.state, change=()=>{titleModel.handlers.onChange?.();rerender(page);};
      children.push(label(page,'heading',w,34,words('Settings','设置'),27,C.green));
      children.push(button(page,'language',w,h,words('Language: English','语言：中文'),()=>{
        locale.setLang(zh()?'en':'zh');rerender(pages.get('jelly-title'));rerender(page);
      }));
      children.push(button(page,'sound',w,h,`${words('Sound','声音')} · ${state.muted?words('Off','关'):words('On','开')}`,()=>{
        state.muted=!state.muted;change();
      },{name:words('Sound','声音'),role:'switch',checked:!state.muted}));
      children.push(button(page,'quality',w,h,`${t('quality')}${t('quality_'+state.quality)}`,()=>{
        state.quality={high:'medium',medium:'low',low:'high'}[state.quality]??'high';change();
      }));
      children.push(button(page,'close',w,h,words('Close','关闭'),closePopup,{primary:true}));
    } else if(kind==='help') {
      children.push(label(page,'heading',w,34,words('How to play','玩法说明'),26,C.gold));
      children.push(textBlock(page,'goal',w,compact?44:64,words('Press the panda to squish it! Collect 5 lanterns for an 8s burst, or survive 15 minutes and beat 3 bosses.','按住首页熊猫，松手看它回弹！追灯赛集五灯狂欢八秒，连拾加分。经典生存守岛十五分钟，击败三位首领。'),14,C.cream,{vcenter:true}));
      children.push(textBlock(page,'moves',w,compact?110:160,guide().split(' · ').join('\n'),compact?13:15,C.cream,{vcenter:true}));
      children.push(button(page,'close',w,h,words('Close','关闭'),closePopup,{primary:true}));
    } else if(kind==='pause') {
      children.push(label(page,'heading',w,36,t('paused'),30,C.green));
      for(const [key,fn]of [['resume',model.handlers.onResume],['restart',model.handlers.onRestart],['quit',model.handlers.onQuit]])
        children.push(button(page,key,w,h,t(key),fn,{primary:key==='resume'}));
      children.push(textBlock(page,'guide',w,compact?44:70,guide(),12.5,C.hint));
    } else if(kind==='end') {
      const sim=model.sim,won=sim.state==='won',human=sim.pandas.find(p=>p.human)??sim.pandas[0];
      children.push(label(page,'heading',w,37,t(won?'victory':'defeat'),26,won?C.green:C.red));
      const values=[[t('survived'),clock(sim.t)],[t('level'),sim.level],[t('kills'),sim.kills]];
      if(sim.lantern) {
        const {record,best}=model.handlers.result??{};
        values.splice(1,2,[words('Lantern bursts','狂欢次数'),sim.lantern.chains],
          [record?words('New best!','新纪录！'):words('Score','本局得分'),sim.lantern.score],
          [words('Squad best','同队人数最佳'),best||'–']);
      } else if(human.tricks)values.push([t('trickTitle'),`${TRICKS.filter(key=>human.tricks[key]).length}/3`]);
      children.push(leaf(page,'stats',w,compact?70:100,{panel:true,lines:values.flatMap(([key,value],i)=>{
        const lineH=(compact?70:100)/values.length;
        return [textLine(key,12,i*lineH,w*.68-12,lineH,14,C.hint,{align:'left'}),
          textLine(String(value),w*.68,i*lineH,w*.32-12,lineH,17,C.cream,{bold:true})];
      }),semanticText:values.map(([key,value])=>`${key}: ${value}`).join(' · ')}));
      const build=[...human.toys.map(toy=>`${TOYS[toy.id].icon}${toy.evo?'★':toy.level}`),
        ...[...human.charms].map(([id,level])=>`${CHARMS[id].icon}${level}`)].join('  ');
      if(build)children.push(leaf(page,'build',w,compact?34:49,{
        lines:paragraph(build,2,1,w-4,(compact?34:49)-2,19,C.gold),
        semanticText:[...human.toys.map(toy=>`${name(toy.evo?TOYS[toy.id].evo:TOYS[toy.id])} ${t('level')} ${toy.level}`),
          ...[...human.charms].map(([id,level])=>`${name(CHARMS[id])} ${t('level')} ${level}`)].join(' · ')
      }));
      children.push(row('end-actions',[
        button(page,'again',evenly(w,2),h,t('again'),model.handlers.onRestart,{primary:true}),
        button(page,'quit',evenly(w,2),h,t('quit'),model.handlers.onQuit)
      ]));
    } else if(kind==='failure') {
      children.push(label(page,'heading',w,36,words('Could not load the island','玩具岛加载失败'),25,C.red));
      children.push(textBlock(page,'detail',w,compact?92:132,String(model.error?.message??model.error),14,C.cream));
      children.push(button(page,'reload',w,h,words('Reload','重新加载'),model.reload,{primary:true}));
    }
    return centerPanel(column('body',children,compact?5:8),safe,12);
  }
  function paintBackdrop(page, layout) {
    const screen=game.screen,{panel:p}=layout;
    const g=page.backdrop.graphics;g.clear();
    const x=p.x,y=p.y,w=p.width,h=p.height;
    if(page.art){
      const image=page.art;
      image.visible=!page.live;
      const scale=Math.max((layout.portrait?screen.width:screen.width*.7)/image.naturalWidth,
        (layout.portrait?y+20:screen.height)/image.naturalHeight);
      image.scaleX=image.scaleY=scale;
      image.x=Math.min(0,Math.max((layout.portrait?screen.width:x)-image.naturalWidth*scale,
        (layout.portrait?screen.width:x)*.52-image.naturalWidth*scale*.33));
      image.y=Math.min(0,((layout.portrait?y+20:screen.height)-image.naturalHeight*scale)*.37);
      // Mirror the lake behind the panel at wide aspect ratios only.
      const lake=page.lake,edge=image.x+image.naturalWidth*scale;
      lake.visible=image.visible&&edge<screen.width;
      if(lake.visible){
        lake.y=image.y;
        lake.scaleX=-scale;lake.scaleY=scale;
        lake.x=edge+image.naturalWidth*scale;
      }
      if(image.visible&&layout.portrait)g.beginFill(0x147780).drawRect(0,y+16,screen.width,screen.height-y-16).endFill();
    }
    if(page.kind!=='title')g.beginFill(0x042533,.7).drawRect(0,0,screen.width,screen.height).endFill();
    rect(g,x-2,y+4,w+4,h,C.ink,25,.69);
    rect(g,x,y,w,h,0xffeaa1,24);
    rect(g,x+2.5,y+2.5,w-5,h-5,0x32b4a5,22);
    rect(g,x+4,y+5,w-8,h-9,C.panel,21);
    rect(g,x+6,y+6,w-12,Math.min(64,h/3),0x1c847f,18,.6);
    page.backdrop.hitArea=box(0,0,screen.width,screen.height);
    if(page.squeeze)page.squeeze.hitArea=layout.preview;

  }
  function syncGroups(page) {
    const entries=new Map();
    for(const [id,rec]of page.records)if(rec.groupName){
      const list=entries.get(rec.groupName)??[];
      list.push({id,rec});entries.set(rec.groupName,list);
    }
    for(const [key,group]of page.groups)if(!entries.has(key)){
      group.control.dispose();page.groups.delete(key);
    }
    for(const [key,list]of entries) {
      // Registration/commit order is not the logical roster order when leaves
      // are reused. Stable spec insertion order retains native group ordering.
      list.sort((a,b)=>[...page.specs.keys()].indexOf(a.id)-[...page.specs.keys()].indexOf(b.id));
      const ids=list.map(v=>v.id),targets=list.map(v=>v.rec.surface);
      const selected=ids.find(id=>page.specs.get(id)?.checked);
      const old=page.groups.get(key);
      if(old&&old.targets.length===targets.length&&old.targets.every((target,i)=>target===targets[i])&&old.control.selected===selected)continue;
      old?.control.dispose();
      const control=page.scope.use(createSelectionGroup({input:game.pointer,
        items:ids.map((id,i)=>({key:id,target:targets[i],enabled:!page.specs.get(id)?.disabled})),
        ...(selected?{selected}:{}),onChange:id=>{
          const spec=page.specs.get(id);
          if(page.active&&wanted&&spec?.action&&!spec.disabled){
            if(key!=='offer'){
              for(const item of ids){
                const s=page.specs.get(item);if(s)s.checked=item===id;
                page.records.get(item)?.paint();
              }
            }
            const focus=game.keyboard?.getSnapshot();
            if(focus?.focusedId!==id)game.keyboard?.focus(id,{visible:!getTouchMode()&&!!focus?.focusVisible});
            spec.action();publish();
          }
        }}));
      page.groups.set(key,{control,ids,targets});
    }
  }
  function announceOffer(page) {
    if(page.kind!=='cards'||!page.active)return;
    const panda=page.model.panda;
    const choices=panda.offer.map((card,index)=>{
      const info=cardInfo(card,panda);
      return `${index+1}. ${[info.title,info.tag,info.text].filter(Boolean).join(' · ')}`;
    });
    offerStatus=[t('levelUp'),...choices,`${t('rerollTouch')} ×${panda.rerolls}`].join(' · ');
    offerStatusBounds=page.layout.panel;
  }
  function firstEligible(page) {
    return [...page.specs.keys()].find(id=>page.records.get(id)?.enabled);
  }
  async function render(page) {
    if(page.scope.state!=='open')return;
    const priorFocus=game.keyboard?.getSnapshot();
    page.nextSpecs=new Map();
    const safe=game.screen.safe;
    const layout=page.kind==='title'?titleLayout(page,safe):page.kind==='cards'?upgradeLayout(page,safe):simpleLayout(page,safe);
    const nextSpecs=page.nextSpecs;
    // Keep the prior committed semantic words/geometry authoritative while
    // labels and the next managed layout are preparing.
    if(!page.layout)paintBackdrop(page,layout);
    const view={width:layout.origin.width,height:layout.origin.height},origin={x:layout.origin.x,y:layout.origin.y};
    if(!page.root) page.root=page.scope.use(createUiRoot({engine:game.engine,scope:page.scope,id:`jelly-${page.kind}`,
      viewport:view,origin,density:1,tree:layout.tree,input:game.pointer}));
    else {page.root.setOrigin(origin);page.root.setViewport(view,1);page.root.setTree(layout.tree,{responsive:true});}
    const token=await page.root.prepare();
    if(page.scope.state!=='open')return;
    const done=page.root.commit(token);
    if(done.postCommitErrors?.length)throw done.postCommitErrors[0];
    page.layout=layout;page.specs=nextSpecs;paintBackdrop(page,layout);
    syncGroups(page);
    refresh(page);hover?.sync();
    if(page.active&&priorFocus?.focusedId){
      // A consumed last reroll (or other changed state) can disable the
      // former control. Never restore an ineligible logical focus target.
      const focus=page.records.get(priorFocus.focusedId)?.enabled?priorFocus.focusedId:firstEligible(page);
      if(focus)game.keyboard?.focus(focus,{visible:priorFocus.focusVisible});
    }
    if(page.kind==='title')onTitleLayout?.({illustrated:!!page.art&&!page.live,portrait:layout.portrait,previewRect:layout.preview,panelRect:layout.panel});
    announceOffer(page);
    publish();
    // A prepared static page may need one more presentation; never repaint it continuously.
    clearTimeout(page.presentTimer);
    page.presentTimer=setTimeout(()=>{if(page.scope.state==='open')game.invalidate();},250);
  }
  function rerender(page) {
    if(!page||page.scope.state!=='open')return;
    if(page.pending)return;
    page.pending=true;
    queue(async()=>{page.pending=false;await render(page);});
  }
  function addGroups(page) {
    if(!semantics)return;
    const groupName=()=>({title:t('title'),cards:t('levelUp'),pause:t('paused'),end:t(page.model.sim?.state==='won'?'victory':'defeat'),
      settings:words('Settings','设置'),help:words('How to play','玩法说明'),failure:words('Could not load the island','玩具岛加载失败')})[page.kind];
    const group=semantics.add({id:page.semanticId,role:'group',describe:()=>({name:groupName(),bounds:page.layout?.panel??box(0,0,1,1),hidden:!page.active})});
    page.scope.use({dispose:()=>group.remove()});
    if(page.kind==='title')for(const [id,key]of [['menu-title-skins','pick'],['menu-title-party','party']]){
      const child=semantics.add({id,role:'radiogroup',parent:page.semanticId,describe:()=>({name:t(key),bounds:page.layout?.panel??box(0,0,1,1)})});
      page.scope.use({dispose:()=>child.remove()});
    }
  }
  function enablePage(page,on) {
    if(page.active===on)return;
    if(!on)page.press?.setEnabled(false);
    page.active=on;
    if(on)page.press?.setEnabled(true);
    if(!on)page.savedFocus=game.keyboard?.getSnapshot().focusedId;
    refresh(page);
    if(on) {
      focusCanvas();
      const focus=page.records.get(page.savedFocus)?.enabled?page.savedFocus:firstEligible(page);
      if(focus)game.keyboard?.focus(focus,{visible:false});
      announceOffer(page);publish();
    }
  }
  async function open(kind,model,layer='page') {
    const id=`jelly-${kind}`;
    let resolveOpened,rejectOpened;
    const opened=new Promise((resolve,reject)=>{resolveOpened=resolve;rejectOpened=reject;});
    const lifetime=stack.open({id,layer,back:layer==='modal'?'close':'none',async open(){
      const scope=game.engine.createScope(),backdrop=scope.use(new Sprite());backdrop.touchEnabled=true;backdrop.touchChildren=false;
      const art=kind==='title'&&poster?game.stage.addChild(scope.use(new Bitmap(poster))):null;
      const lake=art?game.stage.addChild(scope.use(new Bitmap(poster))):null;
      game.stage.addChild(backdrop);
      const page={id,kind,model,scope,backdrop,art,lake,live:kind==='title'&&(model.state.skin!==0||model.state.party>1),semanticId:`menu-screen-${kind}`,sources:new Map(),specs:new Map(),
        records:new Map(),groups:new Map(),prepared:new WeakMap(),active:false};
      if(kind==='title'){
        // Native capture keeps a finger that started on the panda separate
        // from menu buttons, even if it moves across them before release.
        const pad=page.squeeze=game.stage.addChild(scope.use(new Sprite()));
        pad.touchEnabled=true;
        const squeeze=createActionControl({input:game.pointer,target:pad,onPressChange(held){
          if(!page.active||!page.layout)return;
          if(held&&!page.live){
            page.live=true;
            if(page.art)page.art.visible=page.lake.visible=false;
            paintBackdrop(page,page.layout);
            onTitleLayout?.({portrait:page.layout.portrait,previewRect:page.layout.preview,panelRect:page.layout.panel,illustrated:false});
            publish();
          }
          model.handlers.onSqueeze?.(held);
        }});
        scope.use({dispose:()=>squeeze.dispose()});
        page.press=squeeze;
      }
      pages.set(id,page);addGroups(page);
      try {await render(page);}
      catch(cause){pages.delete(id);scope.dispose();rejectOpened(cause);throw cause;}
      return {activate(){enablePage(page,true);resolveOpened(page);},deactivate(){enablePage(page,false);},
        close(){pages.delete(id);clearTimeout(page.presentTimer);scope.dispose();publish();}};
    }},{});
    void lifetime.catch(rejectOpened);
    return opened;
  }
  function switchPage(kind,model) {
    wanted=kind;const revision=++generation;
    if(kind!=='cards'&&offerStatus){offerStatus='';offerStatusBounds=box(0,0,1,1);publish();}
    const present=current();
    if(present?.kind===kind&&kind==='cards'){
      present.model=model;rerender(present);return ready;
    }
    if(present)enablePage(present,false);
    return queue(async()=>{
      if(revision!==generation)return;
      await stack.closeAll();
      if(revision!==generation||!kind)return;
      await open(kind,model);
    });
  }
  function openPopup(kind) {
    if(current()?.kind!=='title')return;
    const page=current();enablePage(page,false);
    queue(async()=>{await open(kind,{},'modal');});
  }
  function closePopup() {
    if(!['settings','help'].includes(current()?.kind))return;
    const page=current();enablePage(page,false);
    queue(async()=>{await stack.back();const title=current();if(title?.kind==='title')await render(title);});
  }
  const removeResize=game.onScreenChange(()=>{
    for(const page of pages.values())rerender(page);
  });
  function handleCommand(command) {
    const page=current();
    if(!wanted)return false;
    if(!page?.active)return true;
    if(command==='menu'||command==='back'){
      if(['settings','help'].includes(page.kind))closePopup();
      else if(page.kind==='pause')page.model.handlers.onResume();
      return true;
    }
    if(page.kind==='cards') {
      if(/^pick[1-3]$/.test(command))page.groups.get('offer')?.control.select(`menu-cards-offer-${command.slice(4)}`);
      else if(command==='reroll'&&page.model.panda.rerolls>0)page.model.handlers.onReroll();
      else if(command==='confirm'){
        game.keyboard?.keyDown({code:'Enter',key:'Enter'});game.keyboard?.keyUp({code:'Enter',key:'Enter'});
      }
      else if(['left','up','right','down','previous','next'].includes(command))game.keyboard?.moveFocus(['left','up','previous'].includes(command)?'previous':'next',true);
      return true;
    }
    if(command==='confirm'){
      game.keyboard?.keyDown({code:'Enter',key:'Enter'});
      game.keyboard?.keyUp({code:'Enter',key:'Enter'});
    } else if(['left','up','right','down','previous','next'].includes(command)) {
      game.keyboard?.moveFocus(['left','up','previous'].includes(command)?'previous':'next',true);
    } else return false;
    refresh(page);return true;
  }
  return {
    stack,get kind(){return wanted?(current()?.kind??wanted):undefined;},get ready(){return ready;},
    showTitle(state,handlers){titleModel={state,handlers};return switchPage('title',titleModel);},
    startPlay(){return switchPage(undefined);},hideTitle(){return switchPage(undefined);},
    showCards(panda,handlers){return switchPage('cards',{panda,handlers});},
    hideCards(){if(wanted==='cards')return switchPage(undefined);},
    showMenu(on,handlers){if(on)return switchPage('pause',{handlers});if(wanted==='pause')return switchPage(undefined);},
    showEnd(sim,handlers){return switchPage('end',{sim,handlers});},
    showFailure(error,reload=()=>location.reload()){return switchPage('failure',{error,reload});},
    setTouchMode(){const p=current();if(p)rerender(p);},
    handleCommand,
    update(){
      const page=current();
      if(page?.active){
        for(const rec of page.records.values())rec.paint();
        const state=game.keyboard?.getSnapshot(), focus=`${state?.focusedId??''}:${state?.focusVisible??false}`;
        if(focus!==lastFocus){lastFocus=focus;publish();}
        const device=getGamepadMode()?'pad':getTouchMode()?'touch':'keys';
        if(lastDevice&&lastDevice!==device)rerender(page);
        lastDevice=device;
      }
    },
    dispose(){if(closed)return;closed=true;removeResize();void stack.closeAll().catch(()=>{});}
  };
}
