// Details seen on the full-size seat only. The smaller realm templates never
// call these builders. All carvings and reliefs join the existing craft batch.
import { createCircleGeometry3D, createGeometry3D } from '@egret/engine/world3d';
import { BOX, ROD, SPIKE, TAPER, beam, shade } from './shapes.mjs';
import { BRONZE, COURSES, STONE, PLASTER, WOOD, PAPER } from './craft.mjs';

const ivory = 0xfff3d1, brass = 0xe9b458, ink = 0x19272e, red = 0x97352b;
const pi = Math.PI, face = [pi / 2, 0, 0];
const sides = [-1, 1];

// Colour, cut of windows, and height of the main roof above the bracket band.
// The roof type, framing and trim of the rest of the seat come from STYLES.
export const hallArt = {
  shaolin:   { window:'bars',    rise:.44, crown:'double', seal:0x632b23 },
  wudang:    { window:'moon',    rise:.42, wall:0x5f2422, seal:0x103537 },
  emei:      { window:'petal',   rise:.4,  wall:0xebe7d6, column:0x557669, seal:0x3e6359 },
  huashan:   { window:'peak',    rise:.75, seal:0x213851 },
  gaibang:   { window:'reed',    rise:.54, seal:0x573921 },
  mingjiao:  { window:'peak',    rise:.56, seal:0x5e2420 },
  kunlun:    { window:'plateau', rise:.5,  seal:0x651e20 },
  caobang:   { window:'moon',    rise:.48, seal:0x18454c },
  yaowang:   { window:'reed',    rise:.65, seal:0x354b32 },
  chongsheng:{ window:'petal',   rise:.46, seal:0x742d36 },
  quanzhen:  { window:'bars',    rise:.49, seal:0x293543 },
  tangmen:   { window:'diamond', rise:.6, wall:0x42384d, seal:0x2f1f3d },
};

function relief(parts) {
  const put=(shape,x,y,z,w,h,d,tone,turn=null,cell=WOOD)=>parts.push([shape,[x,y,z],[w,h,d],tone,turn,cell]);
  const box=(x,y,z,w,h,d,tone,cell=WOOD,angle=0)=>put(BOX,x,y,z,w,h,d,tone,angle?[0,0,angle]:null,cell);
  const line=(a,b,width,tone,cell=WOOD)=>{
    const bar=beam(a,b,width,tone,BOX);
    bar[5]=cell;parts.push(bar);
  };
  const disc=(x,y,z,r,tone,cell=BRONZE,depth=.034)=>put(ROD,x,y,z,r,depth,r,tone,face,cell);
  return {put,box,line,disc};
}

export function hallWindow(id,x,y,z,width,height) {
  const pattern=hallArt[id].window;
  const frame=[],{put,box,disc}=relief(frame);
  const round=pattern==='moon'||pattern==='petal';
  const tall=pattern==='bars'||pattern==='plateau';
  const w=round?1.08:tall?width*.78:width;
  const h=round?w:height*(tall?1.37:1.06);
  const dark=shade(hallArt[id].seal,.7);
  const pane=round ? [ROD,[x,y,z+.021],[w*.5,.023,h*.5],ivory,face,PAPER]
    : [BOX,[x,y,z+.021],[w,h,.023],ivory,null,PAPER];
  if(round){
    disc(x,y,z-.038,w*.61,dark,WOOD,.084);
    disc(x,y,z+.01,w*.55,brass,BRONZE,.016);
    for(const s of sides) box(x,y,z+.047,.036,h*.96,.031,dark,WOOD,s*pi/4);
    disc(x,y,z+.073,.082,brass);
    if(pattern==='petal')for(const side of sides)for(const t of sides){
      put(TAPER,x+side*.41,y+t*.45,z+.05,.068,.29,.049,brass,[0,0,-side*t*.72],BRONZE);
    }
  }else{
    box(x,y,z-.022,w+.16,h+.18,.065,dark);
    if(pattern==='plateau') {
      for(const side of sides) box(x+side*w*.62,y,z+.024,.134,h+.22,.06,red,WOOD,side*.066);
      box(x,y+h*.5+.10,z+.06,w+.36,.18,.13,red);
    }
    if(pattern==='diamond'||pattern==='peak'){
      for(const side of sides){
        const count=pattern==='diamond'?2:1;
        for(let j=0;j<count;j++)
          box(x+side*w*.248,y+(j?-.24:.24)*h,z+.053,.058,Math.hypot(w,h)*.7,.048,dark,WOOD,(j?-1:1)*side*Math.atan2(w,h));
      }
    }else{
      for(const side of sides) box(x+w*side*.164,y,z+.049,.046,h,.042,dark);
    }
    for(const offset of pattern==='reed'?[-.26,.26]:[0])box(x,y+h*offset,z+.06,w,.047,.046,dark);
  }
  box(x,y-h/2-.086,z+.046,w+.28,.091,.16,dark);
  box(x,y-h/2-.036,z+.11,w+.18,.026,.047,brass,BRONZE);
  return {frame,pane};
}

