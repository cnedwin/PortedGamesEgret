// Offline only. Distances are metres. Local +Z faces the courtyard.
export const { abs, min, max, round, floor, sin, cos, PI, hypot, sqrt } = Math;
export const tau = PI * 2;
export const clamp = v => max(0, min(1, v));
export const mix = (a,b,t) => a+(b-a)*t;
export const point = (a,b,t) => a.map((x,i) => mix(x,b[i],t));
const sub = (a,b) => a.map((x,i) => x-b[i]);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => { const d = hypot(...a); if (!d) throw Error('Zero normal'); return a.map(x=>x/d); };
export const opposite = [-1,1];
export const slots = ['wood','ashlar','tile','metal','linen','seal','rock','fret'];
export const shade = (rgb,f) => [16,8,0].reduce((v,b)=>v+(round(min(255, ((rgb>>b)&255)*f))<<b),0);
export function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296);
}

// One welded lattice per curved surface. Hard corners deliberately split their normals.
export function mesh(quality) {
  const pos=[], nor=[], uv=[], rgb=[], indices=[];
  const lod=(h,m,l)=>quality==='high'?h:quality==='mid'?m:l;
  const rand = random(9335);
  function vertex(p,n,color,key,u,v) {
    const tile = slots.indexOf(key);
    if(tile<0 || !Number.isFinite(color)) throw Error('Bad finish '+key);
    pos.push(...p); nor.push(...n);
    uv.push(round(65535*((tile%4)+.048+.904*u)/4),round(65535*(floor(tile/4)+.048+.904*v)/2));
    for(const shift of [16,8,0]) {
      const value = ((color>>shift)&255)/255;
      rgb.push(round(255*(value<.04045 ? value/12.92 : ((value+.055)/1.055)**2.4)));
    }
    rgb.push(255);
  }
  function face(points,color,key='wood',coords=[[0,1],[1,1],[1,0],[0,0]]) {
    const k=pos.length/3;
    const normal = unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
    points.forEach((p,i)=>vertex(p,normal,color,key,...coords[i]));
    indices.push(k,k+1,k+2);
    if(points.length===4) indices.push(k,k+2,k+3);
  }
  function patch(n,m,fn,color,key='wood',closed=false) {
    const k=pos.length/3, rows=[];
    for(let j=0;j<=m;j++) {
      rows.push([]);
      for(let i=0;i<=n;i++) rows[j].push(fn(i/n,j/m,i,j));
    }
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const a=rows[j], t=sub(a[i===n?(closed?1:n):i+1],a[i?i-1:closed?n-1:0]);
      const b=sub(rows[min(j+1,m)][i],rows[max(j-1,0)][i]);
      const c=typeof color==='function'?color(i/n,j/m,i,j):color;
      vertex(a[i],unit(cross(t,b)),c,key,i/n,1-j/m);
      if(i&&j) {
        const d=k+j*(n+1)+i, l=d-1, r=d-n-1;
        indices.push(r-1,r,d,r-1,d,l);
      }
    }
  }
  function box(x,y,z,w,h,d,color,key='wood',yaw=0) {
    const a=cos(yaw), b=sin(yaw);
    const at=(u,v,t)=>[x+(u*w*a+t*d*b)*.5,y+v*h*.5,z+(t*d*a-u*w*b)*.5];
    for(const s of opposite) {
      face([at(-s,-1,s),at(s,-1,s),at(s,1,s),at(-s,1,s)],color,key);
      face([at(s,-1,s),at(s,-1,-s),at(s,1,-s),at(s,1,s)],color,key);
      face([at(-1,s,s),at(1,s,s),at(1,s,-s),at(-1,s,-s)],s>0?color:shade(color,.74),key);
    }
  }
  function tube(a,b,r,end,color,key='wood',n=lod(10,8,6),cap=true) {
    const axis=unit(sub(b,a)), u=unit(cross(axis,abs(axis[2])<.93?[0,0,1]:[0,1,0])), v=cross(axis,u);
    const at=(p,r,t)=>p.map((x,i)=>x+r*(u[i]*cos(t*tau)+v[i]*sin(t*tau)));
    patch(n,1,(t,j)=>at(j?b:a,j?end:r,t),color,key,true);
    if(cap) for(const s of opposite) {
      const start=pos.length/3;
      for(let i=0;i<n;i++) {
        const t=s*i/n;
        vertex(at(s<0?a:b,s<0?r:end,t),axis.map(x=>x*s),color,key,.5+.48*cos(t*tau),.5+.48*sin(t*tau));
        if(i>1) indices.push(start,start+i-1,start+i);
      }
    }
  }
  function lathe(x,y,z,profile,color,key='metal',n=lod(16,12,8)) {
    patch(n,profile.length-1,(u,v,i,j)=>{
      const [h,r,depth=r]=profile[j];
      return [x+sin(u*tau)*r,y+h,z+cos(u*tau)*depth];
    },color,key,true);
  }
  function oval(x,y,z,w,h,d,color,key='rock',n=lod(10,8,6),m=lod(7,5,4)) {
    // Small planar ends avoid pole singularities in the normal and tangent field.
    lathe(x,y,z,Array.from({length:m+1},(_,i)=>{
      const a=PI*(i/m-.5)*.995;
      return [sin(a)*h,w*cos(a),d*cos(a)];
    }),color,key,n);
  }
  function orient(angle) {
    for(let i=0;i<pos.length;i+=3) for(const data of [pos,nor]) {
      const x=data[i], z=data[i+2];
      data[i]=x*cos(angle)+z*sin(angle);
      data[i+2]=z*cos(angle)-x*sin(angle);
    }
  }
  return {pos,nor,rgb,uv,indices,face,patch,box,tube,lathe,oval,orient,lod,rand};
}

