// A few turned and folded forms shared by the shrines. Profile points are
// [height, radius]. Keep a UV seam down the back for the joinery atlas.
import { createGeometry3D } from '@egret/engine/world3d';
import { BALL, BOX, ROD, beam, grad } from './shapes.mjs';
import { WOOD, STONE, BRONZE, crafted } from './craft.mjs';

export const TAU=2*Math.PI;
export const gold=0xdcb365, ink=0x283741, jade=0x446e6a, ivory=0xe6dfcc, wood=0x713b28;
export const sides=[-1,1];
export function turned(profile,n=12,sweep=TAU) {
  const positions=[], normals=[], uvs=[], indices=[];
  for(let j=0;j<profile.length;j++){
    const [h,r]=profile[j];
    const a=profile[Math.max(0,j-1)], b=profile[Math.min(profile.length-1,j+1)];
    const dh=b[0]-a[0], dr=b[1]-a[1], norm=Math.hypot(dh,dr);
    for(let i=0;i<=n;i++){
      const x=Math.sin(i*sweep/n),z=Math.cos(i*sweep/n);
      const k=positions.length/3;
      positions.push(x*r,h,z*r);
      normals.push(x*dh/norm,-dr/norm,z*dh/norm);
      uvs.push(i/n,j/(profile.length-1));
      if(i&&j)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  return createGeometry3D({positions,normals,uvs,indices});
}
export const crown=turned([[0,0],[0,.42],[.08,.46],[.2,.28],[.43,.18],[.51,.27],[.72,.16],[1,0]]);
export const cap=turned([[0,0],[0,.96],[.065,1],[.14,.83],[.34,.5],[.59,.33],[.64,0]],8);
export const ring=turned([[-.08,.91],[-.08,1],[.08,1],[.08,.91],[-.08,.91]],24);
export const petal=turned([[0,0],[.11,.53],[.34,.99],[.62,.86],[.82,.54],[1,0]],6);
export const vase=turned([[0,0],[0,.38],[.17,.42],[.5,.68],[.68,.62],[.82,.32],[.94,.33],[1,.41],[1,0]]);
export const round=turned([[-.5,0],[-.5,1],[.5,1],[.5,0]],48);

// Parts are expressed in the component's local proportions, then baked into
// one non-pickable mesh per site. A plot can be built over independently.
export function workshop(node,x0,z0) {
  const parts=[];
  function local(ox=0,oy=0,oz=0,k=1) {
    const pt=(x,y,z)=>[ox+x*k,oy+y*k,oz+z*k];
    const add=(shape,x,y,z,w,h,d,c,mat=STONE,rot)=>{
      parts.push([shape,pt(x,y,z),[w*k,h*k,d*k],c,rot,mat]);
    };
    const rod=(x,y,z,r,h,c,mat=STONE,rot)=>add(ROD,x,y,z,r,h,r,c,mat,rot);
    const box=(...args)=>add(BOX,...args);
    const ball=(...args)=>add(BALL,...args);
    function bar(a,b,w,c,mat=WOOD,shape=ROD){
      const p=beam(pt(...a),pt(...b),w*k,c,shape);
      p[5]=mat;
      parts.push(p);
    }
    function plinth(r=1,c=ivory) {
      rod(0,.12,0,r,.24,0x525953);
      rod(0,.3,0,r*.87,.17,grad(c,.62,1),STONE);
      rod(0,.42,0,r*.95,.1,c);
      rod(0,.5,0,r*.81,.06,0x918059,BRONZE);
    }
    return {add,rod,box,bar,ball,plinth};
  }
  function finish(yaw=0){
    if(!parts.length)return;
    const mesh=crafted(parts);
    mesh.pickable=false;
    mesh.setPosition(x0,0,z0);
    mesh.setRotation(0,yaw,0);
    node.addChild(mesh);
    return mesh;
  }
  return {local,finish};
}
