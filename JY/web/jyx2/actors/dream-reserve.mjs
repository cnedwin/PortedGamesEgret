// Kept in the loader's static graph. If a lazy sculpt chunk is missing or a
// mixed-version module throws, these skins need no fetch or image decoder.
import { quatFromEuler } from '@egret/engine/world3d';
import { loom, side, sides, turn, blend, smooth } from './dream-loom.mjs';
import { dreamRole } from './dream-roles.mjs';
import { keyframes, rig, motions } from './dream-motion.mjs';
import { makeDoll } from './dream-doll.mjs';

function traveler(r) {
  const g = loom(r.name, r.height/17200, true);
  const { loft, jewel, strand } = g;
  rig(g,r);
  const w = r.width;
  loft([[71,21*w,15],[89,17*w,13],[98,16*w,12,0,0,1,r.sash],[102,16*w,12,0,0,1,r.sash],
    [124,19*w,13],[134,20*w,11],[140,7,7,0,0,1,r.trim],[149,5,5,0,0,1,r.skin]],
    r.main, y => blend('Hips','Chest',smooth((y-95)/27)),12);
  jewel(0,156.8,1,8.9,12.1,9.7,r.skin,'Head',16,10);
  jewel(0,152.5,10.4,1.29,2.56,1.24,r.skin,'Head');
  jewel(0,148.9,8.8,2.31,.34,.5,0x843b33,'Head');
  if (r.hair !== 'shaved') {
    jewel(0,162.5,-1,9.7,9,10.3,r.ink,'Head',14,8);
    jewel(0,170,-4,3.9,4,4.1,r.ink,'Head');
    if (r.fine || r.hair === 'plume') strand([[0,170,-4,3],[0,164,-12,4.9],[2,144,-15,1.57]],r.ink,'Queue');
  }
  if (r.beard !== 'none') strand([[0,148.2,7.4,4.51],[0,144,9,3.45],[1,136,12,.14]],r.ink,'Head');
  for (const s of sides) {
    jewel(s*3.7,155.6,9.74,.97,.54,.62,0x271a20,'Gaze');
    strand([[s*1.9,157.3,10.7,.26],[s*5.68,158,8.8,.13]],r.ink,'Head');
    strand([[s*7,139,7,1.53],[0,124,13.39,2.31],[-s*9,103,10.68,1.13]],r.trim,'Chest');
    const d=side(s), x=s*19.7*w, leg=s*9.35*w;
    loft([[81,5,5,0,x,1,r.sash],[89,7,7,0,x,1,r.trim],[107,8,8,0,x],[135,7,7,0,x],[139,3,3,0,x*.79]],
      r.main,y=>blend(d+'ForeArm',d+'Arm',smooth((y-98)/20)),10);
    jewel(x,75.9,.9,3.7,7.47,4.52,r.skin,d+'Hand');
    loft([[7,5,5,0,leg],[31,7,7,0,leg],[34,8,8,0,leg,1,r.sash],[55,9,9,0,leg,1,r.trim],[92,10,10,0,leg,1,r.main]],
      0x302733,y=>blend(d+'Leg',d+'UpLeg',smooth((y-36)/23)),10);
    loft([[0,5,11,4,leg],[4,6,13,4,leg],[11,5,8,1,leg]],0x382a32,d+'Foot',10);
  }
  return g.finish(motions(g,r));
}

// The reserve animals retain distinct proportions, gaits and clip times.
const beasts = {
  98: ['巨蟒', 0x729076, 1.8,.78,.48,.64,.57,.82,1.05],
  99: ['大雪怪', 0xbcd6e3, 4/3,.7,.48,1,.65,.88,1.17],
  100:['大鱷魚', 0x668559, 1.45,.66,.48,.68,.6,.94,.93],
  101:['大蜘蛛', 0x57243c, 5/3,11/15,4/3,.5,.53,.75,.91],
  102:['蟒牯朱蛤', 0xb6442a, 29/30,1.3,14/15,19/30,.56,.85,.91],
};
function beast(id) {
  const [name,color,...times]=beasts[id];
  const g=loom(name,.01,true), { jewel,joint,strand }=g;
  const snake=id===98, yeti=id===99, croc=id===100, spider=id===101;
  const y=yeti?120:snake?34:croc?28:spider?41:24;
  const z=yeti?31:snake?47:croc?73:spider?31:19;
  const neck=yeti?176:snake?65:y;
  joint('Body',null,0,y,0);
  joint('Head','Body',0,neck,z);
  if (snake) {
    const path=Array.from({length:17},(_,i)=>[Math.sin(i*.57)*(74-i*2),11+i*1.11,Math.cos(i*.57)*(74-i*2),11+i*.32]);
    strand([...path,[0,45,23,15],[0,neck,z,12]],color,'Body',10,40);
  } else {
    jewel(0,y,0,yeti?38:croc?34:27,yeti?52:22,croc?65:33,color,'Body',14,8);
    if (croc) strand([[0,y,-35,24],[24,17,-81,15],[37,10,-126,1]],color,'Body');
    for(const s of sides) {
      const leg=side(s);
      joint(leg,'Body',s*14,y,0);
      if (yeti) {
        strand([[s*19,93,0,18],[s*24,54,4,15],[s*26,10,2,11]],color,leg);
        strand([[s*26,143,0,18],[s*49,124,6,18],[s*57,68,11,12]],color,'Body');
        jewel(s*25,9,6,13,9,18,0x625568,leg);
      } else for(let i=0;i<(spider?4:2);i++) {
        const offset=(i-(spider?1.5:.5))*(croc?70:22), span=spider?83:croc?56:39;
        strand([[s*12,y,offset,7],[s*span*.71,y+(spider?27:1),offset*1.2,spider?4:9],
          [s*span,2,offset*1.62,spider?1:3]],color,leg,6,8);
      }
    }
  }
  jewel(0,neck,z,19,yeti?23:14,croc?36:19,color,'Head',14,8);
  for(const s of sides) {
    jewel(s*9,neck+8,z+12,4,4,4,0xeeb24b,'Head');
    jewel(s*9,neck+8,z+15,2,3,2,0x201c26,'Head');
  }
  const names=['idle','walk','attack','hit','dodge','guard','defeat'];
  if (spider) { names.push('attack-76'); times.push(1); }
  return g.finish(names.map((clip,i)=>keyframes(clip,times[i],[0,.15,.28,.46,.57,.75,.93,1],t=>{
    const beat=Math.sin(turn*t), strike=clip.startsWith('attack')?smooth(t/.46)*smooth((1-t)/.54):0;
    const fall=clip==='defeat'?smooth(t/.83):0, hurt=clip==='hit'?Math.sin(t*Math.PI):0;
    const stride=clip==='walk'?beat:0, guard=clip==='guard'?Math.sin(t*Math.PI):0;
    const pose={ 'Body.position':[clip==='dodge'?.17*Math.sin(t*Math.PI):0,y*.01,.14*strike-.073*hurt],
      'Body.scale':[1,1-.14*guard-.51*fall,1], Body:quatFromEuler([],0,.04*beat+.07*stride,0),
      Head:quatFromEuler([],-.05*beat-.16*strike+.2*hurt,.14*stride,0) };
    if (!snake) for (const s of sides) pose[side(s)]=quatFromEuler([],s*stride*.2,0,0);
    return pose;
  })));
}

export function reserveActor(key) {
  if (key==='home3d-actors/doll') return makeDoll();
  const role=dreamRole(key);
  return role ? traveler(role) : beast(Number(key.split('-').at(-1)));
}
