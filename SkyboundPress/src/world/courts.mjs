// Freestanding pear gardens frame the approach. The folded leaf blades and
// blossoms carry their colour in the vertices. No cutout image is needed.
import { Brush, randomSource, TAU, signs, tint, mix } from './mesh.mjs';
import { eaves, rock, tower, windows } from './workshop.mjs';

const oldWood=0x622f24, lacquer=0x9d3322, ink=0x112936, bronze=0xb77f42, gilt=0xf4b457;
function silkLamp(b,x,y,z,s,ch) {
  const light=ch===2?[.51,2.8,2.9]:[4.1,.68,.09];
  const seam=ch===2?0x1c7c91:0xdd3921;
  b.surface=5;
  b.sheet(24,12,(u,v,i,j)=>{
    const a=u*TAU, r=(.48+.32*Math.sin(v*Math.PI))*.73*s;
    let color=mix(seam,light,Math.sin(v*Math.PI)**2*.93);
    if(j===2||j===10) color=0xffbc4c;
    const c=tint(color,(i%2?.86:1.07)*(j%2?.91:1));
    return [[x+r*Math.sin(a),y+s*(.69-1.38*v),z+r*Math.cos(a)],c];
  });
  b.surface=0;
  for(const k of signs) {
    b.rod([x,y+k*.645*s,z],[x,y+k*.739*s,z],.398*s,bronze,.34*s,12);
    b.rod([x,y+k*.715*s,z],[x,y+k*.825*s,z],.343*s,oldWood,.29*s,12);
  }
  b.rod([x,y-.8*s,z],[x,y-1.14*s,z],.034*s,bronze,.035*s,4);
  b.oval(x,y-1.09*s,z,.098*s,.088*s,.098*s,gilt,7,4);
  b.rod([x,y-1.16*s,z],[x,y-1.66*s,z],.052*s,seam,.128*s,8);
}

function branch(b,curve,color) {
  const last=curve.length-1;
  b.sheet(9,last*2,(u,v,i,j)=>{
    const k=Math.min(last-1,Math.floor(v*last)),f=v*last-k,t=u*TAU;
    const a=curve[k], d=curve[k+1];
    const r=(a[3]*(1-f)+d[3]*f)*(1+.095*Math.sin(t*4+v*7));
    return [[a[0]+(d[0]-a[0])*f+Math.cos(t)*r,a[1]+(d[1]-a[1])*f,
      a[2]+(d[2]-a[2])*f+Math.sin(t)*r],tint(color,.63+.25*Math.cos(t+1.3)+.21*(i%2)+.07*(j%2))];
  });
}

function crown(b,rnd,x,y,z,w,ch,season) {
  const shade=[0x115043,0x5a2633,0x185d71][ch],sun=[season?0xf79055:0x96ce53,0xf7a344,0x90dfbf][ch];
  b.surface=2;
  // A dark inner canopy stops the sky from showing through each paper-thin blade.
  b.oval(x,y,z,w*.77,w*.258,w*.69,mix(shade,sun,.13),9,5);
  for(let i=0;i<118;i++) {
    const angle=rnd()*TAU,rad=Math.sqrt(rnd()),q=angle+(rnd()-.5)*1.62;
    const X=x+Math.cos(angle)*w*rad,Y=y+w*(.29-.33*rad*rad+.22*rnd()),Z=z+Math.sin(angle)*w*rad*.88;
    const blade=w*(.12+rnd()*.19),dx=Math.cos(q)*blade,dz=Math.sin(q)*blade;
    const color=mix(shade,sun,(.12+rnd()*.76)*(.45+(Y-y)/w));
    const p=[X-dx*.45,Y-.11,Z-dz*.45],t=[X+dx,Y+.13*rnd(),Z+dz];
    b.quad(p,[X+dz*.48,Y+.042,Z-dx*.48],t,[X-dz*.42,Y-.045,Z+dx*.42],tint(color,.48),tint(color,1.38));
    if(i%7===0 && ch!==1) {
      const hue=season?0xffbc8c:0xffefc5;
      for(let j=0;j<4;j++) {
        const a=j*1.57, c=.078*Math.cos(a),s=.078*Math.sin(a);
        b.quad(t,[t[0]+c-s*.72,t[1]+s+c*.72,t[2]+.043],[t[0]+1.74*c,t[1]+1.74*s,t[2]+.09],
          [t[0]+c+s*.72,t[1]+s-c*.72,t[2]+.054],0xffae59,hue);
      }
    }
  }
  b.surface=0;
}

