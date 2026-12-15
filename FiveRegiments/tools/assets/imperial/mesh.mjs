// Offline drafting in millimetres, +X anatomical left, +Y up, +Z forward.
// The motion library fixes the joint hierarchy and the captured bind pose.
// No input mesh, inverse bind matrix, material, texture or animation is copied.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { add, sub, mul, unit, cross, dot, qrot, qinv, qmul, qnorm, axisAngle, lerp3 } from '../../../src/view/rig.mjs';
export { add, sub, mul, unit, cross, dot, lerp3 };
const { MeshoptEncoder }=createRequire(import.meta.url)('meshoptimizer');
await MeshoptEncoder.ready;
export const { sin, cos, PI, abs, min, max, exp, pow, sqrt, hypot } = Math;
export const tau = 2 * PI;
export const clamp = x => max(0, min(1, x));
export const mix = (x, y, t) => x + (y - x) * t;
export function smooth(a,b,x) { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); }
export function weights(a,b,t) { return { [a]:1-t, [b]:t }; }
export function chain(knots) {
  return x => {
    for (let i=1;i<knots.length;i++) {
      const [a,l]=knots[i-1], [b,r]=knots[i];
      if (x<=b) return weights(l,r,smooth(a,b,x));
    }
    return knots.at(-1)[1];
  };
}
export function section(rows, x) {
  for (let i=1;i<rows.length;i++) {
    const p=rows[i-1], q=rows[i];
    if (x<=q[0]) return p.map((v,j)=>mix(v,q[j],clamp((x-p[0])/(q[0]-p[0]))));
  }
  return rows.at(-1);
}

