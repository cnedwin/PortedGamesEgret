import { Mesh3D, createCustomShader3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { releaseBatch } from './dream-craft.mjs';

// Build once over actual open tiles. A particle's local centre is shared
// by all four corners, so its height can wrap without splitting a triangle.
export function createDrift(map, snow, groundAt, heightAt) {
  const positions=[], uvs=[], indices=[];
  let seed=7121;
  const next = () => ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const count = snow ? 880 : 365;
  for (let i=0;i<count;i++) {
    const x=next()*map.width, z=next()*map.height;
    const col=Math.floor(x),row=Math.floor(z);
    if (!groundAt(col,row)) continue;
    const y=heightAt(col,row);
    const n=positions.length/3;
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      positions.push(x-.5+u*.05,y+v*.05,z-.5);
      uvs.push(u,v);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  if (!indices.length) return;
  const material = createUnlitMaterial3D({ side:'double', alphaMode:'blend', depthWrite:false });
  material.shader = createCustomShader3D({ key:'jianghu-drift', uniforms:[0,Number(snow)],
    glslVertex:`vec3 customVertex(vec3 world, vec3 local, vec3 n, vec2 uv, vec4 color) {
      vec3 anchor = world - vec3(.05*uv,0.);
      float seed = dot(anchor.xz, vec2(2.07,1.23));
      float time = uCustom[0].x;
      float ice = uCustom[0].y;
      float phase = seed + time*.81;
      float cycle = fract(seed - time*(.098+.043*ice+.027*sin(seed)));
      float r = (.052+.017*sin(seed*3.1))*(1.-.36*ice)*smoothstep(0.,.14,min(cycle,1.-cycle));
      vec2 drift = vec2(.71*sin(phase)+.69*cos(phase*.52),.51*cos(phase*.73));
      float twist = uv.x*r*(1.+.67*abs(cos(phase)));
      vec3 corner = vec3(twist,uv.y*r+twist*.55*sin(phase*2.8),-twist);
      return anchor + vec3(drift.x,cycle*5.1,drift.y) + corner;
    }`,
    glsl:`vec4 customFragment(vec4 c, vec3 world, vec3 n, vec2 uv) {
      float ice = uCustom[0].y;
      vec3 tone = mix(vec3(1.,.43,.147),vec3(.9,.97,1.),ice);
      return vec4(tone,.77*(1.-smoothstep(.27,.99,length(uv))));
    }` });
  const mesh = new Mesh3D(createGeometry3D({positions,uvs,indices}),material);
  mesh.name = snow ? 'Snow flurries' : 'Falling leaves';
  mesh.castShadow = mesh.receiveShadow = mesh.pickable = false;
  return {
    mesh,
    update(seconds, still) {
      mesh.visible = !still;
      material.shader.uniforms[0] = still ? 0 : seconds;
    },
    dispose() { releaseBatch(mesh); },
  };
}
