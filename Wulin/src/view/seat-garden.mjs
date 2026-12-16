// Seat-only landscape. The ink wash, smoke and water all fade at their edges
// through vertex alpha, without allocating render targets or loading textures.
import { InstancedMesh3D, Mesh3D, createGeometry3D, createUnlitMaterial3D, createStandardMaterial3D, quatFromEuler } from '@egret/engine/world3d';
import { BOX, FOLIAGE, mix, rgb, scatter, shade } from './shapes.mjs';
import { SEAT_PLOTS } from '../core/seat-layout.mjs';
import { floraGeometry } from './flora.mjs';

const tau = 2 * Math.PI, identity = [0,0,0,1];
function rings(bands, sides, stretch = 1) {
  const positions = [], colors = [], indices = [];
  for (const [radius, alpha] of bands) {
    const base = positions.length / 3;
    for (let i=0; i<sides; i++) {
      const angle = tau * i / sides;
      const x = Math.cos(angle), z = Math.sin(angle);
      const reach = radius / Math.pow(Math.abs(x)**stretch + Math.abs(z)**stretch, 1/stretch);
      positions.push(x*reach,0,z*reach);
      colors.push(1,1,1,alpha);
      if (base) {
        const a = base+i, b = base+(i+1)%sides;
        indices.push(a-sides, b, a, a-sides, b-sides, b);
      }
    }
  }
  return createGeometry3D({positions, colors, indices});
}

const soft = (color, opacity) => createUnlitMaterial3D({color, opacity, side:'double', alphaMode:'blend', vertexColors:true, depthWrite:false});
const contact = rings([[0,1],[.52,.85],[.77,.42],[1,0]],16,3);
const ripple = rings([[.84,0],[.956,1],[1,0]],28,2);
const ink = soft(0x101d20,.53), glint = soft(0xd2f9e8,.56);

function instances(node, shape, material, count) {
  const mesh = new InstancedMesh3D(shape, material, Math.max(1,count), 4);
  mesh.castShadow = mesh.pickable = false;
  node.addChild(mesh);
  mesh.count = count;
  return mesh;
}

export function shadows(node, spots) {
  const mesh = instances(node, contact, ink, spots.length);
  spots.forEach(([x,z,width,depth,y=.021,weight=1], i) => {
    mesh.setTransformAt(i,[x,y,z],identity,[width,1,depth]);
    mesh.setColorAt(i,1,1,1,weight);
  });
  return mesh;
}

// A ribbon carried by a changing wind. Its two long edges and both ends
// disappear into the air. Every source shares the same stream of vertices.
export function smokePlumes(node) {
  const positions = [], colors = [], indices = [];
  for (let j=0;j<=16;j++) {
    const t = j/16;
    for (let i=-2;i<=2;i++) {
      const x = (i/2)*(.27+t*1.13);
      positions.push(x + t*.78 + .16*Math.sin(t*12), t*5.5, .08*Math.cos(t*13));
      colors.push(1,1,1, (1-(i/2)**2)**2 * Math.min(1,12*t)*(1-t)**1.55);
      if (i>-2 && j) {
        const k = j*5+i+2;
        indices.push(k-6,k-5,k,k-6,k,k-1);
      }
    }
  }
  const mesh = instances(node,createGeometry3D({positions,colors,indices}),soft(0xf5eee1,.42),16);
  const q = new Float32Array(4);
  return (sources,cameraYaw,time,night) => {
    mesh.count = sources.length*2;
    sources.forEach((at,i) => {
      const scale = i === sources.length-1 ? .54 : 1;
      for (let k=0;k<2;k++) {
        const phase = time*1.12 + i*1.3 + k*2;
        mesh.setTransformAt(i*2+k,at,quatFromEuler(q,0,cameraYaw+k*.29, .07*Math.sin(phase)),[scale*(k ? .68 : 1.08),scale*(.96+.10*Math.cos(phase)),scale]);
        mesh.setColorAt(i*2+k,1,1,1, (night ? .35 : .8)*(k ? .68 : 1));
      }
    });
  };
}

