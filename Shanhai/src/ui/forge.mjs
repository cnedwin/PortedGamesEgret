import {words} from '../i18n.mjs';
import {capacity,basePower,traitPower,choices,stats,powers,itemById,forgeOffer} from '../sim/forge.mjs';
import {gearIcon,runeIcon} from './armory-art.mjs';
import {circle,ring,rect,line,diamond,plaque,rule,gold,pale,ink,cyan,dim} from './ornament.mjs';
export const grades=[0xe3e9eb,0x8ae4ac,0x7fc8ff,0xd8acff,0xffce69,0xff806b];
const hues=[0xffbd72,0x94dbff,0x7be8ce,0xff8679,0xd0b6ff,0xade79f];
const perPage=6;
export function drawPicks(s,g,x,y){
  const mask=stats(s).mask;
  s.runes.picks.forEach((id,i)=>{
    const px=x+i*36,c=hues[id];
    circle(g,px,y,15,ink,.87);ring(g,px,y,15,c,.7);
    runeIcon(g,id,px,y,12,c);
    if(mask&(1<<id))diamond(g,px+11,y-11,3.4,cyan);
  });
}
export const gearName=(a,en)=>words('gear'+(a.slot*6+a.tier),en)+(a.plus?' +'+a.plus:'');
const stat=(g,en)=>words('base'+g.slot,en)+'  +'+basePower(g)+(g.slot===1?'%':'');
const bonus=(g,id,en)=>words('affix'+id,en)+'  +'+traitPower(id,g.tier);
export const gearInfo=(a,en)=>[gearName(a,en),words('grade'+a.tier,en),stat(a,en),bonus(a,a.trait,en),a.extra>=0&&bonus(a,a.extra,en)].filter(Boolean).join(' · ');
const canFeed=(f,base,g)=>g.id!==base.id&&g.tier===base.tier&&!f.wear.includes(g.id);
function listing(f,base,material){
  const rows=f?.items.slice().reverse()??[];
  return material?rows.filter(g=>canFeed(f,base,g)):rows;
}
export function workshop(s,selection){
  const rows=listing(s.profile.forge),i=Math.max(0,rows.findIndex(g=>g.id===selection));
  return {id:rows[i]?.id??0,page:Math.floor(i/perPage),quote:null,error:false};
}
export const shopPanel=mode=>['forge','material','confirmForge'].includes(mode);

// All menu actions are resolved against the current rack. Only a quoted
// confirmation is allowed to spend gold or consume a piece of equipment.
export function shopAction(s,ui,mode,key,commit){
  const f=s.profile.forge,a=itemById(f,ui.id);
  if(key==='back'){
    if(mode==='forge')return 'bag';
    if(mode==='confirmForge'&&ui.quote.op==='fuse'){ui.error=false;return 'material'}
    Object.assign(ui,workshop(s,ui.id));return 'forge';
  }
  if(!a)return mode;
  if(mode==='confirmForge'){
    if(key!=='acceptForge'||ui.error)return mode;
    if(!commit(ui.quote)){ui.error=true;return mode}
    Object.assign(ui,workshop(s,a.id));return 'forge';
  }
  const rows=listing(f,a,mode==='material');
  if(key==='pageBack'||key==='pageNext'){
    ui.page=Math.min(Math.ceil(rows.length/perPage)-1,Math.max(0,ui.page+(key==='pageNext'?1:-1)));
    if(mode==='forge')ui.id=rows[ui.page*perPage].id;
    return mode;
  }
  let feed=0;
  if(key.startsWith('piece-')){
    const id=Number(key.slice(6));
    if(!rows.slice(ui.page*perPage,(ui.page+1)*perPage).some(g=>g.id===id))return mode;
    if(mode==='forge'){ui.id=id;ui.error=false;return mode}
    feed=id;key='fuse';
  }else if(mode!=='forge')return mode;
  else if(key==='fuse'&&a.tier<5&&rows.some(g=>canFeed(f,a,g))){
    ui.page=0;ui.error=false;return 'material';
  }
  const q=forgeOffer(s,key,ui.id,feed);
  if(!q.allowed)return mode;
  if(key==='wear'){ui.error=!commit(q);return mode}
  ui.error=false;ui.quote=q;
  return 'confirmForge';
}

