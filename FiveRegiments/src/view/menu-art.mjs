import { observeDisplay } from '@egret/engine/display';
// Original lettering, press marks and compartment inlays. Play owns all text,
// focus, scroll and input. This layer has no hit areas or external images.
import { Sprite } from '@egret/engine';

const line=(g,pts,c,w=1,a=1)=>{
  g.lineStyle(w,c,a).moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
  g.lineStyle(0);
};
const fill=(g,pts,c,a=1)=>{
  g.beginFill(c,a).moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);
  g.lineTo(...pts[0]).endFill();
};
const box=(g,x,y,w,h,c,a=1)=>g.beginFill(c,a).drawRect(x,y,w,h).endFill();
const coin=(g,x,y,r,c,a=1)=>g.beginFill(c,a).drawCircle(x,y,r).endFill();
const ivory=0xffe8ac,gold=0xeac27d,dusk=0x91643c;

// Five glyphs on a square brush grid. Each sample is x, y and nib width.
const mark=[
 [[40,2,3,54,9,12,54,17,2],[13,22,4,46,19,7,83,15,8],
  [25,25,1,36,33,10,37,40,2],[68,22,10,62,32,7,52,42,1],
  [7,36,3,8,46,11,3,57,1],[9,44,3,49,39,8,89,35,10,81,50,1],
  [22,55,5,24,66,10,23,85,4],[21,58,4,48,54,7,75,52,10,73,75,9,63,71,1],
  [47,42,6,49,52,12,48,89,8,46,99,1]],
 [[14,13,4,16,29,11,15,86,9,13,95,2],[15,16,4,39,11,6,85,6,11,84,54,12,82,88,10,80,95,2],
  [18,87,5,67,82,9,80,85,4],[26,31,4,64,25,9,72,27,2],
  [44,31,11,47,42,8,46,67,8],[27,49,4,65,43,7],[55,51,1,65,56,9,67,62,2],
  [23,70,5,49,66,8,73,66,7]],
 [[38,3,2,52,8,12,54,14,2],[14,20,3,45,17,6,79,14,7],
  [28,23,1,39,31,10,38,36,2],[64,21,11,57,30,6,49,36,1],[5,39,5,49,34,7,90,31,8],
  [23,45,6,26,60,10,24,68,2],[26,47,5,68,42,10,65,58,10,72,60,2],
  [26,62,5,65,57,8],[40,63,11,34,77,8,20,88,5,3,97,.5],
  [55,61,9,54,82,10,62,87,10,86,85,11,90,70,1]],
 [[3,34,4,35,24,9],[18,5,4,25,10,12,23,85,9,8,76,1],
  [4,67,10,21,55,7,38,39,1],[37,29,3,84,19,9,94,22,1],
  [55,4,5,63,9,12,58,45,7],[37,51,4,79,42,10,66,64,9,48,81,7,24,96,.5],
  [41,56,1,65,77,7,84,86,15,98,89,.5]],
 [[3,40,4,33,30,9],[16,10,5,23,16,12,21,66,7],[2,76,11,24,63,7,38,51,.5],
  [37,19,5,78,9,11,49,37,8,39,46,6,88,35,12,86,62,9,79,87,12,61,81,1],
  [54,45,9,44,63,6,27,79,.5],[70,42,10,60,65,8,46,83,6,27,97,.5]]
];
function lettering(g,r){
  const {x,y,width:w,height:h}=r;
  const s=Math.min(h/110,w/562), x0=x+(w-527*s)/2,y0=y+(h-99*s)/2;
  box(g,x,y,w,h,0x10191a);
  for(let i=0;i<22;i++){
    const k=i*7.43,v=Math.sin(k),z=Math.sin(k*3);
    const u=y+h*(.76+.17*v);
    fill(g,[[x+3,u+6],[x+w*.24,u-8],[x+w*.75,u-11+7*z],[x+w-4,u-7],[x+w*.34,u+3]],0x794623,.083);
  }
  let ix=0;
  for(const strokes of mark){
    const X=x0+ix*105*s;
    for(const shape of strokes){
      const edges=[[],[]];
      for(let i=0;i<shape.length;i+=3){
        const xa=shape[i],ya=shape[i+1],r=shape[i+2]/2;
        const a=Math.max(0,i-3),b=Math.min(shape.length-3,i+3);
        const dx=shape[b]-shape[a],dy=shape[b+1]-shape[a+1],k=r/Math.hypot(dx,dy);
        for(const j of [0,1]){
          const z=j?1:-1;
          const py=ya+z*dx*k;
          edges[j].push([X+s*(xa-z*dy*k+(47-py)*.081),y0+py*s]);
        }
      }
      const points=[...edges[0],...edges[1].reverse()];
      fill(g,points.map(([x,y])=>[x+.8,y+1.6]),dusk);
      fill(g,points,shape[1]<49?0xffdf9c:0xf0bf73);
      line(g,edges[0],0xfff4d6,.78,.85);
    }
    ix++;
  }
  const mx=x0+525*s,my=y0+66*s;
  box(g,mx,my,22*s,30*s,0xbc3f21);
  for(let j=0;j<2;j++){
    box(g,mx+(4+11*j)*s,my+5*s,2*s,20*s,ivory);
    box(g,mx+5*s,my+(6+j*14)*s,11*s,2*s,ivory);
  }
  box(g,mx+10*s,my+7*s,2*s,18*s,ivory);
}
function inlay(g,r,i){
  const {x,y,width:w,height:h}=r;
  // Brushed highlights along one bevel, dark return on the other.
  for(let j=0;j<5;j++)box(g,x+2,y+2+j*2,w-4,2,0xffeab2,(5-j)*.015);
  box(g,x+3,y+h-5,w-6,3,0x040505,.18);
  for(const z of [-1,1]){
    const a=z===1?x:x+w;
    const edge=(u,v)=>[a+z*u,y+v];
    line(g,[edge(3,14),edge(3,3),edge(21,3)],gold,1,.56);
    line(g,[edge(3,h-14),edge(3,h-3),edge(21,h-3)],gold,1,.44);
    if(!i) continue;
    fill(g,[edge(7,h/2),edge(12,h/2-4),edge(17,h/2),edge(12,h/2+4)],gold,.85);
    if(i===2){
      const q=h/2;
      line(g,[edge(19,q),edge(30,q),edge(35,q-4),edge(42,q-4),edge(38,q)],gold,1,.7);
      line(g,[edge(29,q+3),edge(46,q+3),edge(49,q),edge(65,q)],gold,1,.7);
    }
  }
}
function skyline(g,x,y,w){
  for(const z of [-1,1]){
    const at=(u,v)=>[x+w/2+u*z,y-v];
    const a=w*.11;
    fill(g,[at(0,0),at(a,10),at(1.8*a,6),at(2.6*a,13),at(2.9*a,11),at(4*a,19),at(4.5*a,0)],0x607069,.38);
    for(let i=0;i<3;i++){
      const d=(i+1.7)*a, level=4+i;
      line(g,[at(d,level),at(d,level+13)],gold,1,.7);
      fill(g,[at(d,level+12),at(d-8,level+10),at(d-13,level+12),at(d-8,level+6),at(d,level+5)],gold,.49);
    }
    line(g,[at(0,0),at(2.5*a,6),at(3.3*a,5),at(4.5*a,8)],gold,1,.5);
  }
  const mid=x+w/2;
  coin(g,mid,y-14,12,0xc35231,.94);
  box(g,mid-10,y-14,20,1,ivory,.7);
  for(let k=0;k<2;k++){
    const h=y-12+k*7,v=13+k*4;
    fill(g,[[mid-v,h-2],[mid-6,h-4],[mid,h-7],[mid+6,h-4],[mid+v,h-2],[mid+v+3,h-4],[mid+v,h],[mid-v,h]],0x0f191a);
    box(g,mid-v*.55,h,v*1.1,7,0x0f191a);
    box(g,mid-3,h+1,6,2,gold);
  }
}
// Engraved stamps use a 24-unit sign grid. Unearned ones retain their outline.
const signs={
  rank:[[-8,5,0,0,8,5],[-8,-1,0,-6,8,-1]],
  signature:[[-8,-6,0,-3,8,-6,6,3,0,8,-6,3,-8,-6],[0,-7,0,3]],
  swift:[[4,-8,-6,1,0,1,-3,8,7,-2,1,-2,4,-8]],
  untouched:[[-7,4,0,-8,7,4,0,8,-7,4],[-6,-1,-2,3,7,-5]],
  road:[[-8,7,-8,-2,8,-2,8,7],[-6,-3,-6,-7,6,-7,6,-3],[-3,7,-3,2,3,2,3,7]],
  ring:[[-8,-4,-5,6,5,6,8,-4,3,0,0,-7,-3,0,-8,-4],[-5,3,5,3]],
  expedition:[[-9,5,-3,-4,2,2,5,-1,9,6,-9,6],[-3,-4,-3,-9,4,-7,-3,-6]],
  frontier:[[-6,5,-7,0,-4,-3,-3,0,1,-9,3,-1,6,-4,7,3,2,8,-2,8,-6,5],[-2,6,0,2,2,6]],
  veteran:[[-8,-5,0,-8,8,-5,7,3,0,9,-7,3,-8,-5],[-4,0,-1,4,5,-3]],
  series:[[-8,2,-3,7,7,-4],[-8,-4,-4,0,2,-7]]
};
function stamp(g,x,y,s,key,held,worn){
  const c=held?gold:0x8a7861;
  coin(g,x,y,19*s,held?worn?0x922d1c:0x18463b:0x191c1a);
  const rim=[];
  for(let i=0;i<=8;i++){
    const a=(i+.5)*Math.PI/4;
    rim.push([x+18*s*Math.sin(a),y+18*s*Math.cos(a)]);
  }
  line(g,rim,c,1.5*s);
  for(const path of signs[key]??signs.rank){
    const pts=[];
    for(let i=0;i<path.length;i+=2)pts.push([x+path[i]*s,y+path[i+1]*s]);
    line(g,pts,held?ivory:c,s*1.8);
  }
}
function journey(g,r,{total,at,seal}){
  const y=r.y+r.height/2, mid=r.x+r.width/2;
  const step=Math.min(138,(r.width-60)/(total-1)),left=mid-step*(total-1)/2;
  for(let i=0;i<total-1;i++){
    const x=left+i*step;
    line(g,[[x,y],[x+step,y]],i<at?gold:dusk,1.25,.8);
    for(const a of [-1,1]){
      const u=x+step/2;
      line(g,[[u-4,y+3*a],[u+1,y],[u-4,y-3*a]],gold,1,.48);
    }
  }
  for(let i=0;i<total;i++){
    const x=left+i*step;
    if(i===at)stamp(g,x,y,1.12,seal,true,true);
    else{
      coin(g,x,y,8,i<at?gold:dusk);
      coin(g,x,y,6,0x191e1e);
      if(i<at)line(g,[[x-4,y],[x-1,y+3],[x+4,y-3]],ivory,1.5);
      else coin(g,x,y,2,dusk);
    }
  }
}
export function createMenuArt(layer){
  let node, last, scroll, stop;
  function reset() { last=scroll=null; }
  function clear(){
    stop?.();
    stop=null;
    if(node?.parent)node.parent.removeChild(node);
    node?.dispose();
    node=null;
    reset();
  }
  function update(view,page,lang){
    if(!layer||!view?.visible||!page||!(page.kind==='title'&&!page.help||page.kind==='career'||page.journey)){if(node)clear();return null;}
    const offset=view.scroll?.('page-scroll')?.offset??0;
    if(view===last&&scroll===offset)return node;
    const clip=view.visibleRect('page-scroll');
    if(!clip){clear();return null;}
    if(!node){
      node=new Sprite();
      node.touchEnabled=false;
      node.name='court-engraving';
      layer.addChild(node);
      // Reproject the clip on re-entry even when scroll and page are unchanged.
      stop=observeDisplay(node,{removedFromStage:reset,disposed(){reset();node=stop=null;}});
    }
    // visibleRect is already in Stage units. The UI layer is translated
    // when Play expands a phone viewport. Apply that offset exactly once.
    const origin=layer.globalToLocal(0,0);
    node.x=origin.x;node.y=origin.y;
    const g=node.graphics;g.clear();
    last=view;scroll=offset;
    const visible=b=>b?.height>=46&&b.y>=clip.y-1&&b.y+b.height<=clip.y+clip.height+1;
    if(page.journey){
      const r=view.visibleRect('journey');
      if(visible(r))journey(g,r,page.journey);
      return node;
    }
    if(page.kind==='career'){
      for(const {name,key,held,worn} of page.insignia){
        const r=view.visibleRect(name);
        if(visible(r))stamp(g,r.x+r.width/2,r.y+r.height/2,1,key,held,worn);
      }
      return node;
    }
    const r=view.visibleRect('title-heading');
    if(lang==='zh'&&r&&view.rect('title-heading').height>54&&r.width>260)lettering(g,r);
    for(const id of ['road','expedition','ring','career','continue']){
      if(id==='ring'&&!page.ring||id==='career'&&!page.book||id==='continue'&&!page.saved)continue;
      const b=view.visibleRect(id);
      if(visible(b)){
        inlay(g,b,lang==='zh'?(id==='ring'?2:1):0);
        if(id==='career'&&clip.y+clip.height-b.y-b.height>=33&&!page.hasNote)skyline(g,b.x,b.y+b.height+33,b.width);
      }
    }
    return node;
  }
  return {update,clear};
}
