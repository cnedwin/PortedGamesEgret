// Bamboo Bay. Each family of scenery is a single native mesh or instance stream.
// All geometry is local to this view and lives in the scene's normal disposal tree.
import {
  InstancedMesh3D, Mesh3D, createGeometry3D, createStandardMaterial3D,
  createUnlitMaterial3D, quatFromEuler, frustumIntersectsBox, frustumIntersectsSphere,
} from '@egret/engine/world3d';
import { groundHeight, ISLAND } from './island.mjs';

const { sin, cos, PI } = Math, TAU = 2 * PI;
const jade = 0x136070, lapis = 0x20355f, tile = 0x25868a, honey = 0xffb343;
const lacquer = 0xb32b42, rose = 0xff5365, wood = 0x763049, cream = 0xffedc1;
const foam = 0xc6dfcf, stone = 0x7092aa;
const linear = c => Math.pow(c / 255, 2.2);
const tint = hex => [linear(hex >> 16), linear((hex >> 8) & 255), linear(hex & 255)];
const seeded = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

// Surfaces are indexed strips with shared normals and colours. The first row
// runs clockwise from above, the second runs upward (or toward the centre).
function sculpture() {
  const positions = [], colors = [], indices = [];
  function point(x,y,z,hex,light=1) {
    positions.push(x,y,z);
    const [r,g,b]=tint(hex);
    colors.push(r*light,g*light,b*light);
  }
  function strip(cols, rows, place, loop=true, rounded=false) {
    const base=positions.length/3, n=cols+Number(!loop);
    for(let j=0;j<=rows;j++) for(let i=0;i<n;i++) {
      place(i/cols,j/rows,i,j);
      if(!j) continue;
      if(i===cols) continue;
      const a=base+(j-1)*n+i, b=base+(j-1)*n+(i+1)%n;
      // A sphere has one triangle per longitude at either pole.
      if(!rounded || j>1)indices.push(a,a+n,b);
      if(!rounded || j<rows)indices.push(b,a+n,b+n);
    }
  }
  function body(x,y,z,rx,ry,rz,color,cols=8,rows=5,top=color) {
    strip(cols,rows,(s,t)=>{
      const a=s*TAU, b=(t-.5)*PI, r=cos(b);
      point(x+cos(a)*r*rx,y+sin(b)*ry,z+sin(a)*r*rz,t>.6?top:color,.73+.33*t);
    },true,true);
  }
  // Revolved sections can carry a different silk, enamel or metal band per row.
  function lathe(x,y,z,sections,n=10,pleat=0) {
    strip(n,sections.length-1,(s,t,i,j)=>{
      const [dy,r,c,k=1]=sections[j], scale=i%2 ? 1-pleat : 1;
      point(x+r*cos(TAU*s)*scale,y+dy,z+r*sin(TAU*s)*scale,c,k*scale);
    });
  }
  // Sweep an open tube along the line between two sockets.
  function pole(a,b,r,c,n=6,r2=r) {
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const len=Math.hypot(dx,dy,dz), d=Math.hypot(dx,dz);
    const ux=d?dz/d:1, uz=d?-dx/d:0;
    const vx=-dy*uz/len, vy=(dx*uz-dz*ux)/len, vz=dy*ux/len;
    strip(n,1,(s,t)=>{
      const p=t?b:a, h=t?r2:r, u=cos(TAU*s)*h,v=sin(TAU*s)*h;
      point(p[0]+ux*u+vx*v,p[1]+vy*v,p[2]+uz*u+vz*v,c);
    });
  }
  function post(x,y,z,h,r,c,n=8) {pole([x,y,z],[x,y+h,z],r,c,n);}
  function finish(){return createGeometry3D({positions,colors,indices});}
  function mark(ends){ends.push({index:indices.length,position:positions.length});}
  return {point, strip, body, lathe, pole, post, finish, mark};
}

function lantern(g,x,y,z,r,bright=false) {
  const silk=bright?0xff922b:0xff253d, glow=bright?0xffde65:0xff6641;
  const band=0xffca54;
  g.lathe(x,y,z,[
    [-1.95,.14,rose],[-1.37,.10,honey],[-1.25,.16,band],[-1.07,.12,wood],
    [-1.05,.36,honey],[-.91,.36,honey],[-.85,.69,silk],[-.71,.83,silk],[-.68,.86,band],[-.61,.91,band],[-.58,.93,silk],
    [0,1.06,glow,1.28],[.58,.93,silk],[.61,.91,band],[.68,.86,band],[.71,.83,silk],[.85,.69,silk],[.91,.36,honey],
    [1.09,.35,band],[1.1,0,wood],
  ].map(([dy,w,c,k])=>[dy*r,w*r,c,k]),8,.065);
}

function festoon() {
  const g=sculpture();
  const rope=x=>[x,5.6+2.05*(x/13)**2,0];
  for(const x of [-13,13]){
    g.lathe(x,0,0,[
      [-.6,.34,stone],[.82,.32,foam],[.92,.36,honey],[1.03,.36,honey],
      [1.15,.16,wood],[7.1,.13,lacquer],[7.18,.17,honey],[7.3,.17,honey],
      [7.34,.14,lacquer],[7.8,.14,wood],[7.82,.28,honey],[8,.28,honey],[8.08,0,honey],
    ],8);
    g.body(x,8.22,0,.22,.29,.22,honey,7,4);
  }
  for(let i=0;i<20;i++)g.pole(rope(-13+1.3*i),rope(-13+1.3*(i+1)),.045,wood,4);
  for(let i=-4;i<=4;i++){
    const [x,y,z]=rope(2.72*i), r=i%2 ? .55 : .81;
    g.post(x,y-.4,z,.43,.034,wood,5);
    lantern(g,x,y-.36-r,z,r,!!(i%2));
    if(i!==4){
      const [u,v]=rope(x+1.36);
      g.body(u,v,0,.135,.16,.135,0xffe571,6,3);
    }
  }
  return g.finish();
}

