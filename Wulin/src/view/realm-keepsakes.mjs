// Permanent symbols of a school's birthplace, not its current occupying force.
// All miniatures join the existing static town geometry, including the trim.
import { createUnlitMaterial3D } from '@egret/engine/world3d';
import { BOX, PYRAMID, SPIKE, TAPER, ROD, beam, grad, model } from './shapes.mjs';
import { SECTS } from '../data/sects.mjs';

export const REALM_FOV = 38;
const frustumHeight = 2*Math.tan(REALM_FOV*Math.PI/360);
const X_AXIS = [1,0,0];
const seats = new Map(SECTS.map(({ seat, id }) => [seat, id]));
const gold = 0xe4b452, ivory = 0xffedc5, ink = 0x253940, red = 0xa03824;

export function addSeatLandmark(parts, placeId, site, groundAt, roadCut) {
  const school = seats.get(placeId);
  if (!school) return;
  const mountain = site.kind === 'mountain';
  // The eastern pagoda and gate remain untouched. Find a dry shoulder clear
  // of the actual road, even where the lower resolution ground changes slope.
  const offsets = mountain ? [[-5.35,-2.55],[-5.55,-1.15],[-5.35,-3.5],[-5.7,1.1]]
    : [[-6.32,-1.45],[-6.35,1.45],[6.35,-1.45],[6.35,1.45]];
  let best = Infinity, x, y, z, height;
  for (const [dx,dz] of offsets) {
    const cx = site.x + dx, cz = site.z + dz;
    let low = Infinity, high = -Infinity, cut = 0;
    for (const [a,b] of [[0,0],[-1,-.75],[1,-.75],[-1,.75],[1,.75]]) {
      const h = groundAt(cx+a,cz+b);
      high = Math.max(high,h);
      low = Math.min(low,h);
      cut += roadCut(cx+a,cz+b);
    }
    const cost = cut * 2 + high-low + (low<.2?6:0) + (mountain && dz>0 ? 2 : 0);
    if (cost >= best) continue;
    best = cost;
    x = cx; z = cz;
    y = Math.max(high,site.y) + (mountain ? .38 : .91);
    height = y-low+.1;
  }
  const add = (shape,a,h,b,size,tint,rotation) =>
    parts.push([shape,[x+a,y+h,z+b],size,tint,rotation]);
  const line = (a,h,b,c,k,d,w,tint) =>
    parts.push(beam([x+a,y+h,z+b],[x+c,y+k,z+d],w,tint,BOX));
  add(ROD,0,-height/2,0,[1.38,height,1.03],grad(0x948778));
  add(ROD,0,0,0,[1.43,.13,1.09],0xd6c3a3);
  add(ROD,0,.12,0,[1.25,.16,.94],ink);
  add(ROD,0,-.14,0,[1.4,.085,1.05],gold);

  function spire(a,b,scale,n,wall,tiles) {
    for (let j=0;j<n;j++) {
      const r = scale * (.45-j*.047), h = .2 + scale*j*.66;
      add(TAPER,a,h+.31*scale,b,[r,.68*scale,r],wall);
      add(SPIKE,a,h+.64*scale,b,[r*1.48,.39*scale,r*1.48],tiles);
    }
    add(SPIKE,a,.2+(n*.66+.28)*scale,b,[scale*.115,scale*.76,scale*.115],gold);
  }
  const wheel = school === 'tangmen';
  switch (school) {
    case 'shaolin':
    case 'chongsheng': {
      const white = school === 'chongsheng';
      for (const side of [-1,0,1]) {
        spire(side*.85,side ? .27 : -.26,side ? .59 : 1,white ? 5 : 3,white ? ivory : 0xcd9264,white ? 0xd2a45f : ink);
      }
      break;
    }
    case 'wudang':
    case 'tangmen': {
      // Armillary sphere / toothed wheel.
      const rim = wheel?0xb36628:gold;
      for (const side of [-1,1]) add(BOX,side*.78,.82,0,[.13,1.3,.19],wheel?0x62274b:0x247260);
      for (let i=0;i<12;i++) {
        const t = i*Math.PI/6, c = Math.cos(t), s = Math.sin(t);
        add(BOX,c,1.56+s,0,[.13,.56,.18],rim,[0,0,t]);
        if (wheel) {
          add(BOX,c*1.11,1.56+s*1.11,0,[.27,.21,.25],gold,[0,0,t]);
          if (i%2===0) line(0,1.56,0,c,1.56+s,0,.13,ink);
        } else {
          const a = Math.cos(t+Math.PI/6), b = Math.sin(t+Math.PI/6);
          line(c*.65,1.56+s*.45-c*.48,s*.68,a*.65,1.56+b*.45-a*.48,b*.68,.11,0x418d80);
        }
      }
      add(ROD,0,1.56,0,[.35,.48,.35],wheel?gold:0x44bfae,[Math.PI/2,0,0]);
      break;
    }
    case 'emei':
    case 'mingjiao':
    case 'yaowang': {
      // Lotus pedestal, sacred fire, or medicinal cauldron.
      const flame = school==='mingjiao', herb = school==='yaowang';
      add(TAPER,0,.68,0,[.92,.96,.92],herb?0x335b54:flame?ink:gold,[Math.PI,0,0]);
      add(ROD,0,1.13,0,[1,.14,1],gold);
      for (let i=0;i<8;i++) {
        const theta=i*Math.PI/4;
        add(SPIKE,.62*Math.sin(theta),1.62,.62*Math.cos(theta),[.38,flame?1.5:1.26,.32],
          grad(flame?0xee4926:herb?0x7fb85a:i%2?0xffcfcc:0xe58893),[0,theta-Math.PI/2,flame ? -.28 : -.68]);
      }
      add(SPIKE,0,flame?2.16:1.85,0,[.46,flame?2.28:1.57,.46],flame?0xff8a23:herb?0xcc4830:gold);
      break;
    }
    case 'huashan':
    case 'kunlun':
      for (const side of [-1,0,1]) {
        const h = side?2.1:3.2;
        if (school==='kunlun') {
          add(PYRAMID,side*.7,.2+h/2,side ? .18 : -.14,[.83,h,.9],0x5688aa);
          add(PYRAMID,side*.7,.2+h*.8,side ? .18 : -.14,[.37,h*.4,.42],0xfffbeb);
        } else {
          line(side*.45,.2,0,side*1.04,h,0,.24,0xb3c7db);
          add(BOX,side*.94,h-.33,0,[.72,.13,.29],gold);
          add(BOX,side*1.04,h+.15,0,[.14,.47,.16],red);
        }
      }
      break;
    case 'caobang':
      for (const side of [-1,1]) {
        const h = side<0?2.96:2.2;
        add(BOX,side*.57,h*.5,0,[.1,h,.1],ink);
        for (let i=0;i<4;i++) add(BOX,side*.57,h*(.36+i*.15),.13,[1-i*.08,h*.14,.12],i===1?0x2d8277:ivory);
      }
      add(TAPER,0,.42,0,[1.3,.51,.55],0x753d2b,[Math.PI,0,0]);
      break;
    case 'gaibang':
      for (const side of [-1,1]) {
        add(BOX,side,.99,0,[.17,1.7,.18],0x586435);
        add(BOX,side*.53,1.89,0,[1.32,.14,1.4],0xbe8644,[0,0,-side*.4]);
      }
      add(BOX,0,1.37,.47,[1.08,.42,.19],red);
      add(TAPER,0,.52,.22,[.58,.63,.58],0x87633b,[Math.PI,0,0]);
      break;
    case 'quanzhen':
      for (let i=0;i<7;i++) {
        const t = 2*Math.PI*i/7, h = 1.86+.67*Math.cos(t);
        add(BOX,Math.sin(t),h/2,-.62*Math.cos(t),[.26,h,.26],0x3f536e);
        add(SPIKE,Math.sin(t),h+.16,-.62*Math.cos(t),[.23,.38,.23],gold);
      }
      break;
  }
}

