import {direction,distance} from './chapter.mjs';
import {roomsFor} from './level.mjs';

export const gorge={
  cue:'pounce',break:['断扑','Pounce broken'],
  phases:[
    ['听击石声 · 横身避扑','Stone taps · Sidestep the pounce'],
    ['折返追猎 · 留意第二声','Backtrack · Listen for the next tap'],
    ['赤崖连扑 · 脱离折线','Cliff hunt · Leave the zigzag'],
    ['五尾俱动 · 末扑后远离','Five tails · Clear the last landing'],
  ],
  attack(s,e,d,cast){
    const p=s.player,odd=e.moveNo%2===1;
    switch(e.kind){
      case 'kui':{
        // The whole zigzag is fixed before the first stone tap. Each
        // landing becomes the next takeoff, never a new aim at the hero.
        const limit=roomsFor(s)[e.room].r-e.radius-.03;
        const count=Math.max(1,Math.min(4,s.phase+1)-Number(s.drained)-Number(s.power===0));
        const first=1.08-s.phase*.05,interval=s.power===0?.78:.64;
        let start=e;
        for(let i=0;i<count;i++){
          const angle=direction(start,p)+(i?(i%2===1?1:-1)*(odd?.31:-.31):0);
          const length=distance(start,p)+3.75;
          const x=start.x+Math.sin(angle)*length-e.homeX,z=start.z+Math.cos(angle)*length-e.homeZ;
          const scale=Math.min(1,limit/(Math.hypot(x,z)||1));
          let end={x:e.homeX+x*scale,z:e.homeZ+z*scale};
          // At the wall, turn back into the arena instead of a zero-length dive.
          if(distance(start,end)<1.5)end={x:e.homeX,z:e.homeZ};
          cast('line',start,1.2,first+i*interval,i?16:22,i+1,
            {angle:direction(start,end),length:distance(start,end),travel:true});
          start=end;
        }
        if(s.phase===4)cast('circle',start,4.25,first+count*interval,20,count+1);
        break;
      }
      case 'turtle':
        cast('line',e,1.53,.95,17,1,{length:14});
        if(e.phase===2)cast('ring',p,3.95,1.54,14,2);
        break;
      case 'fish':
        cast('circle',p,2.28,.97,17);
        if(e.phase===2)cast('circle',e,3.46,1.63,15,2);
        break;
      case 'wing':
        for(let i=0;i<=e.phase;i++){
          const a=e.angle+(odd?1:-1)*i*1.1;
          cast('line',{x:p.x-5*Math.sin(a),z:p.z-5*Math.cos(a)},.83,.82+i*.58,14,i+1,{angle:a,length:10});
        }
        break;
      case 'archer':cast('circle',p,1.6,.91,10);break;
      case 'brute':cast('line',e,1.18,.88,14,1,{length:6.5});break;
      default:cast('line',e,e.elite?1.05:.81,.63,e.elite?12:8,1,{length:3.8});
    }
  },
};