// A four-sided concave hip roof. Eave height is a separate curve so the
// corners flick upward while the centre of each tiled face sags.
function roof(g,x,y,z,w,h) {
  const at=(side,u,t)=>{
    const r=w*(1-.86*t), lift=.24*w*u**4*(1-t)**2;
    const a=side*PI/2;
    return [x+r*(u*cos(a)+sin(a)), y+lift+h*(.24*t+.76*t*t), z+r*(cos(a)-u*sin(a))];
  };
  for(let side=0;side<4;side++) {
    const row=(u,t)=>at(side,u,t);
    g.strip(12,5,(s,t,i,j)=>{
      const p=row(1-2*s,t);
      g.point(...p,[lapis,jade,tile,jade,jade,lapis][j],i%2?1.14:.88);
    },false);
    g.strip(12,2,(s,t,i,j)=>{
      const [a,b,c]=row(1-2*s,0);
      g.point(a,b-w*(1-t)*.115,c,[wood,lacquer,honey][j]);
    },false);
    for(let i=0;i<12;i++)g.pole(row(1-i/6,0),row(1-(i+1)/6,0),.037*w,honey,5);
    for(let i=0;i<5;i++)g.pole(row(1,i/5),row(1,(i+1)/5),w*.038,honey,5);
    const [a,b,c]=row(1,0);
    g.body(a,b+.15,c,.045*w,.09*w,.045*w,honey,6,3);
    g.pole([x,y,z],row(1,0),.06*w,wood,6);
    g.strip(4,1,(s,t)=>{
      const [a,b,c]=row(2*s-1,0);
      g.point(x+(a-x)*(1-t),b-w*.115-.28*t,z+(c-z)*(1-t),wood);
    },false);
  }
}

function pavilion(g,x,y,z,w,tiers) {
  g.lathe(x,y,z,[[-4,w*.97,stone],[-.8,w*.93,foam],[-.58,w,cream],[-.36,w,jade],
    [-.18,w*1.04,lapis],[0,w*1.04,honey],[.04,0,cream]],12);
  for(let k=0;k<tiers;k++){
    const h=w*(k ? .51 : .71);
    g.lathe(x,y,z,[[0,.51*w,wood],[.19*h,.51*w,lacquer],[.25*h,.51*w,honey],
      [.31*h,.51*w,0xff913e],[.64*h,.51*w,cream,1.25],[.86*h,.51*w,honey],[h,.51*w,wood]],8);
    for(let i=0;i<8;i++){
      const a=i*PI/4,dx=cos(a),dz=sin(a);
      g.post(x+dx*w*.52,y,z+dz*w*.52,h,.036*w,wood);
      g.post(x+cos(a+.393)*w*.485,y,z+sin(a+.393)*w*.485,h,.012*w,lacquer,4);
    }
    for(const dx of [-1,1]) for(const dz of [-1,1]){
      const a=x+dx*w*.59, b=z+dz*w*.59;
      g.lathe(a,y,b,[[0,w*.09,jade],[.13*h,w*.09,honey],[.17*h,w*.062,lacquer],
        [.83*h,w*.062,lacquer],[.88*h,w*.075,honey],[h,w*.12,wood]],8);
      if(!k)lantern(g,x+dx*w*.59,y+h*.58,z+dz*w*.88,w*.112);
    }
    y+=h;
    roof(g,x,y,z,w,w*.51);
    y+=w*.45; w*=.75;
  }
  g.lathe(x,y,z,[[0,w*.28,jade],[.18*w,w*.31,honey],[.23*w,w*.11,wood],
    [.47*w,w*.23,honey],[.64*w,.11*w,honey],[1.05*w,0,honey]]);
}

// Both parapets, the vault and the road follow the same elliptical arch.
function bridge(g,x,z,span) {
  const deck=u=>3.95-3.38*u*u, vault=u=>-1.9+5*Math.sqrt(Math.max(0,1-u*u));
  for(const side of [-1,1]) {
    const end=(u,d)=>[x+span*u,deck(u)+d,z+side*1.6];
    g.strip(36,4,(t,f,i,j)=>{
      const u=side*(2*t-1), l=vault(u), h=deck(u);
      g.point(x+span*u,[l,l+.23,h-.35,h-.18,h][j],z+side*1.57,[stone,cream,foam,stone,cream][j]);
    },false);
    for(let i=0;i<=16;i++) {
      const u=i/8-1, foot=end(u,0), head=end(u,1.12);
      g.pole(foot,head,.116,foam,6);
      g.body(...head,.16,.2,.16,honey,6,3);
      if(i<16) {
        for(const h of [.4,.99])g.pole(end(u,h),end(u+.125,h),.08,lacquer,5);
      }
      if(i===0||i===16) g.body(...foot,3,2.6,3.3,stone,10,5,0x43aa83);
    }
  }
  for(const arch of [false,true])g.strip(32,1,(s,t)=>{
    const u=2*s-1;
    g.point(x+span*u,arch?vault(u):deck(u),z+(arch?-1:1)*(2*t-1)*1.57,arch?stone:cream);
  },false);
}

// Floating festival stalls, each with a scalloped awning and two bamboo
// baskets of glazed hawthorn skewers, clear of the playable shore.
function market(g,x,z,w,shade) {
  const y=.45, frame=shade?0xe34746:0x1fa89c;
  g.lathe(x,0,z,[[-3,w*.87,lapis],[-.39,w,wood],[-.12,w,honey],[.12,w*.96,lacquer],
    [.28,w,wood],[.46,w,honey],[.5,0,cream]],16);
  for(const side of [-1,1]){
    const u=x+side*w*.65;
    g.lathe(u,y,z,[[0,.32,jade],[.45,.32,honey],[.55,.13,wood],
      [3.7,.13,lacquer],[4.12,.23,honey]],7);
    lantern(g,u,3.31,z+w*.42,.42,!shade);
    g.post(u,3.72,z+w*.42,.56,.05,wood);
  }
  g.lathe(x,y,z,[[0,w*.6,wood],[.88,w*.63,frame],[1,w*.66,wood],
    [1.13,w*.7,honey],[1.13,0,cream]],12);
  for(let j=0;j<12;j++){
    const r=t=>w*(1-.95*t);
    g.strip(3,4,(s,t)=>{
      const a=(j+s)*TAU/12, h=3.24+t*t*1.45+.12*(1-t)*cos(s*TAU);
      g.point(x+r(t)*cos(a),y+h,z+r(t)*sin(a),j%2?cream:frame,.78+.25*t);
    },false);
    g.strip(4,1,(s,t)=>{
      const a=(j+s)*TAU/12;
      g.point(x+w*cos(a),y+3.24+.12*cos(s*TAU)-.41*(1-t),z+w*sin(a),t?(j%2?cream:frame):honey);
    },false);
  }
  g.body(x,5.2,z,.25,.37,.25,honey);
  for(const sign of [-1,1]){
    const u=x+sign*w*.31;
    g.lathe(u,y+1.13,z,[[0,.53,honey],[.39,.53,0xce622d],[.42,.54,cream],[.42,0,honey]],10);
    for(let i=-1;i<=1;i++){
      const tip=[u+.47*i,3.33-.24*Math.abs(i),z+.36*i];
      g.pole([u,1.8,z],tip,.04,honey,4);
      for(let k=0;k<3;k++)g.body(u+.47*i*(1-.23*k),tip[1]-.33*k,tip[2]-.086*i*k,.2,.21,.2,rose,6,3,0xff9350);
    }
  }
}

