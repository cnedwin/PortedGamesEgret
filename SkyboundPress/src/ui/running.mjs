import {padX,padY,padRadius} from '../sim/pad.mjs';
import {POEMS,VERSES} from '../i18n.mjs';
import {clock,ordinal} from './i18n.mjs';
import {box,gradient,dot,stroke,lozenge,polygon,ink,paper,cinnabar} from './woodcut.mjs';

const gold=0xffdb89, silk=0xfff8e4, dark=0x082e36;
const unit=x=>Math.min(1,Math.max(0,x));

// Fade to the scenery before the camera's two central landing targets.
function wash(g,x,w,h) {
  const m=1/(1/(w*w)+1/(h*h));
  g.beginLinearGradientFill(x,0,x+m/w,m/h,[
    {offset:0,color:dark,alpha:.93},{offset:.46,color:dark,alpha:.80},
    {offset:.63,color:dark,alpha:.61},{offset:.86,color:ink,alpha:.13},
    {offset:1,color:ink,alpha:0},
  ]).drawRect(Math.min(x,x+w),0,Math.abs(w),h).endFill();
}

function route(ui,group,course,width) {
  const g=group.graphics, rows=course.rows, length=rows.length-1;
  const splits=[];
  let from=0;
  for(let i=1;i<length;i++) {
    const x=i*width/length;
    if(rows[i]?.length===2 && rows[i-1]?.length===1) {
      const end=rows.findIndex((r,j)=>j>i&&r.length===1);
      const span=(end-i)*width/length;
      stroke(g,[from,0,x,0],paper,2,.59);
      const tracks=[-1,1].map(d=>{
        const path=[x,0,x+5,7*d,x+span-5,7*d,x+span,0];
        stroke(g,path,paper,1.5,.68);
        const line=ui.group(group);
        stroke(line.graphics,path,gold,3);
        return line;
      });
      splits.push({x,tracks,span});
      from=x+span;
    }
    if(course.tiles?.[rows[i]?.[0]]?.kind==='checkpoint')lozenge(g,x,0,3.2,paper);
  }
  stroke(g,[from,0,width,0],paper,2,.59);
  const bars=[];
  from=0;
  for(const split of [...splits,{x:width,span:0}]) {
    const line=ui.group(group,from);
    const w=split.x-from;
    box(line.graphics,0,-1.5,w,3,gold);
    bars.push({line,from,w});
    from=split.x+split.span;
  }
  lozenge(g,width,0,5.5,gold);
  lozenge(g,width,0,3,ink);
  const tip=ui.group(group);
  dot(tip.graphics,0,0,7,dark,.85);
  dot(tip.graphics,0,0,5.6,gold);
  dot(tip.graphics,0,0,3.6,cinnabar);
  let row;
  return s=>{
    if(row===s.row)return;
    row=s.row;
    const x=unit(row/length)*width;
    tip.x=x;tip.y=0;
    for(const b of bars)b.line.scaleX=Math.max(.001,unit((x-b.from)/b.w));
    splits.forEach((f,i)=>{
      const lane=s.choices?.[i];
      f.tracks[0].visible=lane===-1;
      f.tracks[1].visible=lane===1;
      if(x>=f.x&&x<f.x+f.span&&lane)tip.y=7*lane*unit(Math.min(x-f.x,f.x+f.span-x)/5);
    });
    ui.refresh();
  };
}

