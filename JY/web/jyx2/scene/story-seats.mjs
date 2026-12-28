import { wallFrame } from './dream-craft.mjs';
import { qin } from './court-furnishings.mjs';
import { placeStyle } from './place-style.mjs';

const foot=0x352019, rail=0x71452c, gold=0xd9ad60, wood=0x935631, red=0xad3a21;

// Seat cushions are at the height of a seated rig's pelvis. In the old
// art a single seat, counter or tea service can occupy 2, 3 or 4 cells.
// Build it once on the existing blocked tiles, independent of the actor.
function armchair(b,x,y,z,style,along,throne) {
  const f=wallFrame(b,x,y,z,along);
  const w=throne ? 1.14 : .82;
  const h=throne ? 1.51 : 1.08;
  const cushion=style.silk;
  for (const s of [-1,1]) {
    for (const t of [-1,1]) f.beam(s*(w*.5-.05),.004,.308*t,.089,.428,.092,rail,foot);
    f.beam(s*w*.5,.39,-.35,.09,h-.37,.112,wood,foot);
    f.beam(s*w*.5,.41,.28,.074,.26,.091,rail,foot);
    f.beam(s*w*.5,.67,-.031,.103,.074,.783,wood,rail);
    f.beam(s*w*.5,.67,.361,.103,.074,.02,gold);
  }
  f.beam(0,.36,0,w,.07,.68,wood,foot);
  f.beam(0,.43,0,w*.94,.037,.634,cushion,red);
  f.beam(0,.43,-.333,w,.539,.09,rail,foot);
  f.beam(0,.97,-.333,w,h-.97,.09,cushion,rail);
  f.beam(0,h,-.33,w+.231,.088,.137,wood,foot);
  f.beam(0,h,-.25,w+.201,.019,.018,gold);
  if (!throne) return;
  for (const side of [-1,1]) {
    f.beam(side*w*.41,.78,-.243,.031,.63,.021,gold);
    f.beam(side*w*.55,h-.03,-.34,.098,.18,.167,gold,rail);
    for (let n=0;n<3;n++) {
      const u=side*(.13+n*.101),t=h-.147-n*.088;
      f.panel(u,t,-.26,.097,.086,gold);
    }
  }
}

function table(b,x,y,z,w,d) {
  b.board(x,y+.737,z,w,.091,d,wood,foot);
  b.board(x,y+.706,z,w-.083,.038,d-.083,rail);
  for (const s of [-1,1]) for (const t of [-1,1]) {
    b.board(x+(w*.5-.113)*s,y,z+(d*.5-.112)*t,.085,.724,.086,rail,foot);
  }
}

function dinner(b,x,y,z) {
  table(b,x,y,z,1.21,1.21);
  for (const s of [-1,1]) for (const t of [-1,1]) {
    const a=x+(s>0 ? t*.925 : 0), c=z+(s>0 ? 0 : t*.925);
    b.board(a,y+.356,c,s>0?.32:1.12,.079,s>0?1.12:.32,wood,foot);
    for (const j of [-1,1]) b.board(a+(s<0?j*.4:0),y,c+(s>0?j*.4:0),.137,.36,.156,rail,foot);
  }
  b.tea(x,y+.831,z);
  for (const s of [-1,1]) {
    b.turn(x+.186*s,y+.828,z+.356*s,8,[[0,.108,0x28524e],[.096,.175,0xe4e8c1],[.09,.132,0xe8cc94],[.086,0,0x97542d]]);
    for(const j of [-1,1]) b.board(x-.261*s+j*.034,y+.833,z+.33*s,.018,.017,.354,gold);
  }
}

const inns=new Set([3,40,60]);
export function seatTile(map,b,id,x,z,y) {
  const scene=map.id;
  if (inns.has(scene) && id>=1229 && id<=1232) {
    const a=x-Number(id===1230||id===1231), c=z-Number(id>=1231);
    const k=c*map.width+a, tiles=map.layers.building;
    if (a<0 || c<0 || a+1>=map.width || c+1>=map.height || tiles[k]!==2458 || tiles[k+1]!==2460
      || tiles[k+map.width]!==2464 || tiles[k+map.width+1]!==2462) return false;
    if (id===1229) dinner(b,a+.5,y,c+.5);
    return true;
  }
  if (inns.has(scene) && id===1254) {
    b.board(x,y,z,.94,.772,.631,rail,foot);
    b.board(x,y+.77,z,1,.072,.697,wood,rail);
    b.board(x,y+.843,z,.38,.009,.26,0xe3cf92);
    return true;
  }
  const style=placeStyle(scene);
  if (!style) return false;
  if (id>=1326 && id<=1328 && [16,35,48,58,71,76].includes(scene)) {
    if (id===1327) armchair(b,x,y,z-.175,style,false,true);
    return true;
  }
  if ((id===1377||id===1378) && [26,29,57].includes(scene)) {
    if (id===1378) armchair(b,x-.127,y,z+.48,style,true,true);
    return true;
  }
  if ((id===1375||id===1376) && (scene===31 || scene===69)) {
    if (id===1375) armchair(b,x+.492,y,z-.145,style,false,true);
    return true;
  }
  if ((id===1337 && scene===30) || (id===1454 && scene===75)) {
    armchair(b,x,y,z-.177,style,false,false);
    return true;
  }
  if (scene===55 && (id===1317||id===1318)) {
    if (id===1318) {
      table(b,x-.505,y,z,1.48,.65);
      b.board(x-.57,y+.831,z,.769,.006,.45,0xe9d7a6);
      for (let i=0;i<8;i++) b.board(x-.814+.068*i,y+.84,z,.016,0,.32-.024*(i%4),foot);
    }
    return true;
  }
  if (scene===55 && id>=1463 && id<=1465) {
    if (id===1464) {
      table(b,x,y,z,2.12,.75);
      qin(b,wallFrame(b,x,y+.829,z));
    }
    return true;
  }
  if (scene===32 && (id===2171||id===2172)) {
    if (id===2171) {
      table(b,x+.5,y,z,2,.89);
      b.board(x+.405,y+.829,z,.956,.045,.54,0xcea673);
      for (let i=0;i<5;i++) b.turn(x+.276+i*.095,y+.876,z,6,[[0,.061,0x498435],[.06,.09,0x87aa51],[.095,0,0xc9ce81]]);
      b.tea(x+1.034,y+.83,z);
    }
    return true;
  }
  if (scene===53 && id===1774) {
    b.turn(x,y,z,8,[[0,.33,0x5f645b],[.39,.28,0x888779],[.45,.38,0xaca79a],[.47,0,0xa8b398]]);
    table(b,x,y,z+.85,1.17,1.08);
    b.board(x,y+.83,z+.85,.913,.025,.91,0xbb8644);
    for (let i=-6;i<=6;i++) {
      b.board(x+i*.068,y+.857,z+.85,.004,0,.817,foot);
      b.board(x,y+.857,z+.85+i*.068,.817,0,.004,foot);
      for (const s of [-1,1]) b.turn(x+i*.068,y+.86,z+.85+s*.068*(2+i*i%4),6,[[0,.029,s<0?0x131b20:0xeee9de],[.027,0,s<0?0x394346:0xfff5da]]);
    }
    return true;
  }
  return false;
}
