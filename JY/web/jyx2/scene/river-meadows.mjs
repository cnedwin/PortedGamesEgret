import { mounts } from './river-mounts.mjs';

// Conservative swept radius at full bend. Wind is applied in world space,
// so keep a fixed allowance even for a plant scaled down beside a path.
const radius = {};
for (const key of ['brush','flowers-yellow']) {
  const [x,,z,u,,v] = mounts[key];
  radius[key] = Math.hypot(Math.max(-x,u),Math.max(-z,v));
}
export function safePlantSize(world, data, key, x, z, scale) {
  const { width, height, routes, biomes } = data;
  const { building, buildx, buildy } = world.layers;
  const col = Math.round(x), row = Math.round(z);
  let clearance = 1.5;
  for (let v = row-1; v <= row+1; ++v) for (let u = col-1; u <= col+1; ++u) {
    const i = v*width+u;
    if (u>=0 && u<width && v>=0 && v<height && !routes[i] && !biomes[4*i]
      && !biomes[4*i+1] && !biomes[4*i+3] && !building[i] && !buildx[i] && !buildy[i]) continue;
    const dx = Math.max(0,Math.abs(x-u)-.5), dz = Math.max(0,Math.abs(z-v)-.5);
    clearance = Math.min(clearance,Math.hypot(dx,dz));
  }
  return Math.max(0,Math.min(scale,(clearance-.079)/radius[key]));
}

// Detail only. Place every clump from a tile-local seed, so a returning
// strip gets exactly the same plants even if the neighbours arrived first.
function drift(x,z) {
  let k=Math.imul(x+247,0x41c64e6d)^Math.imul(z+67,0x27d4eb2d);
  k=Math.imul(k^(k>>>16),0x7feb352d);
  return ((k^(k>>>15))>>>0)/4294967296;
}

export function dressRoads(placements,world,data,left,top,right,bottom) {
  const {width,height,biomes,routes,heightAt}=data;
  const {building,buildx,buildy}=world.layers;
  const empty=i=>!routes[i]&&!biomes[i*4]&&!biomes[i*4+1]&&!biomes[i*4+3]
    &&!building[i]&&!buildx[i]&&!buildy[i];
  for(let z=Math.max(1,top);z<Math.min(height-1,bottom);z++){
    for(let x=Math.max(1,left);x<Math.min(width-1,right);x++){
      const i=z*width+x;
      if(!empty(i))continue;
      const margin=routes[i-1]||routes[i+1]||routes[i-width]||routes[i+width];
      const seed=drift(x,z);
      const swathe=.40*Math.sin(.43*x+.65*z)+.25*Math.sin(.69*x-.073*z)+.35*Math.cos(.19*x+.12*z);
      if(seed>(margin ? .53:.082+.21*Math.max(0,swathe)))continue;
      const angle=drift(z+5,x)*6.283185;
      const tufts=margin?2:3;
      const bloom=swathe>.35&&seed<.084;
      for(let n=0;n<tufts;n++){
        const a=angle+2.4*n, radius=n===0 ? .07:.28+.10*seed;
        const u=x+radius*Math.cos(a),v=z+radius*Math.sin(a);
        const key=bloom&&n===1?'flowers-yellow':'brush';
        const size=safePlantSize(world,data,key,u,v,(margin ? .69:.91)+.54*drift(x+n+4,z+3));
        if(size<.46)continue;
        if(!placements.has(key))placements.set(key,[]);
        placements.get(key).push({x:u,y:v,floor:heightAt(u,v)-.018,angle:a,
          size,
          color:swathe>.13?0xffdd95:margin?0xd4c48a:0xa9cfac});
      }
    }
  }
}
