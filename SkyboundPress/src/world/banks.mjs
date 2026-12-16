// Project clusters of ellipsoids through a turbulent density field once.
// The atlas stores optical thickness in alpha, directional light in RGB.
// Each bank is placed at its own depth under the hanging terraces.
import { createGeometry3D, createUnlitMaterial3D, Mesh3D, Texture3D } from '@egret/engine/world3d';
import { randomSource, clamp, TAU, mix } from './mesh.mjs';

const size=160;
function atlas(ch) {
  const random=randomSource(927);
  const pixels=new Uint8Array(size*size*16);
  const low=[[24,65,81],[45,43,91],[24,56,97]][ch];
  const high=[[193,219,203],[216,151,168],[160,220,232]][ch];
  const rim=[[255,224,170],[255,173,121],[235,247,255]][ch];
  const gradient=Float32Array.from({length:4096},()=>random()-.5);
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y);
    let a=x-i,b=y-j;
    a*=a*(3-2*a); b*=b*(3-2*b);
    const p=(i+64*j)&4095;
    return (1-b)*(gradient[p]*(1-a)+gradient[(p+1)&4095]*a)+b*(gradient[(p+64)&4095]*(1-a)+gradient[(p+65)&4095]*a);
  };
  for(let tile=0;tile<4;tile++) {
    const density=new Float32Array(size*size);
    for(let i=0;i<33;i++) {
      const q=random()*TAU,weight=random()**.64;
      const cx=.5+Math.cos(q)*.36*weight,cy=.48+Math.sin(q)*.25*weight;
      const r=(1.4-weight)*(.12+.09*random()),ry=r*(1.16+random()*.41);
      for(let y=Math.max(0,Math.floor((cy-ry)*size)); y<Math.min(size,(cy+ry)*size); y++) {
        const distY=((y/size-cy)/ry)**2;
        for(let x=Math.max(0,Math.floor((cx-r)*size));x<Math.min(size,(cx+r)*size);x++) {
          const dist=1-distY-((x/size-cx)/r)**2;
          if(dist>0) density[y*size+x]+=Math.sqrt(dist)*r*1.35;
        }
      }
    }
    const offsetX=(tile%2)*size,offsetY=(tile>>1)*size;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const u=x/size,v=y/size;
      const n=noise(u*17,v*12)*.75+noise(u*39,v*33)*.34+noise(u*91,v*83)*.18;
      const m=noise(v*14,u*11)*.78+noise(v*42,u*37)*.38;
      const a=Math.min(size-3,Math.max(2,Math.round(x+n*9)));
      const b=Math.min(size-3,Math.max(2,Math.round(y+m*10)));
      const k=a+size*b,d=density[k];
      // Offset towards the upper left, matching the low sun. Sample both
      // the local relief and the broad shadow cast by the neighbouring lobe.
      const side=density[k+2*size-2]-density[k-2*size+2];
      const shadow=density[Math.min(size-1,b+8)*size+Math.max(0,a-6)];
      const shade=clamp(.21+.69*v-.56*side+.15*n-.087*d-.11*shadow);
      const light=.63*clamp((d-shadow)*1.6)*clamp(.27+v-shadow*.59);
      const i=((offsetY+y)*size*2+offsetX+x)*4;
      for(let j=0;j<3;j++) {
        const cloud=low[j]+shade*(high[j]-low[j]);
        pixels[i+j]=cloud+(rim[j]-cloud)*light;
      }
      pixels[i+3]=Math.round(226*clamp(1-Math.exp(-d*3.1))*
        clamp(14*Math.min(u,1-u,v,1-v)));
    }
  }
  return new Texture3D({width:size*2,height:size*2,data:pixels},{mipmaps:true,wrapS:'clamp',wrapT:'clamp'});
}

export function mistBanks(root,ch) {
  const material=createUnlitMaterial3D({
    map:atlas(ch),side:'double',fog:false,vertexColors:true,depthWrite:false,alphaMode:'blend'
  });
  const layers=[];
  const random=randomSource(342);
  for(let i=0;i<6;i++) {
    const positions=[],indices=[],uvs=[],colors=[];
    for(let j=0;j<20;j++) {
      const x=(j%5-2)*18+(random()-.5)*15, y=-22+random()*9.7, z=(Math.floor(j/5)-2)*8;
      const w=11+random()*14, h=4+random()*6;
      const tile=Math.floor(random()*4),flip=random()>.5?-1:1,fade=.81+.2*random();
      const c=mix(0xb2cdef,0xffffff,fade);
      const base=positions.length/3;
      for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        positions.push(x+dx*w,y+dy*h*.79,z-dy*h*1.14);
        uvs.push((tile%2+.5+.485*dx*flip)*.5,((tile>>1)+.5+.485*dy)*.5);
        colors.push(...c);
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    const layer=new Mesh3D(createGeometry3D({positions,indices,uvs,colors}),material);
    layer.name='Drifting cloud bank';
    layer.castShadow=layer.receiveShadow=false;
    layer.renderOrder=3;
    root.addChild(layer);
    layers.push(layer);
  }
  return (z,t)=>{
    for(let i=0;i<layers.length;i++) {
      const rz=-32*i;
      const near=rz+192*Math.floor((z+36-rz)/192);
      layers[i].setPosition(Math.sin(.064*t+i)*5,Math.sin(.125*t+2*i)*.6,near);
    }
  };
}
