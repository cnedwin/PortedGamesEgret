// One static circuit outline. Racer markers and the direction pointer are
// separate retained shapes, moved in world coordinates as each kart advances.
import { DisplayObjectContainer, Shape } from '@egret/engine';
import { RACERS } from '../data.mjs';
import { INK, MINT, PAPER, GOLD, RED } from './race-art.mjs';

export const MAP_SIZE=168;
export function mapProjection(track,size=MAP_SIZE,pad=6){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<track.count;i++){
    minX=Math.min(minX,track.px[i]);maxX=Math.max(maxX,track.px[i]);
    minZ=Math.min(minZ,track.pz[i]);maxZ=Math.max(maxZ,track.pz[i]);
  }
  const zoom=(size-pad*2)/Math.max(1,maxX-minX,maxZ-minZ),
    x=world=>size/2+(world-(minX+maxX)/2)*zoom,
    y=world=>size/2+(world-(minZ+maxZ)/2)*zoom;
  return {x,y};
}

export function createRaceMinimap(parent,scope,track){
  const root=scope.use(new DisplayObjectContainer()),path=scope.use(new Shape());
  parent.addChild(root);root.addChild(path);
  let {x,y}=mapProjection(track,MAP_SIZE,13),trial=false,active=0,updates=0;
  function drawCircuit(){
    const g=path.graphics.clear();
    const step=Math.max(1,Math.ceil(track.count/124)),sx=x(track.px[0]),sy=y(track.pz[0]);
    // Leave the scene visible through the centre. The jade silhouette keeps
    // the ivory route and small markers legible against both road and sky.
    for(const [width,color,alpha] of [[16,INK,.68],[10,INK,1],[6,MINT,1],[3,PAPER,1]]){
      g.lineStyle(width,color,alpha,{caps:'round',joints:'bevel'}).moveTo(sx,sy);
      for(let i=step;i<track.count;i+=step)g.lineTo(x(track.px[i]),y(track.pz[i]));
      g.lineTo(sx,sy).lineStyle(0);
    }
    g.beginFill(INK).drawRect(sx-4,sy-9,8,18).endFill()
      .beginFill(GOLD).drawRect(sx-2,sy-8,4,16).endFill();
    if(trial){
      // Two intermediate timing lines. The gold finish marks the third.
      for(const fraction of [1/3,2/3]){
        const p=track.sample(track.length*fraction,0,{});
        g.lineStyle(2,INK).beginFill(GOLD).drawCircle(x(p.x),y(p.z),5).endFill().lineStyle(0);
      }
    }
  }
  drawCircuit();
  const dots=RACERS.map(racer=>{
    const dot=scope.use(new Shape());dot.visible=false;root.addChild(dot);
    dot.graphics.lineStyle(1.8,INK).beginFill(racer.body).drawCircle(0,0,4.5).endFill().lineStyle(0);
    return dot;
  });
  const arrow=scope.use(new Shape());
  arrow.graphics.beginFill(INK,.85).drawCircle(0,0,10).endFill()
    .lineStyle(2.3,PAPER,1,{joints:'round'}).beginFill(RED)
    .moveTo(0,11).lineTo(-7.5,-7).lineTo(0,-4).lineTo(7.5,-7).lineTo(0,11).endFill().lineStyle(0);
  arrow.visible=false;root.addChild(arrow);
  function reset(){
    for(const dot of dots)dot.visible=false;
    active=0;arrow.visible=false;
  }
  function setTrial(on){
    if(trial===on)return;
    trial=on;
    // In a solo race reuse the first opponent slot for a hollow ghost marker.
    const g=dots[0].graphics.clear();
    if(on){
      g.lineStyle(3,INK).drawCircle(0,0,6.5)
        .lineStyle(2.5,0x84dcff).drawCircle(0,0,5).lineStyle(0);
    }else g.lineStyle(1.8,INK).beginFill(RACERS[0].body).drawCircle(0,0,4.5).endFill().lineStyle(0);
    reset();drawCircuit();
  }
  return {
    root,
    rect(left,top,size){root.x=left;root.y=top;root.scaleX=root.scaleY=size/MAP_SIZE;},
    reset,
    setTrack(next){
      if(next===track)return;
      track=next;
      ({x,y}=mapProjection(track,MAP_SIZE,13));
      reset();drawCircuit();
    },
    update(game){
      const human=game.human;
      let present=0;
      setTrial(!!game.trial);
      if(trial){
        const ghost=game.trialData?.ghost;
        if(ghost){dots[0].x=x(ghost.x);dots[0].y=y(ghost.z);present=1;}
      }else for(const kart of game.karts){
        if(kart===human)continue;
        const dot=dots[kart.racer];
        if(!dot)continue;
        present|=1<<kart.racer;
        dot.x=x(kart.x);dot.y=y(kart.z);
      }
      if(present!==active){
        for(let i=0;i<dots.length;i++)dots[i].visible=!!(present&(1<<i));
        active=present;
      }
      if(human){
        arrow.x=x(human.x);arrow.y=y(human.z);arrow.rotation=-human.heading*180/Math.PI;arrow.visible=true;
      }else arrow.visible=false;
      updates++;
    },
    info:()=>({trackShapes:1,markerPool:dots.length+1,updates})
  };
}
