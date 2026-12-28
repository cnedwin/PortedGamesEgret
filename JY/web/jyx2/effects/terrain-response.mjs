import { Wash } from './dream-brush.mjs';
import { washBatch } from './dream-world.mjs';
import { technique } from './dream-techniques.mjs';

const snow=[0x769ab7,0xe3f7ff,0xffffff];
const blossom=[0x97384d,0xffb7ba,0xffe7db];
const reed=[0x413718,0xadbc53,0xffdf87];
const water=[0x23757d,0x99eadb,0xeaffff];
const dust=[0x482c1b,0xcf9a68,0xffe1ab];
const indoor=[0x48271a,0xc38947,0xffda7f];
const pigment=[snow,reed,reed,dust,dust,dust,reed,blossom,dust,water,dust,blossom,water,
  water,indoor,indoor,dust,dust,dust,indoor,indoor,dust,dust,dust,reed,indoor];

// One short-lived stream in world coordinates. The model retains impact objects
// until their own decay completes. Weak identity prevents repeated bursts on
// high-refresh screens or a redraw of the same tick after changing orientation.
export function terrainResponse(scene, field) {
  const colours=pigment[field] ?? dust;
  const seen=new WeakSet(), marks=[], wash=new Wash();
  let stream, walker, lastFrame=-1, step=0, px=0, pz=0;
  function puff(x,z,dx,dz,force,frame) {
    if (marks.length>=18) marks.shift();
    marks.push({x,z,dx,dz,force,frame,side:step%2 ? 1 : -1});
  }
  function print(mark,age) {
    const {x,z,dx,dz,side}=mark, length=Math.hypot(dx,dz)||1;
    const u=dx/length,v=dz/length;
    const alpha=.58*Math.min(1,(180-age)/65);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4,w=Math.cos(a)*.07,d=Math.sin(a)*.168;
      const cx=x+v*side*.092, cz=z-u*side*.092;
      const tip=wash.vertex(cx,.016,cz,colours[0],alpha);
      const point=t=>wash.vertex(cx+u*t[1]+v*t[0],.016,cz+v*t[1]-u*t[0],0xabc8d7,alpha*.3);
      const b=a+Math.PI/4;
      wash.tri(tip,point([w,d]),point([Math.cos(b)*.07,Math.sin(b)*.168]));
    }
  }
  function scatter(m,t) {
    const hit=m.force>0, petals=colours===blossom||colours===reed;
    const count=hit ? 18 : 6;
    for(let i=0;i<count;i++) {
      const a=i*2.4+m.frame*.59, h=.5+.5*Math.sin(i*7.38+m.frame);
      const r=(.1+t*(.65+h*.94))*(hit ? m.force : .37);
      const x=m.x+Math.cos(a)*r,z=m.z+Math.sin(a)*r;
      const y=.024+4*t*(1-t)*(hit ? .19+.67*h : .07+.13*h);
      const width=(petals?.065:.043)*(.7+h)*(hit?1:.68);
      const u=width*Math.cos(a+t*6),v=width*Math.sin(a+t*6),w=width*(petals?.84:.59);
      const alpha=(1-t*t)*(petals?.95:.78);
      const k=wash.vertex(x-u,y,z-v,colours[0],alpha);
      wash.vertex(x-v*.53,y+w,z+u*.53,colours[2],alpha);
      wash.vertex(x+u,y-.032,z+v,colours[1],alpha);
      wash.vertex(x+v*.55,y-w*.52,z-u*.55,colours[1],alpha);
      wash.tri(k,k+1,k+2); wash.tri(k,k+2,k+3);
    }
  }
  function draw(state, reduced) {
    const {frame,turn,presentation}=state;
    if(frame<lastFrame || reduced || state.result!==null) {
      walker=undefined;marks.length=0;
      if(stream) stream.mesh.visible=false;
    }
    if(reduced || state.result!==null || frame===lastFrame) return;
    lastFrame=frame;
    if(turn?.action==='walk') {
      if(walker!==turn) {walker=turn;px=turn.x;pz=turn.y;}
      const dx=turn.x-px,dz=turn.y-pz;
      if(dx*dx+dz*dz>.26) {
        step++;
        puff(turn.x,turn.y,dx,dz,0,frame);
        px=turn.x;pz=turn.y;
      }
    } else walker=undefined;
    let added=0;
    for(const hit of presentation.impacts){
      if(seen.has(hit)) continue;
      seen.add(hit);
      if(added++<4) puff(hit.x,hit.y,0,0,technique(hit.magicId)?.weight??1,frame);
    }
    if(!marks.length) return;
    wash.reset();
    for(let i=marks.length-1;i>=0;i--){
      const m=marks[i],age=frame-m.frame,track=colours===snow&&!m.force;
      const life=m.force?30:19;
      if(age>=(track?180:life)) {marks.splice(i,1);continue;}
      if(track) print(m,age);
      if(age<life) scatter(m,age/life);
    }
    if(!stream && wash.count) {
      stream=washBatch(scene,wash,false);
      stream.mesh.name='Footfalls and displaced ground cover';
      stream.mesh.renderOrder=1;
    }
    stream?.update();
  }
  return { draw, get count(){return marks.length;}, dispose(){stream?.dispose();} };
}
