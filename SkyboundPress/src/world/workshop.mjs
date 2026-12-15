import { Brush, TAU, mix, tint, randomSource, signs } from './mesh.mjs';

const oak=0x834b35, shadow=0x352931, pine=0xa0623d, ivory=0xffdfa8, brass=0xedb463;
const tiles=[0x266373,0x57456c,0x19617d], edges=[0x61a9a3,0xce8e71,0x69cbcf];

// Each face of the hip roof curves along two axes. The ridge narrows across
// the eaves while the corners rise to the point of a swallow's tail.
export function eaves(b,x,y,z,w,d,h,ch,detail) {
  b.surface=3;
  const tile=tiles[ch], edge=edges[ch];
  const half=w*.5, deep=d*.5, ridge=w*.215;
  for(let k=0;k<4;k++) {
    const side=k%2, sign=k<2?1:-1;
    const place=(u,v,dy=0)=>{
      const r=u*2-1;
      const a=r*(side?deep*v:ridge+(half-ridge)*v);
      const c=side?ridge+(half-ridge)*v:deep*v;
      const lift=.36*Math.abs(r)**3*v**2;
      const height=h*(Math.max(0,1-v)**1.74+lift);
      return [x+sign*(side?c:a), y+height+dy,z+sign*(side?-a:c)];
    };
    const spans=detail?(side?14:24):(side?8:14);
    b.sheet(spans,detail?5:4,(u,v,i)=>[place(u,v),tint(tile,(.7+.4*v)*(i%2?.89:1.15))]);
    b.sheet(spans,1,(u,v)=>[place(u,1,-.22*v),mix(edge,shadow,v)]);
    if(detail) {
      // Clay tile cords and rolled ends under the copper drip edge.
      for(let i=1;i<spans;i++) {
        const s=i/spans;
        b.sheet(1,4,(u,v)=>[place(s+(u-.5)*.007,v,.024),tint(edge,.68)]);
        const cap=place(s,1,-.075);
        b.oval(...cap,.05,.052,.05,brass,4,2);
      }
    }
    // A hand-painted ridge over the seam, with long swept tips.
    let last=place(0,0,.03);
    for(let i=1;i<=6;i++) {
      const p=place(0,i/6,.07);
      b.rod(last,p,.085,edge,.085,4); last=p;
    }
    const p=place(-.024,1.042,.20);
    b.rod(last,p,.105,brass,.047,5);
    b.rod(p,[p[0],p[1]+.21,p[2]],.073,brass,.008,5);
  }
  b.rod([x-ridge,y+h,z],[x+ridge,y+h,z],.135,edge,.135,7);
  for (const s of signs) {
    b.rod([x+s*ridge,y+h,z],[x+s*(ridge+.35),y+h+.31,z],.145,brass,.073);
  }
  b.surface=0;
  b.box(x,y-.13,z,w*.83,.22,d*.81,shadow);
  b.box(x,y-.24,z,w*.81,.076,d*.79,pine);
}

function lamp(b,x,y,z,ch,s=1) {
  b.surface=4;
  const light=ch===2 ? [1.1,2.1,2.2] : ch===1 ? [3.8,.89,.18] : [1.27,.44,.13];
  b.rod([x,y+s*.08,z],[x,y+s*.72,z],.022,oak,.022,4);
  b.oval(x,y,z,.25*s,.35*s,.25*s,light,8,5);
  for(const d of signs) b.box(x,y+d*.315*s,z,.28*s,.06*s,.28*s,brass);
  b.surface=0;
  b.rod([x,y-.33*s,z],[x,y-.72*s,z],.03,oak,.055,5);
}

// At the smallest apparent size, the jambs are sub-pixel. Keep each run of
// paper windows on one face, with a stable coordinate for each pane.
export function windows(b,x,y,z,w,h,d,color,columns,rows=1) {
  b.surface=7;
  for(const s of signs) {
    for(const side of [false,true]) {
      const count=columns??Math.max(4,Math.round((side?d:w)*1.73));
      b.sheet(1,1,(u,v)=>[
        [x+s*w*(side?.5:u-.5),y+h*(v-.5),z+s*d*(side?.5-u:.5)],
        color,[u*count,v*rows]
      ]);
    }
  }
  b.surface=0;
}

