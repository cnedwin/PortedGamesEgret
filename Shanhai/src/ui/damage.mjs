// The event list is capped at 12. Cache the lane on the transient floating
// value, independent of both the simulation and the HUD's reusable text pool.
const lanes=new WeakMap();
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));

export function damageLabels(vm,w,h,boss){
  const groups=[];
  for(const f of vm.float){
    const signed=/^[+−-]/.test(f.text);
    const onBoss=boss&&!signed&&Math.hypot(boss.x-f.x,boss.z-f.z)<boss.radius+1;
    const q=vm.project(f.x,f.z,onBoss?1.94+boss.radius*.68:2.06);
    if(!q||f.age>=.67)continue;
    // Matching age means the same presentation frame. Never sum different
    // hits, collapse separate targets across the room, or mix healing and harm.
    const prior=lanes.get(f);
    const group=groups.find(g=>prior?g.slot===prior:
      g.f.age===f.age&&g.f.text===f.text&&g.f.c===f.c&&g.f.size===f.size&&
      Math.abs(g.x-q.x)<66&&Math.abs(g.y-q.y)<37);
    if(group){
      group.x+=(q.x-group.x)/++group.n;
      group.y=Math.min(q.y,group.y);
      lanes.set(f,group.slot);
    }else{
      const slot=prior??{dx:0,dy:0};
      lanes.set(f,slot);
      const rank=f.text.startsWith('+')?0:f.size;
      groups.push({f,x:q.x,y:q.y,n:1,rank,slot});
    }
  }
  groups.sort((a,b)=>b.rank-a.rank||b.f.age-a.f.age);
  const labels=[],wide=w>890;
  const player=vm.s?.player;
  const head=player&&vm.project(player.x,player.z,2.05);
  const feet=player&&vm.project(player.x,player.z,.05);
  for(const {f,x,y,n,slot} of groups){
    const text=f.text+(n>1?'×'+n:'');
    const size=f.size+(f.size>=26||n>1?2:0);
    const width=Math.ceil(size*.66*text.length)+9,height=size+7;
    const age=vm.reduced?0:f.age;
    const cx=clamp(x+f.shift*age*.52,8+width/2,w-8-width/2);
    const cy=clamp(y-20-53*age,topAt(cx),bottomAt(cx));
    function topAt(px){
      const side=px-width/2<305||px+width/2>w-202;
      return (!wide&&boss?212:side?204:88)+height/2;
    }
    function bottomAt(px){
      return h-(px+width/2>w-218?302:px-width/2<205?198:126)-height/2;
    }
    const place=(dx,dy)=>{
      const px=clamp(cx+dx,8+width/2,w-8-width/2);
      // Leave the boss bar, minimap, chain timer and touch controls clear.
      const py=clamp(cy+dy,topAt(px),bottomAt(px));
      // A counter often places the hero right behind Kui. Preserve the
      // silhouette revealed by the character shader, including at high zoom.
      if(head&&feet&&Math.abs(px-head.x)<width/2+26&&
        py+height/2>head.y-4&&py-height/2<feet.y+4)return false;
      if(vm.banner&&(!boss||vm.s?.prompt)&&Math.abs(py-h*.23)<height/2+17&&Math.abs(px-w/2)<width/2+192)return false;
      for(const l of labels)if(Math.abs(l.x-px)<(width+l.width)/2&&Math.abs(l.y-py)<(height+l.height)/2)return false;
      slot.dx=dx;slot.dy=dy;
      labels.push({text,x:px,y:py,size,width,height,c:f.c,alpha:clamp((.67-f.age)/.24,0,1)});
      return true;
    };
    // Keep a settled label in its lane as older neighbours fade. Prefer
    // lifting it above the action, then fan out left and right in a crowd.
    if(place(slot.dx,slot.dy))continue;
    const pitch=Math.max(44,width);
    outer:for(let ring=0;ring<=7;ring++){
      for(let row=ring;row>=0;row--){
        const dx=(ring-row)*pitch,dy=row*42;
        if(place(dx,-dy)||dx&&place(-dx,-dy))break outer;
        if(dy&&(place(dx,dy)||dx&&place(-dx,dy)))break outer;
      }
    }
  }
  return labels;
}
