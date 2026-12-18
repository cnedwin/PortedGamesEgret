/*! Wulin / Egret Rebuild (Apache-2.0). Original modules, licenses and notices in src/ and vendor/. */
import{Aa as ue,Ba as le,Ca as fe,Da as pe,G as ae,H as T,Ka as ve,a as G,s as ce,ya as R}from"./part-chunk-CA3RGB7Y.js";function $e(e){return e!==void 0&&/\bdiscard\b/.test(e)}function Ke(e,t){return t?.format==="rgba16f"?"none":e}function Je(e,t,r){return r?r.toneMapping??(t?"none":e):e}function Qe(e){return!e.toneMapped&&(e.depthTest||e.isTransparent||e.transmission>0)}var et=360,_e=Object.freeze({viewProjection:0,view:16,cameraPosition:32,fogColor:36,fogParams:40,ambient:44,hemisphereSky:48,hemisphereGround:52,lightCounts:56,directionalDirection:60,directionalColor:76,pointPosition:92,pointColor:124,spotPosition:156,spotDirection:172,spotColor:188,spotCone:204,shadowMatrix:220,shadowRect:284,shadowParams:300,output:316,cascadeSplits:320,cascadeInfo:324,pointShadow:328,clipPlanes:332,clipInfo:348,tileGrid:352,tileInfo:356}),c=_e;function tt(e,t,r,s,n,i){e.set(r.viewProjectionMatrix,c.viewProjection),e.set(r.viewMatrix,c.view),e.set(r.matrixWorld.subarray(12,15),c.cameraPosition);let o=t.fog;e.fill(0,c.fogColor,c.fogParams+4),o&&(e.set(o.color,c.fogColor),o.kind==="linear"?(e[c.fogParams]=1,e[c.fogParams+1]=o.near,e[c.fogParams+2]=o.far):(e[c.fogParams]=2,e[c.fogParams+1]=o.density)),e.set(s.ambient,c.ambient),e.set(s.hemisphereSky,c.hemisphereSky),e.set(s.hemisphereGround,c.hemisphereGround),e[c.lightCounts]=s.directionalLights.length,e[c.lightCounts+1]=s.pointLights.length,e[c.lightCounts+2]=s.spotLights.length,e[c.lightCounts+3]=r.projectionMatrix[15]===1?1:0,e[c.pointShadow+2]=r.projectionMatrix[10],e[c.pointShadow+3]=r.projectionMatrix[14];let l=(a,f)=>{let m=a.matrixWorld,b=-m[8],y=-m[9],d=-m[10],D=Math.hypot(b,y,d)||1;e[f]=b/D,e[f+1]=y/D,e[f+2]=d/D},p=(a,f)=>{e[f]=a.color[0]*a.intensity,e[f+1]=a.color[1]*a.intensity,e[f+2]=a.color[2]*a.intensity};s.directionalLights.forEach((a,f)=>{l(a,c.directionalDirection+f*4),e[c.directionalDirection+f*4+3]=n.get(a)??-1,p(a,c.directionalColor+f*4)}),s.pointLights.forEach((a,f)=>{e.set(a.matrixWorld.subarray(12,15),c.pointPosition+f*4),e[c.pointPosition+f*4+3]=a.range,p(a,c.pointColor+f*4)}),s.spotLights.forEach((a,f)=>{e.set(a.matrixWorld.subarray(12,15),c.spotPosition+f*4),e[c.spotPosition+f*4+3]=a.range,l(a,c.spotDirection+f*4),e[c.spotDirection+f*4+3]=n.get(a)??-1,p(a,c.spotColor+f*4);let m=Math.min(Math.max(a.angle,.001),Math.PI/2),b=m*(1-Math.min(Math.max(a.penumbra,0),1));e[c.spotCone+f*4]=Math.cos(m),e[c.spotCone+f*4+1]=Math.max(Math.cos(b),Math.cos(m)+1e-4)});let v=t.clippingPlanes,u=Math.min(v.length,4);for(let a=0;a<u;a++)e.set(v[a],c.clipPlanes+a*4);e[c.clipInfo]=u,e[c.output]=t.environmentIntensity,e[c.output+1]=i.environmentMaxMip,e[c.output+2]=i.exposure,e[c.output+3]=i.toneMapping==="aces"?2:i.toneMapping==="reinhard"?1:0}function rt(e,t,r,s,n,i,o){e.fill(0,c.cascadeSplits,c.pointShadow+2),e[c.cascadeInfo]=-1,e[c.pointShadow]=-1;let l=R(t),p=l==="low"?256:l==="medium"?512:r>>1,v=ve(t,r,s,o,i,p,ue(t));for(let{slot:u,x:a,y:f,tile:m,matrix:b,bias:y,normalBias:d,radiusPixels:D}of v.tiles)e.set(b,c.shadowMatrix+u*16),e[c.shadowRect+u*4]=a/r,e[c.shadowRect+u*4+1]=(n?f+m:f)/r,e[c.shadowRect+u*4+2]=m/r,e[c.shadowRect+u*4+3]=(n?-m:m)/r,e[c.shadowParams+u*4]=y,e[c.shadowParams+u*4+1]=d,e[c.shadowParams+u*4+2]=D/r,e[c.shadowParams+u*4+3]=0;if(v.cascade){let{index:u,splits:a,blend:f}=v.cascade;for(let m=0;m<a.length;m++)e[c.cascadeSplits+m]=a[m];e[c.cascadeInfo]=u,e[c.cascadeInfo+1]=a.length,e[c.cascadeInfo+2]=f}return v.point&&(e[c.pointShadow]=v.point.index,e[c.pointShadow+1]=v.point.slot),v.tiles}var Le=Object.freeze({width:512,rows:17,maxLights:256,headerBase:512,maxTiles:4096,indexBase:4608,maxIndices:16384,maxPerTile:32});function nt(e,t,r,s,n,i,o,l=0,p=0){let v=Le,u=Math.min(r.length,v.maxLights);if(u===0||!(n>0)||!(i>0))return e.fill(0,c.tileGrid,c.tileInfo+4),0;let a=32;for(;Math.ceil(n/a)*Math.ceil(i/a)>v.maxTiles;)a*=2;let f=Math.ceil(n/a),m=Math.ceil(i/a),b=f*m,y=Array.from({length:b},()=>[]),d=s;for(let x=0;x<u;x++){let S=r[x],k=S.matrixWorld,P=k[12],U=k[13],ee=k[14],_=S.range;t[x*8]=P,t[x*8+1]=U,t[x*8+2]=ee,t[x*8+3]=_,t[x*8+4]=S.color[0]*S.intensity,t[x*8+5]=S.color[1]*S.intensity,t[x*8+6]=S.color[2]*S.intensity,t[x*8+7]=0;let C=1/0,I=1/0,j=-1/0,F=-1/0,te=!1,re=!1;for(let A=0;A<8;A++){let L=P+(A&1?_:-_),B=U+(A&2?_:-_),E=ee+(A&4?_:-_),W=d[3]*L+d[7]*B+d[11]*E+d[15];if(W<=1e-6){te=!0;continue}re=!0;let oe=(d[0]*L+d[4]*B+d[8]*E+d[12])/W,ie=(d[1]*L+d[5]*B+d[9]*E+d[13])/W;C=Math.min(C,oe),j=Math.max(j,oe),I=Math.min(I,ie),F=Math.max(F,ie)}if(!re||(te&&(C=-1,I=-1,j=1,F=1),j<-1||C>1||F<-1||I>1))continue;let De=Math.max(0,Math.floor((Math.max(C,-1)+1)/2*n/a)),Me=Math.min(f-1,Math.floor((Math.min(j,1)+1)/2*n/a)),ne=Math.max(I,-1),se=Math.min(F,1),Ae=(o?1-se:1+ne)*.5*i,ke=(o?1-ne:1+se)*.5*i,Pe=Math.floor(Ae/a),Ue=Math.min(m-1,Math.floor(ke/a));for(let A=Pe;A<=Ue;A++)for(let L=De;L<=Me;L++){let B=y[A*f+L];B.length<v.maxPerTile&&B.push(x)}}let D=0;for(let x=0;x<b;x++){let S=y[x],k=Math.min(S.length,v.maxIndices-D),P=(v.headerBase+x)*4;t[P]=D,t[P+1]=k,t[P+2]=t[P+3]=0;for(let U=0;U<k;U++)t[v.indexBase*4+D+U]=S[U];D+=k}return e[c.tileGrid]=f,e[c.tileGrid+1]=m,e[c.tileGrid+2]=a,e[c.tileGrid+3]=l,e[c.tileInfo]=u,e[c.tileInfo+1]=v.headerBase,e[c.tileInfo+2]=v.indexBase,e[c.tileInfo+3]=p,u}var V=1024*1024,N=64*V,Te=48*V,me=96*V,xe=8*V;function Z(e,t,r,s){let n=T(s),i=n?4:1,o=n?ae[s.format]:4,l=0;for(let p=0;p<r;p++)l+=Math.ceil(e/i)*Math.ceil(t/i)*o,e=Math.max(1,e>>1),t=Math.max(1,t>>1);return l}function he(e,t){let r=e.source;return e.version===1&&t<=xe&&!e.flipY&&fe(e)&&T(r)&&r.levels.length>1&&r.width>=512&&r.height>=512&&r.width%16===0&&r.height%16===0}function Y(e){let t=e.texture.source;if(!T(t)||t.width!==e.width||t.height!==e.height||t.format!==e.format||t.levels.length!==e.levels)return!1;for(let r=0;r<e.levels;r++){let s=t.levels[r];if(!(s instanceof Uint8Array)||!(s.buffer instanceof ArrayBuffer)||"resizable"in s.buffer&&s.buffer.resizable===!0||s.byteLength!==Z(Math.max(1,e.width>>r),Math.max(1,e.height>>r),1,t))return!1}return!0}var Be=le,de=class{owner;prepare;evict;#n=new Map;#t;#e=0;#o=0;#i=0;#s=!1;#r={residentBytes:0,fullBytes:0,pendingBytes:0,peakBytes:0,replacementUploadBytes:0,replacements:0,failures:0,evictions:0};constructor(t,r,s){this.owner=t,this.prepare=r,this.evict=s}get info(){let t=this.#r;return Object.freeze({get residentBytes(){return t.residentBytes},get fullBytes(){return t.fullBytes},get peakBytes(){return t.peakBytes},get pendingBytes(){return t.pendingBytes},get replacementUploadBytes(){return t.replacementUploadBytes},get replacements(){return t.replacements},get failures(){return t.failures},get evictions(){return t.evictions}})}register(t,r,s,n,i){r.bytes&&this.release(t,r),r.bytes=Z(s,n,i,t.source),r.firstMip=0,r.revision=++this.#i;let o=this.#r;o.residentBytes+=r.bytes,o.fullBytes+=r.bytes,o.peakBytes=Math.max(o.peakBytes,o.residentBytes+o.pendingBytes),he(t,r.bytes)&&T(t.source)&&this.#n.set(t,{texture:t,entry:r,full:r.bytes,width:s,height:n,levels:i,format:t.source.format,seen:this.#e,protectedUntil:-1,retry:0})}release(t,r){this.#t?.page.texture===t&&this.finish(!1);let s=this.#n.get(t);this.#r.fullBytes-=s?.full??r.bytes,this.#r.residentBytes-=r.bytes,this.#n.delete(t),r.bytes=0}clear(t){t||this.finish(!1),this.#t=void 0,this.#n.clear(),this.#s=!1;let r=this.#r;for(let s of Object.keys(r))r[s]=0}begin(t,r){if(!this.#n.size)return;let s=this.#r;if(s.fullBytes<=Te?this.#s=!1:s.residentBytes>N&&(this.#s=!0),!this.#t&&s.residentBytes===s.fullBytes&&(s.residentBytes<=N||R(this.owner)==="high"))return;this.#o=this.#e+1,r&&this.#e++;for(let o of t.opaque)this.observe(o.material,t);for(let o of t.transparent)this.observe(o.material,t);for(let o of t.shadowCasters){let l=o.material;if(Array.isArray(l))for(let p of l)this.observe(p,t);else this.observe(l,t)}if(!r)return;if(this.#t){let{page:o,first:l,started:p,candidate:v}=this.#t;if(o.seen!==this.#e||this.desired(o)!==l||s.residentBytes+s.pendingBytes>me)this.finish(!1);else{let u;try{u=v.poll()}catch{u="failed"}if(u==="pending"&&this.#e-p<120)return;u==="ready"&&!Y(o)&&(u="failed"),u!=="ready"&&this.failed(o),this.finish(u==="ready")}}let n,i=0;for(let o of this.#n.values()){if(o.seen!==this.#e){if(this.#s&&this.#e-o.seen>120&&o.retry<=this.#e&&o.texture.version===1){if(!Y(o)){o.retry=this.#e+120;continue}this.evict(o.texture),s.evictions++;return}continue}if(o.retry>this.#e)continue;let l=this.desired(o);if(l===o.entry.firstMip)continue;let p=l<o.entry.firstMip;if(!(!p&&s.residentBytes<=N)&&(p||!n||o.full>n.full)&&(n=o,i=l,p))break}n&&this.start(n,i)}observe(t,r){let s=Be(t,r);if(this.use(t.map,s),this.use(t.normalMap,s),this.use(t.metallicRoughnessMap,s),this.use(t.occlusionMap,s),this.use(t.emissiveMap,s),this.use(t.lightMap,s),this.use(t.reflectionMap,!1),t.splat){for(let n of t.splat.layers)this.use(n,s);this.use(t.splat.weights,!1)}}use(t,r){if(!t)return;let s=this.#n.get(t);s&&(s.seen=this.#o,r||(s.protectedUntil=this.#o+8))}desired(t){let{texture:r,entry:s,full:n}=t;if(r.version!==1||r.isDisposed)return s.firstMip;let i=r.source;return!this.#s||this.#e<=t.protectedUntil||!he(r,n)||!T(i)?0:pe(this.owner,i.width,i.height,i.levels.length-1)}start(t,r){let s=t.texture.source;if(!T(s))return;let n=this.#r,i=s.width>>r,o=s.height>>r,l=Z(i,o,s.levels.length-r,s);if(!(l>xe||n.residentBytes+l>me)){if(!Y(t)){this.failed(t);return}try{let p=this.prepare(t.texture,{width:i,height:o,levels:s.levels.slice(r),format:s.format});n.pendingBytes=l,n.peakBytes=Math.max(n.peakBytes,n.residentBytes+l),n.replacementUploadBytes+=l,this.#t={page:t,first:r,bytes:l,candidate:p,started:this.#e}}catch{this.failed(t)}}}failed(t){this.#r.failures++,t.retry=this.#e+120}finish(t){if(!this.#t)return;let{page:r,first:s,bytes:n,candidate:i}=this.#t;this.#t=void 0;let o=this.#r;o.pendingBytes=0,i.finish(t),t&&(o.residentBytes+=n-r.entry.bytes,r.entry.bytes=n,r.entry.firstMip=s,r.entry.revision=++this.#i,o.replacements++)}};var ye=new WeakMap,ge=new WeakMap,ze=0,Oe=0;function Ce(e){if(!e)return 0;let t=ge.get(e);return t===void 0&&ge.set(e,t=++Oe),t}function ut(e){let t=e.index,r=Ce(t),s=t?t.version:0,n=e.drawCount,i=e.version,o=ye.get(e);return(!o||o.index!==r||o.indexVersion!==s||o.drawCount!==n||o.geometryVersion!==i)&&(o={index:r,indexVersion:s,drawCount:n,geometryVersion:i,revision:++ze},ye.set(e,o)),o.revision}function lt(e,t){let r=e.index?.data,s=Math.floor(e.drawCount/3),n=t?new Uint32Array(s*6):new Uint16Array(s*6);for(let i=0,o=0;i<s;i++,o+=6){let l=r?r[i*3]:i*3,p=r?r[i*3+1]:i*3+1,v=r?r[i*3+2]:i*3+2;n[o]=l,n[o+1]=p,n[o+2]=p,n[o+3]=v,n[o+4]=v,n[o+5]=l}return n}function mt(e){if(!e||typeof e.key!="string"||e.key.length===0||/[\s|/]/.test(e.key))throw new G("WORLD3D_INPUT_INVALID","post key");if(e.glsl===void 0&&e.wgsl===void 0&&e.msl===void 0)throw new G("WORLD3D_INPUT_INVALID","post source");let t=new Float32Array(16);return e.uniforms&&t.set(Array.from(e.uniforms).slice(0,16)),Object.freeze({key:e.key,...e.glsl===void 0?{}:{glsl:e.glsl},...e.msl===void 0?{}:{msl:e.msl},...e.wgsl===void 0?{}:{wgsl:e.wgsl},uniforms:t})}function ht(e){let t=new Float32Array(16);if(!ce(t,e.projectionMatrix))throw new G("WORLD3D_INPUT_INVALID","post-processing projection is singular");return{inverseProjection:t}}function dt(e){return e.outlineLayers!==0&&e.outlineThickness>0}var xt=48;function yt(e,t,r,s,n,i,o,l,p){e.fill(0),e.set(t,0),e.set(r,4),e[9]=n?1:0,e[10]=1/i,e[11]=1/o,l&&e.set(l.uniforms,12),p&&(e.set(p.outlineColor,28),e[31]=p.outlineThickness),e.set(s.inverseProjection,32)}var Ie=Object.freeze({maxBloomLevels:8});function gt(){return{enabled:!1,bloom:!0,bloomThreshold:1,bloomKnee:.5,bloomIntensity:.6,bloomLevels:5,fxaa:!0,msaa:!1,saturation:1,contrast:1,brightness:1,vignette:0,ssao:!1,ssaoRadius:.5,ssaoIntensity:1,ssaoBias:.025,dof:!1,dofFocus:10,dofRange:3,dofRadius:6,custom:void 0,outlineLayers:0,outlineColor:[1,.6,.1],outlineThickness:2}}function wt(e,t,r){return!e.msaa||t>1||e.fxaa?e:(Object.assign(r,e),r.fxaa=!0,r)}function bt(e,t,r){if(!e.bloom||!(e.bloomIntensity>0))return 0;let s=Math.min(Math.max(Math.floor(e.bloomLevels)||1,1),Ie.maxBloomLevels),n=0,i=t,o=r;for(;n<s&&i>=4&&o>=4;)i>>=1,o>>=1,n++;return n}function St(e,t,r,s,n){e[0]=r>0?t.bloomIntensity/r:0,e[1]=s==="aces"?2:s==="reinhard"?1:0,e[2]=n?1:0,e[3]=Math.min(Math.max(t.vignette,0),1),e[4]=Math.max(t.saturation,0),e[5]=Math.max(t.contrast,0),e[6]=Math.max(t.brightness,0),e[7]=0}var Dt=`#version 300 es
out vec2 vUv;
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,z=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec4 uA; // per pass, see below
uniform vec4 uB;
`,q=`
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
`,Mt=z+q+`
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
}`,At=z+`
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
}`,kt=z+`
void main() {
    vec2 h = uA.xy;
    vec3 c = texture(uSource, vUv + vec2(-2.0 * h.x, 0.0)).rgb + texture(uSource, vUv + vec2(2.0 * h.x, 0.0)).rgb
        + texture(uSource, vUv + vec2(0.0, 2.0 * h.y)).rgb + texture(uSource, vUv + vec2(0.0, -2.0 * h.y)).rgb;
    c += 2.0 * (texture(uSource, vUv + vec2(-h.x, h.y)).rgb + texture(uSource, vUv + vec2(h.x, h.y)).rgb
        + texture(uSource, vUv + vec2(h.x, -h.y)).rgb + texture(uSource, vUv + vec2(-h.x, -h.y)).rgb);
    outColor = vec4(c / 12.0, 1.0);
}`,Pt=z+q+`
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
}`;function Ut(e){return z.replace(`#version 300 es
`,`#version 300 es
`+(e===void 0?"":`#define CUSTOM_POST
`))+q+`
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
}`}var _t=z+`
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
}`,O=`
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
`,Lt=O+`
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
}`,Tt=O+`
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
}`,Bt=O+`
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let h = params.a.xy;
    let uv = input.uv;
    var c = tap(uv + vec2f(-2.0 * h.x, 0.0)) + tap(uv + vec2f(2.0 * h.x, 0.0)) + tap(uv + vec2f(0.0, 2.0 * h.y)) + tap(uv + vec2f(0.0, -2.0 * h.y));
    c += 2.0 * (tap(uv + vec2f(-h.x, h.y)) + tap(uv + vec2f(h.x, h.y)) + tap(uv + vec2f(h.x, -h.y)) + tap(uv + vec2f(-h.x, -h.y)));
    return vec4f(c / 12.0, 1.0);
}`,zt=O+`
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
}`;function Ot(e){return O+(e??"")+`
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
}`}var Ct=O+`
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
}`;var je={float:1,vec3:3,vec4:4,mat3:9,mat4:16},X={float:"float",vec3:"vec3",vec4:"vec4",mat3:"mat3",mat4:"mat4"},we={float:"f32",vec3:"vec3f",vec4:"vec4f",mat3:"mat3x3f",mat4:"mat4x4f"},Q=e=>e==="mat3"||e==="mat4";function w(e){throw new Error("shader math: "+e)}var M=(e,t)=>Object.freeze({type:e,node:t});function be(e){return Number.isFinite(e)||w("a literal must be finite"),M("float",{op:"number",value:e})}function H(e,t){let r=e.type==="mat3"?3:e.type==="mat4"?4:w("column of "+e.type);return(!Number.isInteger(t)||t<0||t>=r)&&w("column "+t+" of "+e.type),M(e.type==="mat3"?"vec3":"vec4",{op:"column",of:e,index:t})}function $(e){return e.type!=="vec4"&&w("xyz of "+e.type),M("vec3",{op:"xyz",of:e})}function Se(e,t,r){let s;return e==="+"||e==="-"?s=t.type===r.type?t.type:void 0:e==="/"?s=r.type==="float"&&!Q(t.type)?t.type:void 0:t.type===r.type?s=Q(t.type)?void 0:t.type:r.type==="float"?s=t.type:t.type==="float"&&(s=r.type),s===void 0&&w(t.type+" "+e+" "+r.type),M(s,{op:e,a:t,b:r})}var K=(e,t)=>Se("*",e,t),Fe=(e,t)=>Se("/",e,t);function Ge(e,t){return(e.type!=="vec3"||t.type!=="vec3")&&w("dot of "+e.type+" and "+t.type),M("float",{op:"dot",a:e,b:t})}function J(e,t){return(e.type!=="vec3"||t.type!=="vec3")&&w("cross of "+e.type+" and "+t.type),M("vec3",{op:"cross",a:e,b:t})}function Re(e,t,r){return(e.type!=="vec3"||t.type!=="vec3"||r.type!=="vec3")&&w("mat3 of non-vec3 columns"),M("mat3",{op:"mat3",columns:[e,t,r]})}function Ve(e,t,r){return(e.type!=="float"||t.type!==r.type||Q(t.type))&&w("selectZero types"),M(t.type,{op:"selectZero",test:e,zero:t,other:r})}function Ee(e){let t=String(e),r=/[.e]/.test(t)?t:t+".0";return e<0?"("+r+")":r}function g(e,t){let r=e.node,s=n=>n.node.op==="ref"?n.node.name:"("+g(n,t)+")";switch(r.op){case"ref":return r.name;case"number":return Ee(r.value);case"column":return s(r.of)+"["+r.index+"]";case"xyz":return s(r.of)+".xyz";case"dot":case"cross":return r.op+"("+g(r.a,t)+", "+g(r.b,t)+")";case"mat3":return(t==="glsl"?"mat3(":"mat3x3f(")+r.columns.map(n=>g(n,t)).join(", ")+")";case"selectZero":{let n=g(r.test,t)+" == 0.0",i=g(r.zero,t),o=g(r.other,t);return t==="glsl"?"("+n+" ? "+i+" : "+o+")":"select("+o+", "+i+", "+n+")"}default:return"("+g(r.a,t)+" "+r.op+" "+g(r.b,t)+")"}}function h(e,t){let r=e.node,s=(n,i,o)=>typeof i=="number"&&typeof o=="number"?n(i,o):typeof i=="number"?o.map(l=>n(i,l)):typeof o=="number"?i.map(l=>n(l,o)):i.map((l,p)=>n(l,o[p]));switch(r.op){case"ref":return t.get(r.name);case"number":return r.value;case"column":{let n=r.of.type==="mat3"?3:4;return h(r.of,t).slice(r.index*n,r.index*n+n)}case"xyz":return h(r.of,t).slice(0,3);case"dot":{let n=h(r.a,t),i=h(r.b,t);return n[0]*i[0]+n[1]*i[1]+n[2]*i[2]}case"cross":{let n=h(r.a,t),i=h(r.b,t);return[n[1]*i[2]-n[2]*i[1],n[2]*i[0]-n[0]*i[2],n[0]*i[1]-n[1]*i[0]]}case"mat3":return r.columns.flatMap(n=>h(n,t));case"selectZero":{let n=h(r.zero,t),i=h(r.other,t);return h(r.test,t)===0?n:i}case"+":return s((n,i)=>n+i,h(r.a,t),h(r.b,t));case"-":return s((n,i)=>n-i,h(r.a,t),h(r.b,t));case"*":return s((n,i)=>n*i,h(r.a,t),h(r.b,t));case"/":return s((n,i)=>n/i,h(r.a,t),h(r.b,t))}}var We=/^[a-z][A-Za-z0-9]*$/;function Ne(e,t,r){/^egret[A-Z][A-Za-z0-9]*$/.test(e)||w("function name "+e);let s=new Set,n=u=>{(!We.test(u)||s.has(u))&&w("name "+u),s.add(u)},i={};for(let[u,a]of t)n(u),i[u]=M(a,{op:"ref",name:u});let o=[],l=r(Object.freeze(i),(u,a)=>(n(u),o.push({name:u,value:a}),M(a.type,{op:"ref",name:u}))),p=X[l.type]+" "+e+"("+t.map(([u,a])=>X[a]+" "+u).join(", ")+`) {
`+o.map(u=>"    "+X[u.value.type]+" "+u.name+" = "+g(u.value,"glsl")+`;
`).join("")+"    return "+g(l,"glsl")+`;
}`,v="fn "+e+"("+t.map(([u,a])=>u+": "+we[a]).join(", ")+") -> "+we[l.type]+` {
`+o.map(u=>"    let "+u.name+" = "+g(u.value,"wgsl")+`;
`).join("")+"    return "+g(l,"wgsl")+`;
}`;return Object.freeze({name:e,glsl:p,wgsl:v,evaluate(...u){u.length!==t.length&&w(e+" takes "+t.length+" arguments");let a=new Map;t.forEach(([f,m],b)=>{let y=u[b];((typeof y=="number"?1:y.length)!==je[m]||m==="float"!=(typeof y=="number"))&&w(e+" argument "+f+" is not a "+m),a.set(f,typeof y=="number"?y:[...y])});for(let f of o)a.set(f.name,h(f.value,a));return h(l,a)}})}var jt=Ne("egretInstanceNormal",[["m","mat4"]],({m:e},t)=>{let r=t("c0",$(H(e,0))),s=t("c1",$(H(e,1))),n=t("c2",$(H(e,2))),i=t("across",J(s,n)),o=t("det",Ge(r,i)),l=t("scale",Ve(o,be(0),Fe(be(1),o)));return Re(K(i,l),K(J(n,r),l),K(J(r,s),l))});export{$e as a,Ke as b,Je as c,Qe as d,et as e,_e as f,tt as g,rt as h,Le as i,nt as j,de as k,ut as l,lt as m,mt as n,ht as o,dt as p,xt as q,yt as r,Ie as s,gt as t,wt as u,bt as v,St as w,Dt as x,Mt as y,At as z,kt as A,Pt as B,Ut as C,_t as D,Lt as E,Tt as F,Bt as G,zt as H,Ot as I,Ct as J,jt as K};
