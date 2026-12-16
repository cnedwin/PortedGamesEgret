import { BOX, TAPER, grad } from './shapes.mjs';
import { BRONZE, WOOD, SILK, PAINT, STONE, PLASTER } from './craft.mjs';
import { TAU, ink, jade, ivory, wood, sides, gold, ring, crown, vase, turned } from './pavilion-craft.mjs';

export function gear({box,rod,add},n,tint) {
  add(ring,0,0,0,1.18,2,1.18,tint,BRONZE,[Math.PI/2,0,0]);
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,x=Math.sin(a),y=Math.cos(a);
    box(x*1.23,y*1.23,0,.21,.23,.29,tint,BRONZE,[0,0,-a]);
    if(i%2===0)box(x*.684,y*.684,0,.111,.95,.109,tint,BRONZE,[0,0,-a]);
  }
  rod(0,0,0,.33,.46,ink,BRONZE,[Math.PI/2,0,0]);
  rod(0,0,0,.223,.58,gold,BRONZE,[Math.PI/2,0,0]);
}

export function mechanism(site,large,s) {
  const {box,bar,rod}=site.local();
  const strut=0x563747;
  box(0,.21,0,4.27,.42,1.87,ink);
  for(const d of sides) {
    box(d*1.58,1.99,-.42,.18,3.42,.24,strut,WOOD);
    box(d*1.58,.55,-.42,.36,.33,.42,gold,BRONZE);
    bar([d*1.58,.36,.68],[d*1.58,2.4,-.42],.114,ink,WOOD,BOX);
    rod(d*1.58,3.67,-.42,.17,.27,gold,BRONZE);
  }
  box(0,1.99,-.42,3.42,.34,.23,0x945977,PAINT);
  box(0,3.51,-.42,3.84,.17,.27,strut,WOOD);
  gear(site.local(0,2,.01,1.1),16,0xba8550);
  gear(site.local(s*1.8,1.29,.09,.5),8,0x91a886);
  if(large){
    gear(site.local(-2.88,2.52,.18,1.22),16,jade);
    gear(site.local(2.94,2.5,.19,.79),12,jade);
    for(const x of [-2.88,2.94]) {
      box(x,.22,0,1.74,.44,1.62,ink);
      box(x,1.87,-.39,.34,3.21,.34,strut,WOOD);
      rod(x,2.52,0,.163,1.05,gold,BRONZE,[Math.PI/2,0,0]);
      bar([x,.25,.63],[x,2.43,-.32],.11,jade,BRONZE,BOX);
    }
  }
}

const leaf=turned([[0,0],[.28,.99],[.68,.81],[1,0]],4);
export function bamboo({bar,add},s,low) {
  for(let i=0;i<(low?3:4);i++){
    const x=s*(i*.33-.53),z=(i%2)*.47,h=2.84+2.05*Math.sin(.42+i*1.35)**2;
    const p=t=>[x+s*t*(.14+i*.128),t*h,z-.35*t*t];
    for(let j=0;j<6;j++){
      const a=j/6;
      bar(p(a),p(a+.17),.082-.032*a,0x456457,WOOD);
      bar(p(a),p(a+.012),.169-.064*a,0xb6af70,WOOD,BOX);
      if(j>=3){
        const d=j%2?s:-s;
        const [x,y,z]=p(a+.067);
        bar(p(a+.02),[x+d*.61,y+.22,z],.035,0x476e46,WOOD,BOX);
        for(const t of [-.4,0,.43]){
          add(leaf,x+d*.39,y+.1,z,.085,.78,.044,grad(0x628047),PLASTER,[t,t,-d*(1.36+t)]);
        }
      }
    }
  }
}

export function stupa({rod,box,ball,add,plinth}) {
  plinth(1.95,ivory);
  for(let j=0;j<3;j++){
    const d=2.85-j*.37;
    box(0,.698+j*.35,0,d,.36,d,j===1?0x972d23:ivory,PLASTER);
  }
  ball(0,2.29,0,1.032,1.19,1.032,grad(ivory),PLASTER);
  box(0,3.38,0,1.05,.646,1.05,0x933428,WOOD);
  box(0,3.756,0,1.28,.11,1.28,gold,BRONZE);
  for(let j=0;j<9;j++){
    rod(0,3.89+j*.189,0,.551-.043*j,.21,gold,BRONZE);
    rod(0,3.96+j*.189,0,.597-.043*j,.039,wood,WOOD);
  }
  add(crown,0,5.49,0,.81,.81,.81,gold,BRONZE);
}

// The cord sags between anchors. The top of each pennant follows that cord.
export function prayerLine({bar,box,rod,add},a,b) {
  const [dx,dy,dz]=b.map((v,i)=>v-a[i]);
  const angle=Math.atan2(-dz,dx),span=Math.hypot(dx,dz);
  const point=t=>[a[0]+dx*t,a[1]+dy*t-1.56*t*(1-t),a[2]+dz*t];
  const colors=[0x364e9a,ivory,0xb72a28,0x428264,0xeeb93f];
  for(let i=0;i<9;i++) {
    const [x,y,z]=point((i+.5)/9);
    bar(point(i/9),point((i+1)/9),.025,wood);
    box(x,y-.326,z,span*.098,.65,.047,colors[i%5],PLASTER,[-.12-.09*Math.sin(i*2.45),angle,Math.atan2(dy-1.56+3.12*(i+.5)/9,span)]);
  }
  for(const [x,y,z] of [a,b]){
    rod(x,y*.5,z,.066,y,wood,WOOD);
    rod(x,.254,z,.168,.51,0x8f3926,WOOD);
    add(crown,x,y,z,.276,.38,.276,gold,BRONZE);
  }
}

