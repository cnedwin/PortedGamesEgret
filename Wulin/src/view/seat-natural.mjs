// Small procedural maps, shared among all seats. Tile the noise itself so
// wrapping a ripple or a stratum never reveals an edge of the source image.
import { Texture3D } from '@egret/engine/world3d';
import { scatter } from './shapes.mjs';

const tau=Math.PI*2, clamp=n=>Math.min(1,Math.max(0,n));
const rng=scatter(795);
const grid=Float32Array.from({length:4096},rng);
const at=(x,y)=>grid[((y&63)<<6)+(x&63)];
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function noise(u,v,w,h) {
  const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j);
  const p=i&(w-1),q=j&(h-1),r=(i+1)&(w-1),s=(j+1)&(h-1);
  return mix(mix(at(p,q),at(r,q),a),mix(at(p,s),at(r,s),a),b);
}
function texture(n,paint,tile=true){
  const data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)paint(data,(y*n+x)*4,x/n,y/n);
  const wrap=tile?'repeat':'clamp';
  return new Texture3D({width:n,height:n,data},{mipmaps:true,colorSpace:'srgb',wrapS:wrap,wrapT:wrap});
}
let crags,drops,mist;
export function strata(){
  return crags??=texture(128,(data,i,x,y)=>{
    const warp=noise(x,y,4,4)-.5;
    const split=noise(x+warp*.09,y,32,4);
    const strata=noise(x,y+warp*.37,8,32);
    const fines=noise(x,y,64,64);
    const k=clamp(.76+.17*strata+.13*split+.12*fines-.37*clamp((.28-split)*6)-.19*clamp((.18-strata)*5));
    data[i]=k*255;data[i+1]=k*252;data[i+2]=k*249;data[i+3]=255;
  });
}

export function cloudBrush(){
  return mist??=texture(64,(data,i,x,y)=>{
    const a=noise(x,y,8,4)*.54+noise(x,y,16,8)*.29+noise(x,y,32,32)*.17;
    const r=(2*x-1)**2+(2*y-1)**2;
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=255*ease(clamp((1-r)*1.12))*ease(clamp(1.45*a-r*.37));
  },false);
}

// Two wave directions crossed by short capillaries. Derive the wave normal
// from the same repeating field as the sun glints, then scroll by UV only.
export function waterMaps(){
  if(drops)return drops;
  const n=128,bump=new Float32Array(n*n);
  const map=texture(n,(data,i,u,v)=>{
    const q=noise(u,v,4,4);
    const ripples=noise(u,v+.12*q,8,32);
    const r=noise(u,v+.04*Math.sin(u*tau),16,64);
    const f=.45*ripples+.27*r+.28*q;
    const shimmer=clamp((f-.58)*4);
    bump[i>>2]=f;
    data[i]=168+shimmer*86+f*14;
    data[i+1]=172+shimmer*72+f*25;
    data[i+2]=182+shimmer*65+f*28;
    data[i+3]=255;
  });
  const data=new Uint8Array(n*n*4);
  const height=(x,y)=>bump[(y&127)*n+(x&127)];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(y*n+x)*4;
    const a=(height(x-1,y)-height(x+1,y))*2.62;
    const b=(height(x,y-1)-height(x,y+1))*1.32;
    const len=127.5/Math.sqrt(1+a*a+b*b);
    data[i]=128+a*len;data[i+1]=128+b*len;data[i+2]=128+len;data[i+3]=255;
  }
  const normalMap=new Texture3D({width:n,height:n,data},{wrapS:'repeat',wrapT:'repeat',mipmaps:true,colorSpace:'linear'});
  return drops={map,normalMap};
}
