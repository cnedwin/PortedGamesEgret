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

// The top face of a flagstone gets a local patch of slate. Broken seams
// and pale mineral veins survive at medium distances in the albedo as well
// as in the relief. Dirt accumulates only inside joints and cracked corners.
function rock(u,v,grain,cloud,courses){
  const band=Math.sin(31*u-44*v+.67*cloud);
  const edge=Math.min(u,v,1-u,1-v);
  const seam=clamp(1.03-30*edge+.48*grain+.11*cloud);
  const fracture=Math.abs(u+.49*v-.508+.044*cloud+.015*band+.014*grain);
  const vein=clamp(1-45*fracture)*clamp(1.41-v*2.53);
  const fault=clamp(1-67*Math.abs(u-.31*v+.147+.024*cloud+.027*grain))*clamp(v*5-2.89);
  const jointV=frac(3*v),jointU=frac(4*u+Math.floor(v*3)*.5);
  const grout=courses?clamp(1-14*Math.min(jointV,1-jointV,jointU,1-jointU)+grain*.4):0;
  const damp=clamp(1-edge*8+.32*grain-.32*cloud);
  const pit=clamp((grain-.34)*5.8)*clamp(.56-.47*cloud);
  const tone=.829+.033*cloud+.104*grain+.027*band+.17*vein-.21*fault-.157*pit-.176*seam-.324*grout-.073*damp;
  const h=.032*cloud+.076*grain+.036*band+.045*vein-.153*fault-.13*pit-.37*grout-.21*seam;
  return {tone,h,rough:.66+.146*damp+.075*grain+.134*pit+.056*grout};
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
      const knot=Math.sqrt((u-.27)**2+(v-.63)**2*2.7);
      const bend=1.8*clamp(1-knot*6)+.33*Math.sin(8*v+9*u);
      const line=Math.sin(92*u+1.4*Math.sin(12*v+9*u)+.46*cloud+bend);
      const grain=clamp(.87*Math.sin(143*u+7*line+v)+.38+.19*cloud);
      const check=clamp(1-Math.abs(u-.766-.012*line-.014*cloud)*53)*clamp(1-v*2.07);
      const edgeWear=1-clamp(edge*26+.21*cloud+.35*fleck);
      h=.042*line+.058*fleck-.095*grain-.13*check-.07*edgeWear;
      tone=.933+.083*line+.096*fleck+.046*cloud-.087*grain-.26*check-.156*edgeWear;
      rough=.44+.084*line+.04*cloud+.083*grain;
      g=.988+.041*edgeWear;b=.951+.105*edgeWear;
    }else if(cell===STONE||cell===COURSES){
      ({tone,h,rough}=rock(u,v,fleck,cloud,cell===COURSES));
      b=1.041;
    }else if(cell===BRONZE){
      const patina=clamp(-.65*cloud+fleck-.53);
      tone=.99+.07*fleck-.21*patina; r=1-.47*patina; b=1+.23*patina;
      h=.05*fleck-.10*patina;
      rough=.36+.3*patina+.08*fleck; metal=.68-.35*patina;
    }else if(cell===PLASTER){
      const stain=clamp(1-v*4+.21*cloud+.23*fleck);
      tone=.972+.032*cloud+.084*fleck-.26*stain-.22*v**4;
      h=.022*fleck+.014*cloud; b=1+.09*stain;
    }else if(cell===PAINT){
      // Gold lozenges and cloud-scroll borders on the lintel.
      const lozenge=Math.abs(u-.5)+Math.abs(v-.5);
      const a=Math.abs(u-.5),d=Math.abs(v-.5);
      const flower=Math.hypot(a-.105,d-.114);
      const line=Math.abs(lozenge-.39)<.031||lozenge<.084||d>.448||
        Math.abs(flower-.085)<.025||
        (a>.214&&Math.abs(d-.072-.073*Math.sin(32*a))<.028)||
        (a>.329&&d<.36&&Math.abs(a-.413)<.019);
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
  for(const [shape,at,scale,,,cell=WOOD] of parts){
    const source=shape.getAttribute('uv').data;
    const broad=cell===STONE||cell===WOOD;
    const variant=broad?Math.floor(8*frac(17.37*at[0]+9.33*at[2]+.52*at[1])):0;
    const cross=cell===WOOD ? (scale[0]>scale[1]||scale[2]>scale[1]) : (variant&4)!==0;
    for(let i=0;i<source.length;i+=2){
      const u=source[i+(cross?1:0)],v=source[i+(cross?0:1)];
      atlasUV(uv,index,cell,variant&1?1-u:u,variant&2?1-v:v);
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
    const variation=Math.sin(77*Math.floor(x/32)+39*Math.floor(y/32));
    const noise=.042*Math.sin(13*x+79*y)+.027*Math.sin((x+4*y)*tau/n);
    const gutter=clamp((d-.238)*4);
    const weather=clamp((noise+.15*variation+.1)*3.9)*gutter;
    const value=.771+.213*cap-.273*seam+.16*lip-.248*joint+noise+.081*variation+.089*gutter;
    h[i]=cap*1.13-.153*seam+.39*lip-.26*joint+.19*gutter+.23*noise;
    colors[i*4]=value*(247-42*weather);
    colors[i*4+1]=value*(254-9*weather);
    colors[i*4+2]=value*(255-58*weather);
    colors[i*4+3]=255;
  }
  tile=createStandardMaterial3D({name:'Seat glazed tile',vertexColors:true,
    roughness:.54,metallic:.035,...finish(n,n,new Uint8Array(colors.buffer),h,true)});
  return tile;
}