// Bronze cloud rims and green-glaze petals are part of the static scenery.
// Lay them over the baked path: coarse texels out on the grass never soften
// the silhouette and no second material or collision plane is necessary.
function inlay(g) {
  for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const a=j*TAU/3-PI/2,d=4.78+i*1.47, dx=cos(a), dz=sin(a);
    g.strip(20,4,(s,t,k,row)=>{
      const angle=s*TAU, r=[1,.96,.88,.85,.78][row];
      const u=.69*r*cos(angle),v=1.013*r*sin(angle);
      const x=(d+u)*dx-v*dz, z=(d+u)*dz+v*dx;
      const y=groundHeight(x,z)+.029+.017*sin(t*PI);
      g.point(x,y,z,[0xba7438,0xffe0a4,0xffe696,0xc39b57,0xfff2ca][row],k%3?.94:1);
    });
    g.strip(20,3,(s,t,k,row)=>{
      const r=[1,.91,.48,.012][row]*(k%2?.51:1);
      const x=d*dx+.463*cos(TAU*s)*r, z=d*dz+.463*sin(TAU*s)*r;
      g.point(x,groundHeight(x,z)+.037,z,[honey,0x92d7bc,0x6ccab7,cream][row]);
    });
  }
}

// A round, lacquered sweet tin wrapped in bamboo slats, sized to match
// the normal 1.25 x 1.24 rolling prop hull. It never triggers a launch.
export function createSweetTin(){
  const g=sculpture();
  g.lathe(0,0,0,[[-.597,0,cream],[-.6,.2,honey],[-.6,.25,0xf29a26],
    [-.6,.46,cream],[-.623,.49,jade],[-.625,.57,tile],[-.621,.613,honey],
    [-.55,.618,honey],[-.52,.62,wood],[-.48,.64,tile],[-.385,.64,jade],[-.363,.61,honey],
    [-.33,.61,0xbc5c28],[0,.628,0xffba53],[.33,.61,0xbc5c28],
    [.363,.61,honey],[.385,.64,jade],[.48,.64,tile],[.52,.62,wood],[.55,.618,honey],
    [.621,.613,honey],[.625,.57,tile],[.623,.49,jade],[.6,.46,cream],[.6,.25,0xf29a26],
    [.6,.2,honey],[.597,0,cream]],16,.018);
  for(let i=0;i<12;i++) {
    const t=TAU*i/12;
    g.post(.621*cos(t),-.35,.621*sin(t),.7,.011,0x993924,4);
  }
  for(const sign of [-1,1])g.strip(10,1,(s,t,k)=>{
    const radius=(1-t)*(k%2?.174:.365),a=sign*s*TAU;
    g.point(radius*cos(a),sign*(.608+t*.02),radius*sin(a),t?tile:jade);
  });
  return g.finish();
}

function waterfront(ends) {
  const g=sculpture();
  function section(sculpt,...args){
    sculpt(g,...args);
    g.mark(ends);
  }
  section(inlay);
  section(bridge,-7,-55,13);
  for(const [x,z,w,d] of [[-29,-31,3.8,1],[26,-34,3.3,0],[24,35,3.8,1],[-37,21,3.7,0]])
    section(market,x,z,w,d);
  section(pavilion,-23,1,-55,5.6,2);
  section(pavilion,10,.7,-55,5.2,1);
  section(bridge,6,56,14);
  section(pavilion,23,1.4,56,6,2);
  section(pavilion,-10,1.2,56,4.6,1);
  section(pavilion,55,2,6,6.8,3);
  section(pavilion,-54,1,-7,6.4,2);
  return g.finish();
}

function barge() {
  const g=sculpture();
  // The keel tapers toward both raised ends.
  g.strip(12,6,(s,t,i,j)=>{
    const u=s*2-1;
    g.point(u*3.3,.57*u**4+[-.16,.25,.38,.44,.57,.63,.64][j],
      (1-.94*u**4)*[.42,.75,.82,.82,.84,.85,0][j],[lapis,wood,lacquer,honey,wood,honey,cream][j]);
  },false);
  g.strip(12,6,(s,t,i,j)=>{
    const u=1-s*2;
    g.point(u*3.3,.57*u**4+[-.16,.25,.38,.44,.57,.63,.64][j],
      -(1-.94*u**4)*[.42,.75,.82,.82,.84,.85,0][j],[lapis,wood,lacquer,honey,wood,honey,cream][j]);
  },false);
  g.strip(10,6,(s,t,i,j)=>{
    const a=PI*s;
    g.point(1.7-2.8*t,.62+1.53*sin(a),-.77*cos(a),j%3===0?honey:0x269599);
  },false);
  g.post(-2.36,.67,0,2.15,.062,wood);
  g.pole([-2.83,2.82,0],[-1.95,2.82,0],.055,honey);
  lantern(g,-2.8,2.37,0,.35);
  return g.finish();
}

function grove() {
  const g=sculpture(), random=seeded(728);
  for(let i=0;i<5;i++){
    const a=i*2.4;
    g.body(cos(a)*1.7,-.24,sin(a)*1.28,1.45,.8+random()*.54,1.18,stone,7,4,0x58b58b);
  }
  // The trunk forks before the crown. Smaller blossoms sit on the rim
  // of each bough, with pale buds at the highest, sun-facing points.
  const root=[-.25,0,0], fork=[-1,2.29,0];
  g.pole(root,fork,.52,wood,8,.34);
  for(let i=0;i<5;i++) {
    const a=i*2.42,r=i===4 ? .35 : 2.1;
    const elbow=[-1+.47*r*cos(a),3.16+i*.31,.51*r*sin(a)];
    const x=-1+r*cos(a), y=3.47+i*.65, z=r*sin(a), tip=[x,y,z];
    g.pole(fork,elbow,.26,wood,6,.19);
    g.pole(elbow,tip,.2,wood,6,.09);
    g.body(x,y,z,1.95,1.21,1.82,0xef5081,9,5,0xff96b6);
    for(let j=0;j<5;j++){
      const t=TAU*j/5, dx=cos(t), dz=sin(t);
      g.body(x+1.45*dx,y+random()*.68,z+1.36*dz,.98,.91,.86,0xff6993,7,5,0xffb7bd);
      g.body(x+2.21*dx,y+.36+random()*.41,z+2.08*dz,.31,.29,.31,0xffecce,5,3);
    }
  }
  for(let i=0;i<4;i++){
    const x=1.76+cos(i*2.4)*.62,z=sin(i*2.4)*.88,h=5.9+i*.83;
    const stem=t=>[x+.36*i*t,h*t,z-.21*t];
    g.pole(stem(0),stem(1),.118,0x31894e,6,.087);
    for(let j=1;j<=6;j++){
      g.pole(stem(j/6-.013),stem(j/6),.132,0x9fe354,6);
      if(j<3) continue;
      for(let k=0;k<3;k++){
        const [a,b,c]=stem(j/6), t=j*3.71+i*1.43+1.18*k;
        g.strip(2,4,(s,u)=>{
          const d=u*1.72,w=(s*2-1)*.245*sin(u*PI);
          g.point(a+d*cos(t)-w*sin(t),b+sin(u*PI)*.42+u*(k-1)*.46+.14*(s===.5),
            c+d*sin(t)+w*cos(t),[0x32ae70,0x84d250,0x2d9459][k]);
        },false);
      }
    }
  }
  return g.finish();
}

