// Only actors currently on an errand draw a prop. Reuse the same two
// geometries across the seat, including when the residents change jobs.
import { Mesh3D, mat4Compose, mat4Multiply } from '@egret/engine/world3d';
import { ROD, TAPER, BOX, TOON, build, grad } from './shapes.mjs';

let basket, broom;
function wovenBasket() {
  const pieces=[
    [TAPER,[0,0,0],[.168,.255,.165],grad(0xb38b52),[Math.PI,0,0]],
    [ROD,[0,.128,0],[.175,.027,.171],0x7c532e],
    [ROD,[0,.143,0],[.15,.006,.145],0x4e3526],
    [ROD,[0,-.098,0],[.119,.019,.116],0x7c532e],
  ];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    pieces.push([BOX,[.064*Math.sin(a),.17,.064*Math.cos(a)],[.045,.135,.013],grad(i%2?0x78954f:0x58764e),[0,a+Math.PI/2,.9]]);
  }
  return build(pieces);
}
function bambooBroom() {
  const pieces=[[ROD,[0,-.251,0],[.015,1.054,.015],grad(0x966233)]];
  for(let i=-3;i<=3;i++)pieces.push([BOX,[i*.018,-.785,0],[.021,.247,.042],grad(i%2?0xb59452:0x91723d),[0,0,.116*i]]);
  pieces.push([BOX,[0,-.698,0],[.072,.035,.059],0x864332]);
  return build(pieces);
}
const emptyHands=new Set(['bow','pray','talk','carry','sweeping']);

// The held item on the skin uses the grip joint. Stow it temporarily
// when both hands are in use and restore it when the action ends.
export function errands({grip,body,chest,armL,armR},width,armed){
  let prop,active,blend=0,chain;
  // Reconstruct one palm in the local floor frame only while sweeping.
  // The shoulder and elbow already contain the mixed animation pose.
  const palm=()=>{
    chain??={bones:[body,chest,armR.shoulder,armR.elbow,grip],local:new Float32Array(16),out:new Float32Array(16)};
    const {bones,local,out}=chain;
    for(const bone of bones){
      mat4Compose(bone===body?out:local,bone.position,bone.quaternion,bone.scale);
      if(bone!==body)mat4Multiply(out,out,local);
    }
    return out;
  };
  return (name,time,dt)=>{
    const occasion=emptyHands.has(name);
    if(!occasion && !active && !blend)return;
    const paired=name==='bow'||name==='pray'||name==='carry';
    blend=Math.max(0,Math.min(1,blend+dt*(paired?6:-6)));
    const shoulder=.2*(width+(1-width)*blend);
    armL.shoulder.setPosition(shoulder,.4,0);
    armR.shoulder.setPosition(-shoulder,.4,0);
    if(active!==name){
      prop?.parent?.removeChild(prop);
      prop=null;
      if(armed)grip.setScale(occasion ? .001 : 1);
      active=occasion?name:null;
    }
    if(time<.145)return;
    if(name==='carry'&&!prop){
      prop=new Mesh3D(basket??=wovenBasket(),TOON);
      prop.setPosition(0,.106,.348);
      chest.addChild(prop);
    }
    if(name==='sweeping'){
      if(!prop){
        prop=new Mesh3D(broom??=bambooBroom(),TOON);
        body.parent.addChild(prop);
      }
      const t=time*Math.PI*2/2.6;
      const m=palm();
      const dx=.22*Math.sin(t),dy=m[13]-.031,dz=-.27;
      const length=Math.hypot(dx,dy,dz);
      prop.setPosition(m[12],m[13],m[14]);
      prop.setRotation(0,Math.atan2(dz,-dx),Math.acos(dy/length));
      prop.setScale(1,length/.907,1);
    }
  };
}