function seal(g,x,y,r,a){
  const c=grades[a.tier];
  circle(g,x,y,r+3,ink);ring(g,x,y,r+3,c,.44);
  for(const d of [-1,1])diamond(g,x+d*(r+3),y,2.5,c);
  gearIcon(g,a.slot,x,y,r*.91,c);
}
function confirm(vm,{g,w,h,en,label,button}){
  const tr=k=>words(k,en),f=vm.s.profile.forge,{quote:q,error}=vm.shop;
  const a=itemById(f,q.id),b=itemById(f,q.feed),x=w/2,y=h/2;
  const raise=q.op==='raise',scrap=q.op==='scrap',c=grades[a.tier];
  plaque(g,x,y,Math.min(695,w-36),514);
  if(q.op==='recycle'){
    label('confirm-title',tr('recycle'),x,y-188,28,gold);
    rule(g,x,y-151,180);
    label('confirm-detail',tr('recycleRule'),x,y-92,19,pale);
    label('ordinary',tr('grade0')+'  × '+q.white,x-106,y-22,23,grades[0]);
    label('fine',tr('grade1')+'  × '+(q.ids.length-q.white),x+106,y-22,23,grades[1]);
    label('confirm-result',tr('giveGold')+'  +'+Math.abs(q.cost),x,y+45,24,cyan);
    label('confirm-hint',tr(error?'forgeError':'permanent'),x,y+105,18,error?0xff9676:dim);
    button('back',tr('cancelForge'),x-133,y+182,214);
    if(!error)button('acceptForge',tr('confirmForge'),x+133,y+182,214,true);
    return;
  }
  label('confirm-title',tr(q.op)+'  ·  '+tr('slot'+a.slot),x,y-205,28,gold);rule(g,x,y-174,180);
  seal(g,x,y-113,43,a);
  label('confirm-piece',gearName(a,en),x,y-42,24,c);
  const amount=Math.abs(q.cost);
  const result=q.op==='etch'?tr('rune'+a.extra)+'  →  '+tr('rune'+q.next):raise?stat(a,en)+'  →  '+stat({...a,plus:a.plus+1},en):scrap?
    tr('giveGold')+'  +'+amount:tr('grade'+a.tier)+'  →  '+tr('grade'+(a.tier+1))+'    ·    '+tr('keepPlus');
  label('confirm-result',result,x,y+2,21,cyan);
  const detail=q.op==='etch'?tr('glass')+'  −1     /     '+tr('balance')+'  '+vm.s.profile.dust:b?tr('eatGear')+'   '+gearName(b,en)+'   /   '+tr('rune'+b.trait)+(b.extra>=0?' + '+tr('rune'+b.extra):''):
    raise?tr('price')+'  '+amount+'      /      '+tr('balance')+'  '+vm.s.profile.gold:tr('noMore');
  label('confirm-detail',detail,x,y+50,20,raise?pale:0xff9b80);
  const hint=error?'forgeError':b?(a.tier===0?'noMore':a.tier===1?'rollExtra':'replaceExtra'):'permanent';
  label('confirm-hint',tr(hint),x,y+103,18,error?0xff9676:dim);
  button('back',tr('cancelForge'),x-133,y+182,214);
  if(!error)button('acceptForge',tr('confirmForge'),x+133,y+182,214,true);
}

