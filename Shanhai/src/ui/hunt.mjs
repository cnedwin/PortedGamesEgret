import {gifts,routes,silver,gold as goldRank,recovery} from '../sim/hunt.mjs';
import {realms,numerals} from '../sim/realms.mjs';
import {words} from '../i18n.mjs';
import {metals,huntName} from './challenge.mjs';
import {originName} from './origins.mjs';
import {crest,jobName,pathColor} from './paths.mjs';
import {emblem,colors} from './realms.mjs';
import {circle,ring,line,poly,diamond,rect,plaque,gold,dim,pale,cyan,ink} from './ornament.mjs';

const start={align:'left'},end={align:'right'};
const time=ticks=>(ticks/60).toFixed(2)+' s';
const opening=[
  ['精闪落雷，入池反击','Counter inside the pool'],
  ['水纹收紧时侧闪','Dodge as ripples close'],
  ['循倒影找出真身','Follow the reflection']
];
const tip=(n,en)=>(opening[n-1]??realms[n-1].echo)[+en];
const foe=(n,en)=>en?realms[n-1].foe:realms[n-1].boss;
const site=(n,en)=>en?realms[n-1].en:realms[n-1].name;
const giftNames=(hunt,en)=>hunt.gifts.map(k=>en?gifts[k].en:gifts[k].name).join('  ·  ');
const routeName=(i,en)=>en?'Route '+numerals[i]:'猎线 '+numerals[i];
const hero=({originPreview,preview,en})=>originName(originPreview,en)+'   ·   '+jobName(preview,en,originPreview);

export function huntPanel(panel){
  return panel==='hunt'||panel==='huntPick'||panel==='huntWin'||panel==='huntLoss';
}
function record(vm,i){
  const best=vm.records?.[i];
  return best?words('medal'+best.rank,vm.en)+'   '+time(best.ticks):words('medal0',vm.en);
}