function karst(ends) {
  const g=sculpture(), random=seeded(3651);
  // Two overlapping mountain ranges. The white tide line remains legible at
  // low quality with all screen-space effects and the mirror switched off.
  for(let j=0;j<2;j++)for(let i=0;i<29;i++){
    const a=TAU*(i+.51*j)/29, r=87+random()*14+j*33, h=5+random()*13+j*10;
    const w=5+random()*7.5;
    const x=r*sin(a),z=r*cos(a);
    const shades=j?[0xa3cee8,0x498bc7,0x79acee]:[0x9ddace,0x2c8fa7,0x53bd99];
    g.strip(10,7,(s,t)=>{
      const u=s*TAU;
      t=sin(t*PI/2);
      const d=w*(1-t*.51)*Math.sqrt(1-t**3)*(1+.14*sin(u*3+i));
      g.point(x+d*cos(u)+w*t*.46, -2+h*t,z+d*sin(u), shades[t<.27?0:t>.76?2:1],.86+.13*cos(u));
    });
    if(i%2){g.mark(ends);continue;}
    const b=3+random()*h*1.04;
    for(let n=0;n<3;n++){
      const size=(n===1?1:.68)*(1+random()*.5);
      g.body(x+(n-1)*5,b+(n===1?1:0),z+5,5*size,2.2*size,4.7*size,0xffdfce,8,4,0xfff6e7);
    }
    g.body(x,b-1,z+5,12,.65,5,0xffede3,8,3);
    g.mark(ends);
  }
  return g.finish();
}

function grass() {
  const g=sculpture();
  for(let i=0;i<4;i++){
    const a=2.39*i;
    g.strip(1,2,(s,t)=>{
      const d=.04+t*t*.17,w=(2*s-1)*.052*(1-t*t);
      g.point(cos(a)*d+sin(a)*w,t*(.24+i*.042),sin(a)*d-cos(a)*w,t>.5?0xd3f669:0x43af68);
    },false);
  }
  return g.finish();
}
function blossom() {
  const g=sculpture();
  g.post(0,0,0,.265,.023,0x509c47,4);
  for(let j=0;j<5;j++){
    const a=j*TAU/5;
    g.strip(2,1,(s,t)=>{
      const d=t?.018:.159+.038*sin(PI*s), b=(s-.5)*1.19+a;
      g.point(d*cos(b),t?.27:.345-.034*sin(PI*s),d*sin(b),t?0xff9a69:0xffffff,t?1:1.24);
    },false);
  }
  g.body(0,.31,0,.078,.066,.078,honey,5,2);
  return g.finish();
}

function petal() {
  const g=sculpture();
  g.strip(2,4,(s,t)=>{
    const w=(s*2-1)*sin(PI*t)*.079;
    g.point(w,.045*t*t-.31*Math.abs(w),.22*(t-.5),t>.46?0xffd5c5:0xfa6a91);
  },false);
  return g.finish();
}

// The ground cover is absent from both the mirror and the shadow map. Cull
// it against the actual main camera in small plots, preserving authored order.
// Keep immutable transform/colour pairs. Only a change of visible plots can
// dirty a GPU stream, not movement of the camera inside that visible set.
function fieldPlots(mesh, margin) {
  const m=mesh.instanceMatrices.slice(), c=mesh.instanceColors.slice();
  const cells=new Map(), plots=[], membership=[];
  for(let i=0;i<mesh.capacity;i++){
    const x=m[i*16+12],y=m[i*16+13],z=m[i*16+14];
    const key=Math.floor(x/6)+32*Math.floor(z/6);
    let plot=cells.get(key);
    if(!plot){
      plot={bounds:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],show:true};
      cells.set(key,plot);
      plots.push(plot);
    }
    membership.push(plot);
    const b=plot.bounds;
    b[0]=Math.min(b[0],x-margin); b[3]=Math.max(b[3],x+margin);
    b[1]=Math.min(b[1],y-2.4); b[4]=Math.max(b[4],y+.85);
    b[2]=Math.min(b[2],z-margin); b[5]=Math.max(b[5],z+margin);
  }
  // The stock whole-mesh bounds only account for undeformed geometry.
  mesh.frustumCulled=false;
  return frustum=>{
    let dirty=false;
    for(let i=0;i<plots.length;i++){
      const plot=plots[i], show=frustumIntersectsBox(frustum,plot.bounds);
      if(show!==plot.show){plot.show=show;dirty=true;}
    }
    if(!dirty)return;
    let n=0;
    const matrices=mesh.instanceMatrices, colors=mesh.instanceColors;
    for(let i=0;i<membership.length;i++){
      if(!membership[i].show)continue;
      for(let j=0;j<16;j++)matrices[n*16+j]=m[i*16+j];
      for(let j=0;j<3;j++)colors[n*3+j]=c[i*3+j];
      n++;
    }
    mesh.count=n;
    mesh.instanceVersion++;
  };
}

