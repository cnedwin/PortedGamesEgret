import {ROOMS,LINKS,walkable,CORRIDOR} from '../sim/level.mjs';
import {Batch, TAU, random} from './batch.mjs';
import {brazier, gate, lamp, tower, standard, mask, drums} from './pavilions.mjs';
import {landmarks} from './relics.mjs';
import {stormBank,spill,seaFog} from './storm.mjs';

const rocks=[0x435352,0x52656b,0x253949,0x3a4d57,0x394548,0x41565c];
const bark=0x332c27;


function stone(b,x,y,z,r,h,rng,colour) {
  const base=[],cap=[],sides=6;
  const tilt=rng()*.46, az=rng()*TAU;
  for (let i=0;i<sides;i++){
    const a=az+TAU*i/sides, d=r*(.69+.45*rng()), e=.23+rng()*.45;
    const dx=Math.sin(a)*d,dz=Math.cos(a)*d;
    base.push([x+dx,y,z+dz]);
    cap.push([x+dx*e+tilt*r,y+h*(.75+.3*rng()),z+dz*e]);
  }
  const c=colour??rocks[Math.floor(rng()*rocks.length)];
  b.band(c,base.reverse(),cap.reverse());
  b.face(c,cap.reverse(),cap.map(()=>[0,0]));
}

// Split volcanic basalt columns fold in and out of the cliff at every level.
function crag(batch,x,y,z,r,h,rng,far=false){
  const n=far?8:10;
  const face=rocks[Math.floor(rng()*rocks.length)];
  const yaw=TAU*rng(), tilt=rng()-.43;
  let last;
  for(const depth of [0,.37,.69,.89,1]){
    const u=1.-depth*.47-depth**8*.28;
    const ring=[];
    for(let j=0;j<n;j++){
      const angle=yaw+TAU*j/n;
      const w=u*r*(.69+.59*rng());
      ring.push([x+tilt*depth*r+Math.cos(angle)*w,y+h*(depth+(.068*rng()-.034)),z+Math.sin(angle)*w]);
    }
    if(last)batch.band(face,last,ring);
    last=ring;
  }
  batch.face(0x3d5759,last.reverse(),last.map(()=>[0,0]),[0,1,0]);
  const count=far?3:8;
  for(let i=0;i<count;i++){
    const a=i*TAU/count+tilt,dist=r*(.64+.19*rng());
    stone(batch,x+dist*Math.cos(a),y,z+dist*Math.sin(a),r*(.16+rng()*.31),h*(rng()*.64+.20),rng);
  }
}

// Crossed branchlets, with a ragged needle cutout in the relief shader.
// Keeping the foliage in the same batch as its tree is important on mobile.
function pine(b,x,y,z,h,rng,red=false){
  const bend=rng()-.53;
  let p=[x,y,z];
  for(let k=1;k<=6;k++){
    const q=[x+(Math.sin(k*.81)+.36*k)*h*bend*.35,y+h*k/6,z+.052*h*Math.cos(k*1.22)];
    b.bar(bark,p,q,h*(.052-k*.0065));
    if(k>1){
      for(let j=0;j<3;j++){
        const a=TAU*(j/3+k*.22),w=h*(.5-k*.068)*(.6+rng()*.54);
        const tip=[q[0]+w*Math.cos(a),q[1]+.09*h*rng(),q[2]+w*Math.sin(a)];
        const branch=[q[0],q[1]-.087*h,q[2]];
        b.bar(bark,branch,tip,h*(.016-k*.0013));
        const c=red?[.28,1.12,.03]:[.02,1.05,.031];
        for(let u=0;u<4;u++){
          const size=h*(.115+rng()*.085);
          const v=u===0?.41:.78+rng()*.39;
          const X=branch[0]+v*(tip[0]-branch[0]),Y=branch[1]+v*(tip[1]-branch[1]),Z=branch[2]+v*(tip[2]-branch[2]);
          const angle=j+u*1.96,rx=size*Math.cos(angle),rz=size*Math.sin(angle);
          const rise=(.26+.58*rng())*size;
          b.face(c,[[X-rx,Y-rise*.23,Z-rz],[X+rx,Y-rise*.35,Z+rz],
            [X+rx-rz*.55,Y+rise,Z+rz+rx*.55],[X-rx-rz*.44,Y+rise,Z-rz+rx*.44]]);
        }
      }
    }
    p=q;
  }
}