export function tower(b,x,y,z,w,d,n,ch,fine) {
  const curtain=ch===1 ? [2.45,.73,.16] : ch===2 ? [.42,1.1,1.22] : 0xc48c55;
  for(let l=0;l<n;l++) {
    const h=(l>0?2.26:3.24)*(w>6?1:.85);
    b.box(x,y,z,w+.8,.34,d+.8,shadow);
    b.box(x,y+.15,z,w+.7,.084,d+.7,brass);
    b.box(x,y+h*.46,z,w*.94,h*.91,d*.94,shadow);
    windows(b,x,y+h*.51,z,w*.96,h*.56,d*.96,curtain,fine?undefined:4);
    for(const side of signs) {
      for(const odd of [false,true]) {
        const span=odd?d:w, pos=odd?w:d;
        const count=fine?Math.max(4,Math.round(span*1.66)):4;
        for(let j=0;j<=count;j++) {
          const q=span*(j/count-.5), col=j%3===0||j===count;
          const r=col?.152:.056;
          b.box(x+(odd?pos*.49*side:q),y+h*.47,z+(odd?q:pos*.49*side),r,h*.95,r,col?pine:shadow);
        }
      }
    }
    for(const [f,depth,color] of [[.25,.14,shadow],[.72,.078,oak],[.78,.17,pine],[.87,.15,shadow]]) {
      b.box(x,y+h*f,z,w+.12,depth,d+.12,color);
    }
    if(fine) {
      for(const s of signs) {
        for(const t of signs) {
          const a=x+s*w*.46,c=z+t*d*.46;
          b.rod([a,y+h*.58,c],[a+.62*s,y+h-.33,c+.62*t],.095,oak,.16,5);
          lamp(b,x+s*(w*.5+.58),y+h-.84,z+t*(d*.5+.58),ch,ch===1?1.1:.78);
        }
      }
      const door=w>15&&l===0;
      const plaqueY=door?.72:y+h*.73, plaqueZ=z+d*.5+(door?.71:0);
      b.box(x,plaqueY,plaqueZ+.09,w*.298,.69,.19,brass);
      b.box(x,plaqueY,plaqueZ+.135,w*.28,.56,.19,0x124658);
      const mark=(px,py,dx,dy)=>b.box(x+px,plaqueY+py,plaqueZ+.238,dx,dy,.03,ivory);
      for(const side of signs) {
        mark(side*.46,0,.22,.024); mark(side*.46,.054,.128,.024);
        mark(side*.46,-.054,.128,.024);
      }
      for(const [a,c,e,f] of [
        [-.18,.03,.03,.28],[-.10,.16,.18,.03],[-.11,.03,.15,.03],[-.10,-.10,.18,.03],
        [.05,0,.03,.35],[.135,.16,.18,.03],[.21,.028,.03,.27],[.16,-.09,.11,.03]
      ]) mark(a,c,e,f);
      // Deep windows with two rows of transoms and a timber veranda.
      for(const r of [.36,.61,.65]) {
        b.box(x,y+h*r,z,w*.99,.038,d*.986,shadow);
      }
      const base=y+.16;
      for(const r of [.13,.53,.62]) b.box(x,base+r,z+d*.5+.36,w+.76,.062,.094,r===.62?pine:oak);
      for(let j=0;j<=12;j++) {
        const a=x+(w+.7)*(j/12-.5);
        b.box(a,base+.34,z+d*.5+.36,.074,.63,.079,oak);
      }
      for(const side of signs) {
        const q=x+side*(w*.5+.31);
        b.box(q,base+.61,z,.09,.09,d+.81,pine);
        for(let j=0;j<6;j++) b.box(q,base+.32,z+(j/5-.5)*d,.088,.64,.088,oak);
      }
    }
    const peak=l===n-1;
    eaves(b,x,y+h,z,w+2.5,d+2.5,peak?1.84:1.18,ch,fine);
    y+=h+1;
    w*=.86; d*=.86;
  }
  b.rod([x,y+.7,z],[x,y+2.4,z],.132,brass,.021,8);
  b.oval(x,y+1.42,z,.19,.2,.19,brass);
}