// Small landscape prints under the bronze seals. All drawing stays on the
// retained HUD and changes only when the route, panel or viewport changes.
function landscape(g,n,x,y,w,h){
  const c=colors[n-1],X=t=>x+(t-.5)*w,Y=t=>y+t*h;
  const coords=pts=>pts.map((v,i)=>i%2?Y(v):X(v));
  const shade=(a,...pts)=>poly(g,ink,a,...coords(pts));
  const stroke=(a,...pts)=>line(g,c,1.4,a,...coords(pts));
  g.beginLinearGradientFill(0,y,0,y+h,[{offset:0,color:ink,alpha:1},{offset:.64,color:c,alpha:.52},{offset:1,color:c,alpha:.18}])
    .drawRect(x-w/2,y,w,h).endFill();
  const r=Math.min(w*.081,h*.19);
  circle(g,X(.74),Y(.37),r,c,.72);
  if(n===10)circle(g,X(.74)+r*.32,Y(.37)-r*.15,r*.95,0x30334b);
  shade(.42,0,.52,.14,.34,.24,.57,.32,.49,.57,.62,.81,.43,.87,.51,1,.23,1,1,0,1);
  if(n===1||n===2){
    for(let j=0;j<5;j++){
      const k=j*.071;
      stroke(.52,0,.62+k,.24,.69+k,.65,.65+k,.81,.72+k,1,.64+k);
    }
    if(n===1){
      poly(g,pale,.94,...coords([.28,.07,.13,.42,.21,.4,.16,.65,.28,.34,.19,.38]));
      stroke(.96,.21,.23,.18,.18,.11,.22,.07,.17);
      stroke(.85,.21,.23,.31,.22,.36,.34);
    }else{
      shade(.93,0,0,.42,0,.28,.17,.23,.23,.21,.46,.18,.25,.09,.34,.07,.57,0,.77);
      shade(.89,.7,0,1,0,1,.81,.91,.46,.92,.32,.86,.22,.83,.38,.8,.19);
    }
  }else if(n===3){
    // Moon gate, rippled reflection and petals drifting across the glass.
    const a=Math.min(w*.101,h*.26);
    ring(g,X(.193),Y(.53),a,ink,.96,6);
    ring(g,X(.193),Y(.53),a+3,c,.87,1);
    shade(.96,0,.74,.097,.7,.13,.64,.25,.64,.28,.7,.38,.74);
    for(let j=0;j<3;j++)stroke(.66-j*.13,.11+j*.035,.78+j*.06,.28-j*.035,.78+j*.06);
    for(let j=0;j<13;j++){
      const u=.72+(j*7%13)*.021,v=.12+(j*3%11)*.057;
      poly(g,pale,.79,...coords([u,v,u+.026,v-.01,u+.012,v+.035,u-.006,v+.034]));
    }
  }else if(n===4){
    // Flat-topped red pillars, with pale sediment seams in the canyon.
    for(const [u,v] of [[0,.29],[.135,.13],[.238,.52],[.725,.53],[.859,.34]]){
      shade(.91,u,1,u+.01,v+.12,u+.027,v,u+.104,v-.015,u+.136,v+.22,u+.137,1);
      for(let j=0;j<2;j++)stroke(.53-j*.17,u+.01,v+.12+j*.11,u+.121,v+.094+j*.11);
    }
  }else if(n===5){
    // Flames curl behind the crenellated wall and through the gate.
    for(const [u,v] of [[.12,.29],[.21,.08],[.31,.42],[.79,.36],[.893,.17]]){
      const flame=(a,tone,alpha)=>poly(g,tone,alpha,...coords([
        u-a,.77,u-a*.87,.43+v*.41,u-.4*a,.49+v*.38,u-a*.54,.23+v*.57,u+.66*a,v,
        u+.18*a,.22+v*.73,u+.69*a,.44+v*.29,u+.98*a,.39+v*.38,u+a,.77]));
      flame(.078,0xff5c37,.8);flame(.037,0xffc570,.89);
    }
    for(const edge of [0,.66]){
      for(let j=0;j<6;j++)rect(g,X(edge+j*.057),Y(.64),w*.034,h*.11,ink);
      rect(g,X(edge),Y(.725),w*.34,h*.25,ink);
      for(let j=0;j<3;j++)rect(g,X(edge+.059+j*.108),Y(.751),w*.01,h*.05,c);
    }
  }else if(n===6){
    for(const edge of [0,.73]){
      const v=edge?.41:.24;
      shade(.95,edge,1,edge,v+.07,edge+.052,v,edge+.252,v+.04,edge+.27,1);
      for(let j=0;j<7;j++){
        const u=edge+.043+.023*j;
        poly(g,j%3===1?pale:c,.86,...coords([u,v+.03,u+.019,v+.03,u+.036,.92,u-.014,.92]));
        circle(g,X(u),Y(.84+(j%3-1)*.043),w*.031,c,.46);
      }
    }
  }else if(n===7){
    for(const d of [-1,1]){
      const at=(...pts)=>pts.map((t,k)=>k%2?t:.5+t*d);
      for(let j=0;j<3;j++){
        const u=.207+j*.092,v=.11+j*.14;
        shade(.94,...at(u,1,u+.061,.57,u+.047,v+.13,u-.062,v,u+.005,v+.19,u+.016,.55,u-.063,1));
      }
      for(let j=0;j<7;j++){
        const u=.156+.047*j,v=.29+.21*Math.sin(j*.51);
        ring(g,X(.5+u*d),Y(v),w*.023,ink,.98,2.4);
      }
    }
  }else if(n===8){
    for(const [u,v] of [[.19,.19],[.86,.39]]){
      for(let j=0;j<3;j++){
        const d=.136-j*.026,t=v+(2-j)*.167;
        shade(.95,u-d,t+.094,u-.04,t+.059,u,t-.04,u+.041,t+.06,u+d,t+.094,
          u+d*.46,t+.145,u+d*.46,.91,u-d*.46,.91,u-d*.46,t+.145);
        stroke(.73,u-d,t+.094,u,t+.12,u+d,t+.094);
        rect(g,X(u)-2,Y(t+.145),4,h*.062,c,.72);
      }
    }
  }else if(n===9){
    for(const d of [-1,1]){
      const t=d===1?.32:.18,u=d===1?.95:.09;
      shade(.98,u-.056,.98,u-.026,t+.11,u+.018*d,t,u+.036,.46,u+.066,.96);
      stroke(.96,u,t+.15,u-.08*d,t);
      for(let j=0;j<8;j++){
        const a=u-j*.029*d,v=t+.088*Math.sin(j*.69);
        shade(.93,a-.019,v,a+.03,v-.026,a+.021,v+.14,a-.031,v+.11);
        const s=v+.22+.18*Math.sin(j*3.74+1);
        line(g,ink,1.7,.93,X(a),Y(v),X(a+.02),Y(s));
        if(j%3===1)diamond(g,X(a+.02),Y(s),2.4,c);
      }
    }
  }else for(const d of [1,-1])for(let j=0;j<3;j++){
    const u=.5+d*(.24+j*.088),v=.13+(j===1?.19:.08);
    shade(.89,u+.084*d,1,u+.021*d,v+.41,u-.048*d,v,u-.071*d,v+.25,u-.08*d,1);
    stroke(.79,u-.048*d,v,u-.071*d,v+.25,u-.08*d,.71);
  }
  shade(.88,0,.72,.1,.84,.28,.75,.42,.9,.65,.84,.72,.92,.92,.68,1,.57,1,1,0,1);
  line(g,c,1.3,.71,X(0),Y(0),X(1),Y(0));
}