function reeds(b,x,z,h,rng) {
  const lean=.12+rng()*.4;
  for(let i=0;i<8;i++){
    const a=x+(rng()-.5)*h*.9,c=z+(rng()-.5)*h*.7;
    const top=h*(.65+rng()*.6);
    const shade=[0x808459,0x5a6c3d,0x365c41][i%3];
    b.face(shade,[[a,-.03,c],[a+.07*h,0,c+.026],[a+top*(lean+.2*rng()),top,c+top*(rng()-.5)]]);
  }
}

function post(b,x,z,h,lit) {
  b.block(0x425357,x,h*.38,z,.32,h,.32);
  b.block(0x886749,x,h*.85,z,.42,.084,.42);
  b.column(lit?[2.2,.53,.083]:0x425563,x,h*.97,z,.174,.22,.11,4,TAU/8);
  b.column(0x856444,x,h*1.11,z,.25,.13,.058,4,TAU/8);
}

// Chips settle in groups against the coping. Each wedge shares the existing
// rock batch, with a dark front facet even when shadow maps are disabled.
function shingle(b,x,z,rng){
  const w=.057+.158*rng(),h=w*(.52+.51*rng());
  const a=[x-w,-.013,z-w*rng()],d=[x+.63*w,-.013,z-w*.84],e=[x+w*rng(),-.013,z+.87*w];
  const p=[x+w*(rng()-.53)*.55,h,z];
  b.face(0x95a49d,[a,p,d]);
  b.face(0x536469,[d,p,e]);
  b.face(0x383e44,[e,p,a]);
}

function causeway(path,rail,foam,i,low){
  const [a,b]=LINKS[i].map(k=>ROOMS[k]);
  const len=Math.hypot(b.x-a.x,b.z-a.z), dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  const at=(u,v,y)=>[a.x+dx*u+dz*v,y,a.z+dz*u-dx*v];
  const w=CORRIDOR, l=Math.sqrt(a.r*a.r-w*w)-.035,r=len-Math.sqrt(b.r*b.r-w*w)+.035;
  const p=(u,v)=>at(u,v,-.026);
  const timber=i>=5;
  path.face([timber?.011:.019,.154,.164],[p(l,-w),p(r,-w),p(r,w),p(l,w)],
    [[l,-w],[r,-w],[r,w],[l,w]],[0,1,0]);
  const rng=random(42+i);
  for(const side of [-1,1]){
    const v=side*w;
    rail.face(0x2c4049,[at(l-1,v,-1.25),p(l-1,v),p(r+1,v),at(r+1,v,-1.25)]);
    foam.face(0xffffff,[at(l,v,-.64),at(r,v,-.64),at(r,v+side,-.64),at(l,v+side,-.64)],
      [[0,1],[0,1],[1,1],[1,1]]);
    rail.bar(timber?0x54362d:0x726653,at(l,v*.96,.04),at(r,v*.96,.04),.26,.19);
    rail.bar(timber?0x34221d:0x34404a,at(l,v,-.12),at(r,v,-.12),.4,.25);
    rail.bar(0x967248,at(l,v*.91,.026),at(r,v*.91,.026),.052);
    const segments=Math.max(1,Math.ceil((r-l)/3.6));
    for(let j=0;j<=segments;j++){
      const u=l+(r-l)*j/segments, [x,,z]=at(u,v,0);
      const h=i===3||i===4?1.27:.94;
      post(rail,x,z,h,j%2===0);
      rail.column(timber?0x553226:0x41454a,x,-.33,z,.33,1.05,.308,6);
      rail.column(0x977243,x,.158,z,.346,.065,.326,6);
      if(!low&&j%2===0&&r-l>1.4) {
        rail.bar(0x84562f,at(u,v*.70,-.54),at(u,v*1.132,-.02),.156);
        rail.bar(0x8f623d,at(u,v*.988,-.11),at(u,v*1.17,-.11),.2);
      }
      if(j===segments||rng()<.14)continue;
      const d=(r-l)/segments;
      for(let k=0;k<6;k++){
        const end=n=>at(u+d*n/6,v,h*(.8-.29*Math.sin(n*Math.PI/6)));
        rail.bar(0x654f38,end(k),end(k+1),.058);
        if(!low&&k%2===0)rail.bar(0x9f7947,end(k),end(k+.31),.078);
      }
      rail.bar(0x415058,at(u,v,.27),at(u+d,v,.27),.095);
    }
    for(let j=0;j<r-l;j++){
      const [x,,z]=at(l+rng()*(r-l),v+side*(.27+rng()*.48),0);
      stone(rail,x,-1,z,.32+rng()*.45,.49+rng()*.76,rng);
    }
  }
}

