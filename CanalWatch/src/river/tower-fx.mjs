// One normal-blended batch keeps the silhouettes legible over sunlit stone.
// The existing additive lights provide the bloom, never the opaque core.
import { TOWERS } from '../sim/data.mjs';
import { towerSocket } from './towers.mjs';

const GLINT=0, FLAME=2, STONE=4, TRAIL=6, RIPPLE=8, ARC=10;
const pearl=[.78,1,.92], jade=[.06,.94,.75], gold=[1,.64,.12], amber=[1,.29,.026];
const red=[1,.048,.009], violet=[.54,.32,1], plum=[.14,.063,.23], foam=[.57,.95,1];
const clay=[.76,.46,.2], smoke=[.31,.28,.27], dust=[.81,.65,.47];
const half=Math.SQRT1_2;
const period=1.55;

// b = shape (even) + linear blue. The fragment hook unpacks before sRGB conversion.
// This leaves opacity, transforms and depth intact and needs no extra attribute.
export const brushShader=`
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  float shape=2.*floor(color.b*.5);
  color.b-=shape;
  vec2 v=uv*2.-1.;
  float a;
  if(shape<1.) {
    float d=abs(v.x)+abs(v.y);
    a=1.-smoothstep(.47,1.,d);
    color.rgb=mix(color.rgb,vec3(1.),.8*(1.-smoothstep(.1,.44,d)));
  } else if(shape<3.) {
    float f=uv.x;
    float w=(.21+.79*f)*sqrt(max(0.,1.-v.x*v.x));
    float d=abs(v.y-.17*sin(f*6.28));
    a=1.-smoothstep(w*.62,w+.02,d);
    color.rgb=mix(color.rgb,vec3(1.,.81,.16),smoothstep(.05,.51,w-d)*(.38+.62*f));
  } else if(shape<5.) {
    vec2 u=abs(v);
    float d=max(max(u.x,u.y),.69*(u.x+u.y));
    a=1.-smoothstep(.88,1.,d);
    float bevel=step(.52,u.y+.36*u.x)+.4*step(.6,u.x);
    color.rgb*=.42+bevel*(.57+v.y*.54-v.x*.2);
    color.rgb+=vec3(.45,.32,.61)*smoothstep(.69,.96,d);
  } else if(shape<7.) {
    a=1.-smoothstep(.38,1.,abs(v.y));
    color.rgb+=vec3(.2)*(1.-smoothstep(.08,.31,abs(v.y)));
  } else {
    // A large wave uses eight narrow strips, rather than shading a whole disc.
    vec2 q=shape<9.?v*1.25:vec2(v.x*.3826834,.962+v.y*.15);
    float d=length(q)-1.;
    float edge=max(.012,.72*fwidth(d));
    a=1.-smoothstep(edge*.31,edge*1.91,abs(d));
    if(shape<9.) a*=.75+.25*q.y;
    else a*=.55+.45*uv.x;
  }
  return vec4(color.rgb,color.a*a);
}`;

