import { wallFrame, screenWindow, tileEaves } from './dream-craft.mjs';

const gold=0xc79751, cedar=0x813927, oak=0x492723, lacquer=0xb4482a, black=0x262b2f;
const tau=Math.PI*2;

// Ground marquetry is always lower than the role seals. Each pattern is
// oriented to the building rather than rotated to the viewer.
function annulus(b,x,z,r,w,y,color,n=48) {
  const point=(i,d)=>[x+d*Math.cos(i*tau/n),y,z+d*Math.sin(i*tau/n)];
  for(let i=0;i<n;i++) b.face(color,point(i,r-w),point(i+1,r-w),point(i+1,r),point(i,r));
}
function medallion(b,x,z,r,y,color,start=0,end=tau) {
  const point=t=>[x+r*Math.cos(t),y,z+r*Math.sin(t)];
  const n=Math.ceil((end-start)*6);
  for(let i=0;i<n;i++) b.triangle(color,[x,y,z],point(start+(end-start)*(i+1)/n),point(start+(end-start)*i/n));
}
function taiji(b,x,z) {
  const bright=0xad9775, ink=0x373333, gold=0xa48857;
  for(const [radius,w,color] of [[2.65,.057,gold],[2.49,.016,bright],[1.68,.037,bright],[1.45,.058,gold]]) {
    annulus(b,x,z,radius,w,.008,color);
  }
  // The inlaid ebony and pearwood halves meet on a continuous S curve.
  for(const side of [-1,1]) {
    const darkHalf=side===1;
    const base=darkHalf?ink:bright, reverse=darkHalf?bright:ink;
    medallion(b,x,z,1.32,.007,base,darkHalf?0:-Math.PI,darkHalf?Math.PI:0);
    medallion(b,x+side*.66,z,.66,.011,reverse);
    medallion(b,x+side*.66,z,.157,.014,base);
  }
  for(const [i,bits] of [7,6,5,4,0,1,2,3].entries()) {
    const cos=Math.cos(i*tau/8),sin=Math.sin(i*tau/8);
    const at=(r,t)=>[x+cos*r-t*sin,.01,z+sin*r+t*cos];
    for(let j=0;j<3;j++) {
      const r=1.81+j*.187;
      const line=(s,t)=>b.face(gold,at(r,s),at(r,t),at(r+.091,t),at(r+.091,s));
      if(bits&(1<<j)) line(-.404,.404);
      else {line(-.404,-.066);line(.066,.404);}
    }
    for(const t of [-.553,.553]) b.face(0x907044,at(2,t),at(2.08,t+.057),at(2.16,t),at(2.08,t-.057));
  }
}

export function lotus(b,x,z,tone,petals=12) {
  for(const [r,w] of [[2.7,.039],[2.51,.026],[.56,.025],[.42,.05]]) annulus(b,x,z,r,w,.009,tone);
  for(let j=0;j<petals;j++) {
    const a=j*tau/petals;
    const at=(r,t)=>[x+Math.cos(a+t)*r,.011,z+Math.sin(a+t)*r];
    for(const sign of [-1,1]) {
      const p=(u,v)=>at(.58+1.74*u,sign*(Math.sin(Math.PI*u)*.9*tau/(2*petals)+v));
      for(let i=0;i<8;i++) b.face(tone,p(i/8,0),p((i+1)/8,0),p((i+1)/8,.031),p(i/8,.031));
    }
    medallion(b,x+Math.cos(a)*1.93,z+Math.sin(a)*1.93,.067,.012,tone);
  }
}

export function standard(b,frame,h,color,mark=gold) {
  const {at,beam}=frame;
  beam(-.46,0,.11,.067,h+.21,.073,0xb98047,oak);
  beam(0,h,.11,1.08,.057,.078,gold);
  b.turn(...at(-.46,h+.09,.11),6,[[0,.061,gold],[.13,.084,gold],[.31,0,0xf4d589]]);
  const pt=(t,v)=>at(t-.41+.2*v*v,h-1.29*v,.11+.065*Math.sin(t*8+v*3)*v);
  for(let i=0;i<8;i++) {
    const l=i*.1,r=l+.1;
    b.face(i===0||i===7?mark:color,pt(l,0),pt(r,0),pt(r,1),pt(l,1),i===0||i===7?gold:oak);
    b.triangle(color,pt(l,.994),pt(r,.994),pt(l+.04,1.1+.19*(i%2)),oak);
  }
  const edge=(u,v,d)=>at(.044+u,h-.58+v,.183+d);
  for(const [r,tone,depth] of [[.246,mark,0],[.168,color,.013],[.081,gold,.027]]) {
    const v=(u,h)=>edge(u,h,depth);
    b.face(tone,v(-r,0),v(0,-r*1.32),v(r,0),v(0,r*1.32));
  }
}

