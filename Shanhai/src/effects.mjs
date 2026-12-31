// A single instanced batch for every warning, one for ground glyphs and one for
// light filaments. Their state is transient and never affects attack resolution.
import {
  createCustomShader3D, createScreenLayer3D, createGeometry3D, createPhongMaterial3D, createUnlitMaterial3D,
  disposeSubtree3D, InstancedMesh3D, Mesh3D, Object3D
} from '@egret/engine/world3d';
import {Batch, TAU, random} from './land/batch.mjs';
import {finals,margins} from './sim/combat.mjs';
import {ULT_DURATION, levelMilestone} from './sim/progression.mjs';
import {pattern,symbol,realmSignals} from './actors/signals.mjs';
import {originSignals} from './actors/orbit.mjs';

const warning=`
float edgeInk(float d,float w){
  float aa=clamp(fwidth(d),.004,.055);
  return 1.-smoothstep(w,w+aa,abs(d));
}
// A fox mask, its pointed ears, swept cheeks and the two slanted eye slits.
float foxInk(vec2 q){
  float x=abs(q.x),y=q.y;
  float head=max(max(x-.348,y-.292+x*.98),-.213-y+.17*x);
  float ears=max(max(y+.044,.18-x-.34*y),x-.356-.085*y);
  float outline=min(head,ears);
  float eyes=edgeInk(y+.012+(x-.14)*.54,.019)*step(.061,x)*step(x,.25);
  float bead=1.-smoothstep(.031,.052,x+abs(y+.107));
  return max(edgeInk(outline,.013),max(eyes,bead));
}
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv*2.-1.;
  float t=vColor.g;
  bool line=vColor.r>.75;
  bool ring=!line&&vColor.r>.25;
  float d=length(q);
  float radius=line?max(abs(q.x),abs(q.y)):d;
  float progress=line?uv.y:radius;
  if(ring){
    float inside=vColor.b;
    progress=(radius-inside)/(1.-inside);
    radius=abs(progress*2.-1.);
  }
  // Real seconds, rather than normalized progress alone, make a short claw
  // and a delayed bolt share one last-dodge cue. Amber denotes a sky strike.
  float cue=fract(vColor.a);
  float bolt=step(.5,cue);
  float fast=clamp((cue-.5*bolt-.1)*3.,0.,1.);
  float motif=floor(vColor.a);
  ${pattern}
  if(motif>=6.){
    // Real and false images share the upper mask. Only a damaging one
    // casts a moon-white reflection below the waterline and a solid fuse.
    float face=foxInk(q+vec2(0.,.33));
    float border=edgeInk(d-.966,.012);
    if(motif>7.5){
      float gap=step(.37,fract(atan(q.y,q.x+.0001)*1.91));
      return vec4(.77,.56,.94,.57*max(face,border*gap));
    }
    float shake=sin(q.y*83.+t*12.)*.033*q.y;
    vec2 under=vec2(q.x+shake,.34-q.y);
    float castInk=foxInk(under)*(.73+.24*sin(q.y*51.+t*8.));
    float meniscus=edgeInk(q.y,.015)*(1.-smoothstep(.28,.75,abs(q.x)));
    float mirror=max(max(face,castInk),meniscus);
    float crescent=edgeInk(d-.672,.017)*smoothstep(-.2,.34,q.y);
    float fuse=edgeInk(d-t,.012);
    float flares=motif>6.5?edgeInk(d-.878,.016):0.;
    float edge=max(max(border,flares),max(crescent,.64*fuse));
    vec3 fire=mix(vec3(1.35,.19,.22),vec3(1.7,.84,.39),fast);
    vec3 body=mix(vec3(.091,.037,.087),vec3(.45,.052,.092),step(d,t));
    vec3 c=mix(mix(body,fire,edge),vec3(1.46,1.63,1.74),mirror);
    return vec4(c,max(max(mirror,edge),(.22+.13*t)*(1.-smoothstep(.95,.988,d))));
  }
  bool echo=motif>=2.;
  bool ambush=mod(motif,2.)>.5;
  float rim=edgeInk(radius-.969,.014+.008*fast);
  float dark=edgeInk(radius-.957,.052);
  float wave=edgeInk(progress-t,.009);
  float angle=atan(q.y,q.x+.0001);
  float spoke=step(.84,fract(angle*1.90986+.42));
  float chevron=edgeInk(fract(uv.y*4.+abs(q.x)*.34-t*2.)-.5,.043)*step(abs(q.x),.61);
  float tracer=line?chevron:spoke*step(.77,radius)*step(radius,.925);
  float fuse=edgeInk(radius-(.68+.21*fast),.014)*fast;
  float bright=max(max(rim,wave*.62),max(tracer*.67,fuse));
  // A ground bolt from Kui can be returned. The two broken diamonds
  // converge on the point that will become the centre of the pool.
  if(bolt>.5&&vColor.b>.9){
    // The broken outer boundary is the warning. Retain the dark footprint in each gap.
    float notch=step(.24,fract(angle*1.27324+.12));
    bright*=mix(1.,notch,smoothstep(.78,.91,radius));
    float diamond=abs(q.x)+abs(q.y);
    float tips=step(min(abs(q.x),abs(q.y)),.125);
    float close=.63-.41*t;
    float target=edgeInk(diamond-close,.024)*tips;
    float echo=edgeInk(diamond-close-.14,.009)*tips;
    bright=max(bright,target*(.74+.26*fast)+echo*.55);
  }
  float band=1.-smoothstep(.98,1.,radius);
  vec3 fire=mix(vec3(1.42,.092,.031),vec3(1.52,.42,.047),bolt);
  if(echo||ambush){
    // A double edge marks the delayed voice. Ripple crests advance
    // inwards; the actual collision boundary never moves.
    float twin=edgeInk(radius-.856,.014)*step(.4,fract(angle*2.54648));
    if(ambush){
      float wake=fract(radius*2.9+t*2.);
      twin=max(twin,edgeInk(wake-.47,.041)*step(radius,.83)*.66);
    }
    if(echo)fire=motif>=4.?vec3(.91,.21,1.54):vec3(1.42,.125,.62);
    else fire=vec3(1.52,.48,.069);
    bright=max(bright,twin*(.56+.37*t));
  }
  vec3 border=mix(fire,vec3(1.77,1.1,.35),fast);
  vec3 body=mix(vec3(.106,.006,.009),fire*.34,step(progress,t));
  vec3 col=mix(body,vec3(.039,.006,.006),dark);
  float opacity=.18+.13*t+.13*fast;
  return vec4(mix(col,border,bright),max(bright,max(.85*dark,opacity*band)));
}`;

// Each disturbance is a single ground quad. Two crests and a broken wake
// share its instance colour, with alpha carrying normalized age.
const ripple=`
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv*2.-1.;
  float t=vColor.a;
  float d=length(q);
  float foam=sin(p.x*13.+p.z*9.+t*3.)*sin(p.z*16.-p.x*6.-t*5.);
  float r=d+.012*foam;
  float width=clamp(fwidth(d),.006,.056);
  if(t>1.5){
    // A fixed range boundary, a diminishing arc for the reply window
    // and four inward teeth. The colour dims when the hero leaves it.
    float left=t-2.;
    float a=fract(atan(q.x,-q.y+.0001)/6.2831853+1.);
    float rim=1.-smoothstep(.008,.013+width,abs(d-.976));
    float clock=(1.-smoothstep(.018,.02+width,abs(d-.892)))*step(a,left);
    // Six lightning strokes point inwards. Their angular zigzag slides toward
    // the centre with the same remaining time as the strike bezel.
    float axis=abs(fract(a*6.+.5)-.5);
    float nose=.19+.2*left;
    float tooth=abs(d-nose-axis*1.44);
    float teeth=(1.-smoothstep(.023,.031+width,tooth))*step(axis,.18);
    float shaft=abs(axis-.07*step(.58,d));
    teeth=max(teeth,(1.-smoothstep(.019,.026+width,shaft))*step(nose+.08,d)*step(d,.79));
    float wave=1.-smoothstep(.0,.09+width,abs(r-.11-.62*left));
    float halo=.12*(1.-smoothstep(.0,.24,abs(d-.86)));
    float alpha=.55*rim+.69*clock+teeth+.08*wave+halo;
    return vec4(vColor.rgb,alpha*smoothstep(0.,.13,left));
  }
  float crest=1.-smoothstep(.011,.014+width,abs(r-.895));
  float inner=1.-smoothstep(.005,.009+width,abs(r-.755+t*.14));
  float haze=1.-smoothstep(.0,.22,abs(r-.856));
  float alpha=(crest+.55*inner+.26*haze)*(.86+.24*foam)*(1.-t)*(1.-t);
  return vec4(vColor.rgb,alpha);
}`;

