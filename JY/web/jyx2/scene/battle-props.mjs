import { InstancedMesh3D, mat4Compose, quatFromEuler } from '@egret/engine/world3d';
import { createDetailBatch, wallFrame } from './dream-craft.mjs';
import { battleCellSeed } from './native-battle-terrain.mjs';

// A low, asymmetrical understory under the orchard canopy. Each thicket used
// to contain five copies of a tall garden flower intended for indoor pots.
function orchard(seed) {
  const b=createDetailBatch();
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for (let j=0;j<4;j++) {
    const x=rand()*.65-.325, z=rand()*.65-.325, h=.16+rand()*.17;
    for(let i=0;i<6;i++) {
      const angle=i*1.047+rand(), width=.055+rand()*.062, r=.114+rand()*.2;
      const dx=Math.cos(angle), dz=Math.sin(angle);
      const tip=i%3===0?0xb9be70:i%2?0x659254:0x7aa85c;
      b.face(0x29492f,[x,.005,z],[x+dx*r*.58-dz*width,h*.69,z+dz*r*.58+dx*width],
        [x+dx*r,h*(1.25-r*2),z+dz*r],[x+dx*r*.58+dz*width,h*.54,z+dz*r*.58-dx*width],tip);
    }
    if(j>1) continue;
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4, p=t=>[x+.08*Math.cos(t),h+.031+.029*Math.cos(t),z+.08*Math.sin(t)];
      b.triangle(0xbc4764,[x,h,z],p(a-.65),p(a+.65),i%2?0xffddd2:0xe998a1);
    }
  }
  return b.finish('Orchard undergrowth');
}

function brazier(b,x,y,z) {
  b.turn(x,y,z,10,[[0,.28,0x46261b],[.075,.28,0xa37142],[.1,.21,0x4f3322],
    [.17,.18,0x745239],[.68,.078,0x473529],[.75,.18,0xcfa057],[.8,.16,0x633521],
    [.97,.34,0x846130],[1,.342,0xf6c472],[1.02,0,0x5b2413]]);
  for (let k=-1;k<2;k++) {
    const h=k===0?.32:.19;
    b.turn(x+k*.124,y+1.02,z+.031*k,6,[[0,.046,0xe67728],[.078,.078,0xffefae],[h,0,0xffad4b]]);
  }
}

function teaTable(b,x,y,z) {
  b.turn(x,y,z,18,[[0,.43,0x44281e],[.14,.33,0x774c30],[.54,.25,0x482715],
    [.65,.75,0x533018],[.71,.77,0xb97539],[.76,.76,0x863626],[.77,0,0x983e27]]);
  b.tea(x,y+.77,z);
  for (const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    b.turn(x+.91*dx,y,z+.91*dz,8,[[0,.21,0x512919],[.32,.15,0x78472a],[.37,.25,0xa37435],[.4,0,0x472616]]);
  }
}

function warDrum(b,x,y,z) {
  const {at,beam}=wallFrame(b,x,y,z,true);
  for(const d of [-.31,.31]) {
    beam(0,0,d,1,.09,.15,0x70402a,0x351d18);
    for(const s of [-.36,.36]) {
      beam(s,.09,d,.09,.86,.1,0x964622,0x3f1e15);
      beam(s,.75,d,.11,.068,.12,0xda9e48);
    }
    beam(0,.57,d,.8,.096,.1,0x874021,0x432119);
  }
  // Hoop, lacquered shell and stretched hide share a horizontal axis.
  const rim=(i,r,d)=>at(r*Math.cos(i*Math.PI/8),1.12+r*Math.sin(i*Math.PI/8),d);
  const rings=[[-.45,.41,0x492118],[-.38,.45,0xe1aa55],[-.35,.45,0x8d1816],
    [0,.49,0xdc3821],[.35,.45,0x9e1813],[.38,.46,0xe7b258],[.45,.45,0x502619],
    [.46,.405,0xae713e],[.47,.35,0xf8d897]];
  for(let i=0;i<16;i++) {
    for(let k=1;k<rings.length;k++) {
      const [d,r,tone]=rings[k-1], [e,s,edge]=rings[k];
      b.face(tone,rim(i,r,d),rim(i+1,r,d),rim(i+1,s,e),rim(i,s,e),edge);
    }
    b.triangle(0xf8d897,rim(i,.35,.47),rim(i+1,.35,.47),at(0,1.12,.474),0xcb9057);
    b.face(0xffde82,rim(i-.16,.416,.47),rim(i,.393,.47),rim(i+.16,.416,.47),rim(i,.439,.47));
  }
}

function weaponRack(b,x,y,z,id) {
  const {at,beam}=wallFrame(b,x,y,z,id<1310);
  for(const s of [-.44,.44]) {
    beam(s,0,0,.11,.1,.56,0x67371f,0x321c15);
    beam(s,.1,0,.097,1.08,.14,0x99582e,0x452415);
    beam(s,1.18,0,.109,.058,.16,0xd9a65c);
  }
  beam(0,.14,0,.87,.17,.34,0x90552d,0x3b2017);
  beam(0,.91,.084,.88,.106,.08,0xbf7840,0x6c391b);
  const swords=id===1308 || id===1311;
  for(let i=-1;i<=1;i++) {
    const s=i*.245, h=1.42-.104*Math.abs(i);
    const tip=swords ? .32 : h+.36, root=swords?1.115:h;
    const a=at(s-.089,root), c=at(s+.089,root), edge=at(s,root,.064), point=at(s,tip);
    b.triangle(0x819296,a,edge,point,0xe3eef1);
    b.triangle(0xe0f3f7,edge,c,point,0xb5cfd1);
    const grip=swords?root:.3;
    beam(s,grip,0,.058,h-grip,.06,0x9d5428,0x412315);
    beam(s,root-.032,0,swords ? .228 : .104,.066,.095,0xf6bd60,0x916028);
    b.triangle(0xe74323,at(s-.04,root-.03,.05),at(s+.04,root-.03,.05),
      at(s+.096,root-.27,.081),0x811716);
  }
}

