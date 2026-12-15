// Shared construction tools for the mountain realms. Every arena owns its
// incoming lanes. Mechanisms have small switchable batches, so changing a
// route can neither rebuild the map nor require a second draw of the floor.
import {Object3D} from '@egret/engine/world3d';
import {CORRIDOR,terrain,walkable} from '../sim/level.mjs';
import {Batch,random,TAU} from './batch.mjs';
import {createGallery} from './gallery.mjs';
import {shelf} from './shelves.mjs';
import {frontierLight} from './frontier-light.mjs';

export const brass=0xb47b42,coal=0x282332,flame=[2.06,.36,.031],ice=[.22,1.37,1.82];
export function halo(fx,x,y,z,r){
  fx.face([0,0,1],[[x-r,y-r,z+r*.79],[x+r,y-r,z+r*.79],[x+r,y+r,z-r*.79],[x-r,y+r,z-r*.79]]);
}
export function sheet(fx,mode,x,y,z,w,h,seed=0,angle=0){
  const dx=Math.cos(angle)*w*.5,dz=Math.sin(angle)*w*.5;
  fx.face([seed,1,mode],[[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz]]);
}
export function cliff(b,x,z,w,h,tone,rng,rise=0){
  const angle=rng()*TAU,lean=(rng()-.5)*w*.62;
  const profile=Array.from({length:9},()=>.73+.38*rng());
  let last;
  for(const t of [0,.44,.79,.94,1]){
    const rim=profile.map((width,k)=>{
      const a=angle+k*TAU/profile.length;
      const d=width*w*(1.-.47*t**4)*(.81+.26*rng());
      return [x+Math.cos(a)*d+lean*t,rise-2.4+(h+2.4)*(t+.047*rng()),z+Math.sin(a)*d];
    });
    if(last)b.band(tone,last,rim);
    last=rim;
  }
  b.face(tone,last.reverse(),null,[0,1,0]);
}
export function arch(b,x,z,y,r,tone,width,start=0,end=TAU){
  const pos=a=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
  const n=Math.ceil((end-start)*5.2);
  for(let j=0;j<n;j++)b.bar(tone,pos(start+(end-start)*j/n),pos(start+(end-start)*(j+1)/n),width);
}

function lane(ctx,a,c,pair){
  const {b,theme}=ctx;
  const d=Math.hypot(c.x-a.x,c.z-a.z),dx=(c.x-a.x)/d,dz=(c.z-a.z)/d,w=CORRIDOR;
  const start=Math.sqrt(a.r*a.r-w*w)-.035,end=d-Math.sqrt(c.r*c.r-w*w)+.035;
  const at=(u,v,y)=>[a.x+dx*u+dz*v,y,a.z+dz*u-dx*v];
  b.face(theme.path,[at(start,-w,-.048),at(end,-w,-.048),at(end,w,-.048),at(start,w,-.048)],
    [[9,start],[9,end],[11,end],[11,start]],[0,1,0]);
  // The old universal chain railing erased the distinction between
  // paths. Leave only the exposed cross-section beneath the lane.
  for(const v of [-w,w]){
    b.face(theme.base,[at(start,v,-.048),at(end,v,-.048),at(end,v,-.79),at(start,v,-.79)]);
    if(theme.chapter===8){
      b.bar(theme.trim,at(start,v,.021),at(end,v,.021),.16,.14);
      b.bar(theme.gem,at(start,v,-.21),at(end,v,-.21),.083);
    }
  }
  theme.lane?.(ctx,{pair,start,end,at,dx,dz});
}

function chamber(root,m,i,low,theme,map,all){
  const node=root.addChild(new Object3D()),room=map.rooms[i],{x,z,r}=room;
  node.name=room.id;
  const b=new Batch(4096),fx=new Batch(),rng=random(1931*i+theme.chapter*8971);
  const at=(a,d,y)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d];
  const uv=a=>[4+Math.cos(a),Math.sin(a)];
  function conditional(when,draw,name){
    const solid=new Batch(),air=new Batch();
    draw(solid,air);
    const structure=solid.mesh(node,m.stone,name,!low),glow=air.mesh(node,m.air,name+' light');
    if(structure)structure.when=when;
    if(glow)glow.when=when;
  }
  const open=(X,Z,size)=>!walkable(X,Z,-size,theme)&&
    (!theme.after||!walkable(X,Z,-size,theme.after));
  const ctx={i,b,fx,rng,low,theme,room,conditional,open};
  const n=r>9?56:40;
  shelf(b,theme.chapter,i,n,r,at,open);
  for(let k=0;k<n;k++){
    const a=k*TAU/n,c=(k+1)*TAU/n;
    b.face(i===5||i===3?theme.dais:theme.floor,[[x,-.018,z],at(c,r,-.018),at(a,r,-.018)],
      [[4,0],uv(c),uv(a)],[0,1,0]);
  }
  for(const pair of all)if(pair[1]===i){
    const a=map.rooms[pair[0]];
    if(theme.dynamic===pair){
      conditional(theme.active,(b,fx)=>lane({...ctx,b,fx},a,room,pair),'Ice crossing');
    }else lane(ctx,a,room,pair);
  }
  theme.scenery(ctx);
  // Through gaps in the cliffs, the horizon changes with the realm.
  // One distant veil inside the existing air mesh. On the normal
  // overhead view it leaves the view frustum before fragment shading.
  if(i===5)sheet(fx,8,x,-1.21,z-r-7.1,73,24);

  for(let k=0;k<(low?16:37);k++){
    const [X,Y,Z]=at(rng()*TAU,r*Math.sqrt(rng()),.21+.36*rng()),w=.017+.032*rng();
    fx.face([rng(),rng(),0],[[X-w,Y-w,Z+w],[X+w,Y-w,Z+w],[X+w,Y+w,Z-w],[X-w,Y+w,Z-w]]);
  }
  // Grazing shafts sit at the stone lip. Leave the duel axis clear,
  // especially where a skill also uses a diagonal strip of light.
  if(theme.chapter!==5&&theme.chapter!==7&&theme.chapter!==10){
    const stagger=i%2===0?-1:1,U=x+stagger*r*.68,Z=z-r*.34,W=r*.33;
    fx.face([rng(),.62,2],[[U-W,0,Z],[U+W,0,Z],[U+W*.54+3,11,Z-8],[U-W*.54+3,11,Z-8]]);
  }
  b.mesh(node,m.stone,theme.name+' court',!low);
  fx.mesh(node,m.air,theme.name+' air');
  return node;
}

export function frontier(theme){
  const map=terrain(theme),all=map.blocked?[...map.links,map.blocked]:map.links;
  if(map.blocked)theme.after={chapter:theme.chapter,drained:true};
  const layout={...theme,rooms:map.rooms,light:()=>frontierLight(theme.chapter),
    chamber:(root,m,i,low)=>chamber(root,m,i,low,theme,map,all)};
  return (scene,options={})=>createGallery(scene,options,layout);
}