function column(b,frame,s,h,tone) {
  b.turn(...frame.at(s,0,.207),10,[[0,.36,0x3c3b3d],[.17,.36,0x787262],[.25,.29,0xbca376],
    [.29,.22,black],[.32,.243,gold],[.39,.243,0xb48143],[.4,.214,oak],[1.87,.212,tone],
    [1.89,.241,gold],[1.97,.24,gold],[2,.219,tone],[h-.32,.212,tone],[h-.29,.305,gold],[h-.18,.31,0x863b26],[h-.06,.386,0x3a3632],[h,0,gold]]);
  for(const k of [-1,1]) {
    const at=(x,y)=>frame.at(s+x*k,h+y,.31);
    b.face(oak,at(.11,-.56),at(.57,-.19),at(.61,-.09),at(.11,-.15),gold);
  }
}

export function shrine(b,frame,width,style) {
  const {at,beam}=frame;
  const h=style==='sun'?2.94:2.77;
  const tone=style==='sun'?0x79212b:style==='jade'?0x306661:lacquer;
  const span=Math.floor(width/2);
  for(let j=-span+1;j<span;j+=2) {
    screenWindow(frame,j,.831,.27,1.65,1.146);
    for(const shift of [-.56,-.42,.42,.56]) beam(j+shift,.922,.307,.036,.955,.027,oak);
    beam(j,1.95,.284,1.7,.082,.16,cedar);
  }
  for(const level of [2.31,h-.113]) {
    beam(0,level,0,width,.127,.61,tone,oak);
    beam(0,level+.097,.316,width,.027,.061,gold);
  }
  for(let j=-span;j<=span;j+=2) {
    column(b,frame,j,h,tone);
    if(j%4===0) b.lantern(...at(j,2.03,.686));
  }
  tileEaves(b,frame,width+.22,h,.65,.183);
  beam(0,2.35,.364,1.35,.28,.081,gold);
  beam(0,2.372,.417,1.3,.236,.027,0x183632);
  for(const k of [-1,0,1]) {
    const m=k*.315;
    b.face(gold,at(m-.08,2.48,.439),at(m,2.39,.439),at(m+.08,2.48,.439),at(m,2.58,.439));
  }
}

export function wudang(b,floor) {
  taiji(floor,20.5,28.5);
  shrine(b,wallFrame(b,13,0,28.5,true),8,'dao');
  shrine(b,wallFrame(b,20,0,24),12,'dao');
  // Dress the existing bare pillars without adding a lintel across the
  // front of the hall, where it would hide fighters at the threshold.
  for(const x of [18,20]) {
    b.turn(x,0,33,12,[[0,.36,0x413c38],[.16,.36,0x79756a],[.223,.31,0x908679],
      [.27,.276,oak],[.36,.294,gold],[.41,.268,oak],[1.77,.269,lacquer],[1.81,.288,gold],
      [1.87,.285,0x835a32],[1.91,.266,cedar],[2.21,.268,0x92311c],[2.24,.304,gold],
      [2.32,.3,0x8b6745],[2.39,.25,0x364449],[2.42,0,0x5c6966]]);
  }
}

