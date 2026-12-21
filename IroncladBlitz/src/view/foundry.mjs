// Original miniature battlefield scenery. The ground texture covers the whole
// arena once, with expansion joints and service roads aligned in world metres.
import { Texture3D } from '@egret/engine/world3d';
import { HALF_W, HALF_H } from '../sim/destructible.mjs';
import { noiseSource } from './finishes.mjs';
import { metalwork, SIDES, TAU } from './workshop.mjs';

const dark=0x182331, gun=0x344351, steel=0x859198, paint=0xc48c39;
const ice=0xbce9f9, aqua=0x22d6ed;

export function pavement() {
  const rand=noiseSource(547), scale=26, width=HALF_W*2*scale, height=HALF_H*2*scale;
  const data=new Uint8Array(width*height*4);
  const patches=Float32Array.from({length:256*256},()=>rand()-0.5);
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y),u=x-i,v=y-j;
    const k=(j&255)*256+(i&255);
    return ((1-u)*patches[k]+u*patches[k+1])*(1-v)+((1-u)*patches[k+256]+u*patches[k+257])*v;
  }
  for(let i=0;i<height;i++) {
    const z=HALF_H-(i+0.5)/scale;
    for(let j=0;j<width;j++) {
      const x=(j+0.5)/scale-HALF_W, dx=Math.abs(x), dz=Math.abs(z);
      const xJoint=Math.abs(dx%3.4-1.7),zJoint=Math.abs(dz%3.25-1.625);
      const road=Math.min(Math.abs(dx-7.2),Math.abs(z-2.79));
      const edge=Math.min(HALF_W-dx,HALF_H-dz);
      const wear=noise(j*0.022,i*0.022)*30 + noise(j*0.159,i*0.159)*22;
      const grit=(rand()-0.5)*24;
      let value=128+wear+grit+noise(j*0.006,i*0.006)*29;
      const panel=patches[300+Math.floor(z/3.25+0.5)*16+Math.floor(x/3.4+0.5)];
      value+=panel*11;
      if (Math.min(xJoint,zJoint)<0.021) value-=32;
      else if(Math.min(xJoint,zJoint)<0.055) value+=9;
      if(xJoint+zJoint<0.225) value-=17;
      const roadEdge=Math.abs(road-1.54);
      if(road<1.54) value-=17;
      if(Math.abs(road-0.583)<0.164) value-=10;
      if(edge<0.49) value-=35*(1-edge/0.49);
      if((road<0.048&&(dx+dz)%1.36<0.69)&&wear+grit>-5) value+=44;
      // Stencilled intersections, patch repairs and worn service-bay markings.
      const across = Math.abs(z-2.79);
      const along = Math.abs(dx-7.2);
      if (along<1.31 && across>1.7 && across<2.07 && (dx%0.48)<0.29 && wear>-4) value+=40;
      if (along<1.26 && Math.abs(dz-7.42+along*0.45)<0.093 && wear+grit>1) value+=47;
      if (edge<1.25 && edge>0.7 && (dx+dz*0.75)%0.65<0.29) value-=24;
      if (xJoint<0.19 && zJoint<0.19) value-=31;
      const stripe=(roadEdge<0.035||Math.abs(edge-0.392)<0.061)&&wear+grit>-8;
      const drain=edge<0.213 && (dx+dz)%0.24<0.11;
      const k=(i*width+j)*4;
      data[k]=stripe ? 223 : drain ? 55 : value;
      data[k+1]=stripe ? 171 : drain ? 55 : value;
      data[k+2]=stripe ? 83 : drain ? 55 : value;
      data[k+3]=255;
    }
  }
  return new Texture3D({width,height,data});
}

export function barricade(metal) {
  const b=metalwork(), p=b.plate;
  if(metal) {
    p(0xb5c6ce,0,0,0,0.981,0.686,0.979,0.051,0,0,0.046);
    p(0x859198,0,0.345,0,0.789,0.016,0.774,0.083);
    p(0xa3bdc9,0,0.355,0,0.671,0.008,0.673,0.068);
    // A milled strip and pair of recessed fasteners in the instanced mesh.
    for (const s of SIDES) {
      p(0xffffff,0,.358,.41*s,.87,.024,.09);
      p(0x24364d,0,.361,.325*s,.84,.02,.037);
      b.drum(dark,s*.244,.371,0,.097,.025,'y',6);
      b.drum(0xfaffff,s*.244,.393,0,.062,.028,'y',6);
    }
    for(const s of SIDES) {
      p(0x91a5b2,0,0.359,s*0.193,0.5,0.006,0.058);
      p(0x82939e,s*0.491,0,0,0.011,0.119,0.83);
      p(0x82939e,0,0,s*0.491,0.83,0.119,0.011);
    }
  } else {
    // Hand-clipped capstones over a darker mortar bed.
    p(0x95867c,0,0,0,0.943,0.701,0.948);
    for(const s of SIDES) {
      p(s>0?0xe9dacf:0xfffcfa,0,s*0.176,0,0.978,0.333,0.981,0,0,0,0.036);
    }
  }
  return b.finish();
}

