// Static environment-only geometry. The collision plane, routes, posts and deck surfaces remain authored elsewhere.
// A single flat ground mesh keeps metre-scaled UVs and adds low-frequency colour without a new texture or draw.
const LOOKS = Object.freeze({
  county:  {seed:11,tint:[.90,.87,.81]},
  peach:   {seed:17,tint:[.88,.93,.84]},
  bamboo:  {seed:23,tint:[.83,.89,.78]},
  snow:    {seed:31,tint:[.88,.93,.98]},
  palace:  {seed:41,tint:[.88,.85,.83]},
  pass:    {seed:47,tint:[.85,.90,.80]},
  depot:   {seed:59,tint:[.91,.85,.78]},
  citadel: {seed:67,tint:[.86,.87,.91]}
});
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const profile=name=>{const look=LOOKS[name];if(!look)throw new RangeError('Unknown environment '+name);return look;};
const noise=(x,z,seed)=>.50*Math.sin(x*.162+seed*.27)*Math.cos(z*.19-seed*.19)
  +.31*Math.sin((x+z)*.078+seed*.43)+.19*Math.cos((x-z)*.31-seed*.11);

/** All tiers use exactly the same 1,600 m flat surface; only macro colour tessellation varies. */
export function groundDetail(name,radius,quality){
  const look=profile(name),cells=quality==='low'?12:quality==='medium'?18:24;
  const half=Math.max(40,radius+16),axis=[-800];
  for(let i=0;i<=cells;i++)axis.push(-half+2*half*i/cells);
  axis.push(800);
  const size=axis.length,n=size*size;
  const positions=new Float32Array(n*3),normals=new Float32Array(n*3),colors=new Float32Array(n*3),uvs=new Float32Array(n*2);
  const indices=new Uint16Array((size-1)*(size-1)*6);
  let i=0,j=0;
  for(const z of axis)for(const x of axis){
    positions.set([x,0,z],i);normals.set([0,1,0],i);uvs.set([800+x,800-z],j);
    // Fade naturally into the existing outer surface. The detail is visual only: no displaced vertices.
    const fade=clamp((half-Math.max(Math.abs(x),Math.abs(z)))/10),patch=noise(x,z,look.seed);
    for(let c=0;c<3;c++)colors[i+c]=clamp(1+fade*(look.tint[c]-1+patch*.095),.68,1);
    i+=3;j+=2;
  }
  let at=0;
  for(let z=0;z<size-1;z++)for(let x=0;x<size-1;x++){
    const a=z*size+x,b=a+size;
    indices.set([a,b,a+1,b,b+1,a+1],at);at+=6;
  }
  return {positions,normals,uvs,colors,indices};
}

/** Subtle weathering on the existing raised path strip; its shape and boundaries are unchanged. */
export function roadTints(name,widthSegments,lengthSegments){
  const look=profile(name),colors=new Float32Array((widthSegments+1)*(lengthSegments+1)*3);
  for(let j=0;j<=lengthSegments;j++)for(let i=0;i<=widthSegments;i++){
    const u=i/widthSegments,v=j/lengthSegments,centre=1-Math.pow(Math.abs(u*2-1),2);
    const worn=.80+.16*centre+.025*Math.sin(v*19+look.seed*.17)*Math.cos(u*6.4+v*4.8);
    const at=(j*(widthSegments+1)+i)*3;
    for(let c=0;c<3;c++)colors[at+c]=clamp(worn*(.94+.06*look.tint[c]),.68,1);
  }
  return colors;
}

// Mountain ink, the middle ridge, the near tree line and the colour of the
// air between them. Heights are angular, relative to each layer's radius.
const SKYLINES = {
  county:  [0x858582,0x696d70,0x48515a,0xeedbb9,.231],
  peach:   [0xa19298,0x727d82,0x42584d,0xffe7da,.39],
  bamboo:  [0x7b998e,0x547873,0x254341,0xcce6d6,.52],
  snow:    [0x7388a1,0x405775,0x34475e,0xdbe2f2,.48],
  palace:  [0x9f7884,0x6f5669,0x51435a,0xffc9ab,.34],
  pass:    [0x798689,0x4b6565,0x283f3b,0xe1ead9,.51],
  depot:   [0x967a69,0x785952,0x483d38,0xffdbb5,.36],
  citadel: [0x696689,0x454566,0x37314f,0xb38888,.35]
};
const channels=rgb=>[rgb>>16,rgb>>8&255,rgb&255];

// A periodic fractal profile. Each octave contributes to the contour and
// to the smaller gullies catching raking light below the crest.
function ridge(width,rnd,frequency){
  const line=new Float32Array(width);
  for(let amplitude=.27;frequency<width;frequency*=2,amplitude*=.57){
    const values=Float32Array.from({length:frequency},()=>rnd()*2-1);
    for(let x=0;x<width;x++){
      const f=x*frequency/width,i=Math.floor(f),u=f-i;
      line[x]+=amplitude*((1-u)*values[i]+u*values[(i+1)%frequency]);
    }
  }
  return line;
}

