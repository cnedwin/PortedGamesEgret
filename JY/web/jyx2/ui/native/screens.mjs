import {palette as C,skin,metrics,displayFont} from './theme.mjs';
import {localized} from './words.mjs';

const W='fill', H='fill', b=metrics.target;
const panel=(children,extra={})=>({type:'panel',width:W,height:H,children,...extra});
const label=(name,text,height=28,extra={})=>({type:'text',name,text,width:W,height,align:'left',color:C.cream,size:18,...extra});
const button=(name,text,extra={})=>({type:'button',name,text,width:W,height:b,color:C.jade,textColor:C.cream,fontFamily:displayFont,size:19,...extra});
const row=(children,extra={})=>panel(children,{layout:'row',height:b,gap:8,align:'stretch',...extra});
const column=(children,extra={})=>panel(children,{layout:'column',gap:6,align:'stretch',...extra});
const ornament=(height=2)=>({type:'panel',semantic:false,height,width:W,color:C.gold,alpha:0.75,children:[]});
const profiles=Object.freeze({
  root:{upright:false,tablet:false,titleMenu:'48%',dialogW:'83%'},
  portrait:{upright:true,tablet:false,titleMenu:'92%',dialogW:'96%'},
  tablet:{upright:false,tablet:true,titleMenu:468,dialogW:620},
  tabletPortrait:{upright:true,tablet:true,titleMenu:'86%',dialogW:'78%'}
});
const variant=(label,build,options={})=>({
  label,area:'safe',skin,...options,
  ...Object.fromEntries(Object.entries(profiles).map(([key,profile])=>[key,build(profile)]))
});

export function preparationPolicy(value) {
  const phase=value?.phase??'idle';
  const working=['checking','downloading','reading','extracting','saving','validating','worker','initializing'].includes(phase);
  return {ready:phase==='ready',working,retry:!value?.blocked&&['idle','error','cancelled'].includes(phase),cancel:working};
}
export function preparationStatus(words,value) {
  const phase=value?.phase??'idle', key='prep.'+(value?.blocked??phase);
  const progress=preparationRatio(value);
  // The stable phase is separately captioned; numbers never enter an actionable control label.
  return words.text(words.has(key)?key:'prep.idle')+(progress===undefined?'':(' · '+words.text('progress.percent',{n:Math.floor(progress*100)})));
}
export function preparationRatio(value) {
  if(value?.phase==='ready')return 1;
  if(Number.isFinite(value?.ratio))return Math.min(1,Math.max(0,value.ratio));
  if(Number.isFinite(value?.done)&&Number.isFinite(value?.total)&&value.total>0)return Math.min(1,Math.max(0,value.done/value.total));
  return undefined;
}
// Keep the traveller visible between the title and the journey controls.
// The tools sit on the dark ledge in landscape and below the menu in portrait.
function titleStory(words,p,branding={}) {
  const title=localized(branding.name,words,words.text('title.name'));
  const subtitle=localized(branding.subtitle,words,words.text('title.subtitle'));
  const height=p.upright?(p.tablet?192:150):p.tablet?162:126;
  return column([
    panel([
      label('title-name',title,72,{anchor:'bottom',y:p.tablet?17:8,align:'center',size:branding.size??49,
        color:C.gold,fontFamily:displayFont,bold:true}),
      panel([],{name:'title-script',semantic:false})
    ],{height}),
    panel([
      label('title-subtitle',subtitle,28,{anchor:'center',align:'center',fontFamily:displayFont,color:C.cream,size:19})
    ],{name:'title-verse',height:32,width:'90%'})
  ],{height:height+34,gap:2,align:'center'});
}

