import {direction,distance} from './chapter.mjs';

export const falls={
  cue:'torrent',break:['双翼离散','Wings divided'],
  phases:[
    ['蛮蛮合飞 · 避开交点','Paired flight · Leave the crossing'],
    ['双翼回旋 · 提防水环','Banking wings · Watch the ring'],
    ['斜瀑夹击 · 跨过水线','Forking falls · Cross the streams'],
    ['飞瀑倒卷 · 留意末浪','Reverse falls · Watch the last wave'],
  ],
  attack(s,e,d,cast){
    const p=s.player,sign=e.moveNo%2?1:-1;
    const offset=k=>({x:e.x+Math.cos(e.angle)*k,z:e.z-Math.sin(e.angle)*k});
    switch(e.kind){
      case 'kui':{
        const split=s.drained||s.power===0;
        const first=1.11-s.phase*.05;
        // Each bird owns one lane. Only simultaneous lanes can converge;
        // a diverted river has two separate beats and no central flood.
        for(const side of [sign,-sign]){
          const origin=offset(side*2.1),later=split&&side!==sign;
          cast('line',origin,1.04,first+(later?.62:0),19,later?2:1,
            {side,angle:direction(origin,p),length:Math.min(27,distance(origin,p)+4.6)});
        }
        if(!split){
          if(s.phase%2)cast('circle',p,3.12,first+.62,19,2,{merge:true});
          else cast('ring',p,4.52,first+.62,18,2,{merge:true});
        }
        if(s.phase>=3&&s.power!==0){
          const side=sign,a=e.angle+side*Math.PI/2;
          cast('line',{x:p.x-Math.sin(a)*6,z:p.z-Math.cos(a)*6},1.12,first+1.24,17,3,{side,angle:a,length:12});
        }
        if(s.phase===4)cast('ring',e,5.55,first+1.85,21,4,{side:-sign});
        break;
      }
      case 'turtle':
        cast('ring',e,Math.max(2.2,Math.min(8,d)),.94,17);
        if(e.phase===2)cast('circle',e,3.38,1.56,14,2);
        break;
      case 'fish':
        for(const side of [sign,-sign]){
          const origin=offset(side*2.35);
          cast('line',origin,.91,side===sign?.84:1.44,15,side===sign?1:2,{side,angle:direction(origin,p),length:14});
        }
        if(e.phase===2)cast('circle',p,2.23,2.03,14,3);
        break;
      case 'wing':
        cast('circle',p,2.28,.88,16);
        if(e.phase===2)cast('ring',p,4.4,1.52,14,2);
        break;
      case 'archer':cast('line',e,.78,.83,10,1,{length:13});break;
      case 'brute':
        if(d>2.65)cast('line',e,1.23,.89,15,1,{length:6.33});
        else cast('circle',e,3.4,.93,14);
        break;
      default:cast('circle',p,e.elite?1.91:1.55,.68,e.elite?12:8);
    }
  },
};
