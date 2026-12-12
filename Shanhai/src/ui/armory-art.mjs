// Egret overlay motifs. One unit is 1/20 of the requested radius. The
// caller owns the backing plate, so the cutouts also work on dark banners.
import {ink,gold,pale} from './ornament.mjs';

const round={caps:'round',joints:'round'};
function brush(g,x,y,r,c){
  const k=r/20;
  function path(width,tone,alpha,points){
    const fill=width===0;
    if(fill)g.beginFill(tone,alpha);
    else g.lineStyle(Math.max(.86,k*width),tone,alpha,round);
    g.moveTo(x+points[0]*k,y+points[1]*k);
    for(let i=2;i<points.length;i+=2)g.lineTo(x+points[i]*k,y+points[i+1]*k);
    if(fill)g.endFill();
    else g.lineStyle(0);
  }
  return {
    plate:(...p)=>{path(2.9,ink,.94,[...p,p[0],p[1]]);path(0,c,1,p)},
    cut:(...p)=>path(0,ink,.68,p),
    edge:(...p)=>path(1.1,pale,.89,p),
    groove:(...p)=>path(1.6,ink,.91,p),
    thread:(...p)=>path(1.7,c,.96,p),
    nail:(u,v,w=1.3)=>g.beginFill(pale,.96).drawCircle(x+u*k,y+v*k,w*k).endFill()
  };
}

export function gearIcon(g,slot,x,y,r,color=gold){
  const {plate,cut,edge,groove,nail}=brush(g,x,y,r,color);
  if(slot===0){
    // Bracer with overlapping scales and a raised central spine.
    plate(-4,-16,12,-10,11,-6,9,-5,3,11,3,14,-4,17,-14,10,-12,6,-6,-11,-6,-14);
    cut(4,-10,10,-7,1,13,-4,15,-6,11);
    groove(-5,-11,10,-5,-1,-1,-8,-8);
    groove(-9,-3,-3,4,7,0);
    groove(-11,2,-5,9,5,5);
    groove(-12,7,-5,13,3,10);
    edge(-5,-14,10,-9);
    edge(-5,-10,-11,6,-5,11);
    nail(-1,-5,1.55);nail(-9,11);
  }else if(slot===1){
    // Raised collar, paired lamellar shoulders and a bronze heart mirror.
    plate(-10,-10,-5,-13,-5,-16,5,-16,5,-13,10,-10,9,4,12,12,5,15,0,12,-5,15,-12,12,-9,4);
    cut(-5,-13,5,-13,0,-6);
    cut(0,-5,10,-9,7,5,10,11,4,13,0,9);
    for(const d of [-1,1]){
      plate(7*d,-11,13*d,-9,18*d,-2,12*d,0,8*d,-4);
      edge(8*d,-10,12*d,-8,15*d,-4);
      groove(2*d,2,8*d,-1);
      groove(0,8,9*d,5);
      groove(0,9,0,12,7*d,9);
    }
    plate(0,-7,5,-2,0,4,-5,-2);
    edge(-4,-2,0,-6,3,-3);
    nail(0,-2);
  }else if(slot===2){
    // Bound shin, ankle guard and turned-up cloud toe.
    plate(-12,-13,2,-17,4,-12,2,-10,3,1,9,6,16,4,15,10,10,14,-11,14,-13,10,-10,4,-10,-9);
    cut(-8,-8,-2,-10,0,3,7,8,-7,8,-10,11);
    groove(-10,-8,3,-12);
    groove(-10,-4,-4,0,2,-5);
    groove(-10,1,-4,5,2,0);
    groove(-11,10,9,10,14,8);
    edge(-11,-12,1,-16,3,-13);
    edge(2,-7,2,1,9,7,15,5);
    nail(-4,5);
  }
}

export function runeIcon(g,id,x,y,r,color=gold){
  const {plate,edge,cut,thread,groove,nail}=brush(g,x,y,r,color);
  switch(id){
    case 0: // Slab split along a fault.
      plate(-16,4,-11,-7,1,-15,-4,-3,1,0,-8,13,-14,9);
      plate(5,-12,13,-6,16,6,6,15,-4,14,6,0,1,-3);
      cut(-15,4,-9,2,-7,10,-9,12,-14,8);
      cut(1,12,10,2,15,6,6,14);
      edge(-15,3,-10,-6,-2,-12);
      edge(6,-10,12,-5,10,1);
      nail(-12,-11);break;
    case 1: // Forked, descending lightning.
      plate(3,-18,13,-16,1,-3,13,-5,-9,18,-2,3,-14,5);
      cut(0,-1,10,-4,-6,14,3,1);
      edge(-12,3,4,-17,10,-16);
      thread(-14,-3,-5,-13);
      thread(13,2,6,11);break;
    case 2: // A wave rolling back on itself.
      plate(-17,4,-11,-8,-5,-13,3,-15,12,-11,16,-4,9,-7,3,-6,0,-1,3,4,10,4,15,0,12,8,5,13,-4,15,-13,10,-6,9,-3,6,-7,2);
      cut(-13,1,-6,-8,2,-10,-4,-5,-5,0,-8,-1);
      edge(-14,-1,-8,-10,1,-14,8,-12);
      edge(-1,10,6,9,11,6);
      nail(7,-1,1.85);break;
    case 3: // A rising drop and twin streams.
      plate(1,-18,4,-9,10,2,9,9,4,14,-3,14,-9,9,-10,3,-6,-5);
      cut(2,-7,8,3,6,9,0,12,-4,9,0,8,3,3);
      edge(-8,5,-8,1,0,-13);
      thread(-14,-6,-16,2,-13,9,-8,14);
      thread(12,-7,16,0,15,6);
      nail(-4,5);break;
    case 4: // Bronze thunder drum with two resonating strokes.
      plate(0,-14,9,-7,9,6,0,14,-9,6,-9,-7);
      cut(0,-10,7,-5,7,4,0,10,-7,4,-7,-5);
      thread(4,-4,0,-7,-4,-4,-4,3,0,6,4,3,4,0,0,0);
      for(const d of [-1,1]){
        thread(11*d,-10,15*d,-5,15*d,5,11*d,10);
        edge(16*d,-8,18*d,-3,18*d,3,16*d,8);
      }
      nail(0,0);break;
    case 5: // A swept feather with two split vanes.
      plate(-15,8,-10,-2,2,-12,17,-10,10,-4,3,-3,12,-2,4,4,-4,4,3,6,-6,11,-14,11);
      groove(-13,9,-5,0,7,-7);
      edge(-11,1,2,-11,14,-10);
      thread(-15,6,-17,12,-12,15,-5,15,8,9);
      edge(8,5,16,1);break;
  }
}
