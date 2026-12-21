// The line of supply is scenery on the shoulders of the Pingyuan road.
// Build each group once and leave battle pick targets and troop counts intact.
import { InstancedMesh3D, createStandardMaterial3D, mat4Compose, quatFromEuler } from '@egret/engine/world3d';
import { siegeBuilder, SIEGE_COLORS as C } from './siege-kit.mjs';
import { catapult } from './siege-tall-equipment.mjs';

function wagon() {
  const b=siegeBuilder(false);
  b.wheels(.51,[-.47,.47],.26);
  b.block(C.darkWood,[0,.3,0],[1,.17,1.45]);
  for(const side of [-1,1]) {
    b.block(C.edgeWood,[.46*side,.48,0],[.07,.28,1.4]);
    b.block(C.timber,[.32*side,.34,.96],[.05,.06,1.35]);
    b.block(0xdab482,[.21*side,.61,0],[.38,.37,1.21]);
    b.block(C.rope,[0,.825,.34*side],[.86,.05,.065]);
  }
  b.block(0xf7d295,[0,.77,0],[.55,.135,1.16]);
  return b.finish();
}

function standard() {
  const b=siegeBuilder(false);
  b.block(C.darkWood,[0,1.14,0],[.08,2.28,.08]);
  b.block(0xe5b357,[0,2.33,0],[.14,.2,.14]);
  b.block(C.timber,[.55,2.17,0],[1.3,.08,.08]);
  b.block(0xb1371e,[.58,1.63,0],[1.05,1.05,.055]);
  for (const x of [.16,1]) b.block(0xffce64,[x,1.56,.04],[.08,1.23,.03]);
  b.block(0xffdda0,[.59,1.65,.04],[.39,.39,.04],[0,0,.78]);
  return b.finish();
}

export function stageColumn(scene, land, gate, home, own) {
  const yaw=Math.atan2(home.x-gate.x,home.z-gate.z),sin=Math.sin(yaw),cos=Math.cos(yaw);
  const matrix=new Float32Array(16),rotation=[0,0,0,1];
  function group(name,model,spots,size,bearing) {
    quatFromEuler(rotation,0,bearing,0);
    for(const geo of [model.plain,model.coat]) {
      if(!geo) continue;
      const mat=createStandardMaterial3D({vertexColors:true,roughness:.91,
        emissive:0xd27523,emissiveIntensity:geo===model.coat?.22:.06});
      const mesh=new InstancedMesh3D(geo,mat,spots.length);
      mesh.name='nanpi-'+name;
      mesh.pickable=false;
      mesh.frustumCulled=false;
      mesh.castShadow=true;
      for(const [i,[length,offset]] of spots.entries()) {
        const x=gate.x+length*sin+offset*cos,z=gate.z+length*cos-offset*sin;
        mat4Compose(matrix,[x,Math.max(0,land.heightAt(x,z))+.035,z],rotation,[size,size,size]);
        mesh.setMatrixAt(i,matrix);
      }
      mesh.count=spots.length;
      scene.addChild(mesh);
      own.push(mesh);
    }
  }
  group('grain',wagon(),[[7,.95],[10.8,.95],[14.6,.95],[21.7,.95],[25.5,.95]],1.62,yaw+Math.PI);
  group('reserve',standard(),[[5.8,3.35],[12,3.45],[19,3.3],[22,-2.8]],1.65,-.38);
  group('siege',catapult(false),[[8.8,-3.1],[13.3,-3.1]],1.94,yaw+Math.PI);
}
