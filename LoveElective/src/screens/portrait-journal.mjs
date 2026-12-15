// The portrait journal uses a thumb bar below the story and utilities above.
// Artwork may bleed into the margins. All taps use the native panel coordinates.
import { SERIF, THEME, wrapText } from '../engine/ui.mjs';
import { rrect, ellipse } from '../art/draw.mjs';
import { paintPhoneSky } from '../art/campus-art.mjs';
import { mark, glint } from '../art/campus-ui.mjs';
import { pearl, champagne, mist, cameo, starRule } from '../art/journal.mjs';
import { paintProfile } from '../art/character-art.mjs';
import { HEROINES, HEROINE_IDS, STATS } from '../data/cast.mjs';
import { PLACES } from '../data/places.mjs';
import { STYLES, SUPPLIES, CLOTHES, GIFTS } from '../data/items.mjs';
import { BAILU_ZERO_TITLE, BAILU_ZERO_CLUES } from '../data/bailu-zero.mjs';
import { SOCIAL_IDS } from '../data/social-stories.mjs';
import { nextMeeting } from '../messages.mjs';
import { whenAndWhere } from './inbox.mjs';
import * as sim from '../sim.mjs';

const pink = '#ffabb7';
const ink = '#121a32';
const barIcons = {after:'musicroom',girls:'date',quests:'board',social:'cafe',messages:'letter'};

function line(p, text, x, y, width, size, color=pearl, weight=600, family) {
  const fontSize = Math.min(size, size*width/Math.max(1,p.measure(text,size,weight,family)));
  p.text(text,x,y,{size:fontSize,weight,color,family});
}

function shade(p, top, end) {
  const wash=p.g.createLinearGradient(0,top,0,end);
  wash.addColorStop(0,'#11172d00');
  wash.addColorStop(.72,'#101834b7');
  wash.addColorStop(1,'#10152bf5');
  p.g.fillStyle=wash;
  p.g.fillRect(0,top,p.panel.w,p.panel.h-top);
}

function portrait(p,id,top,end) {
  const {g}=p, cx=p.panel.w/2;
  const height=Math.min(688,(end-top)*1.69);
  const radius=Math.min(cx*.79,height*.3);
  g.save();
  g.strokeStyle='#ffdaa68c'; g.lineWidth=1;
  for(const r of [radius,radius+5]) g.stroke(ellipse(cx,top+radius+6,r,r));
  glint(g,cx+radius,top+radius,9);
  paintProfile(g,id,cx,top,height);
  g.restore();
  shade(p,end-86,end+19);
}

export function pocketNav(p,game,tabs,view,switchTo,close,counts,art) {
  const {w,h}=p.panel, {g}=p, {L}=game;
  g.save();
  g.fillStyle=ink;
  g.fillRect(0,0,w,h);
  const tasks=art && view.tab==='quests';
  const catY=h-138-Math.min(143,(h-307)/3)*3;
  const scale=Math.max(w/1280,(tasks?Math.max(436,catY*1.86):h)/720);
  // Keep the cat, or the bag, in the centre of the narrow crop.
  const offset=tasks?w*.21-1280*scale*.188:w/2-1280*scale*(art ? .273 : .57);
  g.translate(Math.min(0,Math.max(w-1280*scale,offset)),tasks?(catY+56)/2-720*scale*.54:0);
  g.scale(scale,scale);
  paintPhoneSky(g,art);
  g.restore();
  g.fillStyle=art?'#10173124':'#1017313a';
  g.fillRect(0,0,w,h);
  g.fillStyle='#101930f0';
  g.fillRect(0,0,w,56);
  g.fillRect(0,h-64,w,64);
  g.fillStyle='#ecd6ac62';
  g.fillRect(0,55,w,1);
  g.fillRect(0,h-64,w,1);
  const lower=tabs.filter(([id])=>barIcons[id]);
  const upper=tabs.filter(([id])=>!barIcons[id]);
  for(let i=1;i<upper.length;i++) {
    g.fillStyle='#ead7be40';
    g.fillRect((w-72)*i/upper.length,19,1,17);
  }
  for(const [bottom,items] of [[true,lower],[false,upper]]) {
    const span=bottom?w/items.length:(w-72)/items.length;
    items.forEach(([id,caption],i)=>{
      const x=span*i, cx=x+span/2, y=bottom?h-64:0, height=bottom?64:56;
      const on=view.tab===id;
      if (on) {
        g.fillStyle='#efafc025';
        g.fillRect(x,y,span,height);
        g.fillStyle=champagne;
        g.fillRect(x+8,bottom?y:y+54,span-16,2);
        glint(g,cx,bottom?y+1:y+54,5);
      }
      if(id==='quests') {
        g.save();g.translate(cx-12,y+6);
        g.strokeStyle=on?champagne:mist;g.lineWidth=1.6;g.lineJoin='round';g.lineCap='round';
        g.stroke(new Path2D('M7 4H4V22H20V4H17M8 2H16V6H8ZM7 13L11 17L17 10'));
        g.restore();
      } else if (bottom) mark(g,barIcons[id],cx,y+18,22,on?champagne:mist);
      const name=L(caption);
      const size=Math.min(16,16*(span-10)/p.measure(name,16,700));
      p.text(name,cx,y+(bottom?34:16),{size,weight:on?750:550,align:'center',color:on?champagne:pearl});
      if (counts[id]) p.chip(String(counts[id]),cx+12,y+5,{size:13,h:20,padX:5,color:'#a4375c'});
      p.hit(x+2,y+1,span-4,height-2,()=>switchTo(id),{label:name,selected:on});
      if (on) view.tabPart=p.panel.controlBoxes.at(-1).name;
    });
  }
  p.button(w-70,2,68,52,L(['關閉','Close']),close,{kind:'dark',size:16});
}