const sigil=`
float traceMark(float d, float width){
  return 1.-smoothstep(width,width+clamp(fwidth(d),.004,.049),abs(d));
}
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv*2.-1.;
  float r=length(q);
  float a=atan(q.y,q.x+.0001)/6.2831853;
  float t=uCustom[0].x;
  float rad=fract(a*8.+t*.16)-.5;
  float rib=traceMark(r-.90,.008)+.68*traceMark(r-.955,.004);
  float tick=traceMark(rad,.025)*step(.84,r)*step(r,.973);
  float ring=step(.55,r)*step(r,.83);
  // Eight radial seals, three broken strokes on each.
  float cell=floor(a*8.+t*.16);
  float row=floor((r-.55)*10.72);
  float split=step(.5,fract(sin((cell+4.)*2.42+row*4.12)*103.));
  float strokes=ring*traceMark(fract((r-.55)*10.72)-.5,.108);
  strokes*=step(abs(rad),.315)*step(split*.062,abs(rad));
  float halo=.31*exp(-18.*abs(r-.87))+.11*(1.-smoothstep(.0,1.,r));
  float inner=traceMark(r-.5,.007)*step(.18,fract((a-t*.06)*8.));
  float strength=clamp(halo+rib+tick+strokes+inner,0.,1.);
  return vec4(color.rgb,strength*color.a);
}`;
const ray=`
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  float across=abs(uv.x*2.-1.);
  float cap=smoothstep(.0,.073,min(uv.y,1.-uv.y));
  // Curved, pointed leaves on class pulses. The soft outer edge and
  // its hairline vein share one quad, including on the mobile preset.
  if(vColor.a>3.5){
    float arch=4.*uv.y*(1.-uv.y);
    float vein=uv.x*2.-1.-.62*(arch-.57);
    float width=arch*(.16+.29*uv.y);
    float silk=1.-smoothstep(.0,.045+width,abs(vein));
    float stem=1.-smoothstep(.0,.09,abs(vein+.24*width));
    return vec4(vColor.rgb+vec3(.58,.44,.26)*stem,(vColor.a-4.)*cap*(.46*silk+.6*stem));
  }
  // A broad band of tinted vapour with a fine glint along the edge.
  // Reserve the second range of the instance alpha for these long strokes.
  if(vColor.a>1.5){
    float fibre=sin(p.x*14.13+p.z*7.71+p.y*12.47)*sin(p.z*9.43-p.x*3.71);
    float edge=abs(across+.045*fibre);
    float line=1.-smoothstep(.013,.084,edge);
    float veil=(1.-smoothstep(.0,.94,across))*(.46+.13*fibre);
    float fringe=.15*(1.-smoothstep(.02,.071,abs(edge-.39)));
    float join=smoothstep(.0,.132,min(uv.y,1.-uv.y));
    return vec4(vColor.rgb+vec3(.27*line),join*(vColor.a-2.)*(line*.53+veil+fringe));
  }
  float glow=pow(max(0.,1.-across),3.);
  float core=1.-smoothstep(.0,.16,across);
  return vec4(color.rgb+vec3(.61)*core,color.a*cap*(core*.64+glow*.48));
}`;

const gold=[1.72,.70,.12],ice=[.20,1.23,2.1],jade=[.13,1.5,.88],fire=[1.93,.23,.04];
const pool=[.24,1.23,1.19],rain=[.18,.43,.55],white=[1.93,1.5,.87];
// One brief glint and a small fan of fragments at the near side of the
// body. Velocity, weight and size distinguish contacts even without colour.
// Colours are linear RGB; height, radius and velocities are in world metres.
const contacts={
  bronze:{tint:[1.61,.68,.094],y:1.06,speed:1.3,lift:3.5,width:.048,gravity:18},
  stone: {tint:[1.02,.69,.38],y:1.17,speed:.67,lift:3.2,width:.128,gravity:24},
  spirit:{tint:[.62,.39,1.47],y:1.13,speed:.62,lift:4.4,width:.073,gravity:5},
  scale: {tint:[.19,1.08,.93],y:1.53,speed:.91,lift:3.8,width:.084,gravity:16},
  feather:{tint:[.55,.92,1.26],y:1.58,speed:1.02,lift:2.3,width:.093,gravity:7},
  hide:  {tint:[.11,.68,1.65],y:1.69,speed:1.15,lift:4.3,width:.084,gravity:17}
};
const urgent=.25;
const clamp=x=>Math.min(1,Math.max(0,x));
function stream(root,name,capacity,glsl,flat,additive=true){
  const positions=flat?[-1,0,-1, 1,0,-1, 1,0,1,-1,0,1]:[-1,-.5,0, 1,-.5,0, 1,.5,0,-1,.5,0];
  const geo=createGeometry3D({positions,uvs:[0,0,1,0,1,1,0,1],indices:[0,2,1,0,3,2]});
  const mat=createUnlitMaterial3D({side:'double',depthWrite:false,fog:false,alphaMode:'blend',blending:additive?'additive':'normal'});
  mat.shader=createCustomShader3D({key:'liubo-'+name,glsl});
  const mesh=root.addChild(new InstancedMesh3D(geo,mat,capacity,4));
  mesh.count=0;
  mesh.setColorAt(0,1,1,1,1);
  mesh.pickable=mesh.castShadow=mesh.frustumCulled=false;
  mesh.name=name;
  mesh.renderOrder=additive?21:22;
  return mesh;
}

// setTransformAt copies the components immediately. Do not allocate three
// temporary arrays per ripple, tell or mark in a busy fight.
const padPoint=[0,.087,0],padRotation=[0,0,0,1],padSize=[1,1,1];
function pad(mesh,x,z,rx,rz,angle,r,g,b,a){
  if(mesh.count>=mesh.capacity)return;
  const i=mesh.count++;
  padPoint[0]=x;padPoint[2]=z;
  padRotation[1]=Math.sin(angle*.5);padRotation[3]=Math.cos(angle*.5);
  padSize[0]=rx;padSize[2]=rz;
  mesh.setTransformAt(i,padPoint,padRotation,padSize);
  mesh.setColorAt(i,r,g,b,a);
}

function telegraph(mesh,h){
  const t=clamp(1-h.t/h.duration);
  const motif=symbol(h)||(h.decoy?8:h.mirror?(h.echo?7:6):(h.ripple?1:0)+(h.echo?h.tide?4:2:0));
  const cue=motif+(h.lightning?.6:.1)+clamp((urgent-h.t)/.16)/3;
  if(h.kind==='line'){
    const half=(h.length+margins.front+margins.back)*.5;
    const m=half-margins.back;
    pad(mesh,h.x+Math.sin(h.angle)*m,h.z+Math.cos(h.angle)*m,h.r+margins.side,half,h.angle,1,t,0,cue);
  }else{
    const ring=h.kind==='ring',r=h.r+(ring?margins.ring:margins.circle);
    const returnable=h.lightning&&h.source==='kui';
    pad(mesh,h.x,h.z,r,r,0,ring?.5:0,t,ring?(h.r-margins.ring)/r:returnable?1:0,cue);
  }
}

