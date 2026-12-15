// 笔锋 · one indexed sheet for all airborne strokes and contact flourishes.
// Each stroke has two independently coloured edges. The same dry-brush
// texture follows the bend, so thin openings run along the fibres.
import {Mesh3D, Texture3D, createGeometry3D, createUnlitMaterial3D} from '@egret/engine/world3d';
import {sat, smooth} from './surface.mjs';

const ink=[.011,.028,.067], blue=[.015,.36,.5], jade=[.06,1.32,1.16];
const red=[.72,.018,.009], cinnabar=[1.91,.127,.013], gold=[2.58,.88,.048], silk=[2.28,1.87,.82];
const sides=[-1,1], steps=12;
function fibres(){
 const width=128,height=32,data=new Uint8Array(width*height*4).fill(255);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/(width-1),v=y/(height-1);
  const tooth=.5+.5*Math.sin(2.54*y+Math.sin(11*u+y*.2)+.41*Math.sin(x*.21));
  const grain=((Math.imul(y*width+x,2654435761)>>>24)/255);
  const edge=smooth(0,.12,Math.min(v,1-v)+.05*(grain-.5));
  const dry=smooth(.02,.29,.98-u+.26*(tooth-.5)+.06*grain);
  data[4*(x+width*y)+3]=255*edge*dry*(.59+.34*tooth+.07*grain);
 }
 return new Texture3D({width,height,data},{name:'Dry silk',wrapS:'clamp',wrapT:'clamp',mipmaps:true});
}

function brush(root){
 // Six plumes or a four-stroke wake, four for rewards, four for landings.
 const vertices=14*(steps+1)*2;
 const uvs=[],indices=[];
 for(let v=0;v<vertices;v+=2){
  const i=(v/2)%(steps+1);
  uvs.push(i/steps,0,i/steps,1);
  if(i)indices.push(v-2,v-1,v,v,v-1,v+1);
 }
 const g=createGeometry3D({positions:new Float32Array(vertices*3),colors:new Float32Array(vertices*4),uvs,indices});
 const pos=g.getAttribute('position'),rgb=g.getAttribute('color');
 pos.dynamic=rgb.dynamic=true;
 const mesh=root.addChild(new Mesh3D(g,createUnlitMaterial3D({
  vertexColors:true,map:fibres(),alphaMode:'blend',depthWrite:false,side:'double'
 })));
 mesh.name='Flying ink';
 mesh.castShadow=mesh.receiveShadow=mesh.frustumCulled=mesh.visible=false;
 mesh.renderOrder=6;
 let n=0;
 function point(x,y,z,color,alpha){
  const p=n*3,c=n*4;
  pos.data[p]=x;pos.data[p+1]=y;pos.data[p+2]=z;
  rgb.data[c]=color[0];rgb.data[c+1]=color[1];rgb.data[c+2]=color[2];rgb.data[c+3]=alpha;
  n++;
 }
 return {
  section(x,y,z,dx,dy,dz,a,b,alpha){
   point(x-dx,y-dy,z-dz,a,alpha);
   point(x+dx,y+dy,z+dz,b,alpha);
  },
  finish(){
   mesh.visible=n>0;
   if(n){
    // Unused strips collapse to zero area and never join the active ones.
    pos.data.fill(0,n*3);
    pos.touch();rgb.touch();g.invalidateBounds();
   }
   n=0;
  }
 };
}

