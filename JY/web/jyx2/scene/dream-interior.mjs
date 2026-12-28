import { createCustomShader3D } from '@egret/engine/world3d';
import { createDetailBatch, releaseBatch, wallFrame } from './dream-craft.mjs';
import { innTables } from './dream-inn-seats.mjs';

const ink=0x202c32, celadon=0x79bfac, copper=0xb37939, gold=0xeac078;
const rice=0xffe8b9, cinnabar=0xba3321, oak=0x6a3322, umber=0x39221c;

// Thin tapered marks on the desk and the cloth sign share the same pen.
function pen(b, point, color) {
  return (x,y,u,v,w,t=w) => {
    const length = Math.hypot(u-x,v-y);
    const a = (v-y)/length, c = (x-u)/length;
    b.face(color, point(x-w*a,y-w*c),point(x+w*a,y+w*c),
      point(u+t*a,v+t*c),point(u-t*a,v-t*c));
  };
}

function lamp(b,x,y,z) {
  b.turn(x,y,z,9,[[0,.18,umber],[.062,.15,copper],[.097,.06,oak],[.28,.049,copper],
    [.314,.157,0x8d5127],[.349,.167,gold],[.35,0,0x784125]]);
  b.turn(x,y+.35,z,7,[[0,.034,0xff6f1f],[.074,.054,0xffe097],[.194,0,0xffb034]]);
}

function desk(b) {
  // An unfinished ink landscape, with the scroll ends still wrapped around
  // their dowels. The existing vase and tea service occupy the near side.
  const x=18.28, z=22.065, y=1.128;
  b.board(x,y,z,1.23,.009,.58,0x507570,ink);
  b.board(x,y+.012,z,1.03,0,.498,0xdac394);
  for (const side of [-1,1]) {
    const u=x+side*.601;
    const round=(a,v) => [u+Math.sin(a)*.061,y+.058+Math.cos(a)*.06,z+v];
    for (let i=0;i<6;i++) {
      const a=i*.76-2.28, e=a+.76;
      b.face(i%3 ? rice : 0xe1b672,round(a,-.285),round(a,.285),round(e,.285),round(e,-.285));
    }
    b.board(u,y+.041,z,.041,.043,.696,umber);
    for(const sign of [-1,1]) b.board(u,y+.035,z+sign*.336,.061,.053,.043,copper);
  }
  for (let i=0;i<3;i++) {
    const brush=pen(b,(u,v)=>[x+u,y+.015+.002*i,z+v],[0x7d9787,0x536c63,ink][i]);
    for(let j=0;j<8;j++) {
      const s=(j*.077)-.439, v=.066*i-.059;
      brush(s,v,s+.087,v-.097*Math.sin(i*2+j)**2,.024,.006);
    }
  }
  for (let i=0;i<3;i++) for (let j=0;j<4-i;j++) {
    b.board(x+.407-i*.06,y+.019,z-.14+j*.058,.025,0,.036,ink);
  }
  b.board(x+.40,y+.020,z+.126,.065,0,.062,cinnabar);
  b.turn(x+.609,y,z+.55,9,[[0,.125,ink],[.056,.128,0x627274],[.068,.097,0x20323b],[.059,0,0x101416]]);
  b.board(x+.495,y,z+.672,.079,.09,.082,cinnabar);
  b.board(x+.495,y+.09,z+.672,.071,.033,.071,gold);
  const brush = pen(b,(u,v)=>[x+u,y+.086,z+v],copper);
  brush(.575,.531,.257,.349,.016,.014);
  pen(b,(u,v)=>[x+u,y+.086,z+v],ink)(.257,.349,.177,.297,.029,.001);
  // Brush pot and splayed bamboo handles on the writing cabinet.
  b.turn(22.32,.984,17.68,8,[[0,.128,umber],[.29,.12,copper],[.307,.124,gold],[.303,0,umber]]);
  for(let i=0;i<6;i++) {
    const u=22.32+.06*(i-2.5), v=17.66+.104*Math.cos(i*2.3), h=1.54+.037*(i%3);
    b.face(i%2 ? oak : copper,[22.28,1.17,17.68],[22.36,1.17,17.68],[u+.016,h,v],[u-.016,h,v],gold);
    b.triangle(0xecd7af,[u-.034,h,v],[u+.034,h,v],[u+.017,h+.099,v],ink);
  }
  lamp(b,22.87,.984,17.69);
}

