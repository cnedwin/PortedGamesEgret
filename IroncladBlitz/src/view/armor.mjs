// The vehicle points along +X. These dimensions are in the same metres as the simulation.
// Treads, gun slide, hull and turret are separate batches so the moving parts stay rigid.
import { metalwork, SIDES, TAU } from './workshop.mjs';

const black = 0x181f27, rubber = 0x273039, iron = 0x404d56, steel = 0x748692;
const edge = 0xb4c3c5, ivory = 0xf4e9cb, brass = 0xe89231;
const halfRun = 0.587, radius = 0.192;
export const chainLength = 4*halfRun + TAU*radius;
export const shoeCount = 38;

export function trackShoe(close) {
  const b = metalwork();
  b.plate(iron,0,0,0,0.084,0.032,0.322);
  if (!close) return b.finish();
  b.plate(black,0,0.021,0,0.062,0.018,0.222);
  b.plate(steel,0,0.031,0,0.018,0.009,0.296);
  for (const s of SIDES) b.plate(steel,0,0.004,s*0.142,0.05,0.045,0.041);
  return b.finish();
}

// The upper run moves forward, the contact run backwards. A turn adds opposite
// travel to the two chains. Matrices use the same positive scale on both sides.
export function syncShoes(mesh, travel, turn) {
  const matrices=mesh.instanceMatrices;
  let k=0;
  for (const s of SIDES) {
    const offset = (travel-s*turn*0.56) % chainLength + chainLength;
    for (let i=0; i<shoeCount; i++) {
      const t=(i*chainLength/shoeCount+offset)%chainLength;
      let angle,x;
      if (t<2*halfRun) { angle=0; x=t-halfRun; }
      else if (t<chainLength/2) { angle=-(t-2*halfRun)/radius; x=halfRun-radius*Math.sin(angle); }
      else if (t<chainLength/2+2*halfRun) { angle=-Math.PI; x=halfRun-(t-chainLength/2); }
      else { angle=(chainLength-t)/radius; x=-halfRun-radius*Math.sin(angle); }
      const u=Math.cos(angle), v=Math.sin(angle);
      matrices[k]=u;
      matrices[k+1]=v;
      matrices[k+4]=-v;
      matrices[k+5]=u;
      matrices[k+10]=1;
      matrices[k+12]=x;
      matrices[k+13]=0.229+radius*u;
      matrices[k+14]=s*0.56;
      matrices[k+15]=1;
      k+=16;
    }
  }
  mesh.instanceVersion++;
}

function runningGear(b,s,close) {
  const z=s*0.56;
  b.plate(black,0,0.23,z,1.22,0.362,0.26);
  for (let i=-2; i<=2; i++) {
    const outer=Math.abs(i)===2,x=i*0.294,y=outer?0.226:0.193,r=outer?0.173:0.145;
    b.drum(rubber,x,y,z,r,0.279,'z',close?18:8);
    b.drum(steel,x,y,s*0.705,r*0.83,0.026,'z',close?16:8);
    b.drum(iron,x,y,s*0.722,r*0.68,0.015,'z',close?16:6);
    if (!close) continue;
    b.drum(black,x,y,s*0.733,r*0.51,0.012,'z',16);
    b.drum(steel,x,y,s*0.741,r*0.32,0.023,'z',8);
    b.drum(outer?brass:rubber,x,y,s*0.756,r*0.2,0.014,'z',8);
    for (let j=0; j<8; j++) {
      const a=TAU*j/8;
      b.drum(edge,x+r*0.60*Math.cos(a),y+r*0.60*Math.sin(a),s*0.733,0.009,0.013,'z',6);
    }
  }
}