export function outpost() {
  const b=metalwork(), p=b.plate;
  p(0x233140,0,-1.7,0,176,0.5,186);
  // Recessed pump decks, inspection lights and service catwalks. Keep them
  // below the sightline of the near wall and in the same static draw.
  for (const s of SIDES) {
    const light = s > 0 ? 0x62e4f5 : 0xff9e44;
    for (const offset of [19.07,22.65,23.09]) {
      b.drum(offset===22.65?0x89543d:gun,0,-0.39,s*offset,0.24,49,'x',8);
    }
    for (let i=-2; i<=2; i++) {
      const x=i*8, z=s*20.835;
      p(gun,x,-0.8,z,7.94,0.95,6.31,0.41);
      for (const sign of SIDES) {
        p(dark,x+sign*2.91,0.17,z,1.44,1.05,3.61,0.14);
        p(steel,x+sign*2.91,0.71,z,1.19,0.055,3.18);
        for(let j=-2;j<=2;j++) p(gun,x+sign*2.91,0.77,z+j*0.57,1.06,0.11,0.336);
        p(light,x+sign*2.91,0.82,z-s*1.51,0.84,0.115,0.122);
      }
      b.arc(steel,x,1.881,z,1.25,0.103,0,TAU,24);
      for(let j=0;j<8;j++) {
        const a=TAU*j/8;
        p(gun,x+Math.cos(a)*0.815,1.895,z+Math.sin(a)*0.815,0.91,0.045,0.31,0,0,0.38-a);
      }
      b.drum(paint,x,2.052,z,0.218,0.047,'y',8);
      for(let j=-3;j<=3;j++) {
        p(j===0?paint:gun,x+j*0.94,-0.13,s*25.4,0.87,1.88,2.71);
        p(j===0?light:dark,x+j*0.94,0.823,s*25.4,0.74,0.036,0.24);
      }
      // Rail lamps pick out the boundaries of the playable field.
      p(light,x,1.371,s*(HALF_H+0.618),1.073,0.043,0.154);
    }
    for (let i=-2;i<=2;i++) {
      const x=s*21.46,z=i*5.28;
      p(gun,x,0,z,2.78,2.49,4.85,0.25);
      p(dark,x,1.26,z,2.47,0.117,4.23,0.16);
      for(const t of SIDES) {
        p(t===1?steel:paint,x,1.34,z+t*1.67,2.13,0.077,0.235);
        p(steel,x+t*0.844,1.347,z,0.1,0.068,3.21);
      }
      for(let j=0;j<4;j++) p(gun,x,1.37,z-0.95+j*0.637,1.32,0.12,0.375);
    }
  }
  for(const s of SIDES) {
    for(let i=0;i<19;i++) {
      const x=(i-9)*2;
      p(gun,x,0.537,s*(HALF_H+0.598),1.964,1.457,1.182,0.083,0,0,0.076);
      p(dark,x,1.291,s*(HALF_H+0.616),1.762,0.065,0.81);
      for(const t of SIDES) p(i%3===0?paint:steel,x+t*0.727,1.34,s*(HALF_H+0.628),0.214,0.087,0.866);
      p(i%4===0?paint:gun,x,1.33,s*(HALF_H+0.608),1.076,0.047,0.222);
      if(i%2===0) p(dark,x,0.173,s*16.81,3.787,1.592,3.595,0.181,0,0,0.11);
      if(i%4===1) {
        b.drum(gun,x,0.168,s*20.835,1.583,3.142,'y',16);
        b.drum(dark,x,1.789,s*20.835,1.432,0.165,'y',16);
        b.drum(gun,x,1.928,s*20.835,0.347,0.234,'y',8);
      }
      for(let j=0;j<4;j++) p(gun,x-0.765+0.51*j,0.994,s*16.81,0.253,0.128,3.081);
    }
    for(let i=0;i<13;i++) {
      const z=(i-6)*2;
      p(gun,s*(HALF_W+0.597),0.552,z,1.162,1.48,1.943,0.061,0,0,0.061);
      p(dark,s*(HALF_W+0.612),1.306,z,0.774,0.053,1.723);
      p(i%3===0?paint:steel,s*(HALF_W+0.612),1.341,z,0.195,0.051,1.329);
      p(dark,s*(HALF_W+2.806),-0.113,z,2.712,2.161,1.956,0.09);
      for(let j=0;j<3;j++) p(gun,s*(HALF_W+2.758),0.99,z-0.639+j*0.637,2.201,0.109,0.341);
    }
    for(let j=0;j<3;j++) {
      b.drum(j===1?0x563e2b:gun,0,-0.177,s*(14.598+j*0.271),0.125,43,'x',8);
      b.drum(j===1?0x563e2b:gun,s*(18.425+j*0.286),-0.221,0,0.122,37,'z',8);
    }
  }
  return b.finish();
}