export function buildTitle({words,art,branding,showPreparation=true,hasSave=false}={}) {
  const t=k=>words.text(k);
  return variant(localized(branding?.name,words,t('title.name')),p=>{
    const tool=(name,key)=>panel([
      label(name+'-caption',t(key),24,{anchor:'bottom',y:3,align:'center',
        fontFamily:displayFont,size:17,color:C.cream,semantic:false})
    ],{name,role:'button',label:t(key),height:86,width:'fill'});
    const tools=panel([
      showPreparation?tool('data','title.data'):tool('load','title.load'),
      tool('settings','title.settings'),tool('help','title.help')
    ],{name:'tools',layout:'row',gap:4,width:p.upright?'81%':p.tablet?322:'35%',height:86,
        anchor:p.upright?'bottom':'bottom-right',x:p.upright?0:p.tablet?30:20,y:p.upright?24:26});
    const action=(name,key,primary)=>button(name,t(key),{
      size:primary?24:21,fontWeight:600,color:primary?C.paper:C.deep,textColor:primary?C.ink:C.cream
    });
    const status=label('data-status',showPreparation?t('prep.checking'):'',26,
      {size:16,align:'center',color:C.cream});
    const menu=showPreparation?column([
      status,{type:'bar',name:'data-progress',width:W,height:6,value:0,color:C.gold,label:t('prep.progress')},
      {type:'space',height:4},panel([action('retry','action.retry',true),action('cancel','action.cancel',false)],{height:b})
    ],{width:300,align:'center',height:136,gap:8}):column([
      ...(hasSave?[action('continue','title.continue',true),action('new','title.new',false)]:
        [action('new','title.new',true),action('continue','title.continue',false)]),status
    ],{width:306,height:194,gap:8});
    return panel([
      ...(art?[panel([],{name:'title-art-holder',semantic:false})]:[]),
      panel([],{name:'title-wash',semantic:false}),
      column([titleStory(words,p,branding),...(p.upright?[{type:'space',height:H}]:[]),menu,
        ...(p.upright?[{type:'space',height:110}]:[])],{
        anchor:p.upright?'center':'left',x:p.upright?0:p.tablet?55:20,width:p.titleMenu,
        height:p.upright?'92%':H,justify:'center',align:'center',gap:p.upright?0:p.tablet?32:13
      }),tools
    ]);
  });
}

const dialogBody=(name,children)=>column(children,{name,scroll:'vertical',height:H,padding:8,gap:9});
function dialog(words,heading,build,foot,builtOptions={}) {
  const t=k=>words.text(k);
  const compact=heading==='settings.heading'||heading==='confirm.heading';
  return variant(t(heading),p=>column([
    row([label('dialog-heading',t(heading),40,{width:'55%',size:p.tablet?28:24,x:6,
      fontFamily:displayFont,bold:true,color:C.cream,align:'left'}),ornament(1)],{height:40,align:'center',gap:10}),
    build(p),
    row(foot(p),{height:b})
  ],{name:'front-page',anchor:'center',width:p.dialogW,height:compact&&p.upright?570:compact&&p.tablet?456:p.upright?'94%':'96%',padding:p.upright?15:11,gap:p.upright?8:5,card:true,color:C.deep}),{modal:true,...builtOptions});
}
export const DEFAULT_VISUAL_OPTIONS=Object.freeze([
  Object.freeze({id:'high',key:'settings.visual.high'}),
  Object.freeze({id:'balanced',key:'settings.visual.balanced'}),
  Object.freeze({id:'classic',key:'settings.visual.classic'})
]);
export function normalizeVisualOptions(options=DEFAULT_VISUAL_OPTIONS) {
  if(!Array.isArray(options)||!options.length||options.length>4)throw TypeError('visual options: 1 to 4');
  const ids=new Set();
  return options.map(option=>{
    if(!option||typeof option.id!=='string'||!/^[a-z0-9_-]+$/i.test(option.id)||ids.has(option.id))throw TypeError('duplicate or invalid visual option');
    ids.add(option.id);
    return {...option,name:'visual-'+option.id};
  });
}
export const optionWords=(option,words)=>option.key?words.text(option.key):localized(option.label,words,option.id);
export function buildSettings({words,visualOptions=DEFAULT_VISUAL_OPTIONS}={}) {
  const t=k=>words.text(k), options=normalizeVisualOptions(visualOptions);
  return dialog(words,'settings.heading',p=>{
    const short=!p.tablet&&!p.upright;
    // A three-column phone row loses all three symbols and sets the labels at
    // 12 CSS px. Full rows leave space for the existing symbols in both languages.
    const stacked=p.upright&&!p.tablet;
    const h=stacked?58:short?66:b;
    const choices=options.map(option=>button(option.name,optionWords(option,words),{
      size:stacked?21:p.upright?15:19,height:h
    }));
    const audio={type:'toggle',name:'sound',text:t('settings.sound'),width:W,height:h,checked:true,size:19};
    const languageHeading=label('language-heading',t('settings.language'),short?22:stacked?24:27,{color:C.gold,bold:true});
    const languages=row(['zh','en'].map(id=>button('language-'+id,t('settings.'+id),{size:stacked?20:17,height:h})),{height:h});
    // A short landscape screen needs both audio and language within arm's reach,
    // rather than putting the language buttons beneath a clipped scrolling list.
    return {...dialogBody('settings-body',[
      label('visual-heading',t('settings.visual'),short?23:stacked?24:27,{color:C.gold,bold:true,size:19}),
      stacked?column(choices,{gap:5,height:h*choices.length+5*(choices.length-1)}):row(choices,{height:h}),
      ...(p.upright?[audio,languageHeading,languages]:[row([
        column([audio],{width:'40%',justify:'end'}),column([languageHeading,languages],{width:W,gap:short?3:6})
      ],{height:short?91:110,gap:12})]),
      label('settings-status','',23,{size:15,color:C.muted})
    ]),...(short||stacked?{gap:4,padding:3}:{})};
  },()=>[button('back',t('action.back'),{color:C.card}),button('apply',t('action.apply'),{color:C.red})]);
}

