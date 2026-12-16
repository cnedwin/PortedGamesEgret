import { BOX, TAPER, SPIKE, grad, shade } from './shapes.mjs';
import { WOOD, BRONZE, PAINT, PLASTER, STONE } from './craft.mjs';
import { TAU, sides, gold, ink, jade, ivory, wood, crown, cap, petal, turned, round } from './pavilion-craft.mjs';

export function pagoda({rod,add,box,plinth},layers,pale=false) {
  const wall=pale?ivory:0xb9aa90, tile=pale?0x9c7940:0x49524e;
  plinth(1.22,wall);
  rod(0,.686,0,.85,.312,wall);
  let y=.838;
  for(let i=0;i<layers;i++){
    const t=i/layers,w=.76-.42*t,h=(i===0?1.14:.58)-t*.18;
    rod(0,y+h*.5,0,w,h+.02,grad(wall,.94,.76),PLASTER);
    for(const side of sides) {
      box(0,y+h*.46,w*.964*side,w*.37,h*.65,.058,ink);
      box(0,y+h*.46,w*side,w*.19,h*.58,.018,0x69372b,WOOD);
    }
    y+=h;
    rod(0,y,0,w*1.19,.078,tile);
    add(TAPER,0,y+.084,0,w*1.32,.156,w*1.32,tile);
    rod(0,y+.027,0,w*1.33,.04,gold,BRONZE);
    y+=.138;
  }
  add(cap,0,y-.03,0,.68,.7,.68,tile);
  add(crown,0,y+.32,0,.51,.83,.51,gold,BRONZE);
}

const bell=turned([[0,.89],[0,1],[.09,.99],[.18,.85],[.42,.79],[1.28,.7],[1.53,.64],[1.71,.49],[1.82,.22],[1.84,0]],18);
export function belfry({box,bar,rod,add,ball},large) {
  const wall=0x803527;
  box(0,.16,0,4.62,.32,3.64,0x887e69);
  box(0,.35,0,4.45,.16,3.52,ivory);
  for(const x of [-1.66,1.66])for(const z of [-1.16,1.16]){
    rod(x,2.2,z,.16,3.8,wall,WOOD);
    for(const y of [.54,.76,3.55,3.89])rod(x,y,z,.244,.105,gold,BRONZE);
    box(x,3.84,z,.75,.23,.56,jade,PAINT);
    bar([x,3.13,z],[x*.58,3.91,z],.14,wood,WOOD,BOX);
    bar([x,4.02,z],[x*1.57,4.49,z*1.62],.13,gold,BRONZE);
  }
  box(0,4,0,4.91,.335,3.53,jade,PAINT);
  box(0,4.21,0,5.18,.112,3.86,gold,BRONZE);
  add(cap,0,4.24,0,3.05,2.1,2.47,0xb69348,BRONZE);
  add(crown,0,5.53,0,.82,.95,.82,gold,BRONZE);
  rod(0,3.42,0,.14,.92,ink,BRONZE);
  add(bell,0,1.25,0,1.13,1.13,1.13,grad(0x937846),BRONZE);
  for(const [y,r] of [[1.31,1.15],[1.51,.975],[1.69,.91],[2.52,.839],[2.68,.832]])rod(0,y,0,r,.058,gold,BRONZE);
  if(large)for(let i=0;i<12;i++){
    const a=i*TAU/12;
    ball(.86*Math.sin(a),2.13,.86*Math.cos(a),.105,.17,.105,0xcda157,BRONZE);
  }
}

export function lotus({add,rod,plinth,ball},tint=0xe5b1ac) {
  plinth(1.08);
  add(crown,0,.47,0,1.48,1.21,1.48,jade,BRONZE);
  rod(0,1.18,0,.52,.16,gold,BRONZE);
  for(let j=0;j<2;j++)for(let i=0;i<9;i++){
    const a=(i+j*.5)*TAU/9;
    add(petal,.31*Math.sin(a),1.28+.08*j,.31*Math.cos(a),.19,1.29,.39,j?tint:ivory,PLASTER,[0,a+Math.PI/2,j ? .97:.56]);
  }
  ball(0,2.22,0,.44,.59,.44,0xffcd61,BRONZE);
}

