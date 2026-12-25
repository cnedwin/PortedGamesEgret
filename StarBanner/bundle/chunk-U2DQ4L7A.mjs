// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{Ba as vt,Fa as Te,G as at,Ga as wt,Ia as bt,Ja as yt,Ka as Ae,La as xt,Ma as oe,Na as ke,Oa as Pe,Pa as St,Q as ct,Qa as Mt,Ra as Ee,Sa as Dt,Ta as Tt,Ua as At,V as lt,Va as kt,W as ht,Wa as Pt,Xa as Ce,Ya as Et,Za as Ct,_a as Oe,a as P,aa as we,ba as Y,ca as be,da as ut,ea as dt,f as et,g as tt,ga as ye,gb as Ot,h as it,ha as xe,hb as _t,i as st,ia as Se,ib as Rt,j as rt,ja as pt,jb as Lt,ka as ft,kb as It,la as mt,lb as zt,ma as he,mb as Ft,na as Me,nb as Nt,oa as De,ob as Bt,pb as Vt,ra as gt,s as nt,ta as ne,ua as ue,va as de,xa as pe,ya as H,z as ot}from"./chunk-4YL46NPV.mjs";import{a as v}from"./chunk-2PKRZAXY.mjs";function Re(s){return s.geometry.topology==="triangles"&&s.material.depthWrite&&!s.material.billboard&&!s.material.screenSpace}v(Re,"writesSceneDepth3D");function _e(s){return s.isTransparent||s.transmission>0}v(_e,"transparent");function*jt(s,e,t,i,n,r){let o=[],a=new Map,l=!1,c=!1,u=!1,h=s.overrideMaterial?.isDisposed?void 0:s.overrideMaterial;function d(m,f,T,D,E,k){if(!f.visible||f.isDisposed||k<=0)return;let S=m.geometry,A={mesh:m,geometry:S,material:f,start:E,count:k,depth:0};!D&&_e(f)&&f.softness>0&&(u=!0);let O=r>1&&!m.isInstanced&&!T&&!m.skeleton&&!S.morphTargets.length&&!f.billboard&&!f.screenSpace&&!f.wireframe&&(D?!Array.isArray(m.material):!_e(f))?[S.id,f.id,D,D?!1:m.receiveShadow].join("/"):"";O&&a.set(O,(a.get(O)??0)+1),o.push({item:A,mirrored:T,shadow:D,group:O})}v(d,"add");function*p(m,f,T=!1){if(yield void 0,!m.visible&&!T)return;let D=m.scale,E=f*Math.sign(D[0]*D[1]*D[2]),k=E<0;if(m.kind==="light"){let S=m;S.castShadow&&S.intensity>0&&["directional","spot","point"].includes(S.lightType)&&(l=!0)}else if(m.kind==="mesh"){let S=m,A=S.geometry;if(!A.isDisposed&&A.drawCount&&A.getAttribute("position")){let y=n&&S.castShadow;c||=y;let O=v((C,M,R)=>{let z=S.materialAt(C);z.visible&&(S.layers&e.layerMask&&d(S,h??z,k,!1,M,R),y&&A.topology==="triangles"&&!z.billboard&&d(S,z,k,!0,M,R))},"range");if(Array.isArray(S.material)&&A.groups.length)for(let C of A.groups)O(C.materialIndex,C.start,C.count),yield void 0;else O(0,0,A.drawCount)}}for(let S of m.children)yield*p(S,E,m instanceof vt&&m.levels.some(A=>A.object===S))}v(p,"visit");let g=1;for(let m=s.parent;m;m=m.parent){let f=m.scale;g*=Math.sign(f[0]*f[1]*f[2])}yield*p(s,g);let x=l&&c;for(let{item:m,mirrored:f,shadow:T,group:D}of o){if(T&&!x){yield void 0;continue}let E=m.material,k=i!==void 0&&oe(E),S=T?"depth":k?i:t,A=!T&&!k&&E.transmission>0&&E.shading==="standard",y=!T&&x&&m.mesh.receiveShadow,O=!T&&u&&!_e(E),C=D&&(a.get(D)??0)>=r?2:1;for(let M=0;M<C;M++){let R={item:m,mirrored:f,kind:S,shadows:x,soft:u,grab:A,batch:M===1};yield R,y&&(yield{...R,shadows:!1}),O&&(E.softness>0&&(yield{...R,soft:!1},y&&(yield{...R,soft:!1,shadows:!1})),Re(m)&&(yield{...R,kind:"scene-depth"}))}}}v(jt,"preparationDraws3D");var Le=["internal","geometry","instances","animation","materials","textures","targets","canvas","shadows","post","readback"];function fi({size:s,format:e,mipLevelCount:t=1,sampleCount:i=1}){let[n=1,r=1,o=1]=s,a=e.startsWith("bc")||e.startsWith("etc2-")||e.startsWith("astc-"),l=a?4:1,c=a?e.startsWith("bc1-")||e.startsWith("etc2-rgb8unorm")?8:16:e==="rgba16float"?8:4,u=0;for(let h=0;h<t;h++)u+=Math.ceil(n/l)*Math.ceil(r/l),n=Math.max(1,Math.floor(n/2)),r=Math.max(1,Math.floor(r/2));return u*c*o*i}v(fi,"textureBytes");var fe=class{static{v(this,"WebGPUMemoryTracker3D")}#s;#t={};#r=new WeakMap;#h;#o=0;#u=0;constructor(e){if(e!==void 0&&(!Number.isSafeInteger(e)||e<0))throw new P("WORLD3D_INPUT_INVALID","memoryBudgetBytes");this.#s=e;for(let t of Le)this.#t[t]={bytes:0,count:0}}prepare(e){let t=this.#h,i=[];this.#h=i;try{return e()}catch(n){for(let r of i)try{this.destroy(r)}catch{}throw n}finally{this.#h=t}}buffer(e,t,i){let n=e.createBuffer(i);return this.charge(n,t,i.size),n}texture(e,t,i){let n=e.createTexture(i);return this.charge(n,t,fi(i)),n}charge(e,t,i){if(this.#r.has(e))return;this.#h?.push(e);let n=this.#t[t];this.#r.set(e,{usage:n,bytes:i}),n.bytes+=i,n.count++,this.#o+=i,this.#u=Math.max(this.#u,this.#o)}destroy(e){if(!e)return;e.destroy();let t=this.#r.get(e);t&&(this.#r.delete(e),t.usage.bytes-=t.bytes,t.usage.count--,this.#o-=t.bytes)}forgetDevice(){this.#r=new WeakMap,this.#o=0;for(let e of Le)this.#t[e]={bytes:0,count:0}}snapshot(){let e={};for(let i of Le)e[i]=Object.freeze({...this.#t[i]});let t=this.#s===void 0?0:Math.max(0,this.#o-this.#s);return Object.freeze({budgetBytes:this.#s,usedBytes:this.#o,peakBytes:this.#u,overBudget:t>0,excessBytes:t,byCategory:Object.freeze(e)})}};var mi=4,Ie=32,Wt=Ie*16,gi=512,vi=4,wi=8,$t=1,Q=v(s=>Object.freeze({status:s}),"missing");function Gt(s,e){return!s||!e?Q("unavailable"):e<s?Q("inverted"):e===s?Q("equal"):Object.freeze({status:"ready",milliseconds:Number(e-s)/1e6})}v(Gt,"interval");function ae(s,e){s.span.time=Q(e);for(let{cell:t}of s.samples)t.time=s.span.time}v(ae,"fail");function bi(s,e){let t=0n,i=0n,n;for(let{index:r,cell:o}of s.samples){let a=e[r]??0n,l=e[r+1]??0n;o.time=Gt(a,l),!a||!l?n="unavailable":(a<i||l<a)&&(n??="inverted"),t||(t=a),i=l}s.span.time.status==="pending"&&(s.span.time=n?Q(n):Gt(t,i))}v(bi,"publish");async function yi(s,e){try{if(await s.read.mapAsync($t),s.batch!==e)return;try{e.words=new BigUint64Array(s.read.getMappedRange()).slice(),e.words.length<e.samples.length*2&&(e.words=null)}finally{s.read.unmap()}}catch{e.words=null}}v(yi,"readSlot");function Ut(s,e){delete s.batch,s.queries.destroy(),e.destroy(s.resolve),e.destroy(s.read)}v(Ut,"release");function xi(s,e,t,i){let n=0,r=0;for(let o of s)n+=o.drawCalls,r+=o.triangles;return Object.freeze({drawCalls:n,triangles:r,cpuSubmissionMs:t,reflections:Object.freeze(i),passes:Object.freeze(s),get gpuTime(){return e.time},get gpuCoverage(){let o=0,a=0,l=0;for(let{gpuTime:c}of s)c.status!=="disabled"&&(o++,c.status==="ready"&&a++,c.status==="pending"&&l++);return Object.freeze({total:o,ready:a,pending:l,validRatio:o?a/o:null})}})}v(xi,"summary");var ze=class{static{v(this,"Capture")}slot;span;passes=[];samples=[];encoded=new Map;active=[];reflections={rendered:0,reused:0};view="main";viewIndex=-1;cpuMs=0;count=0;constructor(e,t){this.slot=e,this.span={time:Q(t)}}},me=class{static{v(this,"WebGPUFrameRecorder3D")}memory;#s=[];#t;constructor(e){this.memory=e}get current(){return this.#t}acquire(e){let t=this.#s.find(r=>!r.batch);if(t||this.#s.length>=mi)return t;let i=e.createQuerySet({type:"timestamp",count:Ie*2}),n;try{n=this.memory.buffer(e,"readback",{size:Wt,usage:gi|vi});let r=this.memory.buffer(e,"readback",{size:Wt,usage:wi|$t}),o={queries:i,resolve:n,read:r};return this.#s.push(o),o}catch(r){throw i.destroy(),this.memory.destroy(n),r}}capture(e,t,i,n){if(this.#t)throw new P("WORLD3D_INPUT_INVALID","nested frame measurement");this.poll();let r,o=n?t?"context-lost":"unsupported":"disabled";if(n&&!t&&e.features?.has("timestamp-query"))try{r=this.acquire(e),o=r?"pending":"busy"}catch{o="unavailable"}let a=new ze(r,o);this.#t=a;try{let l=i();if(l&&typeof l.then=="function")throw Promise.resolve(l).catch(()=>{}),new P("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");return r&&this.#s.includes(r)&&(a.encoded.size||a.active.length?(ae(a,"unavailable"),this.discard(r)):a.samples.length?this.resolve(e,r,a):a.span.time=Q("unavailable")),xi(a.passes,a.span,a.cpuMs,a.reflections)}catch(l){throw r&&this.#s.includes(r)&&this.discard(r),l}finally{this.#t=void 0}}discard(e){this.#s.splice(this.#s.indexOf(e),1),Ut(e,this.memory)}resolve(e,t,i){let n={span:i.span,samples:i.samples};t.batch=n;try{let r=e.createCommandEncoder(),o=n.samples.length*2;r.resolveQuerySet(t.queries,0,o,t.resolve,0),r.copyBufferToBuffer(t.resolve,0,t.read,0,o*8),e.queue.submit([r.finish()]),yi(t,n)}catch{ae(n,"unavailable"),this.discard(t)}}poll(){for(let e=this.#s.length-1;e>=0;e--){let t=this.#s[e];if(!t)continue;let i=t.batch;!i||i.words===void 0||(i.words===null?(ae(i,"unavailable"),this.discard(t)):(bi(i,i.words),delete t.batch))}}reset(e){let t=e?"context-lost":"unavailable";this.#t&&ae(this.#t,t);for(let i of this.#s)i.batch&&ae(i.batch,t),Ut(i,this.memory);this.#s.length=0}begin(e,t,i,n,r,o,a){let l=this.#t;if(!l)return e.beginRenderPass(t);let c={time:l.span.time},u={view:l.view,viewIndex:l.viewIndex,kind:i,stage:o,width:n,height:r,...a?{shadowMapSizes:Object.freeze(a)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return c.time}},h=l.count++*2;l.slot&&c.time.status==="pending"&&(h<Ie*2?t.timestampWrites={querySet:l.slot.queries,beginningOfPassWriteIndex:h,endOfPassWriteIndex:h+1}:(l.span.time=Q("overflow"),c.time=l.span.time));let d=l.encoded.get(e);return d||(d=[],l.encoded.set(e,d)),d.push({pass:u,index:h,cell:c}),l.active.push({pass:u,start:performance.now()}),e.beginRenderPass(t)}record(e){let t=this.#t?.active.at(-1)?.pass;t&&(t.drawCalls++,t.triangles+=e)}end(e,t=!1){e.end();let i=this.#t?.active.pop();i&&(t&&(i.pass.drawCalls=i.pass.triangles=1),i.pass.cpuSubmissionMs=performance.now()-i.start,Object.freeze(i.pass))}submitted(e){let t=this.#t;if(!t)return;let i=t.encoded.get(e);if(i){for(let n of i)t.passes.push(n.pass),n.cell.time.status==="pending"&&t.samples.push(n);t.encoded.delete(e)}}};var Si=64,Mi=8,Di=2,qt=16,Fe=4,ee=2,ce="rgba16float",le="rgba8unorm",Ti={down:_t,up:Rt,fxaa:zt,ssao:Ot,dof:Lt},ge=class{static{v(this,"PostChainWebGPU3D")}metrics;scene=new H(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new H(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let e=new at("unlit",{side:"double"});return e.fog=!1,e.toneMapped=!1,e})();#s;#t;#r;#h;#o;#u;#A;#$=new Map;#y=new Map;#a=[];#e=[];#x;#n;#d;#p=0;#B=new Float32Array(kt);#f;#O;#i;#c;#S={inverseProjection:new Float32Array(16)};#V;#m;#g;#k=1;#P=1;constructor(e,t,i){this.metrics=i,this.#t=t,this.#s=e,this.#r=e.createBindGroupLayout({entries:[{binding:0,visibility:ee,buffer:{}},{binding:1,visibility:ee,texture:{}},{binding:2,visibility:ee,sampler:{}},{binding:3,visibility:ee,texture:{}},{binding:4,visibility:ee,texture:{sampleType:"depth"}},{binding:5,visibility:ee,texture:{}},{binding:6,visibility:ee,texture:{}}]}),this.#h=e.createPipelineLayout({bindGroupLayouts:[this.#r]}),this.#o=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#u=this.#t.texture(e,"post",{size:[1,1],format:le,usage:Fe|Di}),e.queue.writeTexture({texture:this.#u},new Uint8Array(4),{},[1,1]),this.#A=this.#u.createView(),this.#i=this.#t.texture(e,"post",{size:[1,1],format:"depth24plus",usage:Fe|qt}),this.#c=this.#i.createView()}surface(e,t,i,n){if(e&&e.width===t&&e.height===i)return e;let r=this.#t.prepare(()=>{let o=this.#t.texture(this.#s,"post",{size:[t,i],format:n,usage:qt|Fe});return{texture:o,view:o.createView(),width:t,height:i}});return this.#t.destroy(e?.texture),r}pipeline(e,t,i){let n=e==="composite"?this.#g:void 0,r=n?"composite|"+n.key:e,o=r+"/"+t+(i?"/add":""),a=this.#y.get(o);if(a)return a;let l=this.#$.get(r);l||this.#$.set(r,l=this.#s.createShaderModule({code:e==="composite"?It(n?.wgsl):Ti[e],label:"post/"+r}));let c={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};return a=this.#s.createRenderPipeline({label:"post/"+o,layout:this.#h,vertex:{module:l,entryPoint:"vertexMain"},fragment:{module:l,entryPoint:"fragmentMain",targets:[{format:t,...i?{blend:c}:{}}]},primitive:{topology:"triangle-list"}}),this.#y.set(o,a),a}pass(e,t,i,n,r,o,a,l,c,u=this.#k,h=this.#P){let d=this.#s,p=this.#e[this.#p];p||(p=this.#e[this.#p]={buffer:this.#t.buffer(d,"post",{size:this.#B.byteLength,usage:Si|Mi}),group:void 0,source:void 0,bloom:void 0,depth:void 0,ao:void 0,mask:void 0}),this.#p++;let g=this.#B,x=this.#V??this.#c,m=this.#m??this.#A,f=this.#f??this.#A;Pt(g,a,l,this.#S,this.#m!==void 0,this.#k,this.#P,this.#g,this.#O),d.queue.writeBuffer(p.buffer,0,g);let T=m===r?this.#A:m;(!p.group||p.source!==i||p.bloom!==n||p.depth!==x||p.ao!==T||p.mask!==f)&&(p.group=d.createBindGroup({layout:this.#r,entries:[{binding:0,resource:{buffer:p.buffer}},{binding:1,resource:i},{binding:2,resource:this.#o},{binding:3,resource:n},{binding:4,resource:x},{binding:5,resource:T},{binding:6,resource:f}]}),p.source=i,p.bloom=n,p.depth=x,p.ao=T,p.mask=f);let D=this.metrics.begin(e,{colorAttachments:[{view:r,loadOp:o?"load":"clear",storeOp:"store",clearValue:[0,0,0,0]}]},"postprocess",u,h,c);D.setPipeline(t),D.setBindGroup(0,p.group),D.draw(3),this.metrics.end(D,!0)}run(e,t,i,n,r,o,a,l,c,u,h,d){this.#p=0,this.#S=r,this.#V=i,this.#m=void 0,this.#g=void 0,this.#k=o,this.#P=a,this.#f=n,this.#O=n?h:void 0;let p=this.#A;if(h.ssao&&i&&h.ssaoIntensity>0){let f=this.#n=this.surface(this.#n,o,a,le);this.pass(e,this.pipeline("ssao",le,!1),t,p,f.view,!1,[Math.max(h.ssaoRadius,.001),h.ssaoIntensity,h.ssaoBias,0],[0,0,0,0],"ssao"),this.#m=f.view}if(h.dof&&i&&h.dofRadius>0){let f=this.#d=this.surface(this.#d,o,a,ce);this.pass(e,this.pipeline("dof",ce,!1),t,p,f.view,!1,[h.dofFocus,Math.max(h.dofRange,.001),h.dofRadius,0],[0,0,0,0],"dof"),t=f.view}let g=Ct(h,o,a);if(g>0){let f=this.pipeline("down",ce,!1),T=this.pipeline("up",ce,!0),D=o,E=a,k=t;for(let S=0;S<g;S++){let A=D,y=E;D=Math.max(D>>1,1),E=Math.max(E>>1,1);let O=this.#a[S]=this.surface(this.#a[S],D,E,ce);this.pass(e,f,k,p,O.view,!1,[1/A,1/y,h.bloomThreshold,Math.min(Math.max(h.bloomKnee,0),1)],[S===0?1:0,0,0,0],"bloom-down",D,E),k=O.view}for(let S=g-1;S>0;S--){let A=this.#a[S],y=this.#a[S-1];this.pass(e,T,A.view,p,y.view,!0,[1/A.width,1/A.height,0,0],[0,0,0,0],"bloom-up",y.width,y.height)}}this.#g=i&&h.custom?.wgsl!==void 0?h.custom:void 0;let x=g>0?this.#a[0].view:p,m=new Float32Array(8);if(h.fxaa){let f=this.#x=this.surface(this.#x,o,a,le);Oe(m,h,g,d,!0),this.pass(e,this.pipeline("composite",le,!1),t,x,f.view,!1,[...m.subarray(0,4)],[...m.subarray(4,8)],"composite"),this.pass(e,this.pipeline("fxaa",c,!1),f.view,p,l,!1,[1/o,1/a,u?1:0,0],[0,0,0,0],"fxaa")}else Oe(m,h,g,d,!u),this.pass(e,this.pipeline("composite",c,!1),t,x,l,!1,[...m.subarray(0,4)],[...m.subarray(4,8)],"composite");return this.#p}dispose(){for(let e of this.#a)this.#t.destroy(e.texture);this.#t.destroy(this.#x?.texture),this.#t.destroy(this.#n?.texture),this.#t.destroy(this.#d?.texture),this.#t.destroy(this.#i);for(let e of this.#e)this.#t.destroy(e.buffer);this.#t.destroy(this.#u),this.#a.length=0,this.#e.length=0,this.#x=void 0,this.#n=void 0,this.#d=void 0,this.#y.clear(),this.#$.clear(),this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var Be=8,K=256,Ve=256,Ai=`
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
`,ki=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
}
@group(0) @binding(0) var<uniform> frame: Frame;
`,Pi=`
const PI = 3.141592653589793;
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
var<private> surfacePixel: vec2f = vec2f(0.0);
`,Ei=`
// The surface here in the coordinates of the geometry, and its normal there; hooks may read them.
var<private> objectPosition: vec3f = vec3f(0.0);
var<private> objectNormal: vec3f = vec3f(0.0, 0.0, 1.0);
// How both places change from this pixel to its neighbours: together they tell how the geometry lies in the world.
var<private> objectAcross: vec3f = vec3f(0.0);
var<private> objectDown: vec3f = vec3f(0.0);
var<private> worldAcross: vec3f = vec3f(0.0);
var<private> worldDown: vec3f = vec3f(0.0);
// The slope of a height over the geometry's coordinates, as a vector along the surface in the world: a hook takes it
// from the normal to draw relief. It is as steep on a large model as on a small one.
fn objectSlopeToWorld(slope: vec3f, normal: vec3f) -> vec3f {
    let a = cross(worldDown, normal);
    let b = cross(normal, worldAcross);
    var turn = dot(worldAcross, a);
    let spread = length(cross(objectAcross, objectDown));
    let area = length(cross(worldAcross, worldDown));
    if (area < 1.0e-30 || spread < 1.0e-30) { return vec3f(0.0); }
    // Where a smooth normal leans far from its facet the division would run away, so the lean counts to a quarter.
    turn = select(1.0, -1.0, turn < 0.0) * max(abs(turn), 0.25 * area);
    return (a * dot(slope, objectAcross) + b * dot(slope, objectDown)) / turn * sqrt(area / spread);
}
`,Ht=v(s=>`
    objectPosition = input.objectPosition;
    objectAcross = dpdx(input.objectPosition);
    objectDown = dpdy(input.objectPosition);
    worldAcross = dpdx(input.worldPosition);
    worldDown = dpdy(input.worldPosition);
    objectNormal = ${s.normal?"input.objectNormal":"cross(objectDown, objectAcross) * input.objectNormal.x"};
    objectNormal /= max(length(objectNormal), 1.0e-30);`,"readObjectSpace"),Ci=`
struct Material {
    color: vec4f,
    emissive: vec4f,
    surface: vec4f,      // metallic, roughness, normal scale along u, occlusion strength
    specular: vec4f,     // rgb and shininess
    params: vec4f,       // alpha cutoff, environment scale, clearcoat strength, clearcoat roughness
    uvRow0: vec4f,       // uv' = (dot(uvRow0.xyz, (uv, 1)), dot(uvRow1.xyz, (uv, 1))); uvRow0.w: normal scale along v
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
    normal0: vec4f,                  // w: -1 where tangents that the draw leaves out turn the red of a normal map
    normal1: vec4f,                  // w: the same for its green
    normal2: vec4f,                  // w: below 0 for the other front face; 2 or -2 for lines and points, which have one side
    bind: mat4x4f,
    morph: vec4i,                    // vertex count, channels per target, active count
    morphIndices: array<vec4i, 2>,
    morphWeights: array<vec4f, 2>,
}
@group(2) @binding(0) var<uniform> object: Object;
@group(3) @binding(0) var<storage, read> bones: array<mat4x4f>;
@group(3) @binding(1) var<storage, read> morphData: array<vec4f>;
`;function Xt(s){return!s.billboard&&(s.skinning||s.instancing||s.skinInstancing===!0)}v(Xt,"turnsParts");function Oi(s){let e=["@location(0) position: vec3f","@builtin(vertex_index) vertexIndex: u32"];return s.normal&&e.push("@location(1) normal: vec3f"),s.uv&&e.push("@location(2) uv: vec2f"),s.tangent&&e.push("@location(3) tangent: vec4f"),s.vertexColor&&e.push("@location(4) color: vec4f"),s.uv1&&e.push("@location(7) uv1: vec2f"),(s.skinning||s.skinInstancing)&&e.push("@location(5) joints: vec4u","@location(6) weights: vec4f"),s.skinInstancing&&e.push("@location(13) instanceAnimation: vec4f","@location(14) instanceAnimation2: vec4f","@location(15) instanceLook: vec4f"),s.instancing&&e.push("@location(8) instance0: vec4f","@location(9) instance1: vec4f","@location(10) instance2: vec4f","@location(11) instance3: vec4f"),s.instanceColor&&e.push("@location(12) instanceColor: vec4f"),`
struct VertexInput {
    ${e.join(`,
    `)},
}
struct VertexOutput {
    @builtin(position) clip: vec4f,${s.objectSpace?`
    @location(6) objectPosition: vec3f,
    @location(7) objectNormal: vec3f,`:""}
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
${s.skinInstancing?`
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
${s.instancing&&!s.gpuParticles?Vt.wgsl:""}
${Xt(s)?ct:""}

@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
    var position = input.position;
    var normal = ${s.normal?"input.normal":"vec3f(0.0, 0.0, 1.0)"};
    ${s.morph&&s.skinInstancing?`
    // Baked instances read their morph weights from the last entry of their frames.
    let bakedWeights = bakedBlend(u32(input.instanceAnimation.w) % 2048u - 1u, input.instanceAnimation, input.instanceAnimation2);
    for (var i = 0; i < object.morph.z; i++) {
        position += morphDelta(i, 0, input.vertexIndex) * bakedWeights[i / 4][i % 4];
        ${s.morphNormals&&(!s.depthOnly||s.customVertexWgsl!==void 0)?"normal += morphDelta(i, 1, input.vertexIndex) * bakedWeights[i / 4][i % 4];":""}
    }`:s.morph?`
    for (var i = 0; i < object.morph.z; i++) {
        let targetIndex = object.morphIndices[i / 4][i % 4];
        let weight = object.morphWeights[i / 4][i % 4];
        position += morphDelta(targetIndex, 0, input.vertexIndex) * weight;
        ${s.morphNormals&&(!s.depthOnly||s.customVertexWgsl!==void 0)?"normal += morphDelta(targetIndex, 1, input.vertexIndex) * weight;":""}
    }`:""}
    var model = object.model;
    var normalMatrix = mat3x3f(object.normal0.xyz, object.normal1.xyz, object.normal2.xyz);
    ${s.skinning?`
    let skin = input.weights.x * bones[input.joints.x] + input.weights.y * bones[input.joints.y]
        + input.weights.z * bones[input.joints.z] + input.weights.w * bones[input.joints.w];
    model = skin * object.bind;
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    var spriteTurn = 0.0;
    ${s.gpuParticles?`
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
    ${s.instancing&&!s.gpuParticles?`
    let instance = mat4x4f(input.instance0, input.instance1, input.instance2, input.instance3);
    model = model * instance;
    normalMatrix = egretInstanceNormal(model);`:""}
    ${s.skinInstancing?`
    // Each instance is posed in its own space before its transform places it.
    let first = input.instanceAnimation;
    let second = input.instanceAnimation2;
    model = model * (input.weights.x * bakedJoint(input.joints.x, first, second, input.instanceLook) + input.weights.y * bakedJoint(input.joints.y, first, second, input.instanceLook)
        + input.weights.z * bakedJoint(input.joints.z, first, second, input.instanceLook) + input.weights.w * bakedJoint(input.joints.w, first, second, input.instanceLook));
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    // How the draw sets its front face: by the place of the node, turned once more where every part of the draw mirrors.
    // A part with a matrix of its own is asked which way that turns. A flat one turns neither way: it is drawn, and lit,
    // as the draw is set, as a flat mesh is. No built-in function is called for it: a hook may have one of that name.
    var face = 1.0;
    if (object.normal2.w < 0.0) { face = -1.0; }
    var turn = face;
    ${Xt(s)?`let place = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);
    // Scaled by its longest column, so that the sides of very small and very large parts stay in reach. Those of a part
    // scaled to nothing stay 0: triangles that join it to another part show, and take the normal of that one.
    var reach = egretLongest(place);
    if (reach < 1.0e-36) { reach = 1.0e-36; }
    let sides = egretCofactors(place) * (1.0 / reach);
    let own = egretTurn(place, sides);
    if (own != 0.0) { turn = own; } else { normalMatrix = sides * face; }`:""}
    var world = model * vec4f(position, 1.0);
    ${s.customVertexWgsl!==void 0?`world = vec4f(customVertex(world.xyz, position, normal, ${s.uv?"input.uv":"vec2f(0.0)"}, ${s.vertexColor?"input.color":"vec4f(1.0)"}), world.w);`:""}
    ${s.billboard?`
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
    ${s.screenSpace?`// Positions are already in normalized device coordinates; depth is remapped below.
    clip = vec4f(position.xy, -1.0, 1.0);`:""}
    // Matrices follow OpenGL clip conventions; WebGPU depth spans [0, 1].
    output.clip = vec4f(clip.xy, (clip.z + clip.w) * 0.5, clip.w);
    output.worldPosition = world.xyz;${s.objectSpace?`
    output.objectPosition = input.position;
    output.objectNormal = ${s.normal?"input.normal":`// Without normals the facet gives one from derivatives: which way round depends on whether the model is mirrored.
        vec3f(turn)`};`:""}
    output.normal = normalMatrix * normal;
    let uv = vec3f(${s.uv?"input.uv":"vec2f(0.0)"}, 1.0);
    output.uv = vec2f(dot(material.uvRow0.xyz, uv), dot(material.uvRow1.xyz, uv));
    // Where a part turns the other way than the draw is set for, the handedness is 64 more, which tells the fragment
    // stage: far enough that no sample beside a triangle mistakes one for the other.
    var winding = 0.0;
    if (turn != face) { winding = 64.0; }
    ${s.tangent&&s.billboard?`// The tangent is laid out as the corners are.
    output.tangent = vec4f(normalMatrix * vec3f(c * input.tangent.x - s * input.tangent.y, s * input.tangent.x + c * input.tangent.y, input.tangent.z), select(1.0, -1.0, input.tangent.w < 0.0));`:s.tangent?`// A model matrix that mirrors turns the surface over, and with it the bitangent the fragment stage builds from the
    // normal and the tangent: the handedness is turned too.
    output.tangent = vec4f((model * vec4f(input.tangent.xyz, 0.0)).xyz, select(1.0, -1.0, input.tangent.w < 0.0) * turn + winding);`:"output.tangent = vec4f(1.0, 0.0, 0.0, 1.0 + winding);"}
    output.color = ${s.vertexColor?"input.color":"vec4f(1.0)"};
    output.uv1 = ${s.uv1?"input.uv1":"vec2f(0.0)"};
    ${s.instanceColor?"output.color *= input.instanceColor;":""}
    ${s.gpuParticles?`
    // From the instance's color to the shared end color over the particle's life, fading at both ends.
    output.color = mix(input.instanceColor, material.custom[2], particleAge);
    output.color.a *= smoothstep(0.0, max(material.custom[0].z, 0.0001), particleAge) * (1.0 - smoothstep(1.0 - max(material.custom[0].w, 0.0001), 1.0, particleAge));
    if (!particleAlive) { output.clip = vec4f(2.0, 2.0, 2.0, 1.0); }`:""}
    return output;
}
`}v(Oi,"vertexSource");function q(s,e){return s?"vec2f(0.0, 1.0) + "+e+" * vec2f(1.0, -1.0)":e}v(q,"rows");function _i(s){let e="",t=0;for(let i=0;i<s.length;i++){let n=s.slice(i,i+2);if(n==="/*"||t>0&&n==="*/")t+=n==="/*"?1:-1,e+=" ",i++;else{if(t>0)continue;if(n==="//"){for(;i<s.length&&!/[\n\v\f\r\u0085\u2028\u2029]/.test(s[i]);)i++;e+=`
`}else e+=s[i]}}return e}v(_i,"withoutRemarks");var Ri=/(@[\s\u0085\u200e\u200f]*)?(\p{XID_Continue}+)([\s\u0085\u200e\u200f]*\()?/gu;function Li(s,e){let t=_i([s.customVertexWgsl,s.customWgsl,s.customNormalWgsl].join(`
`)),[,...i]=t.split(/\bfn[\s\u0085\u200e\u200f]+(\p{XID_Continue}+)/u),n=new Map;for(let o=0;o<i.length;o+=2)n.set(i[o],i[o+1]);let r=new Set([e]);for(let o of r)for(let[,a,l,c]of n.get(o)?.matchAll(Ri)??[]){if(l==="mapTexture")return!0;a===void 0&&c!==void 0&&n.has(l)&&r.add(l)}return!1}v(Li,"readsBaseMap");function Ne(s,e){return q(s.map&&s.mapFromTarget&&Li(s,e),"input.uv")}v(Ne,"hookRows");function Ii(s){let e=s.discardFar?"if (!nearSide) { discard; }":s.discardNear?"if (nearSide) { discard; }":void 0,t=s.shading!=="unlit"&&s.shading!=="matcap";if(s.depthOnly)return`
@fragment
fn fragmentMain(input: VertexOutput${e?", @builtin(front_facing) frontFacing: bool":""}) {${s.objectSpace?Ht(s):""}
    ${s.customWgsl!==void 0?"surfacePixel = input.clip.xy;":""}
    var base = material.color * input.color;
    ${s.map?"base *= textureSample(mapTexture, mapSampler, "+q(s.mapFromTarget,"input.uv")+");":""}
    ${e?`let nearSide = frontFacing != (input.tangent.w > 32.0);
    `+e:""}
    ${s.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    ${s.customWgsl!==void 0?`// The hook runs for its discard, given the unlit color; a blended surface keeps the hook's alpha.
    base.a = customFragment(base, input.worldPosition, normalize(input.normal), `+Ne(s,"customFragment")+").a;":""}
    ${s.alphaBlend?"if (base.a < 0.5) { discard; }":""}
}
`;let i=s.shading==="lambert"?"return s.albedo * radiance * nl;":s.shading==="toon"?"return s.albedo * radiance * (ceil(nl * material.specular.w - 0.001) / max(material.specular.w, 1.0));":s.shading==="phong"?`
    let h = normalize(l + s.view);
    let specular = pow(max(dot(s.normal, h), 0.0), max(material.specular.w, 1.0));
    return (s.albedo + material.specular.rgb * specular) * radiance * nl;`:`
    let h = normalize(l + s.view);
    let nv = max(dot(s.normal, s.view), 0.0001);
    let nh = max(dot(s.normal, h), 0.0);
    // Rounding can take this above one, and the power of a negative number is no number.
    let vh = clamp(dot(s.view, h), 0.0, 1.0);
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
    ${t?i:"return vec3f(0.0);"}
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
    surfacePixel = input.clip.xy;${s.objectSpace?Ht(s):""}
    // An instance or a bone that mirrors turns the winding, which is set for a whole draw.
    let nearSide = object.normal2.w * object.normal2.w > 2.0 || frontFacing != (input.tangent.w > 32.0);
    let dpx = dpdx(input.worldPosition);
    let dpy = dpdy(input.worldPosition);
    let duvx = dpdx(input.uv);
    let duvy = dpdy(input.uv);
    var base = material.color * input.color;
    ${s.map&&s.mapFromTarget?`
    let mapColor = textureSample(mapTexture, mapSampler, ${q(!0,"input.uv")});
    // Target pixels carry alpha-weighted RGB. Material shading uses straight color.
    var straightColor = vec3f(0.0);
    if (mapColor.a > 0.0) { straightColor = mapColor.rgb / mapColor.a; }
    base *= vec4f(straightColor, mapColor.a);`:s.map?"base *= textureSample(mapTexture, mapSampler, input.uv);":""}
    ${s.splat?`
    {
        // Ground layers, each weighted by its channel of the weight map.
        var share = textureSample(lightTexture, lightSampler, ${q(s.lightFromTarget,"input.uv")});
        let total = share.r + share.g + share.b + share.a;
        if (total > 0.0001) { share = share / total; } else { share = vec4f(1.0, 0.0, 0.0, 0.0); }
        base = vec4f(base.rgb * (textureSample(mapTexture, mapSampler, ${q(s.mapFromTarget,"input.uv * material.splat.x")}).rgb * share.r + textureSample(emissiveTexture, emissiveSampler, ${q(s.emissiveFromTarget,"input.uv * material.splat.y")}).rgb * share.g
            + textureSample(occlusionTexture, occlusionSampler, ${q(s.occlusionFromTarget,"input.uv * material.splat.z")}).rgb * share.b + textureSample(metallicRoughnessTexture, metallicRoughnessSampler, ${q(s.metallicRoughnessFromTarget,"input.uv * material.splat.w")}).rgb * share.a), base.a);
    }`:""}
    ${s.softDepth?`
    {
        // Fade out over the last stretch before the solid surface behind this pixel.
        let stored = textureLoad(sceneDepthMap, vec2i(input.clip.xy), 0) * 2.0 - 1.0;
        sceneDistance = frame.pointShadow.w / (stored + frame.pointShadow.z);
        if (frame.lightCounts.w > 0.5) { sceneDistance = (frame.pointShadow.w - stored) / frame.pointShadow.z; }
        surfaceDistance = -(frame.view * vec4f(input.worldPosition, 1.0)).z;
        ${s.transmission?"":"base.a *= clamp((sceneDistance - surfaceDistance) / max(material.emissive.w, 0.0001), 0.0, 1.0);"}
    }`:""}
    ${s.normalMap?"let normalSample = textureSample(normalTexture, normalSampler, "+q(s.normalFromTarget,"input.uv")+").xyz;":""}
    ${s.metallicRoughnessMap?"let mrSample = textureSample(metallicRoughnessTexture, metallicRoughnessSampler, "+q(s.metallicRoughnessFromTarget,"input.uv")+");":""}
    ${s.occlusionMap?"let occlusionSample = textureSample(occlusionTexture, occlusionSampler, "+q(s.occlusionFromTarget,s.occlusionUv1?"input.uv1":"input.uv")+").r;":""}
    ${s.lightMap?"let lightSample = textureSample(lightTexture, lightSampler, "+q(s.lightFromTarget,s.lightUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${s.emissiveMap?"let emissiveSample = textureSample(emissiveTexture, emissiveSampler, "+q(s.emissiveFromTarget,s.emissiveUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${s.shading==="matcap"?`
    var matcapNormal = normalize(${s.normal?"input.normal":"cross(dpx, -dpy)"});
    ${s.normal&&s.doubleSided?"if (!nearSide) { matcapNormal = -matcapNormal; }":""}
    let matcapView = normalize((frame.view * vec4f(matcapNormal, 0.0)).xyz);
    let matcapSample = textureSampleLevel(emissiveTexture, emissiveSampler, ${q(s.emissiveFromTarget,"(matcapView.xy * 0.5 + 0.5)")}, 0.0).rgb;`:""}
    ${e?`// Some instances or bones mirror and some do not, so no culling fits them all.
    `+e:""}
    ${s.alphaToCoverage?`
    // The cut is spread over about a pixel, and the multisampled pass covers that share of the pixel's samples.
    let alphaCoverage = clamp((base.a - material.params.x) / max(fwidth(base.a), 0.0001) + 0.5, 0.0, 1.0);
    if (alphaCoverage <= 0.0) { discard; }`:s.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    for (var plane = 0; plane < i32(frame.clipInfo.x); plane++) {
        if (dot(input.worldPosition, frame.clipPlanes[plane].xyz) + frame.clipPlanes[plane].w < 0.0) { discard; }
    }
    var color = base.rgb${s.shading==="matcap"?" * matcapSample":""};
    ${t?`
    var s: Surface;
    ${s.flatShading||!s.normal?"var n = normalize(cross(dpy, dpx));":`var n = normalize(input.normal);
    ${s.doubleSided?"if (!nearSide) { n = -n; }":""}`}
    ${s.normalMap?`
    var mapped = normalSample * 2.0 - 1.0;
    // The sign of the scale along v says which way the map's green points.
    mapped = vec3f(mapped.xy * vec2f(material.surface.z, material.uvRow0.w), mapped.z);
    ${s.tangent?`
    // The frame is built on the side the tangents were made for: the tangent is made perpendicular to the
    // normal of that side, and the bitangent follows the handedness. Seen from behind, the whole mapped normal is turned round.
    let facing = ${s.flatShading||!s.normal||s.doubleSided?"select(-1.0, 1.0, nearSide)":"1.0"};
    let front = n * facing;
    let along = input.tangent.xyz - front * dot(front, input.tangent.xyz);
    let extent = dot(along, along);
    if (extent > 0.0) {
        let handedness = select(input.tangent.w, input.tangent.w - 64.0, input.tangent.w > 32.0);
        let unit = along * inverseSqrt(extent);
        let across = cross(front, unit) * select(1.0, -1.0, handedness < 0.0);
        n = normalize(mat3x3f(unit, across, front) * mapped) * facing;
    // A part without a mapping, joined to others, has tangents of no length.
    } else {`:"{"}
    // Derive a cotangent frame from screen-space derivatives. Framebuffer Y
    // points down in WebGPU, so the Y derivatives are negated first. The frame lies the same way seen from either
    // side, where a bump seen from behind is a dent: there the slopes are turned round, as with tangents. A mesh whose
    // tangents could not be bound says which way they point the green.
    mapped = vec3f(mapped.xy * select(-1.0, 1.0, nearSide) * vec2f(object.normal0.w, object.normal1.w), mapped.z);
    let dp2perp = cross(-dpy, n);
    let dp1perp = cross(n, dpx);
    var t = dp2perp * duvx.x - dp1perp * duvy.x;
    var b = dp2perp * duvx.y - dp1perp * duvy.y;
    // Coordinates that do not change across a face give it no relief. Perspective leaves a few rounding steps in them.
    // Large ones are of a tiled map, which changes: its steps grow with them, and are not mistaken for none.
    let reach = max(dot(t, t), dot(b, b));
    let changes = any(max(abs(duvx), abs(duvy)) > min(abs(input.uv), vec2f(16.0)) * 5.0e-7);
    let invmax = select(0.0, inverseSqrt(reach), changes && reach > 0.0);
    t *= invmax;
    b *= invmax;
    n = normalize(mat3x3f(t, b, n) * mapped);
    }`:""}
    ${s.customNormalWgsl!==void 0?"n = normalize(customNormal(n, input.worldPosition, "+(s.uv?Ne(s,"customNormal"):"vec2f(0.0)")+"));":""}
    s.normal = n;
    s.view = normalize(frame.cameraPosition.xyz - input.worldPosition);
    s.albedo = base.rgb;
    s.metallic = material.surface.x;
    s.roughness = material.surface.y;
    ${s.metallicRoughnessMap?"s.metallic *= mrSample.b; s.roughness *= mrSample.g;":""}
    s.roughness = clamp(s.roughness, 0.045, 1.0);
    s.f0 = mix(vec3f(0.04), s.albedo, s.metallic);
    var occlusion = 1.0;
    ${s.occlusionMap?"occlusion = mix(1.0, occlusionSample, material.surface.w);":""}
    ${s.transmission?`
    // Light that passes through replaces that share of the diffuse reflection.
    // What the surface reflects at this angle does not pass through it.
    var through = material.extra.y * (1.0 - s.metallic) * (1.0 - (0.04 + 0.96 * pow(1.0 - clamp(dot(s.normal, s.view), 0.0, 1.0), 5.0)));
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
    let travelled = ${s.softDepth?"max(sceneDistance - surfaceDistance, 0.0)":"material.extra.w"};
    if (material.attenuation.w > 0.0) { tint *= pow(max(material.attenuation.rgb, vec3f(0.0001)), vec3f(travelled / material.attenuation.w)); }
    s.albedo *= 1.0 - through;
    var clear = 1.0;`:""}
    ${s.reflectionMap?`
    var mirrorClear = 1.0;
    // The mirror camera sees the scene flipped left to right; stored images are top row first.
    let mirrorAt = frame.viewProjection * vec4f(input.worldPosition, 1.0);
    let mirrorNdc = mirrorAt.xy / max(mirrorAt.w, 0.0001);
    let mirrorUv = vec2f(0.5 - mirrorNdc.x * 0.5, 0.5 - mirrorNdc.y * 0.5) + vec2f(s.normal.x, -s.normal.z) * material.sprite.z;
    let mirrored = textureSampleLevel(reflectionTexture, reflectionSampler, clamp(mirrorUv, vec2f(0.002), vec2f(0.998)), 0.0).rgb
        * (s.f0 + (1.0 - s.f0) * pow(1.0 - clamp(dot(s.normal, s.view), 0.0, 1.0), 5.0)) * material.sprite.w;`:""}
    var diffuseAlbedo = s.albedo;
    ${s.shading==="standard"?"diffuseAlbedo *= 1.0 - s.metallic;":""}
    var irradiance = frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, s.normal.y * 0.5 + 0.5);
    ${s.environment?"irradiance += textureSampleLevel(environmentMap, environmentSampler, s.normal, frame.output.y).rgb * frame.output.x * material.params.y;":""}
    ${s.lightMap?"irradiance += lightSample * material.extra.x;":""}
    color = diffuseAlbedo * irradiance * occlusion;
    ${s.shading==="standard"&&!s.reflectionMap?`
    {
        let reflected = reflect(-s.view, s.normal);
        let nv = max(dot(s.normal, s.view), 0.0);
        ${s.environment?"let prefiltered = textureSampleLevel(environmentMap, environmentSampler, reflected, s.roughness * frame.output.y).rgb * frame.output.x * material.params.y;":"let prefiltered = (frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, reflected.y * 0.5 + 0.5)) * material.params.y;"}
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
        ${s.receiveShadow?`if (frame.directionalDirection[i].w >= 0.0) {
            if (f32(i) == frame.cascadeInfo.x) { visible = cascadedShadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
            else { visible = shadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
        }`:""}
        color += shade(s, -frame.directionalDirection[i].xyz, frame.directionalColor[i].rgb) * visible;
    }
    for (var i = 0; i < pointCount; i++) {
        let toLight = frame.pointPosition[i].xyz - input.worldPosition;
        let dist = length(toLight);
        var visible = 1.0;
        ${s.receiveShadow?"if (f32(i) == frame.pointShadow.x) { visible = pointShadowFactor(i32(frame.pointShadow.y), -toLight, input.worldPosition, s.normal); }":""}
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
        ${s.receiveShadow?"if (cone > 0.0 && frame.spotDirection[i].w >= 0.0) { visible = shadowFactor(i32(frame.spotDirection[i].w), input.worldPosition, s.normal); }":""}
        color += shade(s, l, frame.spotColor[i].rgb * rangeFalloff(dist, frame.spotPosition[i].w) * cone) * visible;
    }`:""}
    ${s.shading==="matcap"?"":`
    var emissive = material.emissive.rgb;
    ${s.emissiveMap?"emissive *= emissiveSample;":""}
    color += emissive;`}
    ${s.customWgsl!==void 0?`
    let customized = customFragment(vec4f(color, base.a), input.worldPosition, normalize(input.normal), ${Ne(s,"customFragment")});
    color = customized.rgb;
    base.a = customized.a;
    ${s.transmission?`// On a see-through material the hook's alpha is how much still passes: 0 covers what lies behind.
    through *= clamp(customized.a, 0.0, 1.0);`:""}`:""}
    ${s.fog?`
    if (frame.fogParams.x > 0.5) {
        let dist = length(frame.cameraPosition.xyz - input.worldPosition);
        var fog = smoothstep(frame.fogParams.y, frame.fogParams.z, dist);
        if (frame.fogParams.x > 1.5) { fog = 1.0 - exp(-frame.fogParams.y * frame.fogParams.y * dist * dist); }
        color = mix(color, frame.fogColor.rgb, clamp(fog, 0.0, 1.0));
        ${s.transmission?"clear = 1.0 - clamp(fog, 0.0, 1.0);":""}
        ${s.reflectionMap?"mirrorClear = 1.0 - clamp(fog, 0.0, 1.0);":""}
    }`:""}
    ${s.toneMapped?"color = toneMap(color);":""}
    ${s.transmission?`
    // The stored scene is display-ready, so it joins after tone mapping; the canvas holds it sRGB-encoded.
    ${s.linearOutput?"":"passed = mix(passed / 12.92, pow((passed + 0.055) / 1.055, vec3f(2.4)), step(vec3f(0.04045), passed));"}
    color += passed * tint * through * clear;`:""}
    ${s.reflectionMap?"color += mirrored * mirrorClear;":""}
    ${s.linearOutput?"color = max(color, vec3f(0.0));":"color = encodeSrgb(color);"}
    ${s.premultipliedAlpha?"color *= base.a;":""}
    return vec4f(color, ${s.alphaBlend?"base.a":s.alphaToCoverage?"alphaCoverage":"1.0"});
}
`}v(Ii,"fragmentSource");function Yt(s){return(s.depthOnly?ki+(s.customWgsl!==void 0?Pi:""):Ai)+Ci+(s.objectSpace?Ei:"")+(s.customVertexWgsl??"")+`
`+Oi(s)+(s.customWgsl??"")+`
`+(s.customNormalWgsl??"")+`
`+Ii(s)}v(Yt,"buildMaterialWgsl3D");function Kt(s){let e=s.shading;for(let t of Object.keys(s).sort())t!=="shading"&&s[t]===!0&&(e+=" "+t);return s.customKey!==void 0&&(e+=" custom:"+s.customKey),e}v(Kt,"shaderFeatureKey3D");var Jt=`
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
`,Qt=`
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
`,Zt=`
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
`;var ei=[["normal",1,3],["uv",2,2],["tangent",3,4],["color",4,4],["uv1",7,2]],je={2:"float32x2",3:"float32x3",4:"float32x4"};function ti(s,e){return{slots:s,words:e,key:s.map(t=>t.name+t.components+"@"+t.offset).join(",")+"/"+e}}v(ti,"streamLayout");function We(s){let e=0;for(let[t,i]of ei)s.getAttribute(t)?.dynamic&&(e|=1<<i);return e}v(We,"surfaceHints3D");function Ge(s,e,t){let i=ei.filter(([o])=>s.getAttribute(o)),n=[],r=v(o=>{let a=[],l=0;for(let[c,u,h]of o){let d=c==="color"&&s.getAttribute(c).itemSize===3?3:h;a.push({name:c,location:u,offset:l,components:d,integer:!1}),l+=d}n.push(ti(a,l))},"group");for(;i.length>1&&n.length+1<e;){let o=i.findIndex(([,a])=>(t&1<<a)!==0);if(o<0&&(o=i.findIndex(([a])=>a==="color")),o<0&&(o=i.findIndex(([a])=>a==="normal")),o<0)break;r(i.splice(o,1))}return i.length&&r(i),n}v(Ge,"surfaceLayouts3D");var zi=ti([{name:"joints",location:5,offset:0,components:4,integer:!0},{name:"weights",location:6,offset:4,components:4,integer:!1}],8);function Ue(s){return s.getAttribute("joints")&&s.getAttribute("weights")?zi:void 0}v(Ue,"skinLayout3D");var ii=new Map;for(let s of[0,3,4])for(let e of[!1,!0]){let t=s+(e?"a":""),i=s===0?void 0:{offset:16,components:s};ii.set(t,{words:16+(i?4:0)+(e?12:0),color:i,animation:e?16+(i?4:0):void 0,key:t})}function $e(s,e){return ii.get(s+(e?"a":""))}v($e,"instanceLayout3D");function si(s,e,t,i){let n=["position"],r=[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}],o=["position (position)"],a=1,l={normal:s.normal,uv:s.uv,tangent:s.tangent,color:s.vertexColor,uv1:s.uv1};for(let u=0;u<e.length;u++){let h=e[u],d=h.slots.filter(p=>l[p.name]===!0);d.length&&(n.push(u),r.push({arrayStride:h.words*4,attributes:d.map(p=>({shaderLocation:p.location,offset:p.offset*4,format:je[p.components]}))}),a+=d.length,o.push("surface ("+d.map(p=>p.name).join(", ")+")"))}if(t&&(s.skinning||s.skinInstancing===!0)&&(n.push("skin"),r.push({arrayStride:t.words*4,attributes:t.slots.map(u=>({shaderLocation:u.location,offset:u.offset*4,format:u.integer?"uint32x4":je[u.components]}))}),a+=t.slots.length,o.push("skin ("+t.slots.map(u=>u.name).join(", ")+")")),i&&s.instancing){let u=[0,1,2,3].map(d=>({shaderLocation:8+d,offset:d*16,format:"float32x4"})),h=["matrix"];if(s.instanceColor&&i.color&&(u.push({shaderLocation:12,offset:i.color.offset*4,format:je[i.color.components]}),h.push("color")),s.skinInstancing===!0&&i.animation!==void 0){for(let d=0;d<3;d++)u.push({shaderLocation:13+d,offset:(i.animation+d*4)*4,format:"float32x4"});h.push("animation")}n.push("instance"),r.push({arrayStride:i.words*4,stepMode:"instance",attributes:u}),a+=u.length,o.push("instance ("+h.join(", ")+")")}let c=r.map(u=>u.arrayStride+(u.stepMode==="instance"?"i":"")+":"+[...u.attributes].map(h=>h.shaderLocation+"@"+h.offset+h.format).join(",")).join("|");return{streams:n,buffers:r,attributes:a,description:o.join(", "),key:c}}v(si,"vertexInputs3D");function ri(s,e,t,i,n,r){let o=t,a=0;if(n===2)for(let l=0;l<r;l++,o+=e,a+=2)s[o]=i[a],s[o+1]=i[a+1];else if(n===3)for(let l=0;l<r;l++,o+=e,a+=3)s[o]=i[a],s[o+1]=i[a+1],s[o+2]=i[a+2];else if(n===4)for(let l=0;l<r;l++,o+=e,a+=4)s[o]=i[a],s[o+1]=i[a+1],s[o+2]=i[a+2],s[o+3]=i[a+3];else for(let l=0;l<r;l++,o+=e,a+=n)for(let c=0;c<n;c++)s[o+c]=i[a+c]}v(ri,"copyWords");var Fi=v(s=>s instanceof Uint32Array?s:new Uint32Array(s.buffer,s.byteOffset,s.length),"wordsOf");function ni(s,e,t,i,n,r){let o=n.data,a=n.itemSize,l=i.components,c=i.integer?e:s,u=Math.min(r,Math.floor(o.length/a)),h=Math.min(a,l);if(h===a&&(i.integer?o instanceof Uint32Array:o instanceof Float32Array))ri(e,t,i.offset,Fi(o),a,u);else{let d=i.integer||!n.normalized||o instanceof Float32Array?0:o instanceof Int8Array?127:o instanceof Int16Array?32767:o instanceof Uint8Array?255:o instanceof Uint16Array?65535:4294967295,p=o instanceof Int8Array||o instanceof Int16Array;for(let g=0,x=i.offset,m=0;g<u;g++,x+=t,m+=a)for(let f=0;f<h;f++)c[x+f]=d===0?o[m+f]:p?Math.max(o[m+f]/d,-1):o[m+f]/d}if(h<l)for(let d=0,p=i.offset;d<u;d++,p+=t)for(let g=h;g<l;g++)c[p+g]=g===3?1:0;for(let d=u,p=i.offset+u*t;d<r;d++,p+=t)for(let g=0;g<l;g++)c[p+g]=g===3?1:0}v(ni,"packStreamSlot3D");function qe(s,e,t,i,n,r,o){o<=r||ri(s,e,r*e+t,new Uint32Array(i.buffer,i.byteOffset+r*n*4,(o-r)*n),n,o-r)}v(qe,"packInstanceStream3D");function oi(s,e){let t=e.data;if(s==="joints")return t instanceof Uint32Array?t:Uint32Array.from(t);if(t instanceof Float32Array)return t;let i=new Float32Array(t.length);if(!e.normalized)return i.set(t),i;let n=t instanceof Int8Array||t instanceof Int16Array,r=n?t instanceof Int8Array?127:32767:t instanceof Uint8Array?255:t instanceof Uint16Array?65535:4294967295;for(let o=0;o<t.length;o++)i[o]=n?Math.max(t[o]/r,-1):t[o]/r;return i}v(oi,"convertVertexAttribute3D");function ai(s,e,t){let i=new Float32Array(s.length*e*t*4);return s.forEach((n,r)=>{[n.position,n.normal].slice(0,e).forEach((o,a)=>{if(!o)return;let l=(r*e+a)*t*4;for(let c=0;c<t;c++)i[l+c*4]=o[c*3],i[l+c*4+1]=o[c*3+1],i[l+c*4+2]=o[c*3+2]})}),i}v(ai,"packMorphStorage3D");function ci(s,e,t,i,n){let r=s.morphWeights,o=n+48,a=n+56,l=0;for(let c=0;c<r.length;c++){let u=r[c];if(u===0)continue;if(l<Be){i[o+l]=c,t[a+l]=u,l++;continue}let h=0;for(let d=1;d<l;d++)Math.abs(t[a+d])<Math.abs(t[a+h])&&(h=d);Math.abs(u)>Math.abs(t[a+h])&&(i[o+h]=c,t[a+h]=u)}s instanceof Y&&!s.skeleton&&(l=Math.min(Be,s.animations.morphCount,s.geometry.morphTargets.length)),i[n+44]=e.morph.vertexCount,i[n+45]=e.morph.channels,i[n+46]=l,i[n+47]=0}v(ci,"writeObjectMorph3D");function li(s,e){return s.topology==="line-strip"?e.index?.format:void 0}v(li,"stripIndexFormat");function Ni(s){let e=Ue(s),t=s.morphTargets;return{skin:e&&{layout:e},morph:t.length?{channels:t.some(i=>i.normal)?2:1}:void 0,index:s.index?{format:s.index.data instanceof Uint32Array?"uint32":"uint16"}:void 0}}v(Ni,"preparationInputs");var hi={slots:[{name:"position",location:0,offset:0,components:3,integer:!1}],words:3,key:"position"},V=Object.freeze({VERTEX:1,FRAGMENT:2}),I=Object.freeze({MAP_READ:1,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),L=Object.freeze({COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:16}),Bi=1,He="rgba8unorm-srgb",te="rgba16float",Xe="depth32float",se="depth24plus",Vi=new Set(["rgba16float","rgba8unorm","rgba8unorm-srgb","bgra8unorm","bgra8unorm-srgb"]),Ye=v(s=>Vi.has(s)?4:1,"multisampleCount3D"),ji=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Ke=600;function Je(s){let e=s;return[Math.max(1,e.videoWidth??e.naturalWidth??e.width??1),Math.max(1,e.videoHeight??e.naturalHeight??e.height??1)]}v(Je,"hostSize");function Wi(s,e){return s.lost.then(t=>{let i=e;e=void 0,i?.(t)}),()=>{e=void 0}}v(Wi,"observeDeviceLoss");async function di(s){if(typeof navigator>"u"||!navigator.gpu)throw new P("WORLD3D_CONTEXT_UNAVAILABLE","webgpu");let e=await navigator.gpu.requestAdapter({powerPreference:s??"high-performance"});if(!e)throw new P("WORLD3D_CONTEXT_UNAVAILABLE","webgpu adapter");let t=["texture-compression-bc","texture-compression-etc2","texture-compression-astc","timestamp-query"].filter(i=>e.features.has(i));try{return await e.requestDevice({requiredFeatures:t})}catch(i){throw new P("WORLD3D_CONTEXT_UNAVAILABLE","webgpu device",i)}}v(di,"requestDevice3D");function Gi(s){return!s.skinning&&!s.billboard}v(Gi,"turnsWinding");function pi(s){let e=s.splat;return e?[e.layers[0],s.normalMap,e.layers[3]??e.layers[0],e.layers[2]??e.layers[0],e.layers[1]??e.layers[0],e.weights,s.reflectionMap]:[s.map,s.normalMap,s.metallicRoughnessMap,s.occlusionMap,s.emissiveMap,s.lightMap,s.reflectionMap]}v(pi,"materialSlots3D");function ui(s){if(!s.splat)return(s.map?.source instanceof H?1:0)|(s.normalMap?.source instanceof H?2:0)|(s.metallicRoughnessMap?.source instanceof H?4:0)|(s.occlusionMap?.source instanceof H?8:0)|(s.emissiveMap?.source instanceof H?16:0)|(s.lightMap?.source instanceof H?32:0);let e=0;return pi(s).forEach((t,i)=>{i<6&&t?.source instanceof H&&(e|=1<<i)}),e}v(ui,"targetSlots3D");function Ui(s,e){let t=s.splat===!0;return{...e&1&&(s.map||t)?{mapFromTarget:!0}:{},...e&2&&s.normalMap?{normalFromTarget:!0}:{},...e&4&&(s.metallicRoughnessMap||t)?{metallicRoughnessFromTarget:!0}:{},...e&8&&(s.occlusionMap||t)?{occlusionFromTarget:!0}:{},...e&16&&(s.emissiveMap||t||s.shading==="matcap"&&!s.depthOnly)?{emissiveFromTarget:!0}:{},...e&32&&(s.lightMap||t)?{lightFromTarget:!0}:{}}}v(Ui,"readsTargets3D");function $i(s){let{customWgsl:e,depthHook:t,customKey:i,...n}=s;return i!==void 0&&(s.customVertexWgsl!==void 0||s.customNormalWgsl!==void 0)?{...n,customKey:i}:n}v($i,"withoutDepthHook3D");function Qe(s){return s.name?'mesh "'+s.name+'"':"mesh #"+s.id}v(Qe,"meshName3D");var ve=class{static{v(this,"WebGPURenderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=Ce();viewport;autoClear=!0;#s;#t=!1;#r;#h=!1;#o;#u=[];#A={fog:!1,environment:!1};#$=Ce();#y;#a="none";info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#e;#x;#n;#d;#p;#B;#f;#O;#i;#c=new bt;#S=new Float32Array(ke);#V=new Float32Array(Ee.width*Ee.rows*4);#m;#g;#k;#P;#ie;#se;#re;#Oe;#_e;#Re;#Le;#me;#ge;#ne;#Ie;#j;#ve;#we;#oe;#ae;#ze;#q;#Fe;#_;#be;#ce=new Map;#v=new Map;#R=new Map;#M=new Map;#H=new Map;#Ne=new WeakMap;#$e=0;#L=new Map;#w=new Map;#W=new Bt(this,(e,t)=>this.prepareChain(e,t),e=>this.releaseTexture(e));#D=new Map;#I=new Map;#z=new Map;#F=new Map;#l;#ye=!1;#Be=0;#xe=new WeakMap;#Se=new Map;#Me=new Map;#Ve=new Map;#le=[];#De=!1;#X;#Te;#G;#Y=new Map;#Ae="";#K=256;#J=new ArrayBuffer(256*K);#je=new Float32Array(this.#J);#We=new Int32Array(this.#J);#E=0;#N;#U;#he="";#Q;#Z;#ue;#ee;#C=0;#ke=0;#b=!1;#Ge;#T=!1;#Ue=new Float32Array(16);#qe=new Float32Array(9);#He=new Float32Array(Ve/4);constructor(e,t,i){this.#e=new fe(e.memoryBudgetBytes),this.info.textureResidency=this.#W.info,this.#i=new me(this.#e);let n=e.canvas,r=n.getContext("webgpu");if(!r)throw new P("WORLD3D_CONTEXT_UNAVAILABLE","webgpu canvas context");this.canvas=n,this.#x=e,this.#f=t,this.#O=i,this.#n=r,this.#d=navigator.gpu.getPreferredCanvasFormat(),this.#B=e.alpha??!1,this.#p=e.antialias??!0?4:1,this.toneMapping=e.toneMapping??"aces",this.exposure=e.exposure??1,this.shadowsEnabled=e.shadows??!0,this.#e.prepare(()=>this.build(t))}get memory(){return this.#e.snapshot()}get device(){return this.#f}build(e){let t=this.#n,i=e.limits.maxTextureDimension2D;this.#q=Math.min(this.#x.shadowAtlasSize??2048,i),this.#Fe=Math.min(gt.maxEdge,i),t.configure({device:e,format:this.#d,alphaMode:this.#B?"premultiplied":"opaque",usage:L.RENDER_ATTACHMENT|L.COPY_SRC});let n=[];for(let l=0;l<7;l++)n.push({binding:1+l*2,visibility:V.FRAGMENT,texture:{}}),n.push({binding:2+l*2,visibility:V.FRAGMENT,sampler:{}});let r=V.VERTEX|V.FRAGMENT;this.#k=e.createBindGroupLayout({entries:[{binding:0,visibility:r,buffer:{}},{binding:1,visibility:V.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:V.FRAGMENT,sampler:{type:"comparison"}},{binding:3,visibility:V.FRAGMENT,texture:{viewDimension:"cube"}},{binding:4,visibility:V.FRAGMENT,sampler:{}},{binding:5,visibility:V.FRAGMENT,texture:{}},{binding:6,visibility:V.FRAGMENT,sampler:{}},{binding:7,visibility:V.FRAGMENT,texture:{sampleType:"depth"}},{binding:8,visibility:V.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.#P=e.createBindGroupLayout({entries:[{binding:0,visibility:r,buffer:{}}]}),this.#ie=e.createBindGroupLayout({entries:[{binding:0,visibility:r,buffer:{}},...n]}),this.#se=e.createBindGroupLayout({entries:[{binding:0,visibility:r,buffer:{hasDynamicOffset:!0,minBindingSize:K}}]}),this.#re=e.createBindGroupLayout({entries:[{binding:0,visibility:V.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:V.VERTEX,buffer:{type:"read-only-storage"}}]}),this.#Oe=e.createPipelineLayout({bindGroupLayouts:[this.#k,this.#ie,this.#se,this.#re]}),this.#_e=e.createPipelineLayout({bindGroupLayouts:[this.#P,this.#ie,this.#se,this.#re]}),this.#m=this.#e.buffer(e,"internal",{size:ke*4,usage:I.UNIFORM|I.COPY_DST}),this.#g=this.#e.buffer(e,"internal",{size:this.#V.byteLength,usage:I.STORAGE|I.COPY_DST}),this.#_=this.createObjectBuffer(this.#K),this.#be=this.createObjectGroup(this.#_);let o=this.#Re=this.#e.texture(e,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});e.queue.writeTexture({texture:o},new Uint8Array([255,255,255,255]),{},[1,1]),this.#me=o.createView();let a=this.#Le=this.#e.texture(e,"internal",{size:[1,1,6],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});for(let l=0;l<6;l++)e.queue.writeTexture({texture:a,origin:[0,0,l]},new Uint8Array([255,255,255,255]),{},[1,1]);this.#ge=a.createView({dimension:"cube"}),this.#ne=void 0,this.#j=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.#ve=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear"}),this.#we=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#oe=this.#e.buffer(e,"internal",{size:64,usage:I.STORAGE}),this.#ae=this.#e.buffer(e,"internal",{size:16,usage:I.STORAGE}),this.#ze=this.createSkinGroup(this.#oe,this.#ae),this.#Ie=Wi(e,l=>{this.#b=!0,this.forgetDevice(),this.#x.onDeviceLost?.(l.message)})}forgetDevice(){this.#i.reset(!0),this.#W.clear(!0),this.#e.forgetDevice();for(let e of this.#M.values())e.unsubscribe();for(let e of this.#w.values())e.unsubscribe();for(let[e,t]of this.#D)Te(e),t.unsubscribe();for(let e of this.#I.values())e.unsubscribe();this.#M.clear(),this.#H.clear(),this.#w.clear(),this.#D.clear(),this.#I.clear(),this.#L.clear(),this.#z.clear(),this.#F.clear(),this.#ce.clear(),this.#v.clear(),this.cancelCompilation(),this.#Se.clear(),this.#Me.clear(),this.#Y.clear(),this.#le.length=0,this.#xe=new WeakMap,this.#pe=new WeakMap,this.#s=void 0,this.#r=void 0,this.#y=void 0,this.#l=void 0,this.#X=this.#Te=void 0,this.#G=void 0,this.#Ae="",this.#N=this.#U=void 0,this.#he="",this.#Q=void 0,this.#Z=void 0,this.#ue=void 0,this.resetPassState()}get isDeviceLost(){return this.#b}restoreDevice(e){return this.#T?Promise.reject(new P("WORLD3D_DISPOSED","renderer")):this.#b?e!==void 0&&(typeof e!="object"||e===null)?Promise.reject(new P("WORLD3D_INPUT_INVALID","device")):this.#Ge??=this.restore(e).finally(()=>{this.#Ge=void 0}):Promise.reject(new P("WORLD3D_INPUT_INVALID","the device is not lost"))}async restore(e){let t=e??await di(this.#x.powerPreference);if(this.#T)throw e||t.destroy(),new P("WORLD3D_DISPOSED","renderer");this.#O&&this.#f.destroy(),this.#f=t,this.#O=e===void 0,this.#b=!1;try{this.#e.prepare(()=>this.build(t))}catch(i){throw this.#b=!0,this.forgetDevice(),new P("WORLD3D_CONTEXT_LOST","webgpu device restore",i)}}setSize(e,t,i=1){let n=Math.max(1,Math.floor(e*i)),r=Math.max(1,Math.floor(t*i));if(!Number.isFinite(n)||!Number.isFinite(r))throw new P("WORLD3D_INPUT_INVALID","size");this.canvas.width!==n&&(this.canvas.width=n),this.canvas.height!==r&&(this.canvas.height=r)}resizeToDisplaySize(e=1){let t=this.canvas,i=t.clientWidth;if(typeof i!="number")return!1;let n=t.clientHeight,r=Math.min(e,this.#Fe/Math.max(1,i,n)),o=Math.max(1,Math.floor(i*r)),a=Math.max(1,Math.floor(n*r));return t.width===o&&t.height===a?!1:(t.width=o,t.height=a,!0)}createObjectBuffer(e){return this.#e.buffer(this.device,"internal",{size:e*K,usage:I.UNIFORM|I.COPY_DST})}createObjectGroup(e){return this.device.createBindGroup({layout:this.#se,entries:[{binding:0,resource:{buffer:e,size:K}}]})}createSkinGroup(e,t){return this.device.createBindGroup({layout:this.#re,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:t}}]})}writeBuffer(e,t,i,n="geometry",r=t.length,o=r,a=0){let l=Math.max(4,Math.ceil(Math.max(r,o)*t.BYTES_PER_ELEMENT/4)*4);if(e&&e.bytes>=l)return this.uploadBuffer(e.buffer,t,r,a),e;let c=this.#e.prepare(()=>{let u=this.#e.buffer(this.device,n,{size:l,usage:i|I.COPY_DST});return this.uploadBuffer(u,t,r,0),{buffer:u,version:-1,bytes:l}});return this.#e.destroy(e?.buffer),c}uploadBuffer(e,t,i,n){if(i*t.BYTES_PER_ELEMENT%4===0)this.device.queue.writeBuffer(e,n*t.BYTES_PER_ELEMENT,t.buffer,t.byteOffset+n*t.BYTES_PER_ELEMENT,(i-n)*t.BYTES_PER_ELEMENT);else{let r=new Uint16Array(i+1);r.set(t.subarray(0,i)),this.device.queue.writeBuffer(e,0,r)}}sampler(e,t=0){let i=e.magFilter==="linear"&&e.minFilter==="linear"&&e.mipmaps?Math.min(Math.max(Math.floor(e.anisotropy),1),16):1,n=e.wrapS+e.wrapT+e.magFilter+e.minFilter+e.mipmaps+i+":"+t,r=this.#Se.get(n);if(!r){let o=v(a=>a==="clamp"?"clamp-to-edge":a==="mirror"?"mirror-repeat":"repeat","wrap");r=this.device.createSampler({addressModeU:o(e.wrapS),addressModeV:o(e.wrapT),addressModeW:"clamp-to-edge",magFilter:e.magFilter,minFilter:e.minFilter,mipmapFilter:e.mipmaps?"linear":"nearest",lodMinClamp:t,maxAnisotropy:i}),this.#Se.set(n,r)}return r}uploadSource(e,t,i,n){let r=this.device.queue;if(ue(t)){let l=t.data;if(n){let c=t.width*4,u=new Uint8Array(l.length);for(let h=0;h<t.height;h++)u.set(l.subarray(h*c,h*c+c),(t.height-1-h)*c);l=u}r.writeTexture({texture:e,origin:[0,0,i]},l.buffer,{offset:l.byteOffset,bytesPerRow:t.width*4,rowsPerImage:t.height},[t.width,t.height]);return}let[o,a]=Je(t);r.copyExternalImageToTexture({source:t,flipY:n},{texture:e,origin:[0,0,i]},[o,a])}generateMipmaps(e,t){let i=this.device,n=e.format,r=this.#Me.get(n);if(!r){let a=i.createShaderModule({code:Qt});r=i.createRenderPipeline({layout:"auto",vertex:{module:a,entryPoint:"vertexMain"},fragment:{module:a,entryPoint:"fragmentMain",targets:[{format:n}]},primitive:{topology:"triangle-list"}}),this.#Me.set(n,r)}let o=i.createCommandEncoder();for(let a=0;a<t;a++)for(let l=1;l<e.mipLevelCount;l++){let c=e.createView({dimension:"2d",baseMipLevel:l-1,mipLevelCount:1,baseArrayLayer:a,arrayLayerCount:1}),u=this.#i.begin(o,{colorAttachments:[{view:e.createView({dimension:"2d",baseMipLevel:l,mipLevelCount:1,baseArrayLayer:a,arrayLayerCount:1}),loadOp:"clear",storeOp:"store"}]},"mipmap",Math.max(1,e.width>>l),Math.max(1,e.height>>l),"mipmap");u.setPipeline(r),u.setBindGroup(0,i.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:this.#j}]})),u.draw(3),this.#i.end(u,!0)}i.queue.submit([o.finish()]),this.#i.submitted(o)}createColorTexture(e,t,i,n){let r=this.device.limits.maxTextureDimension2D;if(e>r||t>r)throw new P("WORLD3D_BUDGET","texture size");return this.#e.texture(this.device,"textures",{size:[e,t,i],format:n.colorSpace==="srgb"?"rgba8unorm-srgb":"rgba8unorm",mipLevelCount:n.mipmaps?Math.floor(Math.log2(Math.max(e,t)))+1:1,usage:L.TEXTURE_BINDING|L.COPY_DST|L.RENDER_ATTACHMENT})}textureEntry(e,t){let i=this.#w.get(e);if(i&&i.version===e.version)return i;let{texture:n,view:r}=this.#e.prepare(t),o=i?.texture;if(i)i.texture=n,i.view=r;else{let a={texture:n,view:r,sampler:this.#j,version:-1,maxMip:0,bytes:0,firstMip:0,revision:0,unsubscribe:e.onDispose(()=>this.releaseTexture(e))};this.#w.set(e,i=a)}return this.#e.destroy(o),i.sampler=this.sampler(e),i.maxMip=n.mipLevelCount-1,i.version=e.version,e instanceof pe||this.#W.register(e,i,n.width,n.height,n.mipLevelCount),i}releaseTexture(e){let t=this.#w.get(e);t&&(this.#w.delete(e),t.unsubscribe(),e instanceof pe||this.#W.release(e,t),this.#e.destroy(t.texture))}createCompressedTexture(e,t){let i=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!i)throw new P("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let n=de(t,!0),r=this.#e.texture(this.device,"textures",{size:[n.width,n.height],format:i,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return this.writeCompressedChain(r,t,0),r}prepareChain(e,t){let i=this.device,n=this.#w.get(e),r="pending",{gpu:o,view:a,sampler:l}=this.#e.prepare(()=>{let c=0,u=[];try{for(let g of["validation","out-of-memory","internal"])i.pushErrorScope(g),c++;let h=this.createCompressedTexture(e,t),d=h.createView(),p=this.sampler(e);return u.push(i.queue.onSubmittedWorkDone()),{gpu:h,view:d,sampler:p}}finally{for(;c-- >0;)u.push(i.popErrorScope());Promise.all(u).then(h=>{r=h.some(Boolean)?"failed":"ready"},()=>{r="failed"})}});return{poll:v(()=>r,"poll"),finish:v(c=>{let u=n.texture;c&&(n.texture=o,n.view=a,n.sampler=l),this.#e.destroy(c?u:o)},"finish")}}texture2d(e,t){let i=e.source;if(i instanceof H)return i===this.#ee?{view:(this.#ne??=(()=>{let l=this.#e.texture(this.device,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});return{texture:l,view:l.createView()}})()).view,sampler:this.sampler(e),key:"drawing"}:{view:this.target(i).colorView,sampler:this.sampler(e),key:"t"+i.id+":"+i.version};let n=this.textureEntry(e,()=>{if(ne(i)){let c=this.createCompressedTexture(e,i);return{texture:c,view:c.createView()}}let[o,a]=ue(i)?[i.width,i.height]:Je(i),l=this.createColorTexture(o,a,1,e);return this.uploadSource(l,i,0,e.flipY),l.mipLevelCount>1&&this.generateMipmaps(l,1),{texture:l,view:l.createView()}}),r=0;if(t&&st(e)){let o=ne(i)?i:n.texture;r=Math.max(0,rt(this,o.width,o.height,n.maxMip)-n.firstMip)}return{view:n.view,sampler:r?this.sampler(e,r):n.sampler,key:e.id+":"+n.revision+":"+r}}writeCompressedChain(e,t,i){let n=de(t,!0);t.levels.forEach((r,o)=>{let{bytesPerRow:a,rows:l,uploadWidth:c,uploadHeight:u}=n.levels[o];this.device.queue.writeTexture({texture:e,mipLevel:o,origin:[0,0,i]},r.buffer,{offset:r.byteOffset,bytesPerRow:a,rowsPerImage:l},[c,u])})}compressedFormat(e,t){let n={bc1:["texture-compression-bc","bc1-rgba-unorm"],bc3:["texture-compression-bc","bc3-rgba-unorm"],bc7:["texture-compression-bc","bc7-rgba-unorm"],"etc2-rgb8":["texture-compression-etc2","etc2-rgb8unorm"],"etc2-rgba8":["texture-compression-etc2","etc2-rgba8unorm"],"astc-4x4":["texture-compression-astc","astc-4x4-unorm"]}[e];if(!(!n||!this.device.features.has(n[0])))return n[1]+(t?"-srgb":"")}supportsCompressedFormat(e,t){return t!==void 0?this.compressedFormat(e,t==="srgb")!==void 0:this.compressedFormat(e,!1)!==void 0&&this.compressedFormat(e,!0)!==void 0}textureCube(e){return this.textureEntry(e,()=>{let t=e.faces[0];if(ne(t)){let r=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!r)throw new P("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let o=e.faces.filter(ne);if(o.length!==6||o.some(c=>c.format!==t.format||c.width!==t.width||c.height!==t.width||c.levels.length!==t.levels.length))throw new P("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");let a=de(t,!0).width,l=this.#e.texture(this.device,"textures",{size:[a,a,6],format:r,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return o.forEach((c,u)=>this.writeCompressedChain(l,c,u)),{texture:l,view:l.createView({dimension:"cube"})}}let i=ue(t)?t.width:Je(t)[0],n=this.createColorTexture(i,i,6,e);return e.faces.forEach((r,o)=>this.uploadSource(n,r,o,!1)),n.mipLevelCount>1&&this.generateMipmaps(n,6),{texture:n,view:n.createView({dimension:"cube"})}})}target(e){if(e.isDisposed)throw new P("WORLD3D_DISPOSED","render target");let t=this.#D.get(e);if(t&&t.version===e.version)return t;let i=this.device.limits.maxTextureDimension2D;if(e.width>i||e.height>i)throw new P("WORLD3D_BUDGET","render target size");let n=e===this.#s?.scene||e===this.#s?.mask?"post":"targets",{color:r,colorView:o,depth:a,depthView:l}=this.#e.prepare(()=>{let c=this.#e.texture(this.device,n,{size:[e.width,e.height],format:e.format==="rgba16f"?te:He,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING|L.COPY_SRC}),u=e.depth?this.#e.texture(this.device,n,{size:[e.width,e.height],format:se,usage:e.depthTexture?L.RENDER_ATTACHMENT|L.TEXTURE_BINDING:L.RENDER_ATTACHMENT}):void 0;return{color:c,colorView:c.createView(),depth:u,depthView:u?.createView()}});if(t)this.#e.destroy(t.color),this.#e.destroy(t.depth),t.color=r,t.colorView=o,t.depth=a,t.depthView=l;else{let c={color:r,colorView:o,depth:a,depthView:l,version:-1,unsubscribe:e.onDispose(()=>{let u=this.#D.get(e);u&&this.#D.delete(e)&&(this.#e.destroy(u.color),this.#e.destroy(u.depth))})};this.#D.set(e,t=c)}return t.version=e.version,t}geometry(e){let t=this.#M.get(e);if(t&&t.serial===this.#C)return t;if(!t){let o={position:void 0,surfaces:new Map,hints:0,inputVersion:0,skin:void 0,index:void 0,wire:void 0,morph:void 0,layoutVersion:-1,serial:-1,unsubscribe:e.onDispose(()=>this.releaseGeometry(e))};this.#M.set(e,t=o)}let i=e.getAttribute("position"),n=We(e)|(i?.dynamic?1:0)|(e.getAttribute("joints")?.dynamic?32:0)|(e.getAttribute("weights")?.dynamic?64:0);if(t.layoutVersion!==e.layoutVersion||t.hints!==n){t.hints=n,t.inputVersion++,t.position=this.restream(t.position,i&&hi,e);for(let[o,a]of t.surfaces)a.streams=this.planSurface(e,o,n,a.streams);t.skin=this.restream(t.skin,Ue(e),e)}t.position&&this.packStream(t.position,e),t.skin&&this.packStream(t.skin,e);let r=e.index;if(r){if(t.index?.attribute!==r||t.index.version!==r.version){let o=r.data instanceof Uint32Array||r.data instanceof Uint16Array?r.data:Uint16Array.from(r.data),a=this.writeBuffer(t.index,o,I.INDEX);t.index={buffer:a.buffer,bytes:a.bytes,version:r.version,attribute:r,format:o instanceof Uint32Array?"uint32":"uint16"}}}else t.index&&(this.#e.destroy(t.index.buffer),t.index=void 0);if(t.layoutVersion!==e.layoutVersion){this.#e.destroy(t.morph?.buffer),t.morph=void 0;let o=e.morphTargets;if(o.length>0){let a=e.vertexCount,l=o.some(u=>u.normal)?2:1,c=ai(o,l,a);if(c.byteLength>this.device.limits.maxStorageBufferBindingSize)throw new P("WORLD3D_BUDGET","morph target data");t.morph={buffer:this.writeBuffer(void 0,c,I.STORAGE,"animation").buffer,channels:l,vertexCount:a}}this.#e.destroy(t.wire?.buffer),t.wire=void 0,t.layoutVersion=e.layoutVersion}return t.serial=this.#C,t}wireframe(e,t){let i=Ft(e);if(t.wire&&t.wire.version===i)return t.wire;let n=Nt(e,!0);this.#e.destroy(t.wire?.buffer);let r={buffer:this.writeBuffer(void 0,n,I.INDEX).buffer,count:n.length,version:i};return t.wire=r,r}releaseGeometry(e){let t=this.#M.get(e);if(t){this.#M.delete(e),this.releaseStream(t.position);for(let i of t.surfaces.values())for(let n of i.streams)this.releaseStream(n);this.releaseStream(t.skin),this.#e.destroy(t.index?.buffer),this.#e.destroy(t.wire?.buffer),this.#e.destroy(t.morph?.buffer)}}planSurface(e,t,i,n){let r=Ge(e,t,i);for(let o=r.length;o<n.length;o++)this.releaseStream(n[o]);return r.map((o,a)=>this.restream(n[a],o,e))}surfaceBudget(e,t,i){let n=t.skin&&(e.skeleton||e instanceof Y)?1:0,r=Math.min(4,this.device.limits.maxVertexBuffers??4);return Math.max(1,r-1-n-Number(i))}surfaceStreams(e,t,i){let n=this.surfaceBudget(e,i,e.isInstanced),r=i.surfaces.get(n);if(r||(r={streams:this.planSurface(t,n,i.hints,[]),serial:-1},i.surfaces.set(n,r)),r.serial!==this.#C){for(let o of r.streams)this.packStream(o,t);r.serial=this.#C}return r.streams}streamKey(e,t){let i=e.key+":"+t.vertexCount;for(let n of e.slots){let r=t.getAttribute(n.name);if(r.dynamic)return;let o=this.#Ne.get(r);o===void 0&&this.#Ne.set(r,o=++this.#$e),i+=":"+o}return i}releaseStream(e){!e||--e.owners>0||(e.key!==void 0&&this.#H.delete(e.key),this.#e.destroy(e.gpu?.buffer))}restream(e,t,i){if(!t){this.releaseStream(e);return}let n=this.streamKey(t,i),r=n===void 0?void 0:this.#H.get(n);if(r)return e!==r&&(r.owners++,this.releaseStream(e)),r;e&&e.owners>1&&(this.releaseStream(e),e=void 0),e?.key!==void 0&&this.#H.delete(e.key);let o=i.vertexCount;return e&&e.layout.key===t.key&&e.vertexCount===o?e.key=n:e={owners:1,key:n,gpu:e?.gpu,layout:t,vertexCount:o,records:void 0,attributes:t.slots.map(()=>{}),versions:t.slots.map(()=>-1)},n!==void 0&&this.#H.set(n,e),e}packStream(e,t){let{layout:i,attributes:n,versions:r}=e,o=i.slots,a=!1,l=!1;for(let d=0;d<o.length;d++){let p=t.getAttribute(o[d].name);(n[d]!==p||r[d]!==p.version)&&(a=!0),p.dynamic&&(l=!0)}if(!a)return;if(o.length===1){let d=o[0],p=t.getAttribute(d.name),g=p.data;if(i===hi||g instanceof Float32Array&&p.itemSize===d.components&&g.length===e.vertexCount*i.words){let x=g instanceof Float32Array?g:oi(d.name,p);e.gpu=this.writeBuffer(e.gpu,x,I.VERTEX),e.records=void 0,n[0]=p,r[0]=p.version;return}}let c=e.gpu!==void 0&&e.versions.some(d=>d>=0),u=e.records,h=u===void 0;if(!u){let d=new ArrayBuffer(e.vertexCount*i.words*4);u={floats:new Float32Array(d),integers:new Uint32Array(d)}}for(let d=0;d<o.length;d++){let p=o[d],g=t.getAttribute(p.name);(h||n[d]!==g||r[d]!==g.version)&&ni(u.floats,u.integers,i.words,p,g,e.vertexCount)}try{e.gpu=this.writeBuffer(e.gpu,u.floats,I.VERTEX)}catch(d){throw r.fill(-1),d}for(let d=0;d<o.length;d++){let p=t.getAttribute(o[d].name);n[d]=p,r[d]=p.version}e.records=c||l?u:void 0}instanceLayout(e){return $e(e.instanceColors?e.instanceColorSize:0,e instanceof Y)}instances(e,t){let i=e instanceof Y?e:void 0,n=i?void 0:ht(e),r=i?.drawMatrices??e.instanceMatrices,o=i?i.drawColors:e.instanceColors,a=i?.drawAnimation,l=this.instanceLayout(e),c=l.words,u=e.instanceColorSize,h=this.#L.get(e);h||(h={gpu:void 0,layout:l,records:void 0,sources:[void 0,void 0,void 0],revisions:[-1,-1,-1],packed:0,lastFrame:t},this.#L.set(e,h)),h.lastFrame=t,h.layout!==l&&(h.layout=l,h.records=void 0,h.sources.fill(void 0),h.packed=0);let d=Math.floor(r.length/16),p=we(e),g=n?.matrices??e.instanceVersion,x=h.sources[0]===r&&h.sources[1]===o,m=n&&h.revisions[0]===g&&(c===16||h.revisions[1]===n.colors);if(m&&x&&h.gpu&&p<=h.packed)return h.revisions[1]=n.colors,h;if(n&&!m&&x&&h.gpu){let y=lt(n,h.revisions[0],h.revisions[1]);if(y){for(let O of y){let C=Math.floor(O/2),M=O%2!==0;if(C>=p||C>=h.packed||M&&!o)continue;let R=M?u:16,z=M?l.color.offset:0,G=M?o:r,W=C*c+z,j=h.records;j&&qe(j,c,z,G,R,C,C+1);let F=j??r;this.device.queue.writeBuffer(h.gpu.buffer,W*4,F.buffer,F.byteOffset+W*4,R*4)}if(h.revisions[0]=g,h.revisions[1]=n.colors,p<=h.packed)return h.packed=p,h}}if(c===16){let y=x&&h.revisions[0]===g?h.packed*16:0;return h.gpu=this.writeBuffer(h.gpu,r,I.VERTEX,"instances",p*16,d*16,y),h.sources[0]=r,h.revisions[0]=g,h.revisions[1]=n?.colors??e.instanceVersion,h.packed=p,h}let f=h.records;(!f||f.length<d*c)&&(f=h.records=new Uint32Array(d*c),h.sources.fill(void 0),h.packed=0);let T=[r,o,a],D=[g,n?.colors??e.instanceVersion,e.instanceVersion],E=[16,u,12],k=[0,l.color?.offset??0,l.animation??0],S=!1,A=!1;for(let y=0;y<3;y++){let O=T[y];if(!O)continue;let C=h.sources[y]!==O||h.revisions[y]!==D[y],M=C?0:h.packed;M<p&&(qe(f,c,k[y],O,E[y],M,p),S=!0),C&&(A=!0)}if((S||!h.gpu)&&(h.gpu=this.writeBuffer(h.gpu,f,I.VERTEX,"instances",p*c,d*c,A?0:h.packed*c)),A)for(let y=0;y<T.length;y++)h.sources[y]=T[y],h.revisions[y]=D[y];return h.packed=A?p:Math.max(h.packed,p),h}skin(e,t,i,n){let r=!i&&e instanceof Y?e.animations:void 0;if(!i&&!t.morph&&!r)return this.#ze;let o=this.#oe;if(r){let c=this.#F.get(r);if(!c){c=this.#e.buffer(this.device,"animation",{size:r.data.byteLength,usage:I.STORAGE|I.COPY_DST}),this.device.queue.writeBuffer(c,0,r.data.buffer,r.data.byteOffset,r.data.byteLength),this.#F.set(r,c);let u=c;r.onDispose(()=>{this.#F.get(r)===u&&(this.#e.destroy(u),this.#F.delete(r))})}o=c}if(i){let c=e.skeleton,u=c.bones.length,h=this.#z.get(c);(!h||h.count!==u)&&(this.#e.destroy(h?.buffer),h={buffer:this.#e.buffer(this.device,"animation",{size:Math.max(u,1)*64,usage:I.STORAGE|I.COPY_DST}),version:-1,count:u,lastFrame:n},this.#z.set(c,h)),h.lastFrame=n,h.version!==c.version&&u>0&&(this.device.queue.writeBuffer(h.buffer,0,c.boneMatrices.buffer,c.boneMatrices.byteOffset,c.boneMatrices.byteLength),h.version=c.version),o=h.buffer}let a=t.morph?.buffer??this.#ae,l=this.#xe.get(e);return(!l||l.bones!==o||l.morph!==a)&&(l={group:this.createSkinGroup(o,a),bones:o,morph:a},this.#xe.set(e,l)),l.group}material(e){let t=this.#I.get(e);if(!t){let m=this.#e.buffer(this.device,"materials",{size:Ve,usage:I.UNIFORM|I.COPY_DST}),f={buffer:m,group:void 0,key:"",serial:-1,unsubscribe:e.onDispose(()=>{this.#I.delete(e)&&this.#e.destroy(m)})};this.#I.set(e,t=f)}if(t.serial===this.#C&&t.group)return t.group;t.serial=this.#C;let i=this.#He,n=e.emissiveIntensity,r=e.map;i[0]=e.color[0],i[1]=e.color[1],i[2]=e.color[2],i[3]=e.opacity,i[4]=e.emissive[0]*n,i[5]=e.emissive[1]*n,i[6]=e.emissive[2]*n,i[7]=e.softness,i[8]=e.metallic,i[9]=e.roughness,i[10]=e.normalScale,i[11]=e.occlusionStrength,i[12]=e.specular[0],i[13]=e.specular[1],i[14]=e.specular[2],i[15]=e.shading==="toon"?e.toonSteps:e.shininess,i[16]=e.alphaCutoff,i[17]=e.environmentIntensity,i[18]=e.clearcoat,i[19]=e.clearcoatRoughness;let o=1,a=0,l=0,c=0,u=1,h=0;if(r?.hasTransform){let m=Math.cos(r.rotation),f=Math.sin(r.rotation);o=m*r.repeat[0],a=-f*r.repeat[1],l=r.offset[0],c=f*r.repeat[0],u=m*r.repeat[1],h=r.offset[1]}i[20]=o,i[21]=a,i[22]=l,i[23]=e.invertNormalMapY?-e.normalScale:e.normalScale,i[24]=c,i[25]=u,i[26]=h,i[27]=0,i[28]=e.rotation,i[29]=e.sizeAttenuation?1:0,i[30]=e.reflectionDistortion,i[31]=e.reflectionStrength,e.shader?i.set(e.shader.uniforms,32):i.fill(0,32,48),i[48]=e.sheenColor[0]*e.sheen,i[49]=e.sheenColor[1]*e.sheen,i[50]=e.sheenColor[2]*e.sheen,i[51]=e.sheenRoughness,i[52]=e.lightMapIntensity,i[53]=e.transmission,i[54]=e.ior,i[55]=e.thickness,i[56]=e.attenuationColor[0],i[57]=e.attenuationColor[1],i[58]=e.attenuationColor[2],i[59]=Number.isFinite(e.attenuationDistance)?e.attenuationDistance:0;let d=e.splat;i[60]=d?.repeat[0]??1,i[61]=d?.repeat[1]??1,i[62]=d?.repeat[2]??1,i[63]=d?.repeat[3]??1,this.device.queue.writeBuffer(t.buffer,0,i);let p=[{binding:0,resource:{buffer:t.buffer}}],g="",x=it(e,this.#c);return pi(e).forEach((m,f)=>{let T=m&&!m.isDisposed?this.texture2d(m,x):void 0;p.push({binding:1+f*2,resource:T?.view??this.#me},{binding:2+f*2,resource:T?.sampler??this.#j}),g+=(T?.key??"-")+"|"}),(!t.group||t.key!==g)&&(t.group=this.device.createBindGroup({layout:this.#ie,entries:p}),t.key=g),t.group}async preparePipelines(e,t,i){let n=this.#f,r=v(()=>{if(this.#T)throw new P("WORLD3D_DISPOSED","renderer");if(this.#b||this.#f!==n)throw new P("WORLD3D_CONTEXT_LOST","pipeline preparation");if(i?.isDisposed)throw new P("WORLD3D_DISPOSED","render target")},"check");if(r(),typeof n.createRenderPipelineAsync!="function")return!1;let o=v(()=>new Promise(f=>setTimeout(f,0)),"pause");await o(),r();let a=this.postProcess.enabled,l=i?i.format==="rgba16f"?"hdr":"target":"canvas",c=a?this.postProcess.msaa&&Ye(te)>1?"hdr-msaa":"hdr":l,u=a?l==="canvas"?"canvas-single":l:void 0,h={fog:e.fog!==void 0,environment:!!e.environment&&!e.environment.isDisposed},d=a?"none":Ae(this.toneMapping,i),p=new Map,g=new Set,x=v(async()=>{let f=await Promise.all(Array.from(g,T=>T.done));g.clear(),r();for(let T of f)if(T)throw T},"drain"),m=0;for(let f of jt(e,t,c,u,this.shadowsEnabled,this.#c.autoInstanceThreshold)){if((++m>=128||g.size>=8)&&(await x(),await o(),r(),m=0),!f)continue;let{item:T,kind:D,mirrored:E}=f,{geometry:k,material:S}=T;if(k.isDisposed||S.isDisposed)continue;let A=p.get(k);A||p.set(k,A=Ni(k));let{mesh:y}=T,O=y.skeleton!==void 0&&A.skin!==void 0,C=D!=="depth"&&(y.isInstanced||O)&&Me(S,k.topology)?De(y,O,!0):ye,M=this.features(T,A,D,h,C,f,d),R=(E&&Gi(M)&&he(y)===y.matrixWorld)!==(C===xe),z=S.wireframe&&D!=="depth"&&k.topology==="triangles",G=this.surfaceBudget(T.mesh,A,T.mesh.isInstanced||f.batch===!0),W=Ge(k,G,We(k)).map(j=>({layout:j}));this.pipeline(M,T,A,W,D,R,z,g)}return await x(),r(),!0}cancelCompilation(){for(let e of this.#R.values())e!=="refused"&&e.finish();this.#R.clear()}compilePipeline(e,t,i){let n,o={done:new Promise(a=>{n=a}),finish:v((a,l)=>{o.finish=()=>{},this.#R.delete(e),a?this.#v.has(e)||this.#v.set(e,a):i&&this.#R.set(e,"refused"),n(a?void 0:new P("WORLD3D_SHADER_FAILED",e,l))},"finish")};this.#R.set(e,o);try{Promise.resolve(this.#f.createRenderPipelineAsync(t)).then(a=>o.finish(a),a=>o.finish(void 0,a))}catch(a){o.finish(void 0,a)}return o}features(e,t,i,n,r,o,a=this.#a){let{mesh:l,material:c}=e,u=i==="depth"||i==="scene-depth",h=c.shading!=="unlit"&&c.shading!=="matcap"&&!u,d=e.geometry.getAttribute("uv")!==void 0,p=l.isInstanced||o?.batch===!0,g=e.geometry.getAttribute("uv1")!==void 0&&!u,x=g&&h&&c.occlusionMap?.channel===1,m=g&&c.shading!=="matcap"&&c.emissiveMap?.channel===1,f=g&&h&&c.lightMap?.channel===1,T=h&&c.lightMap!==void 0&&(d||f),D=l.skeleton!==void 0&&t.skin!==void 0,E=p&&!D&&l instanceof Y,k=u&&yt(c.shader?.wgsl),S=ui(c),A={shading:c.shading,depthOnly:u,normal:e.geometry.getAttribute("normal")!==void 0&&(!u||c.shader?.wgslVertex!==void 0||k),uv:d&&(!u||c.map!==void 0&&c.alphaMode!=="opaque"||c.shader?.wgslVertex!==void 0||k),tangent:h&&d&&c.normalMap!==void 0&&e.geometry.getAttribute("tangent")!==void 0&&!E,vertexColor:c.vertexColors&&e.geometry.getAttribute("color")!==void 0&&!E,skinning:D,morph:t.morph!==void 0,morphNormals:t.morph?.channels===2,skinInstancing:p&&!D&&l instanceof Y&&t.skin!==void 0,splat:!u&&d&&c.splat!==void 0,gpuParticles:p&&!u&&l instanceof be,softDepth:!u&&c.softness>0&&(o?.soft??this.#ye),instancing:p,instanceColor:p&&!u&&l.instanceColors!==void 0,billboard:c.billboard&&!c.screenSpace,screenSpace:c.screenSpace,map:d&&c.map!==void 0&&(!u||c.alphaMode!=="opaque"||k),mapFromTarget:!1,normalMap:h&&d&&c.normalMap!==void 0,metallicRoughnessMap:h&&d&&c.metallicRoughnessMap!==void 0&&c.shading==="standard",occlusionMap:h&&(d||x)&&c.occlusionMap!==void 0,uv1:(x||m||f)&&!E,occlusionUv1:x&&!E,emissiveUv1:m&&!E,lightMap:T,lightUv1:f&&!E,transmission:!u&&(o?.grab??this.#fe)&&c.shading==="standard"&&c.transmission>0,emissiveMap:!u&&(d||m)&&c.emissiveMap!==void 0&&c.shading!=="matcap",alphaMask:c.alphaMode==="mask",alphaBlend:c.alphaMode==="blend",...!u&&c.alphaMode==="mask"&&this.passSamples(i)>1?{alphaToCoverage:!0}:{},premultipliedAlpha:!u&&c.alphaMode==="blend"&&c.blending==="premultiplied",flatShading:c.flatShading,doubleSided:c.side==="double",...r!==Se?{}:c.side==="back"?{discardNear:!0}:{discardFar:!0},receiveShadow:h&&l.receiveShadow&&(o?.shadows??this.#ke>0),environment:h&&n.environment,fog:!u&&n.fog&&c.fog,...(!u||k)&&c.shader?.wgsl!==void 0?{customKey:c.shader.key,customWgsl:c.shader.wgsl}:{},...k?{depthHook:!0}:{},...c.shader?.wgslVertex!==void 0?{customKey:c.shader.key,customVertexWgsl:c.shader.wgslVertex}:{},...h&&c.shader?.wgslNormal!==void 0?{customKey:c.shader.key,customNormalWgsl:c.shader.wgslNormal}:{},...c.shader?.objectSpace===!0&&((!u||k)&&c.shader.wgsl!==void 0||h&&c.shader.wgslNormal!==void 0)?{objectSpace:!0}:{},reflectionMap:h&&c.shading==="standard"&&c.reflectionMap!==void 0,toneMapped:!u&&a!=="none"&&c.toneMapped,linearOutput:i==="target"||i==="hdr"||i==="hdr-msaa"};return S===0?A:{...A,...Ui(A,S)}}pipeline(e,t,i,n,r,o,a,l){let{geometry:c,material:u,mesh:h}=t,d=r==="depth",p=d||r==="scene-depth",g=Kt(e),x=si(e,n.map(N=>N.layout),i.skin?.layout,h.isInstanced?this.instanceLayout(h):e.instancing?$e(0,!1):void 0),m=x.streams,f=a?"line-list":c.topology==="triangles"?"triangle-list":c.topology==="lines"?"line-list":c.topology==="line-strip"?"line-strip":"point-list",T=e.discardFar===!0||e.discardNear===!0,D=d||T||u.side==="double"||u.billboard?"none":u.side==="back"?"front":"back",E=!p&&u.alphaMode==="blend"?u.blending:"off",k=d||u.depthWrite&&u.depthTest,S=d?"1.5,2":u.polygonOffset?u.polygonOffset.join(","):"",A=li(c,i),y=[g,r,f,D,o?"cw":"ccw",E,k,u.depthTest,S,x.key,A].join("/"),O=this.#v.get(y);if(O)return{key:y,pipeline:O,streams:m};let C=this.device,M=e.depthHook===!0&&typeof C.createRenderPipelineAsync=="function";if(M||l){let N=this.#R.get(y);if(N){if(N==="refused"){if(l)throw new P("WORLD3D_SHADER_FAILED",y)}else l?.add(N);return{key:y,pipeline:void 0,streams:m}}}let{maxVertexBuffers:R,maxVertexAttributes:z}=C.limits;if(typeof R=="number"&&x.buffers.length>R||typeof z=="number"&&x.attributes>z)throw new P("WORLD3D_BUDGET",Qe(h)+" reads "+x.buffers.length+" vertex buffers and "+x.attributes+" vertex attributes: "+x.description+"; this device allows "+R+" buffers and "+z+" attributes");let G=C.limits.maxVertexBufferArrayStride;for(let N of x.buffers){if(typeof G=="number"&&N.arrayStride>G)throw new P("WORLD3D_BUDGET",Qe(h)+" vertex stride "+N.arrayStride+" exceeds "+G);for(let ie of N.attributes)if(typeof z=="number"&&ie.shaderLocation>=z)throw new P("WORLD3D_BUDGET",Qe(h)+" vertex location "+ie.shaderLocation+" requires maxVertexAttributes above "+ie.shaderLocation)}let W=this.#ce.get(g);if(!W){let N=(M||l!==void 0)&&typeof C.pushErrorScope=="function";N&&C.pushErrorScope("validation");try{W=C.createShaderModule({code:Yt(e),label:g})}finally{N&&Promise.resolve(C.popErrorScope()).catch(()=>{})}this.#ce.set(g,W)}let j=E==="off"?void 0:E==="additive"?{color:{srcFactor:"src-alpha",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}:E==="multiply"?{color:{srcFactor:"dst",dstFactor:"zero"},alpha:{srcFactor:"zero",dstFactor:"one"}}:E==="premultiplied"?{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},F=!p||T||e.alphaMask||e.alphaBlend||e.depthHook===!0,U=f==="triangle-list",B={label:y,layout:p?this.#_e:this.#Oe,vertex:{module:W,entryPoint:"vertexMain",buffers:x.buffers},primitive:{topology:f,cullMode:D,frontFace:o?"cw":"ccw",...A?{stripIndexFormat:A}:{}},depthStencil:{format:p?Xe:se,depthWriteEnabled:k,depthCompare:u.depthTest||d?"less-equal":"always",...U&&d?{depthBias:2,depthBiasSlopeScale:1.5}:{},...U&&!d&&u.polygonOffset?{depthBias:Math.round(u.polygonOffset[1]),depthBiasSlopeScale:u.polygonOffset[0]}:{}},multisample:{count:this.passSamples(r),...e.alphaToCoverage===!0?{alphaToCoverageEnabled:!0}:{}},...F?{fragment:{module:W,entryPoint:"fragmentMain",targets:p?[]:[{format:this.colorFormat(r),...j?{blend:j}:{}}]}}:{}};if(M||l){let N=this.compilePipeline(y,B,M);return l?.add(N),{key:y,pipeline:void 0,streams:m}}return O=C.createRenderPipeline(B),this.#v.set(y,O),{key:y,pipeline:O,streams:m}}writeObject(e,t,i,n,r,o){let a=this.#E++,l=a*(K/4),c=this.#je,u=this.#We;if(i)c.set(ji,l),c.set(e.bindMatrix,l+28);else{let h=he(e);c.set(h,l);let d=ft(this.#qe,h,o);for(let p=0;p<3;p++)c[l+16+p*4]=d[p*3],c[l+17+p*4]=d[p*3+1],c[l+18+p*4]=d[p*3+2]}return t.morph?ci(e,t,c,u,l):u[l+46]=0,c[l+19]=n.red?-1:1,c[l+23]=n.green?-1:1,c[l+27]=r,a*K}#de;#Pe;#Ee;#Ce;#te;#pe=new WeakMap;#fe=!1;resetPassState(){this.#de=void 0,this.#Pe=void 0,this.#Ee=void 0,this.#Ce=void 0,this.#te=void 0}draw(e,t,i,n){let{mesh:r,geometry:o,material:a}=t,l=this.#c.frame,c=this.geometry(o);if(!c.position)return;let u=r.isInstanced,h=u?we(r):1;if(h<=0||this.#E>=this.#K)return;let d=this.surfaceStreams(r,o,c),p=r.skeleton!==void 0&&c.skin!==void 0,g=i!=="depth"&&(u||p)&&!(r instanceof wt)&&Me(a,o.topology)?De(r,p):ye,x=p?1:pt(r,he(r)),m=(!(a.billboard&&!a.screenSpace)&&x<0)!=(g===xe),f=a.wireframe&&i!=="depth"&&o.topology==="triangles",T=(i==="canvas"?0:i==="target"?1:i==="depth"?2:i==="hdr"?3:i==="hdr-msaa"?65539:i==="canvas-single"?65537:65536)|(f?4:0)|(m?8:0)|(u?16:0)|(u&&r.instanceColors?32:0)|(r.skeleton?64:0)|(r.receiveShadow&&this.#ke>0?128:0)|(n.fog?256:0)|(n.environment?512:0)|(this.#a!=="none"?1024:0)|(u&&r.instanceColorSize===4?2048:0)|(a.side==="double"?4096:a.side==="back"?8192:0)|(r instanceof Y?16384:0)|(r instanceof be?32768:0),D=this.#pe.get(a),E=a.polygonOffset?.[0],k=a.polygonOffset?.[1];(!D||D.version!==a.version||D.slope!==E||D.bias!==k)&&this.#pe.set(a,D={version:a.version,slope:E,bias:k,variants:new Map});let S=a.map,A=(S?1:0)|(S?.source instanceof H?2:0)|(a.normalMap?4:0)|(a.metallicRoughnessMap?8:0)|(a.occlusionMap?16:0)|(a.emissiveMap?32:0)|(a.alphaMode==="mask"?64:a.alphaMode==="blend"?128:0)|(a.blending==="premultiplied"?256:a.blending==="additive"?32768:a.blending==="multiply"?65536:0)|(a.flatShading?512:0)|(a.vertexColors?1024:0)|(a.billboard?2048:0)|(a.screenSpace?4096:0)|(a.depthTest?8192:0)|(a.depthWrite?16384:0)|(a.fog?131072:0)|(a.toneMapped?262144:0)|(a.polygonOffset?524288:0)|(a.occlusionMap?.channel===1?1048576:0)|(a.emissiveMap?.channel===1?2097152:0)|(a.lightMap?4194304:0)|(a.lightMap?.channel===1?8388608:0)|(a.reflectionMap?16777216:0)|(a.softness>0&&this.#ye?33554432:0)|(a.splat?67108864:0)|(a.transmission>0&&this.#fe&&a.shading==="standard"?134217728:0),O=(ui(a)|(g===Se?64:0))*35184372088832+A*131072+T,C=D.variants.get(o.id);C||D.variants.set(o.id,C=new Map);let M=C.get(O),R=li(o,c);if(!M||M.layoutVersion!==c.inputVersion||M.topology!==o.topology||M.strip!==R){let F=this.features(t,c,i,n,g),U=this.pipeline(F,t,c,d,i,m,f);M={features:F,pipeline:U.pipeline??this.pipeline($i(F),t,c,d,i,m,f).pipeline,topology:o.topology,strip:R,layoutVersion:c.inputVersion,streams:U.streams,upgrade:U.pipeline?void 0:U.key},C.set(O,M)}else if(M.upgrade!==void 0){let F=this.#v.get(M.upgrade);F?(M.pipeline=F,M.upgrade=void 0):this.#R.get(M.upgrade)==="refused"&&(M.upgrade=void 0)}let z=M.features;M.pipeline!==this.#de&&(e.setPipeline(M.pipeline),this.#de=M.pipeline);let G=this.material(a);G!==this.#Pe&&(e.setBindGroup(1,G),this.#Pe=G);let W=z.normalMap&&!z.tangent?dt(o,a.map):ut;e.setBindGroup(2,this.#be,[this.writeObject(r,c,z.skinning,W,mt(m,f||o.topology!=="triangles"),x)]);let j=this.skin(r,c,z.skinning,l);if(j!==this.#Ee&&(e.setBindGroup(3,j),this.#Ee=j),u||this.#Ce!==M||this.#de!==M.pipeline){let F=M.streams;for(let U=0;U<F.length;U++){let B=F[U];e.setVertexBuffer(U,B==="position"?c.position.gpu.buffer:typeof B=="number"?d[B].gpu.buffer:B==="skin"?c.skin.gpu.buffer:this.instances(r,l).gpu.buffer)}this.#Ce=u?void 0:M,this.#te=void 0}if(f){let F=this.wireframe(o,c);e.setIndexBuffer(F.buffer,"uint32"),e.drawIndexed(F.count,h),this.#te=void 0}else c.index?(c.index.buffer!==this.#te&&(e.setIndexBuffer(c.index.buffer,c.index.format),this.#te=c.index.buffer),e.drawIndexed(t.count,h,t.start)):e.draw(t.count,h,t.start);this.#i.current&&this.#i.record(!f&&o.topology==="triangles"?Math.floor(t.count/3)*h:0),i!=="depth"&&i!=="scene-depth"&&(this.info.drawCalls++,!f&&o.topology==="triangles"&&(this.info.triangles+=t.count/3*h))}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(e,t){let i=t.geometry,n=this.depthItem,r=i.groups,o={fog:!1,environment:!1};if(i.topology==="triangles")if(n.mesh=t,n.geometry=i,Array.isArray(t.material)&&r.length>0)for(let a of r)n.material=t.materialAt(a.materialIndex),n.start=a.start,n.count=a.count,n.material.visible&&!n.material.isDisposed&&!n.material.billboard&&this.draw(e,n,"depth",o);else n.material=t.materialAt(0),n.start=0,n.count=i.drawCount,n.material.visible&&!n.material.isDisposed&&!n.material.billboard&&this.draw(e,n,"depth",o)}ensureShadowAtlas(e){if(!this.#X||e&&this.#De){let t=e?this.#q:1,{texture:i,view:n}=this.#e.prepare(()=>{let r=this.#e.texture(this.device,"shadows",{size:[t,t],format:Xe,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING});return{texture:r,view:r.createView()}});this.#e.destroy(this.#X),this.#X=i,this.#Te=n,this.#De=!e}return this.#Te}canvasAttachments(e){let t=e.width+"x"+e.height;if(t!==this.#he||!this.#N){this.#e.destroy(this.#N),this.#e.destroy(this.#U),this.#N=void 0,this.#U=void 0,this.#he="";let{depth:i,color:n}=this.#e.prepare(()=>{let r=v(o=>this.#e.texture(this.device,"canvas",{size:[e.width,e.height],format:o,sampleCount:this.#p,usage:L.RENDER_ATTACHMENT}),"attachment");return{depth:r(se),color:this.#p>1?r(this.#d):void 0}});this.#N=i,this.#U=n,this.#he=t}return{color:this.#U?.createView(),depth:this.#N.createView()}}multisample(e,t){let i=Ye(te);if(i<2)return;let n=this.#r;return n&&n.color.width===e&&n.color.height===t&&n.samples===i?n:(this.releaseMultisample(),this.#r=this.#e.prepare(()=>{let r=this.#e.texture(this.device,"post",{size:[e,t],format:te,sampleCount:i,usage:L.RENDER_ATTACHMENT}),o=this.#e.texture(this.device,"post",{size:[e,t],format:se,sampleCount:i,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING});return{color:r,depth:o,colorView:r.createView(),depthView:o.createView(),samples:i}}),this.#r)}releaseMultisample(){this.#e.destroy(this.#r?.color),this.#e.destroy(this.#r?.depth),this.#r=void 0}resolveDepth(e,t,i,n,r){let o=this.device;if(!this.#y){let c=o.createBindGroupLayout({entries:[{binding:0,visibility:V.FRAGMENT,texture:{sampleType:"depth",multisampled:!0}}]}),u=o.createShaderModule({code:Zt,label:"depth resolve"});this.#y={layout:c,source:void 0,group:void 0,pipeline:o.createRenderPipeline({label:"depth resolve",layout:o.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:u,entryPoint:"vertexMain"},fragment:{module:u,entryPoint:"fragmentMain",targets:[]},primitive:{topology:"triangle-list"},depthStencil:{format:se,depthWriteEnabled:!0,depthCompare:"always"}})}}let a=this.#i.begin(e,{colorAttachments:[],depthStencilAttachment:{view:i,depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"store"}},"depth-resolve",n,r,"depth-resolve"),l=this.#y;l.source!==t&&(l.source=t,l.group=o.createBindGroup({layout:l.layout,entries:[{binding:0,resource:t}]})),a.setPipeline(l.pipeline),a.setBindGroup(0,l.group),a.draw(3),this.#i.end(a,!0),this.resetPassState()}colorFormat(e){return e==="target"?He:e==="hdr"||e==="hdr-msaa"?te:this.#d}passSamples(e){return e==="canvas"?this.#p:e==="hdr-msaa"?Ye(te):1}drawSkybox(e,t,i,n,r){let o=this.device,a="skybox/"+r;if(!nt(this.#Ue,n.viewProjectionMatrix))return;let l=this.#v.get(a);if(!l){this.#ue??=o.createBindGroupLayout({entries:[{binding:0,visibility:V.VERTEX|V.FRAGMENT,buffer:{}},{binding:1,visibility:V.FRAGMENT,texture:{viewDimension:"cube"}},{binding:2,visibility:V.FRAGMENT,sampler:{}}]});let d=o.createShaderModule({code:Jt,label:"skybox"});l=o.createRenderPipeline({label:a,layout:o.createPipelineLayout({bindGroupLayouts:[this.#ue]}),vertex:{module:d,entryPoint:"vertexMain"},fragment:{module:d,entryPoint:"fragmentMain",targets:[{format:this.colorFormat(r)}]},primitive:{topology:"triangle-list"},depthStencil:{format:se,depthWriteEnabled:!1,depthCompare:"less-equal"},multisample:{count:this.passSamples(r)}}),this.#v.set(a,l)}this.#Q??=this.#e.buffer(o,"internal",{size:80,usage:I.UNIFORM|I.COPY_DST});let c=new Float32Array(20);c.set(this.#Ue),c[16]=i,c[17]=r==="canvas"?0:1,c[18]=this.exposure,c[19]=this.#a==="aces"?2:this.#a==="reinhard"?1:0,o.queue.writeBuffer(this.#Q,0,c);let u=this.textureCube(t),h=t.id+":"+t.version;(!this.#Z||this.#Z.key!==h)&&(this.#Z={key:h,group:o.createBindGroup({layout:this.#ue,entries:[{binding:0,resource:{buffer:this.#Q}},{binding:1,resource:u.view},{binding:2,resource:u.sampler}]})}),e.setPipeline(l),e.setBindGroup(0,this.#Z.group),e.draw(3),this.#i.record(1),this.info.drawCalls++}get tiledLights(){return this.#c.tiledLights}set tiledLights(e){this.#c.tiledLights=!!e}get autoInstancing(){return this.#c.autoInstanceThreshold>1}set autoInstancing(e){this.#c.autoInstanceThreshold=e?8:0}measureFrame(e,t){if(this.#T)throw new P("WORLD3D_DISPOSED","renderer");return this.#i.capture(this.device,this.#b,e,t?.gpuTiming===!0)}pollFrameTimings(){this.#i.poll()}render(e,t,i){return this.#t?this.renderView(e,t,i):this.renderMeasuredView(e,t,i)}renderMeasuredView(e,t,i,n){let r=this.#i.current;if(!r)return this.renderView(e,t,i,n);r.view=n?"reflection":i?"offscreen":"main",r.viewIndex++;let o=performance.now();try{let a=this.renderView(e,t,i,n);return a&&n&&r.reflections.rendered++,a}finally{r.cpuMs+=performance.now()-o}}renderReflectionPass(e,t,i){return this.renderMeasuredView(e,t,i.target,i)}reuseReflection(e){let t=!this.#T&&!this.#b&&this.#D.get(e)?.version===e.version,i=this.#i.current;return t&&i&&i.reflections.reused++,t}renderView(e,t,i,n){if(this.#T)throw new P("WORLD3D_DISPOSED","renderer");if(this.#b)return!1;if(i&&Te(i),!n&&this.postProcess.enabled&&!this.#t)return this.renderPost(e,t,i);let r=this.device,o=this.#c,a=this.info,l=i?i.format!=="rgba16f"?"target":this.#h&&i===this.#s?.scene?"hdr-msaa":"hdr":"canvas";if(i?.isDisposed)throw new P("WORLD3D_DISPOSED","render target");let c=this.#o;this.#o=void 0,this.#ee=i,this.#a=Ae(xt(this.toneMapping,this.postProcess.enabled,n),i);let u=i!==void 0&&i===this.#s?.mask,h=!u&&this.shadowsEnabled&&(n?.shadows??!0);et(o,tt(this)),o.build(e,t,n,h),this.#W.begin(o,!n&&(!i||i===this.#s?.scene)),this.#C++,this.#E=0,a.frame=o.frame,a.drawCalls=a.triangles=0,a.visited=o.stats.visited,a.culled=o.stats.culled,a.lightsDropped=o.stats.lightsDropped;let d=this.ensureShadowAtlas(h),p=Mt(this.#S,o,this.#q,h,!0,this.#Ve,t);this.#ke=p.length;let g=e.environment&&!e.environment.isDisposed?this.textureCube(e.environment):void 0;St(this.#S,e,t,o,this.#Ve,{exposure:this.exposure,toneMapping:this.#a,environmentMaxMip:g?.maxMip??0}),this.#S[Pe.clipInfo+2]=this.viewport?this.viewport[2]:1,this.#S[Pe.clipInfo+3]=this.viewport?this.viewport[3]:1;{let b=i?i.width:this.#n.getCurrentTexture().width,w=i?i.height:this.#n.getCurrentTexture().height,_=this.viewport,$=_?Math.max(Math.round(_[2]*b),1):b,X=_?Math.max(Math.round(_[3]*w),1):w,J=_?Math.round(_[0]*b):0,Z=_?Math.max(w-Math.round(_[1]*w)-X,0):0,re=Dt(this.#S,this.#V,o.tiledPointLights,t.viewProjectionMatrix,$,X,!0,J,Z);re>0&&r.queue.writeBuffer(this.#g,0,this.#V),this.info.lightsTiled=re}r.queue.writeBuffer(this.#m,0,this.#S);let x=o.transparent.some(b=>b.material.softness>0),m=i?i.width:this.#n.getCurrentTexture().width,f=i?i.height:this.#n.getCurrentTexture().height;if(x&&(!this.#l||this.#l.texture.width!==m||this.#l.texture.height!==f)){let b=this.#e.prepare(()=>{let w=this.#e.texture(r,"targets",{size:[m,f],format:Xe,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING}),_=this.#e.buffer(r,"internal",{size:128,usage:I.UNIFORM|I.COPY_DST});return{texture:w,view:w.createView(),buffer:_,group:r.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:_}}]})}});this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=b,this.#Be++}this.#ye=x;let T=x?this.#l.view:d,D=(this.#De?"fallback|":"atlas|")+(g?e.environment.id+":"+e.environment.version:"-")+(x?"|d"+this.#Be:"");(!this.#G||this.#Ae!==D)&&(this.#G=r.createBindGroup({layout:this.#k,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:d},{binding:2,resource:this.#ve},{binding:3,resource:g?.view??this.#ge},{binding:4,resource:g?.sampler??this.#j},{binding:5,resource:this.#me},{binding:6,resource:this.#we},{binding:7,resource:T},{binding:8,resource:{buffer:this.#g}}]}),this.#Ae=D);let E=o.opaque.length*(x?2:1)+o.transparent.length;for(let b of p)for(let w of b.casters)E+=Array.isArray(w.material)?Math.max(w.geometry.groups.length,1):1;if(E>this.#K){let b=this.#K;for(;b<E;)b*=2;let w=new ArrayBuffer(b*K),_=new Float32Array(w),$=new Int32Array(w),{buffer:X,group:J}=this.#e.prepare(()=>{let Z=this.createObjectBuffer(b);return{buffer:Z,group:this.createObjectGroup(Z)}});this.#e.destroy(this.#_),this.#_=X,this.#be=J,this.#J=w,this.#je=_,this.#We=$,this.#K=b}let k=r.createCommandEncoder();if(p.length>0){this.resetPassState();let b=this.#i.begin(k,{colorAttachments:[],depthStencilAttachment:{view:d,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"shadow",this.#q,this.#q,"shadow",this.#i.current?p.map(w=>w.tile):void 0);for(let w of p){let _=this.#le[w.slot];if(!_){let $=this.#e.buffer(r,"shadows",{size:128,usage:I.UNIFORM|I.COPY_DST});_=this.#le[w.slot]={buffer:$,group:r.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:$}}]})}}r.queue.writeBuffer(_.buffer,0,w.matrix),b.setViewport(w.x,w.y,w.tile,w.tile,0,1),b.setScissorRect(w.x,w.y,w.tile,w.tile),b.setBindGroup(0,_.group);for(let $ of w.casters)this.drawDepth(b,$)}this.#i.end(b)}if(x){let b=this.#l;r.queue.writeBuffer(b.buffer,0,t.viewProjectionMatrix),r.queue.writeBuffer(b.buffer,64,t.viewMatrix),this.resetPassState();let w=this.#i.begin(k,{colorAttachments:[],depthStencilAttachment:{view:b.view,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"depth-prepass",m,f,"depth-prepass"),_=this.viewport;if(_){let X=Math.max(Math.round(_[2]*m),1),J=Math.max(Math.round(_[3]*f),1),Z=Math.min(Math.max(Math.round(_[0]*m),0),m-1),re=Math.min(Math.max(f-Math.round(_[1]*f)-J,0),f-1);w.setViewport(Z,re,Math.min(X,m-Z),Math.min(J,f-re),0,1)}w.setBindGroup(0,b.group);let $={fog:!1,environment:!1};for(let X of o.opaque)Re(X)&&this.draw(w,X,"scene-depth",$);this.#i.end(w)}let S=e.background,A=i?b=>b:ot,y=Array.isArray(S)?[A(S[0]),A(S[1]),A(S[2]),1]:[0,0,0,(i||this.#B)&&!S?0:1],O,C,M,R,z,G=v(b=>!c||!oe(b.material)?!0:(c.push(b),!1),"drawn");c&&(this.#A={fog:e.fog!==void 0,environment:g!==void 0});let W=o.transparent.some(b=>b.material.transmission>0&&b.material.shading==="standard"&&!(c&&oe(b.material))),j=this.autoClear?"clear":"load";if(i){let b=this.target(i),w=l==="hdr-msaa"?this.#r:void 0;if(O=w?{view:w.colorView,resolveTarget:b.colorView,clearValue:y,loadOp:j,storeOp:"store"}:{view:b.colorView,clearValue:y,loadOp:j,storeOp:"store"},C=w?w.depthView:b.depthView,z=b.color,M=i.width,R=i.height,!C)throw new P("WORLD3D_INPUT_INVALID","the WebGPU backend requires render targets with depth")}else{let b=this.#n.getCurrentTexture(),w=this.canvasAttachments(b),_=b.createView();O=w.color?{view:w.color,resolveTarget:_,clearValue:y,loadOp:j,storeOp:"store"}:{view:_,clearValue:y,loadOp:j,storeOp:"store"},C=w.depth,z=b,M=b.width,R=b.height}this.resetPassState();let F=u?"outline-mask":"color",U=i?.depthTexture||W?"store":"discard",B=this.#i.begin(k,{colorAttachments:[O],depthStencilAttachment:{view:C,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:U}},F,M,R,F),N=this.viewport,ie=v(()=>{if(!N)return;let b=Math.max(Math.round(N[2]*M),1),w=Math.max(Math.round(N[3]*R),1),_=Math.min(Math.max(Math.round(N[0]*M),0),M-1),$=Math.min(Math.max(R-Math.round(N[1]*R)-w,0),R-1),X=Math.min(b,M-_),J=Math.min(w,R-$);B.setViewport(_,$,X,J,0,1),B.setScissorRect(_,$,X,J)},"frame");ie();let Ze={fog:e.fog!==void 0,environment:g!==void 0};B.setBindGroup(0,this.#G);for(let b of o.opaque)G(b)&&this.draw(B,b,l,Ze);if(S instanceof pe&&!S.isDisposed&&(this.drawSkybox(B,S,e.backgroundIntensity,t,l),this.resetPassState(),B.setBindGroup(0,this.#G)),W){this.#i.end(B);let b=this.colorFormat(l),w=this.#Y.get(l);if(!w||w.texture.width!==M||w.texture.height!==R||w.texture.format!==b){this.#e.destroy(w?.texture);let _=this.#e.texture(r,"targets",{size:[M,R],format:b,usage:L.TEXTURE_BINDING|L.COPY_DST});this.#Y.set(l,w={texture:_,view:_.createView(),group:void 0,key:""})}(!w.group||w.key!==D)&&(w.group=r.createBindGroup({layout:this.#k,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:d},{binding:2,resource:this.#ve},{binding:3,resource:g?.view??this.#ge},{binding:4,resource:g?.sampler??this.#j},{binding:5,resource:w.view},{binding:6,resource:this.#we},{binding:7,resource:T},{binding:8,resource:{buffer:this.#g}}]}),w.key=D),k.copyTextureToTexture({texture:z},{texture:w.texture},[M,R]),B=this.#i.begin(k,{colorAttachments:[{...O,loadOp:"load"}],depthStencilAttachment:{view:C,depthLoadOp:"load",depthStoreOp:i?.depthTexture?"store":"discard"}},"color",M,R,"transmission"),ie(),this.resetPassState(),B.setBindGroup(0,w.group),this.#fe=!0}for(let b of o.transparent)G(b)&&this.draw(B,b,l,Ze);return this.#fe=!1,this.#i.end(B),this.#E>0&&r.queue.writeBuffer(this.#_,0,this.#J,0,this.#E*K),r.queue.submit([k.finish()]),this.#i.submitted(k),this.#ee=void 0,this.prune(o.frame),a.programs=this.#v.size,a.geometries=this.#M.size,a.textures=this.#w.size,a.shadowMaps=p.length,!0}renderPost(e,t,i){if(i?.isDisposed)throw new P("WORLD3D_DISPOSED","render target");let n=i?void 0:this.#n.getCurrentTexture(),r=i?i.width:n.width,o=i?i.height:n.height,a=this.#s??=this.#e.prepare(()=>new ge(this.device,this.#e,this.#i));a.scene.setSize(Math.max(r,1),Math.max(o,1));let l=this.postProcess.msaa?this.multisample(a.scene.width,a.scene.height):void 0;l||this.releaseMultisample(),this.info.postSamples=l?.samples??1;let c;if(At(this.postProcess)){a.mask.setSize(Math.max(r,1),Math.max(o,1));let x={layerMask:t.layerMask,override:e.overrideMaterial,background:e.background};t.layerMask=this.postProcess.outlineLayers,e.overrideMaterial=a.maskMaterial,e.background=[0,0,0],this.#t=!0;let m={...this.info};try{this.render(e,t,a.mask)&&(c=this.target(a.mask).colorView)}finally{this.#t=!1,t.layerMask=x.layerMask,e.overrideMaterial=x.override,e.background=x.background,Object.assign(this.info,m)}}let u=this.#u;u.length=0,this.#o=u,this.#t=!0,this.#h=l!==void 0;try{if(!this.render(e,t,a.scene))return u.length=0,!1}finally{this.#o=void 0,this.#t=!1,this.#h=!1}let h=this.device.createCommandEncoder();l&&this.resolveDepth(h,l.depthView,this.target(a.scene).depthView,r,o);let d=i?this.target(i).colorView:n.createView(),p=i?i.format==="rgba16f"?te:He:this.#d,g=this.target(a.scene);this.info.drawCalls+=a.run(h,g.colorView,g.depthView,c,Tt(t),r,o,d,p,i!==void 0,Et(this.postProcess,l?.samples??1,this.#$),i?.format==="rgba16f"?"none":this.toneMapping);try{u.length>0&&this.drawAfterPost(h,u,d,g.depthView,i)}finally{u.length=0}return this.device.queue.submit([h.finish()]),this.#i.submitted(h),!0}drawAfterPost(e,t,i,n,r){let o=r?r.format==="rgba16f"?"hdr":"target":"canvas-single";this.#ee=r,this.#C++,this.#E=0,this.resetPassState();let a=this.#i.begin(e,{colorAttachments:[{view:i,loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:n,depthLoadOp:"load",depthStoreOp:"discard"}},"color",r?.width??this.canvas.width,r?.height??this.canvas.height,"after-post"),l=this.viewport;if(l){let c=r?r.width:this.#n.getCurrentTexture().width,u=r?r.height:this.#n.getCurrentTexture().height,h=Math.max(Math.round(l[2]*c),1),d=Math.max(Math.round(l[3]*u),1),p=Math.min(Math.max(Math.round(l[0]*c),0),c-1),g=Math.min(Math.max(u-Math.round(l[1]*u)-d,0),u-1),x=Math.min(h,c-p),m=Math.min(d,u-g);a.setViewport(p,g,x,m,0,1),a.setScissorRect(p,g,x,m)}a.setBindGroup(0,this.#G);try{for(let c of t)this.draw(a,c,o,this.#A)}finally{this.#i.end(a),this.#ee=void 0}this.#E>0&&this.device.queue.writeBuffer(this.#_,0,this.#J,0,this.#E*K)}prune(e){if(e%Ke===0){for(let[t,i]of this.#L)e-i.lastFrame<Ke||(this.#e.destroy(i.gpu?.buffer),this.#L.delete(t));for(let[t,i]of this.#z)e-i.lastFrame<Ke||(this.#e.destroy(i.buffer),this.#z.delete(t))}}async readRenderTargetPixels(e){if(e.format==="rgba16f")throw new P("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");if(this.#T)throw new P("WORLD3D_DISPOSED","renderer");if(this.#b)throw new P("WORLD3D_CONTEXT_LOST","readback");let t=this.device,i=this.target(e),n=e.width,r=e.height,o=Math.ceil(n*4/256)*256,a=this.#e.buffer(t,"readback",{size:o*r,usage:I.COPY_DST|I.MAP_READ});try{let l=t.createCommandEncoder();l.copyTextureToBuffer({texture:i.color},{buffer:a,bytesPerRow:o,rowsPerImage:r},[n,r]),t.queue.submit([l.finish()]),await a.mapAsync(Bi);let c=new Uint8Array(a.getMappedRange()),u=new Uint8Array(n*r*4);for(let h=0;h<r;h++)u.set(c.subarray(h*o,h*o+n*4),h*n*4);return a.unmap(),u}catch(l){throw new P("WORLD3D_RESOURCE_FAILED","render target readback",l)}finally{this.#e.destroy(a)}}dispose(){if(!this.#T){this.#T=!0,this.cancelCompilation(),this.#pe=new WeakMap,this.resetPassState(),this.#Ie(),this.#i.reset(!1),this.#W.clear(!1),this.#c.clear(),this.#s?.dispose(),this.#s=void 0,this.releaseMultisample(),this.#y=void 0;for(let e of[...this.#M.keys()])this.#M.get(e).unsubscribe(),this.releaseGeometry(e);for(let e of this.#w.values())e.unsubscribe(),this.#e.destroy(e.texture);for(let e of this.#D.values())e.unsubscribe(),this.#e.destroy(e.color),this.#e.destroy(e.depth);for(let e of this.#I.values())e.unsubscribe(),this.#e.destroy(e.buffer);for(let e of this.#L.values())this.#e.destroy(e.gpu?.buffer);for(let e of this.#z.values())this.#e.destroy(e.buffer);for(let e of this.#F.values())this.#e.destroy(e);this.#F.clear();for(let e of this.#le)this.#e.destroy(e?.buffer);this.#w.clear(),this.#D.clear(),this.#I.clear(),this.#L.clear(),this.#z.clear(),this.#v.clear(),this.#ce.clear(),this.#e.destroy(this.#m),this.#e.destroy(this.#g),this.#e.destroy(this.#_),this.#e.destroy(this.#Q),this.#e.destroy(this.#oe),this.#e.destroy(this.#ae),this.#e.destroy(this.#Re),this.#e.destroy(this.#Le),this.#e.destroy(this.#ne?.texture),this.#ne=void 0;for(let e of this.#Y.values())this.#e.destroy(e.texture);this.#Y.clear(),this.#e.destroy(this.#X),this.#e.destroy(this.#N),this.#e.destroy(this.#U),this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=void 0;try{this.#n.unconfigure()}catch{}this.#O&&this.device.destroy()}}};async function zs(s){let e=s?.canvas;if(!e||typeof e.getContext!="function")throw new P("WORLD3D_INPUT_INVALID","canvas");if(s.device)return new ve(s,s.device,!1);let t=await di(s.powerPreference);try{return new ve(s,t,!0)}catch(i){throw t.destroy(),i}}v(zs,"createWebGPURenderer3D");export{ve as WebGPURenderer3D,zs as createWebGPURenderer3D};