function bamboo(b) {
  const x=15.80, z=17.69;
  b.turn(x,.984,z,10,[[0,.128,ink],[.026,.136,celadon],[.116,.209,0x245d63],
    [.216,.22,0x3e948c],[.266,.231,gold],[.263,0,0x34261d]]);
  for (let i=0;i<6;i++) {
    const angle=i*2.4;
    const node = (t,w=0) => [x+.536*t*Math.sin(angle)+w,1.238+t*(.62+.088*i),z+.424*t*Math.cos(angle)];
    b.face(0x365039,node(0,-.018),node(0,.018),node(1,.008),node(1,-.008),0xc4b869);
    for (const pos of [.51,.76,.98]) for (let j=0;j<4;j++) {
      const a=angle+j*1.72+pos, u=.33*Math.cos(a), v=.31*Math.sin(a);
      const [px,h,pz]=node(pos), lift=.19+.09*Math.cos(3*i+j);
      const left=[px+.47*u-.13*v,h+lift,pz+.47*v+.13*u];
      const tip=[px+u,h+lift*.49,pz+v];
      b.triangle(0x235648,[px,h,pz],left,tip,0xb5c765);
      b.triangle(0x1f4d3d,[px,h,pz],[px+.45*u+.12*v,h+lift*.76,pz+.45*v-.12*u],tip,0x739747);
    }
  }
}

function supper(b,table,index,river) {
  const {x,z}=table, y=river ? .806 : table.top;
  // Bamboo steamer, buns and two contrasting side dishes on each table.
  const u=x-.278,v=z-.391;
  b.turn(u,y,v,10,[[0,.209,oak],[.029,.21,gold],[.15,.211,0xb86831],
    [.177,.218,gold],[.18,.182,0xac6129],[.119,0,0xae8549]]);
  for (let i=0;i<3;i++) {
    const a=i*2.094+index;
    b.turn(u+.094*Math.cos(a),y+.129,v+.093*Math.sin(a),7,
      [[0,.078,0xd09043],[.066,.086,0xe3c696],[.107,0,0xffe6bc]]);
  }
  const dishes = [[cinnabar,0xfa943c],[0x416430,0xc6d75a],[0x843021,0xf79451]];
  for (const sign of [-1,1]) {
    const px=x+.354*sign, pz=z-.361*sign;
    b.turn(px,y,pz,10,[[0,.104,0x194c55],[.075,.188,0xe3e5cd],[.089,.162,celadon],[.061,0,rice]]);
    const [base,tip]=dishes[(index+(sign>0?1:0))%3];
    for(let i=0;i<9;i++) {
      const a=i*2.4;
      const point=(r,h,s)=>[px+r*Math.cos(a)-s*Math.sin(a),y+h,pz+r*Math.sin(a)+s*Math.cos(a)];
      b.triangle(base,point(.14,.071,-.062),point(.14,.085,.067),point(-.032,.138+.019*Math.cos(i*4),0),tip);
      if(i%2) b.triangle(0x35481b,point(.101,.14,-.033),point(.09,.136,.027),point(.031,.167,0),0xb1ce4f);
    }
  }
  b.board(x+.196,y,z+.394,.06,.033,.132,celadon);
  for(const off of [-.026,.026]) {
    b.board(x+.214,y+.037,z+.394+off,.54,.019,.018,0x943a21);
    b.board(x+.439,y+.056,z+.394+off,.084,0,.018,gold);
  }
}

