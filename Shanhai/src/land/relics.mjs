// All landmarks sit outside the walkable disc. Their stones, timber and metal
// are appended to the existing court batch, with no asset requests per room.
import {createSdfGeometry3D,sdfSweep} from '@egret/engine/world3d';
import {Batch,TAU,random} from './batch.mjs';
import {lamp,mask} from './pavilions.mjs';

const jade=0x37645a, rock=0x374953, iron=0x253139, char=0x271b1a;
const gilt=0xe1af62, brass=0x977245, cord=0x772615;

// Vertical rings are used for an ancient sluice wheel, the vault arch and
// a solar disc. A vertical ring and an inclined one share the same contour.
function hoop(b,x,y,z,r,colour,thickness,tilt=0,span=1,count=20) {
  const at=(i,d=r,h=0)=>{
    const a=(i/count-.5)*TAU*span,q=d*Math.cos(a);
    return [x+d*Math.sin(a),y+q,z+h-q*tilt];
  };
  for(let i=0;i<count;i++)b.bar(colour,at(i),at(i+1),thickness,thickness*1.28);
  return at;
}

function steps(b,x,z,n,w,rise,tread){
  for(let i=0;i<n;i++){
    const h=i*rise;
    b.block(i%2?rock:0x485a5e,x,h-.24,z-tread*i,w,.48,tread+.025);
    b.block(i%3?iron:brass,x,h-.04,z-tread*(i-.48),w+.012,.044,.052);
  }
  for(const side of [-1,1]){
    const u=x+side*w*.5;
    b.bar(iron,[u,.06,z],[u,.06+n*rise,z-tread*n],.59,.58);
    b.bar(brass,[u,.4,z],[u,.4+n*rise,z-tread*n],.078);
  }
}

function spillway(b,x,z,scale,parent,material,wheels){
  const y=4.6*scale;
  b.block(rock,x,y*.39,z,5.5*scale,1.32*y,1.52);
  b.block(jade,x,y,z,5.88*scale,.38,1.88);
  b.block(brass,x,y+.15,z,6.14*scale,.092,2.07);
  for(const side of [-1,1]){
    const u=x+side*2.23*scale;
    b.block(iron,u,y*.38,z+.61,.62*scale,1.5*y,1.44);
    for(const h of [.26,.93,1.06])b.block(brass,u,y*h,z+.63,.82*scale,.17,1.65);
    b.column(gilt,u,1.18*y,z+.61,.22*scale,.57*scale,.012*scale,6);
    lamp(b,u,y*.79,z+1.46,.93*scale);
    const v=x+side*.93*scale, d=z+.88;
    // Blue > 2 selects the cascading water in the relief material.
    b.face([.01,.2,2.1],[[v-.79*scale,-.7,d+.68],[v+.79*scale,-.7,d+.68],
      [v+.76*scale,y-.13,d],[v-.76*scale,y-.13,d]]);
  }
  const size=1.72*scale, h=1.51*scale,d=z+2.03;
  const wheel=new Batch();
  const at=hoop(wheel,0,0,0,size,0x79472a,.23*scale,0,1,16);
  hoop(wheel,0,0,.125,size,brass,.056*scale,0,1,16);
  for(let i=0;i<16;i++){
    if(i%2===0)wheel.bar(char,at(i,.14),at(i),.18*scale);
    wheel.bar(i%2?brass:0x69452d,at(i,size*.93,-.45),at(i,size*1.13,.16),.28*scale,.14*scale);
  }
  b.bar(iron,[x,h,z+.21],[x,h,d+.29],.66*scale);
  mask(b,x,h,d+.39,.93*scale);
  const moving=wheel.mesh(parent,material,'Sluice wheel');
  moving.setPosition(x,h,d);
  wheels.push(moving);
}