// Lacquered coffers with a studded hinge and an opening lid. Altars and gates
// use bronze sockets for the floating jade disc. Reuse one geometry per part.
function carvings(){
  const bronze=0xa16b37,brass=0xd6a660,black=0x18232a,wood=0x813928,red=0xac4a34;
  const base=new Batch(),lid=new Batch(),stone=new Batch(),disc=new Batch(),gate=new Batch();
  base.block(black,0,.34,0,1.78,.65,1.01);
  base.block(wood,0,.345,0,1.72,.42,1.025);
  for(const y of [.1,.58])base.block(bronze,0,y,0,1.88,.1,1.12);
  for(const sign of [-1,1]){
    const x=sign*.69;
    base.block(brass,x,.335,0,.11,.62,1.09);
    base.block(black,x,.087,0,.22,.14,1.14);
    lid.block(brass,x,.19,.53,.105,.38,1.08);
    for(let k=0;k<3;k++)base.block(brass,x+sign*.13,.21+k*.13,.525,.049,.047,.04);
    for(let k=0;k<3;k++)lid.block(red,sign*.34,.35,.24+k*.29,.43,.05,.12);
    for(const dir of [-1,1]){
      base.bar(bronze,[sign*.18,.37,.542*dir],[sign*.38,.5,.542*dir],.049);
      base.bar(bronze,[sign*.38,.5,.542*dir],[sign*.58,.37,.542*dir],.049);
      lid.bar(brass,[sign*.25,.388,.24],[sign*.45,.388,.53],.047);
      lid.bar(brass,[sign*.45,.388,.53],[sign*.25,.388,.82],.047);
    }
  }
  base.block(brass,0,.51,.571,.29,.23,.085);
  base.block(black,0,.5,.62,.095,.10,.03);
  lid.block(wood,0,.13,.53,1.77,.24,1.01);
  lid.block(black,0,.27,.53,1.74,.13,.85);
  lid.block(bronze,0,.034,.53,1.83,.07,1.11);
  lid.block(brass,0,.36,.53,.25,.086,.76);
  for(const [y,r,h,c] of [[.09,1.18,.18,black],[.22,.96,.12,bronze],[.4,.76,.24,black],[.55,.86,.06,brass]]){
    stone.column(c,0,y,0,r,h,r*.975,12);
  }
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    stone.block(brass,Math.sin(a)*.78,.36,Math.cos(a)*.78,.09,.25,.064,a);
  }
  stone.column(0x29433a,0,.588,0,.79,.036,.762,16);
  stone.column(black,0,.63,0,.44,.072,.386,8);
  stone.column(bronze,0,.68,0,.32,.03,.38,8);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    stone.block(0x649776,Math.sin(a)*.6,.62,Math.cos(a)*.6,.16,.062,.28,a);
    stone.block(brass,Math.sin(a)*.6,.655,Math.cos(a)*.6,.081,.031,.133,a);
  }
  for(const sign of [-1,1]){
    const x=sign*1.19;
    gate.block(black,x,.83,0,.32,1.66,.4);
    for(const y of [.16,1.37,1.66])gate.block(bronze,x,y,0,.47,.12,.51);
    gate.bar(brass,[x,.35,.24],[x,1.42,.24],.056);
    gate.column(brass,x,1.91,0,.26,.46,.012,6);
    gate.bar(bronze,[x,1.44,0],[x-sign*.31,1.69,0],.16);
    gate.bar(brass,[x-sign*.31,1.69,0],[x-sign*.27,1.99,0],.094);
    for(let k=0;k<3;k++)gate.block(bronze,x,.54+.24*k,.202,.31,.084,.063);
    for(let j=0;j<2;j++){
      const z=j?.18:-.18;
      gate.bar(red,[x+sign*.14,1.54,z],[x+sign*.42,.8,z],.098,.061);
    }
  }
  // A pierced bi disc with a suspended lozenge.
  const ringPoint=a=>[.54*Math.sin(a),.54*Math.cos(a),0];
  for(let k=0;k<32;k++){
    const a=TAU*k/32;
    disc.bar(k%4===0?[2.3,.96,.16]:[.04,.79,.52],ringPoint(a),ringPoint(a+TAU/32),.087,.112);
    if(k%4===0){
      const r=(k%8===0?.76:.66);
      disc.bar([1.65,.65,.16],ringPoint(a),[Math.sin(a)*r,Math.cos(a)*r,0],.047);
    }
  }
  disc.column([1.93,.93,.45],0,-.155,0,.01,.31,.19,4);
  disc.column([.48,2.5,1.85],0,.155,0,.19,.31,.01,4);
  return Object.fromEntries(Object.entries({base,lid,stone,disc,gate}).map(([id,b])=>[id,createGeometry3D(b)]));
}

function monuments(root,first){
  const geo=carvings(),cache=new Map();
  const lit=createPhongMaterial3D({vertexColors:true,side:'double'});
  const glow=createUnlitMaterial3D({vertexColors:true,side:'double',fog:false});
  function make(o){
    const node=root.addChild(new Object3D());
    node.name='Treasure · '+o.id;
    function attach(key){
      const part=node.addChild(new Mesh3D(geo[key],key==='disc'?glow:lit));
      part.name=o.id+' · '+key;
      part.pickable=part.castShadow=false;
      return part;
    }
    const chest=o.kind==='chest'||o.kind==='vault';
    attach(chest?'base':'stone');
    const lid=chest?attach('lid'):null;
    if(lid)lid.setPosition(0,.63,-.53);
    if(o.kind==='gate'||o.kind==='altar')attach('gate');
    const gem=attach('disc');
    if(o.kind==='altar')node.setScale(1.39);
    return {node,lid,gem,open:o.used?1:0};
  }
  // All bases share one lit pass and all seals share one glow pass. Expose
  // one real prop to the initial program scan, then reuse it in play. The
  // title hides the entire effects root before the first frame is drawn.
  if(first)cache.set(first.id,make(first));
  return (s,time,dt,marks,beam,inView)=>{
    for(const o of s.objects){
      if(!cache.has(o.id))cache.set(o.id,make(o));
      const item=cache.get(o.id),{node,lid,gem}=item;
      const distance=Math.hypot(s.player.x-o.x,s.player.z-o.z);
      node.visible=distance<29&&(!inView||inView(o.x,o.z,4))&&(!lid||o.active||o.used);
      if(!node.visible)continue;
      if(!o.used)item.open=0;
      else item.open=clamp(item.open+dt*2.45);
      const open=item.open;
      const fade=clamp((distance-.42)*.91);
      node.setPosition(o.x,-(1-fade)*.58,o.z);
      if(lid)lid.setRotation(open*1.87,0,0);
      gem.visible=!!(o.active||(lid&&open>0&&open<1));
      gem.setPosition(0,(lid?1.64:1.38)+Math.sin(time*2.65+o.x)*.105+open*1.52,0);
      gem.setRotation(-.48,.65*Math.sin(time*1.4),time*.46);
      gem.setScale(lid?.48:1);
      if(!o.active)continue;
      const tint=lid?gold:o.kind==='shrine'?jade:ice;
      const a=.68+.12*Math.cos(time*3);
      pad(marks,o.x,o.z,1.62,1.62,time*.34,...tint,a);
      beam(o.x,.14,o.z,o.x,3.1,o.z,.95,tint,.18*a);
      for(let i=0;i<4;i++){
        const theta=time*.72+TAU*i/4, h=(time*.82+i*.42)%1.91;
        const x=o.x+Math.cos(theta)*.85,z=o.z+Math.sin(theta)*.85;
        beam(x,h,z,x,h+.22,z,.085,tint,clamp(1.72-h));
      }
    }
  };
}

// One folded jade carving, tapered and bevelled on all four sides. Its local
// Y axis runs from the foot to the point. The facets are lit independently of
// the moon so even a short-lived edge stays legible against a wet courtyard.
function jadeCarvings(root){
  const positions=[],colors=[],indices=[];
  const levels=[[0,.045],[.19,.78],[.28,1],[.34,.94],[.87,.31],[1,.006]];
  const cuts=[[1,0],[.13,.92],[0,1],[-.13,.92],[-1,0],[-.13,-.92],[0,-1],[.13,-.92]];
  for(let i=0;i<cuts.length;i++){
    const base=positions.length/3;
    for(let j=0;j<levels.length;j++){
      const [height,width]=levels[j];
      const v=[.13,.86,.93,.34,.22,1.18,1.26,.56][i]*[.17,.95,1.76,.46,.88,1.85][j];
      for(let k=0;k<2;k++){
        const [x,z]=cuts[(i+k)%cuts.length];
        positions.push(x*width,height,z*width);
        colors.push(v,v,v);
      }
      if(j){
        const u=base+j*2;
        indices.push(u-2,u,u+1,u-2,u+1,u-1);
      }
    }
  }
  const geo=createGeometry3D({positions,colors,indices});
  const mat=createUnlitMaterial3D({vertexColors:true,depthWrite:false,fog:false,
    alphaMode:'blend',blending:'additive'});
  const mesh=root.addChild(new InstancedMesh3D(geo,mat,32,4));
  mesh.setColorAt(0,1,1,1,1);
  mesh.count=0;
  mesh.name='jade-facets';
  mesh.pickable=mesh.castShadow=mesh.frustumCulled=false;
  mesh.renderOrder=20;
  return mesh;
}