function wine(b,x,y,z,scale=1) {
  const rings=[[0,.146,0x28151a],[.122,.211,0x462627],[.255,.185,0x8c4c32],
    [.321,.106,0x422322],[.339,.118,gold],[.36,.149,cinnabar],[.405,.086,0xed5030],[.41,0,cinnabar]];
  b.turn(x,y,z,10,rings.map(([h,r,c])=>[h*scale,r*scale,c]));
  const point=(u,h,d)=>[x+(.891*u+.454*d)*scale,y+h*scale,z+(.891*d-.454*u)*scale];
  const lower=point(0,.054,.198), upper=point(0,.285,.189), middle=point(0,.167,.214);
  for (const side of [-1,1]) {
    const corner=point(.11*side,.167,.177);
    b.triangle(cinnabar,lower,corner,middle,0xffad4e);
    b.triangle(cinnabar,upper,corner,middle,0xffad4e);
  }
  b.face(umber,point(-.018,.128,.22),point(.018,.128,.22),point(.018,.211,.219),point(-.018,.211,.219));
}

const wineRail = [25.10,2.163,15.65];
function wineSign(b) {
  const [x,top,z] = wineRail;
  const wall=wallFrame(b,x,0,z);
  wall.beam(0,top-.011,0,1.162,.075,.072,oak);
  wall.panel(0,top-1.23,.01,.96,1.23,0x8d2419,0xda502c);
  for(const s of [-1,1]) {
    wall.panel(s*.422,1.009,.017,.021,1.093,gold);
    wall.panel(0,1.527+s*.53,.017,.858,.023,gold);
  }
  // 酒, brushed by hand on the trade flag.
  const mark=pen(b,(s,h)=>wall.at(s,1.54+h,.024),rice);
  mark(-.364,.36,-.251,.244,.014,.058);
  mark(-.376,.138,-.279,.058,.011,.052);
  mark(-.216,.017,-.344,-.294,.012,.06);
  mark(-.19,.304,.357,.346,.022,.05);
  mark(-.126,.185,-.137,-.344,.046,.031);
  mark(-.141,.146,.281,.186,.013,.036);
  mark(.282,.218,.283,-.381,.052,.036);
  mark(.017,.31,-.002,.079,.036,.024);
  mark(-.002,.079,-.092,-.04,.026,.006);
  mark(.136,.301,.122,.021,.035,.021);
  mark(.122,.021,.246,.021,.019,.031);
  mark(-.116,-.127,.268,-.093,.022,.027);
  mark(-.118,-.302,.261,-.261,.025,.039);
  for(let i=0;i<11;i++) wall.panel(i*.082-.41,.84+.022*Math.sin(i),.011,.037,.13,copper);
}