// The drowned vault was sheared in two. Amethyst and quartz grow on the
// exposed seams. The facet is a gradient from slate at the base to a pale tip.
function shard(b,x,y,z,r,h,lean,rng){
  const ring=[], cap=[], a=rng()*TAU;
  for(let i=0;i<5;i++){
    const u=a+i*TAU/5, dx=Math.sin(u)*r,dz=Math.cos(u)*r;
    ring.push([x+dx,y,z+dz]);
    cap.push([x+lean*.79+dx*.86,y+h*(.69+rng()*.17),z+dz*.87]);
  }
  const tip=[x+lean,y+h,z+.14*r];
  for(let i=0;i<5;i++){
    const next=(i+1)%5;
    b.face([.25,.098,1.19],[ring[i],ring[next],cap[next],cap[i]]);
    b.face([.44,.26,1.48],[cap[i],cap[next],tip],[[0,.75],[1,.75],[.5,1]]);
  }
}

function vault(b,x,z,s,rng){
  const base=1.32*s;
  const at=hoop(b,x,base,z,2.3*s,0x484665,.62*s,.15,.61,18);
  hoop(b,x,base,z+.34*s,2.3*s,brass,.073*s,.15,.61,18);
  for(let i=0;i<=18;i+=2){
    b.bar(iron,at(i,1.95*s,.08),at(i,2.64*s,.08),.38*s,.67*s);
    b.bar(gilt,at(i,2.12*s,.42),at(i,2.45*s,.42),.081*s);
  }
  mask(b,x,base+2.31*s,z+.13*s,1.25*s);
  for(const side of [-1,1]){
    const u=x+side*2.18*s;
    b.block(0x47455b,u,.28,z+.08,.85*s,2.22*s,1.21*s);
    b.block(brass,u,.81*s,z+.08,1.05*s,.14*s,1.38*s);
    for(let j=0;j<10;j++){
      const span=(rng()-.5)*3;
      shard(b,u+s*span,-.77,z+s*rng()*1.25,(.16+.23*rng())*s,
        (1.12+2.98*rng())*s,span*s*.54,rng);
    }
  }
}

function bells(b,x,z,s){
  // Bronze chime racks on either side of the storm path.
  b.block(rock,x,-.43,z,5.23*s,1.16,1.18*s);
  b.block(brass,x,.17,z,5.28*s,.076,1.24*s);
  for(const side of [-1,1]){
    const u=x+side*2.44*s;
    b.block(rock,u,.03,z,1.05*s,1.38*s,1.19*s);
    b.column(cord,u,2.31*s,z,.21*s,4.52*s,.16*s,8);
    for(let k=0;k<3;k++)b.column(brass,u,(.61+k*1.81)*s,z,.29*s,.16*s,.3*s);
    b.bar(gilt,[u,4.37*s,z],[u+.58*s*side,4.74*s,z],.14*s);
  }
  b.block(char,x,4.12*s,z,5.62*s,.49*s,.39*s);
  b.block(brass,x,4.36*s,z,5.71*s,.083*s,.51*s);
  for(let k=-2;k<=2;k++){
    const u=x+k*.88*s,h=(2.13+.32*Math.abs(k))*s;
    const w=(1.02-.12*Math.abs(k))*s;
    b.column(brass,u,(h+3.94*s)*.5,z,.051*w,3.94*s-h,.061*w,5);
    b.column(0x667755,u,h,z,.421*w,1.33*w,.28*w,8);
    b.column(brass,u,h-.56*w,z,.46*w,.19*w,.425*w,8);
    b.column(gilt,u,h+.53*w,z,.37*w,.11*w,.28*w,8);
    b.column(gilt,u,h-.79*w,z,.095*w,.32*w,.11*w,5);
    b.block(cord,u,h-1.12*w,z,.07*w,.44*w,.085*w);
    b.block(0xe8b04f,u,h,z+.36*w,.11*w,.59*w,.052*w);
    for(let j=0;j<3;j++){
      for(const side of [-1,1]){
        b.block(brass,u+.178*w*side,h+(.28-.205*j)*w,z+.306*w,.098*w,.09*w,.092*w);
      }
    }
  }
}