// One reusable two-colour folded letter. It sits beside the native label,
// never inside its hit area and opposite the projected travel flag.
export function createVisitingCard() {
  const paper = 0xffdb87, seal = 0x95271a;
  const mesh = model([
    [BOX,[0,0,0],[1,.69,.035],seal],
    [BOX,[0,0,.024],[.89,.58,.02],paper],
    ...[-1,1].map(side=>[BOX,[side*.216,.103,.042],[.546,.076,.017],seal,[0,0,side*.61]]),
    [BOX,[0,-.058,.058],[.237,.237,.018],seal,[0,0,Math.PI/4]],
    [BOX,[0,-.058,.074],[.098,.098,.019],paper,[0,0,Math.PI/4]],
  ],createUnlitMaterial3D({vertexColors:true}),false);
  mesh.visible = mesh.receiveShadow = mesh.pickable = false;
  return mesh;
}

export function placeVisitingCard(card, target, orbit, canvas, alongsideFlag, detailLength = 3) {
  const [x,y,z] = target;
  const { yaw,pitch,position,distance } = orbit;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const depth = (position[1]-y)*sp + ((position[0]-x)*s+(position[2]-z)*c)*cp;
  card.visible = depth > 4;
  if (!card.visible) return;
  // Same vertical field of view as the realm camera. Offset and scale in the
  // camera plane, independent of altitude and map zoom. No per-frame layout.
  const unit = frustumHeight*depth/(canvas?.clientHeight || 640);
  const compact = distance>210 || (canvas?.clientWidth??Infinity)<575;
  const width = compact ? 22 : 27;
  const side = alongsideFlag && 4.45*c-s<0 ? 1 : -1;
  const across = side*(compact ? 45 : 74 + Math.max(0,detailLength-3)*7)*unit, up = 12*unit;
  card.setPosition(x+c*across-s*sp*up,y+cp*up,z-s*across-c*sp*up);
  card.setRotation(0,yaw,0).rotateOnAxis(X_AXIS,-pitch);
  card.setScale(width*unit);
}
