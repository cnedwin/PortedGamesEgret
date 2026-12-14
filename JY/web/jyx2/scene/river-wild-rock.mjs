import { crown, limb, turn } from './river-wild-form.mjs';

const granite = {
  foot:0x47534a, recess:0x37454b, deep:0x555e63, wet:0x687678,
  face:0x898f8e, edge:0xb9ae98, moss:0x758458, lichen:0xa7a26d,
};
const shale = {
  foot:0x4a4941, recess:0x41464b, deep:0x565c60, wet:0x68757d,
  face:0x858a8e, edge:0xb2a994, moss:0x69775e, lichen:0x91936e,
};

// Replace one broad plane with two lips and a recessed, tapering fault.
// Both ends use the existing corners, leaving the neighbouring faces intact.
function fissure(b,low,high,below,above,i,x,z,stone) {
  const j = i+1;
  const a = low[i], u = high[i], c = high[j], v = low[j];
  const t = .5+.14*Math.cos(i);
  const middle = below[i].map((n,k) => n+(above[j][k]-n)*t);
  const lip = (p,w) => middle.map((n,k) => n+(p[k]-n)*w);
  const left = b.vertex(lip(above[i],.135),stone.edge);
  const right = b.vertex(lip(below[j],.205),stone.wet);
  const crack = b.vertex(lip([x,middle[1],z],.076),stone.recess,.54);
  b.triangle(a,u,left);
  b.triangle(u,c,left);
  b.triangle(c,crack,left);
  b.triangle(crack,a,left);
  b.triangle(a,crack,right);
  b.triangle(crack,c,right);
  b.triangle(c,v,right);
  b.triangle(v,a,right);
}

// A narrow cleft, its broken lip and a long landward plane form one rib.
// The cleft deepens for only part of its run. Skew successive ledges to
// carry a fault up the wall without making vertical flutes around the hill.
const steps = [0,.094,.337,.68,.884];
function outcrop(b, sections, ribs, phase, summit, stone = granite) {
  const rings = [];
  let previous;
  for (const [row,[x,y,z,w,d,relief,bank,cut]] of sections.entries()) {
    const ring = [], points = [];
    const level = row/(sections.length-1);
    for (let k=0; k<ribs*5; k++) {
      const rib = Math.floor(k/5), part = k%5;
      const azimuth = phase + (rib+steps[part])*turn/ribs;
      const grain = Math.sin(1.83*k+phase*13);
      const fault = .5+.5*Math.sin(rib*4.27+level*5+phase);
      const drift = .055*Math.sin(azimuth*3+row*.82) + .092*level;
      const theta = azimuth + drift + grain*.066/ribs;
      const fold = part === 0 ? -.08-.26*fault : part === 1 ? .086 : part === 4 ? -.04 : 0;
      const length = 1 + relief*(fold + .065*grain + .072*Math.sin(azimuth*3.0+phase+row*.73));
      const split = .57*Math.sin(azimuth*2.0+phase+row*.44) + .27*grain + .16*Math.sin(k+row*1.19);
      const p = [x+w*length*Math.cos(theta), y+bank*split, z+d*length*Math.sin(theta)];
      const cover = Math.sin(azimuth*3.0+phase+row*.51)+.42*grain;
      const shelf = row === 1 || row === sections.length-1 || bank < .055;
      let color;
      if (!row) color = stone.foot;
      else if (part === 0 && fault > .31) color = stone.recess;
      else if (shelf && cover > .41) color = cover > 1.01 ? stone.lichen : stone.moss;
      else if (part === 1 && (fault > .47 || shelf)) color = stone.edge;
      else if (part === 4 || grain < -.75) color = stone.deep;
      else color = grain > .15 || shelf ? stone.face : stone.wet;
      points.push(p);
      ring.push(b.vertex(p,color,(.76+.25*level)*(1+.12*Math.sin(k*1.76+row*.71))));
    }
    if (!previous) b.cap(ring,b.vertex([x,y,z],stone.foot),false);
    else {
      b.join(previous,ring,cut);
      if (cut !== undefined) fissure(b,previous,ring,rings[row-1],points,cut,x,z,stone);
    }
    rings.push(points);
    previous = ring;
  }
  b.cap(previous,b.vertex(summit,stone.edge));
  return rings;
}

