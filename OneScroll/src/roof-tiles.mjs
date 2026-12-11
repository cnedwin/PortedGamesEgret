import { createGeometry3D } from '@egret/engine/world3d';

// Closed rings share the hip vertices. Tile rolls and the swept eave are
// modelled in the slope itself, so thin overlay strips cannot shimmer.
export function tiledRoof(width, depth, rise) {
  const positions = [], indices = [], colors = [];
  const peak = Math.min(.41, width*.073);
  const long = Math.min(29, Math.ceil(width/.193))*3;
  const short = Math.min(15, Math.ceil(depth/.255))*3;
  const perimeter = 2*(long+short);
  const rows = Math.max(5,Math.min(9,Math.round(depth*2.6)));
  const vert = (x,y,z,tone) => {
    positions.push(x,y,z);
    colors.push(tone, tone*.995, tone*.96);
  };
  for(let row=0;row<=rows+1;row++) {
    const v = Math.min(row/rows,1), skirt = row>rows;
    const halfW = width*(.298+.202*v), halfD=.046+(depth*.5-.046)*v;
    for(let side=0;side<4;side++) {
      const count = side%2 ? short : long;
      for(let i=0;i<count;i++) {
        const u=i*2/count-1;
        const x = [u,1,-u,-1][side]*halfW, z = [1,-u,-1,u][side]*halfD;
        const corner = Math.abs(u)**6;
        const sweep = peak*corner*v**3;
        const course = Math.pow(1-v,1.74)*rise;
        const roll = [.038,.008,.004][i%3]*(side%2?v:1);
        const hip = i===0 ? .064 : 0;
        const value = (i===0?1.76:[1.44,.57,.77][i%3])*(.99+.13*Math.sin(Math.floor(i/3)*17+side))*(row%2?.94:1.09);
        const height = skirt ? sweep-.095 : course+sweep+roll+hip+(row%2?.009:0);
        vert(x,height,z,skirt?.31:value);
      }
    }
  }
  for(let row=0;row<=rows;row++) {
    for(let i=0;i<perimeter;i++) {
      const a=row*perimeter+i, b=row*perimeter+(i+1)%perimeter;
      indices.push(a,a+perimeter,b,b,a+perimeter,b+perimeter);
    }
  }
  const top=positions.length/3, base=(rows+1)*perimeter;
  vert(0,rise+.057,0,.91);
  vert(0,-.11,0,.25);
  for(let i=0;i<perimeter;i++) {
    const j=(i+1)%perimeter;
    indices.push(top,i,j,top+1,base+j,base+i);
  }
  return createGeometry3D({positions,indices,colors});
}

// At this scale the turn of each corner and its contrasting edge read
// more clearly than a stack of narrow rails cutting across a cone.
export function pagodaEaves(width, spire) {
  const positions=[], colors=[], indices=[];
  const strips=15, perimeter=8*strips, half=Math.PI/8;
  for(let row=0;row<=5;row++) {
    const t=Math.min(1,row/4);
    const radius=width*((spire?.048:.237)*(1-t)+.509*t);
    for(let k=0;k<perimeter;k++){
      const j=k%strips, fac=Math.floor(k/strips)*Math.PI/4, u=j*2/strips-1;
      const a=radius*Math.sin(half)*u, b=radius*Math.cos(half);
      const roll=[.017,.002,0][j%3]*(.38+.62*t);
      const corner=.041*width*Math.abs(u)**7*t*t;
      const h=(spire?.61:.326)*((1-t)**1.48)+corner;
      positions.push(a*Math.cos(fac)+b*Math.sin(fac),h+(row===5?-.061:roll),b*Math.cos(fac)-a*Math.sin(fac));
      const tint=row===5?.45:j===0?1.78:[1.31,.83,.59][j%3];
      colors.push(tint,tint,tint*.96);
      if(row===5) continue;
      const start=row*perimeter+k, next=row*perimeter+(k+1)%perimeter;
      indices.push(start,start+perimeter,next,next,start+perimeter,next+perimeter);
    }
  }
  return createGeometry3D({positions,colors,indices});
}