export function pocketGirls(p,game,view,repaint,close,clues) {
  const {w,h}=p.panel, {state:s,L}=game;
  const id=view.girl, g=s.girls[id], lead=HEROINES[id];
  const span=w/HEROINE_IDS.length;
  p.g.fillStyle='#10193497';
  p.g.fillRect(0,56,w,59);
  HEROINE_IDS.forEach((key,i)=>{
    const data=HEROINES[key], seen=s.girls[key].met, active=id===key;
    const next=nextMeeting(s,key,seen?{}:{at:data.home});
    const name=seen?L(data.name):L(PLACES[data.home].name);
    const status=next?.now?L(['現在可見面','Available']):seen?L(sim.relationshipLabel(s,s.girls[key])):L(['還沒見過面','Not met yet']);
    const x=span*i, cx=x+span/2;
    cameo(p.g,key,cx,85,active?21:19,data.color,active);
    if (next?.now) p.heart(cx+15,100,5,pink);
    p.hit(x+2,58,span-4,55,()=>{view.girl=key; repaint();},{label:name+' · '+status,selected:active});
  });
  const meet=nextMeeting(s,id,g.met?{}:{at:lead.home});
  const need=g.met?sim.chapterNeeds(s,id):null;
  const wish=g.met&&meet?.now&&sim.wishFor(s,id);
  const end=h-74;
  const top=end-(g.met?(game.lang==='zh'?298:341)+(wish?25:0):game.lang==='zh'?259:282);
  portrait(p,id,118,top);
  p.sheet(10,top,w-20,end-top,{dark:true,accent:lead.color});
  const name=g.met?L(lead.name):L(PLACES[lead.home].name);
  line(p,name,30,top+12,w-60,25,pearl,750,SERIF);
  line(p,g.met?L(lead.role):L(['還沒見過面','Not met yet']),30,top+48,w-60,16,champagne);
  p.text(g.met?L(lead.bio):L(clues[id]),30,top+76,{size:16,lineH:21,maxW:w-60,color:pearl});
  if(g.met) {
    const y=end-160-(wish?25:0);
    p.heart(37,y+11,8,pink);
    p.text(L(sim.relationshipLabel(s,g)),53,y,{size:16,color:pearl,weight:650});
    p.bar(197,y+6,w-271,9,g.aff,100,{color:'#ed8896'});
    p.text(String(g.aff),w-30,y,{size:16,align:'right',color:champagne});
    line(p,L(['喜歡','Likes'])+'   '+lead.likes.map(tag=>L(STYLES[tag])).join(' · '),30,y+24,w-60,16,mist);
    if(wish) line(p,'♥  '+game.wishText(wish),30,y+48,w-60,16,pink);
    const hint=!need?L(['故事已讀完 · 星空祭見','Story complete · see you at the festival'])
      : need.affOk&&need.statOk?L(['新故事','New story'])+' · '+whenAndWhere(L,nextMeeting(s,id,{at:lead.home}))
      : L(['下一章','Next chapter'])+'   ♥ '+need.aff+(need.statNeed?' · '+L(STATS[need.stat])+' '+need.statNeed:'');
    line(p,hint,30,end-112,w-60,16,champagne);
  } else line(p,L(['第一次見面','First meeting']),30,end-111,w-60,16,champagne);
  starRule(p,30,end-82,w-60);
  p.text(whenAndWhere(L,meet),30,end-60,{size:16,lineH:20,maxW:meet?.now?w-201:w-60,color:pearl,weight:650});
  if(meet?.now){
    const action=g.met?L(['去找','Visit '])+L(lead.name):L(['去看看','Visit']);
    p.button(w-166,end-69,144,54,action,()=>close('meet:'+id),{size:17,kind:'primary',accessibleName:action+' · '+L(PLACES[meet.place].name)});
  }
}