const blackPine = [0x20312f,0x30463a,0x516341,0x838551];
const sunPine = [0x294037,0x47593a,0x737e43,0xa49657];

// Use an actual wall triangle for the root. A small bite into the shelf
// keeps the trunk attached even when the placement stretches a low hill.
function ledgePine(b, rings, row, column, angle, scale) {
  const low = rings[row-1], high = rings[row];
  const a = low[column], c = high[column], d = high[(column+1)%high.length];
  const p = a.map((v,i) => v*.17+c[i]*.36+d[i]*.47);
  const at = (u,h) => [p[0]+scale*u*Math.cos(angle),p[1]+scale*h,p[2]+scale*u*Math.sin(angle)];
  const joint = at(.078,.107), top = at(.103,.226), side = at(.195,.156);
  limb(b,[[...at(-.017,-.03),.023*scale,0x393234],[...joint,.017*scale,0x593e2e],
    [...at(.058,.171),.012*scale,0x816145],[...top,0,0x946741]]);
  limb(b,[[...joint,.012*scale,0x44382d],[...side,0,0x856043]]);
  crown(b,side,.11*scale,.078*scale,.044*scale,angle,3,blackPine,angle);
  crown(b,top,.157*scale,.095*scale,.052*scale,angle+.38,4,sunPine,angle+4);
}

export function mountain(b) {
  // The first apron is continuous down to grade. Satellites start inside
  // that solid volume, then break away across the saddle at different levels.
  // Rows give centre, radii, erosion, vertical throw and optional split column.
  const spine = outcrop(b,[
    [0,0,0,1.135,1.109,.31,0],
    [-.027,.214,.027,1.029,.976,.57,.115],
    [.013,.414,-.024,.775,.77,.86,.154],
    [.04,.761,-.083,.642,.575,1,.163,27],
    [.095,1.121,-.113,.44,.448,1.04,.136,12],
    [.106,1.215,-.13,.352,.383,.95,.054],
    [.103,1.613,-.16,.296,.291,1.02,.117,2],
    [.167,1.891,-.137,.246,.242,.92,.095],
    [.196,2.023,-.107,.156,.161,.81,.058],
  ],6,.13,[.231,2.104,-.129]);
  const spur = outcrop(b,[
    [-.391,.036,.327,.405,.369,.37,0],
    [-.412,.4,.404,.427,.407,.72,.109],
    [-.474,.777,.386,.292,.309,.95,.108,12],
    [-.53,1.093,.428,.224,.228,.91,.078],
    [-.552,1.366,.471,.231,.174,1,.085,7],
    [-.591,1.463,.469,.137,.131,.81,.044],
  ],4,-.47,[-.625,1.521,.447]);
  const terrace = outcrop(b,[
    [.431,.032,.329,.383,.441,.4,0],
    [.523,.29,.389,.423,.391,.57,.086],
    [.597,.638,.421,.324,.278,.98,.069,2],
    [.636,.732,.37,.222,.202,.95,.048],
    [.598,.957,.368,.128,.136,.82,.064],
  ],3,.72,[.583,1.032,.329]);
  outcrop(b,[
    [-.328,.04,-.455,.443,.38,.36,0],
    [-.314,.484,-.491,.421,.412,.74,.122],
    [-.39,.838,-.571,.294,.271,.96,.128,7],
    [-.402,1.135,-.668,.142,.133,.87,.068],
  ],2,1.06,[-.409,1.19,-.691]);
  ledgePine(b,spine,5,2,.81,1.03);
  ledgePine(b,spine,5,18,3.96,.67);
  ledgePine(b,spur,5,9,2.65,.81);
  ledgePine(b,terrace,3,0,1.16,.85);
}

export function stone(b) {
  outcrop(b,[
    [0,0,0,.974,.673,.29,0],
    [-.045,.199,-.03,1,.656,.57,.063],
    [-.127,.451,.023,.835,.54,.73,.094,2],
    [-.28,.653,.01,.483,.396,.66,.045,7],
  ],2,.43,[-.427,.718,-.091],shale);
  outcrop(b,[
    [.453,.031,.128,.303,.28,.32,0],
    [.54,.331,.182,.444,.422,.68,.049],
    [.586,.496,.233,.316,.272,.72,.066],
  ],2,-.32,[.551,.563,.28],shale);
}
