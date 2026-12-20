import {originColor,originIcon,originName} from './origins.mjs';
import {jobsFor,levelOf,promotionInfo} from '../sim/progression.mjs';
import {words} from '../i18n.mjs';
import {circle,ring,arc,rect,line,poly,diamond,plaque,rule,gold,pale,ink,cyan,dim} from './ornament.mjs';

const inks=[
  [gold,0x85e1dd,0xffac62,0x93edb1,0xd6a6ff,0xff7c69,0x9fe6ff],
  [originColor(1),0xb1c2f2,0xe8d488,0xccacff,0xa2e5ff,0xffb76b,0x90e1a3],
  [originColor(2),0xb6c3ff,0xffbea2,0xcda9ff,0xff8963,0x8aefff,0xffdc9e],
  [originColor(3),0xd4adff,0xb5e4a9,0xc393ff,0xffbf78,0x8ceabe,0xff8f9f]
];
const sans='PingFang SC, Microsoft YaHei, Helvetica, sans-serif';
const tau=Math.PI*2;
export const pathColor=(id,origin=0)=>inks[origin]?.[id]??gold;
export const jobName=(id,en,origin=0)=>en?jobsFor(origin)[id].en:jobsFor(origin)[id].name;
export function trainingName(origin,en){
  return origin?originName(origin,en)+(en?' paths':'传承'):words('training',en);
}
export const changePathName=(origin,en)=>origin&&!en?'重选传承':words('changePath',en);
// The first legal free child is only a preview. Never infer a second path
// from level alone or spend a rebirth jade when opening the invitation.
export function nextPromotion(s){
  const p=s.profile,job=p.job??0;
  if(s.trial||s.hunt||job>=3)return 0;
  const id=job*2+1;
  const offer=promotionInfo(p,id);
  return offer.allowed&&!offer.cost?id:0;
}
export function promotionLabel(s,en){
  const id=nextPromotion(s);
  return id?words(id===1?'advance1':'advance2',en):'';
}