// Each static set spans the entire island. Keep a single draw, but compact
// its index stream only when a complete landmark leaves or enters both the
// main view and its water mirror. These opaque meshes receive shadows but
// never cast them. Keep all source vertices, normals and triangle order.
function landmarkPlots(mesh, ends) {
  const geometry=mesh.geometry, p=geometry.getAttribute('position').data;
  const index=geometry.index, source=index.data.slice();
  const plots=ends.map((end,i)=>{
    const faces=source.subarray(ends[i-1]?.index??0,end.index);
    const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let at=ends[i-1]?.position??0;at<end.position;at+=3) {
      for(let k=0;k<3;k++) {
        const x=p[at+k];
        if(x<b[k])b[k]=x;
        if(x>b[k+3])b[k+3]=x;
      }
    }
    // Mirroring across the flat water plane only changes the Y extent.
    const height=Math.max(ISLAND.sea-b[1],b[4]-ISLAND.sea);
    b[1]=ISLAND.sea-height;
    b[4]=ISLAND.sea+height;
    for(let k=0;k<3;k++){b[k]-=.1;b[k+3]+=.1;}
    return {faces,b,shown:true};
  });
  // A single engine material slot lets the draw use only the live prefix.
  mesh.material=[mesh.material];
  index.dynamic=true;
  return camera=>{
    let dirty=false;
    for(const plot of plots){
      const show=!!camera.customProjection||frustumIntersectsBox(camera.frustum,plot.b);
      if(show!==plot.shown){plot.shown=show;dirty=true;}
    }
    if(!dirty)return;
    let count=0;
    for(const plot of plots)if(plot.shown){
      index.data.set(plot.faces,count);
      count+=plot.faces.length;
    }
    index.touch();
    geometry.clearGroups().addGroup(0,count);
  };
}

export function createFestival(scene,wind,sea,camera) {
  const random=seeded(4743), turn=[0,0,0,1], pos=[0,0,0], size=[1,1,1];
  const yaw=a=>quatFromEuler(turn,0,a,0);
  function draw(name,geometry,count=0,{shadow=false,detail=false,sway,unlit=false}={}) {
    const make=unlit?createUnlitMaterial3D:createStandardMaterial3D;
    const mat=make({color:0xffffff,vertexColors:true,roughness:.78,side:'double'});
    if(sway)wind.apply(mat,sway);
    const mesh=count?new InstancedMesh3D(geometry,mat,count):new Mesh3D(geometry,mat);
    mesh.name=name;
    mesh.castShadow=shadow;
    mesh.receiveShadow=!unlit;
    if(detail)mesh.layers=2;
    scene.addChild(mesh);
    return mesh;
  }
  const quayEnds=[],peakEnds=[];
  const quay=draw('Moon bridge and waterside pavilions',waterfront(quayEnds));
  const peaks=draw('Cloud sea and karst peaks',karst(peakEnds),0,{unlit:true});
  const trimQuay=camera?.frustum&&landmarkPlots(quay,quayEnds);
  const trimPeaks=camera?.frustum&&landmarkPlots(peaks,peakEnds);
  const trees=draw('Peach and bamboo islets',grove(),10,{shadow:true,sway:{height:8,strength:.22,radius:0}});
  const lights=draw('Silk lantern strings',festoon(),7);
  const boats=draw('Lantern barges',barge(),7);
  const blades=draw('Bamboo grass',grass(),1030,{detail:true,sway:{height:.4,strength:.095,radius:1.5}});
  const flowers=draw('Meadow blossoms',blossom(),365,{detail:true,sway:{height:.31,strength:.072,radius:1.5}});
  const petals=draw('Falling peach petals',petal(),122,{detail:true});
  const stems=[], anchored=[];
  const box=trees.geometry.boundingBox;
  const reach=Math.hypot(Math.max(-box[0],box[3]),Math.max(-box[2],box[5]));
  for(const mesh of [trees,lights])for(let i=0;i<mesh.count;i++){
    const tree=mesh===trees;
    // Leave the two moongates and the main bridge visible from the court.
    const angle=tree ? .32+i*TAU/mesh.count+sin(i*27)*.061-(i===9 ? .4 : 0)
                     : i*TAU/mesh.count-.22;
    const radius=tree?37.6+random()*1.24:41;
    const x=radius*sin(angle), z=-radius*cos(angle), y=tree?Math.max(groundHeight(x,z),ISLAND.sea)-.12:ISLAND.sea;
    const scale=tree ? 1.08+random()*.42 : 1;
    const a=-angle+(tree?i*1.9:0);
    mesh.setTransformAt(i,[x,y,z],yaw(a),scale);
    // A string must be invisible both directly AND in the planar reflection.
    // Enclose the full 26m festoon and its image beneath the water plane.
    const w=13*Math.abs(cos(a))+1.2, d=13*Math.abs(sin(a))+1.2;
    // Retain both the grove and its image across the sea plane. The extra
    // two metres cover wind, interaction and the shadow filter. Sweep the
    // crown down the sun ray (25, -26, -12) to below the -4.6m sea floor.
    const spread=reach*scale+2, top=y+scale*box[4]+2;
    const height=top-ISLAND.sea, drop=top+5;
    anchored.push({mesh,i,x,y,z,a,scale,lift:1,slot:i,hasLifted:false,
      bounds:tree?[x-spread,ISLAND.sea-height,z-spread-drop*12/26,x+spread+drop*25/26,top,z+spread]:[x-w,y-9,z-d,x+w,y+9,z+d]});
    if(tree)stems.push([x,z]);
  }
  const palette=[0xff7f79,0xffdf5e,0xfff4dc,0xf54e86,0xed9eeb].map(tint);
  for(const mesh of [blades,flowers])for(let i=0;i<mesh.count;i++) {
    const meadow=mesh===flowers&&i%3!==0;
    const lane=TAU*(i%17)/17;
    const a=meadow?lane+.22*(random()-.5):TAU*random();
    const r=meadow?15.4+1.8*sin(3*a)+.8*sin(5*a)+1.8*(random()-.5):Math.sqrt(18+random()*1230);
    const onPath=r<18&&Math.abs(sin((a+PI/2)*1.5))*r<2.1;
    const offset=onPath?.19:0;
    const x=r*cos(a+offset),z=r*sin(a+offset);
    mesh.setTransformAt(i,[x,groundHeight(x,z)-.015,z],yaw(random()*TAU),(meadow?1.08:.82)+random()*.87);
    if(mesh===flowers)mesh.setColorAt(i,...palette[i%5]);
    else {
      const f=.77+random()*.35;
      mesh.setColorAt(i,f,f,f);
    }
  }
  const drift=Array.from({length:petals.count},(_,i)=>{
    const close=i%3===0, [x,z]=stems[i%stems.length], radius=close?random()*14:random()*4;
    const a=TAU*random();
    return {x:(close?0:x)+cos(a)*radius,z:(close?0:z)+sin(a)*radius,
      pace:.078+random()*.081,phase:random(),size:.42+random()*.55};
  });
  // Include the shader's bend, gust and all six possible plant pushes,
  // even at maximum scale. See wind.mjs (push <= .55 * bend per pusher).
  const frustum=camera?.frustum;
  const trimGrass=frustum&&fieldPlots(blades,3.6);
  const trimFlowers=frustum&&fieldPlots(flowers,4.95);
  const prior=frustum&&new Float32Array(24);
  for(const d of drift)d.bounds=[d.x-1,-2,d.z-1.2,d.x+4,10,d.z+1.2];
  const boatBox=new Float32Array(6), petalSphere=[0,0,0,.18];
  let lastTime;
  sea.updateWorldMatrix();
  function update(time,dt,player){
    let moved=false;
    if(frustum)for(let i=0;i<24;i++)if(prior[i]!==frustum[i]){
      prior.set(frustum);moved=true;break;
    }
    if(time===lastTime&&!moved)return;
    if(moved){trimGrass(frustum);trimFlowers(frustum);trimQuay(camera);trimPeaks(camera);}
    lastTime=time;
    // Only shorten nearby foreground scenery when it lies between camera
    // and player. Never hide a hazard, change the land or touch simulation.
    if(camera&&player){
      const dx=camera.position[0]-player.x, dz=camera.position[2]-player.z;
      const span=Math.max(.01,dx*dx+dz*dz);
      let shown=0, groves=0;
      for(const item of anchored) {
        const {x,y,z,a,scale,mesh}=item;
        const priorSlot=item.slot;
        if(frustum&&!camera.customProjection&&!frustumIntersectsBox(frustum,item.bounds))item.slot=-1;
        else item.slot=mesh===lights?shown++:groves++;
        const u=Math.min(1,Math.max(0,((x-player.x)*dx+(z-player.z)*dz)/span));
        const gap=Math.hypot(x-player.x-u*dx,z-player.z-u*dz);
        const target=gap<(mesh===trees?5:13)&&u>.01 ? .001 : 1;
        if(item.lift===target&&priorSlot===item.slot)continue;
        // Preserve scalar scaling for untouched groves when a stream slot
        // changes. Converting to a vector here changes float rounding.
        if(item.lift!==target)item.hasLifted=true;
        item.lift+=(target-item.lift)*Math.min(1,dt*16);
        if(Math.abs(item.lift-target)<.01)item.lift=target;
        pos[0]=x;pos[1]=y;pos[2]=z;
        size[0]=size[2]=scale;size[1]=scale*item.lift;
        if(item.slot>=0)mesh.setTransformAt(item.slot,pos,yaw(a),item.hasLifted?size:scale);
      }
      lights.count=shown;trees.count=groves;
    }
    let afloat=0;
    // The sum of the four wave weights is 2.01. Include the water origin,
    // the barge offset and both sides of the reflection plane.
    const boatExtent=5.2+Math.abs(sea.matrixWorld[13]-ISLAND.sea)+.075+2.02*Math.abs(sea.amplitude);
    for(let i=0;i<boats.capacity;i++){
      const a=i*TAU/boats.capacity+.05+time*.014;
      const x=46.5*sin(a),z=-46.5*cos(a);
      // The hull extends by at most 5.2m horizontally, regardless of wave height.
      // Reject distant barges before sampling three wave heights.
      if(frustum&&!camera.customProjection){
        boatBox[0]=x-5.2;boatBox[1]=ISLAND.sea-boatExtent;boatBox[2]=z-5.2;
        boatBox[3]=x+5.2;boatBox[4]=ISLAND.sea+boatExtent;boatBox[5]=z+5.2;
        if(!frustumIntersectsBox(frustum,boatBox))continue;
      }
      pos[0]=x;pos[1]=sea.heightAt(x,z)-.075;pos[2]=z;
      // The whole rotating hull, mast and lantern fit within 5.1m of
      // the origin. Cover the wave displacement and mirrored image too.
      if(frustum&&!camera.customProjection){
        const h=5.2+Math.abs(pos[1]-ISLAND.sea);
        boatBox[0]=x-5.2;boatBox[1]=ISLAND.sea-h;boatBox[2]=z-5.2;
        boatBox[3]=x+5.2;boatBox[4]=ISLAND.sea+h;boatBox[5]=z+5.2;
        if(!frustumIntersectsBox(frustum,boatBox))continue;
      }
      const slope=(sea.heightAt(x+1.8*cos(a),z+1.8*sin(a))-sea.heightAt(x-1.8*cos(a),z-1.8*sin(a)))/3.6;
      quatFromEuler(turn,.018*sin(time+i),-a,Math.atan(slope));
      boats.setTransformAt(afloat++,pos,turn,1);
    }
    boats.count=afloat;
    let fallen=0;
    for(let i=0;i<drift.length;i++){
      const d=drift[i];
      // Test the complete flight envelope before any trigonometry or wave
      // queries. Animation is absolute-time so returning petals stay in sync.
      if(frustum&&!frustumIntersectsBox(frustum,d.bounds))continue;
      const t=(time*d.pace+d.phase)%1, a=TAU*t;
      pos[0]=d.x+3*t+sin(a)*.71;pos[2]=d.z+.84*cos(a+d.z);
      pos[1]=Math.max(ISLAND.sea,groundHeight(pos[0],pos[2]))+6.3*(1-t);
      // Only the main view sees the petals. The complete rotated petal
      // fits within .15m including maximum scale. Keep a rounding margin.
      if(frustum&&!camera.customProjection){
        petalSphere[0]=pos[0];petalSphere[1]=pos[1];petalSphere[2]=pos[2];
        if(!frustumIntersectsSphere(frustum,petalSphere))continue;
      }
      quatFromEuler(turn,.6*sin(a*3),a*2,a*1.5);
      petals.setTransformAt(fallen++,pos,turn,d.size*Math.min(1,t*9,(1-t)*8));
    }
    petals.count=fallen;
  }
  update(0,0);
  return {update};
}

