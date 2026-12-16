// Shared by seat buildings only. The eight cells align across the colour,
// normal and roughness/metal textures. No image files or shader hooks.
import { Texture3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { model } from './shapes.mjs';

export const WOOD = 0, STONE = 1, BRONZE = 2, PLASTER = 3, COURSES = 4, PAINT = 5, PAPER = 6, SILK = 7;
const SIZE = 64, MARGIN = 4, WIDTH = SIZE * 4, HEIGHT = SIZE * 2;
const tau = Math.PI * 2;
const clamp = n => Math.max(0, Math.min(1,n));
const frac = n => n-Math.floor(n);
function texture(width,height,data,linear=false,tile=false) {
  const wrap=tile?'repeat':'clamp';
  return new Texture3D({width,height,data},{wrapS:wrap,wrapT:wrap,mipmaps:true,
    colorSpace:linear?'linear':'srgb',anisotropy:2});
}
let craft, glass, tile;
export function updateLanterns(hour) {
  if (!glass) return;
  const night=clamp((Math.abs(hour-12.4)-4.75)*.53);
  const a=night*night*(3-2*night);
  glass.color[0]=.72+1.46*a;
  glass.color[1]=.62+.66*a;
  glass.color[2]=.5-.08*a;
}

// A height field produces matching relief without an extra parallax pass.
// The gutter is clamped independently per cell before mip generation.
function finish(width,height,albedo,heightMap,repeat) {
  const normal=new Uint8Array(albedo.length);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const k=y*width+x;
    const dx=heightMap[y*width+(x+1)%width]-heightMap[y*width+(x+width-1)%width];
    const dy=heightMap[((y+1)%height)*width+x]-heightMap[((y+height-1)%height)*width+x];
    const len=127.5/Math.sqrt(1+dx*dx+dy*dy);
    normal[k*4]=128-dx*len;
    normal[k*4+1]=128-dy*len;
    normal[k*4+2]=127.5+len;
    normal[k*4+3]=255;
  }
  return { map:texture(width,height,albedo,false,repeat), normalMap:texture(width,height,normal,true,repeat) };
}

function prepare(){
  const color = new Uint8ClampedArray(WIDTH*HEIGHT*4), mr=new Uint8Array(color.length);
  const heights = new Float32Array(WIDTH*HEIGHT);
  for(let cell=0;cell<8;cell++) for(let y=0;y<SIZE;y++) for(let x=0;x<SIZE;x++){
    const j=(Math.floor(cell/4)*SIZE+y)*WIDTH+(cell%4)*SIZE+x, k=j*4;
    const dx=Math.max(0,Math.min(SIZE-2*MARGIN-1,x-MARGIN));
    const dy=Math.max(0,Math.min(SIZE-2*MARGIN-1,y-MARGIN));
    const u=(dx+.5)/(SIZE-2*MARGIN),v=(dy+.5)/(SIZE-2*MARGIN);
    const fleck=frac(Math.sin(dx*63+dy*127+cell)*4973)-.5;
    const edge=Math.min(u,v,1-u,1-v);
    const cloud=Math.sin(17*u+8*v)+Math.sin(14*v+4*u)+Math.sin(31*u-17*v)*.5;
    let h=0, tone=1, r=1,g=1,b=1, rough=.88,metal=0;
    if(cell===WOOD){
      // Longitudinal grain and fine checks follow the longest dimension.
      const line=Math.sin(101*u+1.4*Math.sin(12*v+9*u)+.42*cloud);
      h=.031*line+.025*fleck;
      tone=.915+.053*line+.074*fleck+.025*cloud-.11*(1-clamp(edge*21));
      rough=.48+.07*line+.04*cloud;
    }else if(cell===STONE||cell===COURSES){
      const course=Math.floor(v*3);
      const joint=Math.max(Math.abs(frac(v*3)-.5),Math.abs(frac(u*6+course*.5)-.5));
      const mortar=cell===COURSES?clamp((joint-.396)*10):0;
      const bevel=clamp(1-edge*25);
      tone=.78+.035*cloud+.1*fleck-.34*mortar-.12*bevel;
      h=.021*cloud+.058*fleck-.39*mortar-.19*bevel;
      b=1.035;
    }else if(cell===BRONZE){
      const patina=clamp(-.65*cloud+fleck-.53);
      tone=.99+.07*fleck-.21*patina; r=1-.47*patina; b=1+.23*patina;
      h=.05*fleck-.10*patina;
      rough=.36+.3*patina+.08*fleck; metal=.68-.35*patina;
    }else if(cell===PLASTER){
      const stain=clamp(1-v*4+.12*cloud);
      tone=.965+.015*cloud+.04*fleck-.26*stain-.21*v**4;
      h=.022*fleck+.014*cloud; b=1+.09*stain;
    }else if(cell===PAINT){
      // Gold lozenges and cloud-scroll borders on the lintel.
      const lozenge=Math.abs(u-.5)+Math.abs(v-.5);
      const line=Math.abs(lozenge-.31)<.038||lozenge<.1||Math.abs(v-.5)>.425||
        Math.abs(Math.abs(u-.5)-.39)<.025&&Math.abs(v-.5)<.25;
      r=line?.98:.15; g=line?.73:.34; b=line?.38:.35;
      tone=.93+.09*fleck;h=line?.14:0;rough=line?.42:.67;metal=line?.58:0;
    }else if(cell===PAPER){
      // Lattice cut into the light, instead of geometry for every small bar.
      const a=Math.abs(u-.5), c=Math.abs(v-.5);
      const border = Math.abs(a-.33)<.022 || Math.abs(c-.33)<.022;
      const fret = Math.min(a,c)>.138 && Math.max(a,c)<.33 && Math.min(a,c)<.18;
      const divider = Math.max(a,c)>.32 && Math.abs(Math.min(a,c)-.18)<.02;
      const frame=edge<.027 || border || fret || divider;
      tone=frame?.102:.62+.26*clamp(edge*5)+.045*fleck+.022*cloud;
      r=1;g=.89;b=.65;
    }else{
      const rib=Math.abs(frac(u*10)-.5);
      const lobe=Math.sin(v*Math.PI);
      tone=(rib>.424?.62:1)*(.65+.34*lobe);
      r=1;g=.28+.45*lobe;b=.12+.29*lobe;
      if(v<.19 || v>.81)tone*=.25;
      else if(Math.abs(Math.abs(v-.5)-.264)<.015){ g=.87; b=.29; }
    }
    color[k]=255*tone*r;color[k+1]=255*tone*g;color[k+2]=255*tone*b;color[k+3]=255;
    heights[j]=h;
    mr[k]=mr[k+3]=255;mr[k+1]=rough*255;mr[k+2]=metal*255;
  }
  const maps=finish(WIDTH,HEIGHT,new Uint8Array(color.buffer),heights,false);
  craft=createStandardMaterial3D({name:'Seat joinery',...maps,vertexColors:true,
    roughness:1,metallic:1,metallicRoughnessMap:texture(WIDTH,HEIGHT,mr,true)});
  glass=createUnlitMaterial3D({name:'Seat paper',map:maps.map});
  updateLanterns(12);
}

