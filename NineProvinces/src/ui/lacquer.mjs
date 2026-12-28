import { setSortableChildren, setZIndex } from '@egret/engine/display';
// Inlaid strokes share the native button's transform, clipping, and lifetime.
// The painter owns focus, press, accessibility and hit testing.
const dressed=new WeakMap();
const brass=0xf0ce88, old=0xc1995e;
function rule(g,a,b,c,d,colour=brass,alpha=.8,width=1){
  g.lineStyle(width,colour,alpha,{caps:'round',joints:'round'}).moveTo(a,b).lineTo(c,d);
}
const lozenge=(g,x,y,s,c=brass,alpha=.9)=>{
  g.lineStyle(0,0,0).beginFill(c,alpha).moveTo(x,y-s).lineTo(x+s,y).lineTo(x,y+s).lineTo(x-s,y).lineTo(x,y-s).endFill();
};
function tablet(g,w,h,style){
  const sigil=style==='red',board=style==='board',inset=board?3:2;
  const edge=sigil?0xffda88:old;
  const gradient=board?[{offset:0,color:0x406765,alpha:.19},{offset:.4,color:0x0b191e,alpha:.01},{offset:1,color:0x030e15,alpha:.25}]:
    [{offset:0,color:0xffdc91,alpha:sigil?.2:.08},{offset:.45,color:0xffdeb2,alpha:0},{offset:1,color:0x000806,alpha:.25}];
  g.beginLinearGradientFill(0,0,0,h,gradient).drawRect(inset,inset,w-2*inset,h-2*inset).endFill();
  if(style==='tab'){
    rule(g,4,h-2,w-4,h-2,old,.26);rule(g,2,10,2,h-10,brass,.34);
    return;
  }
  for(const x of [1,-1])for(const y of [1,-1]){
    const X=x>0?inset:w-inset,Y=y>0?inset:h-inset,k=board?5:3,l=board?23:14;
    rule(g,X,Y,X+x*l,Y,edge,.94);rule(g,X,Y,X,Y+y*l,edge,.94);
    rule(g,X+x*k,Y+y*k,X+x*k,Y+y*(k+5),edge,.73);
    rule(g,X+x*k,Y+y*k,X+x*(k+6),Y+y*k,edge,.73);
  }
  if(w>125&&!board){
    for(const x of [17,w-17]){
      lozenge(g,x,h/2,sigil?5:3,edge,.8);lozenge(g,x,h/2,1.5,0x2c2120);
    }
  }
  if(sigil){
    for(const y of [5,h-5])rule(g,16,y,w-16,y,edge,.38);
    for(let i=0;i<16;i++){
      const x=24+(i*67)%(w-45),y=7+(i*19)%(h-14);rule(g,x,y,x+10,y-1,0xffcc77,.08);
    }
  }
}
export function inlay(game,view,patterns){
  if(!game?.sprite||!view?.get)return;
  for(const [name,style] of Object.entries(patterns)){
    let node,rect;
    try{node=view.get(name);rect=view.rect(name);}catch{continue;}
    if(!node||!rect||rect.width<32||rect.height<26||node.disposed)continue;
    const key=[style,rect.width,rect.height].join('/');
    let saved=dressed.get(node);
    if(saved?.key===key)continue;
    if(saved)game.remove(saved.sprite);
    const sprite=game.sprite(g=>tablet(g,rect.width,rect.height,style),node);
    sprite.touchEnabled=sprite.touchChildren=false;
    // Keep the native view's child indices stable through relayout. New
    // content (including a late label) must always draw above the inlay.
    setSortableChildren(node,true);
    setZIndex(sprite,-1);
    dressed.set(node,{sprite,key});
  }
}
export function ruleOfGold(g,x,y,w){
  rule(g,x,y,x+w,y,brass,.59);
  lozenge(g,x,y,2);lozenge(g,x+w,y,2);lozenge(g,x+w/2,y,4);
  lozenge(g,x+w/2,y,1.6,0x273332);
}
// A panorama of distant hills, the sun, and wisps on the far plane of the
// title composition. The city, roads, lighting and near trees are World3D.
export function skyWash(g,w,h,portrait){
  const horizon=h*(portrait?.145:.23),x=w*(portrait?.74:.79),y=h*(portrait?.065:.083),r=Math.min(w*.073,h*.049);
  const wash=(stops,H=h)=>g.lineStyle(0,0,0).beginLinearGradientFill(0,0,0,H,stops).drawRect(0,0,w,H).endFill();
  wash([{offset:0,color:0x526875,alpha:.99},{offset:.28,color:0xdba375,alpha:.98},{offset:.46,color:0xf4c680,alpha:.91},{offset:1,color:0xf7db94,alpha:0}],horizon*1.3);
  for(let i=8;i>=1;i--)g.beginFill(0xffdb83,.052).drawCircle(x,y,r*(1+i*.32)).endFill();
  g.beginFill(0xffedab,.94).drawCircle(x,y,r).endFill();
  let seed=77;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<20;i++){
    const cy=random()*horizon*.72,cx=random()*w,l=random()*.17*w;
    rule(g,cx-l,cy,cx+l,cy-1,0xffe4bc,.2,random()*2+.6);
  }
  for(let j=0;j<3;j++){
    const bottom=horizon*(1.1+.19*j);
    g.lineStyle(0,0,0).beginLinearGradientFill(0,horizon*(.3+.14*j),0,bottom,[
      {offset:0,color:[0x937368,0x605c59,0x374c4e][j],alpha:.8},
      {offset:1,color:0xd5b17b,alpha:0}]).moveTo(-1,bottom);
    for(let i=0;i<150;i++){
      const t=i/148;
      const altitude=.19*Math.cos(t*13+j*3)+.069*Math.cos(t*48+j*1.4)+.036*Math.cos(t*99+7*j)+random()*.032;
      g.lineTo(w*t,horizon*(.59+.135*j-altitude));
    }
    g.lineTo(w+1,bottom).lineTo(-1,bottom).endFill();
  }
  for(let i=0;i<9;i++){
    const cx=x-w*(.12+random()*.16),cy=y+horizon*(random()*.25-.06),z=2+random()*4;
    rule(g,cx-z,cy-z*.48,cx,cy,0x342e2b,.83,1.4);
    rule(g,cx,cy,cx+z*.77,cy-z*.67,0x342e2b,.8,1.15);
  }
  g.lineStyle(0,0,0);
}