// Each stroke is a folded, wind-combed spray. The silhouette breaks into
// small facets at the edges while the centre stays dark and dense.
function sprays(b,roll,x,y,z,w,h,color,count) {
  const prev=b.surface;
  b.surface=2;
  for(let j=0;j<count;j++) {
    const theta=TAU*roll(),fall=Math.sqrt(roll());
    const vx=Math.cos(theta),vz=Math.sin(theta);
    const a=x+w*vx*fall*.84,c=z+w*vz*fall*.84;
    const height=y+h*(.73-fall*.55+.29*roll());
    const q=(.14+roll()*.3)*w;
    const color1=tint(color,.48+.68*roll()),color2=tint(color,1.05+.51*roll());
    const p=[a-vx*q,height-h*.52,c-vz*q],t=[a+vx*q,height+h*(.14+roll()*.21),c+vz*q];
    const l=[a+vz*q*.76,height,c-vx*q*.76],r=[a-vz*q*.68,height-.05,c+vx*q*.68];
    b.quad(p,l,t,r,color1,color2);
  }
  b.surface=prev;
}

function garden(b,roll,x,y,z,w,ch) {
  const trunk=0x523739, petals=[0xef7e6f,0xf4944a,0x66cfc9][ch];
  const nodes=[[x,y,z],[x+.23*w,y+1.2*w,z],[x-.14*w,y+2*w,z-.27*w],[x+.35*w,y+3*w,z]];
  for(let i=1;i<nodes.length;i++) b.rod(nodes[i-1],nodes[i],(.34-.068*i)*w,trunk,(.3-.069*i)*w);
  for(let i=0;i<9;i++) {
    const a=i*2.4, d=(.47+roll()*1.44)*w;
    const root=nodes[i%2+1];
    const bx=x+Math.cos(a)*d,by=y+(3.45-d*.69+roll()*.75)*w,bz=z+Math.sin(a)*d;
    const knee=[bx*.82+x*.18,by-.64*w,bz];
    b.rod(root,knee,.112*w,trunk,.07*w,5);
    b.rod(knee,[bx,by,bz],.073*w,trunk,.02*w,5);
    const color=i%5===1?0x367259:petals;
    for(let j=0;j<3;j++) {
      const q=roll()*TAU, c=tint(color,.67+.74*roll());
      const tx=bx+w*Math.cos(q)*.41, tz=bz+w*Math.sin(q)*.4;
      const ty=by+roll()*.49*w;
      b.surface=2;
      b.oval(tx,ty,tz,w*.49,w*.28,w*.45,tint(c,.69),6,3);
      b.surface=0;
      sprays(b,roll,tx,ty-.09,tz,w*.78,.46*w,c,27);
    }
  }
}