export function createTowerFx(brush,mist,glow,ways) {
  let world, time, water, reduced, cs, sn;
  function patch(kind,x,y,z,ax,ay,az,bx,by,bz,color,alpha) {
    brush.add(x,y,z,ax,ay,az,bx,by,bz,color[0],color[1],color[2]+kind,alpha);
  }
  function light(x,y,z,size,color,alpha) {
    glow(x,y,z,size,color[0],color[1],color[2],alpha);
  }
  function cloud(x,y,z,size,color,alpha) {
    mist.add(x,y,z,size*cs,0,-size*sn,-size*half*sn,size*half,-size*half*cs,
      color[0],color[1],color[2],alpha);
  }
  // All billboards rotate in the lens basis, including on the portrait camera.
  function mark(kind,x,y,z,angle,length,width,color,alpha) {
    const c=Math.cos(angle),s=Math.sin(angle),up=s*half,side=c*half;
    patch(kind,x,y,z,length*(c*cs-up*sn),length*up,length*(-c*sn-up*cs),
      width*(-s*cs-side*sn),width*side,width*(s*sn-side*cs),color,alpha);
  }
  // The long axis follows a world-space chord. Turn just its transverse axis
  // towards the lens, even when the chord is almost head-on.
  function ribbon(x,y,z,dx,dy,dz,width,color,alpha) {
    const u=dx*cs-dz*sn,v=(dy-dx*sn-dz*cs)*half;
    const scale=width/Math.max(.1,Math.sqrt(u*u+v*v));
    patch(TRAIL,x+dx*.5,y+dy*.5,z+dz*.5,dx,dy,dz,
      (-v*cs-u*half*sn)*scale,u*half*scale,(v*sn-u*half*cs)*scale,color,alpha);
  }
  function ring(x,y,z,r,color,alpha) {
    if(alpha<.01)return;
    if(r<40) {
      patch(RIPPLE,x,y,z,2.5*r,0,0,0,0,2.5*r,color,alpha);
    } else {
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25,c=Math.cos(a)*r,s=Math.sin(a)*r;
        patch(ARC,x+.962*c,y,z+.962*s,-.765367*s,0,.765367*c,.3*c,0,.3*s,color,alpha);
      }
    }
  }
  function star(x,y,z,angle,size,color,alpha) {
    mark(GLINT,x,y,z,angle,size,4.1,color,alpha);
    mark(GLINT,x,y,z,angle+Math.PI*.5,size*.67,3.4,pearl,alpha);
    light(x,y,z,size*.92,color,alpha*.65);
  }

  function shot(q) {
    const rock=q.type==='blast', fire=q.type==='fire', lv=q.level;
    const {height,reach}=towerSocket(q.tower,lv);
    const a=Math.atan2(q.y-q.y0,q.x-q.x0);
    const ox=q.x0+Math.cos(a)*reach, oz=q.y0+Math.sin(a)*reach;
    const dx=q.x-ox,dz=q.y-oz;
    const f=q.t/q.flight, end=rock?1:10;
    const lift=rock?204+lv*18:fire?76:14;
    const x=ox+dx*f, y=height+(end-height)*f+lift*f*(1-f), z=oz+dz*f;
    const size=1+lv*.13;
    // Sample the same curve backwards in time. The lob holds a longer wake
    // than the dart. Very short flights never draw a trail behind the tower.
    if(!reduced) {
      const count=rock?10:fire?7:3;
      const span=Math.min(f,(rock?.41:fire?.14:.084)/q.flight);
      let px=x,py=y,pz=z;
      for(let j=1;j<=count;j++){
        const t=j/count,k=f-span*t;
        const u=ox+dx*k,v=height+(end-height)*k+lift*k*(1-k),w=oz+dz*k;
        const hue=rock?violet:fire?(j<=2?amber:red):jade;
        ribbon(u,v,w,px-u,py-v,pz-w,(rock?5:fire?8:4.5)*size*(1.13-t),hue,.91-.74*t);
        if(rock && j%3===0) cloud(u,v,w,7+t*9,plum,.44*(1-t));
        if(fire && j%2===0) {
          const side=Math.sin(j*9+q.id+time*19)*4;
          mark(FLAME,u+side,v+4+t*7,w,1.36,10,4,red,.95-t*.82);
        }
        px=u; py=v; pz=w;
      }
    }
    const d=(end-height+lift*(1-2*f)-dx*sn-dz*cs)*half;
    const angle=Math.atan2(d,dx*cs-dz*sn);
    if(rock) {
      const r=11.5*size;
      light(x,y,z,r*2.5,violet,.34);
      mark(STONE,x,y,z,reduced?.5:q.t*6,r,r*.94,plum,1);
    } else if(fire) {
      light(x,y,z,33*size,amber,.85);
      mark(FLAME,x,y,z,angle,21*size,14*size,red,1);
      mark(GLINT,x,y,z,angle,13,6,gold,1);
    } else {
      light(x,y,z,19*size,jade,.63);
      mark(GLINT,x,y,z,angle,26*size,4.8*size,pearl,1);
    }
  }

  // Keep only display data. A sale, upgrade or retarget must not change the
  // direction or tier of a hit which was already in flight.
  const bursts=Array.from({length:36},()=>({until:0}));
  let cursor=0, now;
  const launches=new WeakMap();
  function event(e) {
    if(e.type==='shot') {
      const t=world.towers[e.from];
      if(t) launches.set(t,now);
      return;
    }
    if(e.type!=='hit' && e.type!=='kill' && e.type!=='loss')return;
    const b=bursts[cursor++%bursts.length];
    b.kind=e.tower??e.type;
    b.x=e.x; b.z=e.y; b.lv=e.level??0; b.radius=e.splash;
    const origin=world.plots?.[e.from];
    b.dx=origin?e.x-origin[0]:0;
    b.dz=origin?e.y-origin[1]:0;
    b.wet=ways.water.nearest(e.x,e.y).distance<45;
    const c=world.campaign;
    b.flood=false;
    if(!b.wet && c?.floodLeft>0) {
      const s=ways.road.nearest(e.x,e.y).s;
      b.flood=s>=c.flood[0] && s<=c.flood[1];
    }
    b.duration=b.kind==='trebuchet'?.59:b.kind==='fire'?.49:.28;
    b.until=now+b.duration;
  }
  function impact(b) {
    const {kind,x,z,lv}=b;
    const wet=b.wet||b.flood,y=b.wet?water+.5:1.1;
    const a=(b.until-now)/b.duration, f=1-a, size=1+lv*.14;
    if(reduced) {
      if(kind==='trebuchet')ring(x,y,z,b.radius,violet,.52*a);
      else light(x,y+10,z,22*size,kind==='crossbow'?jade:amber,a*.53);
      return;
    }
    if(kind==='trebuchet') {
      const r=b.radius*(1-.88*a*a);
      light(x,y+7,z,61*size,violet,.85*a*a);
      ring(x,y,z,r,wet?foam:clay,.91*a);
      ring(x,y+.4,z,r*.78,violet,.88*a*a);
      for(let i=0;i<9+lv*2;i++) {
        const phi=i*2.4+x,c=Math.cos(phi),s=Math.sin(phi);
        const spread=.5+.5*Math.sin(3.77*i+z);
        const d=r*(.21+.7*spread);
        const u=x+c*d,v=z+s*d,h=y+(wet?104:84)*f*a*(.51+i%4*.29);
        const edge=r*(.72+.24*spread);
        cloud(x+c*edge,y+2+6*f,z+s*edge,14+f*25,wet?foam:dust,.74*a);
        if(wet) {
          const tilt=Math.atan2((1-2*f)*2-(c*sn+s*cs),c*cs-s*sn);
          mark(GLINT,u,h,v,tilt,9+9*a,4,foam,.92*a);
          cloud(u,h-3,v,8,foam,.7*a);
        } else {
          const chip=3+i%4*1.7;
          mark(STONE,u,h,v,phi+f*5,chip,chip*(.49+.48*spread),i%3?plum:clay,Math.min(1,2*a));
          if(i%2===0)cloud(u,y+f*6,v,14+12*f,clay,.57*a);
        }
      }
    } else if(kind==='fire') {
      light(x,y+12,z,46*size,red,.78*a);
      for(let j=0;j<6+lv;j++) {
        const phi=j*6.283/(6+lv)+f*.8,c=Math.cos(phi),s=Math.sin(phi);
        const r=size*(4+12*f),h=y+8+f*(j%2?27:15);
        mark(FLAME,x+c*r,h,z+s*r,1.57-c,7+12*a,9*a+2,red,a);
        mark(GLINT,x+c*r*1.36,h+f*11,z+s*r*1.36,1.45+c,6,3,gold,a);
      }
    } else if(kind==='crossbow') {
      const angle=Math.atan2((-24-b.dx*sn-b.dz*cs)*half,b.dx*cs-b.dz*sn);
      star(x,y+12,z,angle,(38-18*f)*size,jade,a);
      for(let j=0;j<3+lv;j++){
        const p=angle+(j%2?-1:1)*(.43+.2*j),r=5+f*(16+j*2);
        const u=Math.cos(p)*r,v=Math.sin(p)*r*half;
        mark(GLINT,x+u*cs-v*sn,y+12+v,z-u*sn-v*cs,p,11,2.9,jade,a);
      }
    } else {
      // Sinking and bounty cues sit below the actual impact, without adding
      // a second bright flash when a killing blow has already lit the deck.
      ring(x,y,z,7+17*f,wet?foam:gold,.68*a);
      cloud(x,y+6+8*f,z,18+8*f,wet?foam:dust,.51*a);
    }
  }

  function blaze(x,y,z,seed) {
    light(x,y+5,z,28,red,.69);
    for(let j=0;j<(reduced?1:3);j++) {
      const f=reduced?.28:(seed*.17+j/3+time*1.45)%1;
      const c=Math.sin(f*5+j*2.1);
      mark(FLAME,x+3*c,y+f*14,z,1.61+c*.38,19-10*f,9-3*f,red,1-f*.72);
      if(!reduced) {
        cloud(x+f*6,y+10+f*18,z,9+f*6,smoke,.37*(1-f));
        mark(GLINT,x+5*c,y+10+f*19,z,1.42,4,2.6,gold,1-f);
      }
    }
  }

  // A gong has no shot event. Ring on first contact, then once per beat only
  // while a raider is slowed. Multiple simultaneous beats share one sound.
  const bells=new WeakMap();
  function gong(t) {
    const {x,y:z,level}=t,h=towerSocket('gong',level).height;
    const {range}=TOWERS.gong.levels[level];
    let live=false;
    for(const r of world.raiders) {
      if(r.slow>0 && (r.x-x)**2+(r.y-z)**2<=range*range){live=true;break;}
    }
    let beat=bells.get(t);
    const strike=live && (beat===undefined || now-beat>=period);
    if(!live) bells.delete(t);
    else if(strike) { beat=now; bells.set(t,now); }
    if(!live)return false;
    if(reduced) {light(x,h,z,25,gold,.49);return strike;}
    const f=(now-beat)/period, pulse=Math.max(0,1-f*4);
    light(x,h,z,45+level*5,gold,pulse*.78);
    if(pulse>0)star(x,h+4,z,.42,24+level*4,gold,pulse*.78);
    for(let j=0;j<2+level;j++){
      const age=f*1.4-j*.12;
      if(age<0 || age>1)continue;
      const r=14+(range-14)*age;
      const y=1.35+(h-1.35)*(1-age)**4;
      ring(x,y,z,r,j%2?gold:jade,(1-age*age)*(.94-.08*j));
      if(j===0)for(let i=0;i<6;i++) {
        const a=i*Math.PI/3+f*.73;
        mark(GLINT,x+r*Math.cos(a),y,z+r*Math.sin(a),.67,12,4,gold,1-age*age);
      }
    }
    return strike;
  }
  function support(t,h) {
    // Match hasteAt's strongest-only rule. A glint travels to each supported
    // tower, never to a second gong. No extra hits or beams between enemies.
    let source;
    for(const g of world.towers) {
      if(g?.kind!=='gong'||(source && source.level>=g.level))continue;
      const reach=TOWERS.gong.levels[g.level].aura;
      if((g.x-t.x)**2+(g.y-t.y)**2<=reach*reach)source=g;
    }
    if(!source)return;
    const start=bells.get(source);
    if(reduced || start===undefined) {
      ring(t.x,1.1,t.y,21,gold,.44);
      return;
    }
    const f=Math.min(1,(now-start)/.83);
    if(f<1){
      const u=1-f, x=source.x*u+t.x*f,z=source.y*u+t.y*f;
      const y=towerSocket('gong',source.level).height*u+h*f+61*u*f;
      star(x,y,z,.9,16,gold,.93);
      const dx=source.x-t.x,dz=source.y-t.y;
      ribbon(x,y,z,dx*.12,-5*u,dz*.12,3.5,gold,.6);
    }
    ring(t.x,1.1,t.y,21,gold,.4+.47*f);
  }
  let hasGong;
  function tower(t) {
    const {kind,x,y:z,angle,level}=t;
    if(kind==='gong')return;
    const {height:h,reach}=towerSocket(kind,level);
    if(hasGong)support(t,h);
    if(kind==='fire') {
      light(x,h,z,43,red,.68);
      const flicker=reduced?0:Math.sin(time*9+x);
      mark(FLAME,x,h+3,z,1.57+.19*flicker,13+level*2+2*flicker,8,red,.97);
    }
    const start=launches.get(t);
    if(reduced||start===undefined||now-start>.23)return;
    const f=(now-start)/.23,a=1-f, u=x+reach*Math.cos(angle),v=z+reach*Math.sin(angle);
    if(kind==='crossbow') {
      star(u,h,v,.27,24+level*5,jade,a);
    } else if(kind==='trebuchet') {
      cloud(u,h+f*13,v,14+22*f,violet,.63*a);
      ring(u,h+f*13,v,6+f*12,violet,.87*a);
    } else {
      for(let j=-1;j<=1;j++){
        mark(FLAME,x+j*f*9,h+8+f*14,z,1.57-j*.59,18+level*4,9,red,a);
      }
    }
  }
  function begin(w,t,c,s,height,events,quiet,onGong) {
    if(world!==w) {
      world=w;
      for(const b of bursts)b.until=0;
    }
    if(!world)return;
    time=t; now=world.time??t; cs=c; sn=s; water=height; reduced=quiet;
    for(const e of events)event(e);
    for(const q of world.shots)shot(q);
    for(const b of bursts)if(b.until>now)impact(b);
    let strike=false;
    hasGong=false;
    for(const t of world.towers)if(t?.kind==='gong'){
      hasGong=true;
      if(gong(t))strike=true;
    }
    if(hasGong)for(const r of world.raiders)if(r.slow>0){
      const wet=r.way==='water';
      ring(r.x,wet?water+.55:1.3,r.y,wet?18:11,jade,.79);
    }
    if(strike)onGong?.();
  }
  return {begin,blaze,tower,launchTime:t=>launches.get(t)};
}
