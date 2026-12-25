/*! Wulin / Egret Rebuild (Apache-2.0). Original modules, licenses and notices in src/ and vendor/. */
import{Aa as Ae,Ba as ke,Ca as Pe,Da as _e,F as we,G as O,Ia as Ue,Ja as Te,Oa as H,Pa as Le,a as N,ha as V,oa as be,p as X,pa as De,q as xe,qa as Se,s as ye,t as ge,wa as Me,ya as Y}from"./part-chunk-QSQYVEU2.js";function Mt(e){return e!==void 0&&/\bdiscard\b/.test(e)}function At(e,t){return t?.format==="rgba16f"?"none":e}function kt(e,t,r){return r?r.toneMapping??(t?"none":e):e}function Pt(e){return!e.toneMapped&&(e.depthTest||e.isTransparent||e.transmission>0)}var _t=360,Je=Object.freeze({viewProjection:0,view:16,cameraPosition:32,fogColor:36,fogParams:40,ambient:44,hemisphereSky:48,hemisphereGround:52,lightCounts:56,directionalDirection:60,directionalColor:76,pointPosition:92,pointColor:124,spotPosition:156,spotDirection:172,spotColor:188,spotCone:204,shadowMatrix:220,shadowRect:284,shadowParams:300,output:316,cascadeSplits:320,cascadeInfo:324,pointShadow:328,clipPlanes:332,clipInfo:348,tileGrid:352,tileInfo:356}),c=Je;function Ut(e,t,r,o,n,s){e.set(r.viewProjectionMatrix,c.viewProjection),e.set(r.viewMatrix,c.view),e.set(r.matrixWorld.subarray(12,15),c.cameraPosition);let i=t.fog;e.fill(0,c.fogColor,c.fogParams+4),i&&(e.set(i.color,c.fogColor),i.kind==="linear"?(e[c.fogParams]=1,e[c.fogParams+1]=i.near,e[c.fogParams+2]=i.far):(e[c.fogParams]=2,e[c.fogParams+1]=i.density)),e.set(o.ambient,c.ambient),e.set(o.hemisphereSky,c.hemisphereSky),e.set(o.hemisphereGround,c.hemisphereGround),e[c.lightCounts]=o.directionalLights.length,e[c.lightCounts+1]=o.pointLights.length,e[c.lightCounts+2]=o.spotLights.length,e[c.lightCounts+3]=r.projectionMatrix[15]===1?1:0,e[c.pointShadow+2]=r.projectionMatrix[10],e[c.pointShadow+3]=r.projectionMatrix[14];let l=(a,f)=>{let m=a.matrixWorld,b=-m[8],y=-m[9],d=-m[10],S=Math.hypot(b,y,d)||1;e[f]=b/S,e[f+1]=y/S,e[f+2]=d/S},p=(a,f)=>{e[f]=a.color[0]*a.intensity,e[f+1]=a.color[1]*a.intensity,e[f+2]=a.color[2]*a.intensity};o.directionalLights.forEach((a,f)=>{l(a,c.directionalDirection+f*4),e[c.directionalDirection+f*4+3]=n.get(a)??-1,p(a,c.directionalColor+f*4)}),o.pointLights.forEach((a,f)=>{e.set(a.matrixWorld.subarray(12,15),c.pointPosition+f*4),e[c.pointPosition+f*4+3]=a.range,p(a,c.pointColor+f*4)}),o.spotLights.forEach((a,f)=>{e.set(a.matrixWorld.subarray(12,15),c.spotPosition+f*4),e[c.spotPosition+f*4+3]=a.range,l(a,c.spotDirection+f*4),e[c.spotDirection+f*4+3]=n.get(a)??-1,p(a,c.spotColor+f*4);let m=Math.min(Math.max(a.angle,.001),Math.PI/2),b=m*(1-Math.min(Math.max(a.penumbra,0),1));e[c.spotCone+f*4]=Math.cos(m),e[c.spotCone+f*4+1]=Math.max(Math.cos(b),Math.cos(m)+1e-4)});let v=t.clippingPlanes,u=Math.min(v.length,4);for(let a=0;a<u;a++)e.set(v[a],c.clipPlanes+a*4);e[c.clipInfo]=u,e[c.output]=t.environmentIntensity,e[c.output+1]=s.environmentMaxMip,e[c.output+2]=s.exposure,e[c.output+3]=s.toneMapping==="aces"?2:s.toneMapping==="reinhard"?1:0}function Tt(e,t,r,o,n,s,i){e.fill(0,c.cascadeSplits,c.pointShadow+2),e[c.cascadeInfo]=-1,e[c.pointShadow]=-1;let l=Y(t),p=l==="low"?256:l==="medium"?512:r>>1,v=Le(t,r,o,i,s,p,Ae(t));for(let{slot:u,x:a,y:f,tile:m,matrix:b,bias:y,normalBias:d,radiusPixels:S}of v.tiles)e.set(b,c.shadowMatrix+u*16),e[c.shadowRect+u*4]=a/r,e[c.shadowRect+u*4+1]=(n?f+m:f)/r,e[c.shadowRect+u*4+2]=m/r,e[c.shadowRect+u*4+3]=(n?-m:m)/r,e[c.shadowParams+u*4]=y,e[c.shadowParams+u*4+1]=d,e[c.shadowParams+u*4+2]=S/r,e[c.shadowParams+u*4+3]=0;if(v.cascade){let{index:u,splits:a,blend:f}=v.cascade;for(let m=0;m<a.length;m++)e[c.cascadeSplits+m]=a[m];e[c.cascadeInfo]=u,e[c.cascadeInfo+1]=a.length,e[c.cascadeInfo+2]=f}return v.point&&(e[c.pointShadow]=v.point.index,e[c.pointShadow+1]=v.point.slot),v.tiles}var Qe=Object.freeze({width:512,rows:17,maxLights:256,headerBase:512,maxTiles:4096,indexBase:4608,maxIndices:16384,maxPerTile:32});function Lt(e,t,r,o,n,s,i,l=0,p=0){let v=Qe,u=Math.min(r.length,v.maxLights);if(u===0||!(n>0)||!(s>0))return e.fill(0,c.tileGrid,c.tileInfo+4),0;let a=32;for(;Math.ceil(n/a)*Math.ceil(s/a)>v.maxTiles;)a*=2;let f=Math.ceil(n/a),m=Math.ceil(s/a),b=f*m,y=Array.from({length:b},()=>[]),d=o;for(let x=0;x<u;x++){let D=r[x],P=D.matrixWorld,_=P[12],U=P[13],le=P[14],T=D.range;t[x*8]=_,t[x*8+1]=U,t[x*8+2]=le,t[x*8+3]=T,t[x*8+4]=D.color[0]*D.intensity,t[x*8+5]=D.color[1]*D.intensity,t[x*8+6]=D.color[2]*D.intensity,t[x*8+7]=0;let G=1/0,W=1/0,R=-1/0,E=-1/0,fe=!1,pe=!1;for(let A=0;A<8;A++){let L=_+(A&1?T:-T),z=U+(A&2?T:-T),q=le+(A&4?T:-T),K=d[3]*L+d[7]*z+d[11]*q+d[15];if(K<=1e-6){fe=!0;continue}pe=!0;let he=(d[0]*L+d[4]*z+d[8]*q+d[12])/K,de=(d[1]*L+d[5]*z+d[9]*q+d[13])/K;G=Math.min(G,he),R=Math.max(R,he),W=Math.min(W,de),E=Math.max(E,de)}if(!pe||(fe&&(G=-1,W=-1,R=1,E=1),R<-1||G>1||E<-1||W>1))continue;let Ze=Math.max(0,Math.floor((Math.max(G,-1)+1)/2*n/a)),qe=Math.min(f-1,Math.floor((Math.min(R,1)+1)/2*n/a)),ve=Math.max(W,-1),me=Math.min(E,1),Ke=(i?1-me:1+ve)*.5*s,Xe=(i?1-ve:1+me)*.5*s,He=Math.floor(Ke/a),$e=Math.min(m-1,Math.floor(Xe/a));for(let A=He;A<=$e;A++)for(let L=Ze;L<=qe;L++){let z=y[A*f+L];z.length<v.maxPerTile&&z.push(x)}}let S=0;for(let x=0;x<b;x++){let D=y[x],P=Math.min(D.length,v.maxIndices-S),_=(v.headerBase+x)*4;t[_]=S,t[_+1]=P,t[_+2]=t[_+3]=0;for(let U=0;U<P;U++)t[v.indexBase*4+S+U]=D[U];S+=P}return e[c.tileGrid]=f,e[c.tileGrid+1]=m,e[c.tileGrid+2]=a,e[c.tileGrid+3]=l,e[c.tileInfo]=u,e[c.tileInfo+1]=v.headerBase,e[c.tileInfo+2]=v.indexBase,e[c.tileInfo+3]=p,u}var Z=1024*1024,$=64*Z,et=48*Z,Oe=96*Z,ze=8*Z;function Q(e,t,r,o){let n=O(o),s=n?4:1,i=n?we[o.format]:4,l=0;for(let p=0;p<r;p++)l+=Math.ceil(e/s)*Math.ceil(t/s)*i,e=Math.max(1,e>>1),t=Math.max(1,t>>1);return l}function Be(e,t){let r=e.source;return e.version===1&&t<=ze&&!e.flipY&&Pe(e)&&O(r)&&r.levels.length>1&&r.width>=512&&r.height>=512&&r.width%16===0&&r.height%16===0}function J(e){let t=e.texture.source;if(!O(t)||t.width!==e.width||t.height!==e.height||t.format!==e.format||t.levels.length!==e.levels)return!1;for(let r=0;r<e.levels;r++){let o=t.levels[r];if(!(o instanceof Uint8Array)||!(o.buffer instanceof ArrayBuffer)||"resizable"in o.buffer&&o.buffer.resizable===!0||o.byteLength!==Q(Math.max(1,e.width>>r),Math.max(1,e.height>>r),1,t))return!1}return!0}var tt=ke,Ie=class{owner;prepare;evict;#n=new Map;#t;#e=0;#s=0;#i=0;#o=!1;#r={residentBytes:0,fullBytes:0,pendingBytes:0,peakBytes:0,replacementUploadBytes:0,replacements:0,failures:0,evictions:0};constructor(t,r,o){this.owner=t,this.prepare=r,this.evict=o}get info(){let t=this.#r;return Object.freeze({get residentBytes(){return t.residentBytes},get fullBytes(){return t.fullBytes},get peakBytes(){return t.peakBytes},get pendingBytes(){return t.pendingBytes},get replacementUploadBytes(){return t.replacementUploadBytes},get replacements(){return t.replacements},get failures(){return t.failures},get evictions(){return t.evictions}})}register(t,r,o,n,s){r.bytes&&this.release(t,r),r.bytes=Q(o,n,s,t.source),r.firstMip=0,r.revision=++this.#i;let i=this.#r;i.residentBytes+=r.bytes,i.fullBytes+=r.bytes,i.peakBytes=Math.max(i.peakBytes,i.residentBytes+i.pendingBytes),Be(t,r.bytes)&&O(t.source)&&this.#n.set(t,{texture:t,entry:r,full:r.bytes,width:o,height:n,levels:s,format:t.source.format,seen:this.#e,protectedUntil:-1,retry:0})}release(t,r){this.#t?.page.texture===t&&this.finish(!1);let o=this.#n.get(t);this.#r.fullBytes-=o?.full??r.bytes,this.#r.residentBytes-=r.bytes,this.#n.delete(t),r.bytes=0}clear(t){t||this.finish(!1),this.#t=void 0,this.#n.clear(),this.#o=!1;let r=this.#r;for(let o of Object.keys(r))r[o]=0}begin(t,r){if(!this.#n.size)return;let o=this.#r;if(o.fullBytes<=et?this.#o=!1:o.residentBytes>$&&(this.#o=!0),!this.#t&&o.residentBytes===o.fullBytes&&(o.residentBytes<=$||Y(this.owner)==="high"))return;this.#s=this.#e+1,r&&this.#e++;for(let i of t.opaque)this.observe(i.material,t);for(let i of t.transparent)this.observe(i.material,t);for(let i of t.shadowCasters){let l=i.material;if(Array.isArray(l))for(let p of l)this.observe(p,t);else this.observe(l,t)}if(!r)return;if(this.#t){let{page:i,first:l,started:p,candidate:v}=this.#t;if(i.seen!==this.#e||this.desired(i)!==l||o.residentBytes+o.pendingBytes>Oe)this.finish(!1);else{let u;try{u=v.poll()}catch{u="failed"}if(u==="pending"&&this.#e-p<120)return;u==="ready"&&!J(i)&&(u="failed"),u!=="ready"&&this.failed(i),this.finish(u==="ready")}}let n,s=0;for(let i of this.#n.values()){if(i.seen!==this.#e){if(this.#o&&this.#e-i.seen>120&&i.retry<=this.#e&&i.texture.version===1){if(!J(i)){i.retry=this.#e+120;continue}this.evict(i.texture),o.evictions++;return}continue}if(i.retry>this.#e)continue;let l=this.desired(i);if(l===i.entry.firstMip)continue;let p=l<i.entry.firstMip;if(!(!p&&o.residentBytes<=$)&&(p||!n||i.full>n.full)&&(n=i,s=l,p))break}n&&this.start(n,s)}observe(t,r){let o=tt(t,r);if(this.use(t.map,o),this.use(t.normalMap,o),this.use(t.metallicRoughnessMap,o),this.use(t.occlusionMap,o),this.use(t.emissiveMap,o),this.use(t.lightMap,o),this.use(t.reflectionMap,!1),t.splat){for(let n of t.splat.layers)this.use(n,o);this.use(t.splat.weights,!1)}}use(t,r){if(!t)return;let o=this.#n.get(t);o&&(o.seen=this.#s,r||(o.protectedUntil=this.#s+8))}desired(t){let{texture:r,entry:o,full:n}=t;if(r.version!==1||r.isDisposed)return o.firstMip;let s=r.source;return!this.#o||this.#e<=t.protectedUntil||!Be(r,n)||!O(s)?0:_e(this.owner,s.width,s.height,s.levels.length-1)}start(t,r){let o=t.texture.source;if(!O(o))return;let n=this.#r,s=o.width>>r,i=o.height>>r,l=Q(s,i,o.levels.length-r,o);if(!(l>ze||n.residentBytes+l>Oe)){if(!J(t)){this.failed(t);return}try{let p=this.prepare(t.texture,{width:s,height:i,levels:o.levels.slice(r),format:o.format});n.pendingBytes=l,n.peakBytes=Math.max(n.peakBytes,n.residentBytes+l),n.replacementUploadBytes+=l,this.#t={page:t,first:r,bytes:l,candidate:p,started:this.#e}}catch{this.failed(t)}}}failed(t){this.#r.failures++,t.retry=this.#e+120}finish(t){if(!this.#t)return;let{page:r,first:o,bytes:n,candidate:s}=this.#t;this.#t=void 0;let i=this.#r;i.pendingBytes=0,s.finish(t),t&&(i.residentBytes+=n-r.entry.bytes,r.entry.bytes=n,r.entry.firstMip=o,r.entry.revision=++this.#i,i.replacements++)}};var B=1,k=2,C=3,We=4,rt=2;function Nt(e,t){let r=V(t);if(r||t!==e.matrixWorld)return r||0;let o=1;for(let n=e;n&&o;n=n.parent){let s=n.scale;o*=Math.sign(s[0]*s[1]*s[2])}return o*rt}function Vt(e,t,r){if(Math.abs(r)===1)return ge(e,t);let o=r<0?-1:1;for(let n=0;n<3;n++){let s=(n+1)%3*4,i=(n+2)%3*4;e[n*3]=o*(t[s+1]*t[i+2]-t[s+2]*t[i+1]),e[n*3+1]=o*(t[s+2]*t[i]-t[s]*t[i+2]),e[n*3+2]=o*(t[s]*t[i+1]-t[s+1]*t[i])}return e}function Yt(e,t){return(e?-1:1)*(t?2:1)}function I(e,t,r,o=0){for(let n=t;n<r&&(o&C)!==C;n++){let s=V(e,n*16);s>0?o|=B:s<0?o|=k:s===0&&(o|=We)}return o}function ee(e,t){if(!e||!t)return e||t;let r=(t&B)<<1|(t&k)>>1;return(e|t)&We|(e&B?t&C:0)|(e&k?r:0)}function te(e){return(e&k)!==0&&e!==k}var Ce=new WeakMap;function je(e){let t=De(e),{matrices:r,colors:o}=t,n=Se(e),s=Ce.get(e);if(!s){let i=I(e.instanceMatrices,0,n);return Ce.set(e,{matrices:r,colors:o,count:n,seen:i}),i}if(s.count!==n||s.matrices!==r){let i=s.count===n&&!te(s.seen)?be(t,s.matrices,s.colors):void 0;if(i)for(let l of i){let p=l>>1;(l&1)===0&&p<n&&(s.seen=I(e.instanceMatrices,p,p+1,s.seen))}(!i||te(s.seen))&&(s.seen=I(e.instanceMatrices,0,n)),s.count=n,s.matrices=r}return s.colors=o,s.seen}var Fe=new WeakMap;function nt(e){let t=Fe.get(e);return t||Fe.set(e,t={version:-1,seen:0}),t.version!==e.version&&(t.version=e.version,t.seen=I(e.boneMatrices,0,e.bones.length)),t.seen}function re(e){let t=xe(new Float32Array(16),e.position,e.quaternion,e.scale);return e.parent?X(new Float32Array(16),re(e.parent),t):t}function ot(e){let{bones:t,inverseBindMatrices:r}=e,o=new Float32Array(t.length*16);return t.forEach((n,s)=>X(o.subarray(s*16,s*16+16),re(n),r.subarray(s*16,s*16+16))),I(o,0,t.length)}var Ge=new WeakMap;function st(e){let t=Ge.get(e);if(t===void 0){t=0;for(let r=1;r<e.frameCount&&(t&C)!==C;r++)t=I(e.data,r*e.stride,r*e.stride+e.boneCount,t);Ge.set(e,t)}return t}var it=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Zt(e){return e instanceof H&&e.space==="world"?it:e.matrixWorld}function qt(e,t){return e.side!=="double"&&t==="triangles"&&!e.wireframe&&!e.billboard&&!e.screenSpace}function Kt(e,t,r=!1){if(e instanceof H)return B;if(!t){let n=V(r?re(e):e.matrixWorld);if(!n)return B;if(n<0&&e instanceof Te&&Ue(e)&&!je(e))return k}let o=e.isInstanced?je(e):B;if(t){let n=e.skeleton;o=ee(o,r?ot(n):nt(n)),o=ee(o,I(e.bindMatrix,0,1))}else e instanceof Me&&(o=ee(o,st(e.animations)));return te(o)?C:o===k?k:B}var Re=new WeakMap,Ee=new WeakMap,ct=0,at=0;function ut(e){if(!e)return 0;let t=Ee.get(e);return t===void 0&&Ee.set(e,t=++at),t}function Ht(e){let t=e.index,r=ut(t),o=t?t.version:0,n=e.drawCount,s=e.version,i=Re.get(e);return(!i||i.index!==r||i.indexVersion!==o||i.drawCount!==n||i.geometryVersion!==s)&&(i={index:r,indexVersion:o,drawCount:n,geometryVersion:s,revision:++ct},Re.set(e,i)),i.revision}function $t(e,t){let r=e.index?.data,o=Math.floor(e.drawCount/3),n=t?new Uint32Array(o*6):new Uint16Array(o*6);for(let s=0,i=0;s<o;s++,i+=6){let l=r?r[s*3]:s*3,p=r?r[s*3+1]:s*3+1,v=r?r[s*3+2]:s*3+2;n[i]=l,n[i+1]=p,n[i+2]=p,n[i+3]=v,n[i+4]=v,n[i+5]=l}return n}function tr(e){if(!e||typeof e.key!="string"||e.key.length===0||/[\s|/]/.test(e.key))throw new N("WORLD3D_INPUT_INVALID","post key");if(e.glsl===void 0&&e.wgsl===void 0&&e.msl===void 0)throw new N("WORLD3D_INPUT_INVALID","post source");let t=new Float32Array(16);return e.uniforms&&t.set(Array.from(e.uniforms).slice(0,16)),Object.freeze({key:e.key,...e.glsl===void 0?{}:{glsl:e.glsl},...e.msl===void 0?{}:{msl:e.msl},...e.wgsl===void 0?{}:{wgsl:e.wgsl},uniforms:t})}function rr(e){let t=new Float32Array(16);if(!ye(t,e.projectionMatrix))throw new N("WORLD3D_INPUT_INVALID","post-processing projection is singular");return{inverseProjection:t}}function nr(e){return e.outlineLayers!==0&&e.outlineThickness>0}var or=48;function sr(e,t,r,o,n,s,i,l,p){e.fill(0),e.set(t,0),e.set(r,4),e[9]=n?1:0,e[10]=1/s,e[11]=1/i,l&&e.set(l.uniforms,12),p&&(e.set(p.outlineColor,28),e[31]=p.outlineThickness),e.set(o.inverseProjection,32)}var lt=Object.freeze({maxBloomLevels:8});function ir(){return{enabled:!1,bloom:!0,bloomThreshold:1,bloomKnee:.5,bloomIntensity:.6,bloomLevels:5,fxaa:!0,msaa:!1,saturation:1,contrast:1,brightness:1,vignette:0,ssao:!1,ssaoRadius:.5,ssaoIntensity:1,ssaoBias:.025,dof:!1,dofFocus:10,dofRange:3,dofRadius:6,custom:void 0,outlineLayers:0,outlineColor:[1,.6,.1],outlineThickness:2}}function cr(e,t,r){return!e.msaa||t>1||e.fxaa?e:(Object.assign(r,e),r.fxaa=!0,r)}function ar(e,t,r){if(!e.bloom||!(e.bloomIntensity>0))return 0;let o=Math.min(Math.max(Math.floor(e.bloomLevels)||1,1),lt.maxBloomLevels),n=0,s=t,i=r;for(;n<o&&s>=4&&i>=4;)s>>=1,i>>=1,n++;return n}function ur(e,t,r,o,n){e[0]=r>0?t.bloomIntensity/r:0,e[1]=o==="aces"?2:o==="reinhard"?1:0,e[2]=n?1:0,e[3]=Math.min(Math.max(t.vignette,0),1),e[4]=Math.max(t.saturation,0),e[5]=Math.max(t.contrast,0),e[6]=Math.max(t.brightness,0),e[7]=0}var lr=`#version 300 es
out vec2 vUv;
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,j=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec4 uA; // per pass, see below
uniform vec4 uB;
`,ne=`
uniform highp sampler2D uDepth;
uniform mat4 uInverseProjection;
uniform vec4 uFlags;       // y: ambient occlusion on; z, w: texel size
/** Stored depth, 0 at the near plane and 1 at the far plane. */
float rawDepth(vec2 uv) {
    ivec2 size = textureSize(uDepth, 0);
    return texelFetch(uDepth, clamp(ivec2(uv * vec2(size)), ivec2(0), size - 1), 0).r;
}
vec3 unprojectDepth(vec2 uv, float depth) {
    vec4 view = uInverseProjection * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    return view.xyz / view.w;
}
/** Distance from the camera plane, in world units. */
float sceneDepth(vec2 uv) { return -unprojectDepth(uv, rawDepth(uv)).z; }
`,fr=j+ne+`
vec3 viewPosition(vec2 uv) {
    return unprojectDepth(uv, rawDepth(uv));
}
void main() {
    float depth = rawDepth(vUv);
    vec3 p = unprojectDepth(vUv, depth);
    // The surface normal comes from neighbouring depths, so no extra buffer is needed.
    vec3 n = normalize(cross(dFdx(p), dFdy(p)));
    // Derivatives above need the entire quad. Sky pixels need no neighbourhood taps.
    if (depth >= 0.99999) {
        outColor = vec4(1.0);
        return;
    }
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    // The view-space length of one texel gives a local search radius for any projection.
    vec2 texel = uFlags.zw;
    vec2 viewStep = vec2(length(unprojectDepth(vUv + vec2(texel.x, 0.0), depth) - p),
        length(unprojectDepth(vUv + vec2(0.0, texel.y), depth) - p));
    vec2 radiusUv = uA.x * texel / max(viewStep, vec2(0.000001));
    float occlusion = 0.0, reach = uA.x * uA.x;
    for (int i = 0; i < 12; i++) {
        float angle = noise + float(i) * 2.399963;
        vec3 v = viewPosition(vUv + vec2(cos(angle), sin(angle)) * ((float(i) + 0.5) / 12.0) * radiusUv) - p;
        float d2 = dot(v, v);
        occlusion += max(dot(n, v) * inversesqrt(d2 + 0.000001) - uA.z, 0.0) / (1.0 + d2 / reach) * step(d2, reach * 4.0);
    }
    float open = clamp(1.0 - uA.y * occlusion / 12.0 * 2.5, 0.0, 1.0);
    outColor = vec4(vec3(open), 1.0);
}`,pr=j+`
void main() {
    vec3 c = texture(uSource, vUv).rgb * 4.0;
    c += texture(uSource, vUv + uA.xy).rgb + texture(uSource, vUv - uA.xy).rgb;
    c += texture(uSource, vUv + vec2(uA.x, -uA.y)).rgb + texture(uSource, vUv + vec2(-uA.x, uA.y)).rgb;
    c *= 0.125;
    if (uB.x > 0.5) {
        // Clamp runaway highlights so single pixels cannot flicker across the whole pyramid.
        c = min(c, vec3(64.0));
        float brightness = max(c.r, max(c.g, c.b)), knee = uA.z * uA.w;
        float soft = clamp(brightness - uA.z + knee, 0.0, 2.0 * knee);
        soft = soft * soft / (4.0 * knee + 0.0001);
        c *= max(soft, brightness - uA.z) / max(brightness, 0.0001);
    }
    outColor = vec4(c, 1.0);
}`,vr=j+`
void main() {
    vec2 h = uA.xy;
    vec3 c = texture(uSource, vUv + vec2(-2.0 * h.x, 0.0)).rgb + texture(uSource, vUv + vec2(2.0 * h.x, 0.0)).rgb
        + texture(uSource, vUv + vec2(0.0, 2.0 * h.y)).rgb + texture(uSource, vUv + vec2(0.0, -2.0 * h.y)).rgb;
    c += 2.0 * (texture(uSource, vUv + vec2(-h.x, h.y)).rgb + texture(uSource, vUv + vec2(h.x, h.y)).rgb
        + texture(uSource, vUv + vec2(h.x, -h.y)).rgb + texture(uSource, vUv + vec2(-h.x, -h.y)).rgb);
    outColor = vec4(c / 12.0, 1.0);
}`,mr=j+ne+`
float blurRadius(vec2 uv) { return clamp((abs(sceneDepth(uv) - uA.x) - uA.y) / max(uA.y, 0.001), 0.0, 1.0) * uA.z; }
void main() {
    vec4 center = texture(uSource, vUv);
    float radius = blurRadius(vUv);
    vec3 sum = center.rgb;
    float weight = 1.0;
    // A sharp pixel gathers nothing, so focused objects keep crisp edges against a blurred backdrop.
    if (radius > 0.5) {
        for (int i = 0; i < 16; i++) {
            float angle = float(i) * 2.399963;
            vec2 uv = vUv + vec2(cos(angle), sin(angle)) * sqrt((float(i) + 0.5) / 16.0) * radius * uFlags.zw;
            // Sharp neighbours contribute little, which keeps them from smearing into the blur.
            float w = mix(0.15, 1.0, clamp(blurRadius(uv) / radius, 0.0, 1.0));
            sum += texture(uSource, uv).rgb * w;
            weight += w;
        }
    }
    outColor = vec4(sum / weight, center.a);
}`;function hr(e){return j.replace(`#version 300 es
`,`#version 300 es
`+(e===void 0?"":`#define CUSTOM_POST
`))+ne+`
uniform sampler2D uBloom;
uniform sampler2D uAo;
uniform sampler2D uMask;
uniform vec4 uOutline; // rgb and width in pixels; 0 width is off
float maskAt(vec2 uv) { return texture(uMask, uv).r; }
vec3 sceneColor(vec2 uv) { return texture(uSource, uv).rgb; }
#ifdef CUSTOM_POST
uniform vec4 uPostCustom[4];
${e??""}
#endif
void main() {
    vec4 scene = texture(uSource, vUv);
    vec3 c = scene.rgb;
    if (uFlags.y > 0.5) {
        // Five taps hide the per-pixel sampling pattern of the occlusion pass.
        vec2 t = uFlags.zw * 1.5;
        c *= 0.2 * (texture(uAo, vUv).r + texture(uAo, vUv + t).r + texture(uAo, vUv - t).r + texture(uAo, vUv + vec2(t.x, -t.y)).r + texture(uAo, vUv + vec2(-t.x, t.y)).r);
    }
    if (uA.x > 0.0) c += texture(uBloom, vUv).rgb * uA.x;
    #ifdef CUSTOM_POST
    c = max(customPost(c, vUv), vec3(0.0));
    #endif
    c *= uB.z;
    if (uA.y > 1.5) c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
    else if (uA.y > 0.5) c = c / (1.0 + c);
    c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uB.x);
    c = (c - 0.18) * uB.y + 0.18;
    c *= 1.0 - uA.w * smoothstep(0.3, 0.75, distance(vUv, vec2(0.5)));
    c = clamp(c, 0.0, 1.0);
    if (uOutline.w > 0.0) {
        // The outline is where the mask is present nearby but not at this pixel.
        vec2 t = uFlags.zw * uOutline.w, d = t * 0.7071;
        float around = max(max(maskAt(vUv + vec2(t.x, 0.0)), maskAt(vUv - vec2(t.x, 0.0))), max(maskAt(vUv + vec2(0.0, t.y)), maskAt(vUv - vec2(0.0, t.y))));
        around = max(around, max(max(maskAt(vUv + d), maskAt(vUv - d)), max(maskAt(vUv + vec2(d.x, -d.y)), maskAt(vUv + vec2(-d.x, d.y)))));
        c = mix(c, uOutline.rgb, clamp(around - maskAt(vUv), 0.0, 1.0));
    }
    if (uA.z > 0.5) c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
    outColor = vec4(c, scene.a);
}`}var dr=j+`
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
    vec2 t = uA.xy;
    vec4 middle = texture(uSource, vUv);
    float nw = luma(texture(uSource, vUv + vec2(-t.x, -t.y)).rgb), ne = luma(texture(uSource, vUv + vec2(t.x, -t.y)).rgb);
    float sw = luma(texture(uSource, vUv + vec2(-t.x, t.y)).rgb), se = luma(texture(uSource, vUv + vec2(t.x, t.y)).rgb), m = luma(middle.rgb);
    float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
    vec3 result = middle.rgb;
    // Skip flat regions: only edges with visible contrast are filtered.
    if (high - low > max(0.0312, high * 0.125)) {
        vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
        float reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), vec2(-8.0), vec2(8.0)) * t;
        vec3 a = 0.5 * (texture(uSource, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture(uSource, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
        vec3 b = a * 0.5 + 0.25 * (texture(uSource, vUv - dir * 0.5).rgb + texture(uSource, vUv + dir * 0.5).rgb);
        float lb = luma(b);
        result = lb < low || lb > high ? a : b;
    }
    if (uA.z > 0.5) result = mix(result / 12.92, pow((result + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), result));
    outColor = vec4(result, middle.a);
}`,F=`
struct Params {
    a: vec4f,
    b: vec4f,
    flags: vec4f,  // y: ambient occlusion on; z, w: texel size
    custom: array<vec4f, 4>,
    outline: vec4f, // rgb and width in pixels; 0 width is off
    inverseProjection: mat4x4f,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var source: texture_2d<f32>;
@group(0) @binding(2) var linearSampler: sampler;
@group(0) @binding(3) var bloom: texture_2d<f32>;
@group(0) @binding(4) var depthTexture: texture_depth_2d;
@group(0) @binding(5) var aoTexture: texture_2d<f32>;
@group(0) @binding(6) var maskTexture: texture_2d<f32>;
struct VertexOutput { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vertexMain(@builtin(vertex_index) index: u32) -> VertexOutput {
    let p = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
    var output: VertexOutput;
    output.position = vec4f(p * 2.0 - 1.0, 0.0, 1.0);
    // Texture rows run top-down, so V is flipped relative to clip space.
    output.uv = vec2f(p.x, 1.0 - p.y);
    return output;
}
fn tap(uv: vec2f) -> vec3f { return textureSampleLevel(source, linearSampler, uv, 0.0).rgb; }
fn sceneColor(uv: vec2f) -> vec3f { return tap(uv); }
/** Stored depth, 0 at the near plane and 1 at the far plane. */
fn rawDepth(uv: vec2f) -> f32 {
    let size = vec2f(textureDimensions(depthTexture));
    return textureLoad(depthTexture, vec2i(clamp(uv * size, vec2f(0.0), size - 1.0)), 0);
}
fn unprojectDepth(uv: vec2f, depth: f32) -> vec3f {
    // Convert top-down texture UVs and stored [0,1] depth to the camera's clip space.
    let clip = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, depth * 2.0 - 1.0, 1.0);
    let view = params.inverseProjection * clip;
    return view.xyz / view.w;
}
/** Distance from the camera plane, in world units. */
fn sceneDepth(uv: vec2f) -> f32 { return -unprojectDepth(uv, rawDepth(uv)).z; }
`,xr=F+`
fn viewPosition(uv: vec2f) -> vec3f {
    return unprojectDepth(uv, rawDepth(uv));
}
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let depth = rawDepth(input.uv);
    let p = unprojectDepth(input.uv, depth);
    // Framebuffer Y points down, so the Y derivative is negated to keep the normal facing the camera.
    let n = normalize(cross(dpdx(p), -dpdy(p)));
    let noise = fract(52.9829189 * fract(dot(input.position.xy, vec2f(0.06711056, 0.00583715)))) * 6.2831853;
    let texel = params.flags.zw;
    let viewStep = vec2f(length(unprojectDepth(input.uv + vec2f(texel.x, 0.0), depth) - p),
        length(unprojectDepth(input.uv + vec2f(0.0, texel.y), depth) - p));
    let radiusUv = params.a.x * texel / max(viewStep, vec2f(0.000001));
    let reach = params.a.x * params.a.x;
    var occlusion = 0.0;
    for (var i = 0; i < 12; i++) {
        let angle = noise + f32(i) * 2.399963;
        // The disc is mirrored in Y so both backends sample the same scene points.
        let v = viewPosition(input.uv + vec2f(cos(angle), -sin(angle)) * ((f32(i) + 0.5) / 12.0) * radiusUv) - p;
        let d2 = dot(v, v);
        occlusion += max(dot(n, v) * inverseSqrt(d2 + 0.000001) - params.a.z, 0.0) / (1.0 + d2 / reach) * step(d2, reach * 4.0);
    }
    var open = clamp(1.0 - params.a.y * occlusion / 12.0 * 2.5, 0.0, 1.0);
    if (depth >= 0.99999) { open = 1.0; }
    return vec4f(vec3f(open), 1.0);
}`,yr=F+`
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let o = params.a.xy;
    var c = tap(input.uv) * 4.0 + tap(input.uv + o) + tap(input.uv - o) + tap(input.uv + vec2f(o.x, -o.y)) + tap(input.uv + vec2f(-o.x, o.y));
    c *= 0.125;
    if (params.b.x > 0.5) {
        c = min(c, vec3f(64.0));
        let brightness = max(c.r, max(c.g, c.b));
        let knee = params.a.z * params.a.w;
        var soft = clamp(brightness - params.a.z + knee, 0.0, 2.0 * knee);
        soft = soft * soft / (4.0 * knee + 0.0001);
        c *= max(soft, brightness - params.a.z) / max(brightness, 0.0001);
    }
    return vec4f(c, 1.0);
}`,gr=F+`
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let h = params.a.xy;
    let uv = input.uv;
    var c = tap(uv + vec2f(-2.0 * h.x, 0.0)) + tap(uv + vec2f(2.0 * h.x, 0.0)) + tap(uv + vec2f(0.0, 2.0 * h.y)) + tap(uv + vec2f(0.0, -2.0 * h.y));
    c += 2.0 * (tap(uv + vec2f(-h.x, h.y)) + tap(uv + vec2f(h.x, h.y)) + tap(uv + vec2f(h.x, -h.y)) + tap(uv + vec2f(-h.x, -h.y)));
    return vec4f(c / 12.0, 1.0);
}`,wr=F+`
fn blurRadius(uv: vec2f) -> f32 { return clamp((abs(sceneDepth(uv) - params.a.x) - params.a.y) / max(params.a.y, 0.001), 0.0, 1.0) * params.a.z; }
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let center = textureSampleLevel(source, linearSampler, input.uv, 0.0);
    let radius = blurRadius(input.uv);
    var sum = center.rgb;
    var weight = 1.0;
    // A sharp pixel gathers nothing, so focused objects keep crisp edges against a blurred backdrop.
    if (radius > 0.5) {
        for (var i = 0; i < 16; i++) {
            let angle = f32(i) * 2.399963;
            let uv = input.uv + vec2f(cos(angle), -sin(angle)) * sqrt((f32(i) + 0.5) / 16.0) * radius * params.flags.zw;
            // Sharp neighbours contribute little, which keeps them from smearing into the blur.
            let w = mix(0.15, 1.0, clamp(blurRadius(uv) / radius, 0.0, 1.0));
            sum += tap(uv) * w;
            weight += w;
        }
    }
    return vec4f(sum / weight, center.a);
}`;function br(e){return F+(e??"")+`
fn occlusionTap(uv: vec2f) -> f32 { return textureSampleLevel(aoTexture, linearSampler, uv, 0.0).r; }
fn maskAt(uv: vec2f) -> f32 { return textureSampleLevel(maskTexture, linearSampler, uv, 0.0).r; }
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let scene = textureSampleLevel(source, linearSampler, input.uv, 0.0);
    var c = scene.rgb;
    if (params.flags.y > 0.5) {
        // Five taps hide the per-pixel sampling pattern of the occlusion pass.
        let t = params.flags.zw * 1.5;
        c *= 0.2 * (occlusionTap(input.uv) + occlusionTap(input.uv + t) + occlusionTap(input.uv - t) + occlusionTap(input.uv + vec2f(t.x, -t.y)) + occlusionTap(input.uv + vec2f(-t.x, t.y)));
    }
    c += textureSampleLevel(bloom, linearSampler, input.uv, 0.0).rgb * params.a.x;
    ${e===void 0?"":"c = max(customPost(c, input.uv), vec3f(0.0));"}
    c *= params.b.z;
    if (params.a.y > 1.5) { c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }
    else if (params.a.y > 0.5) { c = c / (1.0 + c); }
    c = mix(vec3f(dot(c, vec3f(0.2126, 0.7152, 0.0722))), c, params.b.x);
    c = (c - 0.18) * params.b.y + 0.18;
    c *= 1.0 - params.a.w * smoothstep(0.3, 0.75, distance(input.uv, vec2f(0.5)));
    c = clamp(c, vec3f(0.0), vec3f(1.0));
    if (params.outline.w > 0.0) {
        // The outline is where the mask is present nearby but not at this pixel.
        let t = params.flags.zw * params.outline.w;
        let d = t * 0.7071;
        let uv = input.uv;
        var around = max(max(maskAt(uv + vec2f(t.x, 0.0)), maskAt(uv - vec2f(t.x, 0.0))), max(maskAt(uv + vec2f(0.0, t.y)), maskAt(uv - vec2f(0.0, t.y))));
        around = max(around, max(max(maskAt(uv + d), maskAt(uv - d)), max(maskAt(uv + vec2f(d.x, -d.y)), maskAt(uv + vec2f(-d.x, d.y)))));
        c = mix(c, params.outline.rgb, clamp(around - maskAt(uv), 0.0, 1.0));
    }
    if (params.a.z > 0.5) { c = mix(c * 12.92, 1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, step(vec3f(0.0031308), c)); }
    return vec4f(c, scene.a);
}`}var Dr=F+`
fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let t = params.a.xy;
    let uv = input.uv;
    let middle = textureSampleLevel(source, linearSampler, uv, 0.0);
    let nw = luma(tap(uv + vec2f(-t.x, -t.y)));
    let ne = luma(tap(uv + vec2f(t.x, -t.y)));
    let sw = luma(tap(uv + vec2f(-t.x, t.y)));
    let se = luma(tap(uv + vec2f(t.x, t.y)));
    let m = luma(middle.rgb);
    let low = min(m, min(min(nw, ne), min(sw, se)));
    let high = max(m, max(max(nw, ne), max(sw, se)));
    var result = middle.rgb;
    if (high - low > max(0.0312, high * 0.125)) {
        var dir = vec2f(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
        let reduce = max((nw + ne + sw + se) * 0.03125, 0.0078125);
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), vec2f(-8.0), vec2f(8.0)) * t;
        let a = 0.5 * (tap(uv + dir * (1.0 / 3.0 - 0.5)) + tap(uv + dir * (2.0 / 3.0 - 0.5)));
        let b = a * 0.5 + 0.25 * (tap(uv - dir * 0.5) + tap(uv + dir * 0.5));
        let lb = luma(b);
        if (lb < low || lb > high) { result = a; } else { result = b; }
    }
    if (params.a.z > 0.5) { result = mix(result / 12.92, pow((result + 0.055) / 1.055, vec3f(2.4)), step(vec3f(0.04045), result)); }
    return vec4f(result, middle.a);
}`;var ft={float:1,vec3:3,vec4:4,mat3:9,mat4:16},oe={float:"float",vec3:"vec3",vec4:"vec4",mat3:"mat3",mat4:"mat4"},Ne={float:"f32",vec3:"vec3f",vec4:"vec4f",mat3:"mat3x3f",mat4:"mat4x4f"},ue=e=>e==="mat3"||e==="mat4";function w(e){throw new Error("shader math: "+e)}var M=(e,t)=>Object.freeze({type:e,node:t});function Ve(e){return Number.isFinite(e)||w("a literal must be finite"),M("float",{op:"number",value:e})}function se(e,t){let r=e.type==="mat3"?3:e.type==="mat4"?4:w("column of "+e.type);return(!Number.isInteger(t)||t<0||t>=r)&&w("column "+t+" of "+e.type),M(e.type==="mat3"?"vec3":"vec4",{op:"column",of:e,index:t})}function ie(e){return e.type!=="vec4"&&w("xyz of "+e.type),M("vec3",{op:"xyz",of:e})}function Ye(e,t,r){let o;return e==="+"||e==="-"?o=t.type===r.type?t.type:void 0:e==="/"?o=r.type==="float"&&!ue(t.type)?t.type:void 0:t.type===r.type?o=ue(t.type)?void 0:t.type:r.type==="float"?o=t.type:t.type==="float"&&(o=r.type),o===void 0&&w(t.type+" "+e+" "+r.type),M(o,{op:e,a:t,b:r})}var ce=(e,t)=>Ye("*",e,t),pt=(e,t)=>Ye("/",e,t);function vt(e,t){return(e.type!=="vec3"||t.type!=="vec3")&&w("dot of "+e.type+" and "+t.type),M("float",{op:"dot",a:e,b:t})}function ae(e,t){return(e.type!=="vec3"||t.type!=="vec3")&&w("cross of "+e.type+" and "+t.type),M("vec3",{op:"cross",a:e,b:t})}function mt(e,t,r){return(e.type!=="vec3"||t.type!=="vec3"||r.type!=="vec3")&&w("mat3 of non-vec3 columns"),M("mat3",{op:"mat3",columns:[e,t,r]})}function ht(e,t,r){return(e.type!=="float"||t.type!==r.type||ue(t.type))&&w("selectZero types"),M(t.type,{op:"selectZero",test:e,zero:t,other:r})}function dt(e){let t=String(e),r=/[.e]/.test(t)?t:t+".0";return e<0?"("+r+")":r}function g(e,t){let r=e.node,o=n=>n.node.op==="ref"?n.node.name:"("+g(n,t)+")";switch(r.op){case"ref":return r.name;case"number":return dt(r.value);case"column":return o(r.of)+"["+r.index+"]";case"xyz":return o(r.of)+".xyz";case"dot":case"cross":return r.op+"("+g(r.a,t)+", "+g(r.b,t)+")";case"mat3":return(t==="glsl"?"mat3(":"mat3x3f(")+r.columns.map(n=>g(n,t)).join(", ")+")";case"selectZero":{let n=g(r.test,t)+" == 0.0",s=g(r.zero,t),i=g(r.other,t);return t==="glsl"?"("+n+" ? "+s+" : "+i+")":"select("+i+", "+s+", "+n+")"}default:return"("+g(r.a,t)+" "+r.op+" "+g(r.b,t)+")"}}function h(e,t){let r=e.node,o=(n,s,i)=>typeof s=="number"&&typeof i=="number"?n(s,i):typeof s=="number"?i.map(l=>n(s,l)):typeof i=="number"?s.map(l=>n(l,i)):s.map((l,p)=>n(l,i[p]));switch(r.op){case"ref":return t.get(r.name);case"number":return r.value;case"column":{let n=r.of.type==="mat3"?3:4;return h(r.of,t).slice(r.index*n,r.index*n+n)}case"xyz":return h(r.of,t).slice(0,3);case"dot":{let n=h(r.a,t),s=h(r.b,t);return n[0]*s[0]+n[1]*s[1]+n[2]*s[2]}case"cross":{let n=h(r.a,t),s=h(r.b,t);return[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]]}case"mat3":return r.columns.flatMap(n=>h(n,t));case"selectZero":{let n=h(r.zero,t),s=h(r.other,t);return h(r.test,t)===0?n:s}case"+":return o((n,s)=>n+s,h(r.a,t),h(r.b,t));case"-":return o((n,s)=>n-s,h(r.a,t),h(r.b,t));case"*":return o((n,s)=>n*s,h(r.a,t),h(r.b,t));case"/":return o((n,s)=>n/s,h(r.a,t),h(r.b,t))}}var xt=/^[a-z][A-Za-z0-9]*$/;function yt(e,t,r){/^egret[A-Z][A-Za-z0-9]*$/.test(e)||w("function name "+e);let o=new Set,n=u=>{(!xt.test(u)||o.has(u))&&w("name "+u),o.add(u)},s={};for(let[u,a]of t)n(u),s[u]=M(a,{op:"ref",name:u});let i=[],l=r(Object.freeze(s),(u,a)=>(n(u),i.push({name:u,value:a}),M(a.type,{op:"ref",name:u}))),p=oe[l.type]+" "+e+"("+t.map(([u,a])=>oe[a]+" "+u).join(", ")+`) {
`+i.map(u=>"    "+oe[u.value.type]+" "+u.name+" = "+g(u.value,"glsl")+`;
`).join("")+"    return "+g(l,"glsl")+`;
}`,v="fn "+e+"("+t.map(([u,a])=>u+": "+Ne[a]).join(", ")+") -> "+Ne[l.type]+` {
`+i.map(u=>"    let "+u.name+" = "+g(u.value,"wgsl")+`;
`).join("")+"    return "+g(l,"wgsl")+`;
}`;return Object.freeze({name:e,glsl:p,wgsl:v,evaluate(...u){u.length!==t.length&&w(e+" takes "+t.length+" arguments");let a=new Map;t.forEach(([f,m],b)=>{let y=u[b];((typeof y=="number"?1:y.length)!==ft[m]||m==="float"!=(typeof y=="number"))&&w(e+" argument "+f+" is not a "+m),a.set(f,typeof y=="number"?y:[...y])});for(let f of i)a.set(f.name,h(f.value,a));return h(l,a)}})}var Mr=yt("egretInstanceNormal",[["m","mat4"]],({m:e},t)=>{let r=t("c0",ie(se(e,0))),o=t("c1",ie(se(e,1))),n=t("c2",ie(se(e,2))),s=t("across",ae(o,n)),i=t("det",vt(r,s)),l=t("scale",ht(i,Ve(1),pt(Ve(1),i)));return mt(ce(s,l),ce(ae(n,r),l),ce(ae(r,o),l))});export{Mt as a,At as b,kt as c,Pt as d,_t as e,Je as f,Ut as g,Tt as h,Qe as i,Lt as j,Ie as k,B as l,k as m,C as n,Nt as o,Vt as p,Yt as q,Zt as r,qt as s,Kt as t,Ht as u,$t as v,tr as w,rr as x,nr as y,or as z,sr as A,lt as B,ir as C,cr as D,ar as E,ur as F,lr as G,fr as H,pr as I,vr as J,mr as K,hr as L,dr as M,xr as N,yr as O,gr as P,wr as Q,br as R,Dr as S,Mr as T};
