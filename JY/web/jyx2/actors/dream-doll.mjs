import { quatFromEuler } from '@egret/engine/world3d';
import { blend, curve, loom, porcelain, side, sides, smooth, turn } from './dream-loom.mjs';
import { keyframes } from './dream-motion.mjs';

// The home figure is the little red bell-shaped cloth doll. Its head sits
// just above the flared sleeves, with two ink stitches and a striped cap.
export function makeDoll() {
  const g=loom('軟體娃娃',.01), {loft,joint,jewel,strand}=g;
  const cream=0xecebd9, scarlet=0xb52c2d, indigo=0x593d72, blue=0x77b0ca, hem=0x79212a;
  joint('Body',null,0,30,0);
  joint('Head','Body',0,48,0);
  joint('Bobble','Head',0,71,0);
  joint('Bell','Body',0,23,0);
  loft([[0,26,4],[1,25.74,4.33],[2.1,25.42,4.91],[3,24.9,5.21,0,0,1,hem],
    [4,24.38,5.32],[13,21.2,6.03],[25,17.3,6.49],[36,14.62,7.7],
    [42,15.12,8.1],[46.7,12.2,8.03],[49,6.74,5.54]],scarlet,
    y=>blend('Bell','Body',smooth((y-3)/30)),32,([x,y,z],a,j,c,b)=>
      [[x,y,z+.55*Math.cos(7*a)],c,b,.82+.18*Math.cos(7*a)]);
  for(const s of sides) {
    const d=side(s);
    joint(d+'Arm','Body',s*12,42,0);
    joint(d+'Hand',d+'Arm',s*30,44,0);
    strand([[s*9,41,0,6],[s*18,42,0,5.43],[s*24,43,0,6.01],[s*28,44,0,6.7],[s*28.4,44,0,3.5]],
      t=>t>.74?hem:scarlet,t=>blend('Body',d+'Arm',smooth(t*2.6)),14,12,.8);
    strand([[s*26,43.9,0,3.6],[s*31,44.44,0,3.94],[s*37,46.9,0,3.11],[s*41,47.4,0,1.6],[s*41.7,47,0,.2]],
      cream,t=>blend(d+'Arm',d+'Hand',smooth(t*2.12)),12,11,.74);
    jewel(4.97*s,55.4,14.57,1.31,3.46,1.42,0x1a1723,'Head',12,7);
    jewel(4.97*s-.31,56.69,15.85,.31,.55,.27,porcelain,'Head',6,4);
    jewel(9.26*s,52,11.91,1.97,.8,.86,0xe2a594,'Head');
  }
  jewel(0,56.59,0,16.16,12.9,15.2,cream,'Head',30,16);
  loft([[63.3,15.6,14.55],[64.68,18,16.3],[65.5,23.24,21.7],[66.27,23.12,21.58],
    [67.9,17.01,15.67],[70.42,12,11.2],[72.45,4,3.42],[72.91,.51,.48]],indigo,'Head',48,
    (p,a,j,c,b)=>[p,j===2?porcelain:Math.floor(8*a/Math.PI+.02)%2?blue:c,b,.69+.067*j]);
  strand([[0,70.6,0,.86],[0,76,.09,.61],[0,81.33,.14,.41]],indigo,'Bobble');
  jewel(0,81.67,0,3.02,2.9,2.92,porcelain,'Bobble',12,7);
  const jump=[0,7.5,26.7,53.1,81.8,108.2,127.6,135.2,135.2,118.7,81.1,40.4,14.9,12.8,12.8,12.8,0].map(h=>[h]);
  const clips=[['idle',1],['appear',4],['address',59/60]].map(([name,duration])=>{
    const hello=name==='address', fly=name==='appear', rot=(x,y,z)=>quatFromEuler([],x,y,z);
    const steps=fly?48:16;
    return keyframes(name,duration,Array.from({length:steps+1},(_,i)=>i/steps),t=>{
      const wave=Math.sin(t*turn), up=Math.sin(Math.PI*t)**2;
      const height=fly?Math.min(135.2,curve(jump,t)[0]):0;
      const p={
        'Body.position':[0,.3+height*.01+.26*Math.abs(.036*wave-.056*wave),0],
        Body:rot(0,fly?turn*2*smooth(t):0,.036*wave),
        Head:rot(.045*wave+(hello?.41*up:0),.14*wave,hello?-.2*up:0),
        Bobble:rot(.13*wave,0,.24*Math.sin(turn*t-.62)),
        Bell:rot(.09*wave,.15*wave,-.056*wave),
      };
      for(const s of sides){
        p[side(s)+'Arm']=rot(-.12*up,0,s*(.073*wave+(fly?.42*up:hello?(s<0?1.04:.34)*up:0)));
        p[side(s)+'Hand']=rot(0,0,s*(.12*wave+(hello?Math.sin(turn*3*t)*.68*up:0)));
      }
      return p;
    });
  });
  return g.finish(clips);
}
