// Bake once from the existing CC0 dirt and partly cloudy sky. These replace, not overlay,
// the four textures in the county load plan. No live reflection camera or new framebuffer.
import { readFileSync,writeFileSync } from 'node:fs';
import { PI,tau,cos,sin,abs,mix,clamp,min,max,hypot,floor,round,random } from './mesh.mjs';
import { noise,jpeg } from './finish.mjs';

const source=path=>new URL('../../../assets/'+path+'.jpg',import.meta.url);
const load=path=>jpeg.decode(readFileSync(source(path)));
const save=(path,img,quality)=>writeFileSync(source(path),jpeg.encode(img,quality).data);
const byte=v=>round(max(0,min(255,v)));
const ease=(a,b,x)=>{ const f=clamp((x-a)/(b-a));return f*f*(3-2*f); };
const gaussian=x=>Math.exp(-x*x);
const field=noise(62481);

export function clay() {
  const diff=load('materials/raked_dirt_diff'), normal=load('materials/raked_dirt_nor'), arm=load('materials/raked_dirt_arm');
  const n=diff.width;
  const colour=diff.data, slope=normal.data, pack=arm.data;
  if(n!==arm.width*2||n!==normal.width) throw Error('Mismatched dirt maps');
  const rough=new Float32Array(arm.width**2);
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const u=i/n,v=j/n,k=(j*n+i)*4, index=floor(j/2)*arm.width+floor(i/2);
    const patch=field(u,v,5,8), grain=field(u,v,51,72), gravel=field(u,v,189,235);
    const water=.39*patch+.26*field(u,v,12,19)+.15*field(u,v,21,36)+grain*.105+
      .056*gravel+.049*(1-pack[4*index]/255);
    const wet=ease(.394,.608,water), pool=ease(.596,.655,water);
    const contrast=1.164-.426*wet-.221*pool+.244*(grain-.5)+.211*(gravel-.5);
    for(let c=0;c<3;c++) colour[k+c]=byte(colour[k+c]*contrast*[.854,.833,.866][c]);
    const ripple=field(u,v,38,102)-.5;
    const nx=(slope[k]-127.5)*(.796-.731*pool)+2.7*ripple;
    const ny=(slope[k+1]-127.5)*(.796-.731*pool)+4.1*ripple;
    const nz=mix(slope[k+2]-127.5,127.5,.284+.716*pool);
    const scale=127.5/hypot(nx,ny,nz);
    slope[k]=byte(127.5+nx*scale);slope[k+1]=byte(127.5+ny*scale);slope[k+2]=byte(127.5+nz*scale);
    rough[index]+=mix(205-74*wet,36+19*grain,pool)*.25;
  }
  for(let k=0;k<rough.length;k++) {
    pack[k*4+1]=byte(rough[k]);
    pack[k*4+2]=0;
  }
  save('materials/county_clay_diff',diff,85);
  save('materials/county_clay_nor',normal,88);
  save('materials/county_clay_arm',arm,91);
}

export function dawn() {
  const sky=load('skies/kloofendal_48d_partly_cloudy_puresky'), {width,height,data}=sky;
  const azimuth=-.495, elevation=.302, rand=random(42391);
  // Longitude is periodic. The three separate ridge lines remain continuous across the cubemap seam.
  for(let x=0;x<width;x++) {
    const u=(x+.5)/width, angle=(u-.5)*tau;
    const dx=Math.atan2(sin(angle-azimuth),cos(angle-azimuth));
    const peaks=[0,1,2].map(layer=>{
      const v=(layer+.08)/3;
      const ridge=.55*field(u,v,18)+.22*field(u,v,48)+.146*field(u,v,97)+.084*field(u,v,219);
      const valley=.123*gaussian(dx/.17);
      return max(.032,.129-.055*layer+ridge*.262+.056*cos(angle*13+layer*7.7)-valley+.018*rand());
    });
    for(let y=0;y<height;y++) {
      const v=(y+.5)/height, a=(.5-v)*PI, k=(y*width+x)*4;
      const d=hypot(dx*cos(a),a-elevation), halo=gaussian(d/.39), corona=gaussian(d/.129), disc=gaussian(d/.018);
      const sunset=gaussian((a-.198)/.254), glow=gaussian((a-.236)/.133);
      const skyWeight=ease(-.02,.21,a);
      const clouds=(data[k]+data[k+1]+data[k+2])/3;
      const blend=ease(.26,.65,a);
      let color=[.75*data[k]+22,.842*data[k+1]+17,.915*data[k+2]+13];
      const bright=ease(99,185,clouds);
      for(let c=0;c<3;c++) {
        const warm=[68,41,18][c]*sunset+[29,14,-9][c]*(glow+bright);
        const ray=[109,72,27][c]*halo+[123,103,65][c]*corona+255*disc;
        color[c]+=skyWeight*((1-blend)*warm+ray);
      }
      if(a>=-.006) for(let i=0;i<3;i++) if(a<peaks[i]) {
        const distance=peaks[i]-a;
        const mist=clamp(distance*3+.13*sin(61*a+4*sin(angle*13)))*(.83-.14*i);
        const crag=14*(field(u+.09*a,v,137,29)-.53)+7*(field(u,v,233,126)-.51);
        const shadow=[[152,152,158],[109,122,132],[67,81,94]][i];
        for(let c=0;c<3;c++) color[c]=mix(shadow[c]+crag,[212,194,166][c],mist)+
          [78,57,28][c]*halo*(1-.16*i)+[42,29,18][c]*corona;
      }
      if(a<.01) for(let c=0;c<3;c++) color[c]=mix([87,84,82][c],color[c],ease(-.007,.011,a));
      for(let c=0;c<3;c++) data[k+c]=byte(color[c]);
    }
  }
  save('skies/county_dawn',sky,91);
}
