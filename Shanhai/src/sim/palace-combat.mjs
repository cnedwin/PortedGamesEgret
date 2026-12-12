import {distance} from './chapter.mjs';
import {roomsFor} from './level.mjs';

// Read the traditional Lo Shu square in numeric order. Cell IDs are
// row-major so their ground marks can be drawn directly by the stage.
const luoshu=[7,2,3,0,4,8,5,6,1];
const centre=(room,id)=>({x:room.x+4*(id%3-1),z:room.z+4*(Math.floor(id/3)-1)});
const axis=x=>Math.max(-1,Math.min(1,Math.round(x/4)))+1;

function nineGates(s,e,cast){
  const p=s.player,room=roomsFor(s)[e.room];
  const target=axis(p.x-room.x)+3*axis(p.z-room.z);
  const step=e.moveNo%2?1:-1;
  const start=luoshu.indexOf(target);
  const order=luoshu.map((_,i)=>luoshu[(start+9+step*i)%9]);
  // A gate under the beast cannot serve as an escape. Reserve the last
  // unobstructed one as the exit before scheduling any damaging cell.
  const exit=order.findLast(cell=>cell!==target&&distance(centre(room,cell),e)>e.radius+.65);
  const sequence=order.filter(cell=>cell!==exit);
  const first=1.17-s.phase*.04,gap=s.power===0?.86:.61;
  const perBeat=s.drained?2:3,count=Math.min(8,Math.min(3,s.phase+1)*perBeat);
  for(let i=0;i<count;i++){
    const cell=sequence[i],beat=1+Math.floor(i/perBeat);
    cast('circle',centre(room,cell),2.08,first+(beat-1)*gap,beat===1?20:16,beat,
      {cell,exit,lead:i%perBeat===0});
  }
  // Standing on the rim calls a pursuing star. It never covers the gate.
  if(distance(room,p)>6.1&&distance(centre(room,exit),p)>3.2)cast('circle',p,2.37,first,21,1,{exit});
  if(s.phase===4)cast('ring',centre(room,exit),5,first+3*gap,20,4,{exit,lead:true});
}

export const palace={
  cue:'palace',break:['星序已断','Star sequence broken'],
  phases:[
    ['陆吾启阵 · 寻空宫','Nine Gates · Seek an empty square'],
    ['星移三拍 · 提前换位','Three beats · Move early'],
    ['九尾逆转 · 生门移位','Reversal · Find the new gate'],
    ['天门落星 · 守住生门','Falling stars · Hold the gate'],
  ],
  attack(s,e,d,cast){
    const p=s.player;
    switch(e.kind){
      case 'kui':nineGates(s,e,cast);break;
      case 'turtle':
        cast('circle',p,2.21,.95,17);
        if(e.phase===2)for(const sign of [-1,1])cast('circle',{x:p.x+sign*4,z:p.z},2.08,1.51,15,2);
        break;
      case 'fish':
        cast('ring',e,Math.max(2.35,Math.min(8,d)),.92,17);
        if(e.phase===2)cast('ring',e,Math.max(3.45,d+3),1.55,16,2);
        break;
      case 'wing':
        for(let i=0;i<=e.phase;i++){
          const a=Math.PI/4*(i+e.moveNo);
          cast('line',{x:p.x-6*Math.sin(a),z:p.z-6*Math.cos(a)},.92,.87+i*.55,15,i+1,{length:12,angle:a});
        }
        break;
      case 'archer':cast('circle',p,1.84,.89,11);break;
      case 'brute':cast('ring',e,Math.max(1.65,d),.91,15);break;
      default:cast('circle',e,e.elite?2.86:2.31,.67,e.elite?12:9);
    }
  },
};
