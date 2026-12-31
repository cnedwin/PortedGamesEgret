import { createGeometry3D, linearColor3D } from '@egret/engine/world3d';
import { seeded } from './world-look.mjs';

// An open-backed skin of bevelled stones. The load-bearing wall behind it
// remains visible in the joints and closes the silhouette at oblique angles.
export function rampartFacing() {
  const positions = [], colors = [], indices = [];
  const next = seeded(201507);
  const ashlar = [0x9e9486,0x7e7b76,0x898885,0x978a7b,0x888378,0x787d7d,0xa09889].map(linearColor3D);
  const vert = (x,y,z,tint,light) => {
    positions.push(x,y,z);
    colors.push(tint[0]*light,tint[1]*light,tint[2]*light);
  };
  const tile = (a,b,y,h,east) => {
    const d = .045 + next()*.027;
    const tint = ashlar[Math.floor(next()*ashlar.length)];
    const mid=(a+b)*.5;
    const tide=.32+.12*Math.sin(mid*4.63)+.13*Math.sin(mid*2.171-.71);
    const seep=Math.exp(-((Math.cos(mid*2.75+.95)+.42)**2)*9);
    const wet = .59+.41*Math.min(1,Math.max(0,y-tide+.34)/.78)-.11*seep;
    const scar=next()*.015;
    const split=next()>.72;
    const start = positions.length/3;
    // Side and front share the same horizontal joints at the exposed end.
    for (const inset of [false,true]) {
      for (let k=0;k<4;k++) {
        const erosion = inset ? .007+next()*.012+(k===1?scar:0) : 0;
        const u = (k===0 || k===3) ? a+erosion : b-erosion;
        const v = k<2 ? y+(inset?.009:0) : y+h-(inset?.008:0)-(inset&&split&&k===2?scar:0);
        const w = inset ? d+.006*next() : -.003;
        const wash = inset ? (k<2?.85:1.12)*wet*(.9+.2*next()) : .64*wet;
        if (east) vert(2.405+w,v,-u,tint,wash);
        else vert(u,v,.83+w,tint,wash);
      }
    }
    indices.push(start+4,start+5,start+6,start+4,start+6,start+7);
    for (let k=0;k<4;k++) {
      const i=start+k,j=start+(k+1)%4;
      indices.push(i,j,j+4,i,j+4,i+4);
    }
  };
  const run = (left,right,y,h,phase,east=false) => {
    let u=left;
    while(u<right-.001) {
      const w = u===left && phase ? .178+next()*.049 : .316+next()*.166;
      const end = right-u-w < .18 ? right : u+w;
      tile(u+.004,end-.004,y,h,east);
      u=end;
    }
  };
  let y=.105;
  for (let row=0;row<11;row++) {
    const h = [.212,.185,.178,.203,.19,.204,.177,.189,.192,.166,.192][row];
    const rise=Math.max(0,y-1.08);
    const edge = Math.sqrt(Math.max(0,.98**2-rise**2));
    run(-8.19,-edge,y,h-.008,row%2);
    run(edge,2.405,y,h-.008,!(row%2));
    run(-.875,.83,y,h-.008,row%2,true);
    y+=h;
  }
  return createGeometry3D({positions,colors,indices});
}