let halfCoin;
function taiji(a,x,y,z,r) {
  halfCoin??=createCircleGeometry3D({radius:1,segments:12,thetaStart:-pi/2,thetaLength:pi});
  a.disc(x,y,z,r*1.15,brass);
  a.disc(x,y,z+.027,r,ink,WOOD);
  a.put(halfCoin,x,y,z+.05,r,r,1,ivory,null,PLASTER);
  for(const s of sides) {
    const cy=y+s*r*.5;
    a.disc(x,cy,z+.08,r*.5,s<0?ivory:ink,s<0?PLASTER:WOOD);
    a.disc(x,cy,z+.108,r*.14,s<0?ink:ivory,s<0?WOOD:PLASTER);
  }
}

function wheel(a,x,y,z,r,teeth) {
  const n=teeth?12:8;
  a.disc(x,y,z,r,brass,BRONZE,.11);
  a.disc(x,y,z+.065,r*.82,ink,WOOD);
  for(let j=0;j<n/2;j++) {
    const t=j*2*pi/n;
    a.box(x,y,z+.095,r*.094,r*1.76,.04,brass,BRONZE,t);
    if(teeth)for(const s of sides)
      a.box(x-Math.sin(t)*r*s,y+Math.cos(t)*r*s,z,r*.24,r*.28,.098,brass,BRONZE,t);
  }
  a.disc(x,y,z+.159,r*.33,brass,BRONZE,.117);
  a.disc(x,y,z+.236,r*.17,0x41686a);
}

function petals(a,x,y,z,s,tone) {
  for(const i of [-2,-1,0,1,2]){
    const t=i*.55;
    a.put(TAPER,x+Math.sin(t)*.29*s,y+Math.cos(t)*.25*s,z-.018*Math.abs(i),.092*s,.49*s,.069*s,i%2?brass:tone,[0,0,-t],i%2?BRONZE:PLASTER);
  }
  a.disc(x,y,z+.05,.101*s,brass);
}

