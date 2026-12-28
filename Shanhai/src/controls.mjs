// Each contact belongs to one action, including Safari contacts with negative IDs.
export function controls(game,ui,dispatch,zoom,playing,vista,aim){
  const fingers=new Map();
  const keys=game.keys;
  let one={},pinch=0,mouse=null,streaming=false;
  const touches=()=>[...fingers.values()];
  const blanks=()=>touches().filter(p=>p.key==='world'||p.key==='pinch');
  function reset(){fingers.clear();one={};mouse=null;pinch=0;streaming=false}
  // During an automatic model wait, the same expedition is still live.
  // Keep following its thumb (including end/cancel), never replay a skill.
  function stream(waiting){
    streaming=waiting;
    one={};mouse=null;pinch=0;
    for(const [id,f] of fingers)if(f.key!=='walk'&&f.key!=='regrip')fingers.delete(id);
  }
  function takeStick(f){
    for(const [session,old] of fingers){
      if(old===f||old.key!=='walk'&&old.key!=='regrip')continue;
      fingers.delete(session);
      game.browser.pointer.cancel(session,'owner');
    }
    f.key='walk';
  }
  function edge(k){one[k]=true}
  function axis(p){
    const dx=p.x-p.sx,dy=p.y-p.sy,len=Math.hypot(dx,dy);
    const r=Math.max(52,len);
    return len>6?{x:dx/r,z:dy/r}:{x:0,z:0};
  }
  function aimAt(pointer,target){
    if(!aim)return;
    const at=ui.page(pointer),dir=aim(at.x,at.y);
    if(dir){target.aimX=dir.aimX;target.aimZ=dir.aimZ}
    else{delete target.aimX;delete target.aimZ}
  }
  function pointAt(f){
    const dx=f.x-f.sx,dy=f.y-f.sy,len=Math.hypot(dx,dy);
    if(len<15){
      if(f.key==='attack'){delete one.aimX;delete one.aimZ}
      return;
    }
    if(f.key==='dodge'){one.dodgeX=dx/len;one.dodgeZ=dy/len}
    if(f.key==='attack'){one.aimX=dx/len;one.aimZ=dy/len}
  }
  function handle({kind,contact}){
    const {session,globalX,globalY}=contact;
    const {x,y}=ui.point(globalX,globalY);
    if(vista?.lens){
      const action=kind==='begin'&&ui.pick(x,y);
      if(action)dispatch(action);
      else vista.touch(kind,session,x,y,ui.w,ui.h);
      return;
    }
    let f=fingers.get(session);
    if(kind==='begin'){
      let key=ui.pick(x,y);
      const mouseDown=session.pointerType==='mouse';
      if(!key){
        key=mouseDown?'aim':x<ui.w*.41&&y>ui.h*.38?'walk':'world';
        if(!playing()&&!(streaming&&key==='walk'))return;
      }
      // A new left thumb may land before the old one lifts, or the OS
      // may never deliver that lift. Only a deliberate drag takes ownership.
      if(key==='walk'&&touches().some(p=>p.key==='walk'))key='regrip';
      f={key,x,y,sx:x,sy:y};
      fingers.set(session,f);
      // Near the middle of the view a pinch can straddle the left movement
      // zone. Never take an active stick or any of the combat buttons.
      if(!mouseDown&&['world','walk'].includes(key)&&fingers.size===2){
        const pad=touches().find(p=>p.key==='walk');
        if(pad&&pad.sx>ui.w*.27&&Math.hypot(pad.x-pad.sx,pad.y-pad.sy)<6&&blanks().length===1){
          pad.resumeWalk=true;pad.key='world';
        }
      }
      const b=blanks();
      if(b.length===2){b[0].key=b[1].key='pinch';pinch=Math.max(1,Math.hypot(b[0].x-b[1].x,b[0].y-b[1].y))}
      if(key==='aim')mouse={x,y};
      if(key==='attack'||key==='aim')edge('attack');
      if(['dodge','potion','interact','skill','ultimate'].includes(key))edge(key);
      if(!['attack','aim','dodge','skill','ultimate','potion','interact','walk','regrip','world','pinch'].includes(key))dispatch(key);
      return;
    }
    if(!f)return;
    const lastY=f.y;
    f.x=x;f.y=y;
    if(kind==='move'){
      if(f.key==='regrip'&&Math.hypot(x-f.sx,y-f.sy)>=12)takeStick(f);
      // Once the thumb reaches the gate, slide the origin with it.
      // Reversing after a long swipe now takes one radius to cross neutral.
      if(f.key==='walk'){
        const dx=x-f.sx,dy=y-f.sy,d=Math.hypot(dx,dy);
        if(d>56){f.sx=x-dx*56/d;f.sy=y-dy*56/d}
      }
      if(f.key==='aim')mouse={x,y};
      if(f.key==='attack'||f.key==='dodge')pointAt(f);
      const b=blanks();
      // Drag the empty right field vertically as a one-finger alternative to pinching.
      if(f.key==='world'&&b.length===1&&f.sx>ui.w*.52&&Math.abs(y-f.sy)>10)
        zoom(Math.exp((lastY-y)/ui.h*1.85));
      if(f.key==='pinch'&&pinch>0&&b.length===2){
        const d=Math.max(1,Math.hypot(b[0].x-b[1].x,b[0].y-b[1].y));
        zoom(d/pinch);pinch=d;
      }
    }else{
      if(f.key==='pinch'){
        pinch=0;
        // The left thumb can double as one half of a pinch. Rebase it
        // where the zoom ended, so resuming movement has no initial jump.
        for(const p of fingers.values())if(p!==f&&p.key==='pinch'&&p.resumeWalk){
          p.key=touches().some(t=>t.key==='walk')?'regrip':'walk';
          p.sx=p.x;p.sy=p.y;p.resumeWalk=false;
        }
      }
      if(f.key==='aim'){
        if(kind==='end'&&one.attack)aimAt(f,one);
        mouse=null;
      }
      if(kind==='end'&&(f.key==='dodge'||f.key==='attack'&&one.attack))pointAt(f);
      if(kind==='cancel'){
        if(['skill','ultimate','potion','interact'].includes(f.key))delete one[f.key];
        if(f.key==='dodge'){delete one.dodge;delete one.dodgeX;delete one.dodgeZ}
        if(f.key==='attack'||f.key==='aim'){delete one.attack;delete one.aimX;delete one.aimZ}
      }
      fingers.delete(session);
    }
  }
  const off=game.browser.pointer.observe(handle);
  game.scope.use({dispose:off});
  function read(){
    const active=touches();
    const walk=active.find(f=>f.key==='walk');
    const held=active.find(f=>f.key==='attack');
    if(held)pointAt(held);
    const pad=keys.axis();
    const move=walk?axis(walk):{x:pad.x,z:pad.y};
    const look=keys.look();
    const attackPressed=!!one.attack||keys.pressed('j','pad:a');
    const input={...move,...one,attackPressed,
      attack:attackPressed||active.some(p=>p.key==='attack'||p.key==='aim')||keys.down('j','pad:a')};
    one={};
    if(mouse)aimAt(mouse,input);
    else if(input.aimX==null&&Math.hypot(look.x,look.y)>.18){input.aimX=look.x;input.aimZ=look.y}
    const reach=Math.hypot(input.aimX||0,input.aimZ||0);
    if(reach>0){input.aimX/=reach;input.aimZ/=reach}
    if(keys.pressed('space','pad:b','shift'))input.dodge=true;
    if(keys.pressed('k','pad:x'))input.skill=true;
    if(keys.pressed('l','pad:r2'))input.ultimate=true;
    if(keys.pressed('h','pad:r1'))input.potion=true;
    if(keys.pressed('e','enter','pad:y'))input.interact=true;
    if(game.pointer.wheel)zoom(game.pointer.wheel<0?1.075:.93);
    if(keys.pressed('q'))zoom(.88);
    if(keys.pressed('r'))zoom(1.13);
    return input;
  }
  return {read,reset,stream,touches,edge};
}