export const DEFAULT_HELP=Object.freeze([
  Object.freeze({heading:'help.explore',lines:['help.explore.1','help.explore.2']}),
  Object.freeze({heading:'help.menu',lines:['help.menu.1','help.menu.2']}),
  Object.freeze({heading:'help.save',lines:['help.save.1','help.save.2']})
]);
export function buildHelp({words,sections=DEFAULT_HELP}={}) {
  const t=k=>words.text(k);
  return dialog(words,'help.heading',()=>dialogBody('help-body',
    sections.flatMap((section,i)=>[
      label('help-heading-'+i,localized(section.label,words,section.heading?t(section.heading):''),34,{color:C.gold,bold:true,size:20}),
      ...section.lines.map((line,j)=>label('help-line-'+i+'-'+j,typeof line==='string'?t(line):localized(line,words),42,{
        color:C.muted,size:16
      }))
    ])
  ),()=>[button('back',t('action.back'),{color:C.card})]);
}

export function normalizeSlots(slots=[]) {
  if(!Array.isArray(slots))throw TypeError('invalid save slots');
  const used=new Set();
  return slots.map(slot=>{
    const id=String(slot?.id??'');
    if(!/^[a-z0-9_-]{1,40}$/i.test(id)||used.has(id))throw TypeError('invalid or duplicate save slot identity');
    used.add(id);
    return {...slot,id,name:'slot-'+id,eligible:!(slot.empty||slot.incompatible||slot.disabled)};
  });
}
export function slotCopy(slot,words) {
  const prefix=slot.auto||slot.id==='auto'?words.text('saves.auto'):words.text('saves.slot',{n:slot.labelNumber??slot.id});
  const title=localized(slot.title,words,slot.incompatible?words.text('saves.incompatible'):slot.empty?words.text('saves.emptySlot'):'');
  const detail=localized(slot.detail,words,'');
  return {prefix,title,detail,complete:[prefix,title,detail].filter(Boolean).join(' · ')};
}
function fitRow(text,limit) {
  let width=0,out='';
  for(const char of String(text)){
    const cost=/[\x00-\x7f]/u.test(char)?0.56:1;
    if(width+cost>limit)return out.trimEnd()+'…';
    width+=cost;out+=char;
  }
  return out;
}
export function saveRows(words,slots) {
  return normalizeSlots(slots).map(slot=>{
    const text=slotCopy(slot,words);
    return panel([
      label(undefined,fitRow(text.prefix+(text.title?' · '+text.title:''),19),34,{semantic:false,color:slot.eligible?C.cream:C.muted,bold:true,size:18}),
      label(undefined,fitRow(text.detail,28),27,{semantic:false,color:C.muted,size:15})
    ].map(({name,...part})=>part),{name:slot.name,role:'button',card:true,color:slot.eligible?C.jade:C.card,height:78,padding:9,gap:2,layout:'column',border:{color:C.line,width:1}});
  });
}
export function buildSaves({words,slots=[]}={}) {
  const t=k=>words.text(k);
  return dialog(words,'saves.heading',()=>column([
    label('saves-status',t('saves.loading'),30,{color:C.muted,size:16}),
    dialogBody('save-rows',saveRows(words,slots))
  ],{gap:5}),()=>[button('back',t('action.back'),{color:C.card}),button('import',t('saves.import'),{color:C.red})]);
}
export function buildConfirm({words,confirmCopy}={}) {
  const t=k=>words.text(k);
  return dialog(words,'confirm.heading',()=>dialogBody('confirm-body',[
    label('confirm-line-1',localized(confirmCopy?.line1,words,t('confirm.explain.1')),48,{size:18,color:C.cream}),
    label('confirm-line-2',localized(confirmCopy?.line2,words,t('confirm.explain.2')),48,{size:16,color:C.muted})
  ]),()=>[button('back',t('action.back'),{color:C.card}),button('confirm-new',t('confirm.new'),{color:C.red})]);
}