// Leg numbers remain legible without colour. A failed leg is not stamped.
function itinerary({g,label,en},i,x,y,w,h,cleared=0){
  const pitch=w/3,tall=pitch<264&&h>220;
  routes[i].forEach((n,j)=>{
    const cx=x+(j-1)*pitch,c=colors[n-1],width=pitch-8,art=h-(tall?132:88);
    rect(g,cx-width/2,y,width,h,ink,.88);
    landscape(g,n,cx,y,width,art);
    emblem(g,cx,y+art*.53,n,true,j<cleared);
    label('hunt-leg'+j,numerals[j],cx-width/2+19,y+20,17,pale);
    if(j<cleared){
      const u=cx+width/2-23,v=y+23;
      circle(g,u,v,12,ink);ring(g,u,v,12,gold);
      line(g,gold,2.1,1,u-6,v,u-1,v+5,u+7,v-5);
    }
    label('hunt-foe'+j,foe(n,en),cx,y+art+(tall?20:13),en?22:tall?28:25,c);
    label('hunt-site'+j,site(n,en),cx,y+art+(tall?53:42),tall?21:en?17:19,pale);
    const hint=tip(n,en);
    if(tall&&en&&hint.length>18){
      const half=hint.length/2;
      const cut=hint.split('').reduce((best,q,k)=>q===' '&&Math.abs(k-half)<Math.abs(best-half)?k:best,0);
      label('hunt-tip'+j,hint.slice(0,cut),cx,y+art+85,18,dim);
      label('hunt-tail'+j,hint.slice(cut+1),cx,y+art+108,18,dim);
    }else label('hunt-tip'+j,hint,cx,y+art+(tall?96:68),tall?18:en&&pitch<264?14:16,dim);
    if(j>0){
      const u=cx-pitch/2,v=y+art*.53;
      diamond(g,u,v,12,ink);
      line(g,gold,2,.94,u-3,v-6,u+3,v,u-3,v+6);
    }
  });
}