export function pearCourt(ch,season) {
  const b=new Brush(),roll=randomSource(384+season*119);
  rock(b,roll,0,0,0,4.33,4.09,9.81,ch,true);
  const bark=0x8d5032;
  branch(b,[[0,-.29,0,.82],[-.29,.7,0,.56],[.34,1.87,.09,.49],[.16,2.52,.12,.42],
    [-.76,3.65,.2,.3],[-.18,4.68,-.1,.23],[.4,5.84,-.24,.18],[.62,6.82,0,.038]],bark);
  for(let i=0;i<14;i++) {
    const a=2.4*i+.02*season, r=2.58-1.44*(i/14)+roll()*.41;
    const x=Math.cos(a)*r,z=Math.sin(a)*r,h=2.91+i*.301+roll()*.26;
    const start=i<3?.24:i<9?-.39:.18;
    branch(b,[[start,h-1.92,0,.24],[x*.37,h-1.14,z*.34,.167],
      [x*.9,h-.82,z*.78,.09],[x,h,z,.022]],bark);
    b.rod([x*.47,h-1,z*.4],[x+.53,h-.18,z-.34],.065,bark,.015,5);
    crown(b,roll,x,h,z,1.32+roll()*.36,ch,season);
    if(i===3||i===7||i===11) {
      const lx=x*.9,lz=z+.22;
      b.rod([lx,h-.31,lz],[lx,h-.86,lz],.022,bronze,.022,4);
      silkLamp(b,lx,h-1.22,lz,.49,ch);
    }
  }
  for(let i=0;i<9;i++) {
    const a=i*.698;
    b.rod([0,.38,0],[Math.cos(a)*1.57,.06,Math.sin(a)*1.57],.37,bark,.052,7);
    crown(b,roll,Math.cos(a)*2.56,.26+roll()*.31,Math.sin(a)*2.47,.88,ch,season);
  }
  return b.finish();
}

// Narrow brass-inlaid uprights support pairs of vermilion lamps. The
// pennants use a separate vertex group so the printed edge moves with the silk.
function silk(b,x,y,z,width,drop,ch) {
  b.surface=6;
  b.sheet(8,18,(u,v)=>{
    const base=ch===2?0x246381:ch===1?0x862541:0xb62f20;
    const billow=.19*Math.sin(v*7+u*3.9)+.12*Math.cos(v*13-u*2.1);
    return [[x+(u-.5)*width,y-v*drop+.18*v*Math.sin(u*6.28),z+billow*v+.28*v],tint(base,.86+.22*Math.cos(u*16)),[u,v]];
  });
  b.surface=0;
  b.rod([x-width*.59,y,z],[x+width*.59,y,z],.057,bronze,.057);
}

function post(b,x,z,top) {
  b.surface=1;
  b.rod([x,-24,z],[x,-3.77,z],1.37,0x274553,.74,8);
  b.rod([x,-5.6,z],[x,-4.98,z],.79,0x487576,1.09,8);
  b.rod([x,-4.98,z],[x,-4.69,z],1.09,0x225262,.88,8);
  b.rod([x,-4.69,z],[x,-3.8,z],.88,0x598580,.64,8);
  b.surface=0;
  b.rod([x,-3.89,z],[x,-3.68,z],.71,bronze,.68,10);
  b.rod([x,-3.8,z],[x,top,z],.48,oldWood,.33,10);
  b.rod([x,-2,z],[x,top-.53,z],.419,lacquer,.342,12);
  for(const y of [-3.7,-1.44,-1.19,top-1.2,top-.98,top-.23]) {
    b.rod([x,y,z],[x,y+.117,z],.49,bronze,.49,10);
  }
  b.box(x,top,z,1.58,.4,1.41,ink);
  b.box(x,top+.24,z,1.71,.09,1.54,gilt);
}

export function lampStand(ch) {
  const b=new Brush();
  post(b,0,0,3.16);
  eaves(b,0,3.52,0,2.55,2.55,.59,ch,false);
  b.rod([0,2.18,0],[0,2.86,1.15],.097,oldWood,.15);
  b.rod([0,2.84,0],[0,2.84,1.74],.092,bronze,.092);
  b.rod([0,2.86,1.38],[0,2.29,1.38],.042,bronze,.042);
  silkLamp(b,0,1.54,1.38,.98,ch);
  silk(b,.73,2.52,.17,.78,4.4,ch);
  return b.finish();
}