// Staggered ashlar, with a darker stone margin and small gaps of mortar.
// Everything goes into the existing architecture batch.
export function pave(parts) {
  const random = scatter(1729);
  function paving(x,z,w,d,columns,rows,tone,y) {
    const width=w/columns, depth=d/rows;
    parts.push([BOX,[x,y*.5-.012,z],[w+.19,y,d+.19],shade(tone,.63)]);
    for (let j=0; j<rows;j++) {
      const shift = j%2 ? .5 : 0;
      for(let i=0;i<columns+shift;i++) {
        const left = Math.max(0,i-shift), right=Math.min(columns,i+1-shift);
        const color = mix(tone,0xbda57f, random()*.16);
        parts.push([BOX,[x-w/2+(left+right)*width/2,y-.014,z-d/2+(j+.5)*depth],
          [(right-left)*width-.037,.028,depth-.033],shade(color,.90+.17*random())]);
      }
    }
  }
  paving(0,12.5,4.96,47,3,38,0x8c978e,.084);
  paving(0,-14.15,17.8,6.3,10,5,0x90998e,.09);
  for(const s of [-1,1]) {
    parts.push([BOX,[s*2.71,.044,12.5],[.34,.09,47],0x546264],
      [BOX,[s*2.56,.095,12.5],[.083,.021,47],0xb6b493]);
    for (const z of [-11.5,-.5,10.5,21.5]) {
      const start = z < -10 ? 9 : 2.94;
      paving(s*(34+start)/2,z,34-start,1.58,Math.round((34-start)/1.7),2,0x7b8071,.055);
    }
  }
}

import { forest, ridgeLeaves } from './grove.mjs';

export function mountainForest(node, height, low) {
  const random=scatter(453), groups=[[],[]];
  // Seed small families across each ridge. Clearings under the saddle keep
  // the hillside visible and the front road clear at every angle.
  const groveCount=low?71:106;
  for(let i=0;i<groveCount;i++){
    const a=2.4*i+random()*.14;
    const side=Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
    const distance=47+random()**1.4*36;
    const cx=Math.cos(a)*distance/side, cz=Math.sin(a)*distance/side;
    const pine=random()<.55+(distance-47)*.008;
    const scale=(.8+.33*random())*(1-(distance-47)*.006);
    const gold=!pine && random()<.2;
    for(let j=0;j<5;j++){
      const angle=j*2.4+a+random()*.48;
      const x=cx+Math.cos(angle)*Math.sqrt(j)*4.1, z=cz+Math.sin(angle)*Math.sqrt(j)*4.1;
      if(Math.max(Math.abs(x),Math.abs(z))<41 || (z>35 && (Math.abs(x)<8 || z<56)))continue;
      const y=height(x,z);
      const conifer=random()<.84 ? pine : !pine;
      const h=(conifer?10.8:7.4)*scale*(.74+random()*.51)*(1-Math.min(.37,y*.012));
      const width=h*(conifer ? .76:.94)*(.8+.42*random());
      const tint=.62+random()*.47;
      const color=gold && !conifer ? [1.52*tint,.91*tint,.68*tint] : [tint*.9,tint,1.05*tint];
      groups[conifer?0:1].push({point:[x,y-.28,z],scale:[width,h,width],yaw:random()*tau,color});
    }
  }
  const q=new Float32Array(4);
  groups.forEach((spots,index)=>{
    const trees=instances(node,forest[index],ridgeLeaves,spots.length);
    trees.receiveShadow=true;
    spots.forEach(({point,scale,yaw,color},i)=>{
      trees.setTransformAt(i,point,quatFromEuler(q,0,yaw,0),scale);
      trees.setColorAt(i,...color);
    });
  });
}

