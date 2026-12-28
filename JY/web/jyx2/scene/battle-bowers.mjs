import { Mesh3D, createCustomShader3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { battleCellSeed } from './native-battle-terrain.mjs';

// Give snow a directional edge. Keep wind and shadow motion in lockstep
// with the existing instanced trees, whose materials are local to the arena.
export function frostPines(scene) {
  const winds = [];
  scene.traverse(node => {
    if (!node.isInstanced || !['Cedar','Pine'].includes(node.name)) return;
    for (const mat of [node.material].flat()) {
      const motion = mat.shader;
      if (!motion?.glslVertex) continue;
      const frost = createCustomShader3D({key:'jy-snow-boughs', glslVertex:motion.glslVertex,uniforms:motion.uniforms,
        glsl:`vec4 customFragment(vec4 c, vec3 p, vec3 n, vec2 uv) {
          float grain = sin(p.x*5.12+p.z*9.7+sin(p.y*7.1))*.12 + sin(p.z*3.62-p.x*4.1)*.18;
          float shelf = smoothstep(-.22,.69,n.y + grain + .15*n.x);
          float level = smoothstep(.51,2.55,p.y + grain);
          float luma = dot(c.rgb,vec3(.21,.72,.07));
          vec3 pine = c.rgb*vec3(.64,.88,1.03) + vec3(.008,.025,.045);
          vec3 ice = mix(vec3(.21,.32,.44),vec3(.93,.96,.97),smoothstep(0.,.17,luma));
          return vec4(mix(pine,ice,level*shelf*.97),c.a);
        }`});
      winds.push([motion.uniforms, frost.uniforms]);
      mat.shader = frost;
      mat.touch();
    }
  });
  return () => { for (const [from,to] of winds) to.set(from); };
}

function randomAt(x,z) {
  let k=battleCellSeed(x,z);
  return ()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);
}

// Rings perpendicular to the centre line give the trunk a twisted silhouette
// even when a spreading branch grows almost horizontally.
function stem(b,a,c,r,s,base,tip) {
  const [x,y,z]=a, dx=c[0]-x,dy=c[1]-y,dz=c[2]-z;
  const h=Math.hypot(dx,dz), len=Math.hypot(h,dy);
  const ux=h ? dz/h : 1, uz=h ? -dx/h : 0;
  const segments=r>.09?7:4;
  const at = ([px,py,pz],size,i) => {
    const angle = i*2*Math.PI/segments, u=size*Math.cos(angle), v=size*Math.sin(angle)/len;
    return [px+ux*u+uz*dy*v,py+h*v,pz+uz*u-ux*dy*v];
  };
  for(let i=0;i<segments;i++) b.face(base,at(a,r,i),at(a,r,i+1),at(c,s,i+1),at(c,s,i),tip);
}

// Rotated flower clusters face the orthographic lens. Cut each five-lobed
// corolla in a single opaque pass so the trunk can occlude it cleanly.
export function bloomSprays(scene,own) {
  const positions=[],uvs=[],colors=[],indices=[];
  function floret(x,y,z,r,a,tilt,light) {
    const offset=positions.length/3;
    const cr=Math.cos(a)*r, sr=Math.sin(a)*r;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const dx=u*cr-v*sr,dy=(u*sr+v*cr)*tilt;
      positions.push(x+.707*dx-.354*dy,y+.866*dy,z-.707*dx-.354*dy);
      uvs.push(u,v);
      colors.push(light,.047+.49*light*light,.08+.436*light*light);
    }
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  function finish() {
    if(!indices.length) return;
    const material=own(createUnlitMaterial3D({vertexColors:true,side:'double'}));
    material.shader=createCustomShader3D({key:'jy-peach-blossom',glsl:`
      vec4 customFragment(vec4 c,vec3 world,vec3 normal,vec2 uv) {
        float d=length(uv);
        vec2 dir=uv/max(d,.001);
        float q=dir.x*dir.x;
        float petal=dir.x*(16.*q*q-20.*q+5.);
        float lobe=.81+.179*petal;
        if(d>lobe) discard;
        vec3 rim=c.rgb*(.92+.16*petal)+vec3(.09,.074,.069)*smoothstep(.42,.86,d);
        vec3 rose=mix(vec3(.54,.083,.111),rim,smoothstep(.09,.61,d));
        return vec4(mix(vec3(.98,.65,.2),rose,smoothstep(.13,.191,d)),1.);
      }`});
    const mesh=scene.addChild(new Mesh3D(own(createGeometry3D({positions,colors,uvs,indices})),material));
    mesh.name='Peach blossom clusters';
    mesh.pickable=mesh.castShadow=mesh.receiveShadow=false;
  }
  return {floret,finish};
}

