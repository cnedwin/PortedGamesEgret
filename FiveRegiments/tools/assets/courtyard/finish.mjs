// Relief, glaze and wear are generated together so the darkest joints also have depth.
// The build tool uses jpeg-js 0.4.4. The shipped GLBs have no external dependencies.
import { createRequire } from 'node:module';
import { abs, min, max, floor, round, sin, cos, PI, tau, hypot, clamp, mix, slots, random } from './mesh.mjs';
export const jpeg = createRequire(import.meta.url)('jpeg-js');
export function noise(seed) {
  const rand=random(seed), grid=Float32Array.from({length:256*256},rand);
  return (x,y,n,m=n)=>{
    x*=n; y*=m;
    const xi=floor(x), yi=floor(y);
    const get=(i,j)=>grid[((i%n+n)%n)+((j%m+m)%m)*256];
    const f=x=>x*x*(3-2*x);
    return mix(mix(get(xi,yi),get(xi+1,yi),f(x-xi)),mix(get(xi,yi+1),get(xi+1,yi+1),f(x-xi)),f(y-yi));
  };
}
const grain=noise(15111);
const seam=x=>abs(x-round(x));
const line=(x,w)=>clamp(1-abs(x)/w);
const ease=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v);};

// Vermilion silk, dark bindings and a stylised sun crow with three feet.
// Work in the flat embroidery plane before mapping onto the folded fabric.
const feathers=[
  [[-.09,-.07],[-.49,-.39],[-.16,-.29],[.11,-.03],[.31,.11],[-.08,.13]],
  [[-.1,.08],[-.49,.08],[-.19,-.09],[.16,-.15],[.17,.036]],
  [[-.12,.12],[-.411,.342],[-.25,.116]],
  [[.05,.092],[.145,-.254],[.276,-.239],[.328,-.038],[.196,.125]],
  [[.314,-.186],[.481,-.118],[.274,-.102]],
  ...[-1,0,1].map(i=>[[i*.078,.07],[i*.162,.291],[i*.162-.064,.358],[i*.162+.058,.307],[i*.078+.067,.07]])
];
function inside(points,x,y) {
  let flag=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [a,b]=points[i], [c,d]=points[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)flag=!flag;
  }
  return flag;
}
function embroidery(u,v) {
  const a=2*u-1,b=(2*v-1)*1.46,x=abs(a),y=abs(b), edge=min(1-x,1.46-y);
  const r=hypot(a,b+.136);
  const silk=[131,40,36], black=[39,40,42], gilt=[215,168,94];
  if(r<.552) return feathers.some(points=>inside(points,a,b+.136)) ? black : gilt;
  if(edge<.135) return abs(edge-.085)<.016?gilt:black;
  const fret=max(abs(x-.476),abs(y-1.058));
  return abs(edge-.173)<.012 || abs(r-.62)<.019 || abs(fret-.119)<.019 ||
    (abs(y-1.052)<.018 && (x<.361 || x>.554)) ? gilt : silk;
}

function sample(key,u,v) {
  const a=grain(u,v,6), b=grain(u,v,21), d=grain(u,v,73), weather=(a-.5)*22+(b-.5)*12+(d-.5)*21;
  let shade=229+weather, height=weather*.007, rough=175-weather*.35, metal=0, rgb;
  if(key==='wood') {
    const knot = sin((u+.032*a+.01*b+.008*sin(v*3))*tau*23);
    const fibre = grain(u+.012*a,v,86,5)-.5;
    shade+=fibre*38+11*knot; height+=fibre*.38+.094*knot;
    rough-=18;
  } else if(key==='ashlar') {
    const row=v*12, col=7*u+.5*(floor(row)&1), dist=min(seam(row),seam(col)*2.2);
    const joint=1-ease(.018,.09,dist+.028*(d-.5));
    const block=sin(938.27*floor(col)+347.25*floor(row));
    shade+=block*12-joint*59-13*(a<.12); height-=.57*joint; rough+=26;
  } else if(key==='tile') {
    const channel=seam(u*14), roll=line(channel,.20);
    const lip=seam(v*6-.13*cos(tau*14*u));
    shade+=16*roll-64*line(channel-.23,.15)-37*line(lip,.1);
    height+=.8*roll-.29*line(lip,.09); rough=99+weather;
  } else if(key==='metal') {
    metal=185+weather; rough=105+weather-a*10;
    shade+=9-52*ease(.69,.92,b*a);
  } else if(key==='rock') {
    const chip=ease(.71,.89,b*.36+d*.64);
    shade+=weather*.97-34*chip; height+=.008*weather-.32*chip; rough+=42;
  } else if(key==='linen'||key==='seal') {
    const fold=.47*sin(21*u+.5*sin(tau*v))+.21*sin(56*u+sin(v*12));
    shade+=fold*18; height+=fold*.78; rough+=29;
    if(key==='seal') rgb=embroidery(u,v).map(q=>q*(shade/241));
  } else if(key==='fret') {
    const screen=min(seam(10*u),seam(5*v),.62*seam(5*(u+v)),.62*seam(5*(u-v)));
    const bar=1-ease(.028,.078,screen);
    rgb=[133,101,69].map((q,k)=>mix([28,35,38][k],q,bar)+weather);
    height+=bar*.36;
  }
  return {rgb:rgb??[shade,shade,shade],height,rough,metal};
}
const atlasCache=new Map();
export function atlas(size) {
  if(atlasCache.has(size)) return atlasCache.get(size);
  const width=size*4, height=size*2;
  const sheets=Array.from({length:3},()=>Buffer.alloc(width*height*4,255));
  const pixel=(sheet,i,rgb)=>rgb.forEach((v,k)=>{sheets[sheet][i*4+k]=round(max(0,min(255,v)));});
  for(const [idx,key] of slots.entries()) {
    const field=[];
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) field.push(sample(key,(x/size-.048)/.904,(y/size-.048)/.904));
    const at=(x,y)=>field[max(0,min(size-1,y))*size+max(0,min(size-1,x))].height;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const i=(floor(idx/4)*size+y)*width+(idx%4)*size+x;
      const {rgb,rough,metal}=field[y*size+x];
      const nx=(at(x-1,y)-at(x+1,y))*.55, ny=(at(x,y-1)-at(x,y+1))*.55;
      const length=hypot(nx,ny,1);
      pixel(0,i,rgb);pixel(1,i,[nx,ny,1].map(v=>127.5+127.5*v/length));pixel(2,i,[255,rough,metal]);
    }
  }
  const data=sheets.map((data,i)=>jpeg.encode({width,height,data},i===1?88:84).data);
  atlasCache.set(size,data);
  return data;
}