export function pocketInvites(p,game,invites,close,describe) {
  const {w,h}=p.panel, {state:s,L}=game, {g}=p;
  const height=(h-130)/SOCIAL_IDS.length-9;
  SOCIAL_IDS.forEach((id,i)=>{
    const status=sim.socialStatus(s,id), story=s.socialStories[id];
    const lead=HEROINES[status.lead], photo=invites?.[i];
    const y=65+i*(height+9), frame=rrect(10,y,w-20,height,16);
    const art=Math.min(w*.47,height*.96), x=art+3, width=w-27-x;
    g.save();
    g.clip(frame);
    g.fillStyle='#202947'; g.fill(frame);
    const bg=photo?.background;
    if(bg) {
      const bw=height*bg.naturalWidth/bg.naturalHeight;
      g.drawImage(bg,art/2+6-bw/2,y,bw,height);
    }
    const figureHeight=Math.min(art*1.65,height*1.51);
    if(photo?.figure) {
      const fw=photo.figure.naturalWidth*figureHeight/photo.figure.naturalHeight;
      g.drawImage(photo.figure,art/2+6-fw/2,y+7,fw,figureHeight);
    } else paintProfile(g,status.lead,art/2+6,y+7,figureHeight);
    g.fillStyle=p.gradient(art*.68,art*.34,'#19254300','#192543');
    g.fillRect(10,y,w-20,height);
    g.restore();
    g.strokeStyle='#f3d6afa6';g.lineWidth=1.25;g.stroke(frame);
    const size=height>207?17:15;
    line(p,L(lead.name)+' · '+L(status.venue),x,y+12,width,size,champagne,650);
    const title=L(status.name);
    const chinese=game.lang==='zh';
    const titleSize=chinese?Math.min(22,Math.floor((width-6)/title.length)):18;
    const titleHeight=p.text(title,x,y+34,{size:titleSize,weight:750,family:SERIF,color:pearl,
      maxW:chinese?undefined:width,lineH:height<190&&!chinese?20:24});
    const detailTop=y+(height<190&&!chinese?34:42)+titleHeight;
    const base=y+height;
    if(!status.unlocked) {
      const person=s.girls[status.lead];
      p.text(L(['讀完第二章\n好感度達到 '+status.aff+'。','Finish chapter 2 with '+status.aff+' affection.']),x,detailTop,{size,lineH:20,maxW:width,color:mist});
      p.heart(x+8,base-25,8,pink);
      p.bar(x+25,base-29,width-99,9,person.aff,status.aff,{color:'#ef9f9d'});
      p.text(person.aff+' / '+status.aff,w-27,base-36,{size:15,weight:650,color:pearl,align:'right'});
    } else {
      const {detail,followup,action,playable}=describe(status,story);
      const caption=followup?(game.lang==='zh'?detail:L(status.topic))+' · '+followup:detail;
      let px=size;
      const lineHeight=height>207?21:height<190?17:18;
      p.font(px,500);
      while(px>14 && wrapText(g,caption,width).length*lineHeight>base-detailTop-45)p.font(--px,500);
      p.text(caption,x,detailTop,{size:px,lineH:lineHeight,maxW:width,color:mist});
      const actionSize=Math.min(17,17*(width-20)/p.measure(L(action),17,700));
      const buttonHeight=height>195?42:32;
      const buttonY=base-buttonHeight-8;
      p.card(x,buttonY,width,buttonHeight,{fill:playable?'#904360':'#39435a',stroke:'#f6c6a47a',shadow:0});
      p.text(L(action),x+width/2,buttonY+(buttonHeight-actionSize*1.26)/2,{size:actionSize,color:pearl,weight:700,align:'center'});
      p.hit(10,y,w-20,height,()=>close('social:'+id),{label:L(action)+' · '+title,disabled:!playable});
    }
  });
}

