import { Texture3D } from '@egret/engine/world3d';
import { mix, mul, smooth, tau, tint, curve } from './surface.mjs';

const cheek = 0xf7ddaf, shade=0x193455, blue=0x2e7291, night=0x101731;
const skull=[
  [.822,.002,.006,-.061], [.837,.124,.126,-.048], [.868,.218,.191,-.034],
  [.916,.298,.226,-.017], [.975,.346,.246,-.01], [1.041,.355,.262,-.009],
  [1.118,.338,.268,-.005], [1.203,.313,.251,.004], [1.274,.266,.219,.014],
  [1.321,.186,.159,.018], [1.348,.093,.095,.018], [1.356,.001,.003,.017],
];
const gauss=(x,w)=>Math.exp(-((x/w)**2));
function sculpt([y,w,d,z],angle) {
  const x=w*Math.sin(angle), c=Math.cos(angle), r=Math.abs(x);
  // A continuous muzzle, chin, malar pads and eye sockets in the same skin.
  const relief=.068*gauss(r-.037,.09)*gauss(y-.964,.078)
    +.037*gauss(r,.058)*gauss(y-1.014,.075)+.016*gauss(r-.19,.1)*gauss(y-.982,.064)
    -.012*gauss(r-.137,.073)*gauss(y-1.078,.059);
  return [x,y,z-c*d-relief*smooth(0,.65,c)];
}
function faceZ(x,y) {
  let a=0,b=1;
  for(let i=0;i<13;i++) {
    const m=(a+b)*.5;
    if(curve(skull,m)[0]<y) a=m;
    else b=m;
  }
  const row=curve(skull,(a+b)*.5);
  return sculpt(row,Math.asin(Math.min(.999,Math.abs(x)/row[1])))[2];
}

// UV paint follows the ring parameterization of the skull. Fibres point out
// from the bridge of the nose and turn upward around the cheekbone.
export function coatMap() {
  const width=768,height=320,data=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++) {
    const [y,w]=curve(skull,(j+.5)/height);
    for(let i=0;i<width;i++) {
      const a=Math.abs(((i+.5)/width-.5)*tau), r=Math.abs(w*Math.sin(a));
      const line=y*260+7*Math.sin(3*a+9*y)+4*Math.cos(5*a-y*6);
      const fibre=Math.cos(line*1.7)+Math.sin(line*3.7-a*27)+.65*Math.sin(line*6.7-a*53);
      const cap=smooth(1.32,.91,y)*.85+.11*gauss(a,.7);
      let red=mix(20,62,cap), green=mix(43,132,cap), blue=mix(72,144,cap);
      // Paired, tapered brush strokes, wrapping onto the nape.
      for(const k of [.94,1.33,1.79,2.4,2.82]) {
        const at=k+.16*Math.cos((y-.948)*9);
        const stripe=gauss(a-at,.077)*gauss(y-1.204,.103);
        red-=stripe*15; green-=stripe*33; blue-=stripe*24;
      }
      if(a>1.64) {
        // Layered blue guard hairs and a scalloped cream ruff at the nape.
        const back=smooth(1.64,2.37,a), arc=Math.PI-a;
        const lay=y+.054*arc*arc-.006*fibre;
        const hair=Math.cos(arc*112+lay*15+4*Math.sin(10*lay+arc*3));
        const glaze=back*(gauss(lay-1.095,.069)*(.64+.15*hair)+.59*gauss(lay-1.294,.037));
        const rim=back*smooth(.99,.966,lay+.025*Math.cos(arc*7)+hair*.005);
        // Paired guard hairs fall in scallops on either side of the part.
        const lock=arc+.075*Math.sin((y-1.18)*13)+.01*fibre;
        const strands=gauss(lock-.18,.041)+gauss(lock-.58,.055)+gauss(lock-.99,.062);
        const sheen=back*gauss(y-1.19,.09)*strands*(.92+.08*hair);
        red=mix(red+glaze*15+sheen*23,244,rim);
        green=mix(green+glaze*41+sheen*52,211,rim);
        blue=mix(blue+glaze*36+sheen*42,161,rim);
      }
      const under=1.032+.11*gauss(r,.092)+.041*gauss(a-1.13,.39)-.143*smooth(1.1,1.98,a)-.18*smooth(1.8,2.38,a);
      const mask=smooth(-.006,.006,under-y+fibre*.0021);
      const blush=gauss(a-.693,.215)*gauss(y-.993,.032);
      const roll=smooth(1.041,.84,y)*.88+.36*smooth(.65,1.9,a);
      red=mix(red,255-roll*29,mask);
      green=mix(green,241-roll*48-blush*85,mask);
      blue=mix(blue,201-roll*52-blush*68,mask);
      // Ink drop plus a short gold pinprick on the brow.
      const u=(y-1.13)/.115;
      const drop=smooth(.0025,-.0025,r-.046*Math.sqrt(Math.max(0,1-(u*2-1)**2))*(1-.82*u))*(a<.35&&u>=0&&u<=1);
      red=mix(red,12,drop); green=mix(green,30,drop); blue=mix(blue,57,drop);
      if(drop){
        const glint=smooth(1.13,.73,Math.abs(u-.322)*5.8+r/.012);
        red=mix(red,255,glint);green=mix(green,198,glint);blue=mix(blue,76,glint);
      }
      const noise=fibre*.87+((Math.imul(i+width*j,2654435761)>>>28)-7.5)*.63;
      const offset=(j*width+i)*4;
      data[offset]=Math.max(0,Math.min(255,red+noise));
      data[offset+1]=Math.min(255,green+noise);
      data[offset+2]=Math.min(255,blue+noise);
      data[offset+3]=255;
    }
  }
  return new Texture3D({width,height,data},{name:'ink-wash',wrapT:'clamp'});
}