// Midpoint displacement on a cylindrical height field. Subdivide into
// triangular patches, alternating the diagonal to avoid a visible grid of ridges.
function crags(width,depth,profile,rnd) {
  const surface=new Float32Array((depth+1)*width);
  for(let x=0;x<width;x+=depth){
    surface[x]=-.06;
    surface[depth*width+x]=.58+.79*profile[x];
  }
  let rough=.137;
  for(let step=depth;step>1;step/=2){
    const half=step/2;
    for(let z=0;z<=depth;z+=step){
      const row=z*width;
      for(let x=0;x<width;x+=step){
        const next=x+step===width?0:x+step;
        surface[row+x+half]=.5*(surface[row+x]+surface[row+next])+rough*(rnd()-.5);
      }
    }
    for(let z=0;z<depth;z+=step){
      const i=z*width,j=(z+step)*width,k=(z+half)*width;
      for(let x=0;x<width;x+=step){
        const next=x+step===width?0:x+step;
        surface[k+x]=.5*(surface[i+x]+surface[j+x])+rough*(rnd()-.5);
        const centre=rnd()<.5?surface[i+x]+surface[j+next]:surface[j+x]+surface[i+next];
        surface[k+x+half]=.5*centre+rough*(rnd()-.5);
      }
    }
    rough*=.61;
  }
  return surface;
}

// Project from near to far, writing each visible texel at most once. Bake
// shading from the actual east and north slopes, not the silhouette alone.
function drawRidge(data,width,h,offset,relief,ink,haze,winter,rnd){
  const depth=width===1024?32:64;
  const land=crags(width,depth,relief,rnd);
  const crest=new Uint16Array(width);
  const hazeBias=ridge(width,rnd,18);
  for(let z=1;z<=depth;z++)for(let x=0;x<width;x++){
    const k=z*width+x,alt=land[k];
    const max=Math.min(h-4,Math.max(0,Math.round(h*alt)));
    if(max<crest[x])continue;
    const slope=(alt-land[k-width])*depth;
    const normal=(land[k+(x+1===width?1-width:1)]-land[k+(x===0?1-width:1)])*depth;
    const shade=(.6-normal*.72)/Math.sqrt(1+normal*normal+.25*slope*slope);
    const light=.89+.21*shade;
    const mist=clamp(.57-.76*alt+.17*hazeBias[x]+.027*(rnd()-.5),.05,.52);
    const frost=winter?clamp((alt-.557+.197*shade-.043*slope+.15*hazeBias[x])*8,0,.92):0;
    const dark=light*(1-frost)*(1-mist), white=(1-mist)*frost;
    const r=ink[0]*dark+220*white+haze[0]*mist;
    const g=ink[1]*dark+230*white+haze[1]*mist;
    const b=ink[2]*dark+245*white+haze[2]*mist;
    for(let y=crest[x];y<=max;y++){
      const j=4*(x+(offset+y)*width);
      data[j]=r;data[j+1]=g;data[j+2]=b;data[j+3]=255;
    }
    crest[x]=max+1;
  }
}