function rules(en){
  return en?'Temporary Lv.45 · 2 potions, 3 fights, boons between fights':'临时 Lv.45 · 三战共用两瓶药，战间选赐福';
}
function grades(en){
  return en?'Bronze on victory   ·   Silver at '+silver+' counters   ·   Gold at '+goldRank:
    '通关得铜印   ·   反击 '+silver+' 次得银印   ·   '+goldRank+' 次得金印';
}
export const huntColumns=(w,h)=>w<950&&h>=1110?2:5;
function tracks(vm,ui){
  const {g,w,h,en,label,orb,button,area}=ui;
  const columns=huntColumns(w,h),tall=columns===2;
  const i=vm.route,x=w/2,W=Math.min(w-40,994),H=Math.min(h-28,tall?1210:w<950?868:680);
  const left=x-W/2+28,right=x+W/2-28,top=(h-H)/2,width=right-left;
  const gap=tall?102:w<950?134:94,art=H-gap*routes.length/columns-(tall?337:238);
  plaque(g,x,h/2,W,H);
  label('hunt-title',huntName(en),left+4,top+42,32,gold,start);
  const tone=pathColor(vm.preview,vm.originPreview);
  const path=left+width*(en?.434:.58);
  crest(g,vm.preview,path,top+42,19,tone,vm.originPreview);
  label('hunt-hero',hero(vm),path+33,top+42,en?17:19,tone,start);
  itinerary(ui,i,x,top+83,width,art);
  const row=top+83+art;
  const tag=en?'Choose a final foe':'选择压轴首领';
  label('hunt-order',tag,left+3,row+(tall?32:26),tall?21:18,pale,start);
  const best=vm.records?.[i];
  label('hunt-record',routeName(i,en)+'    /    '+record(vm,i),right-3,row+(tall?32:26),tall?21:19,metals[best?.rank??0],end);
  const step=width/columns,narrow=w<950;
  routes.forEach((route,j)=>{
    const active=i===j,n=route[2],a=colors[n-1],rank=vm.records?.[j]?.rank??0;
    const u=left+(j%columns+.5)*step,v=row+(tall?62:50)+(Math.floor(j/columns)+.5)*gap;
    const dx=step/2-5,dy=gap/2-5;
    rect(g,u-dx,v-dy,dx*2,dy*2,ink,.84);
    rect(g,u-dx,v-dy,dx*2,dy*2,a,active?.21:.032);
    if(active){
      line(g,a,1.8,1,u-dx,v+dy,u-dx,v-dy,u+dx,v-dy,u+dx,v+dy,u-dx,v+dy);
      diamond(g,u,v-dy,6,a);diamond(g,u,v-dy,2.6,ink);
    }else line(g,a,1,.39,u-dx,v+dy,u+dx,v+dy);
    label('hunt-index'+j,numerals[j],u-dx+10,v-dy+19,15,active?a:dim,start);
    for(let k=0;k<3;k++)diamond(g,u+dx-13-12*(2-k),v-dy+19,4,k<rank?metals[rank]:0x425860);
    if(tall)emblem(g,u-dx+64,v+5,n,true,false);
    label('hunt-route'+j,foe(n,en),u+(tall?35:0),v+4,tall?en?23:26:en?(narrow?15:18):22,active?pale:a);
    line(g,dim,1,.45,u-24,v+dy-16,u+24,v+dy-16);
    route.forEach((q,k)=>diamond(g,u-24+k*24,v+dy-16,k===2?5:3.4,colors[q-1]));
    area('route'+j,u,v,step-4,gap-3);
  });
  const y=top+H-56,btn=narrow?177:232;
  if(tall){
    label('hunt-tall-rule',rules(en),x,y-98,21,pale);
    label('hunt-tall-grades',grades(en),x,y-63,20,gold);
    button('chase',en?'Start hunt':'启程逐猎',x,y-2,312,true,69);
  }else{
    label('hunt-rule',rules(en),left+5,y-16,en&&narrow?15:18,pale,start);
    label('hunt-grades',grades(en),left+5,y+16,en&&narrow?15:17,gold,start);
    button('chase',en?'Start hunt':'启程逐猎',right-btn/2-6,y,btn,true,62);
  }
  orb('back','close',right-18,top+42,22);
}