export function pocketLetter(p,game,close){
  const {w,h}=p.panel, {L,state:s}=game, q=s.bailuZero, status=sim.bailuZeroStatus(s);
  const bottom=h-74, width=w-60;
  const top=bottom-(status.unlocked?(game.lang==='zh'?335:390):268);
  portrait(p,'bailu',66,top);
  p.sheet(10,top,w-20,bottom-top,{dark:true,accent:'#e49b99'});
  line(p,L(['白露特別篇','Bai Lu · Interlude']),30,top+15,width,16,champagne);
  line(p,L(BAILU_ZERO_TITLE),30,top+42,width,24,pearl,750,SERIF);
  starRule(p,30,top+85,width);
  if(!status.unlocked) {
    p.text(L(['「你相信嗎？有人在好幾年前，就知道今晚的星空是什麼樣子。」','“Someone knew, years ago, exactly how the stars would look tonight. Can you believe it?”']),30,top+99,{size:18,maxW:width,lineH:24,color:pearl,family:SERIF});
    p.text(L(['讀完白露的第二章，就會收到她的回信。','Bai Lu’s reply arrives after her second chapter.']),30,top+180,{size:16,lineH:21,color:champagne,maxW:width});
  } else {
    const title=status.complete?L(q.ending==='renew'?['已完成 · 第三個名字','Complete · The Third Name']:['已完成 · 不再等待的星光','Complete · Starlight Without Waiting']):(status.stage+1)+'/5 · '+L(status.next.name);
    const note=status.complete?L(q.distance==='close'?['你們問過彼此，才牽起手，一起走下頂樓。','You asked each other clearly and left the roof hand in hand.']:['你們保留舒服的距離，也替下次觀星留了一張椅子。','You kept a comfortable distance and saved a seat for next time.']):L(status.next.hint);
    line(p,title,30,top+95,width,17,champagne);
    let y=top+125;
    y+=p.text(note,30,y,{size:16,color:pearl,maxW:width,lineH:21})+7;
    line(p,L(['調查紀錄','Investigation notes']),30,y,width,16,champagne,700);
    y+=24;
    for(const id of q.clues??[])y+=p.text('✓ '+L(BAILU_ZERO_CLUES[id]),30,y,{size:15,color:mist,maxW:width,lineH:19});
    if(!q.clues?.length) p.text(L(['下次赴約時，會找到第一個線索。','The next appointment holds your first clue.']),30,y,{size:15,color:mist,maxW:width,lineH:19});
    if(!status.complete) p.button(26,bottom-92,w-52,54,L(q.playback?['從上次的對話繼續','Resume saved conversation']:['前往下一次約定','Go to next appointment']),()=>close('bailu-zero'),{kind:'primary',size:17});
  }
  line(p,L(['全員成年  ·  獨立存檔，不占用日常時段','Adult cast   ·   Separately tracked, no daily time spent']),30,bottom-32,width,15,mist);
}

export function pocketTasks(p,game,view,list,done,ready,rewardText,claim) {
  const {w,h}=p.panel, {L,state:s}=game;
  const start=view.page*3, end=h-134;
  const height=Math.min(143,(h-307)/3);
  const top=end-height*3;
  const labelX=w*.43, mid=(top+56)/2;
  p.g.fillStyle=p.gradient(w*.19,w*.35,'#10183100','#101831d8');
  p.g.fillRect(0,56,w,top-56);
  line(p,L(['學期目標','Term goals']),labelX,mid-44,w-labelX-23,23,pearl,700,SERIF);
  line(p,L(['已完成','Completed'])+'  '+done+' / '+list.length,labelX,mid-7,w-labelX-24,16,champagne);
  line(p,L(['待領取','Ready'])+'  '+ready,labelX,mid+17,w-labelX-24,16,mist);
  list.slice(start,start+3).forEach(({q,state},i)=>{
    const y=top+i*height, met=state==='done';
    p.card(12,y,w-24,height-8,{fill:'#192541f2',stroke:'#dfb991b3',shadow:.12});
    const person=HEROINES[q.girl], x=person?66:27;
    if(person) cameo(p.g,q.girl,43,y+24,16,person.color,false);
    line(p,L(q.name),x,y+12,w-x-125,19,met?mist:pearl,700);
    p.text(L(q.desc),27,y+43,{size:15.5,maxW:w-55,lineH:19,color:mist});
    line(p,L(['獎勵','Reward'])+'   '+rewardText(q.reward),27,y+height-36,w-54,15,champagne);
    if(state==='ready') {
      p.card(w-116,y+7,94,31,{fill:'#974265',stroke:'#ffdfbb9a',shadow:0});
      p.text(L(['領取獎勵','Claim']),w-69,y+12,{size:16,weight:700,color:pearl,align:'center'});
      p.hit(12,y,w-24,height-8,()=>claim(q),{label:L(['領取獎勵','Claim'])+' · '+L(q.name)});
    } else if(met) p.text(L(['已完成','Done']),w-28,y+14,{color:'#a6e2d4',align:'right',size:16,weight:700});
    else {
      const {value,goal}=sim.questProgress(s,q.need);
      p.text(value+' / '+goal,w-26,y+6,{align:'right',size:15,weight:650,color:pearl});
      p.bar(w-105,y+30,79,6,value,goal,{color:'#dd8e9c'});
    }
  });
}

