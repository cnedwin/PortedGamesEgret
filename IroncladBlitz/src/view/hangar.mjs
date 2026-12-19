// Service lift and maintenance hall. Fixed machinery, painted deck and work lights
// are baked into three batches. Only the vehicle moves when inspecting the loadout.
import { Mesh3D, Object3D, createPointLight3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { metalwork, SIDES, TAU } from './workshop.mjs';

const seam=0x121c25, rail=0x344957, metal=0x5a6970, warm=0xcf7927, amber=0xffaa38, lamp=0xb9e6f4;

export function serviceBay(scene) {
  const root=scene.addChild(new Object3D());
  const bay=metalwork(), deck=metalwork(), lights=metalwork();
  const p=bay.plate, l=lights.plate;
  p(seam,0,-0.403,0,36,0.195,28);
  for(let i=-8;i<=8;i++) {
    for(let j=-6;j<=3;j++) p((i+j)%2 ? 0x283a45 : 0x2b3c47,i*1.203,-0.304,j*1.65,1.187,0.027,1.633);
  }
  // Reinforced shutter doors recessed behind the service galleries.
  for(let i=-2;i<=2;i++) {
    const x=4.23*i;
    p(seam,x,2,-5.95,4.24,5,0.36);
    for(let j=0;j<14;j++) p(j===4?0x8e4e22:0x2e414c,x,0.19*j-0.18,-5.73,3.82,0.162,0.142);
    p(rail,x,1,-5.59,0.079,2.6,0.167);
    for(const s of SIDES) {
      p(rail,x+s*1.65,0.88,-5.45,0.299,2.51,0.55);
      p(metal,x+s*1.65,0.88,-5.162,0.192,2.51,0.08);
      l(lamp,x+s*1.65,1.482,-5.11,0.052,0.661,0.012);
      l(amber,x+s*1.65,0.482,-5.11,0.052,0.261,0.012);
      for (let j=0;j<3;j++) l(0x558696,x+s*(0.303+j*0.457),1.692,-5.62,0.407,0.256,0.062);
    }
    p(rail,x,2.31,-5.11,4.22,0.263,0.912);
    p(warm,x,2.31,-4.64,4.22,0.141,0.031);
    l(lamp,x,2.119,-4.896,2.42,0.062,0.32);
    // Railing and separated pipe runs.
    for(let j=0;j<9;j++) p(ironwork(j),x-1.86+j*0.467,2.76,-4.746,0.034,0.661,0.034);
    p(metal,x,3.082,-4.746,4.23,0.056,0.056);
    for(let j=0;j<3;j++) bay.drum(j===1?warm:rail,x,3.38+j*0.22,-5.142,0.094,4.23,'x',10);
  }
  for (const s of SIDES) {
    for (let i=-2;i<=2;i++) {
      const x=s*3.51,z=2.75*i-0.33;
      p(seam,x,1.635,z,0.53,4.28,0.864);
      p(rail,x,0.262,z,0.86,1.28,1.095,0.08);
      p(metal,x,1.78,z+0.43,0.254,3.986,0.119);
      p(warm,x,0.516,z+0.567,0.592,0.178,0.041);
      l(lamp,x-s*0.247,1.872,z+0.461,0.071,1.228,0.131);
      l(amber,x-s*0.247,0.646,z+0.577,0.074,0.201,0.041);
      p(rail,x+s*0.371,1.675,z,0.144,4.334,2.8);
      l(0x7aa9bc,x+s*0.273,1.942,z,0.061,0.142,2.7);
      p(rail,x-s*0.194,-0.272,z,1.67,0.071,2.743);
    }
    p(warm,s*2.279,-0.28,0,0.035,0.015,10);
    for(let i=0;i<20;i++) {
      const z=0.42*i-4.8;
      p(metal,s*2.431,-0.277,z,0.199,0.021,0.204);
      if(i%3===0) l(0x7594a3,s*2.602,-0.268,z,0.041,0.028,0.283);
    }
    for(let j=0;j<4;j++) {
      const x=s*(2.68-(j%2)*0.784),z=-3.65-(j%2)*0.392;
      const y=0.027+Math.floor(j/2)*0.631;
      p(0x304354,x,y,z,0.737,0.609,0.687,0.049);
      p(ironwork(j),x,y,z+0.349,0.608,0.453,0.039);
      p(warm,x,y+0.123,z+0.383,0.162,0.073,0.034);
      for(const t of SIDES) p(metal,x+t*0.261,y,z,0.042,0.627,0.755);
    }
  }

  // Recessed rotary lift with a slotted rim, runway lamps and indexing marks.
  const b=deck;
  b.drum(seam,0,-0.176,0,1.793,0.298,'y',80);
  b.drum(rail,0,-0.033,0,1.537,0.052,'y',80);
  b.drum(0x3d5058,0,-0.012,0,1.287,0.018,'y',80);
  b.arc(metal,0,-0.004,0,1.462,0.032,0,TAU,80);
  b.arc(seam,0,-0.001,0,1.112,0.021,0,TAU,80);
  b.arc(rail,0,-0.001,0,1.164,0.031,0,TAU,80);
  for(let i=0;i<56;i++) {
    const a=i*TAU/56,c=Math.cos(a),s=Math.sin(a);
    const slot=(paint,r,y,w,h,d)=>b.plate(paint,c*r,y,s*r,w,h,d,0,0,-a);
    slot(i%7===0?warm:rail,1.651,-0.026,0.256,0.036,0.167);
    slot(seam,1.651,-0.005,0.169,0.007,0.089);
    slot(i%7===0?warm:metal,1.369,-0.005,i%7===0?0.143:0.071,0.005,0.017);
    if(i%7===0) {
      lights.arc(amber,0,-0.001,0,1.517,0.024,a-0.138,a+0.138,6);
      lights.arc(0x8fbcca,0,-0.001,0,1.519,0.019,a+0.221,a+0.56,6);
    }
  }
  for(const s of SIDES) {
    b.plate(seam,s*0.558,-0.002,0,0.391,0.002,1.966);
    for(let j=0;j<25;j++) b.plate(rail,s*0.558,-0.001,(j-12)*0.078,0.369,0.001,0.066);
  }
  const batch=(geo,mat)=>{
    const mesh=root.addChild(new Mesh3D(geo.finish(),mat));
    mesh.receiveShadow=geo!==lights;
    mesh.castShadow=false;
    return mesh;
  };
  const assets=[
    batch(bay,createStandardMaterial3D({vertexColors:true,roughness:0.72,metallic:0.4})),
    batch(deck,createStandardMaterial3D({vertexColors:true,roughness:0.51,metallic:0.44})),
    batch(lights,createUnlitMaterial3D({vertexColors:true}))
  ];
  const key=root.addChild(createPointLight3D({color:0xffd19b,intensity:1.7,range:7}));
  key.setPosition(1.622,1.843,1.941);
  const fill=root.addChild(createPointLight3D({color:0x6dc5ff,intensity:3.25,range:7}));
  fill.setPosition(-1.485,1.65,-1.518);
  return {root,dispose(){
    for(const asset of assets) {asset.geometry.dispose();asset.material.dispose();}
  }};
}

function ironwork(index) {
  return index%2===0 ? 0x243941 : 0x25343e;
}
