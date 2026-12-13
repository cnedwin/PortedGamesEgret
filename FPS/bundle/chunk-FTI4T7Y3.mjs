import{$a as nt,Aa as He,Ba as fe,Ca as Xe,Da as ie,Ea as pe,F as Ve,Fa as me,Ga as Ke,Ha as Je,Ia as ge,Ja as Qe,K as Ge,L as oe,La as Ze,M as ae,Ma as et,Na as tt,O as We,Oa as it,P as Y,Qa as ve,Ra as st,Sa as rt,Ta as be,a as T,aa as Ue,ab as ot,bb as at,cb as lt,db as ct,eb as ut,qa as je,ra as $e,t as Be,u as Ne,ua as U,va as qe,ya as Ye,za as de}from"./chunk-SWSUH6WS.mjs";function ye(a){return a.geometry.topology==="triangles"&&a.material.depthWrite&&!a.material.billboard&&!a.material.screenSpace}function we(a){return a.isTransparent||a.transmission>0}function*ht(a,e,t,i,n,s){let r=[],o=new Map,l=!1,c=!1,h=!1,u=a.overrideMaterial?.isDisposed?void 0:a.overrideMaterial;function d(p,g,D,M,A,C){if(!g.visible||g.isDisposed||C<=0)return;let S=p.geometry,x={mesh:p,geometry:S,material:g,start:A,count:C,depth:0};!M&&we(g)&&g.softness>0&&(h=!0);let E=s>1&&!p.isInstanced&&!D&&!p.skeleton&&!S.morphTargets.length&&!g.billboard&&!g.screenSpace&&!g.wireframe&&(M?!Array.isArray(p.material):!we(g))?[S.id,g.id,M,M?!1:p.receiveShadow].join("/"):"";E&&o.set(E,(o.get(E)??0)+1),r.push({item:x,mirrored:D,shadow:M,group:E})}function*f(p,g,D=!1){if(yield void 0,!p.visible&&!D)return;let M=p.scale,A=M[0]*M[1]*M[2]<0,C=g!==A;if(p.kind==="light"){let S=p;S.castShadow&&S.intensity>0&&["directional","spot","point"].includes(S.lightType)&&(l=!0)}else if(p.kind==="mesh"){let S=p,x=S.geometry;if(!x.isDisposed&&x.drawCount&&x.getAttribute("position")){let b=n&&S.castShadow;c||=b;let E=(P,k,z)=>{let R=S.materialAt(P);R.visible&&(S.layers&e.layerMask&&d(S,u??R,C,!1,k,z),b&&x.topology==="triangles"&&!R.billboard&&d(S,R,C,!0,k,z))};if(Array.isArray(S.material)&&x.groups.length)for(let P of x.groups)E(P.materialIndex,P.start,P.count),yield void 0;else E(0,0,x.drawCount)}}for(let S of p.children)yield*f(S,C,p instanceof qe&&p.levels.some(x=>x.object===S))}let m=!1;for(let p=a.parent;p;p=p.parent){let g=p.scale;g[0]*g[1]*g[2]<0&&(m=!m)}yield*f(a,m);let v=l&&c;for(let{item:p,mirrored:g,shadow:D,group:M}of r){if(D&&!v){yield void 0;continue}let A=p.material,C=i!==void 0&&ie(A),S=D?"depth":C?i:t,x=!D&&!C&&A.transmission>0&&A.shading==="standard",b=!D&&v&&p.mesh.receiveShadow,E=!D&&h&&!we(A),P=M&&(o.get(M)??0)>=s?2:1;for(let k=0;k<P;k++){let z={item:p,mirrored:g,kind:S,shadows:v,soft:h,grab:x,batch:k===1};yield z,b&&(yield{...z,shadows:!1}),E&&(A.softness>0&&(yield{...z,soft:!1},b&&(yield{...z,soft:!1,shadows:!1})),ye(p)&&(yield{...z,kind:"scene-depth"}))}}}var xe=["internal","geometry","instances","animation","materials","textures","targets","canvas","shadows","post","readback"];function Ft({size:a,format:e,mipLevelCount:t=1,sampleCount:i=1}){let[n=1,s=1,r=1]=a,o=e.startsWith("bc")||e.startsWith("etc2-")||e.startsWith("astc-"),l=o?4:1,c=o?e.startsWith("bc1-")||e.startsWith("etc2-rgb8unorm")?8:16:e==="rgba16float"?8:4,h=0;for(let u=0;u<t;u++)h+=Math.ceil(n/l)*Math.ceil(s/l),n=Math.max(1,Math.floor(n/2)),s=Math.max(1,Math.floor(s/2));return h*c*r*i}var le=class{#s;#t={};#r=new WeakMap;#c;#o=0;#h=0;constructor(e){if(e!==void 0&&(!Number.isSafeInteger(e)||e<0))throw new T("WORLD3D_INPUT_INVALID","memoryBudgetBytes");this.#s=e;for(let t of xe)this.#t[t]={bytes:0,count:0}}prepare(e){let t=this.#c,i=[];this.#c=i;try{return e()}catch(n){for(let s of i)try{this.destroy(s)}catch{}throw n}finally{this.#c=t}}buffer(e,t,i){let n=e.createBuffer(i);return this.charge(n,t,i.size),n}texture(e,t,i){let n=e.createTexture(i);return this.charge(n,t,Ft(i)),n}charge(e,t,i){if(this.#r.has(e))return;this.#c?.push(e);let n=this.#t[t];this.#r.set(e,{usage:n,bytes:i}),n.bytes+=i,n.count++,this.#o+=i,this.#h=Math.max(this.#h,this.#o)}destroy(e){if(!e)return;e.destroy();let t=this.#r.get(e);t&&(this.#r.delete(e),t.usage.bytes-=t.bytes,t.usage.count--,this.#o-=t.bytes)}forgetDevice(){this.#r=new WeakMap,this.#o=0;for(let e of xe)this.#t[e]={bytes:0,count:0}}snapshot(){let e={};for(let i of xe)e[i]=Object.freeze({...this.#t[i]});let t=this.#s===void 0?0:Math.max(0,this.#o-this.#s);return Object.freeze({budgetBytes:this.#s,usedBytes:this.#o,peakBytes:this.#h,overBudget:t>0,excessBytes:t,byCategory:Object.freeze(e)})}};var Bt=4,Me=32,dt=Me*16,Nt=512,Vt=4,Gt=8,mt=1,H=a=>Object.freeze({status:a});function ft(a,e){return!a||!e?H("unavailable"):e<a?H("inverted"):e===a?H("equal"):Object.freeze({status:"ready",milliseconds:Number(e-a)/1e6})}function se(a,e){a.span.time=H(e);for(let{cell:t}of a.samples)t.time=a.span.time}function Wt(a,e){let t=0n,i=0n,n;for(let{index:s,cell:r}of a.samples){let o=e[s]??0n,l=e[s+1]??0n;r.time=ft(o,l),!o||!l?n="unavailable":(o<i||l<o)&&(n??="inverted"),t||(t=o),i=l}a.span.time.status==="pending"&&(a.span.time=n?H(n):ft(t,i))}async function Ut(a,e){try{if(await a.read.mapAsync(mt),a.batch!==e)return;try{e.words=new BigUint64Array(a.read.getMappedRange()).slice(),e.words.length<e.samples.length*2&&(e.words=null)}finally{a.read.unmap()}}catch{e.words=null}}function pt(a,e){delete a.batch,a.queries.destroy(),e.destroy(a.resolve),e.destroy(a.read)}function jt(a,e,t,i){let n=0,s=0;for(let r of a)n+=r.drawCalls,s+=r.triangles;return Object.freeze({drawCalls:n,triangles:s,cpuSubmissionMs:t,reflections:Object.freeze(i),passes:Object.freeze(a),get gpuTime(){return e.time},get gpuCoverage(){let r=0,o=0,l=0;for(let{gpuTime:c}of a)c.status!=="disabled"&&(r++,c.status==="ready"&&o++,c.status==="pending"&&l++);return Object.freeze({total:r,ready:o,pending:l,validRatio:r?o/r:null})}})}var Se=class{slot;span;passes=[];samples=[];encoded=new Map;active=[];reflections={rendered:0,reused:0};view="main";viewIndex=-1;cpuMs=0;count=0;constructor(e,t){this.slot=e,this.span={time:H(t)}}},ce=class{memory;#s=[];#t;constructor(e){this.memory=e}get current(){return this.#t}acquire(e){let t=this.#s.find(s=>!s.batch);if(t||this.#s.length>=Bt)return t;let i=e.createQuerySet({type:"timestamp",count:Me*2}),n;try{n=this.memory.buffer(e,"readback",{size:dt,usage:Nt|Vt});let s=this.memory.buffer(e,"readback",{size:dt,usage:Gt|mt}),r={queries:i,resolve:n,read:s};return this.#s.push(r),r}catch(s){throw i.destroy(),this.memory.destroy(n),s}}capture(e,t,i,n){if(this.#t)throw new T("WORLD3D_INPUT_INVALID","nested frame measurement");this.poll();let s,r=n?t?"context-lost":"unsupported":"disabled";if(n&&!t&&e.features?.has("timestamp-query"))try{s=this.acquire(e),r=s?"pending":"busy"}catch{r="unavailable"}let o=new Se(s,r);this.#t=o;try{let l=i();if(l&&typeof l.then=="function")throw Promise.resolve(l).catch(()=>{}),new T("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");return s&&this.#s.includes(s)&&(o.encoded.size||o.active.length?(se(o,"unavailable"),this.discard(s)):o.samples.length?this.resolve(e,s,o):o.span.time=H("unavailable")),jt(o.passes,o.span,o.cpuMs,o.reflections)}catch(l){throw s&&this.#s.includes(s)&&this.discard(s),l}finally{this.#t=void 0}}discard(e){this.#s.splice(this.#s.indexOf(e),1),pt(e,this.memory)}resolve(e,t,i){let n={span:i.span,samples:i.samples};t.batch=n;try{let s=e.createCommandEncoder(),r=n.samples.length*2;s.resolveQuerySet(t.queries,0,r,t.resolve,0),s.copyBufferToBuffer(t.resolve,0,t.read,0,r*8),e.queue.submit([s.finish()]),Ut(t,n)}catch{se(n,"unavailable"),this.discard(t)}}poll(){for(let e=this.#s.length-1;e>=0;e--){let t=this.#s[e];if(!t)continue;let i=t.batch;!i||i.words===void 0||(i.words===null?(se(i,"unavailable"),this.discard(t)):(Wt(i,i.words),delete t.batch))}}reset(e){let t=e?"context-lost":"unavailable";this.#t&&se(this.#t,t);for(let i of this.#s)i.batch&&se(i.batch,t),pt(i,this.memory);this.#s.length=0}begin(e,t,i,n,s,r,o){let l=this.#t;if(!l)return e.beginRenderPass(t);let c={time:l.span.time},h={view:l.view,viewIndex:l.viewIndex,kind:i,stage:r,width:n,height:s,...o?{shadowMapSizes:Object.freeze(o)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return c.time}},u=l.count++*2;l.slot&&c.time.status==="pending"&&(u<Me*2?t.timestampWrites={querySet:l.slot.queries,beginningOfPassWriteIndex:u,endOfPassWriteIndex:u+1}:(l.span.time=H("overflow"),c.time=l.span.time));let d=l.encoded.get(e);return d||(d=[],l.encoded.set(e,d)),d.push({pass:h,index:u,cell:c}),l.active.push({pass:h,start:performance.now()}),e.beginRenderPass(t)}record(e){let t=this.#t?.active.at(-1)?.pass;t&&(t.drawCalls++,t.triangles+=e)}end(e,t=!1){e.end();let i=this.#t?.active.pop();i&&(t&&(i.pass.drawCalls=i.pass.triangles=1),i.pass.cpuSubmissionMs=performance.now()-i.start,Object.freeze(i.pass))}submitted(e){let t=this.#t;if(!t)return;let i=t.encoded.get(e);if(i){for(let n of i)t.passes.push(n.pass),n.cell.time.status==="pending"&&t.samples.push(n);t.encoded.delete(e)}}};var $t=64,qt=8,Yt=2,gt=16,De=4,J=2,re="rgba16float",ne="rgba8unorm",Ht={down:ot,up:at,fxaa:ut,ssao:nt,dof:lt},ue=class{metrics;scene=new Y(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new Y(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let e=new Ue("unlit",{side:"double"});return e.fog=!1,e.toneMapped=!1,e})();#s;#t;#r;#c;#o;#h;#A;#j=new Map;#w=new Map;#a=[];#e=[];#y;#n;#d;#f=0;#N=new Float32Array(tt);#p;#O;#i;#u;#x={inverseProjection:new Float32Array(16)};#V;#m;#g;#E=1;#P=1;constructor(e,t,i){this.metrics=i,this.#t=t,this.#s=e,this.#r=e.createBindGroupLayout({entries:[{binding:0,visibility:J,buffer:{}},{binding:1,visibility:J,texture:{}},{binding:2,visibility:J,sampler:{}},{binding:3,visibility:J,texture:{}},{binding:4,visibility:J,texture:{sampleType:"depth"}},{binding:5,visibility:J,texture:{}},{binding:6,visibility:J,texture:{}}]}),this.#c=e.createPipelineLayout({bindGroupLayouts:[this.#r]}),this.#o=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#h=this.#t.texture(e,"post",{size:[1,1],format:ne,usage:De|Yt}),e.queue.writeTexture({texture:this.#h},new Uint8Array(4),{},[1,1]),this.#A=this.#h.createView(),this.#i=this.#t.texture(e,"post",{size:[1,1],format:"depth24plus",usage:De|gt}),this.#u=this.#i.createView()}surface(e,t,i,n){if(e&&e.width===t&&e.height===i)return e;let s=this.#t.prepare(()=>{let r=this.#t.texture(this.#s,"post",{size:[t,i],format:n,usage:gt|De});return{texture:r,view:r.createView(),width:t,height:i}});return this.#t.destroy(e?.texture),s}pipeline(e,t,i){let n=e==="composite"?this.#g:void 0,s=n?"composite|"+n.key:e,r=s+"/"+t+(i?"/add":""),o=this.#w.get(r);if(o)return o;let l=this.#j.get(s);l||this.#j.set(s,l=this.#s.createShaderModule({code:e==="composite"?ct(n?.wgsl):Ht[e],label:"post/"+s}));let c={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};return o=this.#s.createRenderPipeline({label:"post/"+r,layout:this.#c,vertex:{module:l,entryPoint:"vertexMain"},fragment:{module:l,entryPoint:"fragmentMain",targets:[{format:t,...i?{blend:c}:{}}]},primitive:{topology:"triangle-list"}}),this.#w.set(r,o),o}pass(e,t,i,n,s,r,o,l,c,h=this.#E,u=this.#P){let d=this.#s,f=this.#e[this.#f];f||(f=this.#e[this.#f]={buffer:this.#t.buffer(d,"post",{size:this.#N.byteLength,usage:$t|qt}),group:void 0,source:void 0,bloom:void 0,depth:void 0,ao:void 0,mask:void 0}),this.#f++;let m=this.#N,v=this.#V??this.#u,p=this.#m??this.#A,g=this.#p??this.#A;it(m,o,l,this.#x,this.#m!==void 0,this.#E,this.#P,this.#g,this.#O),d.queue.writeBuffer(f.buffer,0,m);let D=p===s?this.#A:p;(!f.group||f.source!==i||f.bloom!==n||f.depth!==v||f.ao!==D||f.mask!==g)&&(f.group=d.createBindGroup({layout:this.#r,entries:[{binding:0,resource:{buffer:f.buffer}},{binding:1,resource:i},{binding:2,resource:this.#o},{binding:3,resource:n},{binding:4,resource:v},{binding:5,resource:D},{binding:6,resource:g}]}),f.source=i,f.bloom=n,f.depth=v,f.ao=D,f.mask=g);let M=this.metrics.begin(e,{colorAttachments:[{view:s,loadOp:r?"load":"clear",storeOp:"store",clearValue:[0,0,0,0]}]},"postprocess",h,u,c);M.setPipeline(t),M.setBindGroup(0,f.group),M.draw(3),this.metrics.end(M,!0)}run(e,t,i,n,s,r,o,l,c,h,u,d){this.#f=0,this.#x=s,this.#V=i,this.#m=void 0,this.#g=void 0,this.#E=r,this.#P=o,this.#p=n,this.#O=n?u:void 0;let f=this.#A;if(u.ssao&&i&&u.ssaoIntensity>0){let g=this.#n=this.surface(this.#n,r,o,ne);this.pass(e,this.pipeline("ssao",ne,!1),t,f,g.view,!1,[Math.max(u.ssaoRadius,.001),u.ssaoIntensity,u.ssaoBias,0],[0,0,0,0],"ssao"),this.#m=g.view}if(u.dof&&i&&u.dofRadius>0){let g=this.#d=this.surface(this.#d,r,o,re);this.pass(e,this.pipeline("dof",re,!1),t,f,g.view,!1,[u.dofFocus,Math.max(u.dofRange,.001),u.dofRadius,0],[0,0,0,0],"dof"),t=g.view}let m=rt(u,r,o);if(m>0){let g=this.pipeline("down",re,!1),D=this.pipeline("up",re,!0),M=r,A=o,C=t;for(let S=0;S<m;S++){let x=M,b=A;M=Math.max(M>>1,1),A=Math.max(A>>1,1);let E=this.#a[S]=this.surface(this.#a[S],M,A,re);this.pass(e,g,C,f,E.view,!1,[1/x,1/b,u.bloomThreshold,Math.min(Math.max(u.bloomKnee,0),1)],[S===0?1:0,0,0,0],"bloom-down",M,A),C=E.view}for(let S=m-1;S>0;S--){let x=this.#a[S],b=this.#a[S-1];this.pass(e,D,x.view,f,b.view,!0,[1/x.width,1/x.height,0,0],[0,0,0,0],"bloom-up",b.width,b.height)}}this.#g=i&&u.custom?.wgsl!==void 0?u.custom:void 0;let v=m>0?this.#a[0].view:f,p=new Float32Array(8);if(u.fxaa){let g=this.#y=this.surface(this.#y,r,o,ne);be(p,u,m,d,!0),this.pass(e,this.pipeline("composite",ne,!1),t,v,g.view,!1,[...p.subarray(0,4)],[...p.subarray(4,8)],"composite"),this.pass(e,this.pipeline("fxaa",c,!1),g.view,f,l,!1,[1/r,1/o,h?1:0,0],[0,0,0,0],"fxaa")}else be(p,u,m,d,!h),this.pass(e,this.pipeline("composite",c,!1),t,v,l,!1,[...p.subarray(0,4)],[...p.subarray(4,8)],"composite");return this.#f}dispose(){for(let e of this.#a)this.#t.destroy(e.texture);this.#t.destroy(this.#y?.texture),this.#t.destroy(this.#n?.texture),this.#t.destroy(this.#d?.texture),this.#t.destroy(this.#i);for(let e of this.#e)this.#t.destroy(e.buffer);this.#t.destroy(this.#h),this.#a.length=0,this.#e.length=0,this.#y=void 0,this.#n=void 0,this.#d=void 0,this.#w.clear(),this.#j.clear(),this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var Xt=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
    cameraPosition: vec4f,
    fogColor: vec4f,
    fogParams: vec4f,
    ambient: vec4f,
    hemisphereSky: vec4f,
    hemisphereGround: vec4f,
    lightCounts: vec4f,
    directionalDirection: array<vec4f, 4>,
    directionalColor: array<vec4f, 4>,
    pointPosition: array<vec4f, 8>,
    pointColor: array<vec4f, 8>,
    spotPosition: array<vec4f, 4>,
    spotDirection: array<vec4f, 4>,
    spotColor: array<vec4f, 4>,
    spotCone: array<vec4f, 4>,
    shadowMatrix: array<mat4x4f, 4>,
    shadowRect: array<vec4f, 4>,
    shadowParams: array<vec4f, 4>,
    output: vec4f,
    cascadeSplits: vec4f,
    cascadeInfo: vec4f,
    pointShadow: vec4f,
    clipPlanes: array<vec4f, 4>,
    clipInfo: vec4f,
    tileGrid: vec4f,   // tiles across, tiles down, tile edge in pixels, viewport origin x
    tileInfo: vec4f,   // x: tiled point lights (0 = none), y: header base, z: index base, w: viewport origin y
}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(8) var<storage, read> tiledLights: array<vec4f>;
@group(0) @binding(1) var shadowMap: texture_depth_2d;
@group(0) @binding(2) var shadowSampler: sampler_comparison;
@group(0) @binding(3) var environmentMap: texture_cube<f32>;
@group(0) @binding(4) var environmentSampler: sampler;
@group(0) @binding(5) var sceneColor: texture_2d<f32>;
@group(0) @binding(6) var sceneColorSampler: sampler;
@group(0) @binding(7) var sceneDepthMap: texture_depth_2d;
// Distance from the camera plane to the solid scene behind this pixel and to the surface itself;
// hooks may read them. Without a depth image the scene counts as far away.
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
// This pixel's place on the output, counted from the top row.
var<private> surfacePixel: vec2f = vec2f(0.0);
`,Kt=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
}
@group(0) @binding(0) var<uniform> frame: Frame;
`,Jt=`
const PI = 3.141592653589793;
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
var<private> surfacePixel: vec2f = vec2f(0.0);
`,Qt=`
struct Material {
    color: vec4f,
    emissive: vec4f,
    surface: vec4f,      // metallic, roughness, normal scale, occlusion strength
    specular: vec4f,     // rgb and shininess
    params: vec4f,       // alpha cutoff, environment scale, clearcoat strength, clearcoat roughness
    uvRow0: vec4f,       // uv' = (dot(uvRow0.xyz, (uv, 1)), dot(uvRow1.xyz, (uv, 1)))
    uvRow1: vec4f,
    sprite: vec4f,       // rotation, size attenuation flag, mirror image distortion and strength
    custom: array<vec4f, 4>, // parameters of the optional fragment hook
    sheen: vec4f,        // color scaled by strength, roughness
    extra: vec4f,        // light map intensity, transmission, index of refraction, thickness
    attenuation: vec4f,  // color after the attenuation distance; w: that distance (0 = none)
    splat: vec4f,        // how often each ground layer repeats
}
@group(1) @binding(0) var<uniform> material: Material;
@group(1) @binding(1) var mapTexture: texture_2d<f32>;
@group(1) @binding(2) var mapSampler: sampler;
@group(1) @binding(3) var normalTexture: texture_2d<f32>;
@group(1) @binding(4) var normalSampler: sampler;
@group(1) @binding(5) var metallicRoughnessTexture: texture_2d<f32>;
@group(1) @binding(6) var metallicRoughnessSampler: sampler;
@group(1) @binding(7) var occlusionTexture: texture_2d<f32>;
@group(1) @binding(8) var occlusionSampler: sampler;
@group(1) @binding(9) var emissiveTexture: texture_2d<f32>;
@group(1) @binding(10) var emissiveSampler: sampler;
@group(1) @binding(11) var lightTexture: texture_2d<f32>;
@group(1) @binding(12) var lightSampler: sampler;
@group(1) @binding(13) var reflectionTexture: texture_2d<f32>;
@group(1) @binding(14) var reflectionSampler: sampler;

struct Object {
    model: mat4x4f,
    normal0: vec4f,
    normal1: vec4f,
    normal2: vec4f,
    bind: mat4x4f,
    morph: vec4i,                    // vertex count, channels per target, active count
    morphIndices: array<vec4i, 2>,
    morphWeights: array<vec4f, 2>,
}
@group(2) @binding(0) var<uniform> object: Object;
@group(3) @binding(0) var<storage, read> bones: array<mat4x4f>;
@group(3) @binding(1) var<storage, read> morphData: array<vec4f>;
`;function Zt(a){let e=["@location(0) position: vec3f","@builtin(vertex_index) vertexIndex: u32"];return a.normal&&e.push("@location(1) normal: vec3f"),a.uv&&e.push("@location(2) uv: vec2f"),a.tangent&&e.push("@location(3) tangent: vec4f"),a.vertexColor&&e.push("@location(4) color: vec4f"),a.uv1&&e.push("@location(7) uv1: vec2f"),(a.skinning||a.skinInstancing)&&e.push("@location(5) joints: vec4u","@location(6) weights: vec4f"),a.skinInstancing&&e.push("@location(13) instanceAnimation: vec4f","@location(14) instanceAnimation2: vec4f","@location(15) instanceLook: vec4f"),a.instancing&&e.push("@location(8) instance0: vec4f","@location(9) instance1: vec4f","@location(10) instance2: vec4f","@location(11) instance3: vec4f"),a.instanceColor&&e.push("@location(12) instanceColor: vec4f"),`
struct VertexInput {
    ${e.join(`,
    `)},
}
struct VertexOutput {
    @builtin(position) clip: vec4f,
    @location(0) worldPosition: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) tangent: vec4f,
    @location(4) color: vec4f,
    @location(5) uv1: vec2f,
}
fn morphDelta(targetIndex: i32, channel: i32, vertexIndex: u32) -> vec3f {
    let texel = (targetIndex * object.morph.y + channel) * object.morph.x + i32(vertexIndex);
    return morphData[texel].xyz;
}
${a.skinInstancing?`
// The bones table holds every frame of every clip. The fourth float of an instance carries what all
// instances share: matrices per frame, and the bone that may turn.
fn bakedBone(joint: u32, frame: f32, packed: f32) -> mat4x4f {
    return bones[u32(frame) * (u32(packed) % 2048u) + joint];
}
// One table entry for an instance: between two frames of its clip, and of a second clip when it has one.
fn bakedBlend(joint: u32, a: vec4f, b: vec4f) -> mat4x4f {
    var pose = bakedBone(joint, a.x, a.w) * (1.0 - a.z) + bakedBone(joint, a.y, a.w) * a.z;
    if (b.w > 0.0) { pose = pose * (1.0 - b.w) + (bakedBone(joint, b.x, a.w) * (1.0 - b.z) + bakedBone(joint, b.y, a.w) * b.z) * b.w; }
    return pose;
}
fn bakedJoint(joint: u32, a: vec4f, b: vec4f, look: vec4f) -> mat4x4f {
    var pose = bakedBlend(joint, a, b);
    let bone = i32(u32(a.w) / 2048u) - 1;
    if (i32(joint) == bone) {
        // Turn the bone about its joint, whose place in the bind pose is kept in frame 0.
        let pivot = bakedBone(joint, 0.0, a.w)[3].xyz;
        let v = look.xyz;
        let w = look.w;
        let turn = mat3x3f(1.0 - 2.0 * (v.y * v.y + v.z * v.z), 2.0 * (v.x * v.y + v.z * w), 2.0 * (v.x * v.z - v.y * w),
            2.0 * (v.x * v.y - v.z * w), 1.0 - 2.0 * (v.x * v.x + v.z * v.z), 2.0 * (v.y * v.z + v.x * w),
            2.0 * (v.x * v.z + v.y * w), 2.0 * (v.y * v.z - v.x * w), 1.0 - 2.0 * (v.x * v.x + v.y * v.y));
        pose = pose * mat4x4f(vec4f(turn[0], 0.0), vec4f(turn[1], 0.0), vec4f(turn[2], 0.0), vec4f(pivot - turn * pivot, 1.0));
    }
    return pose;
}`:""}

@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
    var position = input.position;
    var normal = ${a.normal?"input.normal":"vec3f(0.0, 0.0, 1.0)"};
    ${a.morph&&a.skinInstancing?`
    // Baked instances read their morph weights from the last entry of their frames.
    let bakedWeights = bakedBlend(u32(input.instanceAnimation.w) % 2048u - 1u, input.instanceAnimation, input.instanceAnimation2);
    for (var i = 0; i < object.morph.z; i++) {
        position += morphDelta(i, 0, input.vertexIndex) * bakedWeights[i / 4][i % 4];
        ${a.morphNormals&&(!a.depthOnly||a.customVertexWgsl!==void 0)?"normal += morphDelta(i, 1, input.vertexIndex) * bakedWeights[i / 4][i % 4];":""}
    }`:a.morph?`
    for (var i = 0; i < object.morph.z; i++) {
        let targetIndex = object.morphIndices[i / 4][i % 4];
        let weight = object.morphWeights[i / 4][i % 4];
        position += morphDelta(targetIndex, 0, input.vertexIndex) * weight;
        ${a.morphNormals&&(!a.depthOnly||a.customVertexWgsl!==void 0)?"normal += morphDelta(targetIndex, 1, input.vertexIndex) * weight;":""}
    }`:""}
    var model = object.model;
    var normalMatrix = mat3x3f(object.normal0.xyz, object.normal1.xyz, object.normal2.xyz);
    ${a.skinning?`
    let skin = input.weights.x * bones[input.joints.x] + input.weights.y * bones[input.joints.y]
        + input.weights.z * bones[input.joints.z] + input.weights.w * bones[input.joints.w];
    model = skin * object.bind;
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    var spriteTurn = 0.0;
    ${a.gpuParticles?`
    // The instance slots carry a particle's start and birth, velocity and life, sizes and angles;
    // where it is now follows from the time alone.
    let particleLife = max(input.instance1.w, 0.0001);
    var particleTime = material.custom[0].x - input.instance0.w;
    var particleAlive = true;
    if (material.custom[0].y > 0.5) { particleTime = particleTime - floor(particleTime / particleLife) * particleLife; }
    else { particleAlive = particleTime >= 0.0 && particleTime <= particleLife; }
    let particleAge = clamp(particleTime / particleLife, 0.0, 1.0);
    var particleTravel = particleTime;
    if (material.custom[1].w > 0.0001) { particleTravel = (1.0 - exp(-material.custom[1].w * particleTime)) / material.custom[1].w; }
    var particleCenter = input.instance0.xyz + input.instance1.xyz * particleTravel + material.custom[1].xyz * (0.5 * particleTime * particleTime);
    if (material.custom[3].y > 0.5) {
        // A floor: find when the particle comes down on it, then let it leave again slower, once. Drag is not applied on this path.
        let pull = material.custom[1].xyz;
        let launch = input.instance1.xyz;
        let a = 0.5 * pull.y;
        let b = launch.y;
        let c = input.instance0.y - material.custom[3].z;
        var hit = -1.0;
        if (c == 0.0 && (b < 0.0 || (b == 0.0 && a < 0.0))) { hit = 0.0; }
        else if (abs(a) > 0.000001) {
            let discriminant = b * b - 4.0 * a * c;
            if (discriminant > 0.0) {
                let root = sqrt(discriminant);
                if (b < 0.0) { hit = 2.0 * c / (root - b); } else { hit = (-b - root) / (2.0 * a); }
            }
        } else if (b < 0.0) { hit = -c / b; }
        particleCenter = input.instance0.xyz + launch * particleTime + pull * (0.5 * particleTime * particleTime);
        if (c >= 0.0 && hit >= 0.0 && particleTime >= hit) {
            let landed = input.instance0.xyz + launch * hit + pull * (0.5 * hit * hit);
            let away = (launch + pull * hit) * vec3f(material.custom[3].w, -material.custom[3].w, material.custom[3].w);
            let since = particleTime - hit;
            particleCenter = landed + away * since + pull * (0.5 * since * since);
            particleCenter.y = max(particleCenter.y, material.custom[3].z);
        }
    }
    // Particles left behind in the world carry world positions and ignore the emitter's transform.
    if (material.custom[3].x > 0.5) { model = mat4x4f(vec4f(1.0, 0.0, 0.0, 0.0), vec4f(0.0, 1.0, 0.0, 0.0), vec4f(0.0, 0.0, 1.0, 0.0), vec4f(0.0, 0.0, 0.0, 1.0)); }
    let particleSize = mix(input.instance2.x, input.instance2.y, particleAge);
    model = model * mat4x4f(vec4f(particleSize, 0.0, 0.0, 0.0), vec4f(0.0, particleSize, 0.0, 0.0), vec4f(0.0, 0.0, particleSize, 0.0), vec4f(particleCenter, 1.0));
    spriteTurn = input.instance2.z + input.instance2.w * particleTime;`:""}
    ${a.instancing&&!a.gpuParticles?`
    let instance = mat4x4f(input.instance0, input.instance1, input.instance2, input.instance3);
    model = model * instance;
    normalMatrix = normalMatrix * mat3x3f(instance[0].xyz, instance[1].xyz, instance[2].xyz);`:""}
    ${a.skinInstancing?`
    // Each instance is posed in its own space before its transform places it.
    let first = input.instanceAnimation;
    let second = input.instanceAnimation2;
    model = model * (input.weights.x * bakedJoint(input.joints.x, first, second, input.instanceLook) + input.weights.y * bakedJoint(input.joints.y, first, second, input.instanceLook)
        + input.weights.z * bakedJoint(input.joints.z, first, second, input.instanceLook) + input.weights.w * bakedJoint(input.joints.w, first, second, input.instanceLook));
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    var world = model * vec4f(position, 1.0);
    ${a.customVertexWgsl!==void 0?`world = vec4f(customVertex(world.xyz, position, normal, ${a.uv?"input.uv":"vec2f(0.0)"}, ${a.vertexColor?"input.color":"vec4f(1.0)"}), world.w);`:""}
    ${a.billboard?`
    // Expand the quad along the camera's right and up axes around the node origin.
    let origin = model * vec4f(0.0, 0.0, 0.0, 1.0);
    let right = vec3f(frame.view[0].x, frame.view[1].x, frame.view[2].x);
    let up = vec3f(frame.view[0].y, frame.view[1].y, frame.view[2].y);
    var scale = vec2f(length(model[0].xyz), length(model[1].xyz));
    if (material.sprite.y < 0.5) { scale *= -(frame.view * origin).z; }
    let c = cos(material.sprite.x + spriteTurn);
    let s = sin(material.sprite.x + spriteTurn);
    let corner = position.xy * scale;
    let turned = vec2f(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
    world = vec4f(origin.xyz + right * turned.x + up * turned.y, 1.0);
    normal = vec3f(0.0, 0.0, 1.0);
    normalMatrix = transpose(mat3x3f(frame.view[0].xyz, frame.view[1].xyz, frame.view[2].xyz));`:""}
    var output: VertexOutput;
    var clip = frame.viewProjection * world;
    ${a.screenSpace?`// Positions are already in normalized device coordinates; depth is remapped below.
    clip = vec4f(position.xy, -1.0, 1.0);`:""}
    // Matrices follow OpenGL clip conventions; WebGPU depth spans [0, 1].
    output.clip = vec4f(clip.xy, (clip.z + clip.w) * 0.5, clip.w);
    output.worldPosition = world.xyz;
    output.normal = normalMatrix * normal;
    let uv = vec3f(${a.uv?"input.uv":"vec2f(0.0)"}, 1.0);
    output.uv = vec2f(dot(material.uvRow0.xyz, uv), dot(material.uvRow1.xyz, uv));
    ${a.tangent?`// A model matrix that mirrors turns the surface over, and with it the bitangent the fragment stage builds from the
    // normal and the tangent: the handedness is turned too.
    let tangentBasis = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);
    output.tangent = vec4f(tangentBasis * input.tangent.xyz, select(1.0, -1.0, input.tangent.w < 0.0) * select(1.0, -1.0, determinant(tangentBasis) < 0.0));`:"output.tangent = vec4f(1.0, 0.0, 0.0, 1.0);"}
    output.color = ${a.vertexColor?"input.color":"vec4f(1.0)"};
    output.uv1 = ${a.uv1?"input.uv1":"vec2f(0.0)"};
    ${a.instanceColor?"output.color *= input.instanceColor;":""}
    ${a.gpuParticles?`
    // From the instance's color to the shared end color over the particle's life, fading at both ends.
    output.color = mix(input.instanceColor, material.custom[2], particleAge);
    output.color.a *= smoothstep(0.0, max(material.custom[0].z, 0.0001), particleAge) * (1.0 - smoothstep(1.0 - max(material.custom[0].w, 0.0001), 1.0, particleAge));
    if (!particleAlive) { output.clip = vec4f(2.0, 2.0, 2.0, 1.0); }`:""}
    return output;
}
`}function ei(a){let e=a.shading!=="unlit"&&a.shading!=="matcap";if(a.depthOnly)return`
@fragment
fn fragmentMain(input: VertexOutput) {
    ${a.customWgsl!==void 0?"surfacePixel = input.clip.xy;":""}
    var base = material.color * input.color;
    ${a.map?"base *= textureSample(mapTexture, mapSampler, input.uv);":""}
    ${a.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    ${a.customWgsl!==void 0?`// The hook runs for its discard, given the unlit color; a blended surface keeps the hook's alpha.
    base.a = customFragment(base, input.worldPosition, normalize(input.normal), input.uv).a;`:""}
    ${a.alphaBlend?"if (base.a < 0.5) { discard; }":""}
}
`;let t=a.shading==="lambert"?"return s.albedo * radiance * nl;":a.shading==="toon"?"return s.albedo * radiance * (ceil(nl * material.specular.w - 0.001) / max(material.specular.w, 1.0));":a.shading==="phong"?`
    let h = normalize(l + s.view);
    let specular = pow(max(dot(s.normal, h), 0.0), max(material.specular.w, 1.0));
    return (s.albedo + material.specular.rgb * specular) * radiance * nl;`:`
    let h = normalize(l + s.view);
    let nv = max(dot(s.normal, s.view), 0.0001);
    let nh = max(dot(s.normal, h), 0.0);
    let vh = max(dot(s.view, h), 0.0);
    let a = s.roughness * s.roughness;
    let a2 = a * a;
    let d = nh * nh * (a2 - 1.0) + 1.0;
    let distribution = a2 / (PI * d * d);
    let visibility = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2), 0.0001);
    let fresnel = s.f0 + (1.0 - s.f0) * pow(1.0 - vh, 5.0);
    let diffuse = s.albedo * (1.0 - s.metallic) * (1.0 - fresnel);
    // Light units are scaled by PI so a unit white light fully lights a white diffuse surface.
    var lit = diffuse + distribution * visibility * fresnel * PI;
    if (material.sheen.r + material.sheen.g + material.sheen.b > 0.0) {
        // Cloth lobe: an inverted Gaussian that brightens toward grazing angles.
        let inverse = 1.0 / max(material.sheen.w, 0.07);
        lit += material.sheen.rgb * ((2.0 + inverse) * pow(max(1.0 - nh * nh, 0.0), inverse * 0.5) / (2.0 * PI)) / (4.0 * (nl + nv - nl * nv)) * PI;
    }
    if (material.params.z > 0.0) {
        // A second, dielectric lobe on top; the base layer loses what the coat reflects.
        var ca = max(material.params.w, 0.045);
        ca *= ca;
        let ca2 = ca * ca;
        let cd = nh * nh * (ca2 - 1.0) + 1.0;
        let coatFresnel = (0.04 + 0.96 * pow(1.0 - vh, 5.0)) * material.params.z;
        lit = lit * (1.0 - coatFresnel) + ca2 / (PI * cd * cd) * (0.25 / max(vh * vh, 0.0001)) * coatFresnel * PI;
    }
    return lit * radiance * nl;`;return`
const PI = 3.141592653589793;
struct Surface {
    albedo: vec3f,
    normal: vec3f,
    view: vec3f,
    f0: vec3f,
    roughness: f32,
    metallic: f32,
}
fn shadowFactor(slot: i32, worldPosition: vec3f, normal: vec3f) -> f32 {
    let params = frame.shadowParams[slot];
    let clip = frame.shadowMatrix[slot] * vec4f(worldPosition + normal * params.y, 1.0);
    if (clip.w <= 0.0) { return 1.0; }
    let ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (any(ndc < vec3f(0.0)) || any(ndc > vec3f(1.0))) { return 1.0; }
    let rect = frame.shadowRect[slot];
    let depth = ndc.z - params.x;
    let corner = rect.xy + rect.zw;
    // Comparison filtering reads the 2x2 texels around a tap, so taps keep half a texel inside the tile even
    // when the filter radius is smaller; nearer the edge they would read the neighbouring light's depth.
    let margin = max(vec2f(params.z), 0.5 / vec2f(textureDimensions(shadowMap)));
    let lower = min(rect.xy, corner) + margin;
    let upper = max(rect.xy, corner) - margin;
    var lit = 0.0;
    // 3x3 taps on top of hardware comparison filtering.
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let uv = clamp(rect.xy + ndc.xy * rect.zw + vec2f(f32(x), f32(y)) * params.z, lower, upper);
            lit += textureSampleCompareLevel(shadowMap, shadowSampler, uv, depth);
        }
    }
    return lit / 9.0;
}
// One unfiltered lookup for a point in the air, as fog marching needs many; the flag picks the cascade for that depth.
fn volumeShadow(first: i32, at: vec3f, cascaded: bool) -> f32 {
    var slot = first;
    if (cascaded) {
        let viewDepth = -(frame.view * vec4f(at, 1.0)).z;
        let count = i32(frame.cascadeInfo.y);
        var cascade = 0;
        for (var c = 0; c < 3; c++) { if (c < count - 1 && viewDepth > frame.cascadeSplits[c]) { cascade = c + 1; } }
        if (viewDepth >= frame.cascadeSplits[cascade]) { return 1.0; }
        slot += cascade;
    }
    let clip = frame.shadowMatrix[slot] * vec4f(at, 1.0);
    if (clip.w <= 0.0) { return 1.0; }
    let ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (any(ndc < vec3f(0.0)) || any(ndc > vec3f(1.0))) { return 1.0; }
    let rect = frame.shadowRect[slot];
    let corner = rect.xy + rect.zw;
    let margin = 0.5 / vec2f(textureDimensions(shadowMap));
    let uv = clamp(rect.xy + ndc.xy * rect.zw, min(rect.xy, corner) + margin, max(rect.xy, corner) - margin);
    return textureSampleCompareLevel(shadowMap, shadowSampler, uv, ndc.z - frame.shadowParams[slot].x);
}
fn pointShadowFactor(slot: i32, fromLight: vec3f, worldPosition: vec3f, normal: vec3f) -> f32 {
    // Faces of the tetrahedron the four maps were rendered through.
    let k = 0.5773502691896258;
    let d1 = dot(fromLight, vec3f(-k, -k, k));
    let d2 = dot(fromLight, vec3f(-k, k, -k));
    let d3 = dot(fromLight, vec3f(k, -k, -k));
    var face = 0;
    var best = dot(fromLight, vec3f(k, k, k));
    if (d1 > best) { best = d1; face = 1; }
    if (d2 > best) { best = d2; face = 2; }
    if (d3 > best) { face = 3; }
    return shadowFactor(slot + face, worldPosition, normal);
}
fn cascadedShadowFactor(slot: i32, worldPosition: vec3f, normal: vec3f) -> f32 {
    let viewDepth = -(frame.view * vec4f(worldPosition, 1.0)).z;
    let count = i32(frame.cascadeInfo.y);
    var cascade = 0;
    for (var c = 0; c < 3; c++) { if (c < count - 1 && viewDepth > frame.cascadeSplits[c]) { cascade = c + 1; } }
    let edge = frame.cascadeSplits[cascade];
    if (viewDepth >= edge) { return 1.0; }
    var visible = shadowFactor(slot + cascade, worldPosition, normal);
    // Blend into the next cascade, or out to unshadowed past the last one.
    let t = smoothstep(edge * (1.0 - frame.cascadeInfo.z), edge, viewDepth);
    if (t > 0.0) {
        var next = 1.0;
        if (cascade < count - 1) { next = shadowFactor(slot + cascade + 1, worldPosition, normal); }
        visible = mix(visible, next, t);
    }
    return visible;
}
fn rangeFalloff(dist: f32, range: f32) -> f32 {
    let inverseSquare = 1.0 / max(dist * dist, 0.0001);
    if (range <= 0.0) { return inverseSquare; }
    let ratio = dist / range;
    let window = clamp(1.0 - ratio * ratio * ratio * ratio, 0.0, 1.0);
    return inverseSquare * window * window;
}
fn shade(s: Surface, l: vec3f, radiance: vec3f) -> vec3f {
    let nl = max(dot(s.normal, l), 0.0);
    if (nl <= 0.0) { return vec3f(0.0); }
    ${e?t:"return vec3f(0.0);"}
}
fn toneMap(input: vec3f) -> vec3f {
    var color = input * frame.output.z;
    if (frame.output.w > 1.5) {
        // Filmic curve fit commonly used for ACES-like output.
        color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
    } else if (frame.output.w > 0.5) { color = color / (1.0 + color); }
    return color;
}
fn encodeSrgb(input: vec3f) -> vec3f {
    let color = clamp(input, vec3f(0.0), vec3f(1.0));
    return mix(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, step(vec3f(0.0031308), color));
}
@fragment
fn fragmentMain(input: VertexOutput, @builtin(front_facing) frontFacing: bool) -> @location(0) vec4f {
    // Implicit-derivative operations run first, before any non-uniform control flow.
    surfacePixel = input.clip.xy;
    let dpx = dpdx(input.worldPosition);
    let dpy = dpdy(input.worldPosition);
    let duvx = dpdx(input.uv);
    let duvy = dpdy(input.uv);
    var base = material.color * input.color;
    ${a.mapFromTarget?`
    let mapColor = textureSample(mapTexture, mapSampler, input.uv);
    // Target pixels carry alpha-weighted RGB. Material shading uses straight color.
    var straightColor = vec3f(0.0);
    if (mapColor.a > 0.0) { straightColor = mapColor.rgb / mapColor.a; }
    base *= vec4f(straightColor, mapColor.a);`:a.map?"base *= textureSample(mapTexture, mapSampler, input.uv);":""}
    ${a.splat?`
    {
        // Ground layers, each weighted by its channel of the weight map.
        var share = textureSample(lightTexture, lightSampler, input.uv);
        let total = share.r + share.g + share.b + share.a;
        if (total > 0.0001) { share = share / total; } else { share = vec4f(1.0, 0.0, 0.0, 0.0); }
        base = vec4f(base.rgb * (textureSample(mapTexture, mapSampler, input.uv * material.splat.x).rgb * share.r + textureSample(emissiveTexture, emissiveSampler, input.uv * material.splat.y).rgb * share.g
            + textureSample(occlusionTexture, occlusionSampler, input.uv * material.splat.z).rgb * share.b + textureSample(metallicRoughnessTexture, metallicRoughnessSampler, input.uv * material.splat.w).rgb * share.a), base.a);
    }`:""}
    ${a.softDepth?`
    {
        // Fade out over the last stretch before the solid surface behind this pixel.
        let stored = textureLoad(sceneDepthMap, vec2i(input.clip.xy), 0) * 2.0 - 1.0;
        sceneDistance = frame.pointShadow.w / (stored + frame.pointShadow.z);
        if (frame.lightCounts.w > 0.5) { sceneDistance = (frame.pointShadow.w - stored) / frame.pointShadow.z; }
        surfaceDistance = -(frame.view * vec4f(input.worldPosition, 1.0)).z;
        ${a.transmission?"":"base.a *= clamp((sceneDistance - surfaceDistance) / max(material.emissive.w, 0.0001), 0.0, 1.0);"}
    }`:""}
    ${a.normalMap?"let normalSample = textureSample(normalTexture, normalSampler, input.uv).xyz;":""}
    ${a.metallicRoughnessMap?"let mrSample = textureSample(metallicRoughnessTexture, metallicRoughnessSampler, input.uv);":""}
    ${a.occlusionMap?"let occlusionSample = textureSample(occlusionTexture, occlusionSampler, "+(a.occlusionUv1?"input.uv1":"input.uv")+").r;":""}
    ${a.lightMap?"let lightSample = textureSample(lightTexture, lightSampler, "+(a.lightUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${a.emissiveMap?"let emissiveSample = textureSample(emissiveTexture, emissiveSampler, "+(a.emissiveUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${a.shading==="matcap"?`
    var matcapNormal = normalize(${a.normal?"input.normal":"cross(dpx, -dpy)"});
    ${a.doubleSided?"if (!frontFacing) { matcapNormal = -matcapNormal; }":""}
    let matcapView = normalize((frame.view * vec4f(matcapNormal, 0.0)).xyz);
    let matcapSample = textureSampleLevel(emissiveTexture, emissiveSampler, matcapView.xy * 0.5 + 0.5, 0.0).rgb;`:""}
    ${a.alphaToCoverage?`
    // The cut is spread over about a pixel, and the multisampled pass covers that share of the pixel's samples.
    let alphaCoverage = clamp((base.a - material.params.x) / max(fwidth(base.a), 0.0001) + 0.5, 0.0, 1.0);
    if (alphaCoverage <= 0.0) { discard; }`:a.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    for (var plane = 0; plane < i32(frame.clipInfo.x); plane++) {
        if (dot(input.worldPosition, frame.clipPlanes[plane].xyz) + frame.clipPlanes[plane].w < 0.0) { discard; }
    }
    var color = base.rgb${a.shading==="matcap"?" * matcapSample":""};
    ${e?`
    var s: Surface;
    ${a.flatShading||!a.normal?"var n = normalize(cross(dpy, dpx));":`var n = normalize(input.normal);
    ${a.doubleSided?"if (!frontFacing) { n = -n; }":""}`}
    ${a.normalMap?`
    var mapped = normalSample * 2.0 - 1.0;
    mapped = vec3f(mapped.xy * material.surface.z, mapped.z);
    ${a.tangent?`
    // The frame is built on the side the tangents were made for: the tangent is made perpendicular to that side's
    // normal, and the bitangent follows the handedness. Seen from behind, the whole mapped normal is turned round, as the
    // derived frame gives it.
    let facing = ${a.flatShading||!a.normal||a.doubleSided?"select(-1.0, 1.0, frontFacing)":"1.0"};
    let front = n * facing;
    let t = normalize(input.tangent.xyz - front * dot(front, input.tangent.xyz));
    let b = cross(front, t) * select(1.0, -1.0, input.tangent.w < 0.0);
    n = normalize(mat3x3f(t, b, front) * mapped) * facing;`:`
    // Derive a cotangent frame from screen-space derivatives. Framebuffer Y
    // points down in WebGPU, so the Y derivatives are negated first.
    let dp2perp = cross(-dpy, n);
    let dp1perp = cross(n, dpx);
    var t = dp2perp * duvx.x - dp1perp * duvy.x;
    var b = dp2perp * duvx.y - dp1perp * duvy.y;
    let invmax = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
    t *= invmax;
    b *= invmax;
    n = normalize(mat3x3f(t, b, n) * mapped);`}`:""}
    ${a.customNormalWgsl!==void 0?"n = normalize(customNormal(n, input.worldPosition, "+(a.uv?"input.uv":"vec2f(0.0)")+"));":""}
    s.normal = n;
    s.view = normalize(frame.cameraPosition.xyz - input.worldPosition);
    s.albedo = base.rgb;
    s.metallic = material.surface.x;
    s.roughness = material.surface.y;
    ${a.metallicRoughnessMap?"s.metallic *= mrSample.b; s.roughness *= mrSample.g;":""}
    s.roughness = clamp(s.roughness, 0.045, 1.0);
    s.f0 = mix(vec3f(0.04), s.albedo, s.metallic);
    var occlusion = 1.0;
    ${a.occlusionMap?"occlusion = mix(1.0, occlusionSample, material.surface.w);":""}
    ${a.transmission?`
    // Light that passes through replaces that share of the diffuse reflection.
    // What the surface reflects at this angle does not pass through it.
    var through = material.extra.y * (1.0 - s.metallic) * (1.0 - (0.04 + 0.96 * pow(1.0 - max(dot(s.normal, s.view), 0.0), 5.0)));
    var passed = vec3f(0.0);
    {
        let bent = refract(-s.view, s.normal, 1.0 / max(material.extra.z, 1.0));
        let here = frame.viewProjection * vec4f(input.worldPosition, 1.0);
        let there = frame.viewProjection * vec4f(input.worldPosition + bent * material.extra.w, 1.0);
        let shift = (there.xy / max(there.w, 0.0001) - here.xy / here.w) * 0.5 * frame.clipInfo.zw;
        let at = input.clip.xy / vec2f(textureDimensions(sceneColor)) + vec2f(shift.x, -shift.y);
        // A rough surface scatters the view: average a spiral of taps that widens with roughness.
        let spread = s.roughness * s.roughness * 0.25 / max(here.w, 1.0);
        for (var i = 0; i < 12; i++) {
            let turn = f32(i) * 2.399963;
            let reach = sqrt((f32(i) + 0.5) / 12.0) * spread;
            // The stored image is top row first, so an upward step is a downward one in it.
            passed += textureSampleLevel(sceneColor, sceneColorSampler, clamp(at + vec2f(cos(turn), -sin(turn)) * reach, vec2f(0.0), vec2f(1.0)), 0.0).rgb;
        }
        passed /= 12.0;
    }
    // Tint of the material, deepened by the distance travelled inside it.
    var tint = s.albedo;
    // With a depth image the light's path through the material is the real gap to what lies behind.
    let travelled = ${a.softDepth?"max(sceneDistance - surfaceDistance, 0.0)":"material.extra.w"};
    if (material.attenuation.w > 0.0) { tint *= pow(max(material.attenuation.rgb, vec3f(0.0001)), vec3f(travelled / material.attenuation.w)); }
    s.albedo *= 1.0 - through;
    var clear = 1.0;`:""}
    ${a.reflectionMap?`
    var mirrorClear = 1.0;
    // The mirror camera sees the scene flipped left to right; stored images are top row first.
    let mirrorAt = frame.viewProjection * vec4f(input.worldPosition, 1.0);
    let mirrorNdc = mirrorAt.xy / max(mirrorAt.w, 0.0001);
    let mirrorUv = vec2f(0.5 - mirrorNdc.x * 0.5, 0.5 - mirrorNdc.y * 0.5) + vec2f(s.normal.x, -s.normal.z) * material.sprite.z;
    let mirrored = textureSampleLevel(reflectionTexture, reflectionSampler, clamp(mirrorUv, vec2f(0.002), vec2f(0.998)), 0.0).rgb
        * (s.f0 + (1.0 - s.f0) * pow(1.0 - max(dot(s.normal, s.view), 0.0), 5.0)) * material.sprite.w;`:""}
    var diffuseAlbedo = s.albedo;
    ${a.shading==="standard"?"diffuseAlbedo *= 1.0 - s.metallic;":""}
    var irradiance = frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, s.normal.y * 0.5 + 0.5);
    ${a.environment?"irradiance += textureSampleLevel(environmentMap, environmentSampler, s.normal, frame.output.y).rgb * frame.output.x * material.params.y;":""}
    ${a.lightMap?"irradiance += lightSample * material.extra.x;":""}
    color = diffuseAlbedo * irradiance * occlusion;
    ${a.shading==="standard"&&!a.reflectionMap?`
    {
        let reflected = reflect(-s.view, s.normal);
        let nv = max(dot(s.normal, s.view), 0.0);
        ${a.environment?"let prefiltered = textureSampleLevel(environmentMap, environmentSampler, reflected, s.roughness * frame.output.y).rgb * frame.output.x * material.params.y;":"let prefiltered = (frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, reflected.y * 0.5 + 0.5)) * material.params.y;"}
        // Analytic approximation of the split-sum environment BRDF.
        let r = s.roughness * vec4f(-1.0, -0.0275, -0.572, 0.022) + vec4f(1.0, 0.0425, 1.04, -0.04);
        let a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
        let scaleBias = vec2f(-1.04, 1.04) * a004 + r.zw;
        color += prefiltered * (s.f0 * scaleBias.x + scaleBias.y) * occlusion;
    }`:""}
    let directionalCount = i32(frame.lightCounts.x);
    let pointCount = i32(frame.lightCounts.y);
    let spotCount = i32(frame.lightCounts.z);
    for (var i = 0; i < directionalCount; i++) {
        var visible = 1.0;
        ${a.receiveShadow?`if (frame.directionalDirection[i].w >= 0.0) {
            if (f32(i) == frame.cascadeInfo.x) { visible = cascadedShadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
            else { visible = shadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
        }`:""}
        color += shade(s, -frame.directionalDirection[i].xyz, frame.directionalColor[i].rgb) * visible;
    }
    for (var i = 0; i < pointCount; i++) {
        let toLight = frame.pointPosition[i].xyz - input.worldPosition;
        let dist = length(toLight);
        var visible = 1.0;
        ${a.receiveShadow?"if (f32(i) == frame.pointShadow.x) { visible = pointShadowFactor(i32(frame.pointShadow.y), -toLight, input.worldPosition, s.normal); }":""}
        color += shade(s, toLight / max(dist, 0.0001), frame.pointColor[i].rgb * rangeFalloff(dist, frame.pointPosition[i].w)) * visible;
    }
    // Point lights past the eight: only those whose range reaches this pixel's screen tile are visited.
    if (frame.tileInfo.x > 0.5) {
        let tileAt = clamp(vec2i((input.clip.xy - vec2f(frame.tileGrid.w, frame.tileInfo.w)) / frame.tileGrid.z), vec2i(0), vec2i(frame.tileGrid.xy) - vec2i(1));
        let head = tiledLights[i32(frame.tileInfo.y) + tileAt.y * i32(frame.tileGrid.x) + tileAt.x];
        let first = i32(head.x);
        let tileCount = min(i32(head.y), 32);
        for (var k = 0; k < tileCount; k++) {
            let slot = first + k;
            let lightIndex = i32(tiledLights[i32(frame.tileInfo.z) + slot / 4][slot % 4]);
            let lightPosition = tiledLights[lightIndex * 2];
            let lightColor = tiledLights[lightIndex * 2 + 1];
            let toLight = lightPosition.xyz - input.worldPosition;
            let dist = length(toLight);
            if (dist >= lightPosition.w) { continue; }
            color += shade(s, toLight / max(dist, 0.0001), lightColor.rgb * rangeFalloff(dist, lightPosition.w));
        }
    }
    for (var i = 0; i < spotCount; i++) {
        let toLight = frame.spotPosition[i].xyz - input.worldPosition;
        let dist = length(toLight);
        let l = toLight / max(dist, 0.0001);
        let cone = smoothstep(frame.spotCone[i].x, frame.spotCone[i].y, dot(-l, frame.spotDirection[i].xyz));
        var visible = 1.0;
        ${a.receiveShadow?"if (cone > 0.0 && frame.spotDirection[i].w >= 0.0) { visible = shadowFactor(i32(frame.spotDirection[i].w), input.worldPosition, s.normal); }":""}
        color += shade(s, l, frame.spotColor[i].rgb * rangeFalloff(dist, frame.spotPosition[i].w) * cone) * visible;
    }`:""}
    ${a.shading==="matcap"?"":`
    var emissive = material.emissive.rgb;
    ${a.emissiveMap?"emissive *= emissiveSample;":""}
    color += emissive;`}
    ${a.customWgsl!==void 0?`
    let customized = customFragment(vec4f(color, base.a), input.worldPosition, normalize(input.normal), input.uv);
    color = customized.rgb;
    base.a = customized.a;
    ${a.transmission?`// On a see-through material the hook's alpha is how much still passes: 0 covers what lies behind.
    through *= clamp(customized.a, 0.0, 1.0);`:""}`:""}
    ${a.fog?`
    if (frame.fogParams.x > 0.5) {
        let dist = length(frame.cameraPosition.xyz - input.worldPosition);
        var fog = smoothstep(frame.fogParams.y, frame.fogParams.z, dist);
        if (frame.fogParams.x > 1.5) { fog = 1.0 - exp(-frame.fogParams.y * frame.fogParams.y * dist * dist); }
        color = mix(color, frame.fogColor.rgb, clamp(fog, 0.0, 1.0));
        ${a.transmission?"clear = 1.0 - clamp(fog, 0.0, 1.0);":""}
        ${a.reflectionMap?"mirrorClear = 1.0 - clamp(fog, 0.0, 1.0);":""}
    }`:""}
    ${a.toneMapped?"color = toneMap(color);":""}
    ${a.transmission?`
    // The stored scene is display-ready, so it joins after tone mapping; the canvas holds it sRGB-encoded.
    ${a.linearOutput?"":"passed = mix(passed / 12.92, pow((passed + 0.055) / 1.055, vec3f(2.4)), step(vec3f(0.04045), passed));"}
    color += passed * tint * through * clear;`:""}
    ${a.reflectionMap?"color += mirrored * mirrorClear;":""}
    ${a.linearOutput?"color = max(color, vec3f(0.0));":"color = encodeSrgb(color);"}
    ${a.premultipliedAlpha?"color *= base.a;":""}
    return vec4f(color, ${a.alphaBlend?"base.a":a.alphaToCoverage?"alphaCoverage":"1.0"});
}
`}function vt(a){return(a.depthOnly?Kt+(a.customWgsl!==void 0?Jt:""):Xt)+Qt+(a.customVertexWgsl??"")+`
`+Zt(a)+(a.customWgsl??"")+`
`+(a.customNormalWgsl??"")+`
`+ei(a)}function bt(a){let e=a.shading;for(let t of Object.keys(a).sort())t!=="shading"&&a[t]===!0&&(e+=" "+t);return a.customKey!==void 0&&(e+=" custom:"+a.customKey),e}var wt=`
struct Sky {
    inverseViewProjection: mat4x4f,
    output: vec4f, // x: intensity, y: 1 keeps linear output, z: exposure, w: tone mapping
}
@group(0) @binding(0) var<uniform> sky: Sky;
@group(0) @binding(1) var skyMap: texture_cube<f32>;
@group(0) @binding(2) var skySampler: sampler;
struct SkyOutput {
    @builtin(position) clip: vec4f,
    @location(0) direction: vec3f,
}
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> SkyOutput {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2.0 - 1.0;
    let far = sky.inverseViewProjection * vec4f(corner, 1.0, 1.0);
    let near = sky.inverseViewProjection * vec4f(corner, -1.0, 1.0);
    var output: SkyOutput;
    output.direction = far.xyz / far.w - near.xyz / near.w;
    output.clip = vec4f(corner, 1.0, 1.0);
    return output;
}
@fragment
fn fragmentMain(input: SkyOutput) -> @location(0) vec4f {
    var color = textureSample(skyMap, skySampler, normalize(input.direction)).rgb * sky.output.x * sky.output.z;
    if (sky.output.w > 1.5) { color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }
    else if (sky.output.w > 0.5) { color = color / (1.0 + color); }
    if (sky.output.y < 0.5) { color = clamp(color, vec3f(0.0), vec3f(1.0)); color = mix(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, step(vec3f(0.0031308), color)); }
    return vec4f(color, 1.0);
}
`,yt=`
@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var sourceSampler: sampler;
struct MipOutput {
    @builtin(position) clip: vec4f,
    @location(0) uv: vec2f,
}
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> MipOutput {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
    var output: MipOutput;
    output.uv = vec2f(corner.x, 1.0 - corner.y);
    output.clip = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
    return output;
}
@fragment
fn fragmentMain(input: MipOutput) -> @location(0) vec4f {
    return textureSample(source, sourceSampler, input.uv);
}
`,xt=`
@group(0) @binding(0) var source: texture_depth_multisampled_2d;
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
    return vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
}
@fragment
fn fragmentMain(@builtin(position) at: vec4f) -> @builtin(frag_depth) f32 {
    return textureLoad(source, vec2i(at.xy), 0);
}
`;var St=[["normal",1,3],["uv",2,2],["tangent",3,4],["color",4,4],["uv1",7,2]],Te={2:"float32x2",3:"float32x3",4:"float32x4"};function Dt(a,e){return{slots:a,words:e,key:a.map(t=>t.name+t.components+"@"+t.offset).join(",")+"/"+e}}function Ae(a){let e=0;for(let[t,i]of St)a.getAttribute(t)?.dynamic&&(e|=1<<i);return e}function Ee(a,e,t){let i=St.filter(([r])=>a.getAttribute(r)),n=[],s=r=>{let o=[],l=0;for(let[c,h,u]of r){let d=c==="color"&&a.getAttribute(c).itemSize===3?3:u;o.push({name:c,location:h,offset:l,components:d,integer:!1}),l+=d}n.push(Dt(o,l))};for(;i.length>1&&n.length+1<e;){let r=i.findIndex(([,o])=>(t&1<<o)!==0);if(r<0&&(r=i.findIndex(([o])=>o==="color")),r<0&&(r=i.findIndex(([o])=>o==="normal")),r<0)break;s(i.splice(r,1))}return i.length&&s(i),n}var ti=Dt([{name:"joints",location:5,offset:0,components:4,integer:!0},{name:"weights",location:6,offset:4,components:4,integer:!1}],8);function Pe(a){return a.getAttribute("joints")&&a.getAttribute("weights")?ti:void 0}var Tt=new Map;for(let a of[0,3,4])for(let e of[!1,!0]){let t=a+(e?"a":""),i=a===0?void 0:{offset:16,components:a};Tt.set(t,{words:16+(i?4:0)+(e?12:0),color:i,animation:e?16+(i?4:0):void 0,key:t})}function ke(a,e){return Tt.get(a+(e?"a":""))}function At(a,e,t,i){let n=["position"],s=[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}],r=["position (position)"],o=1,l={normal:a.normal,uv:a.uv,tangent:a.tangent,color:a.vertexColor,uv1:a.uv1};for(let h=0;h<e.length;h++){let u=e[h],d=u.slots.filter(f=>l[f.name]===!0);d.length&&(n.push(h),s.push({arrayStride:u.words*4,attributes:d.map(f=>({shaderLocation:f.location,offset:f.offset*4,format:Te[f.components]}))}),o+=d.length,r.push("surface ("+d.map(f=>f.name).join(", ")+")"))}if(t&&(a.skinning||a.skinInstancing===!0)&&(n.push("skin"),s.push({arrayStride:t.words*4,attributes:t.slots.map(h=>({shaderLocation:h.location,offset:h.offset*4,format:h.integer?"uint32x4":Te[h.components]}))}),o+=t.slots.length,r.push("skin ("+t.slots.map(h=>h.name).join(", ")+")")),i&&a.instancing){let h=[0,1,2,3].map(d=>({shaderLocation:8+d,offset:d*16,format:"float32x4"})),u=["matrix"];if(a.instanceColor&&i.color&&(h.push({shaderLocation:12,offset:i.color.offset*4,format:Te[i.color.components]}),u.push("color")),a.skinInstancing===!0&&i.animation!==void 0){for(let d=0;d<3;d++)h.push({shaderLocation:13+d,offset:(i.animation+d*4)*4,format:"float32x4"});u.push("animation")}n.push("instance"),s.push({arrayStride:i.words*4,stepMode:"instance",attributes:h}),o+=h.length,r.push("instance ("+u.join(", ")+")")}let c=s.map(h=>h.arrayStride+(h.stepMode==="instance"?"i":"")+":"+[...h.attributes].map(u=>u.shaderLocation+"@"+u.offset+u.format).join(",")).join("|");return{streams:n,buffers:s,attributes:o,description:r.join(", "),key:c}}function Et(a,e,t,i,n,s){let r=t,o=0;if(n===2)for(let l=0;l<s;l++,r+=e,o+=2)a[r]=i[o],a[r+1]=i[o+1];else if(n===3)for(let l=0;l<s;l++,r+=e,o+=3)a[r]=i[o],a[r+1]=i[o+1],a[r+2]=i[o+2];else if(n===4)for(let l=0;l<s;l++,r+=e,o+=4)a[r]=i[o],a[r+1]=i[o+1],a[r+2]=i[o+2],a[r+3]=i[o+3];else for(let l=0;l<s;l++,r+=e,o+=n)for(let c=0;c<n;c++)a[r+c]=i[o+c]}var ii=a=>a instanceof Uint32Array?a:new Uint32Array(a.buffer,a.byteOffset,a.length);function Pt(a,e,t,i,n,s){let r=n.data,o=n.itemSize,l=i.components,c=i.integer?e:a,h=Math.min(s,Math.floor(r.length/o)),u=Math.min(o,l);if(u===o&&(i.integer?r instanceof Uint32Array:r instanceof Float32Array))Et(e,t,i.offset,ii(r),o,h);else{let d=i.integer||!n.normalized||r instanceof Float32Array?0:r instanceof Int8Array?127:r instanceof Int16Array?32767:r instanceof Uint8Array?255:r instanceof Uint16Array?65535:4294967295,f=r instanceof Int8Array||r instanceof Int16Array;for(let m=0,v=i.offset,p=0;m<h;m++,v+=t,p+=o)for(let g=0;g<u;g++)c[v+g]=d===0?r[p+g]:f?Math.max(r[p+g]/d,-1):r[p+g]/d}if(u<l)for(let d=0,f=i.offset;d<h;d++,f+=t)for(let m=u;m<l;m++)c[f+m]=m===3?1:0;for(let d=h,f=i.offset+h*t;d<s;d++,f+=t)for(let m=0;m<l;m++)c[f+m]=m===3?1:0}function Ce(a,e,t,i,n,s,r){r<=s||Et(a,e,s*e+t,new Uint32Array(i.buffer,i.byteOffset+s*n*4,(r-s)*n),n,r-s)}function kt(a,e){let t=e.data;if(a==="joints")return t instanceof Uint32Array?t:Uint32Array.from(t);if(t instanceof Float32Array)return t;let i=new Float32Array(t.length);if(!e.normalized)return i.set(t),i;let n=t instanceof Int8Array||t instanceof Int16Array,s=n?t instanceof Int8Array?127:32767:t instanceof Uint8Array?255:t instanceof Uint16Array?65535:4294967295;for(let r=0;r<t.length;r++)i[r]=n?Math.max(t[r]/s,-1):t[r]/s;return i}function Ct(a,e,t){let i=new Float32Array(a.length*e*t*4);return a.forEach((n,s)=>{[n.position,n.normal].slice(0,e).forEach((r,o)=>{if(!r)return;let l=(s*e+o)*t*4;for(let c=0;c<t;c++)i[l+c*4]=r[c*3],i[l+c*4+1]=r[c*3+1],i[l+c*4+2]=r[c*3+2]})}),i}function Ot(a){let e=a.index?.data,t=Math.floor(a.drawCount/3),i=new Uint32Array(t*6);for(let n=0;n<t;n++){let s=e?e[n*3]:n*3,r=e?e[n*3+1]:n*3+1,o=e?e[n*3+2]:n*3+2;i.set([s,r,r,o,o,s],n*6)}return i}function Lt(a,e,t,i,n){let s=a.morphWeights,r=n+48,o=n+56,l=0;for(let c=0;c<s.length;c++){let h=s[c];if(h===0)continue;if(l<8){i[r+l]=c,t[o+l]=h,l++;continue}let u=0;for(let d=1;d<l;d++)Math.abs(t[o+d])<Math.abs(t[o+u])&&(u=d);Math.abs(h)>Math.abs(t[o+u])&&(i[r+u]=c,t[o+u]=h)}a instanceof U&&!a.skeleton&&(l=Math.min(8,a.animations.morphCount,a.geometry.morphTargets.length)),i[n+44]=e.morph.vertexCount,i[n+45]=e.morph.channels,i[n+46]=l,i[n+47]=0}function Rt(a,e){return a.topology==="line-strip"?e.index?.format:void 0}function si(a){let e=Pe(a),t=a.morphTargets;return{skin:e&&{layout:e},morph:t.length?{channels:t.some(i=>i.normal)?2:1}:void 0,index:a.index?{format:a.index.data instanceof Uint32Array?"uint32":"uint16"}:void 0}}var zt={slots:[{name:"position",location:0,offset:0,components:3,integer:!1}],words:3,key:"position"},B=Object.freeze({VERTEX:1,FRAGMENT:2}),_=Object.freeze({MAP_READ:1,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),L=Object.freeze({COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:16}),ri=1,Oe="rgba8unorm-srgb",Q="rgba16float",Le="depth32float",ee="depth24plus",ni=new Set(["rgba16float","rgba8unorm","rgba8unorm-srgb","bgra8unorm","bgra8unorm-srgb"]),_e=a=>ni.has(a)?4:1,oi=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Re=600;function ze(a){let e=a;return[Math.max(1,e.videoWidth??e.width??1),Math.max(1,e.videoHeight??e.height??1)]}function ai(a,e){return a.lost.then(t=>{let i=e;e=void 0,i?.(t)}),()=>{e=void 0}}async function It(a){if(typeof navigator>"u"||!navigator.gpu)throw new T("WORLD3D_CONTEXT_UNAVAILABLE","webgpu");let e=await navigator.gpu.requestAdapter({powerPreference:a??"high-performance"});if(!e)throw new T("WORLD3D_CONTEXT_UNAVAILABLE","webgpu adapter");let t=["texture-compression-bc","texture-compression-etc2","texture-compression-astc","timestamp-query"].filter(i=>e.features.has(i));try{return await e.requestDevice({requiredFeatures:t})}catch(i){throw new T("WORLD3D_CONTEXT_UNAVAILABLE","webgpu device",i)}}function li(a){let{customWgsl:e,depthHook:t,customKey:i,...n}=a;return i!==void 0&&(a.customVertexWgsl!==void 0||a.customNormalWgsl!==void 0)?{...n,customKey:i}:n}function Ie(a){return a.name?'mesh "'+a.name+'"':"mesh #"+a.id}var he=class{canvas;toneMapping;exposure;shadowsEnabled;postProcess=ve();viewport;autoClear=!0;#s;#t=!1;#r;#c=!1;#o;#h=[];#A={fog:!1,environment:!1};#j=ve();#w;#a="none";info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#e;#y;#n;#d;#f;#N;#p;#O;#i;#u=new Ye;#x=new Float32Array(pe);#V=new Float32Array(ge.width*ge.rows*4);#m;#g;#E;#P;#te;#ie;#se;#Ce;#Oe;#Le;#_e;#pe;#me;#re;#Re;#G;#ge;#ve;#ne;#oe;#ze;#$;#L;#be;#ae=new Map;#v=new Map;#_=new Map;#M=new Map;#q=new Map;#Ie=new WeakMap;#Ue=0;#R=new Map;#S=new Map;#D=new Map;#z=new Map;#I=new Map;#F=new Map;#l;#we=!1;#Fe=0;#ye=new WeakMap;#xe=new Map;#Me=new Map;#Be=new Map;#le=[];#Se=!1;#Y;#De;#W;#H=new Map;#Te="";#X=256;#K=new ArrayBuffer(256*256);#Ne=new Float32Array(this.#K);#Ve=new Int32Array(this.#K);#k=0;#B;#U;#ce="";#J;#Q;#ue;#Z;#C=0;#Ae=0;#b=!1;#Ge;#T=!1;#We=new Float32Array(16);#je=new Float32Array(9);#$e=new Float32Array(256/4);constructor(e,t,i){this.#e=new le(e.memoryBudgetBytes),this.#i=new ce(this.#e);let n=e.canvas,s=n.getContext("webgpu");if(!s)throw new T("WORLD3D_CONTEXT_UNAVAILABLE","webgpu canvas context");this.canvas=n,this.#y=e,this.#p=t,this.#O=i,this.#n=s,this.#d=navigator.gpu.getPreferredCanvasFormat(),this.#N=e.alpha??!1,this.#f=e.antialias??!0?4:1,this.toneMapping=e.toneMapping??"aces",this.exposure=e.exposure??1,this.shadowsEnabled=e.shadows??!0,this.#e.prepare(()=>this.build(t))}get memory(){return this.#e.snapshot()}get device(){return this.#p}build(e){let t=this.#n;this.#$=Math.min(this.#y.shadowAtlasSize??2048,e.limits.maxTextureDimension2D),t.configure({device:e,format:this.#d,alphaMode:this.#N?"premultiplied":"opaque",usage:L.RENDER_ATTACHMENT|L.COPY_SRC});let i=[];for(let o=0;o<7;o++)i.push({binding:1+o*2,visibility:B.FRAGMENT,texture:{}}),i.push({binding:2+o*2,visibility:B.FRAGMENT,sampler:{}});let n=B.VERTEX|B.FRAGMENT;this.#E=e.createBindGroupLayout({entries:[{binding:0,visibility:n,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:B.FRAGMENT,sampler:{type:"comparison"}},{binding:3,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:4,visibility:B.FRAGMENT,sampler:{}},{binding:5,visibility:B.FRAGMENT,texture:{}},{binding:6,visibility:B.FRAGMENT,sampler:{}},{binding:7,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:8,visibility:B.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.#P=e.createBindGroupLayout({entries:[{binding:0,visibility:n,buffer:{}}]}),this.#te=e.createBindGroupLayout({entries:[{binding:0,visibility:n,buffer:{}},...i]}),this.#ie=e.createBindGroupLayout({entries:[{binding:0,visibility:n,buffer:{hasDynamicOffset:!0,minBindingSize:256}}]}),this.#se=e.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:B.VERTEX,buffer:{type:"read-only-storage"}}]}),this.#Ce=e.createPipelineLayout({bindGroupLayouts:[this.#E,this.#te,this.#ie,this.#se]}),this.#Oe=e.createPipelineLayout({bindGroupLayouts:[this.#P,this.#te,this.#ie,this.#se]}),this.#m=this.#e.buffer(e,"internal",{size:pe*4,usage:_.UNIFORM|_.COPY_DST}),this.#g=this.#e.buffer(e,"internal",{size:this.#V.byteLength,usage:_.STORAGE|_.COPY_DST}),this.#L=this.createObjectBuffer(this.#X),this.#be=this.createObjectGroup(this.#L);let s=this.#Le=this.#e.texture(e,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});e.queue.writeTexture({texture:s},new Uint8Array([255,255,255,255]),{},[1,1]),this.#pe=s.createView();let r=this.#_e=this.#e.texture(e,"internal",{size:[1,1,6],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});for(let o=0;o<6;o++)e.queue.writeTexture({texture:r,origin:[0,0,o]},new Uint8Array([255,255,255,255]),{},[1,1]);this.#me=r.createView({dimension:"cube"}),this.#re=void 0,this.#G=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.#ge=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear"}),this.#ve=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#ne=this.#e.buffer(e,"internal",{size:64,usage:_.STORAGE}),this.#oe=this.#e.buffer(e,"internal",{size:16,usage:_.STORAGE}),this.#ze=this.createSkinGroup(this.#ne,this.#oe),this.#Re=ai(e,o=>{this.#b=!0,this.forgetDevice(),this.#y.onDeviceLost?.(o.message)})}forgetDevice(){this.#i.reset(!0),this.#e.forgetDevice();for(let e of this.#M.values())e.unsubscribe();for(let e of this.#S.values())e.unsubscribe();for(let e of this.#D.values())e.unsubscribe();for(let e of this.#z.values())e.unsubscribe();this.#M.clear(),this.#q.clear(),this.#S.clear(),this.#D.clear(),this.#z.clear(),this.#R.clear(),this.#I.clear(),this.#F.clear(),this.#ae.clear(),this.#v.clear(),this.cancelCompilation(),this.#xe.clear(),this.#Me.clear(),this.#H.clear(),this.#le.length=0,this.#ye=new WeakMap,this.#de=new WeakMap,this.#s=void 0,this.#r=void 0,this.#w=void 0,this.#l=void 0,this.#Y=this.#De=void 0,this.#W=void 0,this.#Te="",this.#B=this.#U=void 0,this.#ce="",this.#J=void 0,this.#Q=void 0,this.#ue=void 0,this.resetPassState()}get isDeviceLost(){return this.#b}restoreDevice(e){return this.#T?Promise.reject(new T("WORLD3D_DISPOSED","renderer")):this.#b?e!==void 0&&(typeof e!="object"||e===null)?Promise.reject(new T("WORLD3D_INPUT_INVALID","device")):this.#Ge??=this.restore(e).finally(()=>{this.#Ge=void 0}):Promise.reject(new T("WORLD3D_INPUT_INVALID","the device is not lost"))}async restore(e){let t=e??await It(this.#y.powerPreference);if(this.#T)throw e||t.destroy(),new T("WORLD3D_DISPOSED","renderer");this.#O&&this.#p.destroy(),this.#p=t,this.#O=e===void 0,this.#b=!1;try{this.#e.prepare(()=>this.build(t))}catch(i){throw this.#b=!0,this.forgetDevice(),new T("WORLD3D_CONTEXT_LOST","webgpu device restore",i)}}setSize(e,t,i=1){let n=Math.max(1,Math.floor(e*i)),s=Math.max(1,Math.floor(t*i));if(!Number.isFinite(n)||!Number.isFinite(s))throw new T("WORLD3D_INPUT_INVALID","size");this.canvas.width!==n&&(this.canvas.width=n),this.canvas.height!==s&&(this.canvas.height=s)}resizeToDisplaySize(e=1){let t=this.canvas;if(typeof t.clientWidth!="number")return!1;let i=Math.max(1,Math.floor(t.clientWidth*e)),n=Math.max(1,Math.floor(t.clientHeight*e));return t.width===i&&t.height===n?!1:(t.width=i,t.height=n,!0)}createObjectBuffer(e){return this.#e.buffer(this.device,"internal",{size:e*256,usage:_.UNIFORM|_.COPY_DST})}createObjectGroup(e){return this.device.createBindGroup({layout:this.#ie,entries:[{binding:0,resource:{buffer:e,size:256}}]})}createSkinGroup(e,t){return this.device.createBindGroup({layout:this.#se,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:t}}]})}writeBuffer(e,t,i,n="geometry",s=t.length,r=s,o=0){let l=Math.max(4,Math.ceil(Math.max(s,r)*t.BYTES_PER_ELEMENT/4)*4);if(e&&e.bytes>=l)return this.uploadBuffer(e.buffer,t,s,o),e;let c=this.#e.prepare(()=>{let h=this.#e.buffer(this.device,n,{size:l,usage:i|_.COPY_DST});return this.uploadBuffer(h,t,s,0),{buffer:h,version:-1,bytes:l}});return this.#e.destroy(e?.buffer),c}uploadBuffer(e,t,i,n){if(i*t.BYTES_PER_ELEMENT%4===0)this.device.queue.writeBuffer(e,n*t.BYTES_PER_ELEMENT,t.buffer,t.byteOffset+n*t.BYTES_PER_ELEMENT,(i-n)*t.BYTES_PER_ELEMENT);else{let s=new Uint16Array(i+1);s.set(t.subarray(0,i)),this.device.queue.writeBuffer(e,0,s)}}sampler(e){let t=e.magFilter==="linear"&&e.minFilter==="linear"&&e.mipmaps?Math.min(Math.max(Math.floor(e.anisotropy),1),16):1,i=e.wrapS+e.wrapT+e.magFilter+e.minFilter+e.mipmaps+t,n=this.#xe.get(i);if(!n){let s=r=>r==="clamp"?"clamp-to-edge":r==="mirror"?"mirror-repeat":"repeat";n=this.device.createSampler({addressModeU:s(e.wrapS),addressModeV:s(e.wrapT),addressModeW:"clamp-to-edge",magFilter:e.magFilter,minFilter:e.minFilter,mipmapFilter:e.mipmaps?"linear":"nearest",maxAnisotropy:t}),this.#xe.set(i,n)}return n}uploadSource(e,t,i,n){let s=this.device.queue;if(ae(t)){let l=t.data;if(n){let c=t.width*4,h=new Uint8Array(l.length);for(let u=0;u<t.height;u++)h.set(l.subarray(u*c,u*c+c),(t.height-1-u)*c);l=h}s.writeTexture({texture:e,origin:[0,0,i]},l.buffer,{offset:l.byteOffset,bytesPerRow:t.width*4,rowsPerImage:t.height},[t.width,t.height]);return}let[r,o]=ze(t);s.copyExternalImageToTexture({source:t,flipY:n},{texture:e,origin:[0,0,i]},[r,o])}generateMipmaps(e,t){let i=this.device,n=e.format,s=this.#Me.get(n);if(!s){let o=i.createShaderModule({code:yt});s=i.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"vertexMain"},fragment:{module:o,entryPoint:"fragmentMain",targets:[{format:n}]},primitive:{topology:"triangle-list"}}),this.#Me.set(n,s)}let r=i.createCommandEncoder();for(let o=0;o<t;o++)for(let l=1;l<e.mipLevelCount;l++){let c=e.createView({dimension:"2d",baseMipLevel:l-1,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1}),h=this.#i.begin(r,{colorAttachments:[{view:e.createView({dimension:"2d",baseMipLevel:l,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1}),loadOp:"clear",storeOp:"store"}]},"mipmap",Math.max(1,e.width>>l),Math.max(1,e.height>>l),"mipmap");h.setPipeline(s),h.setBindGroup(0,i.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:this.#G}]})),h.draw(3),this.#i.end(h,!0)}i.queue.submit([r.finish()]),this.#i.submitted(r)}createColorTexture(e,t,i,n){let s=this.device.limits.maxTextureDimension2D;if(e>s||t>s)throw new T("WORLD3D_BUDGET","texture size");return this.#e.texture(this.device,"textures",{size:[e,t,i],format:n.colorSpace==="srgb"?"rgba8unorm-srgb":"rgba8unorm",mipLevelCount:n.mipmaps?Math.floor(Math.log2(Math.max(e,t)))+1:1,usage:L.TEXTURE_BINDING|L.COPY_DST|L.RENDER_ATTACHMENT})}textureEntry(e,t){let i=this.#S.get(e);if(i&&i.version===e.version)return i;let{texture:n,view:s}=this.#e.prepare(t),r=i?.texture;if(i)i.texture=n,i.view=s;else{let o={texture:n,view:s,sampler:this.#G,version:-1,maxMip:0,unsubscribe:e.onDispose(()=>{let l=this.#S.get(e);l&&this.#S.delete(e)&&this.#e.destroy(l.texture)})};this.#S.set(e,i=o)}return this.#e.destroy(r),i.sampler=this.sampler(e),i.maxMip=n.mipLevelCount-1,i.version=e.version,i}texture2d(e){let t=e.source;if(t instanceof Y)return t===this.#Z?{view:(this.#re??=(()=>{let r=this.#e.texture(this.device,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});return{texture:r,view:r.createView()}})()).view,sampler:this.sampler(e),key:"drawing"}:{view:this.target(t).colorView,sampler:this.sampler(e),key:"t"+t.id+":"+t.version};let i=this.textureEntry(e,()=>{if(oe(t)){let o=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!o)throw new T("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let l=this.#e.texture(this.device,"textures",{size:[Math.ceil(t.width/4)*4,Math.ceil(t.height/4)*4],format:o,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return this.writeCompressedChain(l,t,0),{texture:l,view:l.createView()}}let[n,s]=ae(t)?[t.width,t.height]:ze(t),r=this.createColorTexture(n,s,1,e);return this.uploadSource(r,t,0,e.flipY),r.mipLevelCount>1&&this.generateMipmaps(r,1),{texture:r,view:r.createView()}});return{view:i.view,sampler:i.sampler,key:e.id+":"+e.version}}writeCompressedChain(e,t,i){let n=Ge[t.format],s=t.width,r=t.height;t.levels.forEach((o,l)=>{let c=Math.ceil(s/4),h=Math.ceil(r/4);this.device.queue.writeTexture({texture:e,mipLevel:l,origin:[0,0,i]},o.buffer,{offset:o.byteOffset,bytesPerRow:c*n,rowsPerImage:h},[c*4,h*4]),s=Math.max(1,s>>1),r=Math.max(1,r>>1)})}compressedFormat(e,t){let n={bc1:["texture-compression-bc","bc1-rgba-unorm"],bc3:["texture-compression-bc","bc3-rgba-unorm"],bc7:["texture-compression-bc","bc7-rgba-unorm"],"etc2-rgb8":["texture-compression-etc2","etc2-rgb8unorm"],"etc2-rgba8":["texture-compression-etc2","etc2-rgba8unorm"],"astc-4x4":["texture-compression-astc","astc-4x4-unorm"]}[e];if(!(!n||!this.device.features.has(n[0])))return n[1]+(t?"-srgb":"")}supportsCompressedFormat(e,t){return t!==void 0?this.compressedFormat(e,t==="srgb")!==void 0:this.compressedFormat(e,!1)!==void 0&&this.compressedFormat(e,!0)!==void 0}textureCube(e){return this.textureEntry(e,()=>{let t=e.faces[0];if(oe(t)){let s=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!s)throw new T("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let r=e.faces.filter(oe);if(r.length!==6||r.some(c=>c.format!==t.format||c.width!==t.width||c.height!==t.width||c.levels.length!==t.levels.length))throw new T("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");let o=Math.ceil(t.width/4)*4,l=this.#e.texture(this.device,"textures",{size:[o,o,6],format:s,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return r.forEach((c,h)=>this.writeCompressedChain(l,c,h)),{texture:l,view:l.createView({dimension:"cube"})}}let i=ae(t)?t.width:ze(t)[0],n=this.createColorTexture(i,i,6,e);return e.faces.forEach((s,r)=>this.uploadSource(n,s,r,!1)),n.mipLevelCount>1&&this.generateMipmaps(n,6),{texture:n,view:n.createView({dimension:"cube"})}})}target(e){if(e.isDisposed)throw new T("WORLD3D_DISPOSED","render target");let t=this.#D.get(e);if(t&&t.version===e.version)return t;let i=this.device.limits.maxTextureDimension2D;if(e.width>i||e.height>i)throw new T("WORLD3D_BUDGET","render target size");let n=e===this.#s?.scene||e===this.#s?.mask?"post":"targets",{color:s,colorView:r,depth:o,depthView:l}=this.#e.prepare(()=>{let c=this.#e.texture(this.device,n,{size:[e.width,e.height],format:e.format==="rgba16f"?Q:Oe,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING|L.COPY_SRC}),h=e.depth?this.#e.texture(this.device,n,{size:[e.width,e.height],format:ee,usage:e.depthTexture?L.RENDER_ATTACHMENT|L.TEXTURE_BINDING:L.RENDER_ATTACHMENT}):void 0;return{color:c,colorView:c.createView(),depth:h,depthView:h?.createView()}});if(t)this.#e.destroy(t.color),this.#e.destroy(t.depth),t.color=s,t.colorView=r,t.depth=o,t.depthView=l;else{let c={color:s,colorView:r,depth:o,depthView:l,version:-1,unsubscribe:e.onDispose(()=>{let h=this.#D.get(e);h&&this.#D.delete(e)&&(this.#e.destroy(h.color),this.#e.destroy(h.depth))})};this.#D.set(e,t=c)}return t.version=e.version,t}geometry(e){let t=this.#M.get(e);if(t&&t.serial===this.#C)return t;if(!t){let r={position:void 0,surfaces:new Map,hints:0,inputVersion:0,skin:void 0,index:void 0,wire:void 0,morph:void 0,layoutVersion:-1,serial:-1,unsubscribe:e.onDispose(()=>this.releaseGeometry(e))};this.#M.set(e,t=r)}let i=e.getAttribute("position"),n=Ae(e)|(i?.dynamic?1:0)|(e.getAttribute("joints")?.dynamic?32:0)|(e.getAttribute("weights")?.dynamic?64:0);if(t.layoutVersion!==e.layoutVersion||t.hints!==n){t.hints=n,t.inputVersion++,t.position=this.restream(t.position,i&&zt,e);for(let[r,o]of t.surfaces)o.streams=this.planSurface(e,r,n,o.streams);t.skin=this.restream(t.skin,Pe(e),e)}t.position&&this.packStream(t.position,e),t.skin&&this.packStream(t.skin,e);let s=e.index;if(s){if(t.index?.attribute!==s||t.index.version!==s.version){let r=s.data instanceof Uint32Array||s.data instanceof Uint16Array?s.data:Uint16Array.from(s.data),o=this.writeBuffer(t.index,r,_.INDEX);t.index={buffer:o.buffer,bytes:o.bytes,version:s.version,attribute:s,format:r instanceof Uint32Array?"uint32":"uint16"}}}else t.index&&(this.#e.destroy(t.index.buffer),t.index=void 0);if(t.layoutVersion!==e.layoutVersion){this.#e.destroy(t.morph?.buffer),t.morph=void 0;let r=e.morphTargets;if(r.length>0){let o=e.vertexCount,l=r.some(h=>h.normal)?2:1,c=Ct(r,l,o);if(c.byteLength>this.device.limits.maxStorageBufferBindingSize)throw new T("WORLD3D_BUDGET","morph target data");t.morph={buffer:this.writeBuffer(void 0,c,_.STORAGE,"animation").buffer,channels:l,vertexCount:o}}this.#e.destroy(t.wire?.buffer),t.wire=void 0,t.layoutVersion=e.layoutVersion}return t.serial=this.#C,t}wireframe(e,t){if(t.wire&&t.wire.version===e.version)return t.wire;let i=Ot(e);this.#e.destroy(t.wire?.buffer);let n={buffer:this.writeBuffer(void 0,i,_.INDEX).buffer,count:i.length,version:e.version};return t.wire=n,n}releaseGeometry(e){let t=this.#M.get(e);if(t){this.#M.delete(e),this.releaseStream(t.position);for(let i of t.surfaces.values())for(let n of i.streams)this.releaseStream(n);this.releaseStream(t.skin),this.#e.destroy(t.index?.buffer),this.#e.destroy(t.wire?.buffer),this.#e.destroy(t.morph?.buffer)}}planSurface(e,t,i,n){let s=Ee(e,t,i);for(let r=s.length;r<n.length;r++)this.releaseStream(n[r]);return s.map((r,o)=>this.restream(n[o],r,e))}surfaceBudget(e,t,i){let n=t.skin&&(e.skeleton||e instanceof U)?1:0,s=Math.min(4,this.device.limits.maxVertexBuffers??4);return Math.max(1,s-1-n-Number(i))}surfaceStreams(e,t,i){let n=this.surfaceBudget(e,i,e.isInstanced),s=i.surfaces.get(n);if(s||(s={streams:this.planSurface(t,n,i.hints,[]),serial:-1},i.surfaces.set(n,s)),s.serial!==this.#C){for(let r of s.streams)this.packStream(r,t);s.serial=this.#C}return s.streams}streamKey(e,t){let i=e.key+":"+t.vertexCount;for(let n of e.slots){let s=t.getAttribute(n.name);if(s.dynamic)return;let r=this.#Ie.get(s);r===void 0&&this.#Ie.set(s,r=++this.#Ue),i+=":"+r}return i}releaseStream(e){!e||--e.owners>0||(e.key!==void 0&&this.#q.delete(e.key),this.#e.destroy(e.gpu?.buffer))}restream(e,t,i){if(!t){this.releaseStream(e);return}let n=this.streamKey(t,i),s=n===void 0?void 0:this.#q.get(n);if(s)return e!==s&&(s.owners++,this.releaseStream(e)),s;e&&e.owners>1&&(this.releaseStream(e),e=void 0),e?.key!==void 0&&this.#q.delete(e.key);let r=i.vertexCount;return e&&e.layout.key===t.key&&e.vertexCount===r?e.key=n:e={owners:1,key:n,gpu:e?.gpu,layout:t,vertexCount:r,records:void 0,attributes:t.slots.map(()=>{}),versions:t.slots.map(()=>-1)},n!==void 0&&this.#q.set(n,e),e}packStream(e,t){let{layout:i,attributes:n,versions:s}=e,r=i.slots,o=!1,l=!1;for(let d=0;d<r.length;d++){let f=t.getAttribute(r[d].name);(n[d]!==f||s[d]!==f.version)&&(o=!0),f.dynamic&&(l=!0)}if(!o)return;if(r.length===1){let d=r[0],f=t.getAttribute(d.name),m=f.data;if(i===zt||m instanceof Float32Array&&f.itemSize===d.components&&m.length===e.vertexCount*i.words){let v=m instanceof Float32Array?m:kt(d.name,f);e.gpu=this.writeBuffer(e.gpu,v,_.VERTEX),e.records=void 0,n[0]=f,s[0]=f.version;return}}let c=e.gpu!==void 0&&e.versions.some(d=>d>=0),h=e.records,u=h===void 0;if(!h){let d=new ArrayBuffer(e.vertexCount*i.words*4);h={floats:new Float32Array(d),integers:new Uint32Array(d)}}for(let d=0;d<r.length;d++){let f=r[d],m=t.getAttribute(f.name);(u||n[d]!==m||s[d]!==m.version)&&Pt(h.floats,h.integers,i.words,f,m,e.vertexCount)}try{e.gpu=this.writeBuffer(e.gpu,h.floats,_.VERTEX)}catch(d){throw s.fill(-1),d}for(let d=0;d<r.length;d++){let f=t.getAttribute(r[d].name);n[d]=f,s[d]=f.version}e.records=c||l?h:void 0}instanceLayout(e){return ke(e.instanceColors?e.instanceColorSize:0,e instanceof U)}instances(e,t){let i=e instanceof U?e:void 0,n=i?void 0:$e(e),s=i?.drawMatrices??e.instanceMatrices,r=i?i.drawColors:e.instanceColors,o=i?.drawAnimation,l=this.instanceLayout(e),c=l.words,h=e.instanceColorSize,u=this.#R.get(e);u||(u={gpu:void 0,layout:l,records:void 0,sources:[void 0,void 0,void 0],revisions:[-1,-1,-1],packed:0,lastFrame:t},this.#R.set(e,u)),u.lastFrame=t,u.layout!==l&&(u.layout=l,u.records=void 0,u.sources.fill(void 0),u.packed=0);let d=Math.floor(s.length/16),f=Math.min(i?i.drawCount:e.count,d,r?Math.floor(r.length/h):d,o?Math.floor(o.length/12):d),m=n?.matrices??e.instanceVersion,v=u.sources[0]===s&&u.sources[1]===r,p=n&&u.revisions[0]===m&&(c===16||u.revisions[1]===n.colors);if(p&&v&&u.gpu&&f<=u.packed)return u.revisions[1]=n.colors,u;if(n&&!p&&v&&u.gpu){let b=je(n,u.revisions[0],u.revisions[1]);if(b){for(let E of b){let P=Math.floor(E/2),k=E%2!==0;if(P>=f||P>=u.packed||k&&!r)continue;let z=k?h:16,R=k?l.color.offset:0,N=k?r:s,I=P*c+R,q=u.records;q&&Ce(q,c,R,N,z,P,P+1);let X=q??s;this.device.queue.writeBuffer(u.gpu.buffer,I*4,X.buffer,X.byteOffset+I*4,z*4)}if(u.revisions[0]=m,u.revisions[1]=n.colors,f<=u.packed)return u.packed=f,u}}if(c===16){let b=v&&u.revisions[0]===m?u.packed*16:0;return u.gpu=this.writeBuffer(u.gpu,s,_.VERTEX,"instances",f*16,d*16,b),u.sources[0]=s,u.revisions[0]=m,u.revisions[1]=n?.colors??e.instanceVersion,u.packed=f,u}let g=u.records;(!g||g.length<d*c)&&(g=u.records=new Uint32Array(d*c),u.sources.fill(void 0),u.packed=0);let D=[s,r,o],M=[m,n?.colors??e.instanceVersion,e.instanceVersion],A=[16,h,12],C=[0,l.color?.offset??0,l.animation??0],S=!1,x=!1;for(let b=0;b<3;b++){let E=D[b];if(!E)continue;let P=u.sources[b]!==E||u.revisions[b]!==M[b],k=P?0:u.packed;k<f&&(Ce(g,c,C[b],E,A[b],k,f),S=!0),P&&(x=!0)}if((S||!u.gpu)&&(u.gpu=this.writeBuffer(u.gpu,g,_.VERTEX,"instances",f*c,d*c,x?0:u.packed*c)),x)for(let b=0;b<D.length;b++)u.sources[b]=D[b],u.revisions[b]=M[b];return u.packed=x?f:Math.max(u.packed,f),u}skin(e,t,i,n){let s=!i&&e instanceof U?e.animations:void 0;if(!i&&!t.morph&&!s)return this.#ze;let r=this.#ne;if(s){let c=this.#F.get(s);if(!c){c=this.#e.buffer(this.device,"animation",{size:s.data.byteLength,usage:_.STORAGE|_.COPY_DST}),this.device.queue.writeBuffer(c,0,s.data.buffer,s.data.byteOffset,s.data.byteLength),this.#F.set(s,c);let h=c;s.onDispose(()=>{this.#F.get(s)===h&&(this.#e.destroy(h),this.#F.delete(s))})}r=c}if(i){let c=e.skeleton,h=c.bones.length,u=this.#I.get(c);(!u||u.count!==h)&&(this.#e.destroy(u?.buffer),u={buffer:this.#e.buffer(this.device,"animation",{size:Math.max(h,1)*64,usage:_.STORAGE|_.COPY_DST}),version:-1,count:h,lastFrame:n},this.#I.set(c,u)),u.lastFrame=n,u.version!==c.version&&h>0&&(this.device.queue.writeBuffer(u.buffer,0,c.boneMatrices.buffer,c.boneMatrices.byteOffset,c.boneMatrices.byteLength),u.version=c.version),r=u.buffer}let o=t.morph?.buffer??this.#oe,l=this.#ye.get(e);return(!l||l.bones!==r||l.morph!==o)&&(l={group:this.createSkinGroup(r,o),bones:r,morph:o},this.#ye.set(e,l)),l.group}material(e){let t=this.#z.get(e);if(!t){let v=this.#e.buffer(this.device,"materials",{size:256,usage:_.UNIFORM|_.COPY_DST}),p={buffer:v,group:void 0,key:"",serial:-1,unsubscribe:e.onDispose(()=>{this.#z.delete(e)&&this.#e.destroy(v)})};this.#z.set(e,t=p)}if(t.serial===this.#C&&t.group)return t.group;t.serial=this.#C;let i=this.#$e,n=e.emissiveIntensity,s=e.map;i[0]=e.color[0],i[1]=e.color[1],i[2]=e.color[2],i[3]=e.opacity,i[4]=e.emissive[0]*n,i[5]=e.emissive[1]*n,i[6]=e.emissive[2]*n,i[7]=e.softness,i[8]=e.metallic,i[9]=e.roughness,i[10]=e.normalScale,i[11]=e.occlusionStrength,i[12]=e.specular[0],i[13]=e.specular[1],i[14]=e.specular[2],i[15]=e.shading==="toon"?e.toonSteps:e.shininess,i[16]=e.alphaCutoff,i[17]=e.environmentIntensity,i[18]=e.clearcoat,i[19]=e.clearcoatRoughness;let r=1,o=0,l=0,c=0,h=1,u=0;if(s?.hasTransform){let v=Math.cos(s.rotation),p=Math.sin(s.rotation);r=v*s.repeat[0],o=-p*s.repeat[1],l=s.offset[0],c=p*s.repeat[0],h=v*s.repeat[1],u=s.offset[1]}s?.source instanceof Y&&(c=-c,h=-h,u=1-u),i[20]=r,i[21]=o,i[22]=l,i[23]=0,i[24]=c,i[25]=h,i[26]=u,i[27]=0,i[28]=e.rotation,i[29]=e.sizeAttenuation?1:0,i[30]=e.reflectionDistortion,i[31]=e.reflectionStrength,e.shader?i.set(e.shader.uniforms,32):i.fill(0,32,48),i[48]=e.sheenColor[0]*e.sheen,i[49]=e.sheenColor[1]*e.sheen,i[50]=e.sheenColor[2]*e.sheen,i[51]=e.sheenRoughness,i[52]=e.lightMapIntensity,i[53]=e.transmission,i[54]=e.ior,i[55]=e.thickness,i[56]=e.attenuationColor[0],i[57]=e.attenuationColor[1],i[58]=e.attenuationColor[2],i[59]=Number.isFinite(e.attenuationDistance)?e.attenuationDistance:0;let d=e.splat;i[60]=d?.repeat[0]??1,i[61]=d?.repeat[1]??1,i[62]=d?.repeat[2]??1,i[63]=d?.repeat[3]??1,this.device.queue.writeBuffer(t.buffer,0,i);let f=[{binding:0,resource:{buffer:t.buffer}}],m="";return(d?[d.layers[0],e.normalMap,d.layers[3]??d.layers[0],d.layers[2]??d.layers[0],d.layers[1]??d.layers[0],d.weights,e.reflectionMap]:[e.map,e.normalMap,e.metallicRoughnessMap,e.occlusionMap,e.emissiveMap,e.lightMap,e.reflectionMap]).forEach((v,p)=>{let g=v&&!v.isDisposed?this.texture2d(v):void 0;f.push({binding:1+p*2,resource:g?.view??this.#pe},{binding:2+p*2,resource:g?.sampler??this.#G}),m+=(g?.key??"-")+"|"}),(!t.group||t.key!==m)&&(t.group=this.device.createBindGroup({layout:this.#te,entries:f}),t.key=m),t.group}async preparePipelines(e,t,i){let n=this.#p,s=()=>{if(this.#T)throw new T("WORLD3D_DISPOSED","renderer");if(this.#b||this.#p!==n)throw new T("WORLD3D_CONTEXT_LOST","pipeline preparation");if(i?.isDisposed)throw new T("WORLD3D_DISPOSED","render target")};if(s(),typeof n.createRenderPipelineAsync!="function")return!1;let r=()=>new Promise(g=>setTimeout(g,0));await r(),s();let o=this.postProcess.enabled,l=i?i.format==="rgba16f"?"hdr":"target":"canvas",c=o?this.postProcess.msaa&&_e(Q)>1?"hdr-msaa":"hdr":l,h=o?l==="canvas"?"canvas-single":l:void 0,u={fog:e.fog!==void 0,environment:!!e.environment&&!e.environment.isDisposed},d=o?"none":fe(this.toneMapping,i),f=new Map,m=new Set,v=async()=>{let g=await Promise.all(Array.from(m,D=>D.done));m.clear(),s();for(let D of g)if(D)throw D},p=0;for(let g of ht(e,t,c,h,this.shadowsEnabled,this.#u.autoInstanceThreshold)){if((++p>=128||m.size>=8)&&(await v(),await r(),s(),p=0),!g)continue;let{item:D,kind:M,mirrored:A}=g,{geometry:C,material:S}=D;if(C.isDisposed||S.isDisposed)continue;let x=f.get(C);x||f.set(C,x=si(C));let b=this.features(D,x,M,u,g,d),E=S.wireframe&&M!=="depth"&&C.topology==="triangles",P=this.surfaceBudget(D.mesh,x,D.mesh.isInstanced||g.batch===!0),k=Ee(C,P,Ae(C)).map(z=>({layout:z}));this.pipeline(b,D,x,k,M,A&&!b.skinning,E,m)}return await v(),s(),!0}cancelCompilation(){for(let e of this.#_.values())e!=="refused"&&e.finish();this.#_.clear()}compilePipeline(e,t,i){let n,r={done:new Promise(o=>{n=o}),finish:(o,l)=>{r.finish=()=>{},this.#_.delete(e),o?this.#v.has(e)||this.#v.set(e,o):i&&this.#_.set(e,"refused"),n(o?void 0:new T("WORLD3D_SHADER_FAILED",e,l))}};this.#_.set(e,r);try{Promise.resolve(this.#p.createRenderPipelineAsync(t)).then(o=>r.finish(o),o=>r.finish(void 0,o))}catch(o){r.finish(void 0,o)}return r}features(e,t,i,n,s,r=this.#a){let{mesh:o,material:l}=e,c=i==="depth"||i==="scene-depth",h=l.shading!=="unlit"&&l.shading!=="matcap"&&!c,u=e.geometry.getAttribute("uv")!==void 0,d=o.isInstanced||s?.batch===!0,f=e.geometry.getAttribute("uv1")!==void 0&&!c,m=f&&h&&l.occlusionMap?.channel===1,v=f&&l.shading!=="matcap"&&l.emissiveMap?.channel===1,p=f&&h&&l.lightMap?.channel===1,g=h&&l.lightMap!==void 0&&(u||p),D=o.skeleton!==void 0&&t.skin!==void 0,M=d&&!D&&o instanceof U,A=c&&He(l.shader?.wgsl);return{shading:l.shading,depthOnly:c,normal:e.geometry.getAttribute("normal")!==void 0&&(!c||l.shader?.wgslVertex!==void 0||A),uv:u&&(!c||l.map!==void 0&&l.alphaMode!=="opaque"||l.shader?.wgslVertex!==void 0||A),tangent:h&&u&&l.normalMap!==void 0&&e.geometry.getAttribute("tangent")!==void 0&&!M,vertexColor:l.vertexColors&&e.geometry.getAttribute("color")!==void 0&&!M,skinning:D,morph:t.morph!==void 0,morphNormals:t.morph?.channels===2,skinInstancing:d&&!D&&o instanceof U&&t.skin!==void 0,splat:!c&&u&&l.splat!==void 0,gpuParticles:d&&!c&&o instanceof de,softDepth:!c&&l.softness>0&&(s?.soft??this.#we),instancing:d,instanceColor:d&&!c&&o.instanceColors!==void 0,billboard:l.billboard&&!l.screenSpace,screenSpace:l.screenSpace,map:u&&l.map!==void 0&&(!c||l.alphaMode!=="opaque"||A),mapFromTarget:!c&&u&&l.map?.source instanceof Y,normalMap:h&&u&&l.normalMap!==void 0,metallicRoughnessMap:h&&u&&l.metallicRoughnessMap!==void 0&&l.shading==="standard",occlusionMap:h&&(u||m)&&l.occlusionMap!==void 0,uv1:(m||v||p)&&!M,occlusionUv1:m&&!M,emissiveUv1:v&&!M,lightMap:g,lightUv1:p&&!M,transmission:!c&&(s?.grab??this.#fe)&&l.shading==="standard"&&l.transmission>0,emissiveMap:!c&&(u||v)&&l.emissiveMap!==void 0&&l.shading!=="matcap",alphaMask:l.alphaMode==="mask",alphaBlend:l.alphaMode==="blend",...!c&&l.alphaMode==="mask"&&this.passSamples(i)>1?{alphaToCoverage:!0}:{},premultipliedAlpha:!c&&l.alphaMode==="blend"&&l.blending==="premultiplied",flatShading:l.flatShading,doubleSided:l.side==="double",receiveShadow:h&&o.receiveShadow&&(s?.shadows??this.#Ae>0),environment:h&&n.environment,fog:!c&&n.fog&&l.fog,...(!c||A)&&l.shader?.wgsl!==void 0?{customKey:l.shader.key,customWgsl:l.shader.wgsl}:{},...A?{depthHook:!0}:{},...l.shader?.wgslVertex!==void 0?{customKey:l.shader.key,customVertexWgsl:l.shader.wgslVertex}:{},...h&&l.shader?.wgslNormal!==void 0?{customKey:l.shader.key,customNormalWgsl:l.shader.wgslNormal}:{},reflectionMap:h&&l.shading==="standard"&&l.reflectionMap!==void 0,toneMapped:!c&&r!=="none"&&l.toneMapped,linearOutput:i==="target"||i==="hdr"||i==="hdr-msaa"}}pipeline(e,t,i,n,s,r,o,l){let{geometry:c,material:h,mesh:u}=t,d=s==="depth",f=d||s==="scene-depth",m=bt(e),v=At(e,n.map(F=>F.layout),i.skin?.layout,u.isInstanced?this.instanceLayout(u):e.instancing?ke(0,!1):void 0),p=v.streams,g=o?"line-list":c.topology==="triangles"?"triangle-list":c.topology==="lines"?"line-list":c.topology==="line-strip"?"line-strip":"point-list",D=d||h.side==="double"||h.billboard?"none":h.side==="back"?"front":"back",M=!f&&h.alphaMode==="blend"?h.blending:"off",A=d||h.depthWrite,C=d?"1.5,2":h.polygonOffset?h.polygonOffset.join(","):"",S=Rt(c,i),x=[m,s,g,D,r?"cw":"ccw",M,A,h.depthTest,C,v.key,S].join("/"),b=this.#v.get(x);if(b)return{key:x,pipeline:b,streams:p};let E=this.device,P=e.depthHook===!0&&typeof E.createRenderPipelineAsync=="function";if(P||l){let F=this.#_.get(x);if(F){if(F==="refused"){if(l)throw new T("WORLD3D_SHADER_FAILED",x)}else l?.add(F);return{key:x,pipeline:void 0,streams:p}}}let{maxVertexBuffers:k,maxVertexAttributes:z}=E.limits;if(typeof k=="number"&&v.buffers.length>k||typeof z=="number"&&v.attributes>z)throw new T("WORLD3D_BUDGET",Ie(u)+" reads "+v.buffers.length+" vertex buffers and "+v.attributes+" vertex attributes: "+v.description+"; this device allows "+k+" buffers and "+z+" attributes");let R=E.limits.maxVertexBufferArrayStride;for(let F of v.buffers){if(typeof R=="number"&&F.arrayStride>R)throw new T("WORLD3D_BUDGET",Ie(u)+" vertex stride "+F.arrayStride+" exceeds "+R);for(let Z of F.attributes)if(typeof z=="number"&&Z.shaderLocation>=z)throw new T("WORLD3D_BUDGET",Ie(u)+" vertex location "+Z.shaderLocation+" requires maxVertexAttributes above "+Z.shaderLocation)}let N=this.#ae.get(m);if(!N){let F=(P||l!==void 0)&&typeof E.pushErrorScope=="function";F&&E.pushErrorScope("validation");try{N=E.createShaderModule({code:vt(e),label:m})}finally{F&&Promise.resolve(E.popErrorScope()).catch(()=>{})}this.#ae.set(m,N)}let I=M==="off"?void 0:M==="additive"?{color:{srcFactor:"src-alpha",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}:M==="multiply"?{color:{srcFactor:"dst",dstFactor:"zero"},alpha:{srcFactor:"zero",dstFactor:"one"}}:M==="premultiplied"?{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},q=!f||e.alphaMask||e.alphaBlend||e.depthHook===!0,X=g==="triangle-list",V={label:x,layout:f?this.#Oe:this.#Ce,vertex:{module:N,entryPoint:"vertexMain",buffers:v.buffers},primitive:{topology:g,cullMode:D,frontFace:r?"cw":"ccw",...S?{stripIndexFormat:S}:{}},depthStencil:{format:f?Le:ee,depthWriteEnabled:A,depthCompare:h.depthTest||d?"less-equal":"always",...X&&d?{depthBias:2,depthBiasSlopeScale:1.5}:{},...X&&!d&&h.polygonOffset?{depthBias:Math.round(h.polygonOffset[1]),depthBiasSlopeScale:h.polygonOffset[0]}:{}},multisample:{count:this.passSamples(s),...e.alphaToCoverage===!0?{alphaToCoverageEnabled:!0}:{}},...q?{fragment:{module:N,entryPoint:"fragmentMain",targets:f?[]:[{format:this.colorFormat(s),...I?{blend:I}:{}}]}}:{}};if(P||l){let F=this.compilePipeline(x,V,P);return l?.add(F),{key:x,pipeline:void 0,streams:p}}return b=E.createRenderPipeline(V),this.#v.set(x,b),{key:x,pipeline:b,streams:p}}writeObject(e,t,i){let n=this.#k++,s=n*(256/4),r=this.#Ne,o=this.#Ve;if(i)r.set(oi,s),r.set(e.bindMatrix,s+28);else{r.set(e.matrixWorld,s);let l=Ne(this.#je,e.matrixWorld);for(let c=0;c<3;c++)r[s+16+c*4]=l[c*3],r[s+17+c*4]=l[c*3+1],r[s+18+c*4]=l[c*3+2]}return t.morph?Lt(e,t,r,o,s):o[s+46]=0,n*256}#he;#Ee;#Pe;#ke;#ee;#de=new WeakMap;#fe=!1;resetPassState(){this.#he=void 0,this.#Ee=void 0,this.#Pe=void 0,this.#ke=void 0,this.#ee=void 0}draw(e,t,i,n){let{mesh:s,geometry:r,material:o}=t,l=this.#u.frame,c=this.geometry(r);if(!c.position)return;let h=s.isInstanced,u=s instanceof U?s.drawCount:h?s.count:1;if(u<=0||this.#k>=this.#X)return;let d=this.surfaceStreams(s,r,c),f=s.matrixWorld,m=f[0]*(f[5]*f[10]-f[6]*f[9])-f[4]*(f[1]*f[10]-f[2]*f[9])+f[8]*(f[1]*f[6]-f[2]*f[5]),v=o.wireframe&&i!=="depth"&&r.topology==="triangles",p=(i==="canvas"?0:i==="target"?1:i==="depth"?2:i==="hdr"?3:i==="hdr-msaa"?65539:i==="canvas-single"?65537:65536)|(v?4:0)|(m<0?8:0)|(h?16:0)|(h&&s.instanceColors?32:0)|(s.skeleton?64:0)|(s.receiveShadow&&this.#Ae>0?128:0)|(n.fog?256:0)|(n.environment?512:0)|(this.#a!=="none"?1024:0)|(h&&s.instanceColorSize===4?2048:0)|(o.side==="double"?4096:o.side==="back"?8192:0)|(s instanceof U?16384:0)|(s instanceof de?32768:0),g=this.#de.get(o),D=o.polygonOffset?.[0],M=o.polygonOffset?.[1];(!g||g.version!==o.version||g.slope!==D||g.bias!==M)&&this.#de.set(o,g={version:o.version,slope:D,bias:M,variants:new Map});let A=o.map,S=((A?1:0)|(A?.source instanceof Y?2:0)|(o.normalMap?4:0)|(o.metallicRoughnessMap?8:0)|(o.occlusionMap?16:0)|(o.emissiveMap?32:0)|(o.alphaMode==="mask"?64:o.alphaMode==="blend"?128:0)|(o.blending==="premultiplied"?256:o.blending==="additive"?32768:o.blending==="multiply"?65536:0)|(o.flatShading?512:0)|(o.vertexColors?1024:0)|(o.billboard?2048:0)|(o.screenSpace?4096:0)|(o.depthTest?8192:0)|(o.depthWrite?16384:0)|(o.fog?131072:0)|(o.toneMapped?262144:0)|(o.polygonOffset?524288:0)|(o.occlusionMap?.channel===1?1048576:0)|(o.emissiveMap?.channel===1?2097152:0)|(o.lightMap?4194304:0)|(o.lightMap?.channel===1?8388608:0)|(o.reflectionMap?16777216:0)|(o.softness>0&&this.#we?33554432:0)|(o.splat?67108864:0)|(o.transmission>0&&this.#fe&&o.shading==="standard"?134217728:0))*131072+p,x=g.variants.get(r.id);x||g.variants.set(r.id,x=new Map);let b=x.get(S),E=Rt(r,c);if(!b||b.layoutVersion!==c.inputVersion||b.topology!==r.topology||b.strip!==E){let R=this.features(t,c,i,n),N=m<0&&!R.skinning,I=this.pipeline(R,t,c,d,i,N,v);b={features:R,pipeline:I.pipeline??this.pipeline(li(R),t,c,d,i,N,v).pipeline,topology:r.topology,strip:E,layoutVersion:c.inputVersion,streams:I.streams,upgrade:I.pipeline?void 0:I.key},x.set(S,b)}else if(b.upgrade!==void 0){let R=this.#v.get(b.upgrade);R?(b.pipeline=R,b.upgrade=void 0):this.#_.get(b.upgrade)==="refused"&&(b.upgrade=void 0)}let P=b.features;b.pipeline!==this.#he&&(e.setPipeline(b.pipeline),this.#he=b.pipeline);let k=this.material(o);k!==this.#Ee&&(e.setBindGroup(1,k),this.#Ee=k),e.setBindGroup(2,this.#be,[this.writeObject(s,c,P.skinning)]);let z=this.skin(s,c,P.skinning,l);if(z!==this.#Pe&&(e.setBindGroup(3,z),this.#Pe=z),h||this.#ke!==b||this.#he!==b.pipeline){let R=b.streams;for(let N=0;N<R.length;N++){let I=R[N];e.setVertexBuffer(N,I==="position"?c.position.gpu.buffer:typeof I=="number"?d[I].gpu.buffer:I==="skin"?c.skin.gpu.buffer:this.instances(s,l).gpu.buffer)}this.#ke=h?void 0:b,this.#ee=void 0}if(v){let R=this.wireframe(r,c);e.setIndexBuffer(R.buffer,"uint32"),e.drawIndexed(R.count,u),this.#ee=void 0}else c.index?(c.index.buffer!==this.#ee&&(e.setIndexBuffer(c.index.buffer,c.index.format),this.#ee=c.index.buffer),e.drawIndexed(t.count,u,t.start)):e.draw(t.count,u,t.start);this.#i.current&&this.#i.record(!v&&r.topology==="triangles"?Math.floor(t.count/3)*u:0),i!=="depth"&&i!=="scene-depth"&&(this.info.drawCalls++,!v&&r.topology==="triangles"&&(this.info.triangles+=t.count/3*u))}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(e,t){let i=t.geometry,n=this.depthItem,s=i.groups,r={fog:!1,environment:!1};if(i.topology==="triangles")if(n.mesh=t,n.geometry=i,Array.isArray(t.material)&&s.length>0)for(let o of s)n.material=t.materialAt(o.materialIndex),n.start=o.start,n.count=o.count,n.material.visible&&!n.material.isDisposed&&!n.material.billboard&&this.draw(e,n,"depth",r);else n.material=t.materialAt(0),n.start=0,n.count=i.drawCount,n.material.visible&&!n.material.isDisposed&&!n.material.billboard&&this.draw(e,n,"depth",r)}ensureShadowAtlas(e){if(!this.#Y||e&&this.#Se){let t=e?this.#$:1,{texture:i,view:n}=this.#e.prepare(()=>{let s=this.#e.texture(this.device,"shadows",{size:[t,t],format:Le,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING});return{texture:s,view:s.createView()}});this.#e.destroy(this.#Y),this.#Y=i,this.#De=n,this.#Se=!e}return this.#De}canvasAttachments(e){let t=e.width+"x"+e.height;if(t!==this.#ce||!this.#B){this.#e.destroy(this.#B),this.#e.destroy(this.#U),this.#B=void 0,this.#U=void 0,this.#ce="";let{depth:i,color:n}=this.#e.prepare(()=>{let s=r=>this.#e.texture(this.device,"canvas",{size:[e.width,e.height],format:r,sampleCount:this.#f,usage:L.RENDER_ATTACHMENT});return{depth:s(ee),color:this.#f>1?s(this.#d):void 0}});this.#B=i,this.#U=n,this.#ce=t}return{color:this.#U?.createView(),depth:this.#B.createView()}}multisample(e,t){let i=_e(Q);if(i<2)return;let n=this.#r;return n&&n.color.width===e&&n.color.height===t&&n.samples===i?n:(this.releaseMultisample(),this.#r=this.#e.prepare(()=>{let s=this.#e.texture(this.device,"post",{size:[e,t],format:Q,sampleCount:i,usage:L.RENDER_ATTACHMENT}),r=this.#e.texture(this.device,"post",{size:[e,t],format:ee,sampleCount:i,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING});return{color:s,depth:r,colorView:s.createView(),depthView:r.createView(),samples:i}}),this.#r)}releaseMultisample(){this.#e.destroy(this.#r?.color),this.#e.destroy(this.#r?.depth),this.#r=void 0}resolveDepth(e,t,i,n,s){let r=this.device;if(!this.#w){let c=r.createBindGroupLayout({entries:[{binding:0,visibility:B.FRAGMENT,texture:{sampleType:"depth",multisampled:!0}}]}),h=r.createShaderModule({code:xt,label:"depth resolve"});this.#w={layout:c,source:void 0,group:void 0,pipeline:r.createRenderPipeline({label:"depth resolve",layout:r.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:h,entryPoint:"vertexMain"},fragment:{module:h,entryPoint:"fragmentMain",targets:[]},primitive:{topology:"triangle-list"},depthStencil:{format:ee,depthWriteEnabled:!0,depthCompare:"always"}})}}let o=this.#i.begin(e,{colorAttachments:[],depthStencilAttachment:{view:i,depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"store"}},"depth-resolve",n,s,"depth-resolve"),l=this.#w;l.source!==t&&(l.source=t,l.group=r.createBindGroup({layout:l.layout,entries:[{binding:0,resource:t}]})),o.setPipeline(l.pipeline),o.setBindGroup(0,l.group),o.draw(3),this.#i.end(o,!0),this.resetPassState()}colorFormat(e){return e==="target"?Oe:e==="hdr"||e==="hdr-msaa"?Q:this.#d}passSamples(e){return e==="canvas"?this.#f:e==="hdr-msaa"?_e(Q):1}drawSkybox(e,t,i,n,s){let r=this.device,o="skybox/"+s;if(!Be(this.#We,n.viewProjectionMatrix))return;let l=this.#v.get(o);if(!l){this.#ue??=r.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX|B.FRAGMENT,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:2,visibility:B.FRAGMENT,sampler:{}}]});let d=r.createShaderModule({code:wt,label:"skybox"});l=r.createRenderPipeline({label:o,layout:r.createPipelineLayout({bindGroupLayouts:[this.#ue]}),vertex:{module:d,entryPoint:"vertexMain"},fragment:{module:d,entryPoint:"fragmentMain",targets:[{format:this.colorFormat(s)}]},primitive:{topology:"triangle-list"},depthStencil:{format:ee,depthWriteEnabled:!1,depthCompare:"less-equal"},multisample:{count:this.passSamples(s)}}),this.#v.set(o,l)}this.#J??=this.#e.buffer(r,"internal",{size:80,usage:_.UNIFORM|_.COPY_DST});let c=new Float32Array(20);c.set(this.#We),c[16]=i,c[17]=s==="canvas"?0:1,c[18]=this.exposure,c[19]=this.#a==="aces"?2:this.#a==="reinhard"?1:0,r.queue.writeBuffer(this.#J,0,c);let h=this.textureCube(t),u=t.id+":"+t.version;(!this.#Q||this.#Q.key!==u)&&(this.#Q={key:u,group:r.createBindGroup({layout:this.#ue,entries:[{binding:0,resource:{buffer:this.#J}},{binding:1,resource:h.view},{binding:2,resource:h.sampler}]})}),e.setPipeline(l),e.setBindGroup(0,this.#Q.group),e.draw(3),this.#i.record(1),this.info.drawCalls++}get tiledLights(){return this.#u.tiledLights}set tiledLights(e){this.#u.tiledLights=!!e}get autoInstancing(){return this.#u.autoInstanceThreshold>1}set autoInstancing(e){this.#u.autoInstanceThreshold=e?8:0}measureFrame(e,t){if(this.#T)throw new T("WORLD3D_DISPOSED","renderer");return this.#i.capture(this.device,this.#b,e,t?.gpuTiming===!0)}pollFrameTimings(){this.#i.poll()}render(e,t,i){return this.#t?this.renderView(e,t,i):this.renderMeasuredView(e,t,i)}renderMeasuredView(e,t,i,n){let s=this.#i.current;if(!s)return this.renderView(e,t,i,n);s.view=n?"reflection":i?"offscreen":"main",s.viewIndex++;let r=performance.now();try{let o=this.renderView(e,t,i,n);return o&&n&&s.reflections.rendered++,o}finally{s.cpuMs+=performance.now()-r}}renderReflectionPass(e,t,i){return this.renderMeasuredView(e,t,i.target,i)}reuseReflection(e){let t=!this.#T&&!this.#b&&this.#D.get(e)?.version===e.version,i=this.#i.current;return t&&i&&i.reflections.reused++,t}renderView(e,t,i,n){if(this.#T)throw new T("WORLD3D_DISPOSED","renderer");if(this.#b)return!1;if(!n&&this.postProcess.enabled&&!this.#t)return this.renderPost(e,t,i);let s=this.device,r=this.#u,o=this.info,l=i?i.format!=="rgba16f"?"target":this.#c&&i===this.#s?.scene?"hdr-msaa":"hdr":"canvas";if(i?.isDisposed)throw new T("WORLD3D_DISPOSED","render target");let c=this.#o;this.#o=void 0,this.#Z=i,this.#a=fe(Xe(this.toneMapping,this.postProcess.enabled,n),i);let h=this.shadowsEnabled&&(n?.shadows??!0);r.build(e,t,n,h),this.#C++,this.#k=0,o.frame=r.frame,o.drawCalls=o.triangles=0,o.visited=r.stats.visited,o.culled=r.stats.culled,o.lightsDropped=r.stats.lightsDropped;let u=this.ensureShadowAtlas(h),d=Je(this.#x,r,this.#$,h,!0,this.#Be,t);this.#Ae=d.length;let f=e.environment&&!e.environment.isDisposed?this.textureCube(e.environment):void 0;Ke(this.#x,e,t,r,this.#Be,{exposure:this.exposure,toneMapping:this.#a,environmentMaxMip:f?.maxMip??0}),this.#x[me.clipInfo+2]=this.viewport?this.viewport[2]:1,this.#x[me.clipInfo+3]=this.viewport?this.viewport[3]:1;{let y=i?i.width:this.#n.getCurrentTexture().width,w=i?i.height:this.#n.getCurrentTexture().height,O=this.viewport,G=O?Math.max(Math.round(O[2]*y),1):y,W=O?Math.max(Math.round(O[3]*w),1):w,j=O?Math.round(O[0]*y):0,K=O?Math.max(w-Math.round(O[1]*w)-W,0):0,te=Qe(this.#x,this.#V,r.tiledPointLights,t.viewProjectionMatrix,G,W,!0,j,K);te>0&&s.queue.writeBuffer(this.#g,0,this.#V),this.info.lightsTiled=te}s.queue.writeBuffer(this.#m,0,this.#x);let m=r.transparent.some(y=>y.material.softness>0),v=i?i.width:this.#n.getCurrentTexture().width,p=i?i.height:this.#n.getCurrentTexture().height;if(m&&(!this.#l||this.#l.texture.width!==v||this.#l.texture.height!==p)){let y=this.#e.prepare(()=>{let w=this.#e.texture(s,"targets",{size:[v,p],format:Le,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING}),O=this.#e.buffer(s,"internal",{size:128,usage:_.UNIFORM|_.COPY_DST});return{texture:w,view:w.createView(),buffer:O,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:O}}]})}});this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=y,this.#Fe++}this.#we=m;let g=m?this.#l.view:u,D=(this.#Se?"fallback|":"atlas|")+(f?e.environment.id+":"+e.environment.version:"-")+(m?"|d"+this.#Fe:"");(!this.#W||this.#Te!==D)&&(this.#W=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:u},{binding:2,resource:this.#ge},{binding:3,resource:f?.view??this.#me},{binding:4,resource:f?.sampler??this.#G},{binding:5,resource:this.#pe},{binding:6,resource:this.#ve},{binding:7,resource:g},{binding:8,resource:{buffer:this.#g}}]}),this.#Te=D);let M=r.opaque.length*(m?2:1)+r.transparent.length;for(let y of d)for(let w of y.casters)M+=Array.isArray(w.material)?Math.max(w.geometry.groups.length,1):1;if(M>this.#X){let y=this.#X;for(;y<M;)y*=2;let w=new ArrayBuffer(y*256),O=new Float32Array(w),G=new Int32Array(w),{buffer:W,group:j}=this.#e.prepare(()=>{let K=this.createObjectBuffer(y);return{buffer:K,group:this.createObjectGroup(K)}});this.#e.destroy(this.#L),this.#L=W,this.#be=j,this.#K=w,this.#Ne=O,this.#Ve=G,this.#X=y}let A=s.createCommandEncoder();if(d.length>0){this.resetPassState();let y=this.#i.begin(A,{colorAttachments:[],depthStencilAttachment:{view:u,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"shadow",this.#$,this.#$,"shadow",this.#i.current?d.map(w=>w.tile):void 0);for(let w of d){let O=this.#le[w.slot];if(!O){let G=this.#e.buffer(s,"shadows",{size:128,usage:_.UNIFORM|_.COPY_DST});O=this.#le[w.slot]={buffer:G,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:G}}]})}}s.queue.writeBuffer(O.buffer,0,w.matrix),y.setViewport(w.x,w.y,w.tile,w.tile,0,1),y.setScissorRect(w.x,w.y,w.tile,w.tile),y.setBindGroup(0,O.group);for(let G of w.casters)this.drawDepth(y,G)}this.#i.end(y)}if(m){let y=this.#l;s.queue.writeBuffer(y.buffer,0,t.viewProjectionMatrix),s.queue.writeBuffer(y.buffer,64,t.viewMatrix),this.resetPassState();let w=this.#i.begin(A,{colorAttachments:[],depthStencilAttachment:{view:y.view,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"depth-prepass",v,p,"depth-prepass"),O=this.viewport;if(O){let W=Math.max(Math.round(O[2]*v),1),j=Math.max(Math.round(O[3]*p),1),K=Math.min(Math.max(Math.round(O[0]*v),0),v-1),te=Math.min(Math.max(p-Math.round(O[1]*p)-j,0),p-1);w.setViewport(K,te,Math.min(W,v-K),Math.min(j,p-te),0,1)}w.setBindGroup(0,y.group);let G={fog:!1,environment:!1};for(let W of r.opaque)ye(W)&&this.draw(w,W,"scene-depth",G);this.#i.end(w)}let C=e.background,S=i?y=>y:Ve,x=Array.isArray(C)?[S(C[0]),S(C[1]),S(C[2]),1]:[0,0,0,(i||this.#N)&&!C?0:1],b,E,P,k,z,R=y=>!c||!ie(y.material)?!0:(c.push(y),!1);c&&(this.#A={fog:e.fog!==void 0,environment:f!==void 0});let N=r.transparent.some(y=>y.material.transmission>0&&y.material.shading==="standard"&&!(c&&ie(y.material))),I=this.autoClear?"clear":"load";if(i){let y=this.target(i),w=l==="hdr-msaa"?this.#r:void 0;if(b=w?{view:w.colorView,resolveTarget:y.colorView,clearValue:x,loadOp:I,storeOp:"store"}:{view:y.colorView,clearValue:x,loadOp:I,storeOp:"store"},E=w?w.depthView:y.depthView,z=y.color,P=i.width,k=i.height,!E)throw new T("WORLD3D_INPUT_INVALID","the WebGPU backend requires render targets with depth")}else{let y=this.#n.getCurrentTexture(),w=this.canvasAttachments(y),O=y.createView();b=w.color?{view:w.color,resolveTarget:O,clearValue:x,loadOp:I,storeOp:"store"}:{view:O,clearValue:x,loadOp:I,storeOp:"store"},E=w.depth,z=y,P=y.width,k=y.height}this.resetPassState();let q=i&&i===this.#s?.mask?"outline-mask":"color",X=i?.depthTexture||N?"store":"discard",V=this.#i.begin(A,{colorAttachments:[b],depthStencilAttachment:{view:E,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:X}},q,P,k,q),F=this.viewport,Z=()=>{if(!F)return;let y=Math.max(Math.round(F[2]*P),1),w=Math.max(Math.round(F[3]*k),1),O=Math.min(Math.max(Math.round(F[0]*P),0),P-1),G=Math.min(Math.max(k-Math.round(F[1]*k)-w,0),k-1),W=Math.min(y,P-O),j=Math.min(w,k-G);V.setViewport(O,G,W,j,0,1),V.setScissorRect(O,G,W,j)};Z();let Fe={fog:e.fog!==void 0,environment:f!==void 0};V.setBindGroup(0,this.#W);for(let y of r.opaque)R(y)&&this.draw(V,y,l,Fe);if(C instanceof We&&!C.isDisposed&&(this.drawSkybox(V,C,e.backgroundIntensity,t,l),this.resetPassState(),V.setBindGroup(0,this.#W)),N){this.#i.end(V);let y=this.colorFormat(l),w=this.#H.get(l);if(!w||w.texture.width!==P||w.texture.height!==k||w.texture.format!==y){this.#e.destroy(w?.texture);let O=this.#e.texture(s,"targets",{size:[P,k],format:y,usage:L.TEXTURE_BINDING|L.COPY_DST});this.#H.set(l,w={texture:O,view:O.createView(),group:void 0,key:""})}(!w.group||w.key!==D)&&(w.group=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:u},{binding:2,resource:this.#ge},{binding:3,resource:f?.view??this.#me},{binding:4,resource:f?.sampler??this.#G},{binding:5,resource:w.view},{binding:6,resource:this.#ve},{binding:7,resource:g},{binding:8,resource:{buffer:this.#g}}]}),w.key=D),A.copyTextureToTexture({texture:z},{texture:w.texture},[P,k]),V=this.#i.begin(A,{colorAttachments:[{...b,loadOp:"load"}],depthStencilAttachment:{view:E,depthLoadOp:"load",depthStoreOp:i?.depthTexture?"store":"discard"}},"color",P,k,"transmission"),Z(),this.resetPassState(),V.setBindGroup(0,w.group),this.#fe=!0}for(let y of r.transparent)R(y)&&this.draw(V,y,l,Fe);return this.#fe=!1,this.#i.end(V),this.#k>0&&s.queue.writeBuffer(this.#L,0,this.#K,0,this.#k*256),s.queue.submit([A.finish()]),this.#i.submitted(A),this.#Z=void 0,this.prune(r.frame),o.programs=this.#v.size,o.geometries=this.#M.size,o.textures=this.#S.size,o.shadowMaps=d.length,!0}renderPost(e,t,i){if(i?.isDisposed)throw new T("WORLD3D_DISPOSED","render target");let n=i?void 0:this.#n.getCurrentTexture(),s=i?i.width:n.width,r=i?i.height:n.height,o=this.#s??=this.#e.prepare(()=>new ue(this.device,this.#e,this.#i));o.scene.setSize(Math.max(s,1),Math.max(r,1));let l=this.postProcess.msaa?this.multisample(o.scene.width,o.scene.height):void 0;l||this.releaseMultisample(),this.info.postSamples=l?.samples??1;let c;if(et(this.postProcess)){o.mask.setSize(Math.max(s,1),Math.max(r,1));let v={layerMask:t.layerMask,override:e.overrideMaterial,background:e.background,shadows:this.shadowsEnabled,planes:e.clippingPlanes};t.layerMask=this.postProcess.outlineLayers,e.overrideMaterial=o.maskMaterial,e.background=[0,0,0],this.shadowsEnabled=!1,this.#t=!0;let p={...this.info};try{this.render(e,t,o.mask)&&(c=this.target(o.mask).colorView)}finally{this.#t=!1,t.layerMask=v.layerMask,e.overrideMaterial=v.override,e.background=v.background,this.shadowsEnabled=v.shadows,Object.assign(this.info,p)}}let h=this.#h;h.length=0,this.#o=h,this.#t=!0,this.#c=l!==void 0;try{if(!this.render(e,t,o.scene))return h.length=0,!1}finally{this.#o=void 0,this.#t=!1,this.#c=!1}let u=this.device.createCommandEncoder();l&&this.resolveDepth(u,l.depthView,this.target(o.scene).depthView,s,r);let d=i?this.target(i).colorView:n.createView(),f=i?i.format==="rgba16f"?Q:Oe:this.#d,m=this.target(o.scene);this.info.drawCalls+=o.run(u,m.colorView,m.depthView,c,Ze(t),s,r,d,f,i!==void 0,st(this.postProcess,l?.samples??1,this.#j),i?.format==="rgba16f"?"none":this.toneMapping);try{h.length>0&&this.drawAfterPost(u,h,d,m.depthView,i)}finally{h.length=0}return this.device.queue.submit([u.finish()]),this.#i.submitted(u),!0}drawAfterPost(e,t,i,n,s){let r=s?s.format==="rgba16f"?"hdr":"target":"canvas-single";this.#Z=s,this.#C++,this.#k=0,this.resetPassState();let o=this.#i.begin(e,{colorAttachments:[{view:i,loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:n,depthLoadOp:"load",depthStoreOp:"discard"}},"color",s?.width??this.canvas.width,s?.height??this.canvas.height,"after-post"),l=this.viewport;if(l){let c=s?s.width:this.#n.getCurrentTexture().width,h=s?s.height:this.#n.getCurrentTexture().height,u=Math.max(Math.round(l[2]*c),1),d=Math.max(Math.round(l[3]*h),1),f=Math.min(Math.max(Math.round(l[0]*c),0),c-1),m=Math.min(Math.max(h-Math.round(l[1]*h)-d,0),h-1),v=Math.min(u,c-f),p=Math.min(d,h-m);o.setViewport(f,m,v,p,0,1),o.setScissorRect(f,m,v,p)}o.setBindGroup(0,this.#W);try{for(let c of t)this.draw(o,c,r,this.#A)}finally{this.#i.end(o),this.#Z=void 0}this.#k>0&&this.device.queue.writeBuffer(this.#L,0,this.#K,0,this.#k*256)}prune(e){if(e%Re===0){for(let[t,i]of this.#R)e-i.lastFrame<Re||(this.#e.destroy(i.gpu?.buffer),this.#R.delete(t));for(let[t,i]of this.#I)e-i.lastFrame<Re||(this.#e.destroy(i.buffer),this.#I.delete(t))}}async readRenderTargetPixels(e){if(e.format==="rgba16f")throw new T("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");if(this.#T)throw new T("WORLD3D_DISPOSED","renderer");if(this.#b)throw new T("WORLD3D_CONTEXT_LOST","readback");let t=this.device,i=this.target(e),n=e.width,s=e.height,r=Math.ceil(n*4/256)*256,o=this.#e.buffer(t,"readback",{size:r*s,usage:_.COPY_DST|_.MAP_READ});try{let l=t.createCommandEncoder();l.copyTextureToBuffer({texture:i.color},{buffer:o,bytesPerRow:r,rowsPerImage:s},[n,s]),t.queue.submit([l.finish()]),await o.mapAsync(ri);let c=new Uint8Array(o.getMappedRange()),h=new Uint8Array(n*s*4);for(let u=0;u<s;u++)h.set(c.subarray(u*r,u*r+n*4),u*n*4);return o.unmap(),h}catch(l){throw new T("WORLD3D_RESOURCE_FAILED","render target readback",l)}finally{this.#e.destroy(o)}}dispose(){if(!this.#T){this.#T=!0,this.cancelCompilation(),this.#de=new WeakMap,this.resetPassState(),this.#Re(),this.#i.reset(!1),this.#u.clear(),this.#s?.dispose(),this.#s=void 0,this.releaseMultisample(),this.#w=void 0;for(let e of[...this.#M.keys()])this.#M.get(e).unsubscribe(),this.releaseGeometry(e);for(let e of this.#S.values())e.unsubscribe(),this.#e.destroy(e.texture);for(let e of this.#D.values())e.unsubscribe(),this.#e.destroy(e.color),this.#e.destroy(e.depth);for(let e of this.#z.values())e.unsubscribe(),this.#e.destroy(e.buffer);for(let e of this.#R.values())this.#e.destroy(e.gpu?.buffer);for(let e of this.#I.values())this.#e.destroy(e.buffer);for(let e of this.#F.values())this.#e.destroy(e);this.#F.clear();for(let e of this.#le)this.#e.destroy(e?.buffer);this.#S.clear(),this.#D.clear(),this.#z.clear(),this.#R.clear(),this.#I.clear(),this.#v.clear(),this.#ae.clear(),this.#e.destroy(this.#m),this.#e.destroy(this.#g),this.#e.destroy(this.#L),this.#e.destroy(this.#J),this.#e.destroy(this.#ne),this.#e.destroy(this.#oe),this.#e.destroy(this.#Le),this.#e.destroy(this.#_e),this.#e.destroy(this.#re?.texture),this.#re=void 0;for(let e of this.#H.values())this.#e.destroy(e.texture);this.#H.clear(),this.#e.destroy(this.#Y),this.#e.destroy(this.#B),this.#e.destroy(this.#U),this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=void 0;try{this.#n.unconfigure()}catch{}this.#O&&this.device.destroy()}}};async function Ni(a){let e=a?.canvas;if(!e||typeof e.getContext!="function")throw new T("WORLD3D_INPUT_INVALID","canvas");if(a.device)return new he(a,a.device,!1);let t=await It(a.powerPreference);try{return new he(a,t,!0)}catch(i){throw t.destroy(),i}}export{he as a,Ni as b};