const giftColors=[0xffa087,0xffca72,0x76ebd7,0x9acbff,0xc3a4ff,0xf9886f];
function charm(g,i,x,y,c){
  circle(g,x,y,30,ink);ring(g,x,y,30,c,.83);ring(g,x,y,26,c,.29);
  const cut=(...p)=>line(g,c,2,.95,...p.map((v,k)=>v+(k%2?y:x)));
  if(i===0){
    for(const d of [-1,1])cut(0,18,d*15,3,d*13,-7,d*6,-9,0,-3);
    cut(0,-3,0,8);cut(-5,3,5,3);
  }else if(i===1){
    ring(g,x,y,13,c,.81,2);ring(g,x,y,9,c,.82);
    cut(-17,-17,-3,0);cut(17,-17,3,0);
  }else if(i===2){
    cut(0,-18,11,-1,11,7,6,14,0,16,-6,14,-11,7,-11,-1,0,-18);
    cut(-6,4,-4,9,0,10);
  }else if(i===3){
    for(let j=-1;j<=1;j++)cut(-16+5*j,8*j,9+5*j,8*j,14+5*j,8*j-6,8+5*j,8*j-6);
  }else if(i===4){
    for(const d of [-1,1])cut(10*d,3,9*d,-9,16*d,6,9*d,15,4*d,15);
    diamond(g,x,y-5,7,c);
  }else for(let j=-1;j<=1;j++)cut(j*9-5,15,j*9+4,-14,j*9+4,-6);
}
const nextFoe=(hunt,en)=>{
  const n=routes[hunt.route][hunt.leg+1];
  return (en?'Next   ·   ':'下战   ·   ')+site(n,en)+'   /   '+foe(n,en);
};
const takeGift=en=>en?'Choose a boon':'择一赐福';
const quit=en=>en?'Back to routes':'返回猎线';
function carry(s,en){
  return (en?'HP ':'气血 ')+Math.ceil(s.player.hp)+' / '+s.player.maxHp+'     '+(en?'Potions ':'药水 ')+s.player.potions;
}
function heal(en){
  return en?'Restore '+recovery+' HP and keep your boons until this hunt ends.':'择福后恢复 '+recovery+' 点气血，赐福保留至本次逐猎结束';
}
function choose(vm,{g,w,h,en,label,area,button}){
  const {s}=vm,t=s.hunt,x=w/2,W=Math.min(w-40,924),H=Math.min(h-36,w<950?766:626);
  const left=x-W/2+34,right=x+W/2-34,top=(h-H)/2;
  plaque(g,x,h/2,W,H);
  label('hunt-pick',takeGift(en),left+4,top+43,30,gold,start);
  label('hunt-next',nextFoe(t,en),right-4,top+44,en&&w<950?18:21,colors[routes[t.route][t.leg+1]-1],end);
  line(g,gold,1,.53,left,top+78,right,top+78);
  label('hunt-heal',heal(en),x,top+108,en?18:20,pale);
  const pitch=(H-239)/3;
  t.offers.forEach((id,j)=>{
    const y=top+137+pitch*(j+.5),c=giftColors[id]??cyan,gift=gifts[id];
    const d=pitch/2-6;
    rect(g,left,y-d,right-left,2*d,ink,.81);
    rect(g,left,y-d,right-left,2*d,c,.058);
    line(g,c,2,.84,left,y-d+16,left,y+d-16);
    charm(g,id,left+54,y,c);
    label('gift-name'+j,en?gift.en:gift.name,left+105,y-17,23,c,start);
    label('gift-desc'+j,en?gift.detail:gift.desc,left+105,y+17,en&&w<950?16:18,pale,start);
    if(vm.touch)line(g,c,2,.91,right-42,y-8,right-34,y,right-42,y+8);
    else{
      diamond(g,right-40,y,19,c,.85);diamond(g,right-40,y,17,ink);
      label('gift-key'+j,j+1,right-40,y,17,c);
    }
    area('gift'+j,x,y,right-left,pitch-4);
  });
  const foot=top+H-52;
  label('hunt-hp',carry(s,en),left+4,foot-13,19,pale,start);
  const boons=giftNames(t,en);
  label('hunt-carry',time(t.ticks)+(boons?'     ·     '+boons:''),left+4,foot+16,17,cyan,start);
  button('quit',quit(en),right-107,foot,204,false,55);
}

const retry=en=>en?'Replay this hunt':'原局再战';
const result=(s,en)=>s.rank?(en?'Hunt complete':'三域皆克'):(en?'Hunt ended':'逐猎止步');
function report(s,en){
  const t=s.hunt;
  return [[words('trialTime',en),time(t.ticks)],[words('ripostes',en),t.ripostes],
    [en?'Perfect dodges':'精准闪避',t.perfect],[en?'Hits taken':'承伤次数',t.hits]];
}
function rating(vm){
  const {s,en,awardState}=vm,t=s.hunt;
  if(s.rank)return [words('medal'+s.rank,en),awardState&&words(awardState,en)].filter(Boolean).join('     ·     ');
  return (en?'Fell to ':'止于 ')+foe(s.chapter,en)+'    /    '+t.leg+(en?' of 3 cleared':' 战告捷');
}
function results(vm,ui){
  const {s}=vm,t=s.hunt,{g,w,h,en,label,button}=ui;
  const x=w/2,W=Math.min(w-40,966),H=Math.min(h-36,w<950?754:650);
  const left=x-W/2+30,right=x+W/2-30,top=(h-H)/2,bottom=top+H,width=right-left;
  plaque(g,x,h/2,W,H);
  label('hunt-result',result(s,en),left+4,top+46,30,gold,start);
  label('hunt-award',rating(vm),right-4,top+46,en&&w<950?21:24,s.rank?metals[s.rank]:pale,end);
  itinerary(ui,t.route,x,top+86,width,H-368,s.rank?3:t.leg);
  const stats=report(s,en);
  stats.forEach(([key,value],i)=>{
    const cx=left+(i+.5)*width/4,sy=bottom-219;
    if(i)line(g,gold,1,.36,cx-width/8,sy-29,cx-width/8,sy+27);
    label('hunt-stat'+i,key,cx,sy-17,17,dim);
    label('hunt-value'+i,value,cx,sy+15,24,i===1?gold:pale);
  });
  line(g,gold,1,.37,left,bottom-167,right,bottom-167);
  const name=jobName(s.profile.job,en,s.profile.origin);
  label('hunt-total',routeName(t.route,en)+'   /   '+name,left,bottom-141,en?18:20,pale,start);
  label('hunt-boons',giftNames(t,en),right,bottom-141,en?18:20,cyan,end);
  label('hunt-target',grades(en),x,bottom-108,17,gold);
  button('again',retry(en),x+143,bottom-54,250,true,61);
  button('quit',quit(en),x-143,bottom-54,250,false,61);
}

