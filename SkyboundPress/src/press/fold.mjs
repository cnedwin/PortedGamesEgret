// A folded concertina is eight full-width leaves. Matching pitches in each
// pair keep its far edge on the plane even while the sheet is rising.
import { quatFromEuler, createSphereGeometry3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { folio, shard, trailEdge } from './die.mjs';
import { randomFrom } from './cuts.mjs';

const gold=[2.6,.78,.08], milk=[1.7,1.46,.75], cinnabar=[1.05,.105,.024];
export function makeFolds(batch,place,board,reduced,capacity,chapter) {
  const leaves=batch('Accordion',folio(),board,capacity*8);
  const chips=batch('Jump leaves',shard(),createUnlitMaterial3D({vertexColors:true,side:'double'}),32,true);
  const light=batch('Edge glint',trailEdge(),createUnlitMaterial3D({vertexColors:true,side:'double'}),4,true);
  const q=[0,0,0,1];
  const rng=randomFrom(64243);
  const dew=chapter===0?batch('Morning dew',createSphereGeometry3D({radius:1,widthSegments:12,heightSegments:7}),
    createStandardMaterial3D({
      color:0xa5cddb,opacity:.39,side:'front',alphaMode:'blend',depthWrite:false,
      roughness:.094,metallic:.29,environmentIntensity:2.1
    }),160):null;
  const drops=Array.from({length:24},(_,i)=>({
    side:i%2?1:-1, radius:.014+rng()**2*.061, from:rng()-.5, speed:.06+rng()*.034
  }));
  let wasTitle=false, opening=1, delay=0;
  function start(state,dt){
    if(state.mode==='title'){opening=0;delay=0;wasTitle=true;}
    if(state.mode==='play' && wasTitle) {
      delay+=dt;
      if((state.stamp??0)>.47 || delay>.18 || reduced) {
        opening+=dt*2.42;
        if(opening>=1)wasTitle=false;
      }
    }
    if(state.z< -3.5) { opening=1;wasTitle=false; }
  }
  function visible(t) {
    const fold= t.kind==='bridge'?t.open:t.row===1?opening:1;
    if(fold==null||fold>=.995)return true;
    const length=t.d/8;
    let z=t.z+t.d*.5;
    for(let j=0;j<4;j++) {
      const wave=Math.min(1,Math.max(0,fold*1.75-j*.25));
      const pitch=Math.acos(.113+.887*wave);
      const depth=length*Math.cos(pitch),h=length*Math.sin(pitch);
      const y=t.y+h*.5-(t.row===1?.99*(1-fold)**3:0);
      for(let k=0;k<2;k++) {
        quatFromEuler(q,k?-pitch:pitch,0,0);
        place(leaves,t.x,y,z-.5*depth,t.w/4,1,length,undefined,q);
        z-=depth;
      }
    }
    return false;
  }
  function wet(t,time,layout) {
    if(!dew || ['wind','bridge','mountain'].includes(t.kind))return;
    for(let i=0;i<drops.length;i++){
      const drop=drops[i], r=drop.radius;
      const k=((drop.from+1+time*drop.speed+t.id*.728)%1)-.5;
      const slide=k*k*k*3+k*.15;
      const x=drop.side*t.w*((layout?.482:.452)+.005*Math.cos(k*12+i));
      const z=t.d*slide*.86;
      place(dew,t.x+x,t.y-.061,t.z+z,r,r*.68,r*1.3);
      if(i%7===0)place(dew,t.x+x+.022,t.y-.063,t.z+z-r*1.92,r*.46,r*.34,r*.49);
    }
  }
  function signal(state,time) {
    const {tiles,standing}=state;
    const id=standing>=0?standing:tiles.findIndex(t=>state.z>t.z && t.visible)-1;
    if(id<0||id+1>=tiles.length || state.mode==='fall')return;
    const from=tiles[id],next=tiles[id+1];
    if(next.row===from.row)return;
    const first=from.row===1;
    if(!next.visible || !next.active || opening<.995)return;
    const glow=Math.cos(time*5.1)*.37;
    const cue=(tile)=>{
      if(tile.kind==='bridge'||tile.kind==='wind')return;
      place(light,tile.x,tile.y-.206,tile.z+tile.d*.503,tile.w*.338,2.09+glow,1,[2.6+glow,1.46+glow,.43]);
    };
    cue(next);
    if(tiles[id+2]?.row===next.row)cue(tiles[id+2]);
    if(!first||reduced)return;
    // Lifted by the updraught on both sides of the first jump. Keep the
    // centre clear so the player can read the gap and the landing letter.
    const a=from.z-from.d*.5+.52,b=next.z+next.d*.5-.54;
    for(let i=0;i<12;i++) {
      const t=(time*.96+i/12)%1,side=i%2?1:-1, arc=Math.sin(Math.PI*t);
      const x=(from.x+side*from.w*.312)*(1-t)+(next.x+side*next.w*.326)*t;
      const y=from.y*(1-t)+next.y*t+arc*(.65+.06*Math.sin(i))+.1;
      const w=.089*arc;
      quatFromEuler(q,t*5+i,side*.33,t*4);
      place(chips,x,y,a*(1-t)+b*t,w,w,w*1.84,i%3===0?cinnabar:i%3===1?gold:milk,q);
    }
  }
  return {visible,start,signal,wet};
}