// One curve for both sides of the court. Copy its facets into the
// existing stone batch, reversing the winding on the mirrored side.
const horn=[[0,-.14],[.63,.2],[1.12,.87],[1.08,1.46],[.81,1.96]];
function castHorn(){
  const shape=sdfSweep(horn.map(([x,y])=>[x,y,0]),[.23,.19,.15,.092,.05]);
  const mesh=createSdfGeometry3D(shape,{resolution:24,triangles:88,occlusion:0});
  const positions=mesh.getAttribute('position').data, indices=mesh.index.data;
  const facets=[];
  for(let i=0;i<indices.length;i+=3){
    const face=[];
    for(let j=i;j<i+3;j++){
      const p=3*indices[j];
      face.push([positions[p],positions[p+1],positions[p+2]]);
    }
    facets.push(face);
  }
  mesh.dispose();
  return facets;
}

function thunderTemple(b,x,z,low){
  const facets=low?null:castHorn();
  steps(b,x,z-14,12,7,.21,.39);
  // A suspended solar disc, receding behind the approach steps.
  const y=5.31,d=z-19.7;
  const at=hoop(b,x,y,d,3.12,brass,.32,.18,1,24);
  hoop(b,x,y,d+.19,2.82,gilt,.095,.18,1,24);
  hoop(b,x,y,d+.13,1.74,0x697461,.43,.18,1,24);
  for(let k=0;k<24;k++){
    b.bar(k%2?brass:iron,at(k,1.82),at(k+.71,k%2?2.66:3.64),k%2?.18:.31);
    b.bar(gilt,at(k,2.92,.2),at(k,3.26,.2),.09);
  }
  mask(b,x,y,d+.39,2.4);
  for(const side of [-1,1]){
    let prev;
    for(let j=0;j<7;j++){
      const a=-1.27+j*.214, u=x+side*14.96*Math.cos(a),v=z+14.96*Math.sin(a);
      const h=5.9-1.63*Math.abs(j-3)+.62*(j%2);
      const yaw=-a*side;
      b.block(0x303b4b,u,h*.5-1,v,1.39,h+1.94,1.52,yaw);
      b.block(0x9f7136,u,h-.21,v,1.57,.14,1.71,yaw);
      b.block(iron,u,h,v,1.69,.18,1.88,yaw);
      b.column(gilt,u,h+.55,v,.32,1.13,.023,5);
      if(j>0){
        const point=t=>[prev[0]+(u-prev[0])*t,prev[1]+(h-prev[1])*t-.49-.51*Math.sin(t*Math.PI),prev[2]+(v-prev[2])*t];
        for(let k=0;k<5;k++)b.bar(brass,point(k/5),point((k+1)/5),.084);
      }
      prev=[u,h,v];
      if(j<2)continue;
      const u0=u-side*.49;
      // Hooked horns frame the thunder court, sweeping out to sea.
      if(facets){
        for(const face of facets){
          const points=face.map(([r,y,d])=>[u0+side*r,h+y,v+.07+d]);
          const height=(face[0][1]+face[1][1]+face[2][1])/3;
          b.face(height>1.39?gilt:height>1.25?brass:0x876645,side===1?points:points.reverse());
        }
      }else for(let k=1;k<horn.length;k++){
        const p=([r,y])=>[u0+side*r,h+y,v+.07];
        b.bar(k===4?gilt:0x876645,p(horn[k-1]),p(horn[k]),.46-.089*k);
      }
      mask(b,u,h-1.02,v+.89,.95);
    }
  }
}

export function landmarks(b,index,x,z,parent,material,wheels,low) {
  const rng=random(31*index+66);
  if(index===5)thunderTemple(b,x,z,low);
  if(index===8||index===9)spillway(b,x+(index===8?12.1:6.94),z-(index===8?4:6.5),index===8?1.09:.62,parent,material,wheels);
  if(index===13||index===12||index===15){
    const large=index===13;
    vault(b,x-(large?11.52:8.76),z-(large?2.8:3.28),large?1.14:.82,rng);
    if(large)vault(b,x+1.74,z-11.48,.99,rng);
    if(index===12)vault(b,x+2.94,z-8.46,.67,rng);
  }
  if(index===18||index===19||index===20)bells(b,x+(index===18?11.41:6.74),z-(index===18?4.31:5.95),index===18?1.17:.76);
}