export function pocketBag(p,game,view,ids,icon,use) {
  const {w,h}=p.panel, {L,state:s}=game;
  if(!ids.length){
    p.sheet(14,h-248,w-28,167,{dark:true});
    line(p,L(['隨身背包','My bag']),38,h-228,w-76,25,pearl,700,SERIF);
    starRule(p,38,h-185,w-76);
    p.text(L(['背包還是空的。\n到商店街買點禮物和補給吧。','Your bag is empty. The shops on the street sell presents and supplies.']),38,h-167,{size:17,lineH:23,maxW:w-76,color:mist});
    return;
  }
  const cardWidth=(w-40)/3, height=Math.min(222,(h-270)/2);
  const top=h-138-height*2;
  shade(p,top-132,top);
  line(p,L(['隨身背包','My bag']),22,top-51,w-164,23,pearl,700,SERIF);
  p.text('¥ '+s.money,w-25,top-44,{size:18,color:champagne,align:'right',weight:700});
  ids.slice(view.page*6,view.page*6+6).forEach((id,i)=>{
    const x=12+(i%3)*(cardWidth+8), y=top+Math.floor(i/3)*height;
    const def=GIFTS[id]??SUPPLIES[id]??CLOTHES[id], name=L(def.name);
    p.card(x,y,cardWidth,height-9,{fill:'#fff3e5f7',stroke:'#d1ad8f',shadow:.08});
    const dim=Math.min(height-116,cardWidth-22);
    icon(p,id,x+(cardWidth-dim)/2,y+11,dim);
    p.chip('×'+s.bag[id],x+cardWidth-43,y+6,{size:14,h:22,padX:5,color:THEME.violet});
    p.text(name,x+cardWidth/2,y+height-108,{size:15,maxW:cardWidth-10,lineH:18,weight:700,align:'center'});
    if(SUPPLIES[id]) p.button(x+5,y+height-68,cardWidth-10,52,L(['使用','Use']),()=>use(id),{kind:'primary',size:16,color:THEME.mint,accessibleName:L(['使用','Use'])+' · '+name});
    else p.text(L(['禮物','Present']),x+cardWidth/2,y+height-54,{size:16,color:THEME.rose,align:'center'});
  });
}

export function pocketMe(p,game) {
  const {w,h}=p.panel, {state:s,L}=game;
  const styles=Object.entries(sim.outfitStyles(s.hero.wear)).sort((a,b)=>b[1]-a[1]);
  const bottom=h-73, top=bottom-323-Math.ceil(styles.length/2)*26;
  portrait(p,'hero',62,top);
  p.sheet(10,top,w-20,bottom-top,{dark:true,accent:'#db9794'});
  const wallet='¥ '+s.money+'   ·   '+L(['體力','Energy'])+' '+s.energy;
  line(p,L(['大一新生','First-year student']),29,top+17,w-76-p.measure(wallet,15,600),22,pearl,700,SERIF);
  p.text(wallet,w-28,top+20,{size:15,weight:600,color:champagne,align:'right'});
  starRule(p,30,top+52,w-60);
  line(p,L(['個人能力','Attributes']),30,top+62,w-60,16,champagne);
  Object.keys(STATS).forEach((k,i)=>{
    const y=top+89+i*24, bonus=k==='charm'?sim.outfitCharm(s.hero.wear):0;
    p.text(L(STATS[k]),30,y,{size:16,color:pearl});
    p.bar(116,y+7,w-222,8,s.stats[k]+bonus,100,{color:['#9dceed','#9aebc7','#cdc2ff','#fdb0bd','#f3c793'][i]});
    p.text(String(s.stats[k])+(bonus?' +'+bonus:''),w-30,y,{size:16,weight:700,align:'right',color:pearl});
  });
  line(p,L(['今日穿搭','Current outfit']),30,top+213,w-60,16,champagne);
  styles.forEach(([tag,n],i)=>{
    const x=30+(i%2)*(w/2-20),y=top+238+Math.floor(i/2)*26;
    p.text(L(STYLES[tag]),x,y,{size:16,color:mist});
    p.bar(x+69,y+7,w/2-133,8,n,10,{color:'#e9b09e'});
    p.text(String(n),x+w/2-40,y,{size:16,align:'right',color:pearl});
  });
  line(p,[['date',['約會','Dates']],['gift',['送禮','Presents']],['work',['打工','Shifts']]].map(([k,t])=>L(t)+'  '+(s.counters[k]??0)).join('     ·     '),30,bottom-70,w-60,16,pearl);
  p.text(L(['到宿舍打開衣櫥就能換裝。魅力已含穿搭加成。','Visit the dorm to change. Charm includes your outfit bonus.']),30,bottom-46,{size:15,color:mist,maxW:w-60,lineH:18});
}

