// A small world-space patch, retained across camera changes. Its seeded clumps
// are keyed to the same half-metre grid on each visit. Single opaque batch,
// no alpha cards or per-blade animation, no work in the normal campaign view.
import {createGeometry3D,Mesh3D,createLambertMaterial3D,linearColor3D} from '@egret/engine/world3d';

const pigments=[0x3d3523,0x837345,0xb69d62,0x575e34,0x7d804b,0xb7ad72,
  0x423a32,0x66584b,0x9d8768,0x504940,0x898074,0xb4a89a].map(c=>linearColor3D(c));
export function roadsideGeometry(x,z,ground,edge,low,pavement){
  const positions=[],normals=[],colors=[];
  function vertex(x,h,z,c,v,nx,ny,nz){
    positions.push(x,h,z);normals.push(nx,ny,nz);
    const p=pigments[c];colors.push(p[0]*v,p[1]*v,p[2]*v);
  }
  const span=low?12:16;
  for(let iz=-span;iz<=span;iz++)for(let ix=-span;ix<=span;ix++){
    const u=(x*2+ix)|0,v=(z*2+iz)|0;
    let k=(Math.imul(u,73856093)^Math.imul(v,19349663))>>>0;
    const rng=()=>{k=(Math.imul(k,1664525)+1013904223)>>>0;return k/4294967296;};
    const a=(ix+rng())*.5,b=(iz+rng())*.5;
    const mask=Math.sin((u+v)*.36)+Math.cos((u-v)*.27)+rng()*2.1;
    if(a*a+b*b>span*span*.25||mask<.3)continue;
    if(pavement&&Math.abs(a-pavement.x)<5.12&&b-pavement.z>-.32&&b-pavement.z<3.15)continue;
    const h=ground(x+a,z+b),e=edge(x+a,z+b);
    if(h<.05||e<-.07)continue;
    const tint=.55+rng()*.42;
    if(rng()<.34){
      const size=.018+rng()**3*.08,H=size*(.29+rng()*.73),c=rng()<.53?6:9;
      const mid=a+size*.18;
      for(let j=0;j<5;j++){
        const angle=j*1.257,dx=Math.cos(angle),dz=Math.sin(angle);
        const finish=angle+1.257,X=Math.cos(finish),Z=Math.sin(finish);
        vertex(a+dx*size,h-.011,b+dz*size*.82,c,tint,dx,.34,dz);
        vertex(mid,h+H,b,c+2,tint,.14,.97,.05);
        vertex(a+X*size,h-.011,b+Z*size*.82,c+1,tint,X,.34,Z);
      }
    }
    // Thin stubble on the shoulder, taller ochre stalks in uncultivated pockets.
    const reach=Math.min(1,Math.max(0,e)*4);
    const y=h-.018;
    const spikes=low?5:8;
    const length=(.055+.18*rng()**2)*(.7+.4*reach);
    const c=rng()<.61?0:3;
    for(let j=0;j<spikes;j++){
      const angle=rng()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle);
      const off=.024+rng()*.118,thick=.006+rng()*.009;
      const r=a+dx*off,s=b+dz*off,H=length*(.38+.72*rng());
      const tipX=r+(dx*.47+.24)*H,tipZ=s+dz*.41*H;
      vertex(r-dz*thick,y,s+dx*thick,c,tint*.49,dx,.29,dz);
      vertex(r+dz*thick,y,s-dx*thick,c+1,tint*.5,dx,.29,dz);
      vertex(tipX,y+H,tipZ,c+2,tint,dx*.45,.89,dz*.45);
      if(j===0&&H>.125){
        const end=tipX+.013;
        vertex(tipX-.009,y+H-.008,tipZ,c+1,tint,0,1,0);
        vertex(tipX+.008,y+H-.008,tipZ+.006,c+2,tint,0,1,0);
        vertex(end,y+H+.054,tipZ+.017,c+2,1.24,0,1,0);
      }
    }
  }
  return positions.length?createGeometry3D({positions:new Float32Array(positions),
    normals:new Float32Array(normals),colors:new Float32Array(colors)}):null;
}

export function createRoadside(scene,land,roads,low){
  let mark='',mesh=null;
  const release=()=>{
    if(!mesh)return;
    mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh=null;
  };
  return {
    update(view,active,street=false){
      if(!active){if(mark){mark='';release();}return;}
      const x=Math.round(view.x),z=Math.round(view.z);
      const key=x+','+z+','+street;
      if(key===mark)return;
      mark='';release();
      // At most four terrain chunks intersect this small patch.
      for(const i of [-9,9])for(const j of [-9,9])if(!land.ready(x+i,z+j,0))return;
      mark=key;
      const pavement=street?{x:view.x-x,z:view.z-z}:null;
      const geometry=roadsideGeometry(x,z,land.heightAt,roads.vergeAt(x,z),low,pavement);
      if(!geometry)return;
      mesh=new Mesh3D(geometry,createLambertMaterial3D({vertexColors:true,side:'double'}));
      mesh.name='nine-roadside';mesh.pickable=false;mesh.castShadow=false;mesh.receiveShadow=true;
      mesh.setPosition(x,0,z);scene.addChild(mesh);
    },
    dispose:release
  };
}