import {WIND_TIME} from '../sim/world.mjs';
function speedometer(ui,parent,compact) {
  const {group,counter,label,t}=ui;
  const base=group(parent,0,0),g=base.graphics;
  const w=compact?74:115;
  // Split-tip brush, with a rolling curl that travels along the lower edge.
  const cut=[0,0,6,-3,w*.66,-1,w,-2,w-19,.5,w-4,1,5,3];
  g.beginFill(silk,.37);polygon(g,cut);
  const fill=group(base),curl=group(base);
  gradient(fill.graphics,0,0,w,1,[[0,0xff982e],[.64,gold],[1,0xffffd4]]);
  polygon(fill.graphics,cut);
  stroke(curl.graphics,[-12,-2,-7,-7,1,-7,4,-4,2,0,-1,0],gold,1.6);
  const gust=group(base,0,9);
  const segments=[];
  for(let i=0;i<5;i++){
    const seg=group(gust,i*w/5,0),d=w/5-2;
    seg.graphics.beginFill(i===0?gold:0xa8fff4,1);
    polygon(seg.graphics,[0,-2,d-3,-2,d,0,d-3,2,0,2,3,0]);
    segments.push(seg);
  }
  const breeze=group(base);
  for(let k=0;k<3;k++){
    const y=5+k*3;
    const x=k*9;
    breeze.graphics.beginFill(k===1?gold:silk,.9);
    polygon(breeze.graphics,[x,y,x+23,y-.7,x+39,y,x+18,y+.8]);
  }
  const velocity=counter(base,compact?33:40,-17,compact?28:34,silk,1);
  label(base,t('speed'),compact?44:52,-17,15,paper,42,'left');
  const chain=group(parent,w+53,-19);
  const amount=counter(chain,0,4,compact?23:29,gold,0);
  label(chain,t('chain'),-7,2,15,silk,43,'right');
  let old=-1,hit=-2;
  return ({s,time,settings})=>{
    const speed=Math.min(12,Math.max(0,s.speed||0));
    velocity(String(Math.round(speed)));
    fill.scaleX=Math.max(.001,speed/12);
    curl.x=w*fill.scaleX;
    curl.visible=speed>3;
    gust.visible=s.wind>0;
    if(gust.visible)for(let i=0;i<5;i++){
      const fillLeft=5*s.wind/WIND_TIME-i;
      segments[i].visible=fillLeft>0;
      segments[i].scaleX=unit(fillLeft);
    }
    breeze.visible=!settings.reducedMotion&&s.draft>0&&!gust.visible&&speed>5;
    if(breeze.visible){
      const sweep=(time*2.8)%1;
      breeze.x=sweep*(w-46);
      breeze.alpha=Math.sin(Math.PI*sweep);
    }
    if(old!==s.combo){
      if(old>=0&&s.combo>old)hit=time;
      chain.visible=s.combo>1;
      amount('×'+s.combo);
      old=s.combo;
    }
    const punch=settings.reducedMotion?0:unit(1-(time-hit)*3.9);
    chain.scaleX=chain.scaleY=1+.20*punch*punch;
    chain.y=-19-4*punch;
  };
}

function collection(ui,parent,compact,course) {
  const {group,label,counter}=ui;
  const step=compact?38:46,r=compact?15:18;
  const stamps=Array.from(POEMS[course.index]).map((ch,i)=>{
    const n=group(parent,(i-2)*step,0);
    n.rotation=[-4,2,-2][i];
    const slot=have=>{
      const obj=group(n),g=obj.graphics;
      const color=have?paper:0xf6e3b6;
      g.beginFill(have?cinnabar:ink,have?.99:.55);
      polygon(g,[-r+2,-r,r-1,-r+1,r,-r+4,r-1,r-1,-r+1,r,-r,r-4,-r,-r+2]);
      stroke(g,[-r+2,1,-r+2,-r+2,2,-r+3,r-3,-r+2,r-2,r-2,-r+2,r-2,-r+2,3],color,have?1.5:1,have?.98:.72);
      label(obj,ch,0,0,compact?19:23,color,2*r-6,'center',true);
      return obj;
    };
    return {n,blank:slot(false),full:slot(true),hit:-2};
  });
  const extra=course.beads?.length>=100?12:0;
  const count=group(parent,-step*2-r-(compact?77:99)-extra*1.5,0);
  const bead=group(count,0,-1),g=bead.graphics;
  const drop=[0,-16,4,-11,10,1,11,6,9,10,6,12,0,13,-6,12,-9,10,-11,6,-10,1,-4,-11];
  gradient(g,0,-16,0,29,[[0,silk],[.6,gold],[1,0xce8436]],true);
  polygon(g,drop);
  gradient(g,0,-12,0,22,[[0,0x8cffea],[.55,0x31ccca],[1,0x08778d]],true);
  polygon(g,drop.map(n=>n*.76));
  lozenge(g,0,3,4,gold);
  stroke(g,[-7,4,-6,0,-3,-5],silk,1.6);
  lozenge(g,9,-9,3.5,silk);
  const ring=group(count);
  ring.graphics.lineStyle(1.6,gold).drawCircle(0,0,15).lineStyle(0);
  const marks=Array.from({length:6},(_,i)=>{
    const angle=(i+.5)*Math.PI/6;
    const mark=group(count,19*Math.cos(angle),19*Math.sin(angle)-1);
    lozenge(mark.graphics,0,0,2.5,gold);
    return mark;
  });
  const sum=counter(count,(compact?41:55)+extra,2,compact?22:28,silk,1);
  const total=counter(count,(compact?42:57)+extra,2,compact?15:19,gold,0);
  let mask=-1;
  return ({s,time,settings})=>{
    const pulse=settings.reducedMotion?0:unit(s.beadPulse||0);
    bead.scaleX=bead.scaleY=1+.24*pulse;
    ring.visible=pulse>0;
    ring.scaleX=ring.scaleY=1+.93*(1-pulse);
    ring.alpha=pulse;
    const charge=(s.beads??0)%6||(s.draft>0?6:0);
    for(let i=0;i<6;i++)marks[5-i].alpha=i<charge?1:.28;
    sum(String(s.beads??0));total('/'+(s.course.beads?.length??0));
    const now=s.stamps.reduce((m,n)=>m|(1<<n),0);
    for(let i=0;i<stamps.length;i++) {
      const q=stamps[i];
      if(now!==mask) {
        q.full.visible=!!(now&(1<<i));q.blank.visible=!q.full.visible;
        if(mask!==-1&&q.full.visible&&!(mask&(1<<i)))q.hit=time;
      }
      const impact=settings.reducedMotion?0:unit(1-(time-q.hit)*3.7);
      q.n.scaleX=q.n.scaleY=1+.5*impact**3;
      q.n.y=-6*impact**2;
    }
    mask=now;
  };
}