const fire=turned([[0,0],[.1,.74],[.27,.96],[.46,.67],[.62,.47],[.9,.144],[1,0]],7);
export function altar({add,rod,plinth,bar},height) {
  plinth(1.44,0xb89979);
  rod(0,.99,0,.475,1.2,0x7e3331,WOOD);
  for(const y of [.69,1.33])rod(0,y,0,.64,.137,gold,BRONZE);
  add(TAPER,0,1.69,0,1.23,.79,1.23,ink,BRONZE,[Math.PI,0,0]);
  rod(0,2.046,0,1.24,.129,gold,BRONZE);
  add(ring,0,3.21,-.53,1.54,.91,1.54,gold,BRONZE,[Math.PI/2,0,0]);
  for(let i=-4;i<=4;i++){
    const a=i*.3927;
    bar([Math.sin(a)*1.54,3.21+Math.cos(a)*1.54,-.53],[Math.sin(a)*1.86,3.21+Math.cos(a)*1.86,-.53],.041,gold,BRONZE);
  }
  for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    add(fire,Math.sin(a)*.533,2.078,Math.cos(a)*.54,.38,(i%2 ? .57:.73)*height,.36,grad(0xff6320,1.18,.85),PLASTER,[0,a+Math.PI/2,.29]);
  }
  add(fire,0,2.083,.03,.62,height,.58,grad(0xffcf46,1.04,1.4),PLASTER,[0,0,-.113]);
}

export function medicine({box,rod,ball,add,plinth}) {
  plinth(1.45);
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    rod(.84*Math.sin(a),.944,.84*Math.cos(a),.126,.91,gold,BRONZE);
  }
  ball(0,1.81,0,1.35,1.08,1.35,jade,BRONZE);
  for(const [h,r] of [[1.34,1.261],[1.76,1.38],[1.85,1.38],[2.432,1.16],[2.565,1.27]]){
    rod(0,h,0,r,.064,gold,BRONZE);
  }
  for(const s of sides) {
    add(ring,1.35*s,2.044,0,.443,1.43,.448,gold,BRONZE,[Math.PI/2,0,0]);
    box(1.35*s,1.809,0,.446,.161,.161,jade,BRONZE);
  }
  add(crown,0,2.695,0,.853,.694,.853,gold,BRONZE);
}

export function herbRack({box,rod,add},low) {
  for(const s of sides){
    rod(s*1.05,1.53,0,.086,3.055,wood,WOOD);
    rod(s*1.05,.18,0,.189,.36,ink,STONE);
  }
  box(0,2.94,0,2.86,.157,.29,0xac9262,WOOD);
  for(let i=0;i<3;i++){
    const y=.58+i*.813;
    box(0,y,0,2.36,.1,1.27,wood,WOOD);
    box(0,y+.056,.6,2.48,.112,.088,gold,WOOD);
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.349;
      for(let k=0;k<(low?2:3);k++){
        add(leaf,x,y+.055,k*.264-.22,.15,.526,.118,[0x8aab46,0xdb8044,0xe2b83e][i],PLASTER,[.43,j,Math.sin(j)*.31]);
      }
    }
  }
}

export function jar({add,rod},tone) {
  add(vase,0,0,0,.92,1.52,.92,tone,BRONZE);
  rod(0,1.52,0,.37,.064,ink,WOOD);
  rod(0,.85,0,.632,.27,0xf1db92,PAINT);
}

export function mast({rod,box,bar},tint=0x9e4332) {
  rod(0,2.86,0,.087,5.72,wood,WOOD);
  for(let i=0;i<6;i++){
    const y=2.146+i*.583, z=.144+.34*Math.sin(i*.635);
    const w=3.23-i*.19;
    box(0,y,z,w,.62,.078,tint,PLASTER,[.321*Math.cos(i*.635),0,0]);
    box(0,y-.294,z-.11*Math.cos(i*.635)+.04,w+.14,.059,.104,0x553626,WOOD);
  }
  for(const x of [-1.98,1.98])bar([0,5.66,0],[x,.11,0],.027,0x947348);
  box(0,5.49,.06,2.47,.096,.12,wood,WOOD);
}

export function dock({box,rod}) {
  for(let i=-5;i<=5;i++)box(i*.869,.28,1.7,.85,.295,1.71,i%2?0x785138:0x8e694c,WOOD);
  for(const x of [-4.4,-2.2,0,2.2,4.4]) {
    rod(x,.567,2.41,.161,1.134,wood,WOOD);
    rod(x,.921,2.41,.17,.12,gold,BRONZE);
  }
  box(-.525,.48,-.416,4.67,1.04,1.42,ink,WOOD);
  for(const s of sides) {
    const tilt=[0,0,s*.39];
    box(-.525+s*2.907,.749,-.416,1.64,.922,1.42,wood,WOOD,tilt);
    box(-.525+s*2.907,1.212,-.416,1.74,.11,1.48,gold,WOOD,tilt);
  }
  box(-.525,1.0,-.416,4.72,.108,1.49,gold,WOOD);
}

export function shelter({bar,box,add},color){
  for(const s of sides){
    const tilt=[0,0,s*.75];
    box(1.04*s,1.1,0,.092,3.105,3.62,color,PLASTER,tilt);
    bar([-2.15*s,.03,1.85],[0,2.396,1.85],.083,wood);
    box(.56*s,1.064,1.614,.569,2.06,.082,0xc95939,SILK,tilt);
  }
  bar([0,2.33,-2.09],[0,2.33,2.067],.095,wood);
  box(.986,1.235,.72,.135,.557,.836,0xa74532,PLASTER,[0,0,.75]);
  add(vase,-1,.12,2.12,.673,.97,.673,0x733b28,WOOD);
}
