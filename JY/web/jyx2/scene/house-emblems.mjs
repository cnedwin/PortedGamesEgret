import { wallFrame } from './dream-craft.mjs';
import { censer, offering, qin, sutras } from './court-furnishings.mjs';
import { placeStyle } from './place-style.mjs';

const ink = 0x181e23, rice = 0xe6cc99, bronze = 0x93643e;
const dressedHalls = new Set([11,18,19,26,27,28,33,36,43,57,75]);

// Flat-cut brass and silk in the same vertical plane as the lintel. A
// motif is cut into the panel above eye level, never across a doorway.
export function houseMark(b, frame, y, depth, style, size = 1) {
  const {at,beam,panel} = frame;
  const {wood,silk,gold,motif} = style;
  const p = (x,h,d=.023) => at(x*size,y+h*size,depth+d);
  function stroke(x,h,a,c,w=.018) {
    const k=w/Math.hypot(a-x,c-h), u=(c-h)*k,v=(x-a)*k;
    b.face(gold,p(x+u,h+v),p(x-u,h-v),p(a-u,c-v),p(a+u,c+v));
  }
  const leaf = (x,h,a,c,w) => {
    const k=w/Math.hypot(a-x,c-h), u=(c-h)*k,v=(x-a)*k;
    b.face(gold,p(x,h),p((x+a)*.5-u,(h+c)*.5-v),p(a,c),p((x+a)*.5+u,(h+c)*.5+v),rice);
  };
  beam(0,y-.182*size,depth,.785*size,.364*size,.028,wood,ink);
  panel(0,y-.149*size,depth+.016,.731*size,.298*size,silk);
  for (const sign of [-1,1]) {
    beam(.39*size*sign,y-.189*size,depth,.049*size,.377*size,.036,bronze,wood);
    panel(.321*size*sign,y-.131*size,depth+.020,.018*size,.262*size,gold);
  }
  switch (motif) {
    case 'peak':
      for (const s of [-1,1]) {
        stroke(s*.13,-.086,0,.114);
        stroke(s*.254,-.086,s*.145,.054,.011);
        stroke(s*.145,.054,s*.08,-.04,.011);
      }
      break;
    case 'blade':
      leaf(-.18,-.08,.237,.088,.036);
      stroke(-.128,.041,-.059,-.109,.013);
      stroke(-.248,-.111,-.075,-.038);
      break;
    case 'flame':
      for (let i=-1;i<=1;i++) leaf(.051*i,-.109,.126*i+.036,.129-.056*Math.abs(i),.039);
      break;
    case 'leaf':
      stroke(-.17,-.105,.096,.103,.012);
      leaf(-.07,-.034,-.164,.094,.031);
      leaf(-.008,-.016,.19,-.048,.042);
      leaf(.025,.046,.187,.129,.028);
      break;
    case 'lotus':
      for (let i=-2;i<=2;i++) leaf(0,-.097,i*.115,.123-.071*Math.abs(i),.031);
      break;
    case 'cloud':
    case 'wave':
      for(let i=0;i<14;i++) {
        const crest = t => Math.sin(t*.67)*.045;
        const u=i*.036-.253, v=u+.036;
        stroke(u,crest(i),v,crest(i+1),.015);
      }
      if (motif==='cloud') {
        stroke(-.201,-.085,.082,-.085,.012);
        stroke(-.08,.081,.16,.081,.012);
      }
      break;
    default: {
      const n = {wheel:8,sun:12,star:5,flower:6,moon:9}[motif] ?? 6;
      for (let i=0;i<n;i++) {
        const a=i*2*Math.PI/n;
        const dx=Math.sin(a), dy=Math.cos(a);
        const r=motif==='star' ? .029 : .059;
        leaf(dx*r,dy*r,dx*.134,dy*.134,n>7 ? .015 : .032);
      }
      break;
    }
  }
}