export function foliage() {
  const b=metalwork(), rand=noiseSource(447);
  const palette=[0x3c6537,0x4e7a3d,0x759542,0x889b46,0x33593b,0x245343];
  for(let j=0;j<13;j++) {
    const r=j===0 ? 0 : 0.462+rand()*0.337;
    const a=TAU*j/12, x=r*Math.cos(a),z=r*Math.sin(a);
    const w=0.251+rand()*0.133,h=(j===0?1.14:0.43)+rand()*0.407;
    b.drum(0x214632,x,0.175,z,w,0.34,'y',7,w*0.89);
    for(let i=0;i<11;i++){
      const t=TAU*i/11,c=Math.cos(t),s=Math.sin(t),d=rand()*w+0.139;
      const base=[x,0.029,z],tip=[x+c*d,h*(1.29-d),z+s*d];
      const left=[x+c*d*0.73-s*0.138,h*0.45,z+s*d*0.73+c*0.138];
      const right=[x+c*d*0.73+s*0.138,h*0.45,z+s*d*0.73-c*0.138];
      const mid=[x+c*d*0.646,h*0.613,z+s*d*0.646];
      const color=palette[Math.floor(rand()*palette.length)];
      b.face([base,left,mid],color,0.61);
      b.face([base,mid,right],color,0.8);
      b.face([mid,left,tip],color,0.88);
      b.face([mid,tip,right],color,1.16);
    }
  }
  return b.finish();
}

export function fuelDrum() {
  const b=metalwork(), d=b.drum, p=b.plate;
  d(0xb82e15,0,0,0,0.472,1.161,'y',16);
  for (const y of [-0.545,-0.25,0.25,0.545]) d(dark,0,y,0,0.491,0.069,'y',16);
  d(0xe3882d,0,0,0,0.478,0.332,'y',16);
  d(steel,0,0.585,0,0.472,0.028,'y',16);
  d(0xff3315,0,0.606,0,0.435,0.028,'y',16);
  d(dark,0,.628,0,.4,.016,'y',16);
  b.face([[0,.64,-.395],[-.355,.64,.225],[.355,.64,.225]],0xffde32,1.8);
  p(0x14151b,0,.655,-.066,.084,.018,.251);
  d(0x14151b,0,.656,.146,.05,.018,'y',8);
  return b.finish();
}

export function commandPost() {
  const b=metalwork(), d=b.drum, p=b.plate;
  p(dark,0,0.151,0,1.878,0.302,1.878,0.234,0,0,0.071);
  d(gun,0,0.358,0,0.938,0.345,'y',8);
  d(steel,0,0.574,0,0.764,0.096,'y',16);
  d(dark,0,0.641,0,0.691,0.053,'y',16);
  d(aqua,0,0.679,0,0.523,0.049,'y',16);
  d(dark,0,0.727,0,0.384,0.065,'y',16);
  for(const s of SIDES) for(const t of SIDES) {
    const x=s*0.722,z=t*0.722;
    p(0x285488,x,0.47,z,0.419,0.682,0.416,0.064,0,0,0.043);
    p(steel,x,0.838,z,0.393,0.08,0.387,0.082);
    p(gun,x,0.927,z,0.301,0.159,0.296,0.045);
    p(ice,x,1.032,z,0.174,0.055,0.174,0.034);
    p(aqua,x,0.492,z+t*0.212,0.093,0.397,0.021);
  }
  return b.finish();
}

export function sightRing() {
  const b=metalwork();
  b.arc(0xffffff,0,0,0,0.612,0.071);
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    b.plate(0xffffff,0.708*Math.cos(a),0,0.708*Math.sin(a),0.316,0.024,0.067,0,0,-a);
  }
  return b.finish();
}


export function factionBrackets() {
  const b=metalwork();
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    b.arc(0xffffff,0,0,0,1.025,0.069,a+0.22,a+1.351,8);
  }
  b.face([[1.13,0,-0.235],[1.13,0,0.235],[1.424,0,0]],0xffffff);
  return b.finish();
}