// A carved folding-wing crane on a cloud pedestal.
export function crane({rod,ball,bar,add,plinth},s) {
  plinth(1.21);
  add(cap,0,.5,0,.97,.69,.97,jade,BRONZE);
  const line=s*.55;
  for(const f of sides){
    bar([.15*f,.82,0],[.18*f,2.2,.01*f],.04,gold,BRONZE);
    rod(f*.15,1.36,0,.06,.11,gold,BRONZE);
  }
  ball(0,2.26,0,.83,.421,.37,ivory,PLASTER,[0,0,s*.23]);
  ball(-line*.83,2.36,0,.79,.24,.4,ink,BRONZE,[0,0,s*.26]);
  for(const f of sides)for(let i=0;i<3;i++){
    ball(-line*.22,2.13+i*.15,f*.265,.67-i*.04,.145,.147,shade(ivory,.83+i*.072),STONE,[0,0,s*.29]);
  }
  const spine=[[.46,2.31],[.7,2.58],[.706,2.85],[.5,3.26],[.46,3.52],[.59,3.88],[.79,4.01]];
  for(let i=1;i<spine.length;i++){
    const [x,y]=spine[i],[u,v]=spine[i-1];
    bar([u*s,v,0],[x*s,y,0],.161-.009*i,i<3?ivory:ink,STONE);
    ball(x*s,y,0,.161-.009*i,.159,.161-.009*i,i<3?ivory:ink);
  }
  ball(.86*s,4.06,0,.25,.179,.16,ivory);
  ball(.86*s,4.188,0,.154,.074,.103,0xad2f23,PAINT);
  ball(.989*s,4.093,.129,.035,.04,.043,ink);
  add(SPIKE,1.41*s,4,0,.073,.772,.08,gold,BRONZE,[0,0,-s*1.72]);
}

const semicircle=turned([[-.5,0],[-.5,1],[.5,1],[.5,0]],24,Math.PI);
export function taiji({add,box,rod}) {
  const black=0x183233,white=0xe8e8d3;
  rod(0,.156,0,5.25,.312,0x596360);
  rod(0,.37,0,5.04,.164,ivory);
  rod(0,.48,0,4.86,.096,ink);
  // Two semicircles and opposed eyes are concentric with the eight trigrams.
  const disk=(x,y,z,r,c)=>add(round,x,y,z,r,.036,r,c);
  disk(0,.54,0,3.54,gold);
  disk(0,.56,0,3.41,white);
  add(semicircle,0,.576,0,3.41,.024,3.41,black);
  for(const s of sides) {
    disk(0,.595,1.705*s,1.707,s>0?black:white);
    disk(0,.616,1.705*s,.43,s>0?white:black);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8, x=Math.sin(a),z=Math.cos(a);
    for(let j=0;j<3;j++){
      const broken=[0,1,2,3,7,6,5,4][i]&(1<<j),r=3.83+j*.3;
      for(const u of broken?[-.51,.51]:[0]){
        box(x*r+z*u,.548,z*r-x*u,broken ? .85:1.88,.04,.129,gold,BRONZE,[0,a,0]);
      }
    }
    if(z<.8){
      rod(x*4.88,.88,z*4.88,.142,.84,ivory);
      add(crown,x*4.88,1.26,z*4.88,.36,.43,.36,gold,BRONZE);
    }
  }
}

export function stele({box,rod,add},tint=0x45535d) {
  box(0,.185,0,2.07,.37,1.18,0x60655f);
  box(0,.445,0,1.87,.183,1.02,ivory);
  box(0,1.99,0,1.33,3,.58,tint,STONE);
  box(0,3.52,0,1.64,.23,.79,0x90938a);
  add(cap,0,3.63,0,1.05,.84,.69,tint);
  rod(0,4.14,0,.128,.28,gold,BRONZE);
  for(const x of [-.555,.555])box(x,2,.307,.041,2.64,.037,gold,BRONZE);
  for(let i=0;i<3;i++){
    const y=1.17+i*.806;
    box(0,y,.311,.47,.47,.048,gold,BRONZE,[0,0,.785]);
    box(0,y,.341,.34,.34,.036,tint,STONE,[0,0,.785]);
    box(0,y,.377,.126,.126,.042,gold,BRONZE);
  }
}