// The finished GLB has one opaque material and one draw. Keep the importer independent
// of mesh decoder extensions. Normalised byte colours and ushort UVs are core glTF.
export function encode(id,mesh,images) {
  const {pos,nor,rgb,uv,indices}=mesh, data=[], accessors=[], bufferViews=[];
  if(!pos.length||pos.length>=65535*3||!pos.every(Number.isFinite)||!nor.every(Number.isFinite)) throw Error('Bad mesh: '+id);
  let byteLength=0;
  function push(bytes) {
    const view=bufferViews.push({buffer:0,byteOffset:byteLength,byteLength:bytes.length})-1;
    const pad=(4-bytes.length%4)%4;
    byteLength+=bytes.length+pad;
    data.push(bytes,Buffer.alloc(pad));
    return view;
  }
  function attr(array,componentType,type,size,properties={}) {
    return accessors.push({bufferView:push(Buffer.from(array.buffer)),componentType,type,count:array.length/size,...properties})-1;
  }
  const bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  const p=new Float32Array(pos);
  p.forEach((x,i)=>{const k=i%3; bounds.min[k]=min(x,bounds.min[k]); bounds.max[k]=max(x,bounds.max[k]);});
  const attributes={
    POSITION:attr(p,5126,'VEC3',3,bounds), NORMAL:attr(new Float32Array(nor),5126,'VEC3',3),
    COLOR_0:attr(new Uint8Array(rgb),5121,'VEC4',4,{normalized:true}),
    TEXCOORD_0:attr(new Uint16Array(uv),5123,'VEC2',2,{normalized:true})
  };
  const primitive={attributes,indices:attr(new Uint16Array(indices),5123,'SCALAR',1),material:0};
  const embedded=images.map(buffer=>({bufferView:push(buffer),mimeType:'image/jpeg'}));
  const gltf={
    asset:{version:'2.0',generator:'Imperial Arena • Courtyard'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{name:id,mesh:0}],meshes:[{name:id,primitives:[primitive]}],
    materials:[{name:'Courtyard',doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},
      metallicRoughnessTexture:{index:2}},normalTexture:{index:1}}],
    textures:embedded.map((_,source)=>({source})),images:embedded,buffers:[{byteLength}],bufferViews,accessors
  };
  const json=Buffer.from(JSON.stringify(gltf)), meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const words=(...n)=>Buffer.from(new Uint32Array(n).buffer);
  return Buffer.concat([words(0x46546c67,2,28+meta.length+byteLength,meta.length,0x4e4f534a),meta,
    words(byteLength,0x004e4942),...data]);
}