function eye(s,b,gloss,fur) {
  const x0=s*.134, y0=1.069;
  // Irises are rounded caps. The limbal ring and upper lashes follow the
  // skin under the eye, so they still meet the face when viewed in profile.
  const point=(x,y,h)=>[x,y,faceZ(x,y)-h];
  const rings=[
    [.002,0x101427], [.32,0x14162a], [.56,0x0a1425], [.58,0x5f2f20],
    [.71,0xb86f26], [.79,0xffbd42], [.826,0x45222a], [.858,0x151d29],
    [.88,0xffe8c6], [.925,0xffebc9], [.95,0x282036], [1.008,night], [1.03,shade],
  ];
  gloss.patch(40,rings.length-1,(u,t,i,j)=>{
    const [r,col]=rings[j], a=tau*u, c=Math.cos(a), q=Math.sin(a);
    const dx=.077*q*r, dy=.081*c*r;
    const x=x0+dx-s*.007*(1-r), y=y0+dy+.07*s*dx;
    const height=.006+.044*(1-r*r)+smooth(.954,1,r)*.002*(1+c);
    const pigment=r>.56&&r<.83 ? tint(col,0x301020,.975*smooth(-.45,.71,c)+.05*Math.sin(a*17)) : col;
    return [point(x,y,height),pigment,b];
  });
  for(const [dx,dy,w,h] of [[-.023,.029,.014,.016],[.023,.012,.006,.007],[-.004,-.052,.007,.003]]) {
    gloss.patch(12,2,(u,t)=>{
      const a=u*tau,x=x0+dx+Math.sin(a)*w*(t+.001),y=y0+dy+Math.cos(a)*h*(t+.001);
      const r2=((x-x0+s*.005)/.077)**2+((y-y0)/.081)**2;
      return [point(x,y,.055-.043*r2),0xfffdf2,b];
    });
  }
  const edge=[[.057,1.078,.001],[.077,1.127,.007],[.142,1.15,.011],[.205,1.125,.009],[.232,1.124,.0001]];
  fur.sweep(b,edge.map(([x,y,w])=>[s*x,y,faceZ(x,y)-.009,w]),night,8,18,[0,0,1]);
}

