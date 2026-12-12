import {CORRIDOR} from '../sim/level.mjs';
import {brass,coal,flame,halo,sheet} from './frontier.mjs';

// Mineral seams and cast bronze are part of the chamber batch. The inlay
// sits between the stone (-.018) and the combat tells. No decal pass.
const up=[0,1,0];
function stroke(b,tone,y,count,point){
  let before;
  for(let k=0;k<=count;k++){
    const [x,z,u,v]=point(k/count);
    const pair=[[x-u,y,z-v],[x+u,y,z+v]];
    if(before){
      const points=[before[0],pair[0],pair[1],before[1]];
      if((x-before[0][0])*v>(z-before[0][2])*u)points.reverse();
      b.face(tone,points,null,up);
    }
    before=pair;
  }
}

// Five staggered faults curve out from the crag like Zheng's tail fan.
// Each has a dark cut, one polished edge and short cross-striations.
export function faultFan({b,room:{x,z,r},i,low}){
  const boss=i===5;
  for(let k=-2;k<=2;k++){
    const angle=1.12*k-.26,dx=Math.sin(angle),dz=-Math.cos(angle);
    const crack=(t,width,shift=0)=>{
      const u=r*((boss?.32:.51)+t*(boss?.59:.39));
      const v=r*(.17*Math.sin(3.88*t)+.026*Math.sin(11*t))+shift;
      const w=width*r*(.05+Math.sin(Math.PI*t)*(.46+.72*t));
      return [x+dx*u-dz*v,z+dz*u+dx*v,-dz*w,dx*w];
    };
    const n=low?8:14;
    stroke(b,0x492627,-.011,n,t=>crack(t,.032));
    stroke(b,0xe3a254,-.005,n,t=>crack(t,.009,-r*.012*Math.sin(Math.PI*t)));
    if(!low||boss)for(let j=0;j<4;j++){
      const [X,Z]=crack(.39+j*.1,0);
      stroke(b,j%2?0x623121:0xc6793b,.001,2,t=>{
        const u=r*t*.113,v=r*t*(.07+.025*j),w=r*.011*(1.01-t);
        return [X+dx*u-dz*v,Z+dz*u+dx*v,-dz*w,dx*w];
      });
    }
  }
}

// A pair of gilded vermilion wings frames an unbroken fighting space.
// The single spur points back towards the scorched gate.
export function sunBird({b,room:{x,z,r},low}){
  const n=low?4:7;
  for(const sign of [-1,1]){
    for(let j=0;j<7;j++){
      const wing=(t,w)=>{
        const u=.29+j*.011+t*(.59-.046*j),v=.15+.039*j-t*(.46-j*.099)-.12*Math.sin(t*3.14);
        return [x+sign*r*u,z+r*v,0,r*w*(.04+Math.sin(Math.PI*t))];
      };
      stroke(b,0x2e1c27,-.012,n,t=>wing(t,.047));
      stroke(b,j%2?0xb55335:0xce8949,-.006,n,t=>wing(t,.026));
      if(!low)stroke(b,0xeab26a,.001,n,t=>wing(t,.005));
    }
    stroke(b,0x562631,-.011,n,t=>[x+sign*r*(.255-.183*t-.028*Math.sin(t*3)),z+r*(.34+.483*t),r*.031*(1.05-t),0]);
    stroke(b,brass,-.005,n,t=>[x+sign*r*(.255-.183*t-.028*Math.sin(t*3)),z+r*(.34+.483*t),r*.017*(1.05-t),0]);
  }
  stroke(b,0xb36e38,-.006,2,t=>[x,z+r*(.48+.36*t),r*(.009+.046*Math.sin(t*Math.PI)),0]);
  stroke(b,coal,.001,2,t=>[x,z+r*(.543+.223*t),r*(.005+.023*Math.sin(t*Math.PI)),0]);
}

