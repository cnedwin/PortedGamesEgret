import { wallFrame, tileEaves } from './dream-craft.mjs';
import { bamboo, peach, crag, reeds } from './battle-bowers.mjs';
import { standard, wudang, lotus, passGate, shrine, incense } from './battle-courts.mjs';
import { battleGrid, battleCellSeed } from './native-battle-terrain.mjs';

const oak=0x613b26, brass=0xbd8646, slate=0x495d63;

function sunRack(b,x,z,books) {
  const f=wallFrame(b,x,0,z,true);
  tileEaves(b,f,3.83,2.27,.66,.18);
  for(const side of [-1,1]) {
    f.beam(side*1.58,0,0,.155,2.29,.19,0x936039,0x36261b);
    f.beam(side*1.58,0,0,.274,.32,.3,slate);
    b.lantern(...f.at(side*1.57,1.81,.445));
  }
  for(const h of [1.04,1.51]) {
    f.beam(0,h,.196,3.13,.071,.431,brass,oak);
    for(let i=-2;i<=2;i++) {
      if(books) {
        for(let j=0;j<(i+4)%3+1;j++) f.beam(i*.51,h+.076+j*.073,.311,.44,.064,.22,j%2?0xa7713d:0x495962,0xf0cc93);
      } else {
        const tone=i===0 ? 0xb84524 : i%2 ? 0xc79752 : 0x6a882d;
        b.turn(...f.at(i*.51,h+.077,.245),9,[[0,.179,oak],[.085,.206,0xbe965a],[.102,.193,0xecd49b],[.099,.172,tone],[.17,0,tone]]);
      }
    }
  }
}

function silk(b,x,z,along,ink) {
  const f=wallFrame(b,x,0,z,along);
  const {panel,beam}=f;
  beam(0,2.64,.46,1.39,.075,.09,brass,oak);
  panel(0,.48,.44,1.13,2.16,0x401d20,ink);
  panel(0,.52,.454,1.09,2.03,brass);
  panel(0,.56,.465,1.016,1.96,ink,0x391b25);
  for(let i=0;i<17;i++) {
    const point=(n,r)=>f.at(Math.cos(n*.37)*r,1.58+Math.sin(n*.37)*r,.48);
    b.face(brass,point(i,.316),point(i+1,.316),point(i+1,.369),point(i,.369));
    b.triangle(0xd2ad65,point(i,.36),point(i+.8,.36),point(i+1.21,.445),0x994125);
  }
  beam(0,.48,.46,1.31,.08,.082,brass,oak);
}

function cobweb(b,x,z,along) {
  const {at}=wallFrame(b,x,0,z,along);
  const p=(i,r,h=0)=>at(1.26*r*Math.cos(i*Math.PI/5),1.55+h+.97*r*Math.sin(i*Math.PI/5),.69-.25*r);
  const thread=(i,j,a,c)=>b.face(0x98a7a5,p(i,a),p(j,c),p(j,c,.015),p(i,a,.015),0xe5f3ee);
  for(let i=0;i<10;i++) {
    thread(i,i,0,1.49);
    for(const r of [.22,.43,.68,.93]) {
      if((i===5||i===7)&&r>.6) continue;
      thread(i,i+.5,r,r*.853);
      thread(i+.5,i+1,r*.853,r);
    }
  }
}

