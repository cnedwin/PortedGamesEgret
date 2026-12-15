import {emit} from './chapter.mjs';

function cycle(s,e,d,cast){
  const p=s.player,day=e.moveNo%2===1;
  const first=1.16-s.phase*.05,gap=s.power===0?.84:.63;
  emit(s,'sunTurn',e,{day,phase:s.phase,duration:first+(s.foresight?.3:0)});
  if(day){
    // Noon opens along the dragon's gaze. Its heat then rolls outward.
    cast('line',e,1.49,first,23,1,{length:Math.min(28,d+5),day});
    cast('ring',e,4.4,first+gap,17,2,{day});
    if(s.phase>=2&&!s.drained)cast('ring',e,7.85,first+gap*2,17,3,{day});
  }else{
    // At night the direction reverses. Frost contracts to the footprint.
    const radius=Math.max(3.25,d);
    cast('ring',e,radius,first,21,1,{day});
    cast('circle',p,2.58,first+gap,18,2,{day});
    if(s.phase>=2&&!s.drained)cast('circle',e,3.88,first+gap*2,17,3,{day});
  }
  if(s.phase>=3&&s.power!==0){
    const a=e.angle+Math.PI/2;
    cast('line',{x:p.x-7*Math.sin(a),z:p.z-7*Math.cos(a)},1.19,first+gap*3,19,4,{day,length:14,angle:a});
  }
  // The last eclipse reverses element after a complete, visible beat.
  if(s.phase===4){
    if(day)cast('circle',p,3.24,first+gap*4,21,5,{day:false});
    else cast('ring',p,4.58,first+gap*4,21,5,{day:true});
  }
}

export const night={
  cue:'eclipse',break:['寒暑暂息','Seasons stilled'],
  phases:[
    ['烛阴开眼 · 昼散夜收','Eyes open · Heat spreads, frost gathers'],
    ['寒暑交织 · 看清内外','Changing seasons · Read the rings'],
    ['日月横断 · 穿过龙息','Crosswind · Evade the breath'],
    ['开天辟地 · 末击反转','Creation · The final strike reverses'],
  ],
  attack(s,e,d,cast){
    const p=s.player,day=e.moveNo%2===1;
    switch(e.kind){
      case 'kui':cycle(s,e,d,cast);break;
      case 'turtle':
        cast('circle',e,3.98,.97,18,1,{day:false});
        if(e.phase===2)cast('circle',p,2.46,1.56,15,2,{day:false});
        break;
      case 'fish':
        cast('line',e,1.4,.86,17,1,{day:true,length:14});
        if(e.phase===2)cast('ring',e,4.65,1.47,16,2,{day:true});
        break;
      case 'wing':
        cast('ring',e,Math.max(2.3,d),.94,17,1,{day:false});
        if(e.phase===2){
          cast('circle',p,2.18,1.56,15,2,{day:true});
          cast('ring',p,4.56,2.18,14,3,{day:false});
        }
        break;
      case 'archer':cast('circle',p,1.9,.92,12,1,{day});break;
      case 'brute':
        if(day)cast('line',e,1.32,.9,16,1,{day,length:6.75});
        else cast('ring',e,Math.max(1.7,d),.9,15,1,{day});
        break;
      default:cast('line',e,e.elite?1.03:.89,.68,e.elite?13:9,1,{day,length:4.45});
    }
  },
};
