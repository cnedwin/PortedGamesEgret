// Lacquer, brass inlay and enamel on the retained race layer. All paths are
// created on layout or on an input edge, never during a physics tick.
export const INK=0x062528, MINT=0x89ead0;
export const PAPER=0xfff7dc, GOLD=0xffda85, RED=0xd1432f;
const BRASS=0xcc9350;
const round={caps:'round',joints:'round'};

function outline(g,w,h,inset){
  const l=inset,r=w-inset,t=inset,b=h-inset,k=Math.min(8,(h-2*inset)*.23);
  return g.moveTo(l+k,t).lineTo(r-k,t).lineTo(r,t+k).lineTo(r,b-k).lineTo(r-k,b)
    .lineTo(l+k,b).lineTo(l,b-k).lineTo(l,t+k).lineTo(l+k,t);
}

// Clipped corners match the wooden signs above the street. Keep the second
// rule partial on the smaller labels so that it never crowds numerals.
export function plaque(g,w,h,kind='jade'){
  const seal=kind==='seal',small=h<36;
  g.clear();
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:seal?0xd74b30:0x18574f,alpha:.96},
    {offset:1,color:seal?0x83202a:0x061d23,alpha:.93}
  ]);
  outline(g,w,h,0).endFill();
  g.lineStyle(1.4,GOLD,.96,round);
  outline(g,w,h,.8).lineStyle(0);
  if(small){
    g.lineStyle(1,BRASS,.8).moveTo(10,h-3.5).lineTo(w-10,h-3.5).lineStyle(0);
  }else{
    g.lineStyle(1,seal?GOLD:0x86d6ba,.56,round);
    outline(g,w,h,3.6).lineStyle(0);
  }
  return g;
}
export function pennant(g){
  g.clear().beginFill(RED).moveTo(0,0).lineTo(24,0).lineTo(24,33).lineTo(12,28).lineTo(0,33).lineTo(0,0).endFill()
    .lineStyle(1,GOLD).moveTo(0,0).lineTo(0,33).lineTo(12,28).lineTo(24,33).lineTo(24,0).lineStyle(0);
  g.beginFill(PAPER);
  for(let y=0;y<3;y++)for(let x=0;x<4;x++)if((x+y)%2===0)g.drawRect(5+x*3.6,9+y*3.6,3.7,3.7);
  g.endFill().lineStyle(1.6,PAPER).moveTo(4.5,8).lineTo(4.5,24).lineStyle(0);
}
export function coin(g){
  g.clear().beginFill(BRASS).drawCircle(0,.7,8.5).endFill().beginFill(GOLD).drawCircle(0,-.3,8).endFill()
    .lineStyle(1,0xbf7236).drawCircle(0,-.3,5.8).lineStyle(0)
    .beginFill(INK).drawRect(-2.45,-2.7,4.9,4.9).endFill();
}

// Draw the same lantern on the item key and in the vacant pickup slot.
export function lantern(g,color){
  g.clear().lineStyle(4.5,color,1,round).drawRoundRect(24,27,52,40,32)
    .moveTo(37,21).lineTo(63,21).moveTo(37,73).lineTo(63,73)
    .moveTo(50,73).lineTo(50,84).lineStyle(3.5,color,.9)
    .moveTo(45,27).curveTo(29,46,45,67).moveTo(55,27).curveTo(71,46,55,67).lineStyle(0);
}
function paintSymbol(g,name){
  g.clear();
  if(name==='pause'){
    g.beginFill(PAPER).drawRoundRect(33,30,12,40,4).drawRoundRect(55,30,12,40,4).endFill();
  }else if(name==='item'){
    lantern(g,GOLD);
  }else if(name==='left'||name==='right'){
    const at=x=>name==='left'?x:100-x;
    for(const x of [0,21])g.lineStyle(x?6:10,x?GOLD:PAPER,1,round)
      .moveTo(at(49+x),30).lineTo(at(29+x),50).lineTo(at(49+x),70).lineStyle(0);
  }else if(name==='brake'){
    g.lineStyle(8,PAPER,1,round).moveTo(30,34).lineTo(50,53).lineTo(70,34)
      .lineStyle(6,GOLD,1,round).moveTo(29,68).lineTo(71,68).lineStyle(0);
  }else if(name==='drift'){
    g.lineStyle(9,PAPER,1,round).moveTo(32,74).cubicCurveTo(74,63,23,45,65,34).lineStyle(0)
      .beginFill(PAPER).moveTo(54,22).lineTo(80,31).lineTo(60,50).lineTo(54,22).endFill()
      .lineStyle(3.5,GOLD,1,round).moveTo(24,63).curveTo(36,57,32,46)
      .moveTo(55,78).curveTo(71,68,66,54).lineStyle(0);
  }
}

// The touch hit area belongs to the parent sprite. Scale the art alone so
// its centre stays put even on the frame a finger goes down or lifts.
export function drawKey(item,held){
  const {size,name,node,icon,armed=false}=item,primary=name==='drift'||armed,g=node.graphics;
  if(item.iconSize===size&&item.painted===held&&item.lit===armed)return;
  if(!item.iconSize)paintSymbol(icon.graphics,name);
  item.iconSize=size;item.painted=held;item.lit=armed;
  const r=size/2,face=r-(held?3:1.5),diameter=2*face;
  icon.scaleX=icon.scaleY=diameter/100;
  icon.x=icon.y=r-face;
  g.clear().beginLinearGradientFill(0,0,0,size,[
    {offset:0,color:held?0xf98437:primary?0xef5636:0x195953,alpha:held?1:.93},
    {offset:1,color:held?0xc23b24:primary?0x8c1e22:0x041b20,alpha:held?1:.87}
  ]).drawCircle(r,r,face).endFill().lineStyle(held?3:1.6,held?PAPER:GOLD,1)
    .drawCircle(r,r,face-.7).lineStyle(1,held||primary?GOLD:MINT,.65)
    .drawCircle(r,r,face-4).lineStyle(0);
}
