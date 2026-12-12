export const city={
  cue:'ember',break:['余烬熄灭','Embers quenched'],
  phases:[
    ['毕方点火 · 迎火穿隙','Ignition · Cross the trail'],
    ['双向蔓延 · 别沿火线跑','Spreading flame · Move across it'],
    ['回燃 · 勿返旧地','Flashover · Keep off the spark'],
    ['焚城 · 提防外圈火墙','Inferno · Clear the outer wall'],
  ],
  attack(s,e,d,cast){
    const p=s.player,sign=e.moveNo%2?1:-1;
    const a=e.angle+(sign>0?Math.PI/2:0);
    const along=n=>({x:p.x+n*Math.sin(a),z:p.z+n*Math.cos(a)});
    switch(e.kind){
      case 'kui':{
        // Fires creep from a single seed. Diverting the street fire
        // removes the opposite branch; sealing it shortens the trail.
        const first=1.11-.05*s.phase,interval=s.power===0?.77:.59;
        const steps=s.power===0?1:2;
        cast('circle',p,2.42,first,21);
        for(let i=1;i<=steps;i++){
          const t=first+i*interval;
          cast('circle',along(sign*3.76*i),2.07,t,16,i+1);
          if(s.phase>=2&&!s.drained&&s.power!==0)
            cast('circle',along(-sign*3.76*i),2.07,t,16,i+1);
        }
        if(s.phase>=3)cast('circle',p,3,first+(steps+1)*interval,19,steps+2);
        if(s.phase===4)cast('ring',p,5.15,first+(steps+2)*interval,20,steps+3);
        break;
      }
      case 'turtle':
        cast('circle',e,3.9,.91,16);
        if(e.phase===2)cast('ring',e,5.9,1.58,15,2);
        break;
      case 'fish':
        for(let i=0;i<=e.phase;i++){
          const offset=i===0?0:i===1?3.55:-3.55;
          cast('circle',along(offset),1.95,.85+.57*i,15,i+1);
        }
        break;
      case 'wing':
        cast('line',e,1.23,.82,16,1,{length:14});
        if(e.phase===2)for(const side of [-1,1])
          cast('line',e,.97,1.46,14,2,{length:14,angle:e.angle+side*.72});
        break;
      case 'archer':cast('circle',p,1.97,.97,11);break;
      case 'brute':cast('ring',e,Math.max(1.88,d),.95,14);break;
      default:cast('circle',e,e.elite?2.7:2.23,.69,e.elite?12:8);
    }
  },
};