// Raised four-point star. Two mirrored fans catch the light from either
// approach, including a camera pointed back along a partly collected trail.
function star(g,x,y,z,a,r,ink) {
  for(const side of [-1,1])g.strip(8,1,(s,t,i)=>{
    const d=i%2 ? .34 : 1;
    const dx=cos(s*TAU)*r*d*(1-t),dy=sin(s*TAU)*r*d*(1-t),dz=t*side*r*.25;
    g.point(x+cos(a)*dx+sin(a)*dz,y+dy,z-sin(a)*dx+cos(a)*dz,
      t?cream:ink,t?2.4:1.5);
  });
}

/** Collectible silk lantern. The gold frame and star medallions are part
 * of its mesh. Its footprint is independent so it never bobs off the ground. */
export function createPrizeLantern() {
  const g=sculpture();
  g.lathe(0,0,0,[
    [-.68,.084,0xff472b],[-.51,.048,honey],[-.47,.068,0xffe876],
    [-.42,.047,lacquer],[-.4,.16,honey],[-.35,.16,0xffef78],
    [-.33,.26,0xc31532],[-.26,.35,0xff1734],[-.23,.37,honey],
    [-.20,.389,0xffea6b],[-.18,.40,0xff1828],
    [0,.445,0xff4319,1.58],[.18,.40,0xff1828],
    [.2,.389,honey],[.23,.37,0xffef78],[.26,.35,0xfd1036],
    [.33,.26,0xce0a24],[.35,.18,honey],[.4,.18,0xfff493],[.402,0,honey],
  ],24,.06);
  for(let i=0;i<4;i++){
    const a=PI*i/2;
    star(g,.445*sin(a),0,.445*cos(a),a,.145,0xffdc3f);
  }
  const handle=a=>[.109*cos(a),.455+.109*sin(a),0];
  for(let j=0;j<8;j++)g.pole(handle(j*PI/8),handle((j+1)*PI/8),.025,honey);
  return g.finish();
}