function hull(tank,heavy,close) {
  const b=metalwork(), { plate:p, drum:d }=b;
  const body=paintCode(tank), trim=tank.accent;
  p(iron,-0.01,0.262,0,1.44,0.265,0.91,0.11,0,0,0.04);
  p(body,-0.045,0.426,0,1.41,0.19,0.966,0.112,0,0,0.029);
  p(body,0.621,0.402,0,0.394,0.131,0.868,0.07,-0.404,0,0.026);
  p(black,0.798,0.29,0,0.065,0.09,0.769,0.02);
  d(black,-0.065,0.538,0,0.428,0.06,'y',20);
  d(steel,-0.065,0.57,0,0.381,0.038,'y',20);
  for (const s of SIDES) {
    runningGear(b,s,close);
    // Modular track skirts, exposed tow ears and sloped headlights.
    p(black,-0.036,0.455,s*0.574,1.51,0.072,0.39,0.049);
    for (let i=-1;i<=1;i++) {
      const x=i*0.49-0.04;
      p(body,x,0.506,s*0.572,0.478,0.095,0.389,0.041,0,0,close?0.015:0);
      p(body,x,0.415,s*0.747,0.458,0.19,0.074,0.024,0,0,close?0.015:0);
      if (close) {
        p(iron,x,0.341,s*0.787,0.361,0.021,0.012);
        for (const dx of [-0.156,0.156]) {
          d(edge,x+dx,0.462,s*0.785,0.014,0.019,'z',6);
          p(steel,x+dx,0.555,s*0.701,0.04,0.012,0.067);
        }
      }
    }
    p(trim,0.49,0.425,s*0.787,0.071,0.151,0.008,0,-0.22);
    p(whiteStripe(tank),0.605,0.425,s*0.787,0.033,0.151,0.008,0,-0.22);
    p(body,0.725,0.456,s*0.573,0.154,0.119,0.334,0.032,-0.475,0,0.02);
    p(black,0.756,0.483,s*0.58,0.109,0.087,0.234,0.012,-0.32);
    p(edge,0.807,0.469,s*0.58,0.022,0.065,0.203,0,-0.32);
    p(black,-0.536,0.552,s*0.564,0.316,0.018,0.246,0.017);
    if (close) {
      for (let i=0;i<7;i++) p(steel,-0.659+i*0.04,0.564,s*0.564,0.016,0.012,0.217,0,0.26);
      p(iron,0.795,0.287,s*0.291,0.109,0.123,0.083,0.01,0,0,0.012);
      d(brass,0.854,0.267,s*0.291,0.031,0.106,'z',10);
      p(trim,0.626,0.478,s*0.251,0.311,0.008,0.057,0,-0.404);
      d(iron,-0.721,0.526,s*0.349,0.07,0.158,'x',12);
      d(black,-0.806,0.526,s*0.349,0.055,0.022,'x',12);
      for (let j=0;j<3;j++) p(steel,0.746,0.43,s*(0.047+0.052*j),0.074,0.016,0.02,0,-0.404);
    }
    if (heavy) {
      p(iron,0.884,0.254,s*0.399,0.144,0.417,0.818,0.029,0.241,0.131*s,0.023);
      p(body,0.934,0.294,s*0.397,0.079,0.281,0.751,0.018,0.241,0.131*s,0.02);
      p(edge,0.994,0.095,s*0.397,0.063,0.086,0.811,0,0.22,0.131*s);
      for (let i=0;i<4;i++) p(black,1.005-i*0.023,0.269,s*(0.116+0.181*i),0.056,0.289,0.048,0,0.241);
    }
  }
  p(black,-0.75,0.391,0,0.052,0.176,0.565);
  return b.finish();
}

function paintCode(tank) {
  if (tank.color===0x2979ff) return 0x285e9b;
  if (tank.color===0xd9822b) return 0xa65c23;
  if (tank.color===0x00b8d4) return 0x177d8a;
  if (tank.color===0xd83b2d) return 0xa63125;
  if (tank.color===0x8fa3b8) return 0x565a61;
  return tank.color;
}

function whiteStripe(tank) {
  return tank.team==='enemy'?0xff4433:ivory;
}

