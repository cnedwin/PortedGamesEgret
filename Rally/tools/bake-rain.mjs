// Run with node tools/bake-rain.mjs. Offline original material synthesis.
// No network or source images. ffmpeg is only the JPEG encoder.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const dir=fileURLToPath(new URL('../assets/jiangnan/',import.meta.url));
mkdirSync(dir,{recursive:true});
const {sin,cos,floor,abs,exp,PI}=Math, TAU=PI*2;
const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
const ss=t=>clamp(t)**2*(3-2*clamp(t));
const fade=(a,b,x)=>ss((x-a)/(b-a));
function hash(x,y) {
  let k=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;
  k=Math.imul(k^(k>>>13),1274126177);
  return ((k^(k>>>16))>>>0)/4294967296;
}
function n(x,y,width=0,height=0) {
  if(width)x=(x%width+width)%width;
  if(height)y=(y%height+height)%height;
  const a=floor(x),b=floor(y),u=ss(x-a),v=ss(y-b),c=a+1===width?0:a+1,d=b+1===height?0:b+1;
  return mix(mix(hash(a,b),hash(c,b),u),mix(hash(a,d),hash(c,d),u),v);
}
const blend=(a,b,u)=>a.map((c,i)=>mix(c,b[i],clamp(u)));
const sum=(a,b)=>a.map((c,i)=>c+b[i]);
function jpg(name,width,height,fn,q=3){
 const pixels=new Uint8ClampedArray(width*height*3);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++) pixels.set(fn(x,y),3*(y*width+x));
 const out=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-s',width+'x'+height,'-pix_fmt','rgb24','-i','pipe:0','-frames:v','1','-q:v',String(q),'-pix_fmt','yuvj444p',dir+name+'.jpg'],{input:pixels});
 if(out.status!==0)throw out.error||new Error(out.stderr.toString());
}
const W=4096,H=768;
const mountain=Array.from({length:4},(_,j)=>Float32Array.from({length:W},(_,x)=>{
 const u=x/W;
 let height=0;
 for(let o=0;o<8;o++){
   const w=(11+4*j)<<o;
   height+=(n(u*w,j*100+17.56+o,w)-0.48)*Math.pow(0.59,o);
 }
 const angle=(u-0.5)*TAU, bay=exp(-((angle+0.275)**2)*7);
 return (0.224-j*.052+height*(.27-j*.035))*(1-.61*bay)+.005*hash(x,j);
}));
// Cylindrical panorama. The transition into the fog is fixed to the horizon, not the road.
jpg('after-rain',W,H,(x,y)=>{
 const u=x/W,a=(u-.5)*TAU,h=1-y/H*1.16;
 const sun=Math.hypot(a+.275,h-.216);
 const light=Math.exp(-(sun**2)*1.55);
 let base=blend([252,220,179],[69,124,152],Math.pow(clamp((h-.035)/.83),.63));
 base=blend(base,[255,177,124],light*.67);
 let t=0;
 const shear=0.32*sin(a*4)+.12*cos(a*7);
 for(let i=0;i<7;i++){
  const f=1<<i;
  t+=(n(u*14*f,(h*11+shear)*f+82+i,14*f)-.5)*Math.pow(.55,i);
 }
 const clouds=fade(-.2,.29,t+0.10)*fade(.05,.37,h)*fade(1,.72,h);
 base=blend(base,blend([102,133,151],[225,165,139],light),clouds*.78);
 const wisp=n(u*34,h*85+shear,34)*.57+n(u*80,h*190,80)*.28+n(u*158,h*380,158)*.15;
 base=blend(base,[255,240,204],fade(.51,.78,wisp)*(.18+light*.37)+exp(-sun*10)*.95);
 base=blend(base,[255,252,220],fade(.057,.052,sun));
 for(let j=0;j<4;j++) {
  const top=mountain[j][x];
  if(h>top)continue;
  const v=top-h;
  const ridge=n(u*150+h*11,147+j,150)*.64+n(u*440-h*21,h*13,440)*.36;
  const mist=clamp(.19+v*2.3+(.55-wisp)*.34);
  const brush=blend([109-j*17,148-j*15,151-j*14],[185-j*18,196-j*13,177-j*10],ridge);
  const lit=blend(brush,[248,194,155],light*(.72-j*.135));
  base=blend(lit,blend([207,221,210],[255,223,187],light),mist);
 }
 base=blend(base,[205,218,207],fade(.075,-.055,h));
 const grain=(hash(x,y)-.5)*2.2;
 return sum(base,[grain,grain,grain]);
},3);