function ear(s,b,fur,metal) {
  const rows=[
    [s*.201,1.174,.018,.118,.078],[s*.213,1.244,.024,.13,.088],
    [s*.246,1.334,.029,.105,.077],[s*.283,1.418,.037,.075,.055],
    [s*.318,1.501,.049,.039,.03],[s*.333,1.538,.056,.016,.014],[s*.338,1.545,.057,.001,.001],
  ];
  fur.loft(b,rows,(a,t)=>{
    const front=Math.cos(a);
    const opening=smooth(.71,.795,front)*smooth(.13,.24,t)*smooth(.75,.68,t);
    const spot=smooth(-.36,-.86,front)*smooth(.37,.54,t)*smooth(.73,.56,t);
    const rim=tint(tint(blue,night,smooth(.18,.81,t)),0xffdfac,spot*.95);
    const light=tint(rim,cheek,smooth(.54,.715,front)*smooth(.12,.18,t)*smooth(.81,.675,t));
    return tint(light,tint(0xe59079,0x5d1f40,smooth(.21,.67,t)),opening);
  },32,23,(p,a,t)=>{
    p[2]+=.05*smooth(.51,1,Math.cos(a))*Math.sin(t*Math.PI);
    p[2]+=s*Math.sin(a)*.023*Math.sin(t*Math.PI);
  });
  for(let i=0;i<2;i++) {
    const h=i*.034;
    fur.sweep(b,[[s*(.213+h),1.243,-.02,.034,.025],[s*(.233+h),1.287,-.019,.029,.024],
      [s*(.238+h*1.45),1.343+i*.018,-.012,.001,.001]],tint(cheek,0xe9ae90,.19*i),9,7);
  }
  if(s<0) {
    const loop=[];
    for(let i=0;i<=20;i++) {
      const a=i*tau/20;
      loop.push([-.297+.064*Math.sin(a),1.45+.024*Math.sin(a),.043+.048*Math.cos(a),.007]);
    }
    metal.sweep(b,loop,0xffc462,7,24,[0,1,0]);
  }
}

export function head({skull:skin,fur,gloss,metal},j) {
  skin.patch(72,43,(u,t)=>[sculpt(curve(skull,t),(u-.5)*tau),0xffffff,j.head,u,t],{open:true,sew:true});
  for(const s of [-1,1]) {
    const side=j[s];
    ear(s,side.ear,fur,metal);
    eye(s,side.eye,gloss,fur);
    const brow=[[s*.08,1.179,.0001],[s*.105,1.201,.01],[s*.143,1.209,.012],[s*.18,1.199,.0001]];
    fur.sweep(side.brow,brow.map(([x,y,r])=>[x,y,faceZ(x,y)-.004,r]),0xffda91,9,15,[0,0,1]);
    const mouth=[[0,.949,.003],[.013,.935,.004],[.042,.933,.004],[.063,.946,.003],[.065,.95,.0001]];
    fur.sweep(j.head,mouth.map(([x,y,r])=>[s*x,y,faceZ(x,y)-.004,r]),0x542b32,7,15,[0,0,1]);
    for(let f=0;f<3;f++) {
      const x=s*(.108+f*.018),y=.969+.007*(f%2);
      fur.sweep(j.head,[[x,y,faceZ(x,y)-.002,.004],[x+.002*s,y+.005,faceZ(x,y)-.001,.001]],0x9c604a,6,3,[0,0,1]);
    }
    // Swept cheek locks. The two lower pale locks sit below the dark guard hairs.
    for(let i=0;i<3;i++) {
      const y=1.093-i*.056, z=-.009+i*.01;
      fur.sweep(j.head,[[s*.252,y+.012,z,.071,.091],[s*.317,y-.01,z+.013,.064,.069],
        [s*(.371-i*.007),y-.016,z+.041,.03,.039],[s*(.412-i*.019),y+.002-i*.015,z+.083,.001,.001]],
        (a,t)=>i===0?tint(blue,shade,t):tint(cheek,0xbd7a50,.43*t),12,10,[0,1,0]);
    }
  }
  fur.sweep(j.head,[[0,.974,faceZ(0,.974),.004],[0,.948,faceZ(0,.948)-.003,.002]],0x532531,7,6);
  gloss.loft(j.head,[[0,.953,-.341,.002,.002],[0,.963,-.345,.021,.016],
    [0,.979,-.345,.036,.016],[0,.989,-.341,.031,.014],[0,.993,-.337,.002,.002]],
    (a,t)=>tint(0x221929,0x633140,t),20,10);
  // Hair whorl leans away from the ink drop and sweeps back over the crown.
  for(let k=-1;k<=1;k++) {
    const x=k*.058;
    fur.sweep(j.head,[[x,1.284,-.093,.049,.045],[x+.013,1.336,-.062,.05,.032],
      [x+.044,1.363-k*k*.013,.003,.039,.02],[x+.076,1.391-k*k*.02,.042,.001,.001]],
      (a,t)=>tint(shade,0x559eaf,t*.76),12,11);
  }
}