// Flat pointed leaves hang from thin ochre stems and fade to gold at the tip.
export function trailingVines() {
  const positions=[], colors=[], indices=[];
  const next=seeded(202843);
  const ivy=[0x646440,0x9b944b,0x6b774a,0x809056,0xb6a457,0xc9934d].map(linearColor3D);
  const brush=(x,y,z,dx,dy,w,tint) => {
    const i=positions.length/3;
    const h=Math.hypot(dx,dy),u=-dy*w/h,v=dx*w/h;
    positions.push(x,y,z, x+dx*.42+u,y+dy*.42+v,z+.012, x+dx,y+dy,z+.021, x+dx*.42-u,y+dy*.42-v,z+.016);
    colors.push(...tint.map(c=>c*.48), ...tint, ...tint.map(c=>c*1.57), ...tint.map(c=>c*.73));
    indices.push(i,i+3,i+1,i+1,i+3,i+2);
  };
  for(const [x,height] of [[-5.78,1.21],[-3.16,.68],[-2.56,1.88],[-1.72,.57],[1.49,.76],[2.01,1.58]]) {
    for(let j=-1;j<=1;j++) {
      let px=x+j*.096, py=2.27;
      const count=Math.ceil(height*(j===0?12:4+next()*5));
      for(let k=0;k<count;k++) {
        const z=.932+next()*.026;
        const dx=Math.sin(k*.77+j)*.043+.017*(next()-.5);
        const dy=-.068-next()*.036;
        brush(px,py,z,dx,dy,.013,ivy[0]);
        px+=dx; py+=dy;
        for(const side of [-1,1]) {
          if(next()<.15) continue;
          const length=(.07+.08*next())*(1-.43*k/count);
          brush(px,py,z+.025,side*length,length*(.52-next()*1.21),.039*length/.12,ivy[1+Math.floor(next()*5)]);
        }
      }
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// Highlights sit on the ridges of the actual tiled roof. Tile lengths
// vary in the light, with a lighter rolled lip just under the eave.
export function glazedRibs(width,depth,rise) {
  const positions=[],colors=[],indices=[],next=seeded(Math.round(width*355));
  const peak=Math.min(.41,width*.073);
  const tiles=Math.min(29,Math.ceil(width/.193));
  const rows=Math.max(5,Math.min(9,Math.round(depth*2.6)));
  const pewter=linearColor3D(0xb5aa90);
  const strip=(x1,y1,z1,x2,y2,z2,w,brightness) => {
    const i=positions.length/3;
    const dx=x2-x1,dy=y2-y1,dz=z2-z1;
    const length=Math.hypot(dx,dz);
    const ax=dz*w/length,az=-dx*w/length;
    positions.push(x1-ax,y1,z1-az, x1+ax,y1,z1+az, x2+ax,y2,z2+az, x2-ax,y2,z2-az);
    for(const mult of [.48,.94,1.22,.71])colors.push(...pewter.map(c=>c*brightness*mult));
    indices.push(i,i+3,i+1,i+1,i+3,i+2);
  };
  for(let k=0;k<=tiles;k++) {
    const u=2*k/tiles-1, hip=(k===0||k===tiles);
    const at=t=>[u*width*(.298+.202*t), rise*(1-t)**1.74+peak*u**6*t**3+.048+(hip?.064:0), .046+(depth/2-.046)*t];
    for(let j=0;j<rows;j++) {
      const shade=next();
      if(!hip && shade<.34) continue;
      strip(...at(j/rows),...at((j+1)/rows),hip?.026:.011,hip?.92:.33+.55*shade);
    }
    if(k<tiles) {
      const v=2*(k+1)/tiles-1;
      strip(width*.5*u,peak*u**6-.01,depth/2+.009,width*.5*v,peak*v**6-.01,depth/2+.009,.034,.78);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// Painted silk is lit from the middle and darkens at cap and tassel.
// This surface joins the same emissive batch as the pierced paper screens.
export function silkLantern() {
  const positions=[],colors=[],indices=[];
  const ribs=16;
  const levels=[[-.55,.24,0x9f361c],[-.41,.422,0xd75225],[-.12,.50,0xfb8a37],[.11,.494,0xffac4d],[.42,.405,0xdd5a23],[.55,.235,0xa6381c]];
  for(let j=0;j<levels.length;j++) {
    const [y,r,color]=levels[j], tint=linearColor3D(color);
    for(let i=0;i<ribs;i++) {
      const a=i*Math.PI*2/ribs;
      positions.push(r*Math.sin(a),y,r*Math.cos(a));
      colors.push(...tint.map(c=>c*(i%2?.64:1)));
      if(j>0) {
        const k=(j-1)*ribs+i,m=(j-1)*ribs+(i+1)%ribs;
        indices.push(k,m,k+ribs,m,m+ribs,k+ribs);
      }
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// Fascia and ridge highlights sit on the eight swept edges of pagodaEaves.
export function pagodaTrim(width,spire) {
  const positions=[],colors=[],indices=[];
  const pewter=linearColor3D(0xbeb398), ebony=linearColor3D(0x5f493e);
  const rim=width*.509, start=width*(spire?.048:.237);
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    const line = (reach,u,offset,tint) => {
      const radius=start+(rim-start)*reach;
      const x=radius*Math.sin(Math.PI/8)*u,z=radius*Math.cos(Math.PI/8);
      // The lip projects past the rim, where the pagodaEaves height curve ends.
      const t=Math.min(1,reach);
      const height=(spire?.61:.326)*(1-t)**1.48+.041*width*Math.abs(u)**7*t*t;
      positions.push(x*Math.cos(a)+z*Math.sin(a),height+offset,z*Math.cos(a)-x*Math.sin(a));
      colors.push(...tint);
    };
    for(let k=0;k<=4;k++) {
      const i=positions.length/3, t=k/4;
      line(t,-1,.028,pewter);
      line(t,-.926,.025,ebony);
      if(k!==4) indices.push(i,i+2,i+1,i+1,i+2,i+3);
    }
    // Narrow graphite-grey ridges follow the actual four tile courses.
    // The exposed lip rolls outward under the last course.
    for(const u of [-.6,-.2,.2,.6]) {
      for(let k=1;k<=4;k++) {
        const i=positions.length/3,t=k/4;
        line(t,u-.027,.019,pewter);
        line(t,u+.019,.022,ebony);
        if(k!==4)indices.push(i,i+2,i+1,i+1,i+2,i+3);
      }
    }
    for(let k=0;k<=10;k++) {
      const i=positions.length/3, u=k/5-1;
      line(1.018,u,-.076,ebony);
      line(1.018,u,.003,pewter);
      if(k!==10) indices.push(i,i+2,i+1,i+1,i+2,i+3);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// Fine rising blades at the foot of the rampart catch the light above
// the dark wet stones. Each blade is bent twice and fans into the river.
export function marshGrass(seed) {
  const next=seeded(seed);
  const positions=[],colors=[],indices=[];
  for(let j=0;j<26;j++) {
    const dx=next()*.32-.16,dz=next()*.27-.135;
    const length=.23+next()*.367,lean=(next()-.5)*.634;
    const at=positions.length/3;
    const base=linearColor3D(j%3?0x909442:0xc2a966);
    for(let k=0;k<=3;k++) {
      const t=k/3,x=dx+lean*t*t,y=length*(t-.38*t**4);
      const w=(.029-.024*t)*(.6+.4*next());
      positions.push(x-w,y,dz+.168*t*t,x+w,y+.006,dz+.168*t*t);
      for(const b of [.64,1.12]) colors.push(...base.map(c=>c*(.34+t)*b));
      if(k===3) continue;
      const a=at+k*2;
      indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// A single sagging strand is repeated between the bollards, with a quarter
// turn of the light and dark fibres per span of four cross sections.
export function mooringRope() {
  const positions=[],colors=[],indices=[];
  const fibre=linearColor3D(0xc39a65);
  for(let i=0;i<=16;i++) {
    const t=i/16, h=.513-.784*t*(1-t);
    for(let k=0;k<4;k++) {
      const a=(k+i*.25)*Math.PI/2;
      positions.push(1.6*t,h+.024*Math.cos(a),.024*Math.sin(a));
      colors.push(...fibre.map(c=>c*(k%2?.54:1)));
      if(i===16) continue;
      const v=i*4+k,w=i*4+(k+1)%4;
      indices.push(v,w,v+4,w,w+4,v+4);
    }
  }
  return createGeometry3D({positions,indices,colors});
}

// The front gallery uses open timber lozenges. Three sides of each slat
// catch light from the river and the sky while its back is buried in paper.
export function galleryScreen() {
  const positions=[],colors=[],indices=[];
  const aged=linearColor3D(0x73442f), dark=linearColor3D(0x412923);
  function bar(x,y,u,v,w,depth,tint=aged) {
    const h=Math.hypot(u-x,v-y);
    const ax=-(v-y)*w/(2*h),ay=(u-x)*w/(2*h);
    const i=positions.length/3;
    for(const [offset,z,shade] of [[-1,0,.43],[-1,depth,.72],[1,depth,1.42],[1,0,.47]]) {
      positions.push(x+offset*ax,y+offset*ay,z,u+offset*ax,v+offset*ay,z);
      for(let k=0;k<2;k++) colors.push(...tint.map(c=>c*shade));
    }
    for(let j=i;j<i+6;j+=2)indices.push(j,j+1,j+2,j+1,j+3,j+2);
  }
  for(const sign of [-1,1]) {
    bar(sign*.384,-.277,sign*.384,.277,.04,.057,dark);
    bar(-.393,sign*.264,.393,sign*.264,.043,.061,dark);
    bar(-.366,sign*.168,.366,sign*.168,.023,.036);
    for(const x of [-.24,0,.24]) {
      bar(x,sign*.177,x,sign*.245,.034,.041);
      bar(x-.117,0,x,sign*.166,.025,.038);
      bar(x,sign*.166,x+.117,0,.025,.038);
    }
    for(const x of [.12,.244])bar(sign*x,-.175,sign*x,.175,.022,.044);
  }
  bar(0,-.18,0,.18,.025,.046);
  return createGeometry3D({positions,colors,indices});
}

// Light from behind rice paper falls away under the transom. This is a
// continuous colour field, with no horizontal bands or thin seams to shimmer.
export function gatePaper() {
  const positions=[],colors=[],indices=[];
  const shade=linearColor3D(0x763920),lit=linearColor3D(0xf3b75e);
  const cols=6,rows=4;
  for(let j=0;j<=rows;j++) {
    for(let i=0;i<=cols;i++) {
      const x=i/cols-.5,y=j/rows-.5;
      positions.push(x*.776,y*.534,0);
      const pool=Math.max(0,1-1.45*x*x-3.24*(y+.069)**2);
      colors.push(...lit.map((c,k)=>shade[k]+pool*(c-shade[k])));
      const a=j*(cols+1)+i,b=a+cols+1;
      if(i<cols && j<rows)indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

// A low relief beast follows each front hip. Traverse the profile from
// the curled tail to the upturned nose, then roll it over a ceramic back.
export function ridgeGuardian() {
  const positions=[],colors=[],indices=[];
  const profile=[[-.139,.047,.141],[-.091,-.101,.092],[-.041,-.106,.126],
    [.016,-.103,.112],[.063,-.109,.181],[.107,.058,.157],[.154,.097,.129]];
  const glaze=linearColor3D(0x646665);
  for(let j=0;j<profile.length;j++) {
    const [x,base,top]=profile[j];
    const w=(j===0||j===profile.length-1)?.019:.049;
    const i=positions.length/3;
    positions.push(x,base,w,x,top-.016,w,x,top,0,x,top-.016,-w,x,base,-w);
    for(const shade of [.41,.93,1.82,.84,.31])colors.push(...glaze.map(c=>c*shade));
    if(j===0)continue;
    for(let k=0;k<4;k++) {
      const a=i+k;
      indices.push(a-5,a,a-4,a-4,a,a+1);
    }
  }
  return createGeometry3D({positions,colors,indices});
}
