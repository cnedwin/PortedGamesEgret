import {words} from '../i18n.mjs';
import {ORIGINS} from '../sim/progression.mjs';
import {circle,diamond,gold,ink,line,pale,poly,ring,dim,plaque} from './ornament.mjs';

const accents=[gold,0x7fe3cc,0x9cc7ff,0xff9f95];
const sans='PingFang SC, Microsoft YaHei, Helvetica, sans-serif';
const role=[
  ['近战反击','Melee counters'],['远射穿透','Piercing shots'],
  ['落星连锁','Chain magic'],['群攻汲血','Life drain']
];
export const originColor=id=>accents[id]??gold;
export const originName=(id,en)=>en?ORIGINS[id].en:ORIGINS[id].name;
export const originsTitle=en=>en?'Choose your hero':'选择执印者';
export const slotNote=en=>en?'Each hero has a separate save.':'每位执印者的进度独立保存';
const name=(id,en)=>en?ORIGINS[id].heroEn:ORIGINS[id].hero;
export const originSkill=(id,en)=>en?ORIGINS[id].skillEn:ORIGINS[id].skill;
const reach=(id,en)=>ORIGINS[id].reach+(en?' m':' 米');
// Shared legacy copy in the guide, forge and altar names the original
// active skill. The same substitutions must reach visual and spoken text.
export function skillCopy(text,origin,en){
  if(!origin||typeof text!=='string')return text;
  const name=en?'Surge':'雷震';
  return text.includes(name)?text.replaceAll(name,originSkill(origin,en)):text;
}
export function originRevision(vm){
  const slots=vm.originSlots?.map(v=>v?[v.level,v.chapter,v.clears].join('/'):'').join(',');
  return [vm.originPreview,!!vm.originLoading,!!vm.originError,slots].join('|');
}
function slotText(slot,en){
  if(!slot)return en?'Lv.1 · New':'Lv.1 · 初入山海';
  return 'Lv.'+slot.level+' · '+(en?'Ch. '+slot.chapter:'第 '+slot.chapter+' 章');
}
export function originAction(vm,en){
  if(vm.originLoading)return en?'Loading…':'载入中…';
  if(vm.originError)return en?'Retry':'重新载入';
  const slot=vm.originSlots?.[vm.originPreview];
  return (en?'Story':slot?'主线续行':'主线启程')+' · Lv.'+(slot?.level??1);
}
export function originSpeech(vm,id,en){
  const o=ORIGINS[id],slot=vm.originSlots?.[id];
  return [id===vm.originPreview?(en?'Selected':'已选中'):'',originName(id,en),name(id,en),
    slotText(slot,en),role[id][+!!en],originSkill(id,en),reach(id,en),en?o.detail:o.desc,
    slot?.clears?(en?'Clears ':'通关次数 ')+slot.clears:''].filter(Boolean).join(' · ');
}

// Four seal designs use the HUD's native tessellator. Keep the negative
// spaces open even on the smaller root node in the promotion tree.
export function originIcon(g,id,x,y,r,tone=originColor(id)){
  const points=(a,d=1)=>a.map((v,k)=>k%2?y+r*v:x+d*r*v);
  const stroke=(...a)=>line(g,tone,Math.max(1.55,r*.086),1,...points(a));
  const both=(...a)=>{for(const d of [-1,1])line(g,tone,Math.max(1.5,r*.084),1,...points(a,d))};
  const feather=(...a)=>{for(const d of [-1,1])poly(g,tone,.98,...points(a,d))};
  switch(id){
    case 1: // Swallow and split tail
      feather(.06,-.07,.97,-.69,.72,-.12,.22,.15,.07,.12);
      both(.04,.07,.26,.34,.66,.74,.24,.58,0,.31);
      both(.11,-.18,.27,-.53,.04,-.43);
      diamond(g,x,y-r*.17,r*.136,tone);
      break;
    case 2: // Armillary sphere
      ring(g,x,y,r*.68,tone,.92,r*.071);
      stroke(-.83,.34,-.16,-.19,.79,-.38,.12,.17,-.83,.34);
      stroke(-.31,-.83,.28,.86);
      circle(g,x,y,r*.19,ink);
      diamond(g,x,y,r*.169,tone);diamond(g,x+r*.49,y-r*.49,r*.147,tone);
      break;
    case 3: // Sunbird
      ring(g,x,y+r*.08,r*.299,tone,1,r*.093);
      diamond(g,x,y+r*.08,r*.13,tone);
      feather(.26,-.24,.48,-.65,.94,-.81,.67,-.31,.29,-.06);
      both(.84,-.063,.53,.25,.41,.54,.11,.72,0,.9);
      stroke(0,-.34,0,-.83);diamond(g,x,y-r*.71,r*.137,tone);
      break;
    default: // Bronze tiger mask
      both(.07,-.55,.84,-.55,.65,-.28,.23,-.28,.23,.1,.58,.1,.58,.43,0,.86);
      poly(g,tone,.97,...points([0,-.96,.16,-.19,0,.53,-.16,-.19]));
  }
}

