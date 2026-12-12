// Three banks of heads inherit the order of the fallen guardians.
// Unvisited banks remain in natural order so a one-key run is playable.
export function venomOrder(order){
  const first=String(order??'').split('').map(Number).filter(n=>n>=1&&n<=3);
  return [...new Set([...first,1,2,3])];
}

function heads(s,e,d,cast){
  const p=s.player,order=venomOrder(s.slayerOrder);
  const first=1.13-s.phase*.04;
  const waves=Math.min(3,s.phase),gap=s.power===0?.8:.6;
  for(let i=0;i<waves;i++){
    const bank=order[(i+e.moveNo-1)%3];
    const sides=s.power===0?[0]:s.drained?[0,(e.moveNo+i)%2?1:-1]:[0,-1,1];
    for(const side of sides){
      const t=first+i*gap,beat=i+1;
      const mark={head:(bank-1)*3+1+side,lead:side===0};
      if(bank===1){
        // Crocodile: three straight jets, fanning out from the open jaws.
        cast('line',e,side?.84:1.08,t,18,beat,{...mark,length:Math.max(17,d+2),angle:e.angle+side*.69});
      }else if(bank===2){
        // Asp: cut off a lateral retreat, leaving the radial lane clear.
        const point={x:p.x+side*4.1*Math.cos(e.angle),z:p.z-side*4.1*Math.sin(e.angle)};
        cast('circle',point,1.98,t,17,beat,mark);
      }else{
        // Bat: rake across the standing point in three parallel sweeps.
        const a=e.angle+Math.PI/2;
        const point={x:p.x+side*3.94*Math.sin(e.angle)-6*Math.sin(a),z:p.z+side*3.94*Math.cos(e.angle)-6*Math.cos(a)};
        cast('line',point,.88,t,18,beat,{...mark,length:12,angle:a});
      }
    }
  }
  if(s.phase===4||s.power!==0&&!s.drained)
    cast('circle',p,s.phase===4?3.65:2.72,first+waves*gap,19,waves+1,{pool:true});
}

export const marsh={
  cue:'venom',break:['毒首退散','Venom dispersed'],
  phases:[
    ['相柳吐瘴 · 旧地留毒','Venom · Leave your old footprint'],
    ['双首接续 · 留意换向','Two broods · Watch the change in direction'],
    ['三首齐动 · 穿过毒隙','Three broods · Move between the jets'],
    ['洪荒毒泽 · 勿回原位','Poison flood · Keep moving'],
  ],
  attack(s,e,d,cast){
    const p=s.player;
    switch(e.kind){
      case 'kui':heads(s,e,d,cast);break;
      case 'turtle':
        cast('line',e,1.31,.94,18,1,{length:14});
        if(e.phase===2)for(const side of [-1,1])cast('line',e,.98,1.52,15,2,{length:15,angle:e.angle+side*.62});
        break;
      case 'fish':
        cast('circle',p,2.22,.9,17);
        if(e.phase===2)for(const side of [-1,1])
          cast('circle',{x:p.x+side*4.1*Math.cos(e.angle),z:p.z-side*4.1*Math.sin(e.angle)},1.91,1.48,16,2);
        break;
      case 'wing':{
        const a=e.angle+Math.PI/2;
        cast('line',{x:p.x-6*Math.sin(a),z:p.z-6*Math.cos(a)},1.04,.81,16,1,{length:12,angle:a});
        if(e.phase===2)cast('circle',p,2.58,1.42,15,2,{pool:true});
        break;
      }
      case 'archer':cast('circle',p,1.79,.91,11,1,{pool:true});break;
      case 'brute':cast('line',e,1.29,.93,15,1,{length:6.75});break;
      default:cast('circle',p,e.elite?2.03:1.66,.71,e.elite?13:9);
    }
  },
};
