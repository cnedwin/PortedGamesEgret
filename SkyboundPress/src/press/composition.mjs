// Movable type is set in a dark wooden chase. The seams do not introduce
// collision gaps. The centre line is reset less often than the shorter,
// smaller annotations in the left and right margins.
import { Joinery, linear } from './die.mjs';

const source = ['云水月雨春花鸟飞墨落天归', '灯月飞星云水花雨河归家鸟', '天河星月飞雪云灯归家书墨'];
const inks = [linear(0x1e3031),linear(0x193748),linear(0x243346)];
const pen = [linear(0x254d49),linear(0x4d3740),linear(0x29465a)];
const margins = [
  [0x8eb4a9,0x65978b,0xb5c6ac,0x6b958e],
  [0xab8884,0x866774,0xe4a97d,0x7f768a],
  [0x8abbae,0x73939f,0xbbd9d1,0x678693]
];
const ivory=linear(0xffe3a1), red=linear(0xb12115);
const centrePaper=[0xfffefa,0xffefd7,0xfff8e8,0xf5edcf];
const symbolGold=[2.12,.73,.085], lacquer=linear(0x9b3626);

export function isComposed(t){
  return !t.lane && t.w>=4.2 && ['type','turn','lift','start','checkpoint','finish','gift'].includes(t.kind);
}

// 2.5 x 2.5 unit master. Side keys have dark green lacquered cheeks;
// the central imprints sit on a thick stack of deckle-edged sheets.
export function sortMesh(side) {
  const b=new Joinery();
  const cream=0xffeac3;
  const lip=side?0xcce2db:0xfff4db;
  const cover=side?0x7fa6a3:0xc77a45;
  b.piece(0,0,2.167,2.167,.116,-.011,[
    [.009,.021,lip], [.034,.037,0xdcb185],
    [.046,.044,0xfff8da], [.062,.048,0x9d6d48],
    [.069,.069,0x5c3930], [.083,.113,cream,'metal'],
    [.103,.137,0xe3b868,'metal'], [.145,.158,cover,'wood'],
    [.204,.1665,0xe5b17f,'wood',0x90674a],
    [.336,.16,0xb17e66,'wood',0x502f32], [.403,.14,0x372329]
  ],side?'margin':'face',0xffffff,3);
  return b.make();
}

// Local coordinates are baked once and apply even when a carriage moves.
export function compose(t,chapter=0){
  if(!isComposed(t))return null;
  const special=['start','checkpoint','finish','gift'].includes(t.kind);
  const middle=t.w*(special ? .425 : .371);
  const rail=.136, seam=.044, gutter=.087;
  const outer=(t.w-2*rail-middle-2*seam)/2;
  const innerDepth=t.d-gutter*2;
  // Keep the route characters 山 and 风 for the actual fork. Never repeat
  // the large centre character in this tray's marginal annotations.
  const notes=source[chapter].replace(t.glyph,'');
  const first=(t.row??t.id)*5;
  const cells=[];
  let next=first;
  for(let col=-1;col<=1;col++){
    const side=col!==0;
    const segments=side?Math.min(4,Math.max(2,Math.round(innerDepth/2.19))):special?3:innerDepth>=4.95?2:1;
    const w=side?outer:middle;
    const d=(innerDepth-(segments-1)*seam)/segments;
    for(let j=0;j<segments;j++) {
      const n=((t.row??t.id)*3+2*j+(col===1?3:0))%8;
      const leader=!side && j===(special?1:0);
      const accent=special && side && j%2===0;
      const glyph=leader?t.glyph:notes[next++%notes.length];
      const color=side?margins[chapter][(n+j)%4]:centrePaper[n%4];
      const tint=accent ? lacquer : linear(color);
      const pigment=side
        ? (accent || (n+j)%2 ? ivory : pen[chapter])
        : (leader && special ? red : inks[chapter]);
      const x=col*(middle*.5+seam+outer*.5);
      const z=innerDepth*.5-d*.5-j*(d+seam);
      const size=Math.min(w,d*1.09)*(side ? .445 : leader ? .63 : .542);
      const nearTint=side?tint:[tint[0]*1.14,tint[1]*1.095,tint[2]*1.035];
      const distant=tint.map(v=>v*.71);
      cells.push({nearTint,distant,x,z,w,d,size,glyph,side,leader,tint,pigment,offset:0,velocity:0,height:0,lit:false});
    }
  }
  return cells;
}

export function cellAt(cells,x,z){
  let best,near=Infinity;
  for(const cell of cells){
    const distance=Math.max(0,Math.abs(x-cell.x)-cell.w/2)+Math.max(0,Math.abs(z-cell.z)-cell.d/2);
    if(distance<near){near=distance;best=cell;}
    if(!near)break;
  }
  return best;
}

// The simulation already depresses the surface under the paws. Lift the
// other sorts back to their unloaded positions. An independent short spring
// travels with the paws when crossing a seam on the same collision surface.
export function stepCells(cells,dt,t,state,reduced) {
  const on=state.grounded && t.id===state.standing;
  const active=on?cellAt(cells,state.x-t.x,state.z-t.z):null;
  const travel=.1*Math.sin(Math.PI*(t.press||0));
  for(const cell of cells){
    const pushed=cell===active;
    const target=pushed ? (state.speed>.1 ? -.017 : 0) : on ? .032 : 0;
    if(!reduced&&dt>0){
      let left=Math.min(dt,.12);
      while(left>0){
        const h=Math.min(left,1/120);
        cell.velocity+=((target-cell.offset)*1764-49*cell.velocity)*h;
        cell.offset+=cell.velocity*h;
        left-=h;
      }
    }
    cell.height=(pushed?0:travel)+cell.offset;
    cell.lit=pushed&&t.press>.46;
  }
  return active;
}
export function drawCells(layout,place,main,margin,letters,tile,highDetail,landing=false) {
  for(const cell of layout) {
    const {side,size,x,z,w,d,height}=cell;
    const y=tile.y+height;
    place(side?margin:main,tile.x+x,y,tile.z+z,w/2.5,1,d/2.5,landing?cell.nearTint:highDetail?cell.tint:cell.distant);
    if(side&&!highDetail)continue;
    place(letters.get(cell.glyph),tile.x+x,y,tile.z+z,size,side ? .68 : 1,size*1.03,cell.lit?symbolGold:cell.pigment);
  }
}
