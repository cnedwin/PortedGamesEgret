// Paint the jade court, footpath and meadow once into a portable RGBA texture.
// The centre gets 40 texels/metre. The outer 39 metres get eight. The change
// in density falls on existing grid lines, so UV interpolation stays exact.

export const edge=1024, middle=edge/2;
export const toPixel=v=>middle+Math.sign(v)*(Math.min(5,Math.abs(v))*40+Math.max(0,Math.abs(v)-5)*8);
const toWorld=u=>Math.sign(u)*(Math.min(200,Math.abs(u))/40+Math.max(0,Math.abs(u)-200)/8);
const { cos,sin,abs,PI }=Math;
const TAU=PI*2;
const white=0xfff4d7, butter=0xffdf94, amber=0xcb9147, ocean=0x5bbaac, jade=0x80dac7;

// Radial folds give each jade petal a raised pale edge and a warm inlay.
// The outer petals line up with the small round beads and cloud curls.
function lotus(r,a) {
  const c=cos(8*a), f=cos(16*a);
  if(r<.67)return 0xffebbf;
  if(r<.73)return amber;
  if(r<.81)return butter;
  if(r<2.38) {
    const lobe=r-.55*c;
    const outside=r-.29*f;
    if(lobe<1.66){
      if(lobe>1.57)return butter;
      if(c>.984&&r<1.68)return 0xf1c378;
      if(c>.77&&r<1.42-.45*(1-c))return 0xffd9a8;
      return c>.9?0xffeac3:white;
    }
    if(lobe<1.72)return amber;
    if(outside<1.94)return 0xbce6ce;
    if(outside<2.02)return white;
    return jade;
  }
  if(r<2.43)return ocean;
  if(r<2.53)return white;
  if(r<2.61)return amber;
  if(r<2.67)return butter;
  if(r<3.39) {
    // Repeated pairs of inlaid curls, drawn in one folded angular sector.
    const angle=abs((a+PI+PI/8)%(PI/4)-PI/8);
    const x=angle*3, y=r-3;
    const d=Math.sqrt((x-.46)**2+y*y);
    if(d<.057)return amber;
    if(d<.107)return butter;
    if(d>.17&&d<.24 && (x<.55||y>0))return white;
    if(x>.46&&abs(y-.21+.86*(x-.46)**2)<.033)return white;
    if((1.18-x)*1.18+abs(y)<.15)return butter;
    return r<2.75||r>3.31?ocean:jade;
  }
  if(r<3.47)return amber;
  if(r<3.57)return butter;
  if(r<3.84)return cos(24*a)>.99?0xa2c8b8:white;
  if(r<3.89)return 0x819f9d;
  if(r<3.99)return 0xeac391;
  return 0x9ca889;
}

