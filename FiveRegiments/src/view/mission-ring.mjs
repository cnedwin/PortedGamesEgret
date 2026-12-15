// Keep the lit edge at exactly the mission radius. All shading and the four
// inlaid compass points sit on either side of that edge in one ground draw.
import { Mesh3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { missionTarget } from '../sim/expedition.mjs';

function boundary() {
  const positions=[], colors=[], indices=[], steps=128;
  const bands=[
    [.919,.3,.08,.02,0], [.944,.32,.14,.03,.25], [.963,1,.49,.07,.83],
    [.974,.18,.065,.007,.7], [.988,.4,.15,.015,.82], [1,2.1,1.27,.33,1],
    [1.018,1.7,.77,.11,.93], [1.034,.19,.057,.004,.69], [1.094,.9,.38,.04,0]
  ];
  for (let i=0;i<=steps;i++) {
    const a=i/steps*Math.PI*2,x=Math.sin(a),z=Math.cos(a);
    const point=Math.max(0,1-Math.abs((i+16)%32-16)/3);
    for (const [r,red,green,blue,alpha] of bands){
      const k=r-(r<.98?.061*point:0);
      positions.push(x*k,0,z*k);
      colors.push(red,green,blue,alpha);
    }
    if(i)for(let j=0;j<bands.length-1;j++){
      const b=(i-1)*bands.length+j,c=b+bands.length;
      indices.push(b,c,b+1,b+1,c,c+1);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

export function missionBoundary(root,owned) {
  let ring;
  return function update(game){
    const m=game?.mission;
    const target=m && !m.complete && !m.failed && (m.kind==='hold'||m.kind==='relay') && missionTarget(game);
    if(!target){
      if(ring)ring.visible=false;
      return;
    }
    if(!ring){
      const material=createUnlitMaterial3D({
        vertexColors:true,side:'double',fog:false,depthWrite:false,alphaMode:'blend'
      });
      ring=new Mesh3D(boundary(),material);
      ring.name='mission-ring';
      ring.castShadow=ring.receiveShadow=false;
      root.addChild(ring);
      owned.push(ring.geometry,material);
    }
    ring.visible=true;
    ring.setPosition(target.x,.035,target.z);
    ring.setScale(target.r,1,target.r);
  };
}