// Each path has a distinct seal, drawn directly in the native overlay.
// The final three arguments allow the HUD and training page to share it.
export function crest(g,id,x,y,r,color,origin=0){
  color??=pathColor(id,origin);
  if(!id)return originIcon(g,origin,x,y,r,color);
  const stroke=(...v)=>line(g,color,Math.max(1.55,r*.102),.98,...v.map((n,i)=>(i%2?y:x)+r*n));
  const fill=(...v)=>poly(g,color,.95,...v.map((n,i)=>(i%2?y:x)+r*n));
  const mirror=(...v)=>{for(const d of [1,-1])stroke(...v.map((n,i)=>i%2?n:n*d))};
  const gem=(u,v,d=.13)=>diamond(g,x+u*r,y+v*r,r*d,color);
  const wheel=(d,a=1)=>ring(g,x,y,d*r,color,a,Math.max(1.43,r*.081));
  if(origin===1){
    switch(id){
      case 1: // A veil over two eyes
        mirror(0,-.86,.61,-.36,.79,.39,0,.86);
        mirror(.07,.09,.44,-.14,.33,.12,.09,.17);break;
      case 2: // Hawk leading the hunt
        mirror(.08,-.12,.86,-.74,.71,-.08,.31,.23,.23,.64,0,.89);
        gem(0,-.39,.22);break;
      case 3:
        mirror(.18,-.81,.56,-.48,.09,.74);
        mirror(.79,-.24,.59,.41,.21,.77);gem(0,-.56,.17);break;
      case 4:
        stroke(-.83,.62,.31,-.52,.68,-.71,.46,-.27,-.83,.62);
        stroke(-.69,-.03,-.21,.42);gem(-.49,-.54,.18);gem(.53,.56,.14);break;
      case 5:
        wheel(.55);gem(0,0,.26);
        mirror(.52,-.38,.88,-.39,.57,.24,.16,.66,0,.91);break;
      case 6:
        mirror(.09,.68,.52,.6,.34,.14,0,-.22);
        for(const d of [-1,1]){gem(.68*d,-.18,.18);gem(.31*d,-.58,.21)}
    }
    return;
  }
  if(origin===2){
    switch(id){
      case 1:
        wheel(.71);mirror(.06,-.47,.44,.19,0,.42);gem(0,-.02);break;
      case 2:
        wheel(.8);stroke(0,-.8,.32,-.52,.25,-.18,-.25,.18,-.32,.52,0,.8);
        gem(-.2,-.42,.12);gem(.2,.42,.12);break;
      case 3:
        mirror(.23,-.44,.51,-.44,.72,-.12,.56,.17,.34,.17);
        fill(.06,-.88,-.34,.12,-.05,.05,-.21,.88,.36,-.23,.09,-.18);break;
      case 4:
        mirror(0,.78,.56,.51,.72,-.24,.34,.03,.27,-.48,0,-.91);
        gem(0,.32,.25);break;
      case 5:
        for(let i=0;i<6;i++){
          const c=Math.cos(i*tau/6),s=Math.sin(i*tau/6);
          stroke(.19*c,.19*s,.86*c,.86*s);
          stroke(.52*c-.19*s,.52*s+.19*c,.69*c,.69*s,.52*c+.19*s,.52*s-.19*c);
        }
        wheel(.19);break;
      case 6:
        wheel(.41);mirror(0,-.9,.84,0,0,.9);gem(0,0);
    }
    return;
  }
  if(origin===3){
    switch(id){
      case 1:
        mirror(.04,-.54,.46,-.24,.68,.37,.37,.3,0,.83);
        gem(0,-.77,.13);mirror(.17,-.51,.74,-.67,.54,-.32);break;
      case 2:
        mirror(0,.84,.51,.34,.74,-.28,.34,-.21,0,-.82);
        mirror(.06,.43,.21,.11,0,-.28);break;
      case 3:
        mirror(.04,-.38,.68,-.76,.59,.28,.32,.61,0,.82);
        mirror(.11,-.02,.41,-.19,.29,.11,.11,.04);gem(0,.46,.1);break;
      case 4:
        mirror(0,.73,.83,.47,.47,.02,.15,.29,0,-.38);
        mirror(.24,-.45,.54,-.74,.72,-.36);gem(0,-.62);break;
      case 5:
        mirror(0,.77,.46,.45,.83,-.17,.38,-.12,0,.33);
        mirror(.04,-.77,.29,-.32,0,.19);break;
      case 6:
        wheel(.77);mirror(.03,-.82,.36,-.12,.04,.53);
        gem(0,-.13,.14);gem(0,.79,.12);
    }
    return;
  }
  switch(id){
    case 1:
      mirror(0,-.87,.68,-.64,.57,.36,0,.89);
      mirror(.04,-.4,.35,-.25,.26,.17,0,.4);
      diamond(g,x,y-r*.61,r*.12,color);break;
    case 2:
      mirror(.24,-.33,.88,-.68,.5,.14,.26,.26);
      mirror(.42,.45,.13,.77);
      fill(-.07,-.94,.27,-.2,.08,.09,.21,.22,-.05,.91,-.2,.17,-.13,.07,-.22,-.19);break;
    case 3:
      mirror(0,-.86,.56,.36,.12,.36,0,.1);
      mirror(.27,-.32,.52,-.49,.9,.56,.49,.56,.27,.72,0,.72);
      diamond(g,x,y-r*.23,r*.14,color);break;
    case 4:
      mirror(0,.77,.57,.48,.86,-.16,.52,-.04,.31,.2);
      mirror(0,.76,.34,-.04,0,-.8);
      circle(g,x,y-r*.08,r*.105,color);break;
    case 5:
      mirror(0,.86,.59,.44,.46,.04,.83,-.58,.23,-.26);
      fill(0,-.95,.3,.07,0,.48,-.3,.07);break;
    case 6:
      for(let i=0;i<4;i++){
        const d=Math.cos(i*tau/4),e=Math.sin(i*tau/4);
        fill(.87*d,.87*e,.32*d+.38*e,.32*e-.38*d,.12*d,.12*e);
      }
      ring(g,x,y,r*.56,color,.52,1.2);diamond(g,x,y,r*.13,color);
  }
}

export function pathHint(s,id,en){
  const tr=k=>words(k,en),p=s.profile;
  if(!id)return tr('origin');
  const info=promotionInfo(p,id);
  if(info.selected)return tr(id===p.job?'currentPath':'inherited');
  if(info.reason==='level')return tr('pathLocked')+'  ·  Lv.'+info.required;
  if(info.reason==='branch')return tr('chooseParent')+'  '+jobName(info.parent,en,p.origin);
  if(info.reason==='essence')return tr('noJade');
  if(s.player.ultimate>0)return tr('pathBusy');
  if(info.cost)return tr('trade');
  return tr('freeBranch');
}