export function island(parent,m,index,lamps,low,roofs,wheels,fx){
  const {x,z,r,id}=ROOMS[index], rng=random(index*751+81), moss=random(index+1702);
  const drowned=index>=11&&index<=15, windy=index>=16, wetland=index>=6&&index<=10;
  const floor=new Batch(256), rocks=new Batch(low?6144:10240), joints=new Batch(8192), foam=new Batch(256);
  const point=(a,d,y)=>[x+d*Math.cos(a),y,z+d*Math.sin(a)];
  const steps=48;
  const gateway=index===1||index===3||index===8||index===18;
  const tint=(index===3||index===2) ? .153 : .11;
  // The ratio of blue to green tells the paving pass where to shade the jambs.
  const paving=[r/32,tint,tint*(gateway ? .97 : 1.11)];
  // A soft lantern bloom shares the island's fire batch. Its centre sits just
  // ahead of the housing so the nearest opaque screen still clips the glow.
  const halo=(u,h,v,s,colour=[.84,.235,.035])=>{
    const y=s*.83,d=s*.54;
    fx.face(colour,[[u-s,h-y,v+d],[u+s,h-y,v+d],[u+s,h+y,v-d],[u-s,h+y,v-d]]);
  };
  if(index===5){
    stormBank(parent,m.sky,z,low);
    const detail=random(5412);
    for(const sign of [-1,1]){
      const u=sign*19.47,v=z-4.66,h=sign<0?5.76:6.63;
      crag(rocks,u,-1.3,v-2.11,2.89,h+1.02,detail,true);
      for(let i=0;i<(low?4:8);i++){
        const x=u+sign*(1.92+i*.62);
        const size=h*(.64+.73*detail());
        stone(rocks,x,-1.1,v-detail()*2.8,.97+detail(),size,detail);
      }
      // Keep the lip in contact with solid rock even on the leaner
      // scenery tier. Two shoulders interrupt its otherwise level edge.
      rocks.block(0x344750,u,h*.5-.42,v-1.1,3.74,h+.72,2.93);
      for(const side of [-1,1]){
        const q=u+sign*side*1.84;
        stone(rocks,q,-1.1,v+.21,.84,h*(side<0?1.19:1.34),detail);
        stone(rocks,q+sign*.64,-1.08,v+.85,.92,h*.98,detail);
      }
      pine(rocks,u+sign*1.76,h*.83,v-.69,2.78,detail);
      spill(rocks,fx,u,v,h,2.41);
      const lampX=sign*.736;
      halo(lampX,5.28,z-18.97,.79,[1.34,.35,.058]);
      // A brighter copper brow catches the light in front of the moon.
      joints.bar([1.83,.53,.09],[sign*.19,5.69,z-19.08],[sign*1.15,6.02,z-19.08],.068);
      joints.bar([1.83,.53,.09],[sign*1.15,6.02,z-19.08],[sign*1.05,5.11,z-19.08],.059);
      seaFog(fx,sign*22.4,z-1.8,11.8,3.61);
      seaFog(fx,sign*9.87,z-10.93,7.66,2.54);
      // A narrow runnel flanking the sacred stair.
      const a=sign*3.21;
      rocks.face([0,0,4],[[a-.26,.113,z-13.76],[a+.26,.113,z-13.76],
        [a+.19,2.56,z-18.42],[a-.19,2.56,z-18.42]]);
      seaFog(fx,a,z-13.12,2.94,1.15);
    }
    // Place the storm behind the bronze drum, sloping back with its face.
    // The shaft cards stop in the air over the rear pylons. All three
    // effects share the island's existing additive lamp draw.
    const d=z-20.63;
    fx.face([0,0,2],[[-21,-1,d+1.12],[21,-1,d+1.12],[21,17,d-2.03],[-21,17,d-2.03]]);
    for(const sign of [-1,1]){
      const a=sign*5.82;
      fx.face([0,0,3],[[a-3.83,.13,z-5.1],[a+3.83,.13,z-5.1],
        [a*.43+1.29,7.7,z-15.46],[a*.43-1.29,7.7,z-15.46]]);
    }
  }
  const uv=([a,,c])=>[a-x,c-z];
  const grit=random(981+index);
  for(let j=0;j<steps;j++){
    const a=j*TAU/steps,c=(j+1)*TAU/steps;
    const edge=(theta,d=0,y=-.011)=>point(theta,r+d,y);
    const points=[[x,-.011,z],edge(c),edge(a)];
    floor.face(paving,points,points.map(uv),[0,1,0]);
    const [px,,pz]=edge((a+c)*.5,.61);
    if(walkable(px,pz)) continue;
    rocks.face(0x2c3d43,[edge(a,0,-1.12),edge(a),edge(c),edge(c,0,-1.12)]);
    const ext=.7+rng();
    foam.face(0xffffff,[edge(a,.13,-.65),edge(c,.13,-.65),edge(c,ext,-.65),edge(a,ext,-.65)],
      [[0,1],[0,1],[1,1],[1,1]]);
    rocks.bar(0x666559,edge(a,-.085,.027),edge(c,-.085,.025),.23,.15);
    if(j%3===0 && (index<6||grit()>.46)){
      for(let k=0;k<(low?4:6);k++){
        const [u,,v]=edge(a+grit()*.16,-.26-grit()*.94);
        shingle(rocks,u,v,grit);
      }
    }
    if(rng()<.75){
      const size=.33+rng()*.95;
      stone(rocks,px,-1,pz,size,.6+rng()*1.13,rng);
    }
    if(rng()<.62) reeds(rocks,px-.4*Math.cos(a),pz-.4*Math.sin(a),.24+rng()*.37,rng);
    if(moss()<.42){
      const count=low?1:3;
      for(let k=0;k<count;k++){
        const [u,,v]=point(a+(c-a)*moss(),r+.29+moss(),0);
        const h=moss()*.52+.15;
        stone(rocks,u,-.81,v,h*.73,h,moss,k%3?0x374751:0x4f6240);
      }
    }
    if(wetland&&moss()<.74){
      reeds(rocks,px,pz,.52+moss()*.77,moss);
      reeds(rocks,px-.25,pz+.26,.38+moss()*.48,moss);
    }
    if(j%6===1) {
      for(let k=0;k<4;k++) {
        const angle=a+.012*k,[vx,,vz]=point(angle,r-.12-rng()*.42,0);
        reeds(rocks,vx,vz,.2+.32*rng(),rng);
      }
    }
    if(j%4===0&&index!==0){
      const ember=rng()>.6;
      post(joints,px,pz,1.3,ember||index===4);
      if(index===4){
        joints.column(0x856649,px,.25,pz,.293,.085,.23,6);
        halo(px,1.26,pz+.23,.72,[.78,.24,.042]);
      }
    }
  }

  const origin=index===0;
  // Ore streaks, eroded river edges and clusters of wind-bent pines.
  for(let j=0;j<(low?6:9);j++){
    const a=TAU*(j+.6)/9, [u,,v]=point(a,r+2.8,0);
    if(walkable(u,v,-1.27))continue;
    if(origin && a>Math.PI && a<Math.PI*1.68)continue;
    if((index===8||index===18)&&u>x+r*.9)continue;
    if(index===13&&u<x-r*.91)continue;
    if(index===5&&v<z-r+.75)continue;
    const high=Math.sin(a)<.18;
    const h=high?1.35+rng()*4:.84+rng();
    crag(rocks,u,-1.6,v,2.32,h+1.2,rng,low);
    if(high&&j%2===1)pine(rocks,u-.6,h*.45,v+.52,2.51+rng()*1.32,rng,windy||index===1);
    if(high&&j%2===0)pine(rocks,u,h*.6,v,1.9+rng()*1.91,rng,windy||index===1);
    if(high && (index===5||index===12||index===13) && Math.sin(a)<-.26){
      const x=u+Math.cos(a)*2,d=v+Math.sin(a)*2;
      const peak=index===5?6.7+rng()*2.41:6+rng()*8;
      crag(rocks,x,-1.45,d,3.1,peak,rng,low);
      if(index===5){
        const wind=random(661+j);
        for(let i=0;i<(low?5:9);i++){
          const a=wind()*TAU;
          stone(rocks,x+2.7*Math.sin(a),-1.36,d+2.22*Math.cos(a),.81,peak*(.31+.58*wind()),wind);
        }
        pine(rocks,x+.14,peak*.64,d,2.85,wind);
      }
    }
  }
  for(let j=0;j<(low?21:44);j++){
    const a=rng()*TAU,d=r*(.655+.33*rng()),[u,,v]=point(a,d,0);
    const w=rng()*.09+.023;
    if(j%3)rocks.face(wetland?0x6d7740:drowned?0x80768a:j%2?0x89603a:0xa33a1f,[[u,.009,v],[u+w,.018,v-w],[u+w*2,.007,v+.6*w]]);
    else stone(rocks,u,-.014,v,.041+rng()*.15,.046+rng()*.126,rng);
  }
  const light=(u,v,scale=1)=>{
    brazier(joints,u,v,scale);
    lamps.push({x:u,y:1.54*scale,z:v,size:scale,index});
  };
  for (const sign of [-1,1]){
    const k=index===5?.49:origin?.70:.58;
    const u=x+sign*r*k,v=z-r*(origin?.59:.72);
    if(index!==4 && !walkable(u+.95*sign,v-1.4)) light(u,v,index===5?1.36:.91);
  }
  if(origin){
    light(5.03,54.65,1.12);
    light(-6.37,56.3,.92);
    for(const sign of [-1,1]){
      const u=sign*5.39;
      joints.block(0x455660,u,.49,48.32,1.6,1.25,1.62);
      joints.column(0x263b41,u,1.27,48.32,.67,.3,.79,8);
      joints.column(0x88603b,u,1.45,48.32,.77,.093,.77,8);
      joints.column(0x475761,u,2.14,48.32,.50,1.38,.41,8);
      joints.column(0xbe8453,u,2.89,48.32,.48,.14,.5,8);
      joints.column(0x33434c,u,3.17,48.32,.69,.5,.35,8);
      joints.column(0xd3a970,u,3.41,48.32,.38,.071,.29,8);
      joints.column(0x86613a,u,3.58,48.32,.19,.31,.043,8);
      lamp(joints,u,2.23,49.03,1.13);
      halo(u,2.23,49.31,1.46);
      mask(joints,u,.54,49.143,.93);
      for(let j=0;j<8;j++){
        const a=j*TAU/8;
        joints.column(0xb07f44,u+.47*Math.cos(a),2.075,48.32+.47*Math.sin(a),.031,1.29,.024,5);
      }
      for(let j=0;j<4;j++){
        joints.block(j%2?0x885134:0x374144,u,1.13+j*.113,48.32,1.5-.11*j,.088,1.5-.11*j,.1*j);
      }
      for(let j=0;j<3;j++){
        joints.block(j%2?0x8f6f49:0x394953,u,.015+j*.163,48.32,1.98-.12*j,.152,1.98-.12*j);
      }
    }
  }
  landmarks(joints,index,x,z,parent,m.relief,wheels,low);
  if(gateway){
    const canopy=new Batch(6656);
    const north=z-r+.47;
    gate(joints,x,north,1,canopy);
    for(const sign of [-1,1])halo(x+sign*3.27,3.12,north+.72,1.11);
    const mesh=canopy.mesh(parent,m.relief,'Gate roof · '+id,true);
    roofs.push({x,z:north,mesh,index});
  }
  if([2,17,20].includes(index)){
    const u=x+(r+2.37)*(index===20?-.83:index===17?1.18:.73),v=z-(r+2.4)*(index===17?.11:.72);
    crag(rocks,u,-1.92,v,3.46,3.13,rng,low);
    tower(joints,u,.54,v,1.16,2);
  }
  if(index===6||index===19)drums(joints,x,z-r*.69,1.05);
  if(index===5||index===8||index===13||index===18||index===3){
    for(const sign of [-1,1]){
      const u=x+sign*r*.73, v=z-r*.66;
      standard(joints,u,v,index===5?1.44:1.07,sign,drowned?0x654177:wetland?0x235d56:0x872b25);
      if(index===5){
        for(let i=0;i<3;i++){
          const a=sign*(5.08+i*2.28), d=z-r+1.52+i*1.18;
          const y=5.1-i*.72;
          joints.column(0x435763,a,y*.5,d,.86,y,.65);
          joints.column(0x866946,a,y,d,.85,.26,.72);
          joints.column(0x30434d,a,.22,d,1.08,.43,.91);
          joints.column(0x986443,a,.53,d,.95,.09,.88);
          joints.column(0x263e45,a,y+.23,d,.67,.29,.48);
          joints.column(0xb48850,a,y+.52,d,.42,.38,.06,5);
          mask(joints,a,y-.99,d+.74,1.12);
          lamp(joints,a,y-2.13,d+.85,1.36);
          halo(a,y-2.13,d+1.17,1.58);
          if(i<2){
            // A garland of votive lamps follows the descending row of
            // pylons. Its reflection breaks across the flooded side bays.
            const eye=k=>[a+sign*2.28*k,y+.26-.72*k-.46*Math.sin(k*Math.PI),d+1.18*k];
            for(let j=0;j<6;j++)joints.bar(0xaa8149,eye(j/6),eye((j+1)/6),.045);
            const [u,h,v]=eye(.5);
            joints.bar(0xad6e31,[u,h,v],[u,h-.64,v],.04);
            joints.column(0x9b2620,u,h-1.21,v,.11,.89,.048,6);
            joints.column([2.47,.26,.035],u,h-.73,v,.23,.43,.21,8);
            joints.column(0x955029,u,h-.48,v,.31,.11,.15,8);
            joints.column(0x955029,u,h-.99,v,.18,.09,.26,8);
            halo(u,h-.74,v+.33,1.06,[.9,.13,.016]);
          }
        }
      }
    }
  }
  if(index===0||index===1||index===2||index===17||index===20) {
    for(const sign of [-1,1]){
      const u=x+sign*r*.91, v=z-r*.36;
      standard(joints,u,v,index===0?.88:1.02,sign);
    }
  }
  // The receiving island owns a crossing's deck and foam. None of the links
  // end at the shore, so title composition stays independent of the maze.
  for(let i=0;i<LINKS.length;i++)if(LINKS[i][1]===index)causeway(floor,joints,foam,i,low);
  floor.mesh(parent,m.stone,'Rain paving · '+id);
  rocks.mesh(parent,m.relief,'Shingle · '+id,false);
  joints.mesh(parent,m.relief,'Court · '+id,true);
  foam.mesh(parent,m.sea,'Foam · '+id);
}

