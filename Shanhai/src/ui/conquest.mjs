import {earned,marks,markCount,bonus} from '../sim/conquest.mjs';
import {bits,realms,realmTitle,numerals} from '../sim/realms.mjs';
import {words} from '../i18n.mjs';
import {emblem,colors} from './realms.mjs';
import {plaque,line,rect,diamond,ring,gold,pale,dim,cyan,ink} from './ornament.mjs';

const all=30;
export function markStatus(vm,i){
  const {s,volume:n,en}=vm,bit=1<<i,tr=k=>words(k,en);
  if(marks(s.profile,n)&bit)return tr('markSaved');
  if(!vm.hasSave||n!==(s.chapter??1))return tr('glass')+' +'+bonus(bit);
  if(earned(s)&bit)return tr('markReady');
  if(i===0)return (en?'Guardians ':'守卫 ')+s.keys+' / 3';
  if(s.power>=0&&(s.power!==2||s.depth!==3)||i===2&&s.deaths)return tr('markMissed');
  if(i===1)return en?'Altar · III':'祭坛 · 三重';
  return (en?'Counters ':'反击 ')+Math.min(3,s.ripostes??0)+' / 3';
}
export function markSummary(s,en){
  const fresh=s.lastReward?.conquest??0,sum=markCount(s.profile),tr=k=>words(k,en);
  if(fresh){
    const names=[0,1,2].filter(i=>fresh&(1<<i)).map(i=>tr('mark'+i)).join(' · ');
    return (sum===all?tr('markAll'):tr('markGold')+'   '+sum+' / 30')+'     '+names;
  }
  if(s.chapter===10&&s.profile.nightClears===1)return tr('unlockMarks');
  return tr('conquest')+'   '+sum+' / 30';
}
export function conquestSpeech(vm){
  const {s,en,volume:n}=vm,tr=k=>words(k,en);
  const text=[tr('conquest'),markCount(s.profile)+'/30',realmTitle(n,en),tr('markHint')];
  for(let i=0;i<3;i++)text.push(tr('mark'+i),tr('markGoal'+i),markStatus(vm,i));
  return text.join(' · ');
}

// Each plinth is a chapter. The three notches follow the same ordering as
// the objectives underneath it, whether or not the marks were won together.
export function drawConquest(vm,{g,w,h,en,label,button,orb,area}){
  const {s,volume:n,title}=vm,p=s.profile,sum=markCount(p),mask=marks(p,n),tr=k=>words(k,en);
  const x=w/2,portrait=w<950,W=Math.min(980,w-42);
  const H=Math.min(h-32,title?(portrait?840:621):526),top=(h-H)/2,left=x-W/2,right=x+W/2;
  const align={align:'left'},end={align:'right'},accent=colors[n-1];
  rect(g,-500,-950,w+1000,h+1900,0x030b11,.8);
  plaque(g,x,h/2,W,H);
  orb('back','close',right-43,top+42,23);
  label('marks-title',tr('conquest'),left+38,top+45,30,gold,align);
  const pitch=Math.min(14,(W-424)/30);
  for(let i=0;i<30;i++)diamond(g,x-45+(i-14.5)*pitch,top+45,i%3===1?4.5:3.3,i<sum?gold:0x38535b);
  label('marks-total',sum+' / 30',right-98,top+45,22,sum===all?gold:pale,end);
  line(g,gold,1,.42,left+31,top+82,right-31,top+82);
  const columns=portrait?5:10,dx=(W-54)/columns;
  if(title)for(let i=0;i<10;i++){
    const j=i+1,c=colors[i],cx=left+27+(i%columns+.5)*dx,cy=top+141+110*Math.floor(i/columns);
    const on=n===j,m=marks(p,j);
    if(on){
      rect(g,cx-dx*.45,cy-49,dx*.9,100,c,.11);
      line(g,c,2,.95,cx-dx*.45,cy+51,cx+dx*.45,cy+51);
    }
    emblem(g,cx,cy-8,j,true,false);
    for(let k=0;k<3;k++)diamond(g,cx+(k-1)*15,cy+34,4.6,m&1<<k?gold:0x435d63);
    if(portrait)label('volume-name'+j,numerals[i],cx-48,cy-30,14,on?c:dim);
    area('volume'+j,cx,cy,dx-4,104);
  }
  const header=top+(title?(portrait?345:226):126);
  label('marks-realm',realmTitle(n,en),left+42,header,en&&portrait?22:25,accent,align);
  const foe=realms[n-1];
  label('marks-boss',(en?foe.foe:foe.boss)+'   ·   '+bits(mask)+' / 3',right-41,header,20,accent,end);
  const base=header+32,bottom=top+H;
  const dy=(bottom-base-(title?135:81))/3;
  for(let i=0;i<3;i++){
    const bit=1<<i,cy=base+(i+.5)*dy,done=!!(mask&bit);
    const live=vm.hasSave&&n===(s.chapter??1)&&!!(earned(s)&bit);
    const tint=done?gold:live?cyan:dim;
    const cx=left+65;
    rect(g,left+32,cy-dy*.46,W-64,dy*.92,done?gold:cyan,done?.09:.038);
    diamond(g,cx,cy,22,tint,.7);diamond(g,cx,cy,19,ink);
    if(done)line(g,gold,2.3,1,cx-8,cy,cx-2,cy+6,cx+9,cy-7);
    else{
      ring(g,cx,cy,10,tint,.8);
      for(let k=0;k<=i;k++)diamond(g,cx+(k-i/2)*6,cy,2.5,tint);
    }
    label('mark'+i,tr('mark'+i),left+102,cy,portrait&&en?17:21,tint,align);
    label('goal'+i,tr('markGoal'+i),left+(portrait?193:212),cy,portrait&&en?14:en?18:19,pale,align);
    label('status'+i,markStatus(vm,i),right-50,cy,portrait&&en?15:18,tint,end);
  }
  label('marks-tip',tr('markHint'),x,bottom-(title?110:44),en?16:17,dim);
  if(title)button('pursue',tr(vm.hasSave&&n===(s.chapter??1)?'resumeShort':'pursue'),x,bottom-56,268,true,57);
}