export function passGate(b) {
  // Set into the northern bank, behind the first snow-capped boulders.
  const f=wallFrame(b,26,0,14.95), {at,beam,panel}=f;
  // The right curtain wall turns into the next bank. Leave the actual
  // pocket at (29,14) open even when the tactical camera is zoomed in.
  const wall=(frame,w)=>{
    const n=Math.round(w*1.16);
    for(let row=0;row<6;row++) for(let i=0;i<n;i++) {
      const offset=row%2?.17:0;
      const a=i*w/n+(i?offset:0), c=(i+1)*w/n+(i===n-1?0:offset);
      const stone=[0x78878b,0x72848e,0x667782,0x7b8b92][(row+3*i)%4];
      frame.beam((c+a-w)/2,row*.326,0,c-a-.012,.315,.716,stone,0x4d5b61);
    }
    frame.beam(0,1.94,0,w,.091,.886,0xd9e2e2,0xa2bcc7);
    for(let i=0;i<Math.floor(w);i++) {
      const k=w*(i+.5)/Math.floor(w)-w*.5;
      frame.beam(k,2.03,0,.65,.367,.656,0x586d79);
      frame.beam(k,2.39,0,.71,.101,.73,0xe2f3f8);
    }
    const snow=(d,i,top)=>{
      const t=d+i*.07;
      const h=.19+.07*Math.sin(1.28*t)+.014*Math.sin(7.41*t);
      return frame.at(d,top?h:-.014,top ? .325 : .67+.068*Math.cos(2.65*t));
    };
    for(let i=0;i<5*n;i++) {
      const a=w*i/(5*n)-w*.5,d=w*(i+1)/(5*n)-w*.5;
      b.face(0xd3e2ea,snow(a,i,0),snow(d,i+1,0),snow(d,i+1,1),snow(a,i,1),0xadbfcd);
    }
  };
  wall(wallFrame(b,22.9,0,14.95),4.55);
  wall(wallFrame(b,27.613,0,14.95),1.58);
  wall(wallFrame(b,28,0,13.942,true),1.33);
  wall(wallFrame(b,31,0,13),6.67);
  for(const side of [-1,1]) {
    beam(side*.505,0,.143,1,1.95,.153,0x8a3726,0x341c18);
    for(const x of [.17,.49,.81]) for(const y of [.24,.6,1,1.39,1.75]) beam(side*x,y,.229,.054,.054,.031,gold);
    column(b,f,1.26*side,2.69,0x89382b);
    b.lantern(...at(side*1.72,1.657,.715));
  }
  beam(0,1.91,.126,3.51,.17,.64,cedar,oak);
  for(const s of [-.84,0,.84]) screenWindow(f,s,2.051,.325,.799,.52);
  beam(0,2.58,0,4.23,.144,.91,0x552822);
  tileEaves(b,f,4.61,2.77,1.11,.318,true);
  for(let j=0;j<19;j++) {
    const x=-1.99+.222*j;
    const icicle=(dx,h)=>at(x+dx,h,1.095);
    b.triangle(0xc4d7e1,icicle(-.033,2.72),icicle(.029,2.72),icicle(0,2.61-.09*Math.sin(5.28*j)),0xeffeff);
  }
  panel(0,1.71,.457,1.23,.55,gold);
  panel(0,1.75,.477,1.14,.47,0x26323b);
  for(const s of [-.23,0,.23]) b.triangle(gold,at(s-.13,1.85,.49),at(s+.15,1.85,.49),at(s,2.05,.49));
  standard(b,wallFrame(b,23.36,0,15.56),2.56,0xbe3825);
  standard(b,wallFrame(b,28.32,0,15.65),2.43,0xbe3825);
}

export function incense(b,x,z) {
  for(const k of [0,1,2]) b.turn(x+.31*Math.cos(k*tau/3),0,z+.31*Math.sin(k*tau/3),6,
    [[0,.1,black],[.086,.069,gold],[.41,.03,0x485045],[.43,0,gold]]);
  b.turn(x,.32,z,12,[[0,.26,black],[.19,.55,0x405852],[.43,.576,0x886038],[.49,.441,0x3e554a],
    [.57,.456,0x485851],[.588,.627,gold],[.649,.648,0x9d7846],[.66,.47,0x3e493e],[.61,0,black]]);
  for(const d of [-1,1]) b.board(x+d*.536,.75,z,.101,.515,.11,0xb69153,0x314d48);
  for(const x0 of [-.14,0,.14]) {
    b.board(x+x0,.93,z,.028,.553,.028,0xc39c68,0x962f1f);
    b.board(x+x0,1.48,z,.032,.028,.032,0xffbb5b);
  }
}