export function pocketSettings(p,game,view,actions) {
  const {w,h}=p.panel, {L}=game;
  const y=64+(h-672)*.33;
  p.sheet(10,y,w-20,534,{dark:true,accent:'#d49eac'});
  line(p,L(['學期與偏好','Term & preferences']),28,y+16,w-60,20,champagne,700,SERIF);
  p.button(26,y+50,(w-60)/2,52,game.lang==='zh'?'Switch to English':'切換為繁體中文',actions.language,{size:16,kind:'dark'});
  p.button(w/2+4,y+50,(w-60)/2,52,L(['儲存進度','Save progress']),actions.save,{size:16,kind:'primary'});
  p.button(26,y+108,w-52,52,view.confirm?L(['再按一次回到標題','Tap again to return to the title']):L(['存檔並回到標題','Save and return to the title']),actions.quit,
    {kind:view.confirm?'primary':'dark',size:16,color:THEME.warn});
  p.text(L(game.saveFailed?['儲存失敗，請檢查瀏覽器的儲存空間後再試。','Save failed. Check browser storage and try again.']:['每次行動後，都會自動存檔到這個瀏覽器。','The game saves to this browser automatically after every action.']),28,y+166,{size:15,lineH:18,maxW:w-56,color:game.saveFailed?pink:mist});
  starRule(p,30,y+213,w-60);
  line(p,L(['聆聽設定','Audio mix']),28,y+235,w-205,20,champagne,700,SERIF);
  p.button(w-175,y+221,150,52,game.audio.muted?L(['聲音：關','Sound: off']):L(['聲音：開','Sound: on']),actions.sound,{size:16,kind:'dark'});
  const settings=game.audio.settings?.();
  if(!settings)return;
  actions.buses.forEach(([bus,[zh,en]],i)=>{
    const value=settings[bus], percent=Math.round(value.volume*100)+'%';
    const at=y+280+i*73;
    const change=options=>actions.bus(bus,options);
    p.text(L([zh,en]),29,at+2,{size:16,weight:600,color:pearl});
    line(p,percent,29,at+26,66,16,champagne);
    p.bar(28,at+54,65,5,value.volume,1,{color:value.muted?'#938aaa':'#df8fa1'});
    for(const d of [-1,1]){
      const a=d<0?['調低','Decrease ']:['調高','Increase '];
      p.button(d<0?105:163,at+4,53,53,d<0?'−':'+',()=>change({volume:Math.min(1,Math.max(0,value.volume+d*.1))}),
        {size:22,kind:'dark',accessibleName:L([a[0]+zh+'，目前 '+percent,a[1]+en+' volume, currently '+percent])});
    }
    p.button(222,at+4,w-246,53,L(value.muted?['已靜音 · 開啟','Muted · enable']:['開啟中 · 靜音','Enabled · mute']),()=>change({muted:!value.muted}),
      {size:15,kind:value.muted?'primary':'dark',accessibleName:L(value.muted?['開啟'+zh,'Enable '+en]:['靜音'+zh,'Mute '+en])});
  });
  p.text(L(['以新白鷺引擎製作','Built with Egret Rebuild']),w/2,y+498,{size:14,align:'center',color:mist});
}
