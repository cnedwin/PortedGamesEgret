import { Texture3D } from '@egret/engine/world3d';

// One repeatable grain tile per scene. Values are linear multipliers on the
// painted vertex colours. Neither the seed nor these samples touch combat RNG.
export function noiseSource(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

export function rolledSteel() {
  const rand=noiseSource(32078), n=256;
  const data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) {
    const grain=rand()*16;
    for(let x=0;x<n;x++){
      const j=(x+y*n)*4;
      const level=147+rand()*72+grain+Math.sin(x*0.13+Math.sin(y*0.09)*1.9)*6;
      data[j]=data[j+1]=data[j+2]=level;
      data[j+3]=255;
    }
  }
  for(let i=0;i<470;i++){
    const x=rand()*n,y=rand()*n,len=1+Math.floor(rand()**4*29),slope=(rand()-0.5)*1.3;
    for(let k=0;k<len;k++){
      const j=((Math.floor(x+k)%n)+(Math.floor(y+k*slope+n)%n)*n)*4;
      const level=rand()*74+(i%3===0?175:37);
      data[j]=data[j+1]=data[j+2]=level;
    }
  }
  return new Texture3D({width:n,height:n,data},{colorSpace:'linear'});
}


// Soft ground contact also works on devices without shadow maps. The ragged
// variant is a radial soot deposit with a dark rim and fine ejected grains.
export function groundStamp(scorch=false) {
  const size=96,data=new Uint8Array(size*size*4),rand=noiseSource(620);
  for(let i=0;i<size*size;i++) {
    const x=((i%size)+0.5)/size*2-1,y=(Math.floor(i/size)+0.5)/size*2-1;
    const k=i*4;
    let r=Math.hypot(x,y);
    if(scorch) {
      const a=Math.atan2(y,x);
      r+=Math.sin(11*a)*0.076 + Math.cos(17*a)*0.037 + rand()*0.166;
    }
    const density=scorch ? Math.exp(-3.8*r*r)*(0.64+rand()*0.57) + Math.exp(-96*(r-0.54)**2)*0.33
      : Math.max(0,Math.min(1,(1-r)*2.25))**1.4;
    data[k]=data[k+1]=data[k+2]=255;
    data[k+3]=Math.min(255,Math.round(255*density));
  }
  return new Texture3D({width:size,height:size,data},{wrapS:'clamp',wrapT:'clamp'});
}
