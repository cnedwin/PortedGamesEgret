import { Cast, TAU, gold, gild, copper, iron, ink, enamel } from './atelier3d.mjs';
import { Object3D, disposeSubtree3D } from '@egret/engine/world3d';

// Machined lift on the prow of the airship.
export function createPodium3D() {
  const root = new Object3D(), b = new Cast();
  const ring = (c,r,y,h) => b.rod(c,[0,y-h,0],[0,y,0],r,r,56);
  ring(ink,1.438,-0.12,1.1);
  ring(copper,1.483,-0.178,0.067);
  ring(iron,1.495,-0.045,0.166);
  ring(gold,1.504,-0.064,0.054);
  ring(gild,1.506,-0.052,0.023);
  ring(0x5c3330,1.398,-0.008,0.043);
  ring(gold,1.153,-0.004,0.021);
  ring(0x4a3435,1.126,0,0.02);
  ring(0x302130,0.733,0.008,0.03);
  for (let i=0; i<32; i++) {
    const a=i*TAU/32, x=Math.cos(a), z=Math.sin(a);
    b.orb(gold,x*1.485,-0.152,z*1.485,0.034);
    b.rod(copper,[x*1.286,-0.028,z*1.286],[x*1.286,0.003,z*1.286],0.036);
    b.rod(iron,[x*1.44,-0.88,z*1.44],[x*1.44,-0.239,z*1.44],0.095);
    b.rod(gold,[x*1.44,-0.352,z*1.44],[x*1.44,-0.242,z*1.44],0.116);
  }
  b.mesh(root,enamel(),true);
  return { root, dispose() { disposeSubtree3D(root); } };
}