export function rock(b,roll,x,y,z,w,d,h,ch,fine) {
  const stone=[0x426575,0x473859,0x285978][ch], grass=[0x51856b,0x9c6755,0x458b90][ch];
  const phase=roll()*TAU, sharp=roll(),n=fine?36:18;
  b.surface=1;
  // Broad, weathered cap over small, separate, tapering stone columns.
  b.sheet(n,9,(u,v,i,j)=>{
    const a=u*TAU;
    const rough=.96+.078*Math.sin(7*a+phase+v*5)+.053*Math.sin(12*a+v*2);
    const r=rough*(j===0?.01:Math.max(.02,(1.1-v)**.68))*Math.min(j*.56,1);
    const col=j<2 ? grass : j===2 ? tint(grass,.46) : mix(stone,0x273650,v*.69);
    const shade=.62+Math.sin(7*a+phase)*.16+Math.cos(13*a)*.16+roll()*.24;
    const point=[x+w*Math.cos(a)*r+sharp*v*v*2,y-h*Math.max(0,(v-.12)*1.14)-.2*roll(),z+d*Math.sin(a)*r];
    return [point,tint(col,shade)];
  });
  for(let i=0;i<n;i++) {
    const a=i*TAU/n,rad=.72+roll()*.17,side=Math.cos(a),front=Math.sin(a);
    const p=x+side*w*rad,q=z+front*d*rad;
    const length=h*(.15+.53*roll()),radius=.61+.75*roll(), top=y-.21-roll()*.76;
    b.sheet(6,4,(u,v,s,j)=>{
      const r=radius*[.57,1,.94,.5,.06][j],angle=TAU*u+phase;
      const dir=r*Math.cos(angle), slant=-v*v*1.39+.18*roll();
      const col=j<1?grass:mix(stone,0x254154,v);
      return [[p+dir+side*slant,top-length*[0,.032,.36,.73,1][j]-.17*roll(),q+r*Math.sin(angle)+front*slant],tint(col,.52+roll()*.39+.19*Math.cos(angle+1.91))];
    });
    if(fine && i%2) {
      const green=tint(grass,.59+roll()*.68);
      sprays(b,roll,p,y-.22,q,1.14,.61,green,38);
      const trail=4+Math.floor(roll()*16);
      for(let s=0;s<trail;s++) {
        const k=s*.21,dx=p+side*1.09+Math.sin(k*3+a)*.21,dz=q+front*1.09+Math.cos(k*3+a)*.16;
        const size=(.18+.26*roll())*(1-s/trail);
        b.quad([dx-size,y-k,dz],[dx,y-k-.54,dz+.19],[dx+size,y-k,dz],[dx,y-k+.12,dz-.25],green,grass);
      }
    }
  }
  b.surface=0;
}

// One self-contained island. In the market the boat hull and the awning
// replace the upper storeys. The observatory is built around an open basin.
export function island(ch,kind,fine=true) {
  const b=new Brush(), roll=randomSource(912+kind+ch*893);
  const mill=kind===0, main=kind===1;
  if(ch!==1 || main) rock(b,roll,0,0,0,6.2,5.7,11+roll()*11,ch,fine);
  if(ch!==1 || main) {
    b.box(0,.03,0,8.15,.37,6.7,shadow);
    b.box(0,.24,0,7.98,.15,6.74,pine);
  }
  if(ch===1 && !main) {
    for(const s of signs) {
      b.sheet(18,4,(u,v)=>{
        const a=2*u-1;
        const r=Math.sqrt(Math.max(0,1-a*a));
        return [[a*(6+v),-.45+1.6*v+1.64*a**4,s*r*(1.7+v*1.72)],mix(shadow,pine,v)];
      });
    }
    b.box(0,.51,0,8.15,.48,5.04,shadow);
    for(let i=-8;i<=8;i++) {
      const half=3.42*Math.cos(i*.14);
      b.box(i*.55,.99,0,.52,.09,half*2,pine);
    }
    for(const s of signs) {
      for(const v of fine?[.18,.36,.88,1]:[1]) {
        let last=null;
        for(let i=0;i<=20;i++) {
          const a=i*.1-1, r=Math.sqrt(Math.max(0,1-a*a));
          const p=[a*(6+v),-.45+1.6*v+1.64*a**4,s*r*(1.7+v*1.72+.023)];
          if(last) b.rod(last,p,.044,v===.36 || v===1?brass:shadow,.044,4);
          last=p;
        }
      }
      if(fine) for(let i=0;i<5;i++) {
        const x=(i-2)*1.41;
        lamp(b,x,.16,s*(2.89-.052*x*x),ch,.69);
      }
    }
    tower(b,0,1,0,6.6,3.65,1,ch,fine);
    for(const s of signs) {
      b.rod([s*5.4,1,0],[s*5.4,5.8,0],.098,oak,.076);
      if(fine) for(let k=0;k<4;k++) lamp(b,s*5.4,2.1+k*.9,0,ch,.87);
    }
  } else if(ch===2 && !main) {
    for(let i=0;i<8;i++) {
      const a=i*TAU/8,x=Math.cos(a)*3.4,z=Math.sin(a)*3.4;
      b.rod([x,0,z],[x,4.4,z],.26,0x297881,.2,8);
      for(const h of [.39,3.9,4.3]) b.rod([x,h,z],[x,h+.15,z],.34,brass,.34,8);
    }
    b.rod([0,.34,0],[0,3.1,0],1.9,0x326070,3.5,32);
    b.rod([0,3.04,0],[0,3.33,0],3.6,brass,3.65,32);
    b.rod([0,3.3,0],[0,3.39,0],3.29,[.36,1.32,1.4],3.3,32);
  } else {
    tower(b,0,.32,mill?-.85:0,main?6.2:6.9,4.6,main?3:kind===2?2:1,ch,fine);
  }
  if(!fine && kind<3 && (ch!==1 || main)) {
    for(const side of signs) {
      const ax=(mill?-1:1)*side*3.9, az=side*2.72;
      const crown=side>0?3.65:2.55;
      b.rod([ax,0,az],[ax,crown,az],.19,oak,.06,4);
      b.oval(ax,crown,az,1.86,.79,1.46,[0xef7e6f,0xf4944a,0x66cfc9][ch],7,4);
    }
  }
  if(fine) {
    if(ch!==1 || main) garden(b,roll,mill?-3.91:3.86,.19,2.55,1.18,ch);
    if(ch!==1 || main) garden(b,roll,mill?3.8:-4.26,.04,-2.04,.82,ch);
    // The mill's axle seats in a timber trestle behind the rotating wheel.
    if(mill && !ch) {
      for(const s of signs) b.rod([s*2.31,-1.2,3.65],[0,3.54,3.65],.24,oak,.19);
      b.rod([0,2.76,1.45],[0,2.76,5.71],.37,shadow,.37,14);
    }
  }
  return b.finish();
}

