// A single retained drawing on the native Play UI layer, behind the loading view.
export function openBootLandscape(play) {
  if (!play.sprite || !play.screen) return;
  const node=play.sprite(undefined,play.ui);
  node.touchEnabled=node.touchChildren=false;
  let width,height,off;
  function fit() {
    const s=play.screen;
    node.x=s.x;node.y=s.y;
    if(width===s.width && height===s.height)return;
    width=s.width;height=s.height;
    if(width<=0||height<=0)return;
    paint(node.graphics,width,height);
    play.invalidate?.();
  }
  function close() {
    off?.();
    play.remove(node);
  }
  try {
    fit();
    off=play.browser.onScreenChange(fit);
    return close;
  } catch(error) {
    close();throw error;
  }
}

function paint(g,w,h) {
  g.clear();
  const upright=h>w,unit=Math.min(w,h),water=h*(upright?.54:.635);
  const sunX=w*(upright?.59:.694),sunY=h*(upright?.21:.225);
  const stop=(offset,color,alpha=1)=>({offset,color,alpha});
  const gradient=(from,to,stops)=>g.beginLinearGradientFill(0,from,0,to,stops);
  const fill=(x,y,width,height,c,a=1)=>g.beginFill(c,a).drawRect(x,y,width,height).endFill();
  const path=(points)=>{
    g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.lineTo(...points[0]).endFill();
  };
  const shape=(c,points,a=1)=>{g.beginFill(c,a);path(points);};
  // The sky and warm breaks in the mist align with the reflection below.
  gradient(0,water,[stop(0,0x102933),stop(.43,0x60898b),stop(.9,0xb5cbc0),stop(1,0x809c9a)])
    .drawRect(0,0,w,water+1).endFill();
  g.beginRadialGradientFill(sunX,sunY,unit*.32,[stop(0,0xffdda2,.8),stop(.52,0xecd2a1,.23),stop(1,0xffdbbc,0)],unit*.30)
    .drawRect(sunX-unit*.32,sunY-unit*.30,unit*.64,unit*.6).endFill();
  g.beginFill(0xffecd0,.93).drawCircle(sunX,sunY,unit*.051).endFill();
  let seed=403;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function ridge(peaks,color,mist) {
    const points=[];
    for(let i=0;i<peaks.length-1;i++)for(let j=0;j<8;j++){
      const t=j/8;
      points.push([(i+t)*w/(peaks.length-1),
        water*(peaks[i]*(1-t)+peaks[i+1]*t)+(rand()-.5)*unit*.024]);
    }
    points.push([w,water*peaks.at(-1)],[w,water+1],[0,water+1]);
    gradient(water*.46,water,[stop(0,color),stop(1,mist)]);path(points);
  }
  ridge([.41,.53,.32,.57,.49,.34,.53,.39,.52,.45,.59,.49,.34,.47,.31],0x6c8d8a,0xd3d0af);
  ridge([.34,.47,.56,.43,.62,.57,.64,.54,.75,.58,.68,.55,.58,.44],0x436a70,0xb2c5b7);
  ridge([.53,.68,.48,.61,.54,.70,.62,.68,.83,.77,.72,.55,.71],0x2b5059,0x86a69f);
  for(let i=0;i<9;i++) {
    const y=(.35+rand()*.51)*water,x=rand()*w;
    g.beginFill(0xe6efdd,.085).drawEllipse(x-w*.16,y,w*.32,unit*.007).endFill();
  }
  ridge([.56,.71,.73,.89,.91,.87,.84,.89,.94,.91,.83,.65,.49],0x183842,0x44696b);
  gradient(water,h,[stop(0,0x587f7c),stop(.48,0x1c424a),stop(1,0x0b1c26)])
    .drawRect(0,water,w,h-water).endFill();
  for(let i=0;i<56;i++) {
    const y=rand(),x=i%2===0?rand()*w:sunX+(rand()-.5)*unit*(.08+y*.38);
    fill(x,water+y*(h-water),unit*(.01+rand()*.085),unit*.002,0xf8d6a2,.06+rand()*.34);
  }

  // Spillway, gatehouse and lattice towers use the same aspect-independent unit.
  const right=w*(upright?.84:.9),span=Math.min(w*.47,unit*.68),left=right-span,top=water-unit*.17;
  const steel=0x142e38,light=0xffcf80;
  function tower(x,y,size) {
    const tip=y-size;
    const wire=(x1,y1,x2,y2)=>g.moveTo(x1,y1).lineTo(x2,y2);
    g.lineStyle(unit*.0024,steel,.9);
    for(const sign of [-1,1]){
      wire(x+sign*size*.13,y,x+sign*size*.028,tip);
      for(let i=0;i<4;i++)wire(x+sign*size*(.032+.024*i),tip+size*.25*i,
        x-sign*size*(.056+.024*i),tip+size*.25*(i+1));
    }
    for(const k of [.13,.31]){
      const arm=size*.19,level=tip+size*k;
      wire(x-arm,level,x+arm,level);
      g.moveTo(x-arm,level).lineTo(x,level-size*.083).lineTo(x+arm,level);
      g.moveTo(x+arm,level).curveTo((x+arm+w)*.5,level+size*.08,w,level-size*.1);
    }
    g.lineStyle(0);
    fill(x-1,tip-2,2,2,light);
  }
  tower(right,top,unit*.32);
  tower(right-span*.29,top,unit*.19);
  fill(left,top,span,water-top,steel);
  const pitch=span/8;
  for(let i=0;i<8;i++){
    const x=left+pitch*i;
    fill(x+pitch*.09,top+unit*.02,pitch*.76,unit*.15,0x294953);
    fill(x+pitch*.1,top+unit*.025,pitch*.64,unit*.026,0x0a222b);
    fill(x+pitch*.08,top-unit*.01,pitch*.15,unit*.017,0x0c2630);
    if(i===1||i===2||i===5){
      g.beginFill(0x9dbfb5,.9);
      path([[x+pitch*.14,top+unit*.06],[x+pitch*.67,top+unit*.06],[x+pitch*.84,water],[x-pitch*.05,water]]);
      fill(x-pitch*.36,water,pitch*1.4,unit*.005,0xd8ebd0,.8);
    }
    fill(x+pitch*.37,top+unit*.008,pitch*.15,unit*.005,light,.8);
    fill(x+pitch*.28,water+unit*.009,pitch*.46,unit*.026,steel,.15);
  }
  fill(right-pitch*1.95,top-unit*.066,pitch*1.67,unit*.066,steel);
  fill(right-pitch*2,top-unit*.07,pitch*1.8,unit*.006,0x0d2730);
  for(let i=0;i<4;i++)fill(right-pitch*(1.82-.37*i),top-unit*.049,pitch*.24,unit*.016,light,.82);
  // Jagged shorelines keep the lake open down the middle on narrow displays.
  function bank(c,edge,base) {
    const points=[];
    for (let i=1;i<edge.length;i++) {
      const [x,y]=edge[i-1],[nx,ny]=edge[i];
      for(let j=0;j<9;j++)points.push([x+(nx-x)*j/9,y+(ny-y)*j/9+(j?(rand()-.5)*unit*.027:0)]);
    }
    shape(c,[...points,edge.at(-1),...base]);
  }
  bank(0x102833,[[right-pitch*.9,water],[right,top],[w,top-unit*.08]],[[w,water+unit*.06]]);
  bank(0x19353d,[[0,water*.71],[left*.65,water*.84],[left+pitch*.45,water]],[[0,water+unit*.03]]);
  bank(0x0b2029,[[w*.66,h],[w*.87,water+(h-water)*.49],[w*.94,water+unit*.06],[w,water]],[[w,h]]);
  bank(0x0a1c23,[[0,water-unit*.01],[w*.22,water+unit*.08],[w*.28,water+(h-water)*.52],[w*.55,h]],[[0,h]]);
}