// The river shop's front row occupies the original cabinet footprints.
// Leave the back shelves facing the till and fit a low serving counter.
function counter(b) {
  const front=wallFrame(b,26,0,18.524);
  b.board(26,0,18.13,4.358,.902,.784,oak,umber);
  b.board(26,.887,18.13,4.461,.092,.87,0x652b1b,umber);
  for(let i=0;i<4;i++) {
    const z=17.808+i*.214;
    b.board(26,.979,z,4.454,.014,.211,[0x904930,0x8b4326,0x8f4c30,0x9e502b][i],umber);
    for(let j=0;j<4;j++) {
      const a=23.813+.52*((3*i+2*j)%7), v=z+.064*Math.cos(i+1.81*j);
      b.triangle(0x713924,[a,.995,v-.009],[a,.995,v+.009],[a+.93,.995,v+.016],0x9a5637);
    }
  }
  front.beam(0,.859,.036,4.379,.038,.044,gold);
  front.beam(0,.132,.008,4.381,.081,.046,copper);
  for(let i=0;i<4;i++) {
    const pos=i*1.052-1.577;
    front.panel(pos,.264,.011,.976,.51,0x24484d,0x435956);
    for(const sign of [-1,1]) front.panel(pos+sign*.373,.295,.013,.023,.445,copper);
    front.panel(pos,.411,.018,.106,.173,gold);
    front.panel(pos,.467,.02,.146,.039,oak);
  }
  lamp(b,24.52,.993,18.16);
  b.board(25.21,.993,18.193,.804,.025,.411,ink);
  b.board(25.21,1.018,18.193,.745,.008,.384,rice);
  b.board(25.21,1.026,18.193,.023,.003,.384,copper);
  for (let i=0;i<8;i++) b.board(24.91+i*.086,1.032,18.186,.018,0,.284-(i%3)*.043,ink);
  for(const [u,v,s] of [[26.32,17.96,1.05],[26.9,18.14,1.27],[27.53,18.109,.95],[26.08,18.30,.72]])
    wine(b,u,.993,v,s);
  wineSign(b);
  // A lacquered tray of red-capped jars within the keeper's reach.
  b.board(26.62,.714,16.01,3.71,.108,.733,oak,umber);
  b.board(26.62,.051,16.01,3.601,.669,.658,oak,umber);
  for(const x of [24.87,25.774,26.68,27.58,28.36])
    b.board(x,.052,16.367,.063,.658,.061,copper,umber);
  for(let i=0;i<6;i++) wine(b,25.13+.589*i,.822,16.01,.961+(i%2)*.34);
}

// The painted strokes, edging and cloth share one shear about the rail.
// Keep the pole and the jars in the same draw, outside the cloth's depth
// interval. Swing out from the brickwork, stopping short of the jars.
function wineDraft() {
  return createCustomShader3D({key:'river-wine-sign', uniforms:wineRail,
    glslVertex:`vec3 customVertex(vec3 p, vec3 local, vec3 n, vec2 uv, vec4 color) {
      vec3 offset = local - uCustom[0].xyz;
      if (offset.z < .009 || offset.z > .025 || abs(offset.x) > .481 || offset.y >= 0.) return p;
      float drop = -offset.y;
      vec2 tilt = vec2(uCustom[0].w,uCustom[1].x);
      p.xz += drop*tilt;
      p.y += .5*drop*dot(tilt,tilt);
      return p;
    }`});
}

export function createInterior(scene, sceneId, environment) {
  if (![70,61,1].includes(sceneId)) return;
  const b = createDetailBatch();
  const river = sceneId === 1;
  if (sceneId === 70) {
    bamboo(b);
    desk(b);
  } else {
    innTables.forEach((table,index)=>supper(b,table,index,river));
    if (river) counter(b);
    else {
      wine(b,23.68,.94,17.69);
      wine(b,23.64,.94,17.24,.8);
    }
  }
  const replaced = [];
  const mesh = b.finish(sceneId === 70 ? 'Brush and ink' : river ? 'River wine shop' : 'Steamed supper');
  const draft = river ? wineDraft() : undefined;
  if (draft) mesh.material.shader = draft;
  function update(ms,still) {
    if (!draft) return;
    const t = still ? 0 : ms*.001;
    draft.uniforms[3] = .061*Math.sin(t*1.47)+.022*Math.sin(t*2.81);
    draft.uniforms[4] = .015*(1-Math.cos(t*1.17));
  }
  function dispose() {
    for (const node of replaced) node.visible = true;
    replaced.length = 0;
    releaseBatch(mesh);
  }
  try {
    if (river) environment.traverse(node=>{
      if (!node.name?.startsWith('Sark_8') || !node.visible) return;
      const [x,,z] = node.position;
      if (Math.abs(z-18.13)<.02 && x>24.3 && x<27.7) {
        node.visible = false;
        replaced.push(node);
      }
    });
    scene.addChild(mesh);
  } catch (error) {
    dispose();
    throw error;
  }
  return { dispose, update };
}
