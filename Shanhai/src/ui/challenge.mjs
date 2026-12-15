import {jobsFor} from '../sim/progression.mjs';
import {originName} from './origins.mjs';
import {words} from '../i18n.mjs';
import {crest,jobName,pathColor} from './paths.mjs';
import {circle,diamond,line,plaque,rect,ring,rule,gold,pale,ink,dim,cyan} from './ornament.mjs';

export const metals=[dim,0xdd9866,0xd3e7ee,0xffce68];
export const huntName=en=>en?'Threefold Hunt':'三域逐猎';
export function sealName(origin,id,en){
  if(!origin)return words('relic'+id,en);
  const job=jobsFor(origin)[id];
  return en?job.ultimateEn:job.ultimate+'印';
}
export function trialFocus(origin,id,en){
  const path=jobsFor(origin)[id];
  const power=en?path.ultimateEn:path.ultimate;
  const effect=origin?(en?path.ultDetail:path.ultDesc):words('link'+id,en);
  return power+'   ·   '+effect;
}
export function challenge(vm,{g,w,h,button,label,area,orb}){
  const {preview:id,en,trophies,originPreview:origin}=vm,tr=k=>words(k,en);
  const x=w/2,y=h/2,width=Math.min(w-42,922),step=(width-54)/4;
  rect(g,-480,-760,w+960,h+1520,0x010912,.78);
  plaque(g,x,y,width,572);
  const narrow=width<800;
  label('storm',originName(origin,en)+'   ·   '+tr('challenge'),x,y-236,en?29:32,gold);
  orb('back','close',x+width/2-48,y-239,22);
  rule(g,x,y-203,141);
  label('storm-rules',tr('trialRules'),x,y-173,19,pale);
  for(let j=3;j<=6;j++){
    const ax=x+(j-4.5)*step,ay=y-58,record=trophies[j-3],rank=record?.rank??0;
    const c=pathColor(j,origin),accent=metals[rank],focus=j===id,d=step*.45;
    rect(g,ax-d,ay-84,2*d,195,c,focus?.10:.023);
    for(const k of [-1,1]){
      line(g,focus?c:gold,1.3,focus?.94:.32,ax-k*d,ay-71,ax-k*d,ay-84,ax-k*(d-26),ay-84);
      line(g,focus?c:gold,1.3,focus?.94:.32,ax-k*d,ay+98,ax-k*d,ay+111,ax-k*(d-26),ay+111);
    }
    circle(g,ax,ay-24,39,ink);
    ring(g,ax,ay-24,39,c,focus?1:.52,1.65);
    ring(g,ax,ay-24,34,c,.42);
    crest(g,j,ax,ay-24,24,c,origin);
    for(let m=-1;m<=1;m++)diamond(g,ax+m*15,ay+14,4.6,m+2<=rank?accent:0x3b535d);
    label('duel-name'+j,jobName(j,en,origin),ax,ay+39,en?(narrow?15:18):21,focus?c:pale);
    const medal=tr('medal'+rank);
    label('duel-rank'+j,en?medal:sealName(origin,j,en)+' · '+medal,ax,ay+67,en||narrow?15:17,accent);
    if(record)label('duel-time'+j,(record.tick/60).toFixed(2)+' s',ax,ay+90,15,dim);
    area('job'+j,ax,ay+12,step-5,205);
  }
  label('duel-combo','Lv.45    ·    '+trialFocus(origin,id,en),x,y+84,en&&narrow?18:22,pathColor(id,origin));
  line(g,gold,1,.32,x-width*.44,y+110,x+width*.44,y+110);
  label('duel-tip',tr('trialLesson'),x,y+137,en?17:20,cyan);
  label('duel-rating',tr('trialGrades'),x,y+174,18,pale);
  const gap=(width-46)/3;
  button('spar',tr('spar'),x-gap,y+230,gap-13,false,60);
  button('duel',tr('stormDuel'),x,y+230,gap-13,false,60);
  button('hunt',huntName(en),x+gap,y+230,gap-13,true,60);
}