// Tile (x, y, width, height). Gutter prevents neighbour colours at a distance.
export const pattern = {
  portrait:[0,0,2,2], scales:[2,0,2,1], robe:[2,1,2,1],
  hide:[0,2,1,1], gilt:[1,2,1,1], iron:[2,2,1,1], sash:[3,2,1,1],
  boot:[0,3,1,1], hair:[1,3,1,1], skin:[2,3,1,1], braid:[3,3,1,1]
};
export const edge = .043;
const uv = (key,u,v) => {
  const [x,y,w,h]=pattern[key];
  return [(x+edge+clamp(u)*(w-2*edge))/4,(y+edge+(key==='scales'?.365+.27*clamp(v):clamp(v))*(h-2*edge))/4];
};
const identity = [0,0,0,1];
export function drafting(file,id,quality) {
  const buf=readFileSync(file), data=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
  const { nodes }=data, root=nodes.findIndex(n=>n.name==='Armature');
  const jointIndices=data.skins[0].joints;
  const joints=new Map(jointIndices.map((index,i)=>[nodes[index].name,i]));
  nodes[0]={mesh:0,skin:0,name:id+'-skin'};
  nodes[nodes.length-2].name=id+'-garments';
  const pose={};
  function traverse(i,t,r) {
    const n=nodes[i];
    const p=add(t,qrot(r,n.translation??[0,0,0])), q=qnorm(qmul(r,n.rotation??identity));
    pose[n.name]={p,q};
    for (const c of n.children??[]) traverse(c,p,q);
  }
  traverse(root,[0,0,0],identity);
  const human=id!=='horse';
  const scale=human?1620/(pose.head.p[1]-min(pose.foot_l.p[1],pose.foot_r.p[1])+.08):1000;
  const left=human?sub(pose.thigh_l.p,pose.thigh_r.p):[1,0,0];
  const rotation=axisAngle([0,1,0],Math.atan2(left[2],left[0]));
  const at=name=>mul(qrot(rotation,pose[name].p),scale);
  const bind=jointIndices.flatMap(i=>{
    const {p,q}=pose[nodes[i].name], inv=qinv(q);
    return [...qrot(inv,[1,0,0]),0,...qrot(inv,[0,1,0]),0,...qrot(inv,[0,0,1]),0,...qrot(inv,mul(p,-1)),1];
  });
  const high=quality==='high', low=quality==='low', lod=(h,m,l)=>high?h:low?l:m;
  const positions=[], normals=[], tex=[], bones=[], blend=[], indices=[];
  const lo=[Infinity,Infinity,Infinity], hi=lo.map(x=>-x);
  function vertex(p,n,st,w) {
    const v=mul(qrot(qinv(rotation),p),1/scale);
    if (!v.every(Number.isFinite)||!n.every(Number.isFinite)||!st.every(Number.isFinite)) throw Error('Invalid geometry '+p);
    positions.push(...v); normals.push(...qrot(qinv(rotation),n)); tex.push(...st.map(x=>Math.round(65535*x)));
    for (let k=0;k<3;k++) {
      lo[k]=min(lo[k],Math.fround(v[k])); hi[k]=max(hi[k],Math.fround(v[k]));
    }
    const skin=typeof w==='string'?[[w,1]]:Object.entries(w).filter(([,b])=>b>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
    if(!skin.length) throw Error('Unbound vertex');
    const total=skin.reduce((sum,[,b])=>sum+b,0); let left=255;
    for(let k=0;k<4;k++) {
      if(k>=skin.length) {bones.push(0);blend.push(0);continue;}
      const [key,b]=skin[k];
      if (!joints.has(key)) throw Error('Missing joint '+key);
      const weight=k===skin.length-1?left:min(left,Math.round(255*b/total));
      bones.push(joints.get(key)); blend.push(weight); left-=weight;
    }
  }
  // Parametric patches have explicit UV seams and shared smooth normals around closed loops.
  function patch(key,nu,nv,fn,skin,options={}) {
    const {closed=true,reverse=false}=options;
    const base=positions.length/3, stride=nu+1;
    const points=[];
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) points.push(fn(i/nu,j/nv,i,j));
    const get=(i,j)=>points[min(nv,max(0,j))*stride+(i<0?(closed?nu-1:0):i>nu?(closed?1:nu):i)].p;
    for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
      const k=i+j*stride, {p,w,st,n}=points[k];
      const tangent=sub(get(i+1,j),get(i-1,j)), side=sub(get(i,j+1),get(i,j-1));
      const normal=n??unit(reverse?cross(side,tangent):cross(tangent,side));
      vertex(p,normal,uv(key,...(st??[i/nu,j/nv])),w??(typeof skin==='function'?skin(p,i/nu,j/nv):skin));
      if(i&&j) {
        const d=base+k,c=d-1,b=d-stride,a=b-1;
        if (reverse) indices.push(a,c,b,c,d,b);
        else indices.push(a,b,c,c,b,d);
      }
    }
  }
  // A tailoring section is [height, half width, half depth, centre Z, centre X].
  function loft(key,rows,skin,segments=lod(32,20,12),options={}) {
    const {range=[-PI,PI],warp,texture}=options;
    patch(key,segments,rows.length-1,(u,v,i,j)=>{
      const [h,a,b,z=0,x=0]=rows[j], angle=mix(...range,u);
      const p=[x+a*sin(angle),h,z+b*cos(angle)];
      return {p:warp?warp(p,angle,v,i,j):p,st:texture?.(u,v,angle,h)};
    },skin,{closed:range[1]-range[0]>=tau-.0001,reverse:options.reverse});
  }
  // Sweep elliptical cross-sections along a seam. Frames are parallel transported to avoid twist flips.
  function seam(key,rows,skin,segments=lod(10,7,5),options={}) {
    let side=options.side??[1,0,0];
    const frames=rows.map(([p,w,h=w],j)=>{
      const before=rows[max(0,j-1)][0],after=rows[min(j+1,rows.length-1)][0];
      const tangent=unit(sub(after,before));
      if(abs(dot(side,tangent))>.99) side=abs(tangent[1])<.8?[0,1,0]:[0,0,1];
      const front=unit(cross(side,tangent));
      side=unit(cross(tangent,front));
      return [p,mul(side,w),mul(front,h)];
    });
    const {range=[-PI,PI],warp}=options;
    patch(key,segments,rows.length-1,(u,v,i,j)=>{
      const [centre,left,front]=frames[j],a=mix(...range,u);
      const p=add(centre,add(mul(left,sin(a)),mul(front,cos(a))));
      return {p:warp?warp(p,a,v,i,j):p,w:rows[j][3],st:options.texture?.(u,v)};
    },skin,{closed:range[1]-range[0]>=tau-.0001});
  }
  function oval(key,center,radii,skin,n=lod(12,8,6),m=lod(8,5,4)) {
    const [x,y,z]=center,[a,b,c]=radii;
    patch(key,n,m,(u,v)=>{
      const phi=u*tau-PI,theta=(v-.5)*(PI-.014);
      const dx=sin(phi)*cos(theta),dy=sin(theta),dz=cos(phi)*cos(theta);
      return {p:[x+dx*a,y+dy*b,z+dz*c],n:unit([dx/a,dy/b,dz/c])};
    },skin);
  }
  function glb(images,extras) {
    if(positions.length/3>65535) throw Error('16 bit index overflow');
    const views=[],accessors=[],chunks=[];
    let size=0, fallbackSize=0;
    function append(bytes) {
      const index=views.length;
      views.push({buffer:0,byteOffset:size,byteLength:bytes.length});
      const pad=(4-bytes.length%4)%4;
      chunks.push(bytes,Buffer.alloc(pad)); size+=bytes.length+pad;
      return index;
    }
    function attr(values,F,type,componentType,options={}) {
      const count=values.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type]);
      let source=new Uint8Array(new F(values).buffer);
      if(F===Int8Array) {
        const aligned=new Uint8Array(count*4);
        for(let i=0;i<count;i++) aligned.set(source.subarray(i*3,i*3+3),i*4);
        source=aligned;
      }
      const byteStride=source.byteLength/count;
      const mode=type==='SCALAR'?'TRIANGLES':'ATTRIBUTES';
      const compressed=MeshoptEncoder.encodeGltfBuffer(source,count,byteStride,mode);
      const bufferView=append(compressed);
      const packed={...views[bufferView],byteStride,mode,count};
      const view={buffer:1,byteOffset:fallbackSize,byteLength:source.byteLength,extensions:{EXT_meshopt_compression:packed}};
      if(type!=='SCALAR'&&type!=='MAT4') view.byteStride=byteStride;
      views[bufferView]=view;
      fallbackSize+=(source.byteLength+3)&~3;
      return accessors.push({bufferView,componentType,count,type,...options})-1;
    }
    const attributes={
      POSITION:attr(positions,Float32Array,'VEC3',5126,{min:lo,max:hi}),
      NORMAL:attr(normals.map(x=>Math.round(127*x)),Int8Array,'VEC3',5120,{normalized:true}),
      TEXCOORD_0:attr(tex,Uint16Array,'VEC2',5123,{normalized:true}),
      JOINTS_0:attr(bones,Uint8Array,'VEC4',5121),
      WEIGHTS_0:attr(blend,Uint8Array,'VEC4',5121,{normalized:true})
    };
    const primitive={attributes,indices:attr(indices,Uint16Array,'SCALAR',5123),material:0};
    const inverseBindMatrices=attr(bind,Float32Array,'MAT4',5126);
    const sources=images.map(bytes=>({bufferView:append(bytes),mimeType:'image/jpeg'}));
    const extensions=['KHR_mesh_quantization','EXT_meshopt_compression'];
    const doc={
      extensionsUsed:extensions,extensionsRequired:extensions,
      asset:{version:'2.0',generator:'Imperial Arena • workshop'},scene:0,scenes:[{nodes:[root]}],nodes,
      meshes:[{name:id+'-'+quality,extras,primitives:[primitive]}],
      skins:[{name:'Armature',joints:jointIndices,inverseBindMatrices}],
      materials:[{name:id+'-weave',doubleSided:true,pbrMetallicRoughness:{
        baseColorTexture:{index:0},metallicRoughnessTexture:{index:2}
      },normalTexture:{index:1,scale:.82}}],
      samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],
      textures:sources.map((_,source)=>({source,sampler:0})),images:sources,
      accessors,bufferViews:views,buffers:[{byteLength:size},{byteLength:fallbackSize,extensions:{EXT_meshopt_compression:{fallback:true}}}]
    };
    const json=JSON.stringify(doc),header=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4));
    const words=(...n)=>Buffer.from(new Uint32Array(n).buffer);
    return Buffer.concat([words(0x46546c67,2,28+header.length+size,header.length,0x4e4f534a),header,words(size,0x004e4942),...chunks]);
  }
  return {id,at,high,low,lod,patch,loft,oval,seam,glb,count:()=>indices.length/3};
}