// The nine positions are fixed. Highlight the approaching line, so a miss
// never makes the next inkstone change letter under the player.
function proof(ui,parent,course,compact){
  const {group,label,counter}=ui;
  const gap=compact?24:28;
  const g=parent.graphics;
  gradient(g,-196,0,200,0,[[0,dark,0],[.21,dark,.80],[1,ink,.80]]);
  polygon(g,[-196,-9,-135,-17,1,-17,4,14,-84,16,-152,13,-187,8]);
  const feather=group(parent,-135,-1);
  for(let i=0;i<3;i++){
    const x=i*4,y=i*6;
    feather.graphics.beginFill(gold);
    polygon(feather.graphics,[x-21,y-10,2,y-5,6,y+2,x-14,y-3]);
  }
  const count=counter(parent,-120,0,22,gold,0);
  const slots=Array.from(VERSES[course.index]).map((ch,i)=>{
    const tile=group(parent,(i%3-2)*gap-15);
    const lit=group(tile);
    dot(lit.graphics,0,0,gap*.48,gold);
    label(lit,ch,0,0,gap*.68,ink,gap-4,'center',true);
    const empty=label(tile,ch,0,0,gap*.68,paper,gap-4,'center',true).slot;
    empty.alpha=.67;
    return {tile,lit,empty};
  });
  const rows=course.wells.filter(w=>w.glyph).map(w=>course.tiles[w.tile].row);
  let last=-1,line=0;
  return s=>{
    const next=s.row<=rows[2]+1?0:s.row<=rows[5]+1?1:2;
    const key=s.glyphs+next*512+s.wings*2048;
    if(key===last)return;
    last=key;line=next;
    count('×'+s.wings);feather.alpha=s.wings?1:.42;
    for(let i=0;i<9;i++){
      const a=slots[i];
      a.tile.visible=Math.floor(i/3)===line;
      a.lit.visible=!!(s.glyphs&(1<<i));a.empty.visible=!a.lit.visible;
    }
    ui.refresh();
  };
}