export function drawForge(vm,ctx){
  const {g,w,h,en,label,area,button,orb}=ctx,{s,shop:ui}=vm,tr=k=>words(k,en);
  rect(g,-450,-950,w+900,h+1900,0x020c12,.73);
  if(vm.panel==='confirmForge')return confirm(vm,ctx);
  const f=s.profile.forge,a=itemById(f,ui.id),feed=vm.panel==='material',rows=listing(f,a,feed);
  const tall=w<945,x=w/2,y=h/2,W=Math.min(tall?720:1140,w-40),H=Math.min(h-32,tall?937:650);
  const left=x-W/2,top=y-H/2,bottom=y+H/2,right=x+W/2,grid=tall?W:W*.586;
  plaque(g,x,y,W,H);
  rect(g,left+10,top+10,W-20,H-20,0x051620,.96);
  label('forge-title',tr(feed?'material':'forge'),left+38,top+49,feed?22:30,gold,{align:'left'});
  if(!feed&&rows.length>perPage&&forgeOffer(s,'recycle',a.id).allowed)
    button('recycle',tr('recycle'),left+(tall?233:307),top+45,tall?147:174,false,48);
  label('supply',(s.profile.dust?tr('glass')+' '+s.profile.dust+'   ·   ':'')+tr('gold')+'   '+s.profile.gold+'      ◆      '+(f?.items.length??0)+' / '+capacity,right-103,top+49,tall?16:20,pale,{align:'right'});
  orb('back','close',right-48,top+46,22);
  line(g,gold,1,.47,left+28,top+87,right-28,top+87);
  if(!a){
    gearIcon(g,1,x,y-41,55,dim);
    label('empty-forge',tr('forgeEmpty'),x,y+55,22,gold);
    label('empty-hint',tr('gearFrom'),x,y+94,18,dim);return;
  }
  const end=tall?bottom-296:bottom,dx=(grid-54)/3,dy=(end-top-194)/2;
  rows.slice(ui.page*perPage,(ui.page+1)*perPage).forEach((b,i)=>{
    const ax=left+27+dx*(i%3+.5),ay=top+103+dy*(Math.floor(i/3)+.5),c=grades[b.tier];
    const active=a.id===b.id,r=Math.min(40,(dy-60)*.36),cw=dx-12,ch=dy-12;
    const l=ax-cw/2,t=ay-ch/2;
    rect(g,l,t,cw,ch,c,active?.14:.037);
    line(g,c,active?2:1,active?1:.38,l,t,l+cw,t,l+cw,t+ch,l,t+ch,l,t);
    if(active)for(const d of [-1,1])diamond(g,ax+cw*d/2,ay,5,c);
    label('rarity'+i,tr('grade'+b.tier),l+12,t+16,15,c,{align:'left'});
    if(f.wear.includes(b.id))label('worn'+i,tr('worn'),l+cw-11,t+16,15,cyan,{align:'right'});
    seal(g,ax,ay-(dy<152?4:12),r,b);
    label('title'+i,gearName(b,en),ax,ay+ch/2-23,en?17:19,c);
    area('piece-'+b.id,ax,ay,cw,ch);
  });
  const mid=left+grid/2;
  if(rows.length>perPage){
    label('pages',(ui.page+1)+'  /  '+Math.ceil(rows.length/perPage),mid,end-51,19,dim);
    if(ui.page)button('pageBack',tr('pageBack'),mid-137,end-51,136,false,45);
    if((ui.page+1)*perPage<rows.length)button('pageNext',tr('pageNext'),mid+137,end-51,136,false,45);
  }else label('rackHint',tr(feed?'noMore':f.items.length===capacity?'forgeFull':'forgeHint'),mid,end-54,18,feed?0xff9676:dim);
  const divider=left+grid,c=grades[a.tier];
  if(tall)line(g,gold,1,.38,left+25,end,right-25,end);
  else line(g,gold,1,.38,divider,top+104,divider,bottom-30);
  const tx=tall?left+W*.24:(divider+right)/2,ty=tall?end+52:top+147;
  const worn=f.wear[a.slot]===a.id;
  label('forge-slot',tr('slot'+a.slot)+'   ·   '+tr('grade'+a.tier)+(worn?'   ·   '+tr('worn'):''),tx,ty,17,dim);
  label('forge-name',gearName(a,en),tx,ty+36,26,c);
  rule(g,tx,ty+67,97);
  label('base',stat(a,en),tx,ty+96,20,pale);
  for(const [i,id] of [a.trait,a.extra].entries())if(id>=0){
    const active=s.runes?.picks.includes(id);
    label('trait'+i,(active?'◆  ':'')+bonus(a,id,en),tx,ty+133+i*31,18,active?cyan:c);
  }
  const bx=tall?left+W*.733:tx,by=bottom-143,bw=tall?149:Math.min(182,(W-grid-78)/2);
  if(feed){
    label('donorMsg',tr('keepPlus'),bx,by-30,18,pale);
    button('back',tr('cancelForge'),bx,by+57,200);return;
  }
  const canFuse=a.tier<5&&rows.some(g=>canFeed(f,a,g)),q=forgeOffer(s,'raise',a.id);
  const help=ui.error?'forgeError':f.items.length>=capacity?'forgeFull':!canFuse?(a.tier===5?'forgeCap':'forgeSpare'):
    q.cost&&!q.allowed?'short':worn&&a.extra>=0?'glassHint':worn?'forgeLocked':'';
  if(help)label('forge-help',tr(help),bx,by-64,tall?15:17,ui.error?0xff9676:dim);
  function action(id,text,col,row,enabled){
    const px=bx+col*(bw+14)/2,py=by+row*88;
    if(enabled)button(id,text,px,py,bw,false,57);
    else{
      rect(g,px-bw/2,py-26,bw,52,dim,.048);
      label('disabled'+id,text,px,py,17,0x809193);
    }
  }
  action('wear',tr(worn?'worn':'wear'),-1,0,!worn);
  action('raise',q.cost?tr('raise')+' '+q.cost:tr('capped'),1,0,q.allowed);
  action('fuse',tr('fuse'),-1,1,canFuse);
  if(worn&&a.extra>=0)action('etch',tr('etch'),1,1,!!s.profile.dust);
  else action('scrap',tr('scrap'),1,1,!worn);
}

