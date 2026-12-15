import { createGeometry3D, triangulateShape3D } from '@egret/engine/world3d';
import { cuts, strokes } from './cuts.mjs';

export const sides = [-1,1];
const white=0xffffff, dark=0x482a2c, brass=0xffebbd, vermilion=0xd54024;
const colors=new Map();
export function linear(color){
  if(!colors.has(color)) colors.set(color,[16,8,0].map(s=>(((color>>s)&255)/255)**2.2));
  return colors.get(color);
}
const halfPi=Math.PI/2;
const uv={
  metal:(u,v)=>[.765+.22*v,.02+.46*u],
  plain:(u,v)=>[.991+u*.004,.503+v*.004],
  wood:(u,v)=>[.01+u*.98,.76+.23*v],
  margin:(u,v)=>[.767+.217*u,.516+.217*v],
  face:(u,v)=>[.009+u*.732,.009+v*.732]
};

function oval(w,d,r,n=4) {
  const points=[];
  const a=w*.5-r,b=d*.5-r;
  for(let i=0;i<4;i++) for(let k=0;k<=n;k++) {
    const t=(i+k/n)*halfPi;
    points.push([(i===0||i===3?a:-a)+r*Math.cos(t),(i<2?b:-b)+r*Math.sin(t)]);
  }
  return points;
}