export function joinery() {
  if(!craft)prepare();
  return craft;
}
export function atlasUV(out,i,cell,u,v){
  out[i]=((cell%4)*SIZE+MARGIN+.5+u*(SIZE-2*MARGIN-1))/WIDTH;
  out[i+1]=(Math.floor(cell/4)*SIZE+MARGIN+.5+v*(SIZE-2*MARGIN-1))/HEIGHT;
}
// The primitive's UVs follow a round column around its circumference.
// Structural metadata lives in the sixth part field, ignored by build().
export function crafted(parts,light=false) {
  if(!craft)prepare();
  const mesh=model(parts,light?glass:craft,!light);
  const uv=mesh.geometry.getAttribute('uv').data;
  let index=0;
  for(const [shape,,scale,,,cell=WOOD] of parts){
    const source=shape.getAttribute('uv').data;
    const cross=cell===WOOD && (scale[0]>scale[1]||scale[2]>scale[1]);
    for(let i=0;i<source.length;i+=2){
      atlasUV(uv,index,cell,source[i+(cross?1:0)],source[i+(cross?0:1)]);
      index+=2;
    }
  }
  return mesh;
}

// Repeating barrel caps above a dark water channel, one overlapping lip
// per course, with a hairline of worn glaze on its exposed front.
export function glaze(){
  if(tile)return tile;
  const n=128, colors=new Uint8ClampedArray(n*n*4),h=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x, u=frac(x*4/n),v=frac(y*4/n),d=Math.abs(u-.5);
    const cap=Math.sqrt(Math.max(0,1-(d/.195)**2));
    const seam=clamp(1-Math.abs(d-.218)*23);
    const lip=clamp(1-v*12), joint=clamp((v-.91)*11);
    const noise=.025*Math.sin(13*x+79*y)+.04*Math.sin((x+4*y)*tau/n);
    const value=.79+.18*cap-.22*seam+.13*lip-.19*joint+noise;
    h[i]=cap*1.07-.1*seam+.36*lip-.15*joint+.08*d+.17*noise;
    colors[i*4]=value*255;colors[i*4+1]=value*251;colors[i*4+2]=value*245;colors[i*4+3]=255;
  }
  tile=createStandardMaterial3D({name:'Seat glazed tile',vertexColors:true,
    roughness:.54,metallic:.035,...finish(n,n,new Uint8Array(colors.buffer),h,true)});
  return tile;
}