// One crest per doorway. Ropes, shutters and the cantilevered catwalk are
// anchored to the face of the actual front posts, clear of the central gap.
export function decorateFront(parts,id,platform,top,front,w) {
  const a=relief(parts),{put,box,line,disc}=a, sign=hallArt[id].seal;
  const z=front+.24,y=top-.55, sw=w/2;
  const tone=id==='huashan'||id==='quanzhen'?0xc8d7d9:brass;
  if(id==='wudang')taiji(a,0,y,z,.46);
  else if(id==='tangmen'||id==='shaolin')wheel(a,0,y,z,.395,id==='tangmen');
  else {
    const length=id==='gaibang'?1.46:1.68;
    box(0,y,z-.06,length,.63,.1,tone,BRONZE);
    box(0,y,z,length-.095,.54,.07,sign);
    if(id==='emei'||id==='chongsheng')petals(a,0,y-.208,z+.086,.9,ivory);
    else if(id==='quanzhen'){
      disc(0,y,z+.05,.215,ivory,PLASTER);
      disc(.080,y+.037,z+.076,.18,sign,WOOD);
    }else if(id==='caobang'){
      for(const side of sides)for(let j=0;j<2;j++)
        box(side*.24,y-.01-j*.12,z+.058,.54,.043,.04,ivory,PLASTER,side*.24);
    }else if(id==='kunlun'){
      for(const x of [-.44,0,.44])disc(x,y,z+.071,.129,brass);
    }else if(id==='yaowang'||id==='gaibang'){
      disc(0,y+.087,z+.078,.10,tone);disc(0,y-.09,z+.074,.157,tone);
    }else{
      for(const i of [-1,0,1])put(SPIKE,i*.27,y-.032,z+.072,.135,i===0 ? .49:.31,.048,tone,[0,0,-i*.21],BRONZE);
    }
  }
  for(const s of sides){
    const x=s*sw;
    const curtain=(color,trim,width,height)=>{
      const xx=x-s*.31;
      box(xx,top-height*.5-.22,z,width,height,.051,color);
      box(xx,top-height-.15,z+.041,width,.083,.044,trim);
      for(const j of sides)box(xx+j*(width*.5-.06),top-height*.5-.22,z+.042,.025,height,.026,trim);
    };
    switch(id){
      case 'shaolin':case 'chongsheng':
        curtain(id==='shaolin'?0x872921:0xdfae4f,id==='shaolin'?brass:0x872921,.37,1.57);
        break;
      case 'wudang':
        for(let j=0;j<3;j++)box(x-s*.32,top-1-j*.18,z,.42,.09,.055,ivory,PLASTER);
        box(x-s*.32,top-1.26,z-.07,.51,2.15,.09,sign);
        box(x-s*.32,top-2.2,z,.53,.093,.08,brass,BRONZE);
        break;
      case 'emei':
        curtain(0xf6e9ca,0xc18e41,.41,2.06);
        petals(a,s*2.04,platform+.49,front+.57,.88,ivory);
        break;
      case 'huashan':case 'mingjiao':
        curtain(id==='huashan'?0x304357:red,tone,.41,2.1);
        line([x,top-1.1,z-.14],[x-s*1.04,top-.19,z-.14],.114,tone,BRONZE);
        break;
      case 'kunlun':
        box(x+s*.13,platform+1.54,0,.81,3.24,front*2+.42,ivory,PLASTER);
        for(const j of [0,1,2])box(x+s*.13,top-.23-j*.20,0,.91,j===0 ? .23:.13,front*2+.59,j===1?brass:red,j===1?BRONZE:WOOD);
        break;
      case 'tangmen':
        // Heavy oak gallery with two stepped copper hubs and pierced braces.
        box(x-s*.68,platform+.34,front+.45,2.21,.22,.92,0x352734);
        box(x-s*.68,platform+.97,front+.84,2.23,.083,.1,brass,BRONZE);
        for(let i=0;i<5;i++)
          box(x+s*(.35-i*.51),platform+.67,front+.84,.068,.61,.083,0x211b25,WOOD,i%2 ? .51:-.51);
        for(const j of [0,1])
          line([x-s*1.45*j,platform-.58,front+.09],[x-s*1.45*j,platform+.29,front+.89],.12,0x452b23);
        wheel(a,x-s*1.01,platform+.66,front+.94,.43,true);
        break;
      case 'gaibang':case 'yaowang':case 'caobang':{
        const cloth={gaibang:0x99623a,yaowang:0x5a7045,caobang:0x295566}[id];
        const end=x-s*1.32;
        for(let j=0;j<5;j++){
          const length=.48+.13*Math.sin(j*4.57);
          box(end+s*(j-2)*.49,top-.3-length*.5,z,.483,length,.05,shade(cloth,.8+.12*(j%3)));
          box(end+s*(j-2)*.49,top-.23-length,z+.038,.466,.037,.036,ivory);
        }
        line([x,top-1.14,z-.125],[x-s*.86,top-.26,z-.125],.157,shade(cloth,.7));
        break;
      }
      case 'quanzhen':
        for(let j=0;j<5;j++) {
          const k=top-.28-.42*j;
          box(x,k,z-.073,.215,.215,.039,tone,BRONZE,pi/4);
        }
        break;
    }
  }
}

