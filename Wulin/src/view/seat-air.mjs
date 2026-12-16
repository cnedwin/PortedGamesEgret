// One translucent batch for the windward side of the mountain. Stretch a
// small feathered noise map along an air current, waterfall or breeze.
import { InstancedMesh3D, createGeometry3D,createUnlitMaterial3D,quatFromEuler } from '@egret/engine/world3d';
import { cloudBrush } from './seat-natural.mjs';
import { rgb,scatter } from './shapes.mjs';
const plane=createGeometry3D({positions:[-1,-1,0,1,-1,0,1,1,0,-1,1,0],
  uvs:[0,0,1,0,1,1,0,1],indices:[0,1,2,0,2,3]});
const clamp=x=>Math.min(1,Math.max(0,x));
const tau=2*Math.PI;
export function mountainAir(node,id,low) {
  if(!id)return;
  const wisps=[], random=scatter(841);
  const tint={kunlun:0xdaeeff,mingjiao:0xffb779,tangmen:0xccbfda,emei:0xf9f5e1,gaibang:0xffdfb4}[id]??0xd7f4fa;
  const colour=rgb(tint), neutral=rgb(0xe8fbff);
  const banks=id==='wudang'||id==='kunlun'||id==='tangmen'||id==='huashan';
  // Two depths, with gaps in front of the falls and the ropeway.
  for(let k=0;k<(banks?2:1);k++){
    const count=low?11:17;
    for(let i=0;i<count;i++){
      const x=90*((i+random()*.75)/count-.5), z=-44-k*8+random()*3;
      const y=(id==='caobang'?1.1:2.3)+k*1.85+random()*(banks?3.3:2)+1.7*Math.sin(.19*x+2*k);
      const alpha=id==='caobang' ? .12 : banks ? .34 : .22;
      wisps.push({x,y,z,w:90/count*(.93+random()*.89),h:1.61+random()*2.6,alpha,phase:random()*tau,colour});
    }
  }
  if(id==='emei'){
    for(const [x,z,h,r] of [[-31,-51,13.8,2.9],[-28.6,-51.4,13.6,.82],[10,-51.6,13.5,1.65]]){
      for(let i=0;i<(low?9:14);i++){
        wisps.push({x:x+r*(random()-.5)*.86,z:z+.49,w:.042+random()*.19,h:1.5+1.52*random(),
          alpha:.79,rate:.32+random()*.24,phase:random(),colour:neutral,fall:h});
      }
      for(let i=0;i<5;i++)wisps.push({x:x+2.67*(random()-.5),y:1.65+random()*2,z:z+2.2,w:r*1.32,h:2.1,
        alpha:.82,phase:random()*tau,colour:neutral,spray:true});
    }
  }
  if(id==='caobang'){
    for(let i=0;i<(low?81:124);i++){
      wisps.push({x:random()*118-59,z:-47-26*random(),w:.7+random()*1.84,h:.08+random()*.17,
        alpha:.8,phase:random()*tau,colour:neutral,glint:true});
    }
  }
  const material=createUnlitMaterial3D({map:cloudBrush(),alphaMode:'blend',depthWrite:false,side:'double',fog:false});
  const mesh=new InstancedMesh3D(plane,material,wisps.length,4);
  mesh.castShadow=mesh.receiveShadow=mesh.pickable=false;
  node.addChild(mesh);
  const q=new Float32Array(4),pos=[0,0,0],size=[1,1,1];
  let previous=-1,previousHour;
  return (time,hour)=>{
    const frame=Math.floor(time*(low?24:32));
    if(previous===frame && previousHour===hour)return;
    if(previous===frame&&Math.abs(previousHour-hour)<.07)return;
    previous=frame;
    previousHour=hour;
    const day=clamp((Math.min(hour-5,20.2-hour))/1.9);
    const dusk=clamp(1-Math.abs(hour-17.95)*.55);
    for(let i=0;i<wisps.length;i++) {
      const a=wisps[i],p=a.phase+time*.17;
      let alpha=a.alpha,tilt=.19,spin=0;
      pos[0]=a.x;pos[1]=a.y;pos[2]=a.z;
      size[0]=a.w;size[1]=a.h;
      if(a.fall){
        const t=(time*a.rate+a.phase)%1;
        pos[0]+=.14*Math.sin(t*9);
        pos[1]=a.fall*(1-t);
        pos[2]+=1.4*t*t-4*Math.exp(-18*t);
        spin=.029*Math.sin(i*1.13+t*7);
        tilt=-.16;
        alpha*=Math.sin(t*Math.PI);
      }else if(a.glint){
        tilt=Math.PI/2;
        pos[0]+=.66*Math.sin(p);
        pos[1]=.36;
        alpha*=.52+.48*Math.sin(a.phase+time*2);
      }else if(a.spray){
        const t=(a.phase+time*.31)%1;
        pos[0]+=Math.sin(2*p)*.76;
        pos[1]+=2.6*t;
        alpha*=Math.sin(t*Math.PI);
      }else{
        pos[0]+=5.3*Math.sin(p);
        pos[1]+=.51*Math.sin(1.47*p);
        alpha*=.8+.2*Math.sin(p*1.33);
        spin=.165*Math.cos(p);
      }
      const c=a.colour;
      mesh.setTransformAt(i,pos,quatFromEuler(q,tilt,0,spin),size);
      mesh.setColorAt(i,c[0]*(.041+day*.62+dusk*.13),c[1]*(.085+day*.73-dusk*.10),c[2]*(.186+day*.74-dusk*.26),alpha);
    }
  };
}
