// Detached controls for a paused shot. No combat intent crosses this
// boundary, even when a pointer is cancelled during a two-finger pinch.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
export function vista(){
  const contacts=new Map();
  let lens=null,span=0,bossView=false;
  function open(duel=false){
    bossView=duel;
    contacts.clear();span=0;
    lens={angle:duel?-.285:0,pitch:duel?.172:.24,zoom:1,clean:false};
  }
  function pan(dx,dy){
    lens.angle=clamp(lens.angle-dx*2.6,-.98,.98);
    lens.pitch=clamp(lens.pitch+dy*.97,.092,1.14);
  }
  function scale(f){lens.zoom=clamp(lens.zoom*f,.71,2.1)}
  function distance(){
    const [a,b]=contacts.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  function touch(kind,id,x,y,w,h){
    if(!lens)return;
    if(kind==='begin'){
      if(contacts.size>=2)return;
      contacts.set(id,{x,y,moved:0});
      if(contacts.size===2){
        span=distance();
        for(const v of contacts.values())v.moved=100;
      }
      return;
    }
    const p=contacts.get(id);
    if(!p)return;
    const dx=x-p.x,dy=y-p.y;
    p.moved+=Math.hypot(dx,dy);
    p.x=x;p.y=y;
    if(kind==='move'){
      if(contacts.size===1)pan(dx/w,dy/h);
      else{const d=distance();scale(d/span);span=d}
    }else{
      contacts.delete(id);
      if(kind==='end'&&p.moved<9)lens.clean=!lens.clean;
    }
  }
  function move(keys,wheel,dt){
    if(keys.pressed('space','pad:a'))lens.clean=!lens.clean;
    if(keys.pressed('f','pad:y'))open(bossView);
    const {x,y}=keys.axis();
    if(x||y)pan(x*dt*.6,y*dt*.71);
    if(wheel)scale(wheel<0?1.09:.92);
    if(keys.down('r','pad:r1'))scale(Math.exp(dt));
    if(keys.down('q','pad:l1'))scale(Math.exp(-dt));
  }
  return {get lens(){return lens},open,move,touch,scale,close(){contacts.clear();lens=null;span=0}};
}
