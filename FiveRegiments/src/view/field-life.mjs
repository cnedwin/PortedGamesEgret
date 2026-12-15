// One local, unlit batch for distant silk and birds. Everything follows the
// field clock. No gameplay RNG, terrain posts, extra textures or shadow pass.
import { Mesh3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';

const tau=2*Math.PI;
const silks={
  county:[0xb73823,0x8e2824,0xf4ac5d], snow:[0x76384a,0x463959,0xe8a679],
  palace:[0xb02228,0x6a1e2b,0xf7ad45], pass:[0x204748,0x14303a,0xe0b978],
  depot:[0xc33122,0x7d2422,0xffb039], citadel:[0x43355c,0x28193b,0xffaf64]
};

// Pole bases sit inside the parapet, between buildings or outside the court.
// Irregular groups allow the actual gatehouses and the horizon to read through.
function battlements(name,flag){
  for(const side of [-1,1]){
    const line=(xs,z,base,scale)=>xs.forEach((x,i)=>flag(side*x,z,base,scale*(i?.77:1)));
    switch(name){
      case 'county':
        line([13.5,17.3],-27,4.26,1.04);
        line([21.7],-21.7,4.35,1.28);
        break;
      case 'snow':
        line([7.61,17.86,21.1],-29,4.5,1.13);
        line([6.3,9.5],24,0,1.51);
        break;
      case 'pass':
        line([7.86,18.85],-23,3.72,1.09);
        line([9.5,13],27,0,1.52);
        break;
      case 'depot':
        line([10.9,16.9],-26.4,0,1.48);
        break;
      case 'citadel':
        line([12.1,17.15],-25.84,0,1.58);
        line([9.25,12.68],26,0,1.59);
        break;
    }
  }
  if(name==='county'||name==='palace'||name==='depot'){
    const radius={county:31,palace:27,depot:28}[name];
    const base={county:4.4,palace:5.87,depot:0}[name];
    for(let j=-5;j<=5;j++){
      if(j===0)continue;
      const a=tau*j/16;
      flag(radius*Math.sin(a),radius*Math.cos(a),base,(base?1:1.66)*(j%3?.91:1.25));
    }
  }
}

export function fieldLife(root,name,quality,owned){
  const indices=[],positions=[],colors=[],flags=[],birds=[];
  let seed=1179;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const low=quality==='low';
  const vertex=(x,y,z,tint,k=1)=>{
    positions.push(x,y,z);
    for(const s of [16,8,0])colors.push((((tint>>s)&255)/255)**2.2*k);
    return positions.length/3-1;
  };
  const quad=(a,b,c,d)=>indices.push(a,b,c,c,d,a);
  const steps=low?6:11;
  const rows=low?[0,.16,.5,.84,1]:[0,.065,.12,.38,.5,.62,.88,.935,1];
  battlements(name,(x,z,base,size)=>{
    const [lit,dark,trim]=silks[name],ink=rnd()<.35?dark:lit;
    const y=base+size*(4.16+.82*rnd()),length=Math.sqrt(size)*(2.15+rnd()*1.03);
    const phase=.4*x+.14*z+rnd()*1.6;
    for(let side=0;side<2;side++){
      const dx=side?0:.047*size,dz=side?.047*size:0;
      const a=vertex(x-dx,base,z-dz,0x49342d);
      vertex(x+dx,base,z+dz,0x473228);
      vertex(x+dx,y+.18,z+dz,0x91644a);
      vertex(x-dx,y+.18,z-dz,0x683a2c);
      vertex(x-dx*2,y+.14,z-dz*2,trim);
      vertex(x+dx*2,y+.14,z+dz*2,trim);
      vertex(x,y+.46*size,z,0xffffbe);
      quad(a,a+1,a+2,a+3);
      indices.push(a+4,a+5,a+6);
    }
    for(let i=0;i<=steps;i++){
      const u=i/steps,first=positions.length;
      flags.push({first,x,z,y,u,phase,size,length});
      const shade=.73+.32*Math.cos(u*12+phase);
      for(let j=0;j<rows.length;j++){
        const t=rows[j];
        const border=j===1||j===rows.length-2;
        const gold=border||(!low&&i===0);
        const k=vertex(x,y,z,gold?trim:t===0||t===1?dark:ink,shade*(1.16-.38*t));
        if(i&&j)quad(k-rows.length-1,k-1,k,k-rows.length);
      }
    }
  });

  const grove=name==='bamboo'||name==='peach';
  const birdsPerFlock=grove?6:4;
  for(let flock=0;flock<(low?2:4);flock++){
    const heading=flock*tau/4+(grove?-.37:.48)+rnd()*.24;
    const radius=grove?19.5+3*rnd():41+4*rnd();
    const altitude=grove?6.4+1.8*rnd():11+2*rnd();
    for(let j=0;j<birdsPerFlock;j++){
      const first=positions.length;
      const start=heading+.049*j+rnd()*.032;
      const size=(grove?.41:.71)*(.72+.54*rnd());
      const ink=grove?0x40382e:0x343342;
      for(let wing=0;wing<2;wing++){
        const k=vertex(0,0,0,ink);
        vertex(0,0,0,ink,.78);
        vertex(0,0,0,ink,1.24);
        vertex(0,0,0,ink,1.06);
        vertex(0,0,0,ink,.86);
        quad(k,k+1,k+2,k+3);
        indices.push(k+1,k+2,k+4);
      }
      birds.push({first,start,size,radius:radius+1.45*rnd(),altitude:altitude+j*.28+rnd()*.87,
        rate:(grove?.23:.132)*(.87+.15*rnd()),phase:tau*rnd()});
    }
  }

  function pose(out,t){
    const wind=2.88*t+.48*Math.sin(t*.84);
    for(const {first,x,z,y,u,phase,size,length} of flags){
      const a=phase+u*7.4-wind,bend=Math.sin(a)*u;
      const lift=.19*bend-u*(.49-.21*Math.sin(.7*t+phase));
      const hoist=1.09-.28*u-.23*u*Math.sin(phase),sway=.79+.18*Math.sin(phase+t),fork=u**4*.28;
      for(let j=0,k=first;j<rows.length;j++,k+=3){
        const v=rows[j],hem=1-Math.abs(2*v-1);
        // The longer outer hems sweep around a fork. Their motion lags the
        // upper edge and the sewn hoist remains on the pole.
        out[k]=x+length*(u-fork*hem)+size*.13*bend*v;
        out[k+1]=y+size*(lift-v*hoist+.043*Math.cos(a+v)*u);
        out[k+2]=z+size*u*(sway+.34*Math.sin(a-.93*v));
      }
    }
    for(const {first,start,size,radius,altitude,rate,phase} of birds){
      const a=start+t*rate,c=Math.cos(a),s=Math.sin(a);
      const x=radius*s,z=-radius*c,y=altitude+.57*Math.sin(phase+t*.85);
      const beat=Math.sin(phase+11.7*t)*Math.max(.16,Math.cos(phase+.95*t));
      let k=first;
      const feather=(f,l,dy)=>{
        const forward=.45*f+.89*l,span=.45*l-.89*f;
        out[k++]=x+size*(forward*c+span*s);
        out[k++]=y+dy*size;
        out[k++]=z+size*(forward*s-span*c);
      };
      for(const sign of [-1,1]){
        feather(.28,0,0);
        feather(.18,.52*sign,.26+.28*beat);
        feather(-.14,.46*sign,.21+.28*beat);
        feather(-.36,0,-.06);
        feather(-.28,sign,.09+.8*beat);
      }
    }
  }
  pose(positions,0);
  const geometry=createGeometry3D({positions,colors,indices});
  const stream=geometry.getAttribute('position');
  stream.dynamic=true;
  const material=createUnlitMaterial3D({vertexColors:true,side:'double'});
  const mesh=new Mesh3D(geometry,material);
  mesh.name='field-life';
  mesh.castShadow=mesh.receiveShadow=false;
  mesh.frustumCulled=false;
  root.addChild(mesh);
  owned.push(material,geometry);
  let time=0,last=0;
  return function advance(dt,still){
    if(still)return;
    time+=dt;
    if(time-last<1/(low?18:30)-1e-6)return;
    last=time;
    pose(stream.data,time);
    stream.touch();
  };
}