export class Joinery {
  positions=[]; indices=[]; colors=[]; uvs=[];
  point(x,y,z,tint,coords){
    const i=this.positions.length/3;
    this.positions.push(x,y,z);this.colors.push(...linear(tint));this.uvs.push(...coords);
    return i;
  }
  face(a,b,c,d,tint,finish='plain',lo=tint,span=[0,0,1,1]){
    const [x,y,w,h]=span, f=uv[finish];
    const i=this.point(...a,tint,f(x,y));
    this.point(...b,tint,f(x+w,y));
    this.point(...c,lo,f(x+w,y+h));
    this.point(...d,lo,f(x,y+h));
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // A moulding profile is read from the top down. A separate UV island
  // on each side prevents the end grain becoming a stretched stripe.
  piece(x,z,w,d,r,top,profile,surface='plain',cap=white,n=4) {
    let shape=oval(w,d,r,n), y=top;
    const center=this.point(x,y,z,cap,uv[surface](.5,.5));
    for(const [a,b] of shape) this.point(a+x,y,b+z,cap,uv[surface](.5+a/w,.5+b/d));
    for(let j=0;j<shape.length;j++) this.indices.push(center,center+1+(j+1)%shape.length,center+1+j);
    for(const [dy,out,tint,finish='plain',lo=tint] of profile) {
      const next=oval(w+2*out,d+2*out,Math.max(.008,r+out),n);
      for(let i=0;i<shape.length;i++){
        const j=(i+1)%shape.length;
        const [a,b]=shape[i], [c,e]=shape[j], [f,g]=next[j], [h,k]=next[i];
        this.face([x+a,y,z+b],[x+c,y,z+e],[x+f,top-dy,z+g],[x+h,top-dy,z+k],
          tint,finish,lo,[0,0,Math.min(1,Math.hypot(c-a,e-b)/2.65),1]);
      }
      shape=next;y=top-dy;
    }
    const end=this.point(x,y,z,dark,[.82,.58]);
    for(const [a,b] of shape) this.point(a+x,y,b+z,dark,[.81,.57]);
    for(let j=0;j<shape.length;j++) this.indices.push(end,end+1+j,end+1+(j+1)%shape.length);
  }
  // Circular boss, with an annular recess and a faceted domed nail.
  stud(x,y,z,r,front=false) {
    const start=this.positions.length/3;
    const rings=[[1,0,0x855434],[.94,.11,0xffe5a5],[.67,.16,0xffd568],[.59,.12,0x825532],[.46,.33,brass],[.22,.42,white]];
    const count=12;
    for(let k=0;k<rings.length;k++){
      const [rad,h,tint]=rings[k];
      for(let i=0;i<count;i++) {
        const angle=i*Math.PI*2/count, a=r*rad*Math.cos(angle), b=r*rad*Math.sin(angle);
        const p=front ? [x+a,y-b,z+r*h] : [x+a,y+r*h,z+b];
        const j=this.point(...p,tint,uv.metal((1+Math.sin(angle))/2,(1+Math.cos(angle))/2));
        const next=i+1===count ? j+1-count : j+1;
        if(k) this.indices.push(j-count,j,next,next,j-count+1-(i+1===count?count:0),j-count);
        if(k===rings.length-1 && i>0 && i+1<count) this.indices.push(start+k*count,next,j);
      }
    }
  }
  make(){return createGeometry3D(this);}
}

function key(b,color,chapter,kind,tray){
  // The plate, a projecting shoulder, brass bead, wet end grain and a
  // narrow undercut. Holes between the springs reveal the lower chase.
  const paper=kind==='bridge'||kind==='wind', stone=kind==='mountain';
  const top=kind==='wind'?0xcbf4ff:paper?0xfffafa:stone?0xd2efeb:white;
  if(!tray)b.piece(0,0,3.46,4.42,.14,-.012,[
    [.028,.016,0xffefcd], [.059,.041,0xc09768], [.082,.055,0xf7dcaa]
  ],'face',top);
  if(paper){
    b.piece(0,0,3.92,4.94,.114,-.085,[
      [.023,.02,0xffeed1], [.053,.029,0xeaa85c], [.086,0,0xffebc1], [.14,-.018,0xe8b78c]
    ],'plain',color,2);
    for(const s of sides)for(let j=0;j<7;j++){
      const u=-2.47+j*4.94/7,v=u+2.47/7,w=u+4.94/7;
      for(const [a,h,k,l] of [[u,-.219,v,-.38],[v,-.38,w,-.219]]){
        b.face([s*1.96,-.19,a],[s*1.96,-.19,k],[s*1.88,l,k],[s*1.88,h,a],0xfff1c2,'plain',0xb07248);
      }
    }
    return;
  }
  const rim=chapter===2?0x9cdada:color;
  const pattern=stone?'plain':'wood';
  b.piece(0,0,3.77,4.77,.169,-.066,[
    [.024,.079,0xffefb3,'metal'], [.067,.11,white,pattern],
    [.135,.114,white,pattern], [.168,.097,0xffebac,'metal'],
    [.485,.085,stone?0x9dbbbb:white,pattern,stone?0x637f85:0xc8b8b5],
    [.528,.04,0x936343,'plain'], [.55,.003,0xffcd67,'metal'], [.615,-.062,dark]
  ],pattern,tray?0x553a32:stone?0x889b96:0xddb69e);
  b.piece(0,0,3.49,4.46,.131,-.62,[
    [.22,0,0x503734,'plain',0x261422], [.256,.095,0x97744c,'metal'],
    [.306,.146,rim], [.458,.12,rim,'plain',0x703839], [.52,.048,dark],
    [.57,-.059,0xc69f67,'metal']
  ],'plain',dark,2);
  for(const s of sides){
    for(const m of sides){
      if(!tray){
        const x=s*1.669, z=m*2.16;
        b.piece(x,z,.345,.398,.032,-.005,[
          [.024,.024,brass,'metal'],[.095,.026,0xc98d4d,'metal']
        ],'metal',white,2);
        b.stud(x,.001,z,.116);
      }
      const strap=s*1.54;
      b.piece(strap,m*2.424,.316,.181,.034,-.176,[
        [.032,.006,brass,'metal'], [.394,.005,0xfff5cb,'metal'], [.425,-.009,0xc39a60,'metal']
      ],'metal',white,1);
      b.stud(strap,-.39,m*2.513,.084,true);
      b.piece(s*1.44,m*2.175,.27,.27,.127,-.652,[
        [.06,0,brass,'metal'],[.139,-.048,0x9b6237], [.241,.02,brass,'metal']
      ],'metal',white,1);
    }
    // Cut notches point to the departure edge. No UI arrows over the runner.
    if(!tray)for(const m of sides){
      const x=s*1.10,z=m*1.615;
      b.face([x-.11,-.006,z+.13],[x,-.006,z+.04],[x,-.006,z-.065],[x-.11,-.006,z+.025],color);
      b.face([x,-.006,z+.04],[x+.11,-.006,z+.13],[x+.11,-.006,z+.025],[x,-.006,z-.065],color);
    }
  }
  // Gilt label holder on the near edge hides the mortise in the chase.
  b.piece(0,2.485,.942,.084,.028,-.253,[
    [.036,.012,brass,'metal'],[.298,.012,rim], [.346,.003,brass,'metal']
  ],'metal',brass,1);
  for(const s of sides)b.stud(s*.38,-.42,2.543,.05,true);
  b.face([-.18,-.454,2.547],[0,-.338,2.547],[.18,-.454,2.547],[0,-.511,2.547],brass,'metal');
}

function truss(b,kind) {
  if (kind==='start'||kind==='checkpoint'||kind==='finish') {
    for(let j=0;j<3;j++)b.piece(0,0,3.73-j*.59,4.66-j*.61,.14,-1.18-j*.30,[
      [.06,.10,0xc3945d,'metal'],[.12,.10,0x406666],[.22,0,0x23505b],[.31,-.09,0x472120,'wood']
    ],'plain',0x386063,2);
  }
  if(kind==='lift'||kind==='turn'){
    for(const side of sides){
      b.piece(side*1.952,0,.17,2.69,.065,-.208,[
        [.047,.021,brass,'metal'], [.51,.02,0x2f807d,'plain',0x194553],[.58,.007,brass,'metal']
      ],'metal',brass,2);
      for(let i=-2;i<=2;i++) b.piece(side*1.958,i*.521,.218,.105,.033,-.19,[
        [.61,0,brass,'metal']
      ],'metal',white,1);
    }
  }
}

export function platform(kind,chapter,tray=false){
  const b=new Joinery();
  const palette={start:0x1e5256,type:vermilion,checkpoint:0xc13623,finish:0xde3924,
    mountain:0x3d7168,wind:0x188492,bridge:0xe6ae65,lift:0x307880,turn:0x2e746c,gift:0xc93823};
  key(b,palette[kind]??vermilion,chapter,kind,tray);
  if(tray)for(const s of sides){
    b.piece(1.941*s,0,.067,4.78,.026,.173,[
      [.028,.01,0xffdaa8,'metal'],[.06,.014,0x82412c],
      [.115,.018,0xefbb83,'wood'],[.19,.02,0x9b4f32,'wood'],
      [.224,.02,0xc09452,'metal'],[.29,.014,0x7a4b34]
    ],'wood',0xffddba,2);
    for(const m of sides) {
      b.piece(1.94*s,2.264*m,.088,.22,.018,.181,[
        [.022,.01,0xffea9f,'metal'],[.233,.014,0xbc9451,'metal']
      ],'metal',0xffe3a6,2);
      b.stud(1.94*s,.183,2.267*m,.043);
    }
  }
  truss(b,kind);
  return b.make();
}

// A raised silhouette for each brush stroke. The face and the vertical relief
// have separate vertices so the glyph stays dark as the sun crosses the deck.
export function typeface(glyph) {
  const b=new Joinery();
  for(const stroke of cuts[glyph] ?? cuts.印) {
    const outline=[];
    for(const edge of strokes(stroke,1.10)){
      let p=edge[0];outline.push(p);
      for(let i=1;i<edge.length-1;i++){
        const q=edge[i],r=edge[i+1],end=[q[0]*.7+r[0]*.3,q[1]*.7+r[1]*.3];
        for(let k=1;k<=4;k++){
          const t=k/4,s=1-t;
          outline.push([p[0]*s*s+q[0]*2*s*t+end[0]*t*t,p[1]*s*s+q[1]*2*s*t+end[1]*t*t]);
        }
        p=end;
      }
      outline.push(edge.at(-1));
    }
    const {vertices,indices}=triangulateShape3D(outline);
    const start=b.positions.length/3;
    for(const [x,z] of vertices)b.point(x/100-.5,.024,z/100-.5,white,[x*.01,z*.01]);
    for(let i=0;i<indices.length;i+=3)b.indices.push(start+indices[i],start+indices[i+2],start+indices[i+1]);
    for(let k=0;k<vertices.length;k++){
      const [x,z]=vertices[k], [u,v]=vertices[(k+1)%vertices.length];
      b.face([x/100-.5,.024,z/100-.5],[u/100-.5,.024,v/100-.5],
        [u/100-.5,-.013,v/100-.5],[x/100-.5,-.013,z/100-.5],0xceb295,'plain',0x734e41);
    }
  }
  return b.make();
}

// Gilded wing-shaped sorts hover above inkstones. A dark centre keeps
// thin, raised strokes legible in both the morning mist and lantern light.
export function wingCase(){
  const b=new Joinery();
  b.piece(0,0,.89,.89,.27,-.012,[
    [.026,.047,0xffedaf],[.069,.073,0xf3a527],[.128,.057,0xaf5418]
  ],'plain',0xffc14c,5);
  b.piece(0,0,.84,.84,.24,0,[[.012,.006,0xffdf77]],'plain',0x16313a,5);
  for(const dir of sides){
    for(let i=0;i<3;i++){
      const z=i*.14-.1,len=1.05-.14*i;
      b.face([dir*.43,-.04,z],[dir*len,-.04,z-.25],[dir*(len-.14),-.04,z-.06],
        [dir*.43,-.04,z+.10],0xfff2bf,'plain',0xfa9c24);
    }
    b.stud(0,-.016,dir*.46,.065);
  }
  return b.make();
}

export function sealCase(){
  const b=new Joinery();
  b.piece(0,0,.69,.69,.053,0,[
    [.026,.03,brass,'metal'],[.055,.041,white,'metal'],[.14,.042,vermilion],
    [.174,.034,brass,'metal'],[.206,.005,0xbb813a]
  ],'plain',vermilion);
  b.piece(0,0,.574,.574,.024,.005,[[.012,.008,brass,'metal']],'plain',0xd6371a);
  for(const s of sides)for(const t of sides)b.stud(s*.312,0,t*.31,.024);
  return b.make();
}

export function markPlane() {
  return createGeometry3D({positions:[-1,0,1,1,0,1,1,0,-1,-1,0,-1],uvs:[0,0,1,0,1,1,0,1],indices:[0,1,2,0,2,3]});
}

// A sheet folds about its X edges. The total length of the faces is
// invariant as the opening wave propagates away from the player.
export function folio(){
  const b=new Joinery(), a=.5;
  b.face([-1.90,0,a],[1.90,0,a],[1.90,0,-a],[-1.90,0,-a],0xf7e2b7,'plain',0xfff8df);
  for(const side of sides) {
    const x=side*1.935;
    b.face([x-.045,0,a],[x+.045,0,a],[x+.045,0,-a],[x-.045,0,-a],brass,'metal');
    b.face([x+side*.04,0,a],[x+side*.04,0,-a],[x+side*.04,-.03,-a],[x+side*.04,-.03,a],0xa14930);
  }
  return b.make();
}

export function shard() {
  const b=new Joinery();
  b.face([-.94,0,1],[0,.22,.89],[0,.22,-1],[-1,0,-.73],white);
  b.face([0,.22,.89],[.96,-.05,.65],[.84,0,-.92],[0,.22,-1],0xffd67f);
  return b.make();
}

export function trailEdge() {
  const b=new Joinery();
  for(const s of sides){
    const l=s*.526;
    b.face([l-.295,-.013,0],[l+.295,-.013,0],[l+.295,.013,0],[l-.295,.013,0],white);
    const x=s*.229;
    b.face([x,0,0],[x+s*.041,.021,0],[x+s*.041,.064,0],[x,-.034,0],white);
  }
  return b.make();
}

// Vermilion ferry hull and pairs of low lanterns. Both sit entirely under
// the running surface, so they cannot read as extra solid landings.
export function boat() {
  const b=new Joinery();
  b.piece(0,0,4.26,5.13,.47,-.71,[
    [.06,.034,0xffb756,'metal'],[.16,.041,0x972b2b],[.41,-.04,0xad372a],
    [.55,-.162,0xe28c4d,'metal'],[.92,-.46,0x983c31,'wood'],[1.05,-.62,0x492139]
  ],'plain',0x741e2a,4);
  for(const s of sides)for(const m of sides){
    const x=s*2.09,z=m*1.61;
    b.piece(x,z,.348,.348,.167,-.187,[
      [.05,.027,brass,'metal'], [.115,.007,0xb94428],
      [.2,.048,0xffac4d],[.34,.054,0xfff2aa],[.443,.009,0xff7436],
      [.478,-.037,0xb0271b],[.535,-.046,brass,'metal']
    ],'metal',white,3);
    b.stud(x,-.181,z,.069);
    b.piece(x,z,.078,.078,.022,-1.191,[
      [.275,0,0xd9572c], [.31,.04,0xffcb75], [.416,.052,0xd94429]
    ],'metal',brass,1);
  }
  return b.make();
}

export function escapement() {
  const b=new Joinery();
  // The open centre is hidden by the body. The outer teeth sweep around
  // the exposed lower rim independently of the tile's angle.
  const n=36;
  for(let i=0;i<n;i++){
    const point=(angle,y,r)=>[Math.cos(angle)*r,y,Math.sin(angle)*r];
    const a=i*2*Math.PI/n,k=(i+1)*2*Math.PI/n;
    for (const [y,h,r,out,color,mat] of [
      [0,.05,1.64,2.34,0x5a9393,'plain'],[.05,.09,2.34,2.39,brass,'metal'],
      [.09,.25,2.39,2.39,0x9a6736,'metal'],[.25,.31,2.39,2.31,brass,'metal'],
      [.31,.4,2.31,1.77,0x23434f,'plain']
    ]) b.face(point(a,-y,r),point(k,-y,r),point(k,-h,out),point(a,-h,out),color,mat);
    if(i%2===0) {
      const u=a+.038,v=k-.038;
      for (const [y,h,r,out] of [[.089,.089,2.38,2.55],[.089,.255,2.55,2.55],[.255,.255,2.55,2.38]]){
        b.face(point(u,-y,r),point(v,-y,r),point(v,-h,out),point(u,-h,out),brass,'metal');
      }
      for(const t of [u,v])b.face(point(t,-.089,2.38),point(t,-.089,2.55),point(t,-.255,2.55),point(t,-.255,2.38),0x925632,'metal');
    }
  }
  return b.make();
}