function cavern(b,grid,field,lights) {
  const vein=field===16?0xf6aa47:field===17?0x4f978e:0xb4a4f7;
  const mask=field===16?1941:field===17?1702:2115;
  const {width,height,groundAt,propAt}=grid;
  // Continue the actual cliff face below the walkable shelf. The original
  // cave ground is sparse, so the front lip used to end in flat empty blue.
  function lip(x,z,dx,dz,k) {
    const colors=field===16?[0x715d45,0x423830,0x202128]:[0x4c5d5b,0x2a3542,0x1b2633];
    const p=(u,r,h)=>[x+dx*(r+.5)-dz*u,h,z+dz*(r+.5)+dx*u];
    const span=(u,s) => {
      const ripple=.21*Math.sin((x+z+(dx-dz)*u)*3.48)+.19*Math.cos((x-z-u)*1.74);
      if(s===0)return p(u,0,-.002);
      if(s===1)return p(u,.015+ripple*.26,-.28+ripple*.33);
      if(s===2)return p(u,.047+ripple*.36,-1.24+.41*ripple);
      return p(u,-.1,-3.9);
    };
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      const s=i/3-.5,t=s+1/3;
      b.face(colors[j],span(s,j),span(t,j),span(t,j+1),span(s,j+1),colors[j+1]??0x0b131e);
    }
    if(k%3===0) crag(b,x+dx*.64,z+dz*.64,.24+k%6*.039);
  }
  const floorAt=(x,z)=>groundAt(x,z)>0&&propAt(x,z)!==mask;
  for(let z=2;z<height-1;z++) for(let x=2;x<width-1;x++) {
    const cell=propAt(x,z), k=battleCellSeed(x,z);
    const edge=cell===mask||!groundAt(x,z);
    if(edge) {
      if(cell && (floorAt(x+1,z)||floorAt(x,z+1))) crag(b,x,z,.64+k%10*.039);
      else if(cell===mask && !floorAt(x-1,z) && !floorAt(x,z-1) && (floorAt(x+2,z)||floorAt(x,z+2))) {
        crag(b,x,z,1.28+k%11*.083);
      }
      continue;
    }
    if(!floorAt(x+1,z)) lip(x,z,1,0,k);
    if(!floorAt(x,z+1)) lip(x,z,0,1,k);
    if(!cell||k%4) continue;
    for(let j=0;j<4;j++) {
      const h=.38+((k>>j)%9)*.133;
      b.turn(x+.39*Math.cos(j*2),.213,z+.35*Math.sin(j*2),5,
        [[0,.17,0x353940],[h*.75,.081,0x5b646c],[h,0,vein]]);
    }
  }
  if(field===17) {
    cobweb(b,15,28,false);
    cobweb(b,13,32,true);
    cobweb(b,13,37,true);
  } else if(field===16) {
    for(const [x,z] of [[21,37],[20,33]]) {
      if(!propAt(x,z)) continue;
      b.turn(x,0,z,6,[[0,.47,slate],[1.09,.48,0x343943],[1.13,0,brass]]);
      b.board(x,1.11,z,.81,.62,.51,0x7d3626,0x4b2019);
      for(const u of [-.33,0,.33]) b.board(x+u,1.126,z,.061,.61,.54,brass);
      b.turn(x,1.73,z,7,[[0,.211,brass],[.13,.16,0xea9f3f],[.195,0,0xffcd66]]);
      lights.push([x,1.99,z]);
    }
  }
}

function walkway(b,grid,x,z,direction,length) {
  for(let i=-length;i<=length;i++) for(let j=-1;j<=1;j++) {
    const curve=direction ? .42*i-.66*Math.sin((x+i-22)*.51) : .79*Math.sin(i*.65);
    const u=direction?x+i:x+j+Math.round(curve), v=direction?z+j+Math.round(curve):z+i;
    if(grid.propAt(u,v)||grid.groundAt(u,v)<=0) continue;
    const k=battleCellSeed(u,v);
    if(j!==0&&k%7<5 || !j&&k%17===0) continue;
    const offset=curve-Math.round(curve)+.12*Math.cos(i*4.3);
    const d=j!==0 ? .225 : .385;
    b.stone(u+(!direction?offset:.03),-.029,v+(direction?offset:.03),
      d+.051-k%7*.023,d+.11-k%5*.026,k%8*.042);
  }
}

function jars(b,x,z) {
  for(let i=0;i<4;i++) {
    const u=x+Math.cos(2.4*i)*.54,v=z+Math.sin(2.4*i)*.54;
    b.turn(u,0,v,9,[[0,.14,0x35201c],[.21,.26,0x70321c],[.52,.29,0x864629],[.64,.123,0x552720],
      [.665,.156,0xac3025],[.72,0,0xcc5131]]);
  }
}

