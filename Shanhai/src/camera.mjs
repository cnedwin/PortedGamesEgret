const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const clamp=t=>Math.max(0,Math.min(1,t));

// Frame the route out of the warning. A lane needs lateral space, while
// waves and groups of bolts need a little more distance. Never turn the
// camera away from the world axes that the movement controls use.
function warningSpace(s,boss){
  let extent=0;
  for(const h of s.hazards){
    if(h.source!==boss.id||h.tide||h.t<=0)continue;
    const width=h.kind==='line'?Math.min(6.5,h.length*.46):
      h.kind==='ring'?h.r:h.r+Math.min(4,Math.hypot(h.x-boss.x,h.z-boss.z));
    extent=Math.max(extent,width);
  }
  return 1.38*smooth(clamp((extent-2)/6));
}

export function framing(camera){
  let reveal=0,selection=0,x=0,z=56,zoom=1,request=1,mix=1,trauma=0,t=0;
  let impulse=0,age=0,leadX=0,leadZ=0,widen=0,separation=0;
  let eye,forward,right,up,fov,lastTrial;
  let beat=0,strength=0,ending=null;
  const lastShot=new Float64Array(6),startShot=new Float64Array(6);
  let boss=null,distance=0,pullback=0,manual=0,approach=0;
  // Island batches include long causeways. Their bounding spheres can
  // overlap the camera even when the entire bridge is behind the player.
  // Four side planes suffice: the engine still handles near/far clipping.
  const planes=new Float64Array(16);
  function sidePlane(i,axis,k,sign){
    const x=planes[i]=forward[0]*k+sign*axis[0];
    const y=planes[i+1]=forward[1]*k+sign*axis[1];
    const z=planes[i+2]=forward[2]*k+sign*axis[2];
    planes[i+3]=x*eye[0]+y*eye[1]+z*eye[2]-.45;
  }
  function seesBox(box,shadowX=0,shadowZ=0){
    const h=Math.max(0,box[4]+1);
    const left=box[0]-h*shadowX,back=box[5]+h*shadowZ;
    const bottom=shadowZ?Math.min(-1,box[1]):box[1];
    for(let i=0;i<16;i+=4){
      const a=planes[i],b=planes[i+1],c=planes[i+2];
      if(a*(a>0?box[3]:left)+b*(b>0?box[4]:bottom)+c*(c>0?back:box[2])<planes[i+3])return false;
    }
    return true;
  }
  function project(px,pz,py=0){
    if(!eye)return;
    const dx=px-eye[0],dy=py-eye[1],dz=pz-eye[2];
    const dot=axis=>axis[0]*dx+axis[1]*dy+axis[2]*dz;
    const depth=dot(forward);
    if(depth<.12)return;
    const u=.5+dot(right)/depth/fov/camera.aspect,v=.5-dot(up)/depth/fov;
    if(u<0||u>1||v<0||v>1)return;
    return {u,v};
  }
  // Invert the actual view, including the off-centre duel framing,
  // camera shake and the crane at the start of a hunt. Scale both
  // coefficients by -ray.y to avoid dividing at the horizon.
  function aim(u,v,p){
    if(!eye)return;
    const rx=(u-.5)*fov*camera.aspect,ry=(.5-v)*fov;
    const down=Math.max(0,-forward[1]-up[1]*ry);
    const aimX=(eye[0]-p.x)*down+(forward[0]+right[0]*rx+up[0]*ry)*eye[1];
    const aimZ=(eye[2]-p.z)*down+(forward[2]+right[2]*rx+up[2]*ry)*eye[1];
    if(aimX*aimX+aimZ*aimZ<.04*down*down)return;
    return {aimX,aimZ};
  }
  // Cull skinned actors before evaluating their bones. The margin accounts for
  // the whole creature and shadow, including those whose origin is offscreen.
  function inView(px,pz,radius=2){
    if(!eye)return true;
    const rel=[px-eye[0],radius*.5-eye[1],pz-eye[2]];
    const dot=a=>a[0]*rel[0]+a[1]*rel[1]+a[2]*rel[2];
    const depth=dot(forward);
    if(depth+radius<=0)return false;
    const size=(depth+radius)*fov*.5;
    return Math.abs(dot(up))<=size+radius&&Math.abs(dot(right))<=size*camera.aspect+radius;
  }
  function move(s,dt,title,reduced,still=false,choosing=false,lens=null,finale=-1){
    t+=dt;
    // Two consecutive arenas can share coordinates. Frame the new
    // combatants immediately, retaining the player's zoom preference.
    const p=s.player,trial=s.trial?p:null;
    const snap=title||!!trial&&lastTrial!==trial||Math.hypot(p.x-x,p.z-z)>12;
    lastTrial=trial;
    mix=title?1:Math.max(0,mix-dt*(s.player.moving?3.35:1.3));
    // A saved room or a practice arena may be a whole map away from the
    // title. Never sweep through the intervening walls on the way there.
    if(!title&&(reduced||snap))mix=0;
    const a=smooth(mix),ease=1-Math.exp(-dt*13);
    x=title?0:snap?p.x:lerp(x,p.x,ease);
    z=title?56:snap?p.z:lerp(z,p.z,ease);
    zoom=lerp(zoom,request,(1-Math.exp(-dt*9)));
    // Keep the attacking head and the retreat lane inside the safe area.
    // Begin framing Kui on the bridge. Minor guardians enter gradually as
    // the player approaches, even when a room boundary is crossed twice.
    let target=null,gate=0;
    if(!title)for(const e of s.enemies){
      if(!e.major||e.hp<=0)continue;
      const kui=e.kind==='kui';
      if(kui&&(s.power<0||s.victory))continue;
      const near=kui?Math.min((-18-p.z)/7,(22-Math.abs(p.x))/8):(15-Math.hypot(e.x-p.x,e.z-p.z))/6;
      if(near>gate){target=e;gate=clamp(near)}
    }
    boss=target?.kind??null;
    gate=smooth(gate);
    const large=boss==='kui';
    const pan=snap?1:1-Math.exp(-dt*(reduced?3.8:5.7));
    const close=clamp((zoom-1)*1.75);
    const focus=(delta,cap)=>Math.min(cap,Math.max(-cap,delta*(large?.44:.37)))*gate;
    const dx=target?target.x-p.x:0,dz=target?target.z-p.z:0;
    // A portrait viewport needs the midpoint of a lateral duel. On a
    // phone held sideways retain more room around the controlled fighter.
    const narrow=clamp((1.45-camera.aspect)*1.3);
    const horizontal=lerp(focus(dx,large?2.7:2),gate*dx*.5,narrow);
    leadX=lerp(leadX,horizontal,pan);
    leadZ=lerp(leadZ,focus(dz,large?5.5:3.85)-gate*(large?.31:.19),pan);
    widen=lerp(widen,gate*(large?1:.42),pan);
    const gap=Math.max(Math.abs(dz),Math.abs(dx)/Math.max(.5,camera.aspect));
    separation=lerp(separation,gate*Math.min(16,gap),pan);
    manual=Math.max(0,manual-dt);
    const room=target&&!reduced&&!still&&!manual&&Math.abs(request-1)<.015?
      gate*warningSpace(s,target):0;
    // Ease out for the wind-up, then return more slowly after impact.
    // A player's zoom always takes priority over this extra dolly.
    pullback=title||snap||reduced?0:lerp(pullback,room,1-Math.exp(-dt*(room>pullback?4.7:2.7)));
    age+=dt;
    const j=reduced||title?0:trauma*Math.cos(age*42)*Math.exp(-age*16);
    // Reserve a little zoom travel even with both actors at opposite
    // edges. The lower limit protects the boss bar and the foot marker.
    const safe=(widen*6.95+separation*.96)*(1+.13*(1.65-zoom));
    const portrait=camera.aspect<1;
    // The first few frames of a riposte travel with the contact. Keep the
    // attack line steady and release over the recovery. A second danger,
    // a tight arena, manual zoom or a menu takes priority over the push.
    if(beat&&(snap||reduced||still||manual||portrait||!target||title||lens||
        Math.abs(request-1)>=.015||s.hazards.some(h=>h.t>0)))beat=0;
    beat=Math.max(0,beat-dt);
    const u=1-beat/.34, envelope=smooth(clamp(u*4))*(1-smooth(clamp((u-.25)/.75)));
    const push=gate*strength*envelope;
    distance=Math.max((12.4+2.4*widen)/zoom-push,safe)+pullback;
    camera.fov=lerp(portrait?51:44,portrait?52:43,a);
    fov=2*Math.tan(camera.fov*Math.PI/360);
    // Pull back from the portrait. An early start keeps the current shot as
    // the origin of the handoff, so the camera never jumps to the wide pose.
    if(title)reveal=Math.min(4.5,reveal+dt);
    selection=lerp(selection,choosing?.81:0,reduced||still?1:1-Math.exp(-dt*9));
    const focusHead=portrait?0:Math.max(selection,reduced||still?0:1-smooth(Math.min(1,Math.max(0,(reveal-.92)/3.58))));
    const size=1-.55*focusHead;
    let tx=lerp(x+leadX,portrait?-.22:-(1.02+.34*focusHead)*size,a)+Math.sin(impulse)*j;
    let ty=lerp(.48+widen*(1.37+.18*close),portrait?1.46:1.055+.51*focusHead,a)+j*.6;
    let tz=lerp(z+leadZ-.58-(portrait||reduced||still?0:.74*(1-widen)/zoom),56-.4*size,a)+Math.cos(impulse)*j;
    const drift=reduced?0:Math.sin(t*.21);
    // Lower the eye to reveal the processional stair on the final
    // bridge. Rotate about the same target, keeping both the range and
    // control axes intact. Settle back before the first warning.
    const crossing=large&&!s.phase&&!reduced&&!still&&!s.hazards.length&&!manual&&
      !s.victory&&Math.abs(request-1)<.015&&!portrait?
      smooth(clamp((-18-p.z)/4.6)):0;
    approach=title||reduced||still?0:snap?crossing:
      lerp(approach,crossing,1-Math.exp(-dt*(crossing>approach?5.7:3.45)));
    // Keep a little more of the road ahead on screen between duels.
    // Sliding under the eaves exposes the next landmark without any yaw.
    const travel=!portrait&&!reduced&&!still&&!title?
      (1-widen)*smooth(clamp((1.34-zoom)*3))*smooth(clamp((zoom-.78)*5)):0;
    // Start each hunt with a low view towards the themed skyline. The
    // clock is frozen while a skin decodes. A tell or manual zoom owns
    // the camera immediately, and the control axes never rotate.
    const open=s.hunt&&large&&!title&&!portrait&&!still&&!reduced&&!manual&&
      !s.hazards.length&&Math.abs(request-1)<.015?
        1-smooth(clamp((s.time-.075)/1.085)):0;
    // Let the silhouette clear the horizon, then crane up and back. A
    // low four-legged beast, a spread of wings and Xiangliu's nine heads
    // need different headroom. No orbit while the controls are live.
    const tall=s.chapter>=9,wide=s.chapter===2||s.chapter===5||s.chapter===6;
    const low=s.chapter===3||s.chapter===4||s.chapter===8;
    const height=tall?.86:wide?.42:low?.14:.34;
    const entrance=open*(tall?.605:wide?.553:low?.625:.59);
    ty+=open*height;
    const pitch=.405*approach+.118*travel+entrance+.047*push,c=Math.cos(pitch),sn=Math.sin(pitch);
    const dolly=1-(tall?.23:wide?.32:low?.396:.363)*open;
    const rise=(distance+.5-ty)*dolly,run=(distance+.58)*dolly;
    let ex=lerp(x+leadX,((portrait?2.25:1.82)+.094*drift)*size,a);
    let ey=lerp(ty+rise*c-run*sn,portrait?1.76:1.54+.14*focusHead,a);
    let ez=lerp(z+leadZ-.58+run*c+rise*sn,portrait?60.05:56+(3.34-.047*drift)*size,a);
    const resolved=s.hunt&&s.victory&&!title&&!reduced&&!still;
    if(!resolved)ending=null;
    if(lens||resolved&&(finale>=0||ending===p)){
      // Orbital motion is limited to a frozen photograph or the resolved
      // encounter. A live attack always sees the normal control axes.
      const subject=s.enemies.find(e=>e.major&&e.room===s.room&&(e.hp>0||resolved));
      const dx=subject?subject.x-p.x:0,dz=subject?subject.z-p.z:0;
      const spread=Math.hypot(dx,dz);
      const end=smooth(clamp(finale<0?1:finale));
      const k=subject?(lens ? .61 : .5):0;
      const height=subject?(subject.kind==='kui'?(tall?2.91:2.15):1.4):1.04;
      // Approach from the side that opens the space between silhouettes.
      // Hold the last frame behind the spoils instead of cutting back up.
      const side=dx*dz>0?-1:1;
      const yaw=lens?lens.angle:side*(.20+.31*clamp(Math.abs(dz)/(spread||1)));
      const pitch=lens?lens.pitch:tall?.28:low?.144:.193;
      const base=lens?(subject?(tall?11.21:10.4):6.6):tall?11.4:9.3;
      const reach=(base+spread*(portrait?1.22:.48))/(lens?.zoom??1);
      tx=p.x+k*dx;ty=height;tz=p.z+k*dz;
      ex=tx+Math.sin(yaw)*Math.cos(pitch)*reach;
      ey=ty+Math.sin(pitch)*reach;
      ez=tz+Math.cos(yaw)*Math.cos(pitch)*reach;
      if(!lens){
        if(ending!==p){
          if(eye)startShot.set(lastShot);
          else startShot.set([ex,ey,ez,tx,ty,tz]);
          ending=p;
        }
        ex=lerp(startShot[0],ex,end);ey=lerp(startShot[1],ey,end);ez=lerp(startShot[2],ez,end);
        tx=lerp(startShot[3],tx,end);ty=lerp(startShot[4],ty,end);tz=lerp(startShot[5],tz,end);
      }
    }
    lastShot[0]=ex;lastShot[1]=ey;lastShot[2]=ez;
    lastShot[3]=tx;lastShot[4]=ty;lastShot[5]=tz;
    camera.setPosition(ex,ey,ez);camera.lookAt(tx,ty,tz);
    const b=tx-ex,dy=ty-ey,d=tz-ez,l=Math.hypot(b,dy,d),h=Math.hypot(b,d);
    eye=[ex,ey,ez];right=[-d/h,0,b/h];forward=[b/l,dy/l,d/l];up=[-b*dy/(l*h),h/l,-d*dy/(h*l)];
    sidePlane(0,right,fov*.5*camera.aspect,1);
    sidePlane(4,right,fov*.5*camera.aspect,-1);
    sidePlane(8,up,fov*.5,1);
    sidePlane(12,up,fov*.5,-1);
    // The upper ray can cross the horizon in a paused shot or a low
    // entrance. Omit the sky for a normal overhead combat camera.
    const skyEye=forward[1]+up[1]*fov*.5>-.035?eye:null;
    return {x,z,title:ey<7.8&&a>.4,scenic:open>.99,seesBox,skyEye};
  }
  return {move,project,aim,inView,get zoom(){return zoom},get position(){return eye},
    get framing(){return {boss,distance,leadX,leadZ,pullback}},
    magnify(f){if(f!==1){request=Math.min(1.65,Math.max(.78,request*f));manual=1.4}},
    impact(e){
      if(e.major&&(e.riposte||e.combo===3)){
        strength=e.riposte?1.04:.51;
        beat=.34;
      }
    },
    shake(n,direction=0){if(n>=trauma*Math.exp(-age*16)){trauma=n;impulse=direction;age=0}}};
}
