import { Texture3D } from '@egret/engine/world3d';
import { edge, toPixel, gardenPixels } from './garden-pixels.mjs';

const { sin, cos } = Math;
export function createGardenTexture(data = gardenPixels()) {
  return new Texture3D({width:edge,height:edge,data},{
    name:'Jade lotus and cloud scroll garden',wrapS:'repeat',wrapT:'repeat',mipmaps:true,anisotropy:4,
  });
}

const painted=new WeakSet();

/** Only visual attributes are repainted. No duplicate plane, offset or collision seam. */
export function paintGarden(geometry) {
  if(painted.has(geometry))return;
  const pos=geometry.getAttribute('position').data;
  const color=geometry.getAttribute('color'),uv=geometry.getAttribute('uv');
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],z=pos[i+2],r=Math.sqrt(x*x+z*z);
    uv.data[2*i/3]=toPixel(x)/edge;
    uv.data[2*i/3+1]=toPixel(z)/edge;
    const blend=Math.max(0,Math.min(1,(4.64-r)/1.12));
    const patch=.5+.5*sin(.49*x+cos(.42*z))*sin(.72*z+.24*x);
    const grass=color.data[i+1]>color.data[i];
    const shade=grass ? .71+.27*patch : .965;
    color.data[i]=blend*.85+(1-blend)*color.data[i]*shade;
    color.data[i+1]=blend*.84+(1-blend)*color.data[i+1]*shade;
    color.data[i+2]=blend*.8+(1-blend)*color.data[i+2]*(grass ? .93+.18*patch : .89);
  }
  uv.touch();color.touch();
  painted.add(geometry);
}