export function runeInfo(id,mask,en){
  const tr=k=>words(k,en),linked=!!(mask&(1<<id));
  const [base,boost]=powers[id],style=tr('style'+id);
  const amount=value=>id>=4?'−'+value+' s':'+'+value;
  const effect=tr('proc'+id)+'  '+amount(linked?boost:base);
  const comparison=linked?tr('boosted')+'  '+amount(base)+' → '+amount(boost):tr('wouldBoost')+'  '+amount(boost);
  return {linked,effect,style,comparison,summary:[tr('rune'+id),style,tr('on'+id),effect,comparison].join(' · ')};
}
export function drawRunes(vm,{g,w,h,en,label,area,orb}){
  const {s}=vm,tr=k=>words(k,en),mask=stats(s).mask;
  const x=w/2,y=h/2,width=Math.min(938,w-42),gap=(width-54)/3;
  rect(g,-450,-950,w+900,h+1900,0x020c12,.71);
  plaque(g,x,y,width,516);
  label('scripture',tr('inscribe'),x,y-206,31,gold);
  rule(g,x,y-177,144);
  orb('back','close',x+width/2-49,y-208,22);
  label('duration',tr('inscribeTip'),x,y-147,19,pale);
  choices(s).forEach((id,i)=>{
    const ax=x+(i-1)*gap,c=hues[id],{linked,effect,style,comparison}=runeInfo(id,mask,en),r=gap/2-9;
    rect(g,ax-r,y-111,r*2,283,c,linked?.13:.05);
    line(g,c,1.6,linked?1:.46,ax-r,y-111,ax+r,y-111,ax+r,y+172,ax-r,y+172,ax-r,y-111);
    ring(g,ax,y-31,53,c,.52);ring(g,ax,y-31,48,c,.32);
    runeIcon(g,id,ax,y-31,39,c);
    label('rune'+i,tr('rune'+id),ax,y+53,28,c);
    label('trigger'+i,tr('on'+id),ax,y+93,18,dim);
    label('proc'+i,effect,ax,y+127,20,pale);
    if(linked)diamond(g,ax,y-111,7,cyan);
    label('style'+i,style,ax,y-94,16,c);
    label('attune'+i,comparison,ax,y+202,17,linked?cyan:dim);
    label('digit'+i,String(i+1),ax-r+21,y-90,15,dim);
    area('choice'+i,ax,y+31,r*2,283);
  });
}