export function drawHunt(vm,ui){
  rect(ui.g,-480,-950,ui.w+960,ui.h+1900,0x010912,.78);
  if(vm.panel==='hunt')tracks(vm,ui);
  else if(vm.panel==='huntPick')choose(vm,ui);
  else results(vm,ui);
}

export function huntHud(s,en,g,soft,w){
  const t=s.hunt,n=s.chapter,tag=en?'Hunt ':'逐猎 ';
  const right=w-12,span=en?318:245;
  // Retain a small ink wash beneath the text when the ice and sun flare.
  poly(g,ink,.51,11,87,span,87,span-23,148,11,148);
  const edge=right-(t.gifts.length>0?en?248:164:en?160:132);
  poly(g,ink,.51,edge,t.gifts.length?87:115,right,t.gifts.length?87:115,right,148,edge+12,148);
  soft('hunt-stage',tag+(t.leg+1)+' / 3   ·   '+site(n,en),23,104,19,colors[n-1],start);
  soft('hunt-instruction',tip(n,en),23,132,17,pale,start);
  if(t.gifts.length)soft('hunt-gifts',giftNames(t,en),w-30,105,17,cyan,end);
}
export function huntCount(s,en){
  const n=s.hunt.ripostes;
  return (en?'Counters ':'反击 ')+n+(n<goldRank?' / '+goldRank:'  ◆');
}

function routeSpeech(vm,i){
  const {en}=vm;
  return [i===vm.route&&(en?'Selected':'已选中'),routeName(i,en),
    ...routes[i].map(n=>site(n,en)+' · '+foe(n,en)+' · '+tip(n,en)),record(vm,i)].filter(Boolean).join(' · ');
}
export function huntSpeech(vm){
  const {s,en}=vm;
  if(vm.panel==='hunt')return [huntName(en),hero(vm),rules(en),grades(en),routeSpeech(vm,vm.route)].join(' · ');
  const t=s.hunt;
  if(vm.panel==='huntPick')return [takeGift(en),nextFoe(t,en),heal(en),carry(s,en),
    time(t.ticks),giftNames(t,en)].filter(Boolean).join(' · ');
  return [result(s,en),rating(vm),routeName(t.route,en),jobName(s.profile.job,en,s.profile.origin),
    ...report(s,en).map(pair=>pair.join(' ')),giftNames(t,en),grades(en)].filter(Boolean).join(' · ');
}
export function huntAction(id,vm){
  const {en,s}=vm;
  if(id==='hunt')return huntName(en)+' · '+rules(en);
  if(id==='chase')return (en?'Start hunt':'启程逐猎')+' · '+routeName(vm.route,en);
  if(id.startsWith('route'))return routeSpeech(vm,Number(id.at(-1)));
  if(id.startsWith('gift')){
    const j=Number(id.at(-1)),gift=gifts[s.hunt.offers[j]];
    return [j+1,en?gift.en:gift.name,en?gift.detail:gift.desc].join(' · ');
  }
  if(id==='again')return retry(en);
  if(id==='quit')return quit(en);
  return words('back',en);
}