// One shared, outward-curling petal. Elliptic cross sections open from
// the collar into a broad shoulder, then draw up to a narrow pointed tip.
let lotus;
function lotusPetal() {
  if (lotus) return lotus;
  const positions=[], normals=[], uvs=[], indices=[];
  const bands=7, steps=8;
  for (let i=0; i<=bands; i++) {
    const t=i/bands, radius=.012+Math.sin(Math.PI*t)**.88;
    const z=.95+1.63*t-.24*t*t, y=1.36*t*t-.56;
    for (let j=0; j<=steps; j++) {
      const a=j*2*pi/steps, u=Math.sin(a), v=Math.cos(a);
      positions.push(.57*u*radius, y-.165*v*radius, z+.16*v*radius);
      const nx=.56*u, ny=-(1.63-.48*t)*v, nz=2.72*t*v;
      const scale=1/Math.hypot(nx,ny,nz);
      normals.push(nx*scale, ny*scale, nz*scale);
      uvs.push(j/steps,t);
      if(i && j) {
        const d=i*(steps+1)+j, c=d-1, b=d-steps-1, a=b-1;
        indices.push(a,b,c,b,d,c);
      }
    }
  }
  return lotus=createGeometry3D({positions,normals,uvs,indices});
}

// The cap is added only to the highest storey. Its datum is the ridge of the
// swept or gabled roof and the top of the parapet on the plateau.
export function crown(id,parts,{rise,tile,top,width,depth,roof,windowLight}) {
  const a=relief(parts),{put,box,line,disc}=a;
  const ridge=roof==='flat'?top+.78:top+rise*(roof==='hip'?1:1.1);
  const hw=width*.5, hd=depth*.5;
  const ring=(x,y,z,r,h,color,cell=BRONZE)=>put(ROD,x,y,z,r,h,r,color,[0,pi/8,0],cell);
  const pin=(x,y,z,s)=>{
    ring(x,y+.04*s,z,.195*s,.1*s,brass);
    put(TAPER,x,y+.27*s,z,.135*s,.47*s,.135*s,brass,null,BRONZE);
    put(SPIKE,x,y+.63*s,z,.112*s,.36*s,.112*s,ivory,null,BRONZE);
  };
  // An eight-sided, concave roof with two bells of decreasing radius.
  const bell=(x,y,z,r,h,color)=>{
    const turn=[0,pi/8,0];
    ring(x,y-.08,z,r,.16,shade(color,.48),WOOD);
    ring(x,y,z,r+.018,.047,brass);
    put(TAPER,x,y+h*.174,z,r,h*.35,r,color,turn);
    put(SPIKE,x,y+h*.67,z,r*.615,h*.68,r*.615,shade(color,1.18),turn);
    for(let j=0;j<8;j++){
      const t=(j+.5)*pi/4;
      const at=(f,k)=>[x+Math.sin(t)*r*f,y+h*k,z+Math.cos(t)*r*f];
      line(at(1,0),at(.6,.35),.061,brass,BRONZE);
      line(at(.6,.35),at(0,1),.052,brass,BRONZE);
      line(at(1,0),at(1.055,.21),.075,brass,BRONZE);
    }
  };
  const windowBand=(x,y,z,w,h,count,trim,side=1)=>{
    box(x,y,z,w,h,.13,shade(trim,.65));
    for(let j=0;j<count;j++){
      const step=w/count;
      windowLight.push([BOX,[x+(j+.5)*step-w*.5,y,z+side*.073],[step*.69,h*.57,.034],ivory,null,PAPER]);
    }
    for(const s of sides)box(x,y+s*h*.46,z+side*.054,w+.1,.053,.128,brass,BRONZE);
  };
  if(id==='wudang'){
    // The octagonal crown and bronze finial are visible from the map camera.
    const y=ridge+.49;
    ring(0,y-.38,0,2.5,1.57,0x1d3a40,WOOD);
    ring(0,y-.56,0,2.56,.064,brass);
    ring(0,y-.68,0,2.62,.13,0x306451,WOOD);
    for(let j=0;j<8;j++){
      const t=pi*j/4,u=Math.sin(t),v=Math.cos(t);
      box(u*2.30,y-.19,v*2.3,.09,.7,.09,red);
      for(const sign of sides)
        windowLight.push([BOX,[u*2.319+sign*v*.4,y-.22,v*2.319-sign*u*.4],[.54,.47,.035],ivory,[0,t,0],PAPER]);
    }
    bell(0,y+.32,0,3.42,1.46,tile);
    ring(0,y+1.71,0,.48,.31,0x264b43,WOOD);
    pin(0,y+1.85,0,1.14);
    return;
  }
  if(id==='emei'){
    // A white summit lantern rising from a ring of gilded lotus petals.
    const y=ridge+.38;
    ring(0,y-.26,0,1.46,1.17,ivory,PLASTER);
    for(let j=0;j<18;j++){
      const t=j*pi/9, inner=j%2;
      put(lotusPetal(),0,y,0,inner ? .78:1,inner?1.43:1,inner ? .78:1,
        inner?0xffdf90:ivory,[0,t,0],inner?BRONZE:PLASTER);
    }
    ring(0,y+.88,0,1.09,1.39,brass);
    put(SPIKE,0,y+1.92,0,1.25,.94,1.25,brass,null,BRONZE);
    for(const side of sides)
      windowBand(0,y+1.10,side*.993,1.11,.64,3,0x606a48,side);
    pin(0,y+2.22,0,.96);
    for(const s of sides)for(const t of sides){
      const x=s*(hw-.79),z=t*(hd-.73);
      const tip=top+rise*.33;
      line([x,tip-.51,z],[x,tip+.05,z],.045,brass,BRONZE);
      pin(x,tip,z,.91);
    }
    return;
  }
  if(id==='huashan'){
    // A blue stone peak and two sweeping silver spurs interrupt the long ridge.
    for(const s of sides){
      const x=s*2.35;
      line([x*.61,ridge+.08,0],[x*1.46,ridge+.53,0],.17,0x5f7289,STONE);
      line([x*1.46,ridge+.53,0],[x*1.61,ridge+1.24,0],.105,ivory,BRONZE);
    }
    for(const s of [-1,0,1])put(SPIKE,s*.41,ridge+.46,0,.21,s?1.13:1.81,.21,0xe1edf0,[0,0,-s*.34],BRONZE);
    return;
  }
  if(id==='mingjiao'){
    for(const s of sides){
      const x=s*(hw*.46);
      const tip=[x*1.5,ridge+1.16,0];
      line([x*.7,ridge+.08,0],[x*1.21,ridge+.35,0],.245,red);
      line([x*1.21,ridge+.35,0],tip,.18,brass,BRONZE);
      line([x*1.21,ridge+.35,0],[x*1.57,ridge+.58,0],.135,brass,BRONZE);
      put(TAPER,s*.71,ridge+.69,0,.225,.96,.16,0xeb9a39,[0,0,-s*.61],BRONZE);
    }
    ring(0,ridge+.31,0,.65,.22,brass);
    for(const s of [-1,0,1])put(SPIKE,s*.28,ridge+.87,0,.34,s?1.12:1.82,.24,brass,[0,0,-s*.32],BRONZE);
    return;
  }
  if(id==='kunlun'){
    const y=ridge;
    // Offset three elevations of the sanctuary. External scarlet bands,
    // painted jambs and thin ledges sit proud of the white stone curtain.
    const terrace=(x,z,w,d,h)=>{
      box(x,y+h*.49-.05,z,w,h+.14,d,0xfbf6e8,PLASTER);
      box(x,y+h-.24,z,w+.21,.4,d+.19,0x892025);
      box(x,y+h-.22,z,w+.26,.044,d+.23,brass,BRONZE);
      box(x,y+h+.05,z,w+.4,.17,d+.4,0xf0f2e9,STONE);
      for(const s of sides)for(const t of sides)
        pin(x+s*w*.46,y+h+.09,z+t*d*.44,.61);
      windowBand(x,y+h*.34,z+d*.5+.046,w*.78,h*.57,Math.max(2,Math.floor(w/.59)),red);
    };
    terrace(0,-.62,4.81,3.88,1.79);
    bell(0,y+2.18,-.62,1.87,.93,brass);
    ring(0,y+1.96,-.62,1.43,.55,red,WOOD);
    pin(0,y+3.05,-.62,.85);
    for(const s of sides){
      terrace(s*3.52,.92,1.98,2.54,1.13);
      ring(s*3.52,y+1.4,.92,.48,.41,brass);
      put(SPIKE,s*3.52,y+1.93,.92,.52,.84,.52,brass,null,BRONZE);
    }
    box(0,y-.31,0,width*.922,.44,depth*.921,red);
    box(0,y-.49,0,width*.926,.065,depth*.925,brass,BRONZE);
    return;
  }
  if(id==='chongsheng'){
    for(const s of [-1,0,1]){
      const x=s*2.16,k=s ? .61:1;
      for(let j=0;j<4;j++){
        const r=(.91-j*.16)*k, y=ridge+.17+j*k*.51;
        ring(x,y,0,r*.79,k*.68,ivory,PLASTER);
        ring(x,y+.21*k,0,r,.105*k,brass);
      }
      pin(x,ridge+.17+1.8*k,0,k);
    }
    return;
  }
  if(id==='quanzhen'){
    const y=ridge+.38;
    for(const s of sides) {
      const x=s*2.24;
      box(x,y-.13,0,1.84,1.92,1.53,0x808589,COURSES);
      windowBand(x,y+.27,.779,1.67,.72,4,ink);
      bell(x,y+.9,0,1.74,.99,tile);
      pin(x,y+1.82,0,.64);
    }
    line([-1.93,y+.2,0],[1.93,y+.2,0],.152,ink);
    disc(0,y+.23,.047,.61,brass,BRONZE,.175);
    disc(0,y+.23,.169,.52,ink,WOOD);
    return;
  }
  if(id==='tangmen'){
    // Projecting upper workshop with counterweighted eaves and copper hubs.
    const y=ridge+.27;
    box(0,y-.18,-.08,5.22,1.88,1.98,0x332032);
    windowBand(0,y+.17,.989,4.94,.88,11,0x39263d);
    for(const s of sides){
      box(0,y+.37,s*.92,6.44,.168,2.12,0x39223f,WOOD);
      put(BOX,0,y+.95,s*.92,6.83,.15,2.22,tile,[s*.52,0,0]);
      box(0,y+.454,s*1.87,6.84,.086,.09,brass,BRONZE);
      const x=s*(hw-.65);
      box(x,ridge-.09,0,.44,1.37,.49,0x311f26);
      wheel(a,x,ridge+.19,.276,.65,true);
      line([x,ridge+.72,0],[s*2.71,y+.42,0],.063,brass,BRONZE);
      pin(x,ridge+.59,0,.49);
    }
    box(0,y+1.5,0,7.24,.18,.3,brass,BRONZE);
    return;
  }
  if(id==='gaibang'){
    for(const s of sides){
      for(let j=-2;j<=2;j++) {
        const x=j*hw*.23;
        const points=[[x,ridge+.133,0],[x,ridge-.34,s*hd*.42],[x,top+.87,s*hd*.83],[x,top-.12,s*hd]];
        for(let k=1;k<points.length;k++)line(points[k-1],points[k],.068,0x60412a);
      }
      const x=s*1.86;
      line([x,ridge-.36,.6],[x,ridge+.89,-.36],.15,0x614429);
      line([x,ridge-.36,-.6],[x,ridge+.89,.36],.15,0x614429);
    }
    return;
  }
  if(id==='caobang'){
    const y=ridge+.11;
    for(const s of sides){
      box(s*hw*.889,y-.14,0,.2,.48,2.38,ivory,PLASTER);
      box(s*hw*.889,y+.16,0,.4,.14,2.69,ink);
      line([s*hw*.68,y,0],[s*hw*.907,y+.44,0],.15,ink);
      line([s*hw*.907,y+.44,0],[s*hw*.96,y+.84,0],.111,ink);
    }
    // Small ventilation lantern below the main ridge.
    box(0,y-.10,0,4.94,.85,1.13,ink);
    windowBand(0,y+.1,.61,4.81,.52,10,ink);
    for(const s of sides)
      put(BOX,0,y+.44,s*.54,5.61,.12,1.28,tile,[s*.21,0,0]);
    return;
  }
  if(id==='yaowang'){
    for(const s of sides){
      const x=s*hw*.58;
      box(x,ridge-.11,-.43,.87,1.96,.74,0x9a8c71,COURSES);
      box(x,ridge+.85,-.43,1.06,.23,.93,0x5b5941);
      box(x,ridge+1.08,-.43,.82,.29,.68,0x59533b);
      box(x,ridge+1.27,-.43,1.1,.11,.96,0x464430);
      for(let i=0;i<5;i++){
        const dz=(i-2)*1.34;
        line([s*(hw-.08),top+rise*1.1*(1-Math.abs(dz)/hd)-.12,dz],
          [s*(hw+.46),top+rise*1.1*(1-Math.abs(dz)/hd)-.12,dz],.183,0x745232);
      }
    }
  }
}