// The drowned capital only appears from the starting shore. The camera
// stays south of its facades, even when it rises into the chase view. Omit
// the permanently hidden faces of the many small window and lattice blocks.
class ShoreFacade extends Batch {
  block(tone,x,y,z,w,h,d,yaw=0){
    if(yaw)return super.block(tone,x,y,z,w,h,d,yaw);
    const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,f=z+d*.5,a=z-d*.5;
    this.face(tone,[[r,b,f],[r,t,f],[l,t,f],[l,b,f]]);
    if(r<4)this.face(tone,[[r,b,a],[r,t,a],[r,t,f],[r,b,f]]);
    if(l>-4)this.face(tone,[[l,b,f],[l,t,f],[l,t,a],[l,b,a]]);
    if(t<8.5)this.face(tone,[[l,t,f],[r,t,f],[r,t,a],[l,t,a]]);
    if(b>1.1)this.face(tone,[[l,b,a],[r,b,a],[r,b,f],[l,b,f]]);
  }
}

// A moored skiff with a battened sail reads in silhouette between the
// pagodas. The title skyline is culled as a unit once play begins.
function skiff(b,x,z){
  const at=(u,v,d=0)=>[x+u,v,z+.21*u+d];
  for(let i=-3;i<=2;i++){
    const gunwale=n=>at(n*.69,.043*n*n,.29);
    b.face(0x2f2324,[at(i*.58,-.79),at((i+1)*.58,-.79),gunwale(i+1),gunwale(i)]);
    b.bar(0x936943,gunwale(i),gunwale(i+1),.054);
    const chine=n=>at(n*.63,.037*n*n-.34,.22);
    b.bar(0x825531,chine(i),chine(i+1),.04);
    if(i>=-2&&i<=1)b.bar(0x624133,gunwale(i),chine(i),.064);
  }
  const peak=at(.26,3.53);
  b.bar(0x382424,at(.31,-.36),peak,.071);
  b.bar(0x453124,peak,at(-1.84,.29),.018);
  b.bar(0x453124,peak,at(1.95,.39),.018);
  b.block(0x342733,x-.54,.12,z-.04,1.12,.39,.49,.19);
  b.block(0x7b4d32,x-.54,.36,z-.04,1.38,.076,.67,.19);
  for(let i=0;i<4;i++)b.block([1.06,.29,.055],x-.92+i*.227,.123,z+.25,.126,.165,.075);
  const edge=(j,s)=>at(.68-.11*j+s*(1.08-.082*j),.7+j*.49+s*j*.041,-.17*j*(6-j)/6);
  for(let j=0;j<5;j++){
    b.face(j%2?0x844339:0x6b3433,[edge(j,-1),edge(j,1),edge(j+1,1),edge(j+1,-1)]);
    b.bar(0x36232a,edge(j,-1),edge(j,1),.043);
  }
  b.bar(0x3e2923,at(-1.37,.04),at(-1.37,1.03),.056);
  b.bar(0x815539,at(-1.37,.99),at(-1.37,.99,.35),.038);
  lamp(b,x-1.37,.66,z-.02,.61);
}