export function gardenPixels() {
  const data=new Uint8Array(edge*edge*4);
  let seed=44867;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const at=Float32Array.from({length:edge},(_,i)=>toWorld(i+.5-middle));
  for(let j=0;j<edge;j++){
    const z=at[j], v=cos(1.7*z)+.3*sin(z*4.41);
    for(let i=0;i<edge;i++){
      const x=at[i], k=(j*edge+i)*4, r2=x*x+z*z;
      const wash=sin(2.21*x+v)*cos(1.2*z-.33*x)+.52*cos(5.87*z+3*x);
      const grain=Math.min(248,231+10*wash+random()*12);
      if(r2<4.09**2){
        // Four subpixel samples smooth the inlay even in the close portrait view.
        let red=0,green=0,blue=0;
        for(let n=0;n<4;n++){
          const u=x+((n&1)-.5)*.0125, v=z+((n>>1)-.5)*.0125;
          const rgb=lotus(Math.sqrt(u*u+v*v),Math.atan2(v,u));
          red+=rgb>>16;green+=(rgb>>8)&255;blue+=rgb&255;
        }
        const shade=(grain+7)/1020;
        data[k]=red*shade;data[k+1]=green*shade;data[k+2]=blue*shade;
      } else {
        const border=r2<22 ? Math.min(1,.65+(r2-16.7)*.071) : 1;
        data[k]=grain*border;data[k+1]=(grain+4)*border;data[k+2]=grain*border;
      }
      data[k+3]=255;
    }
  }
  function stamp(x,z,rx,rz,a,rgb,opacity){
    const reach=Math.max(rx,rz), x1=Math.ceil(toPixel(x+reach)), z1=Math.ceil(toPixel(z+reach));
    const c=cos(a), s=sin(a);
    for(let j=Math.floor(toPixel(z-reach));j<z1;j++)for(let i=Math.floor(toPixel(x-reach));i<x1;i++){
      const dx=at[i]-x,dz=at[j]-z, d=((c*dx+s*dz)/rx)**2+((c*dz-s*dx)/rz)**2;
      if(d>=1)continue;
      const f=opacity*Math.min(1,(1-d)*3), k=4*(j*edge+i);
      data[k]+=((rgb>>16)-data[k])*f;
      data[k+1]+=(((rgb>>8)&255)-data[k+1])*f;
      data[k+2]+=((rgb&255)-data[k+2])*f;
    }
  }
  // Broken canopies cast soft pools of periwinkle across the meadow. A
  // second rim of warm flecks reads as sun shafts even with shadows disabled.
  for(let i=0;i<27;i++){
    const a=i*2.4, r=7+random()*27, x=r*cos(a), z=r*sin(a);
    stamp(x,z,5.6,3.15,-.61,0x376593,.22);
    for(let j=0;j<19;j++){
      const t=random()*TAU, u=4.2*random(), d=.64+random()*1.5;
      const dx=u*cos(t)-u*sin(t)*.32, dz=.73*u*sin(t);
      stamp(x+dx,z+dz,d,d*.64,-.61,0x36629f,.105);
      stamp(x+dx+d,z+dz-.21,d*.22,d*.147,-.61,0xfff5b0,.49);
    }
  }
  // A procession of carved, gilded scallop tiles leads from the pearl court
  // to the ring path. Use the same three axes as the island vertex colours.
  for(let j=0;j<3;j++){
    const a=j*TAU/3-PI/2, dx=cos(a),dz=sin(a);
    for(let i=0;i<9;i++){
      const d=4.78+i*1.47, x=dx*d,z=dz*d;
      stamp(x,z+.11,.94,1.16,a,0x6c6252,.82);
      stamp(x,z,.92,1.16,a,0xffde88,.98);
      stamp(x,z,.79,1.02,a,0xbb976d,.91);
      stamp(x,z,.72,.94,a,0xfff9e1,1);
      for(const side of [-1,1]) {
        const u=x+dz*1.25*side,v=z-dx*1.25*side;
        stamp(u,v,.46,.25,a,0x5a5d47,.81);
        stamp(u,v-.074,.39,.215,a,0xffe1a0,1);
      }
    }
  }
  // Small leaflets and glints between the taller tufts.
  for(let i=0;i<3250;i++){
    const a=random()*TAU,r=4.25+Math.sqrt(random())*30;
    const x=r*cos(a), z=r*sin(a), t=random()*PI;
    stamp(x,z,.154+random()*.106,.085,t,0x599a8d,.52);
    stamp(x+.06,z+.07,.128,.085,t+1.3,0xfffacc,.79);
  }
  // Broken groups of sun-bleached stones follow the original path on the island.
  for(let i=0;i<87;i++){
    const a=i*TAU/87,r=18+1.8*sin(3*a)+.8*sin(5*a)+.26*cos(4.71*i);
    const x=r*cos(a),z=r*sin(a), rotation=a+.3*cos(i*2.37), w=.54+random()*.44;
    if(i%7===5||i%17===2)continue;
    stamp(x,z+.09,w+.084,.66,rotation,0x755343,.79);
    stamp(x,z,w+.065,.637,rotation,0xffcf75,.9);
    stamp(x,z,w,.54,rotation,0xfff5df,.99);
  }
  // Clusters of fallen blossom set the scale beside the larger 3D flowers.
  for(let i=0;i<330;i++){
    const a=random()*TAU,r=3.93+random()**1.3*26;
    for(let j=0;j<4;j++){
      const x=r*cos(a)+random()-.5,z=r*sin(a)+random()-.5;
      stamp(x,z,.065+random()*.071,.045+random()*.032,random()*PI,j%2?0xffbec9:0xfff1cf,.86);
    }
  }
  return data;
}