const N=1024;
const rough=new Float32Array(N*N),elevation=new Float32Array(N*N);
jpg('slate',N,N,(x,y)=>{
 const u=x/N, v=y/N, row=y>>5;
 const py=y%32,px=(x+(row%2)*64+(floor(row/2)%3)*16)%128;
 const slab=hash(floor((x+(row%2)*64+(floor(row/2)%3)*16)/128)%8,row);
 const grit=hash(x,y);
 const strata=n(u*5,v*8,5,8)*.49+n(u*16,v*18,16,18)*.28+n(u*32,v*54,32,54)*.15+n(u*125,v*170,125,170)*.08;
 const specks=n(u*146,v*172,146,172);
 const chip=.3+specks*.64+Math.max(0,specks-.79)*9;
 const edge=Math.min(px+.5,128-px-.5,py+.5,32-py-.5);
 const crack=fade(chip+1.7,chip-.5,edge);
 const wheel=Math.min(...[.185,.34,.66,.815].map(t=>abs(u-t)));
 const wet=fade(.47,.63,strata+.025*sin(x*.05)+.022*specks)-.21*fade(.065,0,wheel);
 const stone=85+slab*15+strata*26+specks*7+(grit-.5)*17-24*crack-9*fade(.065,.01,wheel);
 let color=[stone*.76,stone*.86,stone*.91];
 // Reflected paper lantern streaks in the broken pools at the gutters.
 const s=(Math.min(u,1-u)+.01*(specks-.5));
 const gutter=exp(-((s-.119)**2)*130);
 const pool=clamp(wet+gutter*.28);
 color=blend(color,[136,166,171],pool*.41);
 const glow=exp(-((s-.107)**2)*670)*Math.max(0,cos(v*TAU*3+sin(u*53)*.2))*pool;
 color=blend(color,[250,151,64],glow*.74);
 const line=s<.015||s>.035&&s<.041;
 const dash=abs(x-512)<6 && y%256<124;
 if(line||dash)color=blend(color,dash?[238,183,85]:[242,219,159],.86-.22*crack-.1*grit);
 rough[y*N+x]=.72-.49*pool+.035*specks+.10*crack;
 elevation[y*N+x]=(.023*grit+.044*slab+.09*specks+.26*strata-.34*crack)*(1-pool*.86);
 return color;
},4);
jpg('wet',N/2,N/2,(x,y)=>{
 const g=(rough[y*N*2+x*2]+rough[y*N*2+x*2+1])*125;
 return [255,g,182-g*.8];
},3);
const h=(x,y)=>elevation[((y+N)%N)*N+(x+N)%N];
jpg('cut',N/2,N/2,(x,y)=>{
 x*=2;y*=2; const dx=h(x-1,y)-h(x+1,y),dy=h(x,y+1)-h(x,y-1),k=127/Math.hypot(1,dx,dy);
 return [128+dx*k,128+dy*k,128+k];
},4);

// Each subsequent course owns its own horizon. Only one is requested at a
// time. A cold moon over a low estuary and high ridges in raking autumn sun.
for(const night of [true,false]){
 const w=3072,h=576;
 jpg(night?'tide':'harvest',w,h,(x,y)=>{
   const u=x/w,a=(u-.5)*TAU,alt=1-y/h*1.16;
   const r=Math.hypot(a+(night?.26:.33),alt-(night?.269:.29));
   const light=exp(-2.9*r);
   const stars=hash(x,y)>.99948?95:0;
   const air=blend(night?[85,99,152]:[255,200,125],night?[3,13,41]:[60,143,184],fade(-.07,.73,alt)**.59);
   let color=blend(air,night?[114,193,224]:[255,157,83],light);
   const k=n(u*21,alt*16,21)*.42+n(u*36,alt*55,36)*.33+n(u*86,alt*190,86)*.18+n(u*213,alt*390,213)*.07;
   color=sum(color,[stars,stars,stars]);
   const cloud=fade(.45,.78,k)*(night?.47:.73);
   color=blend(color,night?[135,123,178]:[255,241,209],cloud);
   color=blend(color,night?[179,243,255]:[255,230,148],exp(-r*10)*.78);
   color=blend(color,night?[246,246,220]:[255,253,224],fade(.068,.063,r));
   for(let i=0;i<4;i++){
     const top=mountain[i][floor(u*W)]*(night?.6:1.59)+.018;
     if(alt>top)continue;
     const striation=n(u*212+alt*26,40+i,212)*.68 + n(u*680,alt*48+i,680)*.32;
     const bank=blend(night?[15,23,61]:[47,77,72],night?[38,72,120]:[169,122,63],striation);
     const fog=fade(.06,-.01,alt)*.35 + (.21*(3-i)+.6*(top-alt)+k*.16);
     color=blend(bank,night?[72,95,136]:[246,209,150],fog);
     if(night&&i===3&&hash(x,y)>.976&&alt>.014&&alt<.039)color=[241,159,77];
   }
   return blend(color,night?[47,59,94]:[237,203,158],fade(.026,-.05,alt));
 },3);
}
