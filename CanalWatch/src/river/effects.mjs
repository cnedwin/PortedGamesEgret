import { createUnlitMaterial3D, createCustomShader3D, createQuadGeometry3D, InstancedMesh3D } from '@egret/engine/world3d';
import { random } from './workshop.mjs';
import { brushShader, createTowerFx } from './tower-fx.mjs';

// One shared quad per particle family. The three basis vectors in each instance
// are the patch axes and normal. No per-particle scene nodes, sorts or allocations.
function stamps(scene, capacity, blend, order, name, glsl, glslVertex) {
  const ink=createUnlitMaterial3D({alphaMode:'blend',blending:blend,side:'double'});
  ink.shader=createCustomShader3D({key:name,glsl,glslVertex});
  const group=new InstancedMesh3D(createQuadGeometry3D(),ink,capacity,4);
  group.name=name;
  group.frustumCulled=false;
  group.castShadow=false;
  group.receiveShadow=false;
  group.renderOrder=order;
  group.setColorAt(0,1,1,1,1);
  scene.addChild(group);
  const m=group.instanceMatrices, c=group.instanceColors, u=ink.shader.uniforms;
  let count=0;
  function add(x,y,z,ax,ay,az,bx,by,bz,r,g,b,alpha) {
    if(count>=capacity||alpha<.002)return;
    const i=count*16, j=count*4;
    m[i]=ax; m[i+1]=ay; m[i+2]=az;
    m[i+4]=bx; m[i+5]=by; m[i+6]=bz;
    m[i+8]=ay*bz-az*by; m[i+9]=az*bx-ax*bz; m[i+10]=ax*by-ay*bx;
    m[i+12]=x; m[i+13]=y; m[i+14]=z;
    c[j]=r; c[j+1]=g; c[j+2]=b; c[j+3]=alpha;
    count++;
  }
  function finish() {
    group.visible=count>0;
    group.count=count; group.instanceVersion++; count=0;
  }
  return {add,finish,u,group};
}
const soft=`
vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv){
  vec2 v=uv*2.-1.;
  float a=max(0.,1.-dot(v,v));
  return vec4(color.rgb,color.a*a*a);
}`;
const halo=`
vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv){
  vec2 v=uv*2.-1.;
  float r=dot(v,v);
  float a=max(0.,1.-r);
  return vec4(color.rgb,color.a*a*a/(1.+10.*r));
}`;
// A lamp casts a long, broken trail towards the observer. Its fragments share
// the water plane's depth, so stone quays and the hull itself occlude the trail.
const shimmer=`
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x;
  vec2 v=uv*2.-1.;
  float f=v.y*27.+p.x*.13+p.z*.07;
  float w=sin(f*1.8-t*3.)*.15+sin(f*.83+t*2.)*.22;
  v.x+=w;
  float r=dot(v,v);
  float line=sin(f*1.43-t*3.1+sin(f*.43+t+v.x*1.1))*sin(f*1.06+t*1.8+v.x*1.3);
  float a=max(0.,1.-r);
  return vec4(color.rgb,color.a*a*a*(.078+.74*smoothstep(.02,.65,line)));
}`;
const rain=`
vec3 customVertex(vec3 p, vec3 local, vec3 normal, vec2 uv, vec4 color){
  float f=fract(uCustom[0].x*1.64+color.r);
  p.y+=190.-210.*f;
  p.x+=f*42.;
  return p;
}`;
const drops=`
vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
  return vec4(.53,.76,.94,color.a*(1.-uv.y)*uCustom[0].y);
}`;