// Lots can be reassigned after a save, an upgrade or construction. Only the
// unoccupied perimeter carries planting, and the centre remains free to tap.
export function gardenLots(node, layout, season) {
  const beds = new Map(), shadeSpots = [];
  const place = (name,variant,x,z,h,turn) => {
    const shape=floraGeometry(name,variant);
    if (!shape) return;
    if (!beds.has(shape)) beds.set(shape,[]);
    beds.get(shape).push([x,z,h,turn]);
  };
  layout.emptyPlots.forEach(index => {
    const {x,z,column}=SEAT_PLOTS[index], side=Math.sign(x), random=scatter(4091+index*13);
    const bx=x+side*2.77, bz=z-2.76;
    if (z===-17 && column===1) return;
    if (index%3!==1 || column===1) {
      const variant = (index%5===0 || index===1) ? ['blossom','summer','maple','frost'][season] : ['spring','summer','ginkgo','frost'][season];
      const tall = (column===1 ? 4.4 : 6.1) + random()*1.6;
      place('common_tree_2',variant,bx,bz,tall,random()*tau);
      shadeSpots.push([bx,bz,3.1,2.45,.02,.9]);
    }
    for (let i=0; i<18; i++) {
      const dx = 4*random()-3.5, dz = .15+random()*1.96;
      place('grass_1','plain',bx+side*dx,bz+dz,.17+.41*random(),random()*tau);
    }
    for (let i=0;i<9;i++) {
      const lx=bx-side*random()*3, lz=bz+random()*1.26-.51;
      place(i%3 ? 'bush_2' : 'stone_2','moss',lx,lz,.54+random()*.78,random()*tau);
      shadeSpots.push([lx,lz,1.04,.85,.023,.55]);
    }
  });
  const q = new Float32Array(4);
  for (const [shape,spots] of beds) {
    const bed=instances(node,shape,FOLIAGE,spots.length);
    bed.castShadow=bed.receiveShadow=true;
    spots.forEach(([x,z,h,turn],i)=>bed.setTransformAt(i,[x,-.07,z],quatFromEuler(q,0,turn,0),h));
  }
  for(const {building:{kind},at} of layout.placements) {
    if (kind==='hall') shadeSpots.push([at.x,at.z,10.5,7.5,.64,1]);
    else if(kind==='gate') shadeSpots.push([at.x,at.z,7.1,2.8,.11,.92]);
    else if(kind==='board') shadeSpots.push([at.x,at.z,1.4,2.1]);
    else shadeSpots.push([at.x,at.z,6.1,5.8,.029,1]);
  }
  shadows(node,shadeSpots);
}

export function pondWater(node,pond) {
  const {x,z,rx,rz}=pond;
  const positions=[], indices=[], normals=[], colors=[];
  const sides=56;
  for (const [r,tone] of [[0,0x15454b],[.48,0x175960],[.76,0x367b76],[.90,0x588b74],[1,0x233f39]]) {
    const base=positions.length/3;
    for (let i=0;i<sides;i++) {
      const a=tau*i/sides;
      const radius=r*(1+.034*Math.sin(a*6)+.048*Math.sin(a*3));
      const dx=Math.cos(a)*rx*radius, dz=Math.sin(a)*rz*radius;
      positions.push(x+dx,.068,z+dz);
      normals.push(.032*Math.cos(dx*.8),1,.032*Math.sin(dz*1.7));
      const bridge=Math.exp(-((dx-3.4)**2)*.72);
      colors.push(...rgb(shade(tone,1-.46*bridge+.07*Math.sin(dx+dz))));
      if(base) {
        const p=base+i,q=base+(i+1)%sides;
        indices.push(p-sides,q,p,p-sides,q-sides,q);
      }
    }
  }
  const pool=new Mesh3D(createGeometry3D({positions,indices,normals,colors}),createStandardMaterial3D({
    color:0xffffff, vertexColors:true, roughness:.32,metallic:0,opacity:.88,alphaMode:'blend',
  }));
  pool.castShadow = false;
  pool.receiveShadow = true;
  node.addChild(pool);
  const ripples=instances(node,ripple,glint,9);
  return time=>{
    for(let i=0;i<9;i++) {
      const a=i*2.43,t=(i*.376 + time*.29)%1;
      const r=.08+.76*t;
      ripples.setTransformAt(i,[x+rx*.63*Math.cos(a),.086,z+rz*.6*Math.sin(a)],identity,[r,1,r]);
      ripples.setColorAt(i,1,1,1,Math.sin(Math.PI*t));
    }
  };
}

// Warm pools below the paper lanterns, including devices without per-light shadows.
export function lanternLight(node, lamps) {
  const lamp = soft(0xffa246,.58);
  const pools = instances(node,contact,lamp,lamps.length+2);
  lamps.forEach(([x,,z],i) => pools.setTransformAt(i,[x,.112,z],identity,[2.53,1,2.65]));
  for (let i=0;i<2;i++) pools.setTransformAt(lamps.length+i,[(2*i-1)*4.55,2.122,-20.1],identity,[2.2,1,1.06]);
  return hour => {
    const dark = Math.max(0,Math.min(1,(Math.abs(hour-12.4)-4.9)/2));
    pools.visible = dark>0;
    lamp.opacity = dark*.26;
  };
}
