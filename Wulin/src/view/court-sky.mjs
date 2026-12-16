// Only the court uses this layer. Every instance fades at its edge and is
// depth tested against the real roofs. No full-screen pass or framebuffer.
import { InstancedMesh3D, createGeometry3D, createUnlitMaterial3D, quatFromEuler } from '@egret/engine/world3d';
import { scatter } from './shapes.mjs';

const north=new Set(['kunlun','huashan','quanzhen']);
const river=new Set(['caobang','emei','yaowang','tangmen']);
export function skyAt(id,day,preview=0){
  if(preview)return ['local','mist','rain','after','snow','clear'][preview];
  const cycle=(Math.floor(day/3)+id.length)%9;
  if(id==='kunlun')return cycle===2?'clear':'snow';
  if(north.has(id)&&day%360>=270)return cycle<6?'snow':'mist';
  if(id==='mingjiao')return 'clear';
  if(cycle===0||river.has(id)&&cycle===2)return 'rain';
  if(cycle===1||river.has(id)&&cycle===3)return 'after';
  if(id==='wudang'||id==='emei'||id==='tangmen')return 'mist';
  return 'clear';
}
const tau=2*Math.PI;
function softDisc(rings,segments=12){
  const positions=[],colors=[],indices=[];
  for(const [r,a] of rings){
    const base=positions.length/3;
    for(let j=0;j<segments;j++){
      const t=tau*j/segments;
      positions.push(r*Math.cos(t),r*Math.sin(t),0);
      colors.push(1,1,1,a);
      const p=base+j,q=base+(j+1)%segments;
      if(base)indices.push(p-segments,q,p,p-segments,q-segments,q);
    }
  }
  return createGeometry3D({positions,colors,indices});
}
const bloom=softDisc([[0,1],[.23,.61],[.63,.17],[1,0]]);
const mote=softDisc([[0,1],[1,0]],6);
const splash=softDisc([[.67,0],[.84,1],[1,0]],9);
const flat=quatFromEuler(new Float32Array(4),Math.PI*.5,0,0);
function layer(root,geometry,count){
  const material=createUnlitMaterial3D({color:0xffffff,vertexColors:true,side:'double',alphaMode:'blend',depthWrite:false});
  const inst=new InstancedMesh3D(geometry,material,count,4);
  inst.pickable=inst.castShadow=inst.receiveShadow=inst.visible=false;
  root.addChild(inst);
  return inst;
}

export function courtSky(scene,low){
  const rand=scatter(821);
  const haze=layer(scene,bloom,18),max=low?164:340;
  const air=layer(scene,mote,max),drops=layer(scene,splash,low?16:36);
  const field=Array.from({length:max},()=>[rand(),rand(),rand(),rand()]);
  const spin=new Float32Array(4),bank=new Float32Array(4);
  let last=-10,lastMode;
  return (clock,mode,light,orbit,still=false)=>{
    const t=still?0:clock;
    const [tx,,tz]=orbit.target??[0,0,0];
    const rain=mode==='rain',snow=mode==='snow',fog=mode==='mist',wet=rain||mode==='after';
    const night=light.night;
    const shafts=!night&&!rain&&light.low>.08;
    const glow=night&&!rain&&!snow;
    const span=Math.max(9,Math.min(42,(orbit.distance??36)*1.43));
    let n=0;
    const wash=(pos,q,w,h,r,g,b,a)=>{
      haze.setTransformAt(n,pos,q,[w,h,1]);
      haze.setColorAt(n++,r,g,b,a);
    };
    quatFromEuler(bank,0,orbit.yaw,0);
    const m=night?[.1,.16,.32]:light.haze;
    const fogOpacity=fog ? .48:rain ? .34:snow ? .31:.15;
    for(let i=0;i<6;i++){
      // Float above the lower slopes and keep the door and faces clear.
      wash([(i%3-1)*37+Math.sin(.11*t+i)*7,3.7+2.3*Math.sin(i*3.5+t*.14),-44-i*2],
        bank,34+8*(i%2),fog?9.6:6,...m,fogOpacity);
    }
    if(shafts){
      const lean=-Math.atan2(light.travels[0],light.travels[1]);
      quatFromEuler(spin,0,orbit.yaw,lean);
      for(let i=0;i<4;i++)wash([(i%2?1:-1)*(10+i*1.24),6.6,-16.8+i*.55],
        spin,i%2?1.5:3.2,18,1.35,.89,.48,.125*light.low*(1+Math.sin(t*.5+i)*.28));
    }
    if(wet){
      // Narrow broken patches on the paving, below the actors' contact shade.
      for(let i=0;i<8;i++){
        const sign=i%2?1:-1;
        wash([sign*(1.9-.26*Math.sin(i*2)),.105,-14.7+i*4.31],flat,.64,1.37,
          night ? .95:.52,night ? .39:.69,night ? .13:.76,night ? .34:.28);
      }
    }
    haze.count=n;haze.visible=true;
    air.visible=rain||snow||glow;
    drops.visible=rain;
    if(!air.visible||mode===lastMode&&Math.abs(t-last)<(low ? .033:.014))return;
    last=t;lastMode=mode;
    const count=glow?(low?21:40):snow?Math.floor(max*.64):max;
    air.count=count;
    quatFromEuler(spin,0,orbit.yaw,rain ? .18:0);
    for(let i=0;i<count;i++){
      const [u,v,w,k]=field[i];
      const f=(w+t*(rain?1.04:.108))%1;
      const x=tx+(u-.5)*span + (glow?Math.sin(t*.68+i):f*1.22);
      const z=tz+(v-.39)*span;
      const y=glow ? .8+2.63*w+.62*Math.sin(t*k+i):.13+13*(1-f);
      const r=glow ? .114:rain ? .021:.064;
      air.setTransformAt(i,[x,y,z],spin,[r,r*(rain?19:1),1]);
      if(glow)air.setColorAt(i,2.6,1.97,.54,.6+.4*Math.sin(i+t*1.8));
      else air.setColorAt(i,.73,.87,1.05,(rain ? .44:.88)*(night ? .62:1)*Math.min(1,(1-f)*12));
    }
    if(rain)for(let i=0;i<drops.count;i++){
      const [u,v,w]=field[i],f=(w+t*1.84)%1;
      drops.setTransformAt(i,[(u-.5)*4.8,.109,v*28-15],flat,.04+f*.23);
      drops.setColorAt(i,.62,.79,.84,(1-f)*.41);
    }
  };
}