export function hud(ui,vm,band=ui) {
  const {w,h,tall,root,group,t,label,action}=ui;
  const course=vm.s.course,idx=course.index,margin=tall?14:34,top=tall?10:15;
  wash(root.graphics,0,tall?w*.84:Math.min(w*.49,610),tall?222:249);
  wash(root.graphics,w,tall?-w*.9:-Math.min(w*.49,636),tall?167:195);
  const left=band.group(band.root,margin,top+22);
  const titleW=tall?121:158;
  const g=left.graphics;
  box(g,0,-12,27,24,cinnabar);
  g.lineStyle(1,gold,.7).drawRect(1.5,-10.5,24,21).lineStyle(0);
  band.label(left,ordinal(idx),13.5,0,16,paper,21);
  band.label(left,band.name(idx),36,0,tall?18:22,silk,titleW-36,'left',true);
  const timer=band.counter(left,tall?0:titleW+1,tall?35:3,tall?22:25,silk,0);
  const track=route(band,band.group(left,5,tall?62:35),course,tall?150:245);
  const speed=speedometer(band,band.group(left,0,tall?107:90),tall);
  const collect=collection(band,band.group(band.root,w-margin-(tall?65:75),top+23),tall,course);
  action(root,w-(tall?10:25)-54,top,54,54,'','pause',{icon:'pause'});

  const print=proof(band,band.group(band.root,w-margin,top+81),course,tall);
  const toast=band.group(band.root,w-margin,top+122);
  gradient(toast.graphics,-210,0,210,0,[[0,dark,0],[.25,dark,.73],[.9,dark,.88],[1,ink,.7]]);
  polygon(toast.graphics,[-210,-11,-111,-17,-6,-16,0,-11,-3,13,-119,17,-202,12,-181,10]);
  lozenge(toast.graphics,-15,0,5,gold);
  const toastText=band.label(toast,t('checkpoint'),-29,0,18,silk,144,'right');
  const guideW=tall?Math.min(w-40,368):444;
  const help=group(root,(w-guideW)/2,h-66);
  gradient(help.graphics,0,-46,0,114,[[0,dark,0],[.55,dark,.63],[1,dark,.94]],true);
  help.graphics.drawRect((guideW-w)/2,-46,w,114).endFill();
  const controls=group(help);
  const keys=[['WASD','move'],[t('space'),'jump'],['Shift','precision']];
  keys.forEach(([key,keyName],i)=>{
    const step=guideW/3,x=i*step+14;
    box(controls.graphics,x,11,step*.43,28,paper,.96);
    label(controls,key,x+step*.215,25,15,ink,step*.41);
    label(controls,t(keyName),x+step*.67,25,17,silk,step*.38);
  });
  const hint=label(help,t('hold'),guideW/2,25,19,silk,guideW-20);
  const trail=label(help,t('trail'),guideW/2,25,19,silk,guideW-20);
  const letters=label(help,t('letters'),guideW/2,25,19,silk,guideW-20);
  const again=label(help,t('again'),guideW/2,25,19,silk,guideW-20);
  let feedback;
  if(vm.touch) {
    const rad=padRadius(tall);
    const joy=group(root,w*padX,h*padY);
    dot(joy.graphics,0,0,rad,ink,.42);
    joy.graphics.lineStyle(2,paper,.83).drawCircle(0,0,rad).lineStyle(0);
    const thumb=group(joy);
    dot(thumb.graphics,0,0,rad*.42,paper,.84);
    for(let i=0;i<4;i++) {
      const a=i*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a),r=rad*.74;
      stroke(joy.graphics,[dx*r-dy*6,dy*r+dx*6,dx*(r+6),dy*(r+6),dx*r+dy*6,dy*r-dx*6],paper,2);
    }
    const jump=group(root,w*(1-padX),h*padY);
    dot(jump.graphics,0,0,rad,cinnabar,.78);
    jump.graphics.lineStyle(2,paper,.86).drawCircle(0,0,rad-3).lineStyle(0);
    const halo=group(jump);
    halo.graphics.lineStyle(3,gold).drawCircle(0,0,rad+3).lineStyle(0);
    const button=label(jump,t('jump'),0,0,22,paper,rad*1.6);
    feedback=({input,s})=>{
      const scale=rad*.57/Math.max(1,Math.hypot(input.side,input.forward));
      thumb.x=scale*input.side;thumb.y=-scale*input.forward;
      jump.scaleX=jump.scaleY=input.held?.91:1;
      halo.visible=s.wings>0&&!s.grounded&&!s.soaring;
      button.set(t(halo.visible?'wing':'jump'));
    };
  }
  let last='',since=0;
  return {update(state){
    const {s,mode,touch,time,settings}=state;
    timer(clock(s.clock));
    track(s);speed(state);collect(state);print(s);feedback?.(state);
    const notice=mode==='fall'?'fall':s.notice>0?s.noticeKey:'';
    if(notice!==last){
      last=notice;since=time;
      if(notice)toastText.set(t(notice==='mountain'?'hillPath':notice==='wind'?'windPath':notice));
    }
    toast.visible=!!notice;
    toast.x=w-margin+(settings.reducedMotion?0:12*unit(1-(time-since)*7)**2);
    const firstRun=idx===0&&!state.records?.[0]&&!s.resumed&&!s.falls;
    trail.slot.visible=firstRun&&s.row>=2&&s.row<4;
    letters.slot.visible=firstRun&&s.row>=4&&s.row<8;
    again.slot.visible=s.wings>0&&(notice==='verse'||firstRun&&s.row>=11&&s.row<=14);
    controls.visible=!touch&&!s.started;
    hint.slot.visible=!touch&&s.started&&s.row===1&&s.grounded;
    help.visible=controls.visible||hint.slot.visible||trail.slot.visible||letters.slot.visible||again.slot.visible;
  }};
}