function turret(tank,heavy,close) {
  const b=metalwork(),{plate:p,drum:d}=b;
  const body=paintCode(tank), trim=tank.accent;
  const rail=tank.chassis==='phantom'||tank.archetype==='stealth';
  const fuel=tank.chassis==='badger'||tank.archetype==='demo';
  const n=close?20:10;
  // Tapered cast turret with a hexagonal wedge front, bustle rack and roof hatch.
  const rim=(y,w,a,f,t)=>[[-a+0.116,y,-w],[f-t,y,-w],[f,y,-w*0.46],[f,y,w*0.46],
    [f-t,y,w],[-a+0.116,y,w],[-a,y,w-0.119],[-a,y,-w+0.119]];
  b.loft([rim(0.003,0.318,0.455,0.34,0.15),rim(0.075,0.413,0.512,0.423,0.17),
    rim(0.154,0.423,0.512,0.434,0.181),rim(0.356,0.338,0.471,0.312,0.163),
    rim(0.375,0.318,0.45,0.289,0.161)],body,[0.58,0.87,1,1.36]);
  p(iron,-0.544,0.204,0,0.189,0.271,0.621,0.043,0,0,0.022);
  p(black,-0.53,0.35,0,0.112,0.039,0.579,0.018);
  p(black,0.365,0.192,0,0.221,0.279,heavy?0.673:0.37,0.044,0,0,0.035);
  for(const s of SIDES) {
    p(body,-0.113,0.173,s*0.392,0.648,0.193,0.087,0.039,0,0,0.02);
    p(trim,0.217,0.2,s*0.364,0.078,0.176,0.109,0.018,0,s*0.573,0.012);
    if (rail) {
      p(iron,-0.173,0.276,s*0.415,0.763,0.132,0.154,0.057,-0.18,0,0.026);
      p(trim,-0.376,0.42,s*0.412,0.346,0.073,0.108,0.033,-0.29);
    } else if (fuel) {
      const z=s*0.394;
      d(iron,-0.34,0.325,z,0.137,0.544,'x',n);
      d(0xf59c29,-0.367,0.325,z,0.139,0.477,'x',n);
      for(const x of [-0.511,-0.171]) d(black,x,0.325,z,0.146,0.048,'x',n);
      d(edge,-0.631,0.325,z,0.073,0.086,'x',10);
    } else {
      p(iron,-0.326,0.209,s*0.436,0.227,0.138,0.084,0.026,0,0,0.017);
      if(close) {
        for(let i=0;i<3;i++) {
          const x=-0.402+i*0.069;
          d(steel,x,0.267,s*0.458,0.032,0.139,'y',8);
          d(black,x,0.338,s*0.458,0.022,0.009,'y',8);
        }
        // Paired unit chevrons made from enamel inlays on the turret cheeks.
        for(const x of [-0.081,0.028]) {
          p(ivory,x,0.207,s*0.438,0.031,0.089,0.007,0,0.6);
          p(ivory,x,0.138,s*0.438,0.031,0.089,0.007,0,-0.6);
        }
      }
    }
    p(whiteStripe(tank),0.049,0.377,s*0.21,0.402,0.009,0.037);
    p(black,0.18,0.379,s*0.175,0.143,0.073,0.166,0.026,-0.077,0,0.014);
    if(close) {
      for(const x of [-0.155,0.159]) d(edge,x,0.174,s*0.442,0.015,0.012,'z',6);
      for(let i=0;i<5;i++) p(black,-0.64,0.136+i*0.034,s*0.161,0.02,0.016,0.215);
    }
  }
  d(black,-0.133,0.393,-0.015,0.186,0.047,'y',n);
  d(steel,-0.133,0.428,-0.015,0.165,0.033,'y',n);
  d(body,-0.133,0.45,-0.015,0.149,0.025,'y',n);
  if(close) {
    for(let i=0;i<8;i++) d(edge,-0.133+0.126*Math.cos(TAU*i/8),0.465,-0.015+0.126*Math.sin(TAU*i/8),0.011,0.015,'y',6);
    p(iron,-0.139,0.476,-0.015,0.041,0.027,0.129);
    d(iron,-0.386,0.419,-0.188,0.041,0.108,'y',10);
    d(black,-0.386,0.598,-0.188,0.009,0.317,'y',8,0.004);
    d(trim,-0.386,0.751,-0.188,0.009,0.039,'y',8);
    p(black,-0.361,0.404,0.164,0.119,0.078,0.173,0.012);
    p(steel,-0.361,0.454,0.164,0.146,0.023,0.181,0.012);
  }
  return b.finish();
}