// Short, gnarled trunks. A cascade of buds and a few sunlit outer petals
// follow each branch, leaving negative space between the fans.
export function peach(b,flowers,x,z,size=1) {
  const rand=randomAt(x,z);
  const pt=(u,h,v)=>[x+size*u,h*size,z+size*v];
  const base=pt(0,0,0),knee=pt(.19,.89,-.13),heart=pt(-.06,1.5,.1);
  stem(b,base,knee,.27,.155,0x47382d,0x654038);
  stem(b,knee,heart,.16,.118,0x654038,0x482f2b);
  for(let i=0;i<5;i++) {
    const a=i*2.4+rand()*.58, u=Math.cos(a),v=Math.sin(a);
    const arm=pt(u*.82,1.41+i*.192,v*.82);
    stem(b,i===0?knee:heart,arm,.089,.045,0x40272b,0x75483d);
    for(const side of [-1,1]) {
      const away=1.14+rand()*.92, t=.25+rand()*.41;
      const bud=pt(u*away-v*t*side,1.6+i*.25+.53*rand(),v*away+u*t*side);
      stem(b,arm,bud,.046,.016,0x5a352a,0x8c493c);
      for(let j=0;j<6;j++) {
        const angle=2.4*j, radius=(.29+rand()*.58)*size;
        const px=bud[0]+radius*Math.cos(angle),pz=bud[2]+radius*Math.sin(angle);
        const py=bud[1]+(.54*rand()-.13)*size-.19*radius;
        stem(b,bud,[px,py,pz],.022,.006,0x754336,0x673735);
        for(let m=0;m<9;m++) {
          const r=(.056+.088*rand())*size;
          const s=rand()*.29*size, h=py+(.36*rand()-.14)*size;
          const light=Math.min(1,Math.max(.27,.55+.37*rand()+(h-bud[1])*.79));
          flowers.floret(px+Math.cos(m*2.4)*s,h,pz+Math.sin(m*2.4)*s,r,rand()*6.28,.56+rand()*.53,light);
        }
      }
    }
  }
}

export function bamboo(b,x,z,scale=1) {
  const rand=randomAt(x,z);
  for(let i=0;i<7;i++) {
    const a=i*2.4, u=Math.cos(a), v=Math.sin(a);
    const h=scale*(2.1+2*rand()), slope=rand()*.87;
    const node=(j)=>[x+u*(.28+j*slope),j*h,z+v*(.28+j*slope)];
    stem(b,node(0),node(1.04),.062,.031,0x263322,0x82a553);
    for(let j=1;j<=6;j++) {
      const at=node(j/6);
      stem(b,at,node(j/6+.009),.062,.06,0x50642d,0xccc682);
      if(j<3) continue;
      for(let k=0;k<6;k++) {
        const theta=k*.45+a+j, dx=Math.cos(theta),dz=Math.sin(theta);
        const p=(d,l,w=0)=>[at[0]+d*dx-w*dz,at[1]+l,at[2]+d*dz+w*dx];
        b.face(0x22482b,at,p(.35,.17,-.051),p(.55+rand()*.46,.04+rand()*.23),p(.27,.12,.048),k%2?0x85973d:0x599352);
      }
    }
  }
}

export function reeds(b,x,z,wet) {
  const rand=randomAt(x,z);
  for(let i=0;i<27;i++) {
    const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const h=(.28+rand()*.53)*(wet?1.27:.82);
    const p=(d,l,w=0)=>[x+d*dx-w*dz,l*h,z+d*dz+w*dx];
    const d=.41*rand(), tone=wet?0xa5bc72:0xddb95a;
    b.face(0x425642,p(d,0,-.035),p(d,0,.035),p(d+.16,.67,.04),p(d+.16,.67,-.04),0x67933b);
    b.triangle(0x67933b,p(d+.16,.67,.04),p(d+.16,.67,-.04),p(d+.51,1),tone);
    if(i%6===0) stem(b,p(d+.17,.63),p(d+.4,1.37),.042,.01,0x9a7442,0xead3a2);
  }
}

// Broken strata and ledges on the hidden side of the dungeon walls.
export function crag(b,x,z,r) {
  const rand=randomAt(x,z),count=7;
  const rings=[];
  const h=.43+rand()*.71, sx=rand()*.52-.26, sz=rand()*.42-.21;
  for(const [lift,radius] of [[-.07,1.13],[.43,1],[.86,.63],[1.11,.29]]) {
    const row=[];
    for(let i=0;i<count;i++) {
      const a=(i+rand()*.41)*Math.PI*2/count;
      const dx=Math.cos(a)*r*radius*(.68+.4*rand()), dz=Math.sin(a)*r*radius*(.56+.54*rand());
      row.push([x+dx+sx*lift,h*r*(lift+.16*(rand()-.5)),z+dz+sz*lift]);
    }
    rings.push(row);
  }
  for(let i=0;i<count;i++) {
    const j=(i+1)%count;
    for(let k=0;k<3;k++) {
      const lower=rings[k],upper=rings[k+1];
      const tone=k===0?0x1e222a:k===1?0x384449:0x484f52;
      b.triangle(tone,lower[i],upper[i],upper[j],0x475244);
      b.triangle(tone,lower[i],upper[j],lower[j],0x313736);
    }
    b.triangle(0x455358,rings[3][i],[x+sx,r*h*1.13,z+sz],rings[3][j],0x546465);
  }
}
