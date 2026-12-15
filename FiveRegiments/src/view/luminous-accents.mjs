// Decorative, stylized energy layered over the existing display cues. No game state is read.
import {Mesh3D,createGeometry3D,createUnlitMaterial3D} from '@egret/engine/world3d';
import {decorativeEnergyEnvelope} from './presentation-envelope.mjs';

// The dark gemstone rim, saturated middle and pale core all occupy one draw. This
// remains legible both against a bright outdoor sky and in darker backgrounds.
function haloGeometry(){
  const positions=[], colors=[], indices=[], steps=24;
  // A narrow luminous ribbon reads more naturally than a solid torus. Keep
  // the existing mesh budget and concentrate brightness along its inner line.
  const rings=[[.57,.20],[.64,.60],[.70,1],[.76,.65],[.86,.20]];
  for(let i=0;i<=steps;i++){
    const a=i/steps*Math.PI*2, x=Math.sin(a), z=Math.cos(a);
    const detail=1+.045*Math.cos(a*6);
    for(const [r,k] of rings){
      positions.push(x*r*detail,0,z*r*detail);
      colors.push(k,k,k);
    }
    if(i)for(let j=0;j<rings.length-1;j++){
      const a=(i-1)*rings.length+j,b=a+rings.length;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

function flareGeometry(){
  const positions=[],colors=[],indices=[],steps=16;
  // Three fixed crossed planes make this little ornament visible from varied
  // cameras. It follows no animation skeleton and is not a target indicator.
  for(let plane=0;plane<3;plane++){
    const start=positions.length/3;
    positions.push(0,0,0);colors.push(1,1,1);
    for(let i=0;i<=steps;i++){
      const a=i/steps*Math.PI*2;
      const long=i%4===0?.97:i%2===0?.56:.22;
      for(const [r,k] of [[long*.45,.96],[long,.15]]){
        const x=Math.cos(a)*r,y=Math.sin(a)*r;
        positions.push(...(plane===0?[x,y,0]:plane===1?[0,y,x]:[x,0,y]));
        colors.push(k,k,k);
      }
      if(i){
        const b=start+1+2*(i-1);
        indices.push(start,b,b+2,b,b+1,b+2,b+1,b+3,b+2);
      }
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// A spark is a sliver with a bright ridge, dark edges and a small bend
// towards the viewer. Author several in a single local XY mesh. The event
// supplies the yaw and roll so the stroke stays on the contact plane.
function sparks(...strokes) {
  const positions=[], colors=[], indices=[];
  for (const [angle,from,to,width,bend=0,depth=0] of strokes) {
    const c=Math.cos(angle), s=Math.sin(angle), start=positions.length/3;
    for(let i=0;i<=4;i++){
      const u=i/4, k=u*(1-u)*4, x=from+(to-from)*u;
      for(const band of [-1,0,1]){
        const y=k*(bend+band*width);
        positions.push(x*c-y*s,x*s+y*c,depth*u-.08*k);
        const light=band===0 ? .43+.57*k : band===1 ? .21 : .05;
        colors.push(light,light,light);
      }
      if(i)for(let j=0;j<2;j++){
        const a=start+(i-1)*3+j;
        indices.push(a,a+3,a+1,a+1,a+3,a+4);
      }
    }
  }
  return createGeometry3D({positions,colors,indices});
}

function contacts(){
  const radial=(count,angle,from,to,thickness,bend,depth)=>
    Array.from({length:count},(_,i)=>[angle+Math.PI*2*i/count,from,to*(i%2?.76:1),thickness,bend,depth]);
  const blade=[0,-.49,1.1,.073,.008,-.04];
  return {
    // Unequal lengths leave a visual memory of the travel direction.
    cut:sparks(blade,[.12,.14,.89,.027,.04,-.18],[-.21,.05,.70,.037,-.021,.22],
      [2.91,.08,.51,.036,.023,-.18],[-1.39,-.23,.25,.034],[-.65,.16,.49,.023,.02,.14],
      // Very close passes need slivers on both sides of the body plane.
      // Keep the root fixed at the contact and let depth testing hide the far edge.
      [.06,-.25,1.17,.048,-.038,-.72],[-.04,-.15,.89,.037,.046,.58],
      [2.78,.21,.78,.026,.043,-.55],[-.36,.27,.82,.021,.038,-.54]),
    skim:sparks([.24,-.3,1,.035,.07,-.1],[.4,.33,.86,.024,-.04,-.14],[-.29,.1,.55,.043]),
    pierce:sparks(...radial(6,0,.04,.87,.044,.061,-.38),[0,-.30,.30,.071],[1.57,-.32,.32,.071]),
    flight:sparks(...radial(4,.5,.13,.75,.059,-.085,-.52),...radial(4,0,.04,.37,.048,.019,.16)),
    brace:sparks(...radial(6,.07,.05,.76,.081,.034,-.22),[.1,-.7,.78,.051]),
    turn:sparks([.23,-1.15,1.15,.052],[-.4,-.63,.62,.049],...radial(5,.5,.32,1,.051,.16,-.15)),
    shatter:sparks(...radial(7,.07,.28,1.14,.096,-.088,-.22),[.59,-.68,.75,.043],[-1.1,-.72,.63,.064])
  };
}

/**
 * A small fixed pool. Only transform/color/opacity change: no per-event
 * resource allocation, dynamic mesh upload, shadow pass or full-screen flash.
 */
export function createLuminousAccents(scene,{capacity,reducedMotion}){
  const geometries={halo:haloGeometry(),flare:flareGeometry(),...contacts()};
  const slots=Array.from({length:capacity},()=>{
    const material=createUnlitMaterial3D({vertexColors:true,blending:'normal',
      depthWrite:false,side:'double',fog:false,opacity:0});
    const mesh=new Mesh3D(geometries.halo,material);
    mesh.name='decorative-energy';
    mesh.castShadow=false;
    mesh.renderOrder=5;
    mesh.visible=false;
    scene.addChild(mesh);
    return {mesh,material,remaining:0,duration:0,size:1,opacity:0,shape:'halo',envelope:{}};
  });
  let emitted=0,peak=0;
  const activeCount=()=>slots.reduce((n,slot)=>n+(slot.mesh.visible?1:0),0);
  const clear=()=>{
    for(const slot of slots){
      slot.remaining=0;
      slot.mesh.visible=false;
    }
  };
  const pose=(slot,elapsed)=>{
    const value=decorativeEnergyEnvelope(elapsed,slot.duration,slot.shape,slot.envelope),scale=slot.size;
    if (slot.shape==='halo' || slot.shape==='flare') {
      slot.mesh.setScale(value.scaleX*scale,value.scaleY*scale,value.scaleZ*scale);
      slot.mesh.setRotation(value.pitch,value.yaw,value.roll);
    } else {
      const t=elapsed/slot.duration, stretch=scale*value.scale;
      const narrow=slot.shape==='cut'||slot.shape==='skim';
      const pinch=1-t*(narrow?.84:.19);
      slot.mesh.setScale(stretch,stretch*pinch,stretch);
      slot.mesh.setRotation(0,slot.yaw,slot.roll+(narrow ? 0 : .24*t));
    }
    slot.material.opacity=slot.opacity*value.opacity;
  };
  return {
    show(shape,at,tint,{size=.72,duration=.29,yaw=0,roll=0,opacity=shape==='halo'?.68:.84}={}){
      if(reducedMotion())return;
      const slot=slots.reduce((best,item)=>item.remaining<best.remaining?item:best);
      slot.remaining=duration;slot.duration=duration;slot.size=size;slot.opacity=opacity;slot.shape=shape;
      slot.yaw=yaw;slot.roll=roll;
      const {mesh,material}=slot;
      mesh.geometry=geometries[shape];
      mesh.setPosition(...at);
      for(let i=0;i<3;i++)material.color[i]=.38+.62*tint[i];
      pose(slot,0);
      mesh.visible=true;
      emitted++;
      peak=Math.max(peak,activeCount());
    },
    update(dt){
      if(reducedMotion()){clear();return;}
      for(const slot of slots){
        if(slot.remaining<=0)continue;
        slot.remaining=Math.max(0,slot.remaining-(Number.isFinite(dt)?Math.max(0,dt):0));
        if(slot.remaining<=1e-12)slot.remaining=0;
        slot.mesh.visible=slot.remaining>0;
        if(!slot.mesh.visible)continue;
        pose(slot,slot.duration-slot.remaining);
      }
    },
    clear,
    // No transforms, input or game data are exposed by this diagnostic.
    snapshot:()=>Object.freeze({capacity:slots.length,active:activeCount(),emitted,peak})
  };
}