function rushCushion(b,x,y,z) {
  b.turn(x,y,z,12,[[0,.35,0x482a1b],[.045,.43,0x92542e],[.088,.438,0xe6b773],
    [.109,.408,0x93501f],[.13,.374,0xffdb95],[.14,.233,0xc18e4b],
    [.135,.19,0xf2c779],[.112,0,0xa46e33]]);
}

function throne(b,x,y,z) {
  const {at,beam,panel}=wallFrame(b,x,y,z);
  const gilt=0xf3c46c, bronze=0x965729, lacquer=0x8c1e1a;
  for(const s of [-.51,.51]) {
    for(const d of [-.33,.33]) {
      beam(s,0,d,.11,.78,.11,bronze,0x3f2116);
      b.turn(...at(s,.78,d),6,[[0,.062,bronze],[.09,.095,gilt],[.19,0,bronze]]);
    }
    beam(s,.73,0,.125,.086,.94,gilt,bronze);
  }
  beam(0,.29,0,1.19,.16,.93,gilt,bronze);
  beam(0,.45,0,1.02,.106,.78,0xc12e23,0x670f12);
  beam(0,.46,-.42,1.13,.82,.14,bronze,0x441d17);
  panel(0,.57,-.34,1,.635,lacquer,0xcb472a);
  for(const s of [-.47,.47]) beam(s,.56,-.325,.05,.67,.05,gilt);
  beam(0,1.24,-.415,1.25,.076,.18,gilt,bronze);
  for(let i=0;i<16;i++) {
    const p=(j,r,d)=>at(Math.cos(j*Math.PI/8)*r,1.01+Math.sin(j*Math.PI/8)*r,d);
    b.face(bronze,p(i,.34,-.3),p(i+1,.34,-.3),p(i+1,.283,-.26),p(i,.283,-.26),gilt);
    b.triangle(i%2 ? 0xffd479 : 0xe49f44,p(i,.283,-.26),p(i+1,.283,-.26),at(0,1.01,-.21),0x965226);
  }
}

export function battleProps(scene,field,own) {
  const martial=[19,20,21,23].includes(field);
  if (!martial && field!==11 && field!==14) return;
  const batch=createDetailBatch(), patches=[[],[]];
  function tile(id,x,z,y) {
    if (field===11 && id>=1164 && id<=1178) {
      const seed=battleCellSeed(x,z);
      patches[(seed>>>8)&1].push([x,y,z,seed]);
      return true;
    }
    if ((field===19 || field===21) && id>=1351 && id<=1354) {
      // The open terrace already has a full-size central censer.
      if(field===19 && id===1354) {
        const u=x+.5, v=z+.5;
        batch.turn(u,y,v,12,[[0,.85,0x464646],[.16,.81,0x979283],[.18,.62,0x4b4942],
          [.25,.56,0x867965],[.26,0,0xb39c70]]);
        brazier(batch,u,y+.26,v);
      }
      return true;
    }
    if (martial) {
      if (id===1302) warDrum(batch,x,y,z);
      else if (id===1281 || id===1282 || (id>=1307 && id<=1312)) weaponRack(batch,x,y,z,id);
      else if (id===1449) rushCushion(batch,x,y,z);
      else if (id===1458) {
        batch.board(x,y,z,.81,.064,.81,0x86411d,0x471e15);
        batch.board(x,y+.064,z,.79,.036,.79,0xdfa455);
        batch.board(x,y+.1,z,.73,.059,.73,0xbd622d,0x6c2b19);
      } else if (field===20 && id>=1326 && id<=1328) {
        if (id===1327) throne(batch,x,y,z);
      } else if (field===23 && id>=1379 && id<=1382) {
        if (id===1382) teaTable(batch,x+.5,y,z+.5);
      } else return;
      return true;
    }
    if (field!==14) return;
    if (id===1294) brazier(batch,x,y,z);
    else if(id>=1379 && id<=1382) {
      // The old round table is a single 2x2 painting split into four tiles.
      if (id===1382) teaTable(batch,x+.5,y,z+.5);
    } else if(id===1320 || id===1249) {
      batch.board(x,y,z,.53,.5,.52,0x83522e,0x372119);
      batch.board(x,y+.5,z,.6,.046,.59,0x9f6334);
      batch.tea(x,y+.55,z);
    } else return;
    return true;
  }
  function finish() {
    if(!batch.empty) {
      const mesh=batch.finish('Bronze offerings and tea');
      own(mesh.geometry); own(mesh.material); scene.addChild(mesh);
    }
    patches.forEach((group,index)=>{
      if(!group.length)return;
      const plant=orchard(1987+index*311);
      const grove=scene.addChild(new InstancedMesh3D(own(plant.geometry),own(plant.material),group.length));
      grove.name=plant.name; grove.castShadow=grove.pickable=false;
      const rotation=new Float32Array(4), matrix=new Float32Array(16);
      group.forEach(([x,y,z,k],i)=>{
        const w=.86+(k%19)*.02;
        quatFromEuler(rotation,0,k%187*.21,0);
        grove.setMatrixAt(i,mat4Compose(matrix,[x,y,z],rotation,[w,.73+(k%31)*.024,w]));
      });
    });
  }
  return {tile,finish};
}