// Two feathered ripples flow back into the outer pool. Keep the long
// vanes asymmetric along the current so they cannot read as a hit ring.
export function tideWings({b,room:{x,z,r},low}){
  for(const s of [-1,1]){
    const spine=(t,w)=>{
      const a=2.64*t-1.23,d=.54+.11*t+.067*Math.sin(6*t);
      const dx=Math.cos(a),dz=Math.sin(a),m=w*Math.sin(.048+t*3.);
      return [x+s*r*(.09+dx*d),z+s*r*dz*d,s*r*dx*m,s*r*dz*m];
    };
    const steps=low?11:19;
    stroke(b,0x185356,-.011,steps,t=>spine(t,.025));
    stroke(b,0x9ed4b5,-.005,steps,t=>spine(t,.008));
    for(let j=0;j<7;j++){
      const t=.17+j*.086;
      stroke(b,j%2?0x91b897:0x376d6f,.001,low?4:6,u=>{
        const [X,Z,a,c]=spine(t+.16*u,.22*u+.016);
        const w=.41*(1.04-u);
        return [X+a,Z+c,a*w,c*w];
      });
    }
  }
}

// The timber is supported from below. Drooping cords and split ends sit
// outside the playable width, with short cloth pennants between posts.
export function trestle({b,low,rng,open},{start,end,at}){
  const length=end-start,n=Math.ceil(length/3.6);
  for(const sign of [-1,1]){
    const v=(CORRIDOR+.1)*sign;
    const clear=u=>{
      const [x,,z]=at(u,v,0);
      return open(x,z,.05);
    };
    b.bar(0x492620,at(start,v,-.26),at(end,v,-.26),.37,.53);
    for(let j=0;j<=n;j++){
      const u=start+length*j/n;
      if(!clear(u))continue;
      b.bar(0x69402b,at(u,v,-1.72),at(u,v,.75),.27);
      b.bar(brass,at(u,v,.52),at(u,v,.69),.31);
      if(!j)continue;
      const last=u-length/n,mid=(last+u)/2;
      if(!clear(last)||!clear(mid))continue;
      b.bar(0xc19765,at(last,v,.6),at(mid,v,.32),.072);
      b.bar(0xc19765,at(mid,v,.32),at(u,v,.6),.072);
      b.bar(0x5f3528,at(last,v,-1.56),at(u,v,-.33),.21);
      if(!low)b.face(0xbd3221,[at(mid-.25,v,.36),at(mid+.25,v,.36),at(mid+.1,v+sign*.23,-.45)]);
    }
    if(!low)for(let u=start+.19;u<end-.1;u+=.63){
      b.bar(0x895034,at(u,sign*2.91,-.12),at(u,v+sign*(.14+.27*rng()),-.12),.45,.16);
    }
  }
}

export function scorchedRoad({b,fx,rng,low,open},{start,end,at,dx,dz}){
  const n=Math.ceil((end-start)/1.42),step=(end-start)/n;
  for(const sign of [-1,1]){
    const v=sign*(CORRIDOR+.24);
    const clear=u=>{
      const [x,,z]=at(u,v,0);
      return open(x,z,.18);
    };
    b.bar(coal,at(start,v,-.59),at(end,v,-.59),.74,1.05);
    for(let j=0;j<n;j++){
      const u=start+(j+.5)*step,h=.16+rng()**2*.44;
      if(!clear(u)||!clear(u-.48*step)||!clear(u+.48*step))continue;
      b.block(j%2?0x51343b:0x392538,...at(u,v,(h-.18)*.5),.63,h+.18,step*.955,Math.atan2(dx,dz));
      if(j%4===0){
        b.bar(flame,at(u-step*.42,v,h),at(u+step*.42,v,h),.074,.041);
        if(!low)sheet(fx,5,...at(u,v,h),1.29,.79+rng(),rng());
      }
    }
  }
}

export function streamBed({b,fx,low,rng},{start,end,at}){
  const n=Math.ceil((end-start)/1.54),d=(end-start)/n;
  for(let k=0;k<n;k++){
    const sign=k%2?1:-1,u=start+d*(k+.5);
    for(const side of [-1,1]){
      if(low&&side!==sign)continue;
      const h=rng()*.29,v=side*(CORRIDOR+.21);
      b.column(k%3?0x37645c:0x325456,...at(u,v,h*.5-.86),.98,h+1.72,.51+.36*rng(),5,u);
      if(k%6===0&&!low)halo(fx,...at(u,v,h+.18),.47);
    }
    // Flat stepping stones break through the water at ankle level.
    const v=sign*(.22+rng()*.54);
    b.column(0x739183,...at(u,v,-.138),.85,.29,.55+.11*rng(),low?5:7,u);
    if(!low)b.column(0x4d7974,...at(u,v+sign*1.17,-.11),.57,.216,.34,5,u);
  }
}