// Keep events separate. A buffered jump can be on the same fixed step as
// a perfect landing and a pickup. Only a real contact leaves a print.
export function createFlight(root,flake){
 const {section,finish}=brush(root);
 let lastTiles,wasDown=true,hit,dx,dz,perfect,hard,verse;
 let jumped=-1,soared=-1,landed=-1,prize=-1,bead=-1,lastTime=-1;
 function reset(){
  jumped=soared=landed=prize=bead=lastTime=-1;
  lastTiles=hit=undefined;
  wasDown=true;
  finish();
 }
 function print(t){
  const bright=perfect, extent=hard?1:.65;
  const reach=1-(1-t)**3;
  const radius=(.43+reach*(bright?.91:.58))*extent;
  const fade=1-t*t, x=hit.x+dx,y=hit.y+.098+.24*reach,z=hit.z+dz;
  // Open the ring in the direction of travel, with a finer second pass
  // of gold leaf just outside the vermilion when the centre was struck.
  for(const s of sides)for(let k=0;k<=(bright?1:0);k++){
   for(let i=0;i<=steps;i++){
    const u=i/steps,a=-1.29+u*2.13+t*.21-k*.23;
    const cx=s*Math.cos(a),cz=Math.sin(a);
    const w=Math.sin(Math.PI*u)*fade*(k?.021:.072)*extent;
    const r=radius*(1+k*.12+.05*Math.cos(a*3));
    section(x+cx*r,y-.17*cz,z+cz*r*.78,cx*w,w*.44,cz*w,
      k?gold:bright?red:ink,k?silk:bright?cinnabar:blue,fade);
   }
   if(k)flake(x+s*radius*1.18,y+.096,z-.09,.06*fade,1.7,0,silk);
  }
 }
 function wake(s,lift,rush){
  const gust=s.wind>0||s.glide;
  const turn=s.strafe;
  const strength=Math.max(lift,rush);
  for(const sign of sides)for(let k=0;k<2;k++){
   for(let i=0;i<=steps;i++){
    const u=i/steps,arch=Math.sin(Math.PI*u);
    const length=u*(1.84+.42*rush)*(1-.26*k);
    const flare=arch*(.24*lift+.09*Math.sin(9*s.time-4*u+sign));
    const spread=.34+.51*u+flare+.105*k;
    const fall=lift*(.43*u+.48*arch)+.028*s.vy*u;
    const x=s.x+sign*spread-turn*length*.53;
    const y=s.y+.56+.12*k+.1*arch-fall;
    const z=s.z+.04+length;
    const w=arch*(k?.016:.054)*strength;
    section(x,y,z,sign*w,w*.46,0,
      k?silk:gust?blue:ink,k?gold:rush&&!gust?red:jade,strength*(1-.6*u));
   }
  }
 }
 // Three strokes fan out from each shoulder, then pull back as the
 // upstroke ends. The space over the spine stays open to the next key.
 function wings(s,t){
  const open=smooth(0,.23,t)*.81+.19,fade=smooth(1,.36,t);
  for(const side of sides)for(let k=0;k<3;k++){
   for(let i=0;i<=steps;i++){
    const u=i/steps,arch=Math.sin(Math.PI*u);
    const spread=(1.18-.21*k)*open*(1-.48*t*t);
    const x=s.x+side*(.22+spread*u);
    const y=s.y+.63+arch*.23+u*(.68-.205*k-.73*t*t)*open;
    const z=s.z+.12+u*(.1+k*.14+.93*t*t);
    const w=arch*fade*(k===0?.102:.083);
    section(x,y,z,-side*w*.32,w,.02*w,k===0?ink:blue,k===0?silk:jade,fade);
   }
   flake(s.x+side*(.34+(.94-.17*k)*open),s.y+.61+(.62-.28*k)*open+.21*t,
    s.z+.13,.047*fade,1.8,side*(.2+t),k===0?silk:gold);
  }
 }
 function reward(s,t){
  const size=verse?1.3:.94, rise=1-(1-t)**2,fade=1-t*t;
  for(const sign of sides)for(let k=0;k<=(verse?1:0);k++){
   for(let i=0;i<=steps;i++){
    const u=i/steps, a=rise*1.91-u*1.84-k*.21;
    const cx=sign*Math.cos(a),cy=Math.sin(a);
    const r=(.48+rise*.51)*size+k*.1;
    const w=Math.sin(Math.PI*u)*(k?.019:.061)*fade;
    section(s.x+cx*r,s.y+.53+cy*r*.69,s.z-.21-u*.15,cx*w,cy*w,0,
      k?gold:red,k?silk:gold,fade);
   }
   if(k)continue;
   for(let j=0;j<4;j++){
    const a=rise*1.38-j*.42,r=(.62+rise*.51)*size;
    flake(s.x+sign*r*Math.cos(a),s.y+.61+Math.sin(a)*r*.77,s.z,
      (.029+.019*(j%2))*fade,1.72,sign*a,j%2?silk:gold);
   }
  }
 }
 function update(s,reduced){
  if(reduced||s.mode!=='play'||!s.started){reset();return;}
  const {time,events,tiles}=s;
  if(tiles!==lastTiles||time<lastTime||events.includes('respawn'))reset();
  lastTiles=tiles;
  if(time!==lastTime){
   if(events.includes('jump'))jumped=time;
   if(events.includes('soar'))soared=time;
   if(events.includes('land')){
    hit=tiles[s.standing]??tiles[s.course.rows[s.row].find(id=>tiles[id].press>0)];
    if(hit){
     dx=s.x-hit.x;dz=s.z-hit.z;landed=time;
     hard=!wasDown;perfect=events.includes('perfect');
    }
   }
   if(events.includes('bead'))bead=time;
   if(events.includes('glyph')||events.includes('verse')){
    prize=time;verse=events.includes('verse');
   }
  }
  lastTime=time;wasDown=s.grounded;
  const pulse=(time-bead)/.28;
  if(pulse<1){
   for(let j=0;j<8;j++){
    const a=j*2.4+.81*pulse,r=.34+pulse*(.38+j*.031);
    flake(s.x+Math.cos(a)*r,s.y+.6+Math.sin(a)*r*.72+pulse*.45,s.z-.26+.25*pulse,
      .036*(1-pulse*pulse),1.83,-a,j%2?gold:jade);
   }
  }
  const lift=s.grounded?0:smooth(.58,.21,time-jumped);
  const rush=smooth(5,8,s.speed)*sat(Math.max(s.wind,s.draft)*3);
  if(s.soaring&&!s.grounded&&time-soared<.58)wings(s,(time-soared)/.58);
  else if((lift||rush)&&s.vz<=0)wake(s,lift,rush);
  if(hit&&time-landed<.31)print((time-landed)/.31);
  const collected=(time-prize)/(verse?.68:.39);
  if(collected<1)reward(s,collected);
  finish();
 }
 return {update,reset};
}