export function horizon(parent,m,low){
  // Reserve for the whole skyline so its large streams never have to grow
  // while the title loads. Future detail can safely exceed this estimate.
  const b=new ShoreFacade(low?124000:204000), rng=random(152101), ridge=random(174756);
  for(let i=0;i<77;i++){
    const d=63+rng()*31,a=-1.61+1.99*i/77;
    const x=3+Math.sin(a)*d,z=63-Math.cos(a)*d;
    const escarpment=Math.min(1,Math.abs(a+.33)*3.8);
    const y=(.10+.08*Math.sin(a*27)+.095*Math.sin(a*8))*(.19+.81*escarpment)*d;
    const r=3.5+rng()*5, h=9+Math.max(0,y)*(rng()*.7+.3);
    crag(b,x,-9,z,r,h,rng,true);
    // The peaks cut the backlit clouds. Offset vertical splinters so the
    // silhouette never resolves into a single unbroken polygonal cone.
    if(h>17) {
      for(let j=0;j<(low?5:11);j++){
        const theta=TAU*ridge(), k=.18+.57*ridge(), d=.34+.63*ridge();
        const u=x+r*k*Math.sin(theta), v=z+r*k*Math.cos(theta);
        const height=h*(.96+.15*ridge()-.43*k);
        stone(b,u,-9+h*.26,v,r*.31*d,height-h*.26,ridge);
      }
    }
  }
  for(const [x,z,y,w,h] of [[-4,8,1.36,1.07,5],[-10,13,.95,.67,2],[-24,9,1.26,.93,4],[-40,24,1.64,1.3,5],[9,16,.85,1.15,4],[-19,28,.4,.65,2]]){
    for(let k=0;k<11;k++){
      const a=TAU*k/11;
      stone(b,x+Math.sin(a)*w*3.8,-3,z+Math.cos(a)*w*4,w*2.93,4.31+y*rng(),rng);
    }
    tower(b,x,y,z,w,h,!low&&h>=4,true);
    for(let j=0;j<(low?5:8);j++){
      const radius=3.69+rng();
      pine(b,x+Math.sin(j*1.33)*w*radius,y*.42,z+Math.cos(j*1.33)*w*radius,w*(1.62+rng()*2.07),rng);
    }
  }
  for(const sign of [-1,1]){
    const x=sign===-1?-15:9,z=47;
    crag(b,x,-2,z,4.15,5.51,rng);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      const u=x+4.2*Math.sin(a),v=z+3.4*Math.cos(a);
      crag(b,u,-1.5,v,2.62,2.47+rng(),rng);
      pine(b,u,.68,v,1.41+rng()*2,rng);
    }
    pine(b,x,2.1,z,5.03,rng);
    pine(b,x+sign*2,2.4,z,4.72,rng);
  }
  for(let k=0;k<18;k++){
    const d=44+rng()*19, theta=-1.46+1.25*rng();
    const x=3+Math.sin(theta)*d,z=63-Math.cos(theta)*d;
    if(Math.abs(theta+.32)<.12)continue;
    crag(b,x,-1.61,z,3.25,2.47+rng()*2.3,rng,true);
    pine(b,x,1.36,z,4+rng()*1.56,rng);
  }
  // Windward walls link the illuminated peaks.
  for(const [a,c,d] of [[-8,-3,12],[-27,-21,11],[-38,-31,22]]){
    b.block(0x293a46,(a+c)*.5,1.06,d,c-a,1.92,1.71);
    for(let x=a;x<c;x+=.41) {
      b.block(0x314554,x,2.14,d,.24,.34,1.7);
      if(x%2<-.8)b.block([1.24,.4,.063],x,1.56,d+.93,.18,.24,.12);
    }
  }
  for(const [u,v,s] of [[-20,42,1.2],[-14,48,.87],[8,46,1.48]])standard(b,u,v,s,-1);
  skiff(b,-3.18,29.5);
  b.mesh(parent,m.relief,'Drowned capital');
}


// Light only. Which side is traversable remains entirely in canEnter().
export function makeBarrier(root,m,x,z,halfWidth,side=false,h=3.66) {
  const b=new Batch();
  const p=(sign,y)=>side?[x,y,z+sign*halfWidth]:[x+sign*halfWidth,y,z];
  b.face(0xffffff,[p(-1,0),p(1,0),p(1,h),p(-1,h)]);
  return b.mesh(root,m.barrier,'Seal at Thunder Bridge');
}