export function createLanternHalo() {
  const g=sculpture();
  g.strip(32,3,(s,t,i,j)=>{
    const d=[.55,.586,.64,.682][j];
    g.point(d*cos(TAU*s),.02,d*sin(TAU*s),[0xec640e,0xffc41b,0xffff9c,0xe17f1d][j],j===2?1.82:1);
  });
  for(let i=0;i<5;i++){
    const a=i*TAU/5,y=.54+(i%3)*.42;
    star(g,.6*sin(a),y,.6*cos(a),a,.09+(i%3)*.032,honey);
  }
  return g.finish();
}

// A shallow, enamelled launch drum. The top badge is visible from above and
// the contrasting waist, gold studs and rim read from the low chase camera.
function springDrum() {
  const g=sculpture();
  g.lathe(0,0,0,[
    [-.28,.91,wood],[.06,1.01,wood],[.09,1.11,honey],[.15,1.11,honey],
    [.2,1.05,lacquer],[.28,1.13,0xe41028],[.42,1.13,0xff4738],[.48,1.1,lacquer],
    [.5,1.15,honey],[.56,1.15,0xffda52],[.6,1.09,honey],[.62,1.06,0x791c39],
    [.62,1.01,rose],[.62,.94,0xffcc58],[.63,.89,cream],[.638,.68,cream],
    [.64,.66,0xf98818],[.64,.58,honey],[.64,.56,rose],[.641,0,0xe7221d],
  ],28);
  for(let i=0;i<16;i++){
    const t=i*TAU/16;
    g.body(1.14*cos(t),.34,1.14*sin(t),.08,.08,.08,0xffd34b,5,3,cream);
    g.body(.79*cos(t),.64,.79*sin(t),.051,.014,.051,wood,5,2);
  }
  g.strip(10,1,(s,t,i)=>{
    const r=t?0:i%2?.244:.517;
    g.point(r*cos(TAU*s-PI/2),.655+t*.027,r*sin(TAU*s-PI/2),t?cream:honey,1.33);
  });
  return g.finish();
}

function toffeeStar(){
  const g=sculpture();
  for(const sign of [-1,1])g.strip(10,2,(s,t,i)=>{
    const d=(i%2?.53:1)*(1-t*t);
    g.point(d*cos(s*TAU),d*sin(s*TAU),t*sign*.375,0xffffff,t===.5?1.31:t===1?2.1:.6);
  });
  return g.finish();
}

// A single vertex-colour strip follows the last half second of *actual*
// movement, including a curved takeoff and landing. Pausing, entering cards
// or restarting must never record a new point at a discontinuous position.
function rainbowSash(scene,camera) {
  const ink=[0xfa5b7b,0xffac49,0xffed57,0x63f791,0x37dbff,0x9a73f6,0xff8cc9].map(tint);
  const samples=32, width=ink.length, positions=new Float32Array(samples*width*3);
  const trail=new Float32Array(samples*7), colors=[], indices=[];
  for(let i=0;i<samples;i++)for(let j=0;j<width;j++){
    colors.push(...ink[j]);
    const k=i*width+j;
    if(i&&j)indices.push(k-width-1,k-width,k,k-width-1,k,k-1);
  }
  const geom=createGeometry3D({positions,colors,indices,normals:new Float32Array(positions.length).fill(.57735)});
  const attr=geom.getAttribute('position');
  attr.dynamic=true;
  const mesh=new Mesh3D(geom,createUnlitMaterial3D({
    vertexColors:true,color:0xffffff,side:'double',alphaMode:'blend',opacity:.83,depthWrite:false,
  }));
  mesh.name='Rainbow rebound silk';
  mesh.castShadow=mesh.receiveShadow=mesh.frustumCulled=mesh.visible=false;
  mesh.layers=2;
  scene.addChild(mesh);
  let read=0, count=0, previous=-Infinity;
  function reset(){mesh.visible=false;count=read=0;previous=-Infinity;}
  function update(p,time) {
    if(previous===time)return;
    previous=time;
    while(count>0&&time-trail[read*7+6]>.48){read=(read+1)%samples;count--;}
    if(p&&!p.down&&p.rainbow>0){
      const k=((read+count)%samples)*7, prev=(k+trail.length-7)%trail.length;
      if(!count||(p.x-trail[prev])**2+(p.z-trail[prev+2])**2+(p.y+.69-trail[prev+1])**2>.003){
        trail[k]=p.x;trail[k+1]=p.y+.69;trail[k+2]=p.z;
        // The sash runs across the line of sight and the travel tangent.
        // Keep the same edge facing the same way when cresting a jump.
        const eye=camera?.position, dx=p.x-trail[prev],dy=p.y+.69-trail[prev+1],dz=p.z-trail[prev+2];
        const ex=eye?eye[0]-p.x:0,ey=eye?eye[1]-p.y-.69:1,ez=eye?eye[2]-p.z:1;
        const u=dy*ez-dz*ey,v=dz*ex-dx*ez,w=dx*ey-dy*ex;
        const length=count?Math.hypot(u,v,w):0;
        const align=u*trail[prev+3]+v*trail[prev+4]+w*trail[prev+5];
        const unit=(align<0?-1:1)/(length||1);
        trail[k+3]=length>.001?u*unit:1;
        trail[k+4]=length>.001?v*unit:0;
        trail[k+5]=length>.001?w*unit:0;
        trail[k+6]=time;
        if(count<samples)count++;
        else read=(read+1)%samples;
      }
    }
    mesh.visible=count>1;
    if(!mesh.visible)return;
    for(let i=0;i<count;i++){
      const k=((read+i)%samples)*7;
      const t=(time-trail[k+6])/.48, w=1.13*(1-t*t)*Math.min(1,i*.28);
      for(let j=0;j<width;j++){
        const at=(i*width+j)*3, s=(j/(width-1)-.5)*w;
        attr.data[at]=trail[k]+trail[k+3]*s;
        attr.data[at+1]=trail[k+1]+trail[k+4]*s;
        attr.data[at+2]=trail[k+2]+trail[k+5]*s;
      }
    }
    // Collapse unused rows to the final row so no stale triangles can show.
    const edge=count*width*3;
    for(let i=edge;i<attr.data.length;i+=width*3)attr.data.copyWithin(i,edge-width*3,edge);
    attr.touch();
  }
  return {update,reset};
}

