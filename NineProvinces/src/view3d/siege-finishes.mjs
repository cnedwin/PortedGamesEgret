import {embroidery} from './siege-drapery.mjs';
// Four padded material strips: weathered oak, oxidised iron, stitched hide
// and vegetable-dyed cloth. Generated once on the first visible equipment.
// The world and the battle use the same UV convention at both detail levels.
import { Texture3D } from '@egret/engine/world3d';

export function siegeFinishes() {
  const n=256, albedo=new Uint8ClampedArray(n*n*4), surface=new Uint8ClampedArray(n*n*4);
  let seed=0x1742;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5);
  const sin=Math.sin;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+n*y), row=y>>6, v=Math.max(0,Math.min(55,(y&63)-4));
    const edge=Math.min(v,55-v), grain=noise(), u=x*(Math.PI/128);
    const stain=sin(u*4+v*.17)+sin(u*7-v*.11)+sin(u*2+v*.36);
    let a, warm=0, metal=1, rough=226;
    if(row===0){
      const knot=Math.hypot((x-97)*.47,v-24);
      const arc=v+sin(u+v*.12)*1.7+sin(u*3+v*.37)*.58+7*Math.exp(-knot*.088);
      const fibre=sin(arc*2.8+sin(arc*.84)+.5*sin(u*6));
      a=162+grain*64+stain*11+sin(arc*.94)*23+fibre*32;
      if(fibre<-.81&&sin(u*3.0+v*.2)>.04)a*=.51;
      if(knot<3)a*=.45;
      warm=stain*5;
      if(edge<2)a*=.48;
      else if(edge<4)a+=38;
    }else if(row===1){
      const wear=edge<3||grain>.48;
      const rust=stain+grain>1.29;
      const stud=(x%64-32)**2+(v-27)**2;
      a=wear?241+grain*52:116+grain*92+stain*20;
      warm=rust?45:0;
      metal=rust?61:223;rough=wear?98:164+grain*67;
      if(stud<70){a=stud>35?46:v<27?245:128;warm=18;}
    }else{
      a=168+grain*74+sin(u*13+sin(v*.23))*12+stain*19;
      if(row===3)a+=sin(v*2)*14+sin(x*2)*12;
      if(edge<2)a*=.3;
      else if(edge<7)a=(x%12<7&&edge>3)?229:a*.68;
      if(v<16)a*=.62+.023*v;
      warm=grain*19;rough=206+grain*48;
    }
    if(row===3&&x<162)albedo.set(embroidery(x,v,grain,a),i);
    else {albedo[i]=a+warm;albedo[i+1]=a;albedo[i+2]=a-warm;}
    surface[i]=255;surface[i+1]=rough;surface[i+2]=metal;
    surface[i+3]=albedo[i+3]=255;
  }
  const tile=data=>new Texture3D({width:n,height:n,data:new Uint8Array(data.buffer)},
    {colorSpace:'linear',mipmaps:true,wrapS:'repeat',wrapT:'clamp'});
  return {map:tile(albedo),metallicRoughnessMap:tile(surface)};
}