export function dial(ch) {
  const b=new Brush(), celestial=ch===2;
  const wood=celestial?0x2b817e:oak;
  const n=celestial?24:16;
  for(const s of signs) {
    b.ring(3.15,.162,s*.41,wood,64);
    b.ring(3.24,.048,s*.54,brass,64);
    b.ring(1.43,.091,s*.41,wood,42);
    b.ring(.64,.11,s*.44,brass,32);
  }
  b.rod([0,0,-.6],[0,0,.72],.515,wood,.515,18);
  b.rod([0,0,.71],[0,0,.82],.39,brass,.36,14);
  b.rod([0,0,.81],[0,0,.9],.21,wood,.19,10);
  for(let i=0;i<n;i++) {
    const a=i*TAU/n, c=Math.cos(a),s=Math.sin(a);
    const p=(r,d,z)=>[r*c-d*s,r*s+d*c,z];
    for(const j of signs) {
      if(!celestial||i%3===0) b.rod(p(.41,-.12,j*.39),p(3.2,0,j*.39),.119,wood,.076,5);
      if(!celestial) b.rod(p(1.4,0,j*.41),p(3.1,1.21,j*.41),.061,pine,.061,4);
      b.rod(p(3.11,0,j*.42),p(3.11,0,j*.64),.109,brass,.073,6);
    }
    if(celestial) {
      b.rod(p(2.62,0,0),p(3.37,0,0),.033,brass,.115,6);
      if(i%3===1) b.oval(...p(3.54,0,0),.171,.171,.171,[.48,1.56,2]);
    } else {
      const corner=(s,z)=>p(3.53+s*.29,s*.24,z);
      b.quad(corner(-1,-.62),corner(1,-.62),corner(1,.62),corner(-1,.62),oak,pine);
      for(const j of signs) b.rod(corner(j,-.64),corner(j,.64),.072,brass,.072,5);
    }
  }
  return b.finish();
}