// Two bounded streams draw the route and celebration, even while overlapping.
// No simulated object is spawned and the procedural effects consume no RNG.
export function createParade(scene,instanced,camera) {
  const fireworks=[0xff2654,0xffbb1f,0xffe85f,0x4ddcfd,0x8bf63e,0xa873fd].map(tint);
  const turn=[0,0,0,1], pos=[0,0,0],size=[1,1,1];
  const events=Array.from({length:3},()=>({age:2}));
  let drum, stars, sash, cursor=0, total=0, requested=0;
  const starSphere=[0,0,0,0], drumTilt=[0,0,0,1];
  let drumX,drumZ;
  function shine(x,y,z,s,a,c) {
    // Charge the original stream capacity even for clipped stars so that
    // later bursts cannot displace the authored route or change ordering.
    if(requested++>=stars.capacity)return;
    if(camera?.frustum&&!camera.customProjection){
      starSphere[0]=x;starSphere[1]=y;starSphere[2]=z;starSphere[3]=s*1.1+.01;
      if(!frustumIntersectsSphere(camera.frustum,starSphere))return;
    }
    pos[0]=x;pos[1]=y;pos[2]=z;
    quatFromEuler(turn,.42,a*.49,a);
    stars.setTransformAt(total,pos,turn,s);
    const colors=stars.instanceColors,offset=total*3;
    if(!colors||colors[offset]!==Math.fround(c[0])||colors[offset+1]!==Math.fround(c[1])||colors[offset+2]!==Math.fround(c[2]))
      stars.setColorAt(total,c[0],c[1],c[2]);
    total++;
  }
  function reset(){
    for(const e of events)e.age=2;
    if(drum)drum.count=0;
    if(stars)stars.count=0;
    sash?.reset();
  }
  function burst({x,y,z,type,combo=0}){
    const f=events[cursor++%events.length];
    f.x=x;f.y=y;f.z=z;f.age=0;f.finale=type==='festival'||type==='won';
    f.count=f.finale?24:combo>=3?14:8;
  }
  function update(run,player,time,dt){
    const next=run?.drum;
    if(next){
      if(!drum) {
        drum=instanced(springDrum(),createStandardMaterial3D({color:0xffffff,vertexColors:true,roughness:.35,side:'double'}),1);
        drum.name='Gold star spring drum';
      }
      const {x,y,z}=next;
      pos[0]=x;pos[1]=y;pos[2]=z;
      size[0]=size[2]=1.13;size[1]=.87+.13*cos(time*9);
      if(drumX!==x||drumZ!==z){
        drumX=x;drumZ=z;
        quatFromEuler(drumTilt,Math.atan((groundHeight(x,z-1)-groundHeight(x,z+1))*.5),0,
          Math.atan((groundHeight(x+1,z)-groundHeight(x-1,z))*.5));
      }
      drum.setTransformAt(0,pos,drumTilt,size);
      drum.count=1;
    }else if(drum)drum.count=0;
    if(player?.rainbow>0&&!sash)sash=rainbowSash(scene,camera);
    sash?.update(player,time);
    if(!stars){
      if(!run?.trail.length&&!events.some(e=>e.age<1.2)&&!(player?.rebound>0||player?.rainbow>0))return;
      stars=instanced(toffeeStar(),createUnlitMaterial3D({color:0xffffff,vertexColors:true,side:'double'}),112);
      stars.name='Sugar star relay';
    }
    total=requested=0;
    if(player&&!player.down&&run?.trail.length) {
      // Follow the first lamp rather than snapping to the closest one when
      // the route doubles back. The travelling pearls lead back into frame.
      let from=player;
      for(let i=0;i<run.trail.length;i++){
        const to=run.trail[i],dx=to.x-from.x,dz=to.z-from.z;
        const d=Math.hypot(dx,dz),n=Math.min(i?4:10,Math.floor(d*1.6));
        for(let j=0;j<n;j++) {
          const u=(j+(time*3%1))/n;
          if(u*d<(i?.63:.97)||(1-u)*d<.6)continue;
          const x=from.x+u*dx,z=from.z+u*dz;
          shine(x,groundHeight(x,z)+.29+.16*sin(u*PI),z,i?.073:.138,time*4+j*.38,fireworks[2]);
        }
        from=to;
      }
    }
    if(player&&!player.down&&player.rainbow>0){
      for(let i=0;i<6;i++){
        const a=i*TAU/6+time*5, radius=1.11+.18*sin(a*2);
        shine(player.x+radius*cos(a),player.y+.82+.51*sin(a+time*4),player.z+radius*sin(a),
          .083+sin(a)*.032,a,fireworks[i]);
      }
    }
    // Mark the real centre of a newly caught lamp for a precision slam.
    // These pearls share the fixed star stream, including its frustum check.
    const ember=player?.lampAnchor;
    if(ember&&player.springFlight&&!player.down){
      for(let i=0;i<8;i++){
        const a=i*TAU/8+time*2;
        shine(ember.x+1.26*cos(a),ember.y+.18,ember.z+1.26*sin(a),.126,a,fireworks[i%2?2:3]);
      }
    }
    if(player&&!player.down&&player.rebound>0){
      for(let j=0;j<7;j++){
        const angle=j*TAU/7+time*6;
        shine(player.x+cos(angle),player.y+.22,player.z+sin(angle),.106,angle,fireworks[player.combo>=2?j%6:2]);
      }
    }
    for(const e of events){
      if(e.age>=1.2)continue;
      e.age=Math.min(1.2,e.age+dt);
      for(let j=0;j<e.count;j++){
        const t=e.age/(e.finale?1.17:.69)-.037*(j%4);
        if(t<0||t>=1)continue;
        const a=j*2.39996, radius=.45+(e.finale?4.6:2.5)*(1-(1-t)**3);
        const y=e.y+.65+(e.finale?3:1.5)*4*t*(1-t)*(1-.14*(j%5));
        shine(e.x+radius*cos(a),y,e.z+radius*sin(a),(.18+.068*(j%3))*(1-t*t),
          t*7+a,fireworks[j%6]);
      }
    }
    stars.count=total;
  }
  return {reset,burst,update};
}