export function drawOrigins(vm,{g,w,h,en,label,button,orb,area}){
  const pick=vm.originPreview??0,o=ORIGINS[pick],tint=originColor(pick);
  const portrait=w<950,wide=w>=1300,left=portrait?31:Math.max(36,Math.min(84,w*.046));
  const panel=portrait?Math.min(499,h*.55):Math.min(750,h-30);
  const top=portrait?h-panel:(h-panel)/2,bottom=top+panel;
  const width=portrait?(w-left*2-18)/2:Math.min(485,w*.398);
  const height=portrait?Math.min(102,panel*.226):Math.min(108,(panel-244)/4);
  const start=portrait?top+height*.53:top+110+height*.5;
  const align={align:'left'},right={align:'right'};
  // Preserve the live model in the clear half of the title scene.
  function shade(x1,y1,x2,y2,values){
    g.beginLinearGradientFill(x1,y1,x2,y2,values.map(([offset,alpha])=>({offset,color:0x020b13,alpha})))
      .drawRect(-480,-760,w+960,h+1520).endFill();
  }
  if(portrait){
    shade(0,top-129,0,h,[[0,0],[.22,.9],[1,.97]]);
    shade(0,0,0,164,[[0,.9],[1,0]]);
  }else{
    shade(-26,0,left+width+173,0,[[0,.99],[.58,.94],[.78,.65],[1,0]]);
    shade(0,h-196,0,h,[[0,0],[1,.81]]);
  }
  const headerY=portrait?55:top+38;
  label('origin-title',originsTitle(en),left+5,headerY,wide?37:33,pale,align);
  label('origin-note',slotNote(en),left+6,headerY+38,wide?19:17,dim,{...align,font:sans,weight:500});
  const end=left+width;
  if(!portrait){
    line(g,gold,1.12,.52,left+224,headerY,end-14,headerY);
    diamond(g,end-9,headerY,4,gold);
  }
  ORIGINS.forEach((o,i)=>{
    const selected=i===pick,slot=vm.originSlots?.[i],c=originColor(i);
    const l=left+(portrait?i%2*(width+18):0),r=l+width;
    const y=start+height*(portrait?Math.floor(i/2):i),d=height*.443;
    const path=[l+14,y-d,r-17,y-d,r,y-d+17,r,y+d-6,r-6,y+d,l+14,y+d,l,y+d-14,l,y-d+14,l+14,y-d];
    poly(g,ink,selected?.98:.71,...path);
    if(selected){
      poly(g,c,.13,...path);
      line(g,c,1.56,.94,...path);
      line(g,c,3.1,.97,l+1,y-d+17,l+1,y+d-17);
      diamond(g,r-1,y,6,c);diamond(g,r-1,y,3,ink);
    }else line(g,c,.91,.34,...path);
    const cx=l+(portrait?44:51),radius=d*.737;
    ring(g,cx,y,radius,c,selected?.93:.51,1.47);
    if(selected)ring(g,cx,y,radius+4.4,c,.46,.86);
    originIcon(g,i,cx,y,radius*.69,c);
    const x=cx+(portrait?44:54);
    label('origin-role'+i,originName(i,en),x,y-14,en?22:25,c,align);
    label('origin-hero'+i,name(i,en),r-23,y-14,en?17:20,selected?pale:dim,right);
    label('origin-kind'+i,role[i][+!!en],x,y+16,en?15:17,dim,{...align,font:sans,weight:500});
    label('origin-slot'+i,slotText(slot,en),r-23,y+16,en?15:16,slot?pale:dim,{...right,font:sans,weight:500});
    area('origin'+i,(l+r)/2,y,width,height-4);
  });

  const detailY=portrait?start+height*1.5+36:start+height*3.5+25;
  const skillLabel=originSkill(pick,en),desc=en?o.detail:o.desc;
  const clear=vm.originSlots?.[pick]?.clears??0;
  const info=skillLabel+'    ·    '+(en?'Basic range ':'普攻距离 ')+reach(pick,en);
  label('origin-skill',info,left+6,detailY,wide?26:23,tint,align);
  label('origin-detail',desc,left+6,detailY+36,en?17:20,pale,{...align,font:sans,weight:500});
  if(clear)label('origin-clears',(en?'Clears  ':'累计通关  ')+clear,left+6,detailY+69,16,dim,{...align,font:sans});
  const by=bottom-(portrait?74:65),bw=wide?268:portrait?208:221,bx=w-left-bw*.5;
  if(vm.originLoading){
    plaque(g,bx,by,bw,64);
    label('origin-loading',originAction(vm,en),bx,by,21,dim);
  }else{
    if(vm.originError)label('origin-failed',en?'Could not load this hero':'角色载入失败',bx,by-58,18,0xffb196);
    if(!vm.originError){
      const trialW=portrait?181:wide?246:193;
      button('tryOrigin'+pick,words('trialSelect',en),bx-bw/2-16-trialW/2,by,trialW,false,65);
    }
    button(vm.originError?'retryOrigin':'selectOrigin'+pick,originAction(vm,en),bx,by,bw,true,65);
  }
  orb('back','close',w-52,52,24);
}