// Paint a full turn at build time. Ridges have their own scale, rock seams,
// drifting banks of mist and, in the north, exposed snow along their shoulders.
// The three strips share one alpha-tested draw, without a skybox replacement.
function mountainAtlas(name,width,h,seed){
  let state=seed;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const height=h*3,data=new Uint8Array(width*height*4),palette=SKYLINES[name];
  const haze=channels(palette[3]),winter=name==='snow';
  const city=['county','palace','citadel'].includes(name);
  for(let layer=0;layer<3;layer++){
    const forest=layer===2;
    const ink=channels(palette[layer]);
    const relief=ridge(width,rnd,forest?24:layer===1?15:10);
    const crest=new Int32Array(width),offset=layer*h;
    const background=new Uint32Array(data.buffer,4*offset*width,width*h);
    const pad=winter && !layer?haze:ink;
    background.fill(pad[0]+256*pad[1]+65536*pad[2]);
    if(!forest){
      drawRidge(data,width,h,offset,relief,ink,haze,winter && layer===0,rnd);
      continue;
    }
    for(let x=0;x<width;x++){
      const k=clamp((city?.33:.285)+relief[x]*.46,.12,.51);
      crest[x]=Math.floor(h*k);
      for(let y=0;y<=crest[x];y++){
        const mist=clamp(.67-y/h*1.14,.19,.71);
        const value=.81+.15*rnd()+.12*relief[x];
        const j=4*(x+(offset+y)*width);
        for(let c=0;c<3;c++)data[j+c]=ink[c]*value*(1-mist)+mist*haze[c];
        data[j+3]=255;
      }
    }
    const stroke=(x,y,shade,light=false)=>{
      if(y<0||y>=h-4)return;
      const j=4*((width+x)%width+(offset+y)*width);
      const mist=clamp(.63-y/h*.97,.18,.69);
      const k=shade*(1-mist);
      data[j]=light?208:ink[0]*k+haze[0]*mist;
      data[j+1]=light?142:ink[1]*k+haze[1]*mist;
      data[j+2]=light?78:ink[2]*k+haze[2]*mist;
      data[j+3]=255;
    };
    // Broken clumps of firs. Make the crowns asymmetric and leave slivers
    // of daylight between them, especially on the steeper slopes.
    for(let i=0;i<width*.61;i++){
      const x=Math.floor(rnd()*width),y=crest[x];
      const size=Math.ceil(h*(.015+rnd()*.071)),light=.95+.59*rnd();
      for(let j=0;j<size;j++){
        const r=Math.floor((size-j)*(.09+.16*rnd()));
        for(let k=-r;k<=r;k++)stroke(x+k,y+j,light+(k<0?.13:0));
      }
    }
    if(city){
      // Distant watch stations and roofed galleries. Paint the flared roof
      // corners, layered eaves and lit lattice windows in silhouette.
      const scale=width/3072;
      for(let i=0;i<39;i++){
        const hero=i%3===0;
        const x=Math.round((i+.3+.5*rnd())*width/39);
        const base=crest[x%width]-h*.071;
        const levels=hero?3+Math.floor(rnd()*2):1;
        const step=h*(hero?.075:.091)*(.85+.26*rnd()),radius=(hero?23:46)*scale*(.82+.46*rnd());
        const light=.88+.31*rnd();
        for(let l=0;l<levels;l++){
          const widthAt=radius*(1-l*.083);
          for(let dx=-Math.floor(widthAt);dx<=widthAt;dx++){
            const u=Math.abs(dx/widthAt),bottom=base+step*l;
            const top=bottom+step;
            const eave=top+step*(-.35+.22*u**4);
            const peak=top+step*(.21-.41*u+.13*u**7);
            for(let y=Math.floor(l?bottom:bottom-.22*h);y<peak;y++){
              const roof=y>=eave;
              if(!roof&&u>.69)continue;
              const lit=!roof&&name!=='county'&&y>top-.61*step&&y<top-.46*step&&
                Math.abs(dx)%Math.ceil(4*scale)<2*scale&&rnd()>.49;
              stroke(x+dx,y,light*(roof?.89:1.15),lit);
            }
          }
        }
        if(hero)for(let k=0;k<step;k++)stroke(x,Math.floor(base+step*levels+k),.95);
      }
    }
  }
  return {width,height,data};
}

export function horizonDetail(name,quality) {
  const {seed}=profile(name);
  const width=quality==='low'?1024:quality==='medium'?2048:3072;
  const h=width/16,panorama=mountainAtlas(name,width,h,seed);
  const positions=[],colors=[],indices=[],uvs=[],n=quality==='low'?64:128;
  for(const [layer,radius] of [127,77,48].entries()){
    const height=radius*[SKYLINES[name][4],SKYLINES[name][4]*.68,.38][layer];
    for(let i=0;i<=n;i++){
      const u=i/n,a=u*Math.PI*2,x=Math.sin(a)*radius,z=-Math.cos(a)*radius;
      const j=positions.length/3;
      positions.push(x,-1,z,x,height,z);
      colors.push(1,1,1,1,1,1);
      uvs.push(u,(layer+2/h)/3,u,(layer+1-2/h)/3);
      if(i)indices.push(j-2,j,j-1,j-1,j,j+1);
    }
  }
  return {positions,colors,indices,uvs,panorama};
}

// Latitude-dependent red, green and blue transmission at the zenith and
// horizon. Grade only the disposable decoded pixels, before they become a
// lighting cube, so reflective armour sees the same sky as the player.
const AIR = {
  county:  [[.87,.94,1],[1.12,.94,.73]],
  peach:   [[.87,.94,1],[1.03,.92,.88]],
  bamboo:  [[.69,.88,.91],[.86,1,.96]],
  snow:    [[.64,.79,.96],[.88,.93,1]],
  palace:  [[.45,.38,.72],[1.07,.68,.47]],
  pass:    [[.6,.78,.81],[.94,.99,.96]],
  depot:   [[.79,.83,.9],[1.05,.86,.7]],
  citadel: [[.28,.4,.61],[.76,.61,.65]]
};

export function gradePanorama({width,height,data},name) {
  const [top,rim]=AIR[name];
  for(let y=0;y<height;y++){
    const latitude=(y+.5)/height;
    const mix=clamp((latitude-.325)*6);
    const amount=clamp((.69-latitude)*6);
    if(!amount)break;
    const [red,green,blue]=top.map((v,i)=>1+amount*(v+mix*(rim[i]-v)-1));
    const end=(y+1)*width*4;
    for(let j=y*width*4;j<end;j+=4){
      data[j]=Math.min(255,red*data[j]);
      data[j+1]=Math.min(255,green*data[j+1]);
      data[j+2]=Math.min(255,blue*data[j+2]);
    }
  }
}
