import { POEMS, VERSES } from '../i18n.mjs';
import { clock, ordinal } from './i18n.mjs';
import { paper, ink, cinnabar, gilt, muted, board, box, gradient, stroke, dot, lozenge, sheet, cloud, emblem, polygon } from './woodcut.mjs';

function cover(ui,vm) {
  const {root,w,h,tall,group,bitmap,label,action,t}=ui;
  const g=root.graphics, center=tall?w/2:w*.257;
  const width=Math.min(tall?w*.87:w*.412,566), titleY=tall?h*.084:h*.193;
  gradient(g,0,0,tall?w:w*.58,tall?h*.38:h,[[0,0xfff3d8,.78],[.46,0xfff1d0,.58],[1,0xffefcd,0]],tall);
  g.drawRect(0,0,tall?w:w*.58,tall?h*.38:h).endFill();
  bitmap(root,'title',center-width/2,titleY,width);
  const sub=titleY+width/4.5+22;
  if(!tall){
    const x=center-width*.45;
    gradient(g,x,0,width*.9,0,[[0,paper,0],[.2,paper,.58],[.8,paper,.58],[1,paper,0]]);
    polygon(g,[x,sub-9,x+width*.31,sub-18,x+width*.9,sub-15,x+width*.83,sub+14,x+width*.1,sub+17]);
  }
  const line=width/2-20, size=tall?15:19;
  label(root,t('mark'),center,sub,size,ink,width*.65,'center',true);
  for(const s of [-1,1]){
    const x=center+s*line;
    stroke(g,[x,sub,center+s*width*.301,sub],ink,1.3,.87);
    lozenge(g,x,sub,4,cinnabar);
  }
  const bw=tall?Math.min(w*.75,340):350;
  const x=center-bw/2,top=tall?h-(vm.touch?162:179):sub+64;
  action(root,x,top,bw,68,t(vm.canContinue?'continue':'start'),vm.canContinue?'continue':'start',{primary:true,size:32});
  for(const [i,key] of ['book','settings'].entries()){
    const width=(bw-14)/2;
    action(root,x+i*(width+14),top+84,width,53,t(key),key,{icon:key,size:21});
  }
  if(vm.missingSign){
    action(root,x,tall?top-68:top+151,bw,56,t(vm.restoring?'restoring':'restoreSigns'),'restoreSigns',{size:20,locked:vm.restoring});
  }else if(!vm.touch&&!tall){
    const foot=group(root,center-140,top+167);
    const g=foot.graphics;
    gradient(g,-30,0,340,0,[[0,paper,0],[.12,paper,.8],[.88,paper,.8],[1,paper,0]]);
    polygon(g,[-30,-2,48,-7,301,-4,311,26,224,29,-26,26]);
    label(foot,t('control'),140,11,16,ink,265);
  }
}
function modal(ui,title,width,height) {
  const {root,group,label,w,h,bitmap}=ui;
  box(root.graphics,-root.x,-root.y,w+root.x*2,h+root.y*2,0x09212a,.53);
  const panel=group(root,(w-width)/2,(h-height)/2);
  const g=panel.graphics;
  sheet(g,width,height);
  const span=Math.min(176,width*.307);
  label(panel,title,width/2,53,32,ink,span*2-63,'center',true);
  for(const d of [-1,1])cloud(g,width/2+span*d,54,width<474?.58:.79,0xa77139);
  const mark=bitmap(panel,'seal',width-53,20,width<474?28:32);
  mark.alpha=.86;
  box(g,31,84,width-62,1,0xb38650,.65);
  return panel;
}
function settings(ui,vm){
  const {w,tall,t,label,action}=ui;
  const width=Math.min(548,w-32), panel=modal(ui,t('settings'),width,624);
  const keys=['sound','music','auto','ghost','reducedMotion','comfort','language'];
  const values=keys.map((key,i)=>{
    const y=103+i*62;
    const item=action(panel,37,y,width-74,50,t(key),'toggle',{value:key,size:tall?18:20,align:true,plain:true});
    const out=label(item,'',width-97,25,18,paper,110,'right');
    const light=ui.group(item,width-179,25);
    let old;
    return settings=>{
      if(old===settings[key])return;
      old=settings[key];
      out.set(t(key==='language'?old:old?'on':'off'));
      if(key!=='language') {
        const g=light.graphics;g.clear();
        box(g,-18,-6,36,12,ink);
        dot(g,old?12:-12,0,8,old?0xffcd71:0x9eb4ad);
      }
    };
  });
  action(panel,width/2-89,546,178,52,t('back'),'back',{primary:true});
  return {update:({settings})=>values.forEach(apply=>apply(settings))};
}
function book(ui,vm) {
  const {w,tall,t,label,action,name,volume}=ui;
  const width=Math.min(w-26,900),height=tall?706:594,panel=modal(ui,t('select'),width,height);
  const cols=tall?2:4,tw=(width-66-(cols-1)*12)/cols;
  for(let c=0;c<3;c++) {
    const y=107+c*(tall?172:132);
    label(panel,volume(c),34,y,18,cinnabar,width-70,'left',true);
    for(let j=0;j<4;j++){
      const n=c*4+j,locked=n>vm.unlocked, record=vm.records[n];
      const th=tall?59:82;
      const item=action(panel,33+(j%cols)*(tw+12),y+20+Math.floor(j/cols)*(th+8),tw,th,'','start',{locked,value:n});
      label(item,ordinal(n),21,th*.44,tall?14:17,gilt,28);
      label(item,name(n),tw/2+11,th*.35,tall?16:19,paper,tw-47);
      const ornament=ui.group(item).graphics;
      if(locked) {
        emblem(ornament,'lock',tw/2+11,th*.7,0xd3dbca);
      }else {
        label(item,record?clock(record.best):t('start'),tw/2+11,th*.7,tall?13:16,gilt,tw-43);
        for(let k=0;k<3;k++)lozenge(ornament,13+k*8,th*.71,3,record?.mask&(1<<k)?gilt:0x658a7e);
      }
      for(let k=0;k<(record?.verses??0);k++)lozenge(ornament,13+8*k,13,3,gilt);
      if(record?.clean)lozenge(ornament,tw-13,13,4,gilt);
    }
  }
  action(panel,width/2-87,height-78,174,50,t('back'),'back',{primary:true});
  return {cols};
}
function pause(ui,vm) {
  const {action,t,name,label,w}=ui;
  const width=Math.min(w-30,442),panel=modal(ui,t('pause'),width,478);
  label(panel,name(vm.s.course.index)+'   ·   '+clock(vm.s.clock),width/2,118,21,muted,width-55);
  ['back','retry','settings','home'].forEach((key,k)=>{
    action(panel,57,157+72*k,width-114,56,t(k===0?'resume':key),key,{primary:k===0});
  });
}
function result(ui,vm) {
  const {w,tall,t,label,name,phrase,action}=ui;
  const s=vm.s,idx=s.course.index;
  const width=Math.min(w-30,640),panel=modal(ui,t(idx===11?'win':'result'),width,645);
  const record=vm.records[idx],cx=width/2;
  label(panel,name(idx),cx,117,23,cinnabar,width-100,'center',true);
  const note=POEMS[idx];
  const letters=Array.from(note).map((ch,i)=>{
    const item=ui.group(panel,cx+(i-1)*77-32,148);
    const have=s.stamps.includes(i);
    box(item.graphics,0,0,64,64,have?cinnabar:0xe4cd9e);
    item.graphics.lineStyle(1.5,have?paper:0xbea477).drawRect(4,4,56,56).lineStyle(0);
    label(item,ch,32,32,37,have?paper:0x877758,47,'center',true);
    return item;
  });
  const route=s.choices.map(n=>t(n===-1?'mountain':'wind')).join('   →   ');
  label(panel,s.stamps.length===3?phrase(idx):t('found')+'   '+s.stamps.length+' / 3',cx,243,22,ink,width-72,'center',true);
  label(panel,t('path')+'    '+(route||'—'),cx,279,17,muted,width-72);
  box(panel.graphics,46,305,width-92,1,0xb38650);
  const cols=[[t('clock'),clock(s.clock)],[t('best'),clock(record?.best??s.clock)],[t('peak'),'×'+s.peak]];
  cols.forEach(([title,value],i)=>{
    const x=cx+(i-1)*(width-65)/3;
    label(panel,title,x,337,16,muted,(width-82)/3);
    label(panel,value,x,369,tall?21:26,ink,(width-82)/3);
  });
  const beads=t('beads')+'   '+(s.beads??0)+' / '+(s.course.beads?.length??0);
  const outcome=!s.falls&&!s.resumed?t('clear'):t('falls')+'   '+s.falls;
  label(panel,beads+'     ·     '+outcome,cx,407,17,cinnabar,width-85);
  const spacing=tall?90:121;
  label(panel,t('lines')+'   '+s.verses+' / 3',cx,434,16,muted,width-85);
  for(let i=0;i<9;i++){
    const x=cx+(Math.floor(i/3)-1)*spacing+(i%3-1)*24;
    label(panel,VERSES[idx][i],x,464,21,s.glyphs&(1<<i)?ink:0xb89d70,23,'center',true);
  }
  const bw=Math.min(354,width-86);
  action(panel,cx-bw/2,495,bw,55,t(idx===11?'restart':'next'),idx===11?'start':'next',{primary:true});
  action(panel,cx-bw/2,564,bw/2-6,47,t('replay'),'retry');
  action(panel,cx+6,564,bw/2-6,47,t('home'),'home');
  const start=ui.enteredAt;
  return {update(v){
    if(v.settings.reducedMotion)return;
    for(let i=0;i<3;i++){
      const q=Math.min(1,Math.max(0,(v.time-start-i*.11)*5));
      letters[i].alpha=q;letters[i].y=148-(1-q)*14;
    }
  }};
}
export function menus(ui,vm) {
  const screen=({title:cover,settings,book,pause,result}[vm.mode]??cover)(ui,vm);
  if(vm.warning){
    const warning=ui.group(ui.root,ui.w/2-143,6);
    board(warning.graphics,286,31);
    ui.label(warning,ui.t('warning'),143,16,16,paper);
  }
  return screen;
}