function weapon(tank,heavy,close) {
  const b=metalwork(), {plate:p,drum:d}=b;
  const n=close?20:10;
  if (tank.chassis==='phantom'||tank.archetype==='stealth') {
    for(const s of SIDES) {
      p(iron,0.54,0,s*0.104,1.148,0.16,0.129,0.037,0,0,0.024);
      p(paintCode(tank),0.61,0.082,s*0.115,0.944,0.052,0.111,0.027,0,0,0.012);
      for(let i=0;i<6;i++) p(black,0.208+0.124*i,0,s*0.114,0.051,0.212,0.165,0.013);
      p(tank.glow,0.601,0,s*0.17,0.94,0.049,0.011);
    }
    p(tank.glow,0.56,0,0,1.11,0.046,0.057);
    return b.finish();
  }
  const fire=tank.chassis==='badger'||tank.archetype==='demo';
  const twin=tank.chassis==='mammoth'||tank.isBoss;
  for(const z of twin?[-0.168,0.168]:[0]) {
    const length=fire?0.737:twin?0.888:1.089,r=fire?0.155:heavy?0.109:0.081;
    d(black,length/2,0,z,r,length,'x',n,r*0.81);
    d(steel,0.199,0,z,r*1.39,0.263,'x',n);
    d(paintCode(tank),0.143,0,z,r*1.456,0.147,'x',n);
    d(tank.accent,0.248,0,z,r*1.427,0.034,'x',n);
    d(iron,0.47,0,z,r*1.046,0.275,'x',n);
    if(close) {
      for(let i=0;i<5;i++) d(steel,0.364+0.049*i,0,z,r*1.116,0.017,'x',n);
    }
    const m=length-0.08;
    if (fire) {
      d(brass,0.482,0,z,0.189,0.312,'x',n);
      for(let j=0;j<10;j++) p(black,0.477,0.186*Math.cos(TAU*j/10),z+0.186*Math.sin(TAU*j/10),0.255,0.033,0.036);
    } else if (!heavy) {
      p(iron,m,0,z,0.255,0.186,0.199,0.026,0,0,0.026);
      for(const s of SIDES) for(let j=-1;j<=1;j++) p(black,m+j*0.051,0,z+s*0.101,0.031,0.092,0.008,0,-0.29);
    }
    // Raised muzzle ring and recessed dark bore.
    d(black,m+0.032,0,z,r*1.198,0.181,'x',n);
    d(tank.accent,m-0.034,0,z,r*1.244,0.031,'x',n);
    d(steel,m+0.127,0,z,r*1.112,0.018,'x',n);
    d(0x080b0e,m+0.138,0,z,r*0.802,0.006,'x',n);
    d(0x030507,m+0.143,0,z,r*0.575,0.005,'x',n);
  }
  return b.finish();
}

export function vehicleParts(tank,close) {
  const heavy=tank.chassis==='mammoth'||tank.archetype==='siege'||tank.archetype==='juggernaut'||tank.isBoss;
  const lights=metalwork();
  // Twin red flank strips keep unshielded hostiles distinguishable from above.
  if (tank.team==='enemy') {
    for (const s of SIDES) {
      lights.plate(0xff3b19,0.255,0.556,s*0.592,0.79,0.012,0.096);
      lights.plate(0xffb342,-0.246,0.556,s*0.592,0.091,0.012,0.096);
    }
  }
  for (const s of SIDES) {
    lights.plate(0xffffff,0.819,0.465,s*0.579,0.011,0.044,0.165,0,-0.32);
    lights.plate(0xff350d,-0.76,0.433,s*0.562,0.038,0.045,0.169);
  }
  const optics=metalwork();
  for(const s of SIDES) optics.plate(tank.glow,0.251,0.373,s*0.179,0.01,0.032,0.113);
  return {
    hull:hull(tank,heavy,close), turret:turret(tank,heavy,close), gun:weapon(tank,heavy,close),
    lights:lights.finish(), optics:optics.finish()
  };
}