// Coordinates use the original warfld grid, never actor positions. Put all
// tall silhouettes in the existing blocked band. Floor inlays, flags and
// railings do not create or remove a single tile from the combat graph.
export function fitBattleLandmark(spec,b,floor,lights,flowers) {
  const id=spec.battlefieldId, grid=battleGrid(spec);
  const {propAt,valid}=grid;
  const pinned=(x,z)=>valid(x,z)&&propAt(x,z)>0;
  const bind=(points,paint)=>{for(const [x,z,...args] of points) if(pinned(x,z)) paint(b,x,z,...args);};
  const standards=(points,color,along=false)=>bind(points,(_,x,z)=>standard(b,wallFrame(b,x,0,z,along),2.86,color));
  const burner=(x,z)=>{if(pinned(x,z)){incense(b,x,z);lights.push([x,1.72,z,true]);}};
  if(grid.width!==64||grid.height!==64) return;
  switch(id) {
    case 0:
      if(pinned(27,16)&&pinned(24,16)&&pinned(28,15)&&pinned(26,15)) {
        passGate(b);
        lights.push([24.28,1.66,15.68],[27.72,1.66,15.68]);
      }
      break;
    case 1:
      bind([[19,20],[19,23],[19,26],[19,29],[31,17],[33,20],[35,21],[23,13]],bamboo);
      break;
    case 2:
      if(pinned(19,23)) sunRack(b,19,23,false);
      bind([[19,27],[19,25],[35,20],[31,16]],(_,x,z)=>reeds(b,x,z,false));
      break;
    case 3:
      lotus(floor,27,28,0xac8159,8);
      standards([[22,16],[26,16],[29,17]],0xba4827);
      break;
    case 4:
      standards([[15,22],[15,26],[15,30]],0x973326,true);
      standards([[17,18],[24,18]],0xb7612e);
      bind([[15,24],[15,29]],jars);
      break;
    case 5:
      standards([[15,22],[15,27],[15,34]],0x8d452a,true);
      bind([[16,24],[16,20],[15,30]],bamboo);
      break;
    case 6:
      if(pinned(19,23)) sunRack(b,19,23,true);
      bind([[19,17],[19,27],[33,19]],bamboo);
      break;
    case 7:
      bind([[19,20],[19,25],[33,18],[19,29]],(b,...args)=>peach(b,flowers,...args));
      bind([[19,22],[19,28],[33,19]],(_,x,z)=>crag(b,x,z,1.11));
      break;
    case 8:
      walkway(floor,grid,26,31,true,14);
      burner(17,26);burner(35,31);
      standards([[16,24],[16,27]],0xbb6837,true);
      break;
    case 9:
      walkway(floor,grid,28,26,false,9);
      bind([[36,28],[33,30],[34,32]],bamboo);
      break;
    case 10:
      bind([[19,22],[19,25],[19,28],[36,21]],(_,x,z)=>crag(b,x,z,1.56));
      standards([[19,24],[19,27]],0x203f50,true);
      break;
    case 11:
      bind([[19,21,1.08],[19,24,1.23],[19,26,1.09],[20,30,1.26],[19,32,1.27],
        [32,18,1.21],[33,19,1.12],[34,21,.98],[38,25,1.1]],(b,...args)=>peach(b,flowers,...args));
      break;
    case 12:
      standards([[23,27],[31,27]],0x24708a);
      bind([[21,24],[23,28],[22,23]],(_,x,z)=>reeds(b,x,z,true));
      break;
    case 13: {
      const water=(u,v)=>{const tile=grid.groundAt(u,v);return (tile>=154&&tile<=261)||tile===494;};
      for(let x=19;x<48;x++) for(let z=13;z<45;z++) {
        if(!water(x,z) || battleCellSeed(x,z)%3===0) continue;
        if(!water(x,z-1)||!water(x-1,z)||!water(x+1,z)||!water(x,z+1)) reeds(b,x,z,true);
      }
      break;
    }
    case 14:
      if(pinned(13,28)&&pinned(20,24)) {
        wudang(b,floor);
        for(const s of [-4,0,4]) lights.push([13.7,2.04,28.5+s],[20+s,2.04,24.7]);
      }
      break;
    case 15:
      bind([[22,20],[24,20],[26,21],[28,23]],(_,x,z)=>silk(b,x,z,false,0x245c61));
      break;
    case 16: case 17: case 18:
      cavern(b,grid,id,lights);
      break;
    case 19:
      if(pinned(30,27)) shrine(b,wallFrame(b,30,0,27),12,'sun');
      lotus(floor,29.5,35.5,0x915329,8);
      break;
    case 20:
      if(pinned(31,21)) shrine(b,wallFrame(b,31,0,21),10,'jade');
      lotus(floor,31,27,0xc4a685);
      break;
    case 21:
      if(pinned(31,29)) {incense(b,31.5,29.5);lights.push([31.5,1.72,29.5,true]);}
      standards([[29,39],[33,38]],0x43534e);
      break;
    case 22:
      standards([[18,16],[21,16],[25,16],[28,16]],0x974231);
      bind([[18,24],[19,22]],jars);
      break;
    case 23:
      bind([[13,22],[17,22],[21,22],[25,22]],(_,x,z)=>silk(b,x,z,false,0x941727));
      lotus(floor,19,27,0xbb6e3e,18);
      break;
    case 24:
      bind([[10,28],[10,30],[11,32],[18,16]],jars);
      bind([[10,29],[10,26],[16,16],[20,15]],bamboo);
      break;
    case 25:
      for(let i=19;i<=33;i+=2) if(pinned(i,22)) {
        const h=i%4===1?2.33:1.87;
        b.turn(i,1.12,22,8,[[0,.3,slate],[.29,.25,brass],[h-.32,.116,slate],[h-.16,.24,brass],[h,0,0xfcd677]]);
        b.lantern(i,h+.38,22.26);
        lights.push([i,h+.4,22.32]);
      }
      break;
  }
}