const pine=[.093,1.23,.72],violet=[.91,.36,1.89],blood=[1.84,.047,.135],pearl=[.45,1.66,1.57];
const jobColor=[gold,ice,fire,pine,violet,blood,pearl];
const milestones={10:ice,15:gold,35:violet,45:white,60:gold};

// Paired inks, number of vanes, height and twist of the returning stroke.
// These echo the beast's silhouette, from Zheng's five tails to the paired
// wings of Manman and the alternating light and dark of Zhuyin.
const imprints=[
  null,[ice,gold,4,1.23,2.2],[pool,ice,6,.87,-.69],[[1.82,.39,.83],violet,9,1.14,-1.53],
  [[1.87,.54,.16],white,5,.94,.65],[fire,gold,3,1.84,1.27],[pearl,[.27,.57,1.93],2,1.52,-2],
  [violet,[1.43,1.09,.72],6,1.29,1.63],[gold,white,9,1.68,.68],[[.73,1.39,.081],pine,9,1.08,-2.36],
  [[.49,.81,2.09],[1.89,.49,.083],2,1.47,1],
];

export function createEffects(scene,{low=false,reduced=false,firstMonument}={}){
  const root=scene.addChild(new Object3D());
  root.name='Liubo · battle light';
  // Keep the transient full-frame tint out of the 2D HUD's retained content.
  // A single immutable texel covers the world, beneath the controls and text.
  const pulse=root.addChild(createScreenLayer3D({width:1,height:1,data:new Uint8Array([255,255,255,255])},
    {autoUpdate:false,opacity:0}));
  pulse.name='Thunder light';pulse.visible=pulse.pickable=false;
  const warnings=stream(root,'danger',48,warning,true,false);
  const marks=stream(root,'seals',48,sigil,true);
  const water=stream(root,'ripples',low?14:26,ripple,true);
  const filaments=stream(root,'filaments',low?340:690,ray,false);
  const facets=jadeCarvings(root);
  const showObjects=monuments(root,firstMonument);
  const rng=random(71629);
  const rays=[], sparks=[], seals=[], waves=[];
  const signals=realmSignals({rays,sparks,wash,beam,rng,low,reduced});
  const originEffect=originSignals({rays,wash,lightning,low,reduced});
  let orbit,links=0,linkedId,arrival=0,accent=1;
  let time=0,disposed=false,lastX,lastZ,pace=0,foot=-1;
  const matrix=new Float32Array(16);
  matrix[15]=1;

  // A short plane between two world points. Its transverse vector faces the
  // game camera at +Y,+Z. Keep a cross product for the normal to avoid zero
  // determinants even when both endpoints almost coincide.
  function beam(ax,ay,az,bx,by,bz,w,tint,alpha){
    if(filaments.count>=filaments.capacity||alpha<=0)return;
    const dx=bx-ax,dy=by-ay,dz=bz-az;
    let ux=dy-dz*.86,uy=-dx,uz=dx*.86;
    let width=Math.sqrt(ux*ux+uy*uy+uz*uz);
    if(width<1e-6){ux=1;uy=uz=0;width=1;}
    matrix[0]=w*ux/width;matrix[1]=w*uy/width;matrix[2]=w*uz/width;
    matrix[4]=dx*1.15;matrix[5]=dy*1.15;matrix[6]=dz*1.15;
    matrix[8]=(uy*dz-uz*dy)/width;
    matrix[9]=(uz*dx-ux*dz)/width;
    matrix[10]=(ux*dy-uy*dx)/width;
    matrix[12]=ax+dx*.5;matrix[13]=ay+dy*.5;matrix[14]=az+dz*.5;
    const i=filaments.count++;
    filaments.setMatrixAt(i,matrix);
    // Preserve the ribbon (2) or curved leaf (4) flag when dimming.
    const mode=alpha>=4?4:alpha>=2?2:0;
    const opacity=mode+(alpha-mode)*accent;
    filaments.setColorAt(i,tint[0],tint[1],tint[2],opacity);
  }

  // Each technique borrows the same 32 carved prisms and the regular light
  // filament batch. Transform the axis in place, including its radial lean.
  function carve(x,y,z,a,lean,height,width,tint,alpha){
    if(facets.count>=facets.capacity||alpha<=0)return;
    const c=Math.cos(a),s=Math.sin(a),k=.58*width/(Math.hypot(height,lean)||1);
    matrix[0]=c*width;matrix[1]=0;matrix[2]=-s*width;
    matrix[4]=s*lean;matrix[5]=height;matrix[6]=c*lean;
    matrix[8]=s*height*k;matrix[9]=-lean*k;matrix[10]=c*height*k;
    matrix[12]=x;matrix[13]=y;matrix[14]=z;
    const i=facets.count++;
    facets.setMatrixAt(i,matrix);
    facets.setColorAt(i,tint[0],tint[1],tint[2],alpha*accent);
  }
  function ribbon(x,y,z,r,endR,a,sweep,lift,width,tint,alpha,steps){
    if(alpha<=0)return;
    let u=x+r*Math.sin(a),v=z+r*Math.cos(a),h=y;
    for(let i=1;i<=steps;i++){
      const k=i/steps,d=r+(endR-r)*k,b=a+sweep*k;
      const ax=x+d*Math.sin(b),az=z+d*Math.cos(b),ay=y+lift*k;
      const f=.22+.78*Math.sin(Math.PI*(i-.5)/steps);
      beam(u,h,v,ax,ay,az,width*f,tint,(width>=.14?2:0)+alpha*f);
      u=ax;v=az;h=ay;
    }
  }

  // The campaign removes the defeated actor after half a second. Keep its
  // last position for the remaining fifth, following the moving recipient.
  // A hunt freezes both actors instead and supplies a separate camera clock.
  let imprint=null;
  function returnSeal(s,dt,finale,quiet){
    const p=s.player;
    if(!s.victory||!p.hp||s.hazards.length||s.trial&&!s.hunt){
      imprint=null;
      return;
    }
    if(quiet||(s.hunt?finale<0||finale>=1:s.mode!=='play'))return;
    if(imprint?.hero!==p){
      const boss=s.enemies.find(e=>e.kind==='kui'&&e.death>0&&!e.hp);
      if(!boss)return;
      imprint={hero:p,x:boss.x,z:boss.z,r:boss.radius,t:0};
    }else imprint.t+=dt;
    const t=s.hunt?finale:imprint.t/.7;
    // Only extend batches already submitted by the killing blow or coffer.
    if(t>=1||!filaments.count)return;
    const {x,z,r}=imprint,[ink,edge,vanes,lift,twist]=imprints[s.chapter??1];
    const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz),ux=d>.01?dz/d:1,uz=d>.01?-dx/d:0;
    const turn=twist<0?-1:1;
    if(t<.46){
      const u=t/.46,f=(.48+.52*clamp(u*5))*(1-u*u);
      const a=turn*(.38+u*1.65),radius=r*(1.19-.56*u*u);
      for(let i=0;i<2;i++){
        ribbon(x,.56+u,z,radius,radius*.87,a+i*Math.PI,turn*2.32,1.54,.21,i?edge:ink,.58*f,low?6:10);
      }
      for(let i=0;i<vanes;i++){
        const b=a+TAU*i/vanes,k=Math.sin(b),m=Math.cos(b),h=.58+.51*(i%2)+u;
        const px=x+k*radius,pz=z+m*radius,tint=i%2?edge:ink;
        beam(px,h,pz,px+m*.19*turn,h+.57,pz-k*.19*turn,.115,tint,.72*f);
        if(!low&&facets.count)carve(px,h,pz,b+turn*1.57,.21,.63,.085,tint,.47*f);
      }
    }
    // Two tapered streamers pass above the vanishing silhouette. Sample only
    // their moving tails, never a full line across the player's field of view.
    for(let i=0;i<2;i++){
      const head=(t-.07-i*.064)/.61;
      if(head<=0||head>=1.28)continue;
      const side=i?-1:1,tint=i?edge:ink,start=clamp(head-.32),span=clamp(head)-start;
      const steps=Math.ceil((low?6:11)*clamp(span/.32));
      const fade=clamp(head*6)*clamp((1.28-head)*3.57);
      let ax,ay,az;
      for(let j=0;j<=steps;j++){
        const q=j/steps,k=start+span*q,arc=Math.sin(k*Math.PI);
        const angle=twist*k*Math.PI,bend=side*arc*(.49+.76*Math.cos(angle));
        const bx=x+dx*k+ux*bend,bz=z+dz*k+uz*bend+.18*k;
        const by=2.03-1.13*k+arc*(lift+side*.58*Math.sin(angle));
        if(j)beam(ax,ay,az,bx,by,bz,.16+.136*q,tint,2+fade*q*.84);
        ax=bx;ay=by;az=bz;
      }
      if(head<1){
        beam(ax,ay-.21,az,ax,ay+.21,az,.203,tint,.79*fade);
        beam(ax-.18,ay,az,ax+.18,ay,az,.067,white,.76*fade);
      }
    }
    if(t>.59){
      const u=(t-.59)/.41,f=Math.sin(u*Math.PI),d=1.41-.82*u;
      for(let i=0;i<2;i++)ribbon(p.x,.13,p.z,d,d*.53,i*Math.PI+u*1.68,2.37,.79,.149,i?edge:ink,.81*f,low?5:9);
      if(marks.count)pad(marks,p.x,p.z,d,d,-.51*u,...ink,.43*f);
    }
  }

  // Levels can cross several milestones in the same attack. Keep only
  // one celebration and one concurrent technique, even for a whole crowd.
  let rank=null,art=null;
  const souls=[];
  function rise(p,age,quiet){
    const {tier,tint}=rank,x=p.x,z=p.z;
    const f=age/rank.duration,fade=1-f*f,u=quiet?.52:f;
    const count=tier>=45?8:tier===35?6:tier===15?4:tier===10?3:2;
    const r=(tier?1.8:1.09)*(quiet?.72:1-(1-f)**5*.58);
    const height=quiet?.66:tier?1.14+.75*u:.72;
    if(tier)pad(marks,x,z,r*1.22,r*1.22,.35*u,...tint,.54*fade*accent);
    for(let i=0;i<count;i++){
      const a=TAU*(i+.5)/count+.77*u,dx=Math.sin(a),dz=Math.cos(a);
      const k=i%2?.71:1;
      const y=.1+u*u*(tier?2.8:1.76),b=r*(.71+.12*k);
      const px=x+dx*b,pz=z+dz*b;
      carve(px,y,pz,a,.24*k,height*k,tier?.13:.088,i%2?tint:white,.74*fade);
      beam(px,.13,pz,px,y+height*k,pz,.149,tint,.45*fade);
      if(tier&&!quiet){
        const peak=.8+Math.sin(Math.PI*f)*(i%2?1.6:3.37);
        beam(px,.12,pz,px,peak,pz,.285,tint,2+.34*fade);
        const b=a+1.67,r=1.77+.49*Math.sin(i*3.74);
        const sx=x+Math.sin(b)*r,sz=z+Math.cos(b)*r;
        const h=.18+((f+i*.13)%1)*3.9;
        beam(sx,h,sz,sx,h+.23,sz,.076,white,fade*.86);
      }
    }
    if(!quiet&&tier>=15){
      const arms=tier>=45?4:2;
      for(let i=0;i<arms;i++){
        const a=TAU*i/arms+f*3.1;
        ribbon(x,.13+f*.98,z,1.92,.65,a,2.53,tier===15?1.82:2.72,
          .19,i%2?gold:tint,.71*fade,low?8:13);
      }
    }
  }

  function earthfall(u,t,quiet){
    const {x,z,r,angle}=u;
    const f=clamp(t/.88),fade=1-f*f;
    const reach=r*(quiet?.8:1-.59*(1-clamp(t/.23))**3);
    for(let i=0;i<8;i++){
      const a=angle+i*TAU/8+.083*Math.sin(i*7.14),dx=Math.sin(a),dz=Math.cos(a);
      const distance=reach*(.68+.085*Math.cos(i*2.7));
      const px=x+dx*distance,pz=z+dz*distance;
      const y=(i%2?1.61:2.65)*(quiet?.29:Math.min(1,.41+t*5.8)*fade);
      carve(px,.095,pz,a,.75,y,.55,pine,fade*.74);
      if(!quiet){
        carve(px+.64*dz,.09,pz-.64*dx,a+.28,1.18,y*.55,.27,gold,fade*.43);
        carve(px-.6*dz,.09,pz+.6*dx,a-.39,1.28,y*.68,.34,pine,fade*.57);
        beam(px,.13,pz,px+dx*.75,y+.16,pz+dz*.75,.105,gold,.79*fade);
      }
      // Jagged fault lines, reading as broken ground rather than a danger circle.
      let bx=x+dx,bz=z+dz;
      for(let j=1;j<=5;j++){
        const d=1+(reach-1)*j/5,w=j===5?0:.31*Math.sin(i*2.44+j*2.71);
        const cx=x+dx*d+dz*w,cz=z+dz*d-dx*w;
        beam(bx,.13,bz,cx,.13,cz,j===3?.18:.125,j%2?pine:gold,2+fade*.7);
        if(!quiet&&(j===2||j===4)){
          const side=i%2===0?.73:-.73;
          beam(cx,.13,cz,cx+dx*.54+dz*side,.13,cz+dz*.54-dx*side,.071,gold,fade*.59);
          beam(cx,.14,cz,cx+dx*.14,.14+Math.sin(f*3.1)*.95,cz+dz*.14,.086,pine,fade*.81);
        }
        bx=cx;bz=cz;
      }
    }
  }

  function ward(p,u,t,quiet){
    const x=p.x,z=p.z;
    const fade=clamp((2-t)*3.8),open=quiet?.54:1-clamp(t/.54);
    const size=1.42+open*.63;
    // A pair of folded outlines around every bevel reads as a lotus even
    // from overhead. Keep the front half low so the actor is never masked.
    for(let i=0;i<8;i++){
      const a=i*TAU/8+(quiet?0:t*.47);
      const dx=Math.sin(a),dz=Math.cos(a);
      const y=(1.15-.71*dz)*(1+open*.34),r=size*.58;
      const px=x+dx*r,pz=z+dz*r;
      carve(px,.096,pz,a,size-r,y,.46,violet,fade*.71);
      for(const side of [-1,1]){
        const cx=x+dx*size*.88+dz*.49*side,cz=z+dz*size*.88-dx*.49*side;
        beam(px,.12,pz,cx,.12+y*.41,cz,.067,gold,.58*fade);
        beam(cx,.12+y*.41,cz,x+dx*size,.12+y,z+dz*size,.085,white,.63*fade);
      }
    }
    pad(marks,x,z,size*1.33,size*1.33,quiet?0:-.27*t,...violet,.47*fade*accent);
    if(!quiet&&t<.48&&u.r)for(let i=0;i<4;i++){
      const a=TAU*i/4+t;
      ribbon(x,.19,z,u.r*.76,u.r,a,1.23,.29,.159,gold,.71*(1-t/.48),low?7:12);
    }
  }

  function harvest(p,u,t,quiet){
    const f=clamp(t/.79),fade=1-f*f,k=quiet?.35:f;
    // Inward hooks, distinct from the outward-moving warning fuse.
    for(let i=0;i<5;i++){
      const a=u.angle+TAU*i/5-k*2.9,outer=u.r*(1-.78*k);
      const x=u.x+Math.sin(a)*outer,z=u.z+Math.cos(a)*outer;
      carve(x,.17,z,a+2.14,1.34,.84,.21,blood,.83*fade);
      ribbon(u.x,.23,u.z,outer,.97,a,-1.67,.73,.38,blood,.82*fade,low?10:17);
      if(!quiet)ribbon(u.x,.19,u.z,outer*.91,.96,a-.05,-1.65,.57,.082,gold,.67*fade,low?8:13);
    }
    if(quiet)return;
    // The returning light starts at each actual victim, never at an empty
    // point in the circle. It follows the hero if the player sidesteps.
    for(let i=0;i<souls.length;i++){
      const o=souls[i],dx=p.x-o.x,dz=p.z-o.z;
      const head=clamp(t/(.42+.06*(i%4)));
      if(head>=1)continue;
      const side=i%2?-1:1;
      let x=o.x,z=o.z,y=.94;
      for(let j=0;j<6;j++){
        const f=clamp(head-(5-j)*.043),a=Math.sin(f*Math.PI);
        const px=o.x+dx*f+a*side*dz*.22,pz=o.z+dz*f-a*side*dx*.22,py=.94+a*1.49;
        if(j)beam(x,y,z,px,py,pz,.038*j,j===5?gold:blood,.85);
        x=px;y=py;z=pz;
      }
      const pulse=Math.sin(Math.PI*head);
      beam(x,y-.23,z,x,y+.23,z,.26,blood,pulse);
      beam(x-.24,y,z,x+.24,y,z,.068,gold,pulse);
    }
  }

  function whirlwind(p,u,t,quiet){
    // Each cut starts on its actual impact tick. The last stroke leaves
    // a longer jade wake, while the preceding three are already fading.
    for(let i=0;i<4;i++){
      const age=t-.15*i,life=i===3?.43:.29;
      if(!quiet&&(age<0||age>=life))continue;
      const dir=i%2?-1:1,f=quiet?.44:age/life;
      const alpha=quiet?.43*clamp(1-t/.88):1-f*f;
      const a=u.angle+i*1.7+dir*f*2.2;
      const d=u.r*(i===3?1:.74+.09*i)*(.96+.04*Math.sin(Math.PI*f));
      const sweep=dir*(quiet?1.13:i===3?4.87:3.49);
      const y=i%2?.26:1.46,lift=dir*-1.18;
      ribbon(p.x,y,p.z,d*.61,d,a,sweep,lift,.48,pearl,alpha,quiet?7:low?17:29);
      if(!quiet)ribbon(p.x,y,p.z,d*.58,d*.954,a,sweep,lift,.119,white,.83*alpha,low?17:29);
      for(let j=0;j<4;j++){
        const b=a+sweep*(.42+j*.17),dx=Math.sin(b),dz=Math.cos(b);
        const r=d*(.72+j*.054);
        carve(p.x+dx*r,y+lift*(.42+j*.17),p.z+dz*r,b+dir*1.32,1.09,.095,.115,pearl,alpha*.91);
      }
    }
  }

  function lightning(a,b,width,life,tint,branches,alpha=.76,delay=0,span=0){
    const steps=low?7:11;
    const jagged=Math.min(1.55,.105*Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));
    let last=a;
    for(let k=1;k<=steps;k++){
      const f=k/steps;
      const next=k===steps?b:a.map((v,i)=>v+(b[i]-v)*f+(rng()-.5)*jagged);
      rays.push({last,next,width,life,tint,t:-delay-span*(k-1)/steps,alpha});
      if(branches&&k===Math.floor(steps*.44)){
        lightning(next,[next[0]+(rng()-.5)*4,next[1]-2,next[2]+(rng()-.5)*3],width*.46,life*.67,tint,false,alpha*.71);
      }
      last=next;
    }
  }

  function wash(x,z,r,tint,life=.48,start=.18,delay=0){
    if(waves.length>=water.capacity)waves.shift();
    waves.push({x,z,r,tint,life,start,t:-delay});
  }

  function trail(p,dt){
    const dx=p.x-lastX,dz=p.z-lastZ;
    lastX=p.x;lastZ=p.z;
    const moved=Math.hypot(dx,dz);
    if(!(moved>0&&moved<2.8)||!dt)return;
    const sideX=dz/moved,sideZ=-dx/moved;
    if(p.moving&&(pace+=moved)>(p.dodge?.54:1.43)){
      pace=0;foot=-foot;
      wash(p.x+sideX*.18*foot,p.z+sideZ*.18*foot,p.dodge?1.26:.92,p.dodge?ice:rain,.44);
    }
    if(!p.dodge||!p.departure)return;
    const alpha=p.dodge/.28;
    for(const side of [-1,1]){
      const x=sideX*side,z=sideZ*side;
      beam(p.departure.x+.2*x,.08,p.departure.z+.2*z,p.x+.56*x,.34,p.z+.56*z,.15,ice,alpha*.69);
      beam(p.x+z*side*1.7,.19,p.z-x*side*1.7,p.x+.4*x,.66,p.z+.4*z,.31,ice,alpha*.52);
    }
  }

  // Paired points bracket the hero's feet even among a crowd of armoured
  // soldiers. The nose of the mark follows the locked heading. A perfect
  // dodge turns it blue for exactly the duration of the counter window.
  function footing(p){
    const dx=Math.sin(p.angle),dz=Math.cos(p.angle);
    const tint=p.counter?ice:white,r=p.counter?.86:.71;
    for(const sign of [-1,1]){
      const x=p.x+dz*sign*r,z=p.z-dx*sign*r;
      const sx=x-dz*sign*.13,sz=z+dx*sign*.13;
      beam(x,.13,z,sx+dx*.32,.13,sz+dz*.32,.097,tint,.73);
      beam(x,.13,z,sx-dx*.32,.13,sz-dz*.32,.097,tint,.73);
      beam(p.x+dx*.99,.13,p.z+dz*.99,p.x+dx*.74+dz*sign*.18,.13,p.z+dz*.74-dx*sign*.18,.098,tint,.85);
    }
  }

  // Two rising forks over Kui's shoulders converge on the first strike.
  // Read his actual windup so interruptions and hit stop never drift.
  function chargeKui(k,quiet){
    const t=clamp(1-k.windup/k.windupMax),dx=Math.sin(k.angle),dz=Math.cos(k.angle);
    const lift=quiet?.5:t*t;
    const height=2.45+1.75*lift;
    const alpha=quiet?.45:.26+.59*lift;
    for(const sign of [-1,1]){
      const x=k.x+dx*.79,z=k.z+dz*.79;
      const u=dz*sign,v=-dx*sign;
      const reach=3.04-.63*lift;
      const ax=x+u*reach,az=z+v*reach;
      const tip=reach-.47;
      beam(x+u*2.45,1.12,z+v*2.45,ax,height-.84,az,.061,gold,alpha*.52);
      beam(ax,height-.84,az,x+u*tip,height-.58,z+v*tip,.124,fire,alpha);
      beam(x+u*tip,height-.58,z+v*tip,ax,height,az,.108,white,alpha);
      if(!quiet&&k.windup<urgent)
        beam(ax,height,az,x+u*1.4,height+.61,z+v*1.4,.088,gold,alpha);
    }
  }

  // Two or three broken lightning strokes radiate from a chained counter.
  // They are cosmetic and deliberately stop short of the outer damage ring.
  function chainMark(e){
    const count=Math.min(3,e.chain);
    for(let j=0;j<count;j++){
      const a=e.angle+TAU*j/count+.21,dx=Math.sin(a),dz=Math.cos(a);
      const point=(d,w)=>[e.x+dx*d+dz*w,.14,e.z+dz*d-dx*w];
      const path=[point(.93,0),point(2.26,-.45),point(2.01,.13),point(3.52,-.34)];
      for(let k=1;k<4;k++)rays.push({last:path[k-1],next:path[k],t:0,
        width:.155,life:.26+.04*j,tint:j===2?white:ice,alpha:.83});
    }
  }

  function shock(e){
    if(e.kind==='line'){
      // The moving chevrons resolve into a bright lance along their exact axis.
      const dx=e.length*Math.sin(e.angle),dz=e.length*Math.cos(e.angle);
      for(const side of [-1,0,1]){
        const x=e.x+Math.cos(e.angle)*side*e.r*.77,z=e.z-Math.sin(e.angle)*side*e.r*.77;
        rays.push({last:[x,.27,z],next:[x+dx,.105,z+dz],width:side?.1:.36,
          life:side?.19:.135,tint:side?fire:gold,t:0});
      }
      return;
    }
    const ring=e.kind==='ring';
    wash(e.x,e.z,e.r+1.1,fire,.34,ring?.93:.35);
  }

  // Contact points live on the near surface of the target. A short hot
  // centre gives way to an oblique glint, then fragments skim the surface.
  // Only landed hits reach this path. All three passes use the ray batch.
  function contactLight(e,x,y,z,tint,angle){
    const counter=e.riposte,heavy=e.combo===3;
    const force=counter?1.26:heavy?1:e.combo===2?.81:.68;
    const hand=e.combo===2?-1:1;
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const stroke=(u,v,h,w,life,color,alpha,offset=0)=>{
      // Local coordinates: lateral, along the attack, vertical.
      const right=dz*u+dx*v,front=-dx*u+dz*v;
      rays.push({last:[x-right*.64,y-h*.64,z-front*.64],next:[x+right,y+h,z+front],
        width:w,life,tint:color,alpha,t:-offset});
    };
    if(heavy&&!reduced){
      // A short reflection races along the tangent after the initial flash.
      for(const side of [-1,1]){
        const a=.38*side*force,b=1.44*side*force;
        rays.push({last:[x+dz*a,y+.08,z-dx*a],next:[x+dz*b-dx*.24,y+.38,z-dx*b-dz*.24],
          width:.104,life:.14,tint:counter?ice:tint,t:-.055,alpha:.83,glide:.84});
      }
    }
    if(!reduced)stroke(-hand*force*.71,-.25,.79*force,.114,heavy?.159:.101,counter?ice:tint,.93);
    stroke(.27*force,.12,.38*force,.245*force,.086,white,reduced?.45:1.14);
    stroke(hand*force,.06,.33*force,heavy?.178:.134,heavy?.177:.112,tint,.95);
  }

  function emit(e){
    if(disposed||e.x===undefined||e.z===undefined)return;
    // A targeted class stroke is followed by the confirmed hit. The
    // hit carries body radius and material, the stroke carries its source.
    // Never infer a new target, or attach an old stroke after a miss.
    const type=e.type;
    const path=orbit&&type==='hit'&&e.origin===orbit.origin&&e.id===orbit.id?orbit:null;
    orbit=undefined;
    if(type==='orbit'&&e.kind!=='pulse'){orbit=e;return}
    if(originEffect.emit(e)||signals.emit(e))return;
    let angle=e.angle??0;
    if(type==='revealShadow'){
      const tint=e.perfect?pearl:violet;
      wash(e.x,e.z,3.82,tint,.37,.13);
      const count=reduced?3:low?8:14;
      for(let j=0;j<count;j++){
        const a=TAU*j/count,dx=Math.cos(a),dz=Math.sin(a);
        rays.push({last:[e.x+dx,1.9,e.z+dz],next:[e.x+dx*2.75,1.7+rng()*1.91,e.z+dz*2.75],
          width:.155,life:.3,tint:j%2?tint:white,t:0,alpha:.87});
      }
      return;
    }
    // A chained hit follows its link in the same event list. Timing affects
    // the local accent only, never damage or the urgent enemy telegraph.
    const echoHit=type==='hit'&&e.lightning&&e.id!=null&&e.id===linkedId;
    let delay=echoHit?arrival:0;
    linkedId=undefined;
    if(type==='levelup'||type==='promotion'){
      const tier=type==='promotion'?(e.job>=3?35:15):levelMilestone(e);
      const tint=type==='promotion'?jobColor[e.job]:milestones[tier];
      rank={tier,tint:tint??gold,t:0,duration:tier?1.14:.58};
      return;
    }
    if(type==='ultimate'){
      if(!(e.job>=3&&e.job<=6&&e.r>0))return;
      art={job:e.job,x:e.x,z:e.z,angle,r:e.r,t:0};
      souls.length=0;
      return;
    }
    if(type==='hit'&&!e.origin&&e.ultimate===5&&souls.length<(low?5:9))
      souls.push({x:e.x,z:e.z});
    if(type==='surge'){
      if(e.echo)wash(e.x,e.z,e.r,violet,.29,.45);
      shock(e);return;
    }
    if(type==='impact'){
      if(e.combo===3)wash(e.x,e.z,e.riposte?3.1:2.32,e.riposte?[.12,.55,.85]:[.73,.34,.075],.31,.32);
      if(e.riposte&&e.chain>=2)chainMark(e);
      return;
    }
    if(type==='interrupt'){
      // The extinguished tell contracts into a short broken ember circle.
      wash(e.x,e.z,.42,fire,.24,3.7);
      return;
    }
    if(!['hit','chest','kill','skill','thunder','perfect','heal','hurt','dodge','win'].includes(type))return;
    const contact=type==='hit'&&!e.lightning;
    const heavy=contact&&e.combo===3;
    const surface=contact||path?(contacts[e.surface]??contacts.bronze):null;
    let offset=surface?(e.radius??.48)*.89:0;
    if(path){
      // A second arc arrives from the preceding target, not the hero.
      // For a centred sky strike keep the bolt vertical. When bodies
      // overlap, cap the offset so the visible shot never reverses.
      const dx=e.x-path.fromX,dz=e.z-path.fromZ;
      const d=Math.sqrt(dx*dx+dz*dz);
      if(d>.001)angle=Math.atan2(dx,dz);
      offset=Math.min(offset,.78*d);
    }
    const x=e.x-Math.sin(angle)*offset,z=e.z-Math.cos(angle)*offset;
    const y=surface?.y??.81;
    if(path)originEffect.connect(path,x,y,z);
    const reward=type==='chest'||type==='win';
    const magic=type==='skill'||type==='thunder';
    const hostile=type==='thunder'&&e.fromX==null;
    const tint=e.ultimate?jobColor[e.ultimate]:surface?.tint??(type==='heal'?jade:type==='hurt'||hostile?fire:magic||e.lightning||type==='dodge'?ice:gold);
    if(contact)contactLight(e,x,y,z,tint,angle);
    if(type==='perfect'&&!e.relay)wash(x,z,3.3,white,.5);
    if(type==='dodge')wash(x,z,1.6,ice,.32);
    if(type==='thunder'&&e.mirror&&!e.relay){
      const radius=e.r??2.3;
      wash(x,z,radius*1.17,pearl,.36,.18);
      wash(x,z,radius*.89,blood,.29,.16,.03);
      for(const side of [-1,1])rays.push({last:[x+side*.71,2.45,z-.47],
        next:[x-side*1.23,.103,z+.66],width:.251,life:.193,tint:side>0?white:blood,t:0,alpha:.86});
      return;
    }
    if(type==='thunder'&&e.ripple&&!e.relay){
      // An eruption from the water rather than a bolt from the sky.
      wash(x,z,e.r*1.28,e.echo?violet:ice,.46,.18);
      wash(x,z,e.r*.76,pearl,.34,.21,.05);
      const count=reduced?3:low?8:14;
      for(let j=0;j<count;j++){
        const a=TAU*j/count,dx=Math.cos(a)*e.r,dz=Math.sin(a)*e.r;
        rays.push({last:[x+dx*.15,.12,z+dz*.15],next:[x+dx*.62,1.24+rng()*1.24,z+dz*.62],
          width:.071+rng()*.1,life:.22,tint:j%2?pearl:ice,t:0,alpha:.73});
      }
      return;
    }
    if(type==='thunder'){
      if(e.silenced)wash(x,z,3.6,pearl,.43,.14);
      if(hostile){
        lightning([x,.15,z],[x+rng()*1.3,12,z],.19,.26,tint,!low);
      }else{
        const start=reduced?0:.019+Math.min(links++,4)*.021;
        const travel=reduced?0:.083;
        if(e.relay)wash(e.fromX,e.fromZ,3.3,pearl,.32,.68);
        lightning([e.fromX,e.relay?.19:.81,e.fromZ??z],[x,e.relay?1.74:1.04,z],
          e.relay?.215:.135,e.relay?.21:.157,e.relay?pearl:ice,false,.94,start,travel);
        delay=arrival=start+travel;
        linkedId=e.id;
        rays.push({last:[x-.19,.83,z],next:[x+.19,1.25,z],width:.24,life:.093,tint:ice,t:-arrival});
      }
      wash(x,z,(e.r??1.2)*1.23,hostile?tint:rain,.36,.18,delay);
    }
    if(type==='skill'){
      links=0;
      const count=low?4:6;
      wash(x,z,e.r*1.12,[.086,.54,.74],.46,.22);
      for(let i=0;i<count;i++){
        const a=TAU*i/count+rng()*.25,dx=Math.sin(a),dz=Math.cos(a);
        lightning([x+dx*.82,.49,z+dz*.82],[x+dx*e.r,.14,z+dz*e.r],.121,.182,ice,false,.61,0,reduced?0:.091);
      }
      lightning([x,8,z],[x,1.72,z],.185,.16,ice,!low,.72);
    }
    if((type==='skill'||reward||type==='perfect'||type==='heal')&&!e.echo&&!e.relay){
      const duration=reward?1.14:magic?.47:.57;
      seals.push({x,z,tint,t:0,duration,r:magic?e.r*.45:e.r??(reward?3.72:2.03),strength:magic?.42:reward?.85:.58});
    }
    const count=reward?48:magic?9:e.riposte?14:heavy?11:type==='kill'||e.lightning?4:type==='dodge'?6:8;
    for(let i=0;i<(low?count*.52:count);i++){
      const a=contact?angle+(i%2?1:-1)*(1.41+rng()*1.19):type==='hurt'?angle+(rng()-.5)*2.55:rng()*TAU;
      const v=(1.26+5.34*rng())*(magic?1.31:reward?.56:heavy?1.28:1)*(surface?.speed??1);
      sparks.push({x,y:reward?.85:type==='dodge'?.22:y,z,tint,t:-delay,gravity:surface?.gravity??15,
        vx:Math.sin(a)*v,vy:rng()*(reward?7.4:surface?.lift??4.1)+(reward?2.23:0),vz:Math.cos(a)*v,
        w:reward?.107:(surface?.width??.078)*(.7+rng()*.64),life:(.23+rng()*.26)*(reward?2.65:1)});
    }
    if(sparks.length>filaments.capacity*.6)sparks.splice(0,sparks.length-Math.floor(filaments.capacity*.6));
  }

  function update(s,dt,{title=false,inView,quiet=false,flash=0,flashColor=0,cover=0,finale=-1}={}){
    if(disposed)return;
    orbit=undefined;
    quiet||=reduced;
    warnings.count=marks.count=filaments.count=water.count=facets.count=0;
    root.visible=!title;
    pulse.visible=!title&&!quiet&&(flash>0||s.player.hp<s.player.maxHp*.3);
    if(pulse.visible){
      pulse.material.setColor(flash>0?flashColor:0xbd2409);
      pulse.material.opacity=flash>0?flash:.042+.026*Math.sin(time*5);
    }
    const settled=s.hunt&&s.victory&&!s.hazards.length&&(s.mode==='huntPick'||s.mode==='huntWin');
    // A retry may start on the very next frame. Park every transient
    // instance before leaving the old encounter, even while dt is zero.
    if(title||s.mode==='huntLoss'||s.mode==='trialLoss'||s.mode==='trialWin'||settled&&quiet&&finale<0){
      sparks.length=rays.length=seals.length=waves.length=0;
      souls.length=0;rank=art=imprint=null;
      lastX=lastZ=undefined;pace=0;
      return;
    }
    time+=dt;
    marks.material.shader.uniforms[0]=time;
    // Stable two-pass order: a new tell never obscures one about to land.
    links=0;linkedId=undefined;
    for(const h of s.hazards)if(h.t>urgent)telegraph(warnings,h);
    for(const h of s.hazards)if(h.t<=urgent)telegraph(warnings,h);
    showObjects(s,time,dt,marks,beam,inView);
    const p=s.player;
    if(s.phase&&s.chapter>=4)signals.draw(s,quiet);
    else if(s.phase&&s.hazards.length){
      const kui=s.enemies.find(e=>e.id==='kui');
      if(kui?.windup>0&&kui.windupMax>0&&kui.hp>0){
        if(s.chapter!==2&&s.chapter!==3)chargeKui(kui,quiet);
        else{
          const q=clamp(1-kui.windup/kui.windupMax);
          const size=1.35+2.24*q;
          pad(water,kui.x,kui.z,size,size,0,...(s.chapter===3?blood:ice),q);
          if(q>.22&&!quiet)pad(water,kui.x,kui.z,size*.73,size*.73,0,...pearl,q-.22);
        }
      }
    }
    if(p.hp&&p.relay&&p.counter){
      const {x,z,r}=p.relay;
      const inside=Math.hypot(x-p.x,z-p.z)<=r;
      pad(water,x,z,r,r,0,...(inside?pool:rain),2+clamp(p.counter/.75));
    }
    if(cover<=.01&&p.hp&&(s.hazards.length||p.attack||p.dodge||p.counter||p.skill||p.hit))footing(p);
    trail(s.player,dt);
    // Ground warnings and aim cues stay at full contrast. Fade secondary
    // light only, especially during the overlapping waves of the last phase.
    accent=s.hazards.length>=3?.39:s.hazards.length?.68:1;
    if(settled&&!quiet&&finale>=0)accent*=1-.79*clamp(finale*3);
    // A restored save can be between two strikes. Reconstruct only the
    // remaining motion, without replaying sounds, damage or reward events.
    const job=s.profile?.job;
    if(!s.profile?.origin&&!art&&p.hp&&finals[job]&&(p.ultimate>0||job===4&&p.invuln>.48))
      art={job,x:p.x,z:p.z,angle:p.angle,r:p.ultimate?finals[job].r:0,t:0};
    if(art){
      // Follow the simulation's stopped clock on impacts. A running four-cut
      // sequence never outruns its actor, even on a slow device.
      const warded=art.job===4&&p.invuln>0&&s.profile?.job===4;
      art.t=warded?2-p.invuln:p.ultimate>0?ULT_DURATION-p.ultimate:art.t+dt;
      const t=Math.max(0,art.t);
      if(!p.hp||t>=(art.job===4?2:.88)){
        art=null;souls.length=0;
      }else if(art.job===3)earthfall(art,t,quiet);
      else if(art.job===4)ward(p,art,t,quiet);
      else if(art.job===5)harvest(p,art,t,quiet);
      else whirlwind(p,art,t,quiet);
    }
    if(rank){
      rank.t+=dt;
      if(!p.hp||rank.t>=rank.duration)rank=null;
      else rise(p,rank.t,quiet);
    }
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];
      if((w.t+=dt)>=w.life){waves.splice(i,1);continue}
      if(w.t<0)continue;
      const t=w.t/w.life,r=w.r*(1-(1-w.start)*(1-t)**3);
      const a=w.tint===fire?1:accent;
      pad(water,w.x,w.z,r,r,0,w.tint[0]*a,w.tint[1]*a,w.tint[2]*a,t);
    }
    if(rays.length>filaments.capacity)rays.splice(0,rays.length-filaments.capacity);
    if(seals.length>marks.capacity)seals.splice(0,seals.length-marks.capacity);
    // Keep the latest bursts first, compact the tail once instead of
    // shifting an array on every expired spark or bolt segment.
    let skip=rays.length;
    for(let i=rays.length-1;i>=0;i--){
      const r=rays[i];
      if((r.t+=dt)>=r.life)continue;
      rays[--skip]=r;
      if(r.t<0||filaments.count>=filaments.capacity)continue;
      const t=r.t/r.life;
      const a=r.last,b=r.next;
      const glide=r.glide||0;
      const f=glide*t*t;
      const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;
      const alpha=(r.alpha??1)*(1-t);
      beam(x,y,z,b[0],b[1],b[2],r.width,r.tint,r.leaf?4+alpha:alpha*(glide?1:.79+.21*Math.cos(t*15)));
      if(!low&&!r.leaf)beam(x,y,z,b[0],b[1],b[2],r.width*3.2,r.tint,.115*alpha);
    }
    if(skip)rays.splice(0,skip);
    for(let i=seals.length-1;i>=0;i--){
      const o=seals[i];
      if((o.t+=dt)>=o.duration){seals.splice(i,1);continue;}
      const f=o.t/o.duration,r=o.r*(.19+.81*(1-(1-f)**4));
      pad(marks,o.x,o.z,r,r,f*.55,...o.tint,o.strength*(1-f*f)*accent);
    }
    // Hold the last hit's flecks in slow motion with the frozen pose. Even
    // the shortest contact spark lasts until the ribbons have folded away.
    const sparkDt=settled&&!quiet?dt*.27:dt;
    skip=sparks.length;
    for(let i=sparks.length-1;i>=0;i--){
      const o=sparks[i];
      if((o.t+=sparkDt)>=o.life)continue;
      sparks[--skip]=o;
      if(o.t<0)continue;
      o.vy-=sparkDt*o.gravity;
      o.x+=sparkDt*o.vx;o.y+=sparkDt*o.vy;o.z+=sparkDt*o.vz;
      if(o.y<.056){o.y=.056;o.vy=Math.abs(o.vy)*.31;o.vx*=.45;o.vz*=.45;}
      const tail=.037+.023*(1-o.t/o.life);
      beam(o.x,o.y,o.z,o.x-o.vx*tail,o.y-o.vy*tail,o.z-o.vz*tail,o.w,o.tint,1-(o.t/o.life)**2);
    }
    if(skip)sparks.splice(0,skip);
    accent=1;
    returnSeal(s,dt,finale,quiet);
  }
  return {emit,update,dispose(){if(!disposed){disposed=true;disposeSubtree3D(root);}}};
}