export function createEffects(scene,district,low) {
  const shade=stamps(scene,470,'normal',-3,'QuayShade',soft);
  const mist=stamps(scene,low?680:1130,'normal',1,'RiverSpray',soft);
  const light=stamps(scene,1200,'additive',2,'Lamplight',halo);
  const streak=stamps(scene,118,'additive',0,'LanternReflections',shimmer);
  const rainCount=low?1250:2400;
  const storm=stamps(scene,rainCount,'normal',3,'Rain',drops,rain);
  const rand=random(1119);
  for(let i=0;i<rainCount;i++) {
    const length=5+rand()*14;
    storm.add(rand()*1490-300,0,rand()*1120-220,.95,0,.94,-length*.29,length,0,rand(),.3,.4,.21+.26*rand());
  }
  storm.finish();
  let time,cs,sn,night;
  function darken(x,y,z,w,d,strength=.5) {
    shade.add(x,y,z,w,0,0,0,0,d,.025,.021,.018,strength);
  }
  for(const [x,z,w,d] of district.contacts) darken(x,.55,z,w,d,.43);
  shade.finish();

  function glow(x,y,z,size,r,g,b,a) {
    light.add(x,y,z,size*cs,0,-size*sn,-size*.707*sn,size*.707,-size*.707*cs,r,g,b,a);
  }
  function reflection(x,height,z,reach,width,alpha) {
    const d=reach*.72;
    streak.add(x+d*sn,height+.26,z+d*cs,width*cs,0,-width*sn,reach*2*sn,0,reach*2*cs,
      1,.34,.041,alpha);
  }
  function navigation(x,y,z,angle,len) {
    const X=x+Math.cos(angle)*len,Z=z+Math.sin(angle)*len;
    glow(X,y+8,Z,17,1,.32,.036,night*.92);
    reflection(X,y,Z,15,13,night*.88);
  }
  function smoke(x,y,z,size,a) {
    mist.add(x,y,z,size*cs,0,-size*sn,-size*.84*sn,size*.84,-size*.84*cs,.77,.81,.85,a);
  }
  function wake(x,y,z,angle,width,length,seed,stopped) {
    const c=Math.cos(angle), s=Math.sin(angle);
    const t=stopped?0:time;
    for(let i=0;i<2;i++) {
      const side=i?1:-1;
      const a=angle-side*.29,ca=Math.cos(a),sa=Math.sin(a);
      for(let j=0;j<(stopped?4:9);j++) {
        const f=(j/9+seed*.17+t*.73)%1;
        const aft=length*(.69-2.5*f), beam=width*(.73+.96*f)+Math.sin(j*5+seed)*1.18;
        mist.add(x+aft*c-beam*side*s,y+.2,z+aft*s+beam*side*c,ca*7,0,sa*7,-sa*2.9,0,ca*2.9,
          .73,.95,.94,(stopped?.12:.82)*(1-f));
      }
    }
  }
  const brush=stamps(scene,1024,'normal',2,'TowerBrush',brushShader);
  const combat=createTowerFx(brush,mist,glow,district.ways);
  function begin(t,angle,world,height,dt,events,reduced,onGong) {
    time=t; cs=Math.cos(angle); sn=Math.sin(angle);
    const data=world?.campaign;
    night=data?.light==='night'?1:data?.light==='dusk'?.57:.11;
    const wet=data?.weather==='storm'?1:data?.weather==='rain'?.7:0;
    storm.group.visible=wet>0 && !reduced;
    storm.u[0]=time; storm.u[1]=wet; streak.u[0]=time;
    for(const p of district.lamps) {
      const [x,y,z]=p, a=(.92+.08*Math.sin(4.8*time+x))*night;
      glow(x,y+1,z,28,1,.25,.021,a*.64);
      light.add(x,.76,z+4,59,0,0,0,0,55,1,.26,.036,a*.22);
      if(p[3]){
        reflection(x,height,z,Math.max(14,y),18,a*1.12);
        glow(x,y,z,53,1,.23,.023,.33*a);
      }
    }
    for(const [x,y,z] of district.smoke) {
      for(let i=0;i<5;i++) {
        const f=(time*.31+i*.2+z*.017+100)%1;
        smoke(x+f*f*18,y+f*34,z,7+f*23,.29*(1-f));
      }
    }
    if(world) {
      if(!reduced) {
        for(let i=0;i<world.gates.length;i++) if(world.gates[i].shutLeft>0) {
          const a=district.gates[i],cs=Math.cos(a.angle),sn=Math.sin(a.angle);
          for(let j=0;j<17;j++) {
            const d=j*3.4-27, f=(j*.37+t*2.3)%1;
            const x=a.x-(4+f*6)*cs-d*sn,z=a.y-(4+f*6)*sn+d*cs;
            smoke(x,height+f*4,z,3.8+f*6,.73*(1-f));
          }
        }
        if(data?.floodLeft>0) {
          const end=data.canal.at(-1);
          for(let j=0;j<23;j++) {
            const f=(t*1.73+j*.34)%1;
            smoke(end[0]+Math.cos(j)*17*f,2+f*4,end[1]+Math.sin(j)*21*f,6+f*8,.57*(1-f));
          }
        }
      }
    }
    combat.begin(world,t,cs,sn,height,events,reduced,onGong);
  }
  function finish() {mist.finish();light.finish();streak.finish();brush.finish();}
  return {begin,glow,wake,blaze:combat.blaze,tower:combat.tower,launchTime:combat.launchTime,navigation,finish};
}