// The hall stays open through the full centre. Its last bay faces the runner
// beyond the final stamp, and the return arcade is seen in the result shot.
export function portal(ch,kind) {
  const b=new Brush();
  const arcade=kind===1, finale=kind===2;
  const span=10.68, n=arcade?6:finale?4:1;
  const start=arcade?14:finale?8:0;
  for(let i=0;i<n;i++) {
    const z=start-i*6.2;
    const full=i===0||i===n-1;
    if(full || i%2===0) {
      b.box(0,8.86,z,23.4,.54,1.13,oldWood);
      b.box(0,8.59,z,23.42,.1,1.17,gilt);
      b.box(0,9.18,z,23.4,.22,1.29,ink);
      if(full) eaves(b,0,9.53,z,25.5,4.8,1.43,ch,true);
    }
    for(const s of signs) {
      const x=span*s;
      post(b,x,z,8.37);
      if(full) {
        b.box(x,8.54,z,5.72,.45,3.74,lacquer);
        eaves(b,x,8.94,z,6.01,4.35,1.53,ch,false);
        for(const q of signs) b.rod([x,5.92,z+q*.25],[x+1.45*s,8.43,z+q*.25],.18,bronze,.27,6);
      }
      b.rod([x,6.71,z],[x-s*1.52,8.4,z],.186,oldWood,.21);
      b.rod([x-s*.96,7.78,z],[x-s*.96,6.13,z],.036,bronze,.036);
      silkLamp(b,x-s*.96,5.33,z,1.07,ch);
      if(full) {
        silk(b,x+s*1.52,7.87,z+1.5,1.85,7.85,ch);
        silkLamp(b,x,2.01,z+1.1,.76,ch);
        b.rod([x,2.71,z+1.1],[x,2.71,z],.077,bronze,.077);
      }
      if(i<n-1) {
        b.box(x+s*.94,-.32,z-3.1,4.65,.48,6.21,oldWood);
        b.box(x,8.47,z-3.1,3.6,.44,6.21,ink);
        for(const h of [.04,.77,1.08]) b.box(x-s*.71,h,z-3.1,.116,.1,6.23,bronze);
        for(let j=1;j<=6;j++) {
          const u=z-j*.886;
          b.box(x-s*.71,.54,u,.1,1.18,.1,lacquer);
          if(j%2===0) silk(b,x+s*1.34,7.9,u,1.32,5.4,ch);
        }
        windows(b,x+2*s,3.91,z-3.1,.17,7.6,6.26,[1.42,.39,.058],12,3);
        for(let j=0;j<13;j++) b.box(x+s*1.84,3.91,z-j*.516,.16,7.64,.113,oldWood);
        for(let j=0;j<6;j++) b.box(x+s*1.84,.42+1.38*j,z-3.1,.24,.16,6.21,oldWood);
      }
    }
  }
  if(finale) {
    // Place the academy behind the finish, beyond all reachable landing faces.
    tower(b,0,-1.8,-18.74,18.8,8.2,3,ch,true);
    // Deep brackets tie the main hall into the return arcade. A pair of
    // red doors gives the runner a clear destination above the last seal.
    b.box(0,-2.26,-18.65,29.8,.63,10.1,ink);
    b.box(0,-2.04,-18.65,29.92,.11,10.19,bronze);
    for(const s of signs) {
      tower(b,s*14.78,-2.45,-15.8,7.1,6.64,2,ch,false);
      b.rod([10.68*s,-5.42,-10.6],[6.45*s,-2.36,-14.5],.29,oldWood,.54,8);
      b.rod([10.68*s,-5.42,-10.6],[14.2*s,-2.36,-14.5],.29,oldWood,.54,8);
      b.box(s*.84,-.64,-14.05,1.65,2.45,.25,lacquer);
      b.box(s*.84,-.61,-13.91,1.47,2.17,.06,bronze);
      b.box(s*.84,-.61,-13.84,1.32,2.02,.11,oldWood);
      b.oval(s*.37,-.52,-13.76,.165,.165,.11,gilt,8,5);
      b.rod([s*1.79,-1.77,-14.14],[s*1.79,1.1,-14.14],.141,lacquer,.129,8);
      b.rod([s*2.62,1.11,-14.46],[s*2.62,1.11,-13.42],.078,bronze,.077,6);
      b.rod([s*2.62,1.11,-13.42],[s*2.62,.66,-13.42],.031,oldWood,.031,4);
      silkLamp(b,s*2.62,.04,-13.42,.81,ch);
    }
    b.box(0,1.12,-14.09,5.89,.16,1.21,lacquer);
    b.box(0,1.22,-14.08,5.92,.055,1.24,gilt);
  }
  return b.finish();
}