function pharmacy(b, f, style) {
  // Unglazed medicine bottles, wax seals and a handful of drying leaves.
  f.beam(0,0,0,.81,.042,.47,style.wood,ink);
  for (const [i,h] of [.21,.31,.23].entries()) {
    const x=-.254+i*.254;
    b.turn(...f.at(x,.042,-.062),8,[[0,.066,0x203832],[h*.28,.102,0x3e7568],
      [h*.72,.085,0x8cb39b],[h*.84,.048,rice],[h,.049,bronze],[h,0,style.wood]]);
    for(let j=0;j<4;j++) {
      const u=x-.091+j*.042, z=.118+.032*Math.sin(i*3+j);
      b.triangle(0x426746,f.at(u,.045,z),f.at(u+.057,.058,z+.045),f.at(u+.145,.052,z-.016),0xb5b275);
    }
  }
}

function writing(b,f,style) {
  const {beam,at} = f;
  beam(-.056,0,0,.59,.024,.411,style.silk,style.wood);
  beam(-.056,.024,0,.547,.009,.376,rice);
  for(let i=0;i<8;i++) {
    const x=.157-i*.055;
    beam(x,.033,-.028,.012,.003,.218-.023*(i%3),ink);
  }
  beam(-.245,.033,.107,.058,.003,.053,0xa32e23);
  b.turn(...at(.337,0,-.055),7,[[0,.099,ink],[.202,.089,bronze],[.221,.098,style.gold],[.221,0,ink]]);
  for(let i=0;i<4;i++) {
    const x=.288+i*.032;
    b.face(0x58301c,at(.31,.22,-.056),at(.336,.22,-.056),
      at(x+.027,.385+.031*i,-.071),at(x,.385+.031*i,-.071),rice);
  }
}

const work = {
  herbs:pharmacy,
  ink:writing,
  sutras:(b,f,style)=>sutras(b,f,style.silk),
  tea:(b,f)=>b.tea(...f.at(0,.002)),
  lotus:(b,f)=>offering(b,f,true,.263),
  qin:(b,f)=>qin(b,f,.91),
  censer,
};

export function dressHouse(map,b) {
  const style = placeStyle(map.id);
  if (!style?.motif) return;
  const {layers,width} = map;
  const free = (x,z) => {
    const i=z*width+x;
    return layers.building[i]>0 && layers.decoration[i]<=0 && !(layers.eventIndex?.[i]>=0);
  };
  const occupied = [];
  let tables = 0, marks = 0;
  return {
    table(x,z,y,angle) {
      if (!style.object || dressedHalls.has(map.id) || tables>=4 || !free(x,z)) return false;
      // A multi-tile dining table takes just one tray.
      if (occupied.some(([u,v])=>Math.abs(u-x)<=1 && Math.abs(v-z)<=1)) return false;
      occupied.push([x,z]);
      const frame = wallFrame(b,x,y,z,Boolean(angle));
      const kind = tables===0 || tables===2 ? style.object : style.object==='tea' ? 'ink' : 'tea';
      work[kind](b,frame,style);
      tables++;
      return true;
    },
    finish(placements) {
      for (const key of ['wood-door','post','wall-timber','wall-bamboo','masonry','plaster','brick']) {
        const doors = key==='wood-door', posts=key==='post';
        for(const item of placements.get(key) ?? []) {
          if(marks>=6) return;
          const {x,y:z,yWorld,h,d,angle} = item;
          if (!free(x,z) || h<1.45 || (!posts && !doors && (angle ? z : x)%4!==1)) continue;
          if (occupied.some(([u,v])=>Math.abs(u-x)+Math.abs(v-z)<5)) continue;
          const wall = wallFrame(b,x,yWorld,z,Boolean(angle));
          if (posts) {
            // Slender drops hang on the two sides of the shaft. Leave
            // the upper collar to the bespoke mount in the great halls.
            for (const s of [-1,1]) {
              wall.panel(s*.139,.37,.216,.062,h-.92,style.silk,style.wood);
              wall.panel(s*.139,.37,.221,.062,.087,style.gold);
            }
            houseMark(b,wall,h-.65,.23,style,.8);
          } else houseMark(b,wall,h-(doors ? .226 : .48),d*.5+.057,style);
          occupied.push([x,z]);
          marks++;
        }
        if(marks>=2) return;
      }
    },
    get tables(){return tables;},
    get marks(){return marks;},
  };
}