// Static illustrations redraw only on selection, locale, level or layout changes.
export function paths(vm,{w,h,en,g,area,orb,label,button}){
  const {s,preview:id}=vm,p=s.profile,current=p.job??0,level=levelOf(p);
  const origin=p.origin??0,hues=inks[origin];
  const tr=k=>words(k,en),entry=jobsFor(origin)[id],offer=promotionInfo(p,id);
  const color=hues[id],x=w/2,y=h/2;
  const name=i=>jobName(i,en,origin);
  rect(g,-480,-760,w+960,h+1520,0x010912,.72);
  if(vm.panel==='changePath'){
    const width=Math.min(690,w-36);
    plaque(g,x,y,width,422);
    label('re-title',changePathName(origin,en),x,y-158,29,gold);rule(g,x,y-127,158);
    label('re-preview',name(current)+'    →    '+name(id),x,y-73,24,color);
    label('re-price',tr('trade')+'   /   '+(p.essence??0),x,y-21,20,gold);
    if(id<3&&current>=3)label('re-loss',tr('losePath'),x,y+24,18,pale);
    label('re-info',vm.pathError?tr('pathError'):tr('keepPath'),x,y+61,18,vm.pathError?0xff9676:dim);
    button('back',tr('back'),x-126,y+140,206);
    button('confirmPath'+id+'-'+current,tr('confirmPath'),x+126,y+140,214,true);
    return;
  }

  const stacked=w<950,wide=w>=1300;
  const width=stacked?705:wide?1240:992,height=stacked?Math.min(978,h-42):Math.min(648,h-36);
  const left=x-width/2,right=x+width/2,top=y-height/2,bottom=y+height/2;
  const pane=stacked?width:wide?730:599,mid=left+pane/2;
  plaque(g,x,y,width,height);
  rect(g,left+10,top+10,width-20,height-20,0x05161e,.95);
  for(const a of [-1,1])for(const b of [-1,1]){
    const sx=x+a*(width/2-16),sy=y+b*(height/2-16);
    line(g,gold,1.3,.76,sx-a*51,sy,sx,sy,sx,sy-b*46);
    diamond(g,sx-a*8,sy-b*8,3,gold);
  }
  orb('back','close',right-49,top+48,22);
  label('path-name',trainingName(origin,en),left+45,top+50,en&&origin?24:stacked?25:wide?33:30,gold,{align:'left'});
  label('path-lv','Lv.'+level+'   '+name(current),left+(stacked?274:321),top+38,wide?22:19,pale,{align:'left'});
  const bx=left+(stacked?274:321),bar=stacked?110:177;
  rect(g,bx,top+61,bar,4,0x30434b);
  rect(g,bx,top+61,bar*(level>=60?1:(p.xp??0)%100/100),4,hues[current]);
  const xp=level>=60?'MAX':(p.xp??0)%100+' / 100';
  label('path-xp',xp,bx+bar+9,top+63,wide?17:14,dim,{align:'left',font:sans});
  label('path-jade',tr('essence')+'  '+(p.essence??0),right-100,top+50,stacked?16:wide?23:19,cyan,{align:'right'});
  line(g,gold,1,.38,left+30,top+91,right-30,top+91);
  const y0=top+150,space=stacked?Math.min(122,(height-523)/2):Math.min(133,(height-352)/2);
  const step=stacked?154:wide?160:129;
  const coord=i=>i===0?[mid,y0]:i<3?[mid+step*(i===1?-1:1),y0+space]:
    [mid+(i-4.5)*step,y0+space*2];
  // A fine bronze wheel behind the connected nodes. Its engraved ticks
  // and star field are deterministic so the chart holds still while browsing.
  const y1=y0+space,r=space*1.38;
  for(const d of [1,1.055,1.16])ring(g,mid,y1,r*d,gold,.124,.85);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    diamond(g,mid+Math.sin(a)*r*1.055,y1+Math.cos(a)*r*1.055,i%6?1.1:2.9,gold,i%6?.23:.48);
    const dx=Math.sin(31*i)*(pane*.43),dy=Math.cos(47*i)*space*1.27;
    circle(g,mid+dx,y1+dy,1+i%3*.26,i%3===0?cyan:gold,.28);
  }
  for(let i=1;i<=6;i++){
    const [tx,ty]=coord(i),[ax,ay]=coord(Math.floor((i-1)/2));
    const trained=promotionInfo(p,i).selected,focus=i===id||id>2&&offer.parent===i;
    const c=trained?hues[current]:focus?color:gold;
    const knee=ay+space*.59;
    line(g,c,trained?2.5:1.35,trained?.88:focus?.7:.36,ax+(tx>ax?18:-18),ay+18,
      ax+(tx-ax)*.43,knee,tx,knee,tx,ty-24);
    diamond(g,tx,knee,3.6,c,trained||focus?.97:.48);
  }
  for(let i=0;i<7;i++){
    const [cx,cy]=coord(i),r=i===0?27:28;
    const info=promotionInfo(p,i),active=!i||info.selected,focus=i===id;
    const c=active||focus||info.allowed?hues[i]:0x82979e;
    if(focus){
      circle(g,cx,cy,r+12,c,.08);ring(g,cx,cy,r+8,c,.62);
      for(const k of [-1,1])diamond(g,cx+k*(r+9),cy,4.6,c);
    }
    circle(g,cx,cy,r+1,ink);circle(g,cx,cy,r,c,active?.18:focus?.12:.042);
    ring(g,cx,cy,r,c,focus||active?1:.67,1.9);
    ring(g,cx,cy,r-4,c,.43,.95);
    crest(g,i,cx,cy,18,c,origin);
    if(current===i){diamond(g,cx,cy-r-1,6,c);diamond(g,cx,cy-r-1,3,ink)}
    const text=name(i);
    const size=(en?(text.length>12?15.5:17):20)+(wide?3:0);
    rect(g,cx-step*.46,cy+36,step*.92,23,0x05161e,.93);
    label('node'+i,text,cx,cy+47,size,focus||active?c:dim);
    area('job'+i,cx,cy+8,step-5,Math.min(100,space-1));
  }

  const divider=stacked?y1+space+82:bottom-103;
  const detailX=stacked?x:left+pane+(width-pane)/2;
  if(stacked)line(g,gold,1,.38,left+32,divider,right-32,divider);
  else{
    line(g,gold,1,.36,left+pane,top+109,left+pane,bottom-32);
    rule(g,mid,divider,181);
    const sigil=tr('pathSigil')+'   ·   Lv.10';
    label('sigil',sigil,mid,divider+27,wide?22:19,level>=10?cyan:gold);
    label('sigilHint',tr('sigilEffect'),mid,divider+56,wide?21:17,dim);
  }
  const dTop=stacked?divider+10:top+110;
  const room=bottom-dTop,short=room<343;
  const row=(k,t,f,size,c)=>label(k,t,detailX,dTop+f*room,size+(wide?4:0),c);
  if(!stacked){
    const cy=dTop+room*.105;
    ring(g,detailX,cy,38,color,.43);ring(g,detailX,cy,32,color,.6);
    crest(g,id,detailX,cy,24,color,origin);
    for(const d of [-1,1])line(g,color,1,.44,detailX+d*52,cy,detailX+d*103,cy);
  }
  const t=stacked?.09:.25;
  row('class',name(id),t,stacked?25:29,color);
  row('passive',en?entry.detail:entry.desc,t+(stacked?.118:.089),en?18:20,pale);
  let a,b;
  if(id>=3){
    a='Lv.45   ·   '+(en?entry.ultimateEn:entry.ultimate);
    b=en?entry.ultDetail:entry.ultDesc;
  }else if(id===0){
    a=stacked?'Lv.10   ·   '+tr('pathSigil'):'Lv.15   '+tr('firstPath')+'    /    Lv.35   '+tr('lastPath');
    b=stacked?tr('sigilEffect'):tr('pathSeek');
  }else{
    a='Lv.35   ·   '+tr('lastPath');b=name(id*2+1)+'   /   '+name(id*2+2);
  }
  if(id>=3)row('path-link',origin?tr('charge'):tr('link'+id),stacked?.300:.404,en?15:17,color);
  row('skill-title',a,stacked?.38:.49,19,gold);
  row('skill-detail',b,stacked?.465:.566,en?17:18,dim);
  const hint=vm.pathError?tr('pathError'):id===0&&vm.title?tr('trialGuide'):pathHint(s,id,en);
  const ok=offer.allowed&&!s.player.ultimate;
  row('reason',hint,stacked?.608:.686,18,vm.pathError?0xff9676:ok?gold:cyan);
  const by=bottom-(short?53:70);
  const trial=vm.title&&id>=3;
  if(ok)button('adopt'+id+'-'+current,tr(offer.cost?'retrain':'learn'),detailX+(trial?(wide?105:83):0),by,trial?(wide?186:152):252,true,wide?68:57);
  if(trial)button('trial',ok?tr('trial'):tr('tryLevel'),detailX-(ok?(wide?105:84):0),by,ok?(wide?186:146):230,!ok,wide?68:57);
  if(!ok&&!trial){
    if(current===id&&nextPromotion(s))button('nextPath',tr('nextPath'),detailX,by,248,true);
    else button('back',tr('back'),detailX,by,224);
  }
}
