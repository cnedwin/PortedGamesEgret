/*! Wulin / Egret Rebuild (Apache-2.0). Original modules, licenses and notices in src/ and vendor/. */
import{Aa as re,G as Q,H as k,Ha as se,a as C,s as J,va as I,xa as Z,ya as ee,za as te}from"./part-chunk-5AVUTXJQ.js";function Me(e){return e!==void 0&&/\bdiscard\b/.test(e)}function Ae(e,t){return t?.format==="rgba16f"?"none":e}function Pe(e,t,r){return r?r.toneMapping??(t?"none":e):e}function ke(e){return!e.toneMapped&&(e.depthTest||e.isTransparent||e.transmission>0)}var Ue=360,me=Object.freeze({viewProjection:0,view:16,cameraPosition:32,fogColor:36,fogParams:40,ambient:44,hemisphereSky:48,hemisphereGround:52,lightCounts:56,directionalDirection:60,directionalColor:76,pointPosition:92,pointColor:124,spotPosition:156,spotDirection:172,spotColor:188,spotCone:204,shadowMatrix:220,shadowRect:284,shadowParams:300,output:316,cascadeSplits:320,cascadeInfo:324,pointShadow:328,clipPlanes:332,clipInfo:348,tileGrid:352,tileInfo:356}),i=me;function _e(e,t,r,s,a,c){e.set(r.viewProjectionMatrix,i.viewProjection),e.set(r.viewMatrix,i.view),e.set(r.matrixWorld.subarray(12,15),i.cameraPosition);let n=t.fog;e.fill(0,i.fogColor,i.fogParams+4),n&&(e.set(n.color,i.fogColor),n.kind==="linear"?(e[i.fogParams]=1,e[i.fogParams+1]=n.near,e[i.fogParams+2]=n.far):(e[i.fogParams]=2,e[i.fogParams+1]=n.density)),e.set(s.ambient,i.ambient),e.set(s.hemisphereSky,i.hemisphereSky),e.set(s.hemisphereGround,i.hemisphereGround),e[i.lightCounts]=s.directionalLights.length,e[i.lightCounts+1]=s.pointLights.length,e[i.lightCounts+2]=s.spotLights.length,e[i.lightCounts+3]=r.projectionMatrix[15]===1?1:0,e[i.pointShadow+2]=r.projectionMatrix[10],e[i.pointShadow+3]=r.projectionMatrix[14];let l=(o,u)=>{let m=o.matrixWorld,y=-m[8],w=-m[9],h=-m[10],g=Math.hypot(y,w,h)||1;e[u]=y/g,e[u+1]=w/g,e[u+2]=h/g},f=(o,u)=>{e[u]=o.color[0]*o.intensity,e[u+1]=o.color[1]*o.intensity,e[u+2]=o.color[2]*o.intensity};s.directionalLights.forEach((o,u)=>{l(o,i.directionalDirection+u*4),e[i.directionalDirection+u*4+3]=a.get(o)??-1,f(o,i.directionalColor+u*4)}),s.pointLights.forEach((o,u)=>{e.set(o.matrixWorld.subarray(12,15),i.pointPosition+u*4),e[i.pointPosition+u*4+3]=o.range,f(o,i.pointColor+u*4)}),s.spotLights.forEach((o,u)=>{e.set(o.matrixWorld.subarray(12,15),i.spotPosition+u*4),e[i.spotPosition+u*4+3]=o.range,l(o,i.spotDirection+u*4),e[i.spotDirection+u*4+3]=a.get(o)??-1,f(o,i.spotColor+u*4);let m=Math.min(Math.max(o.angle,.001),Math.PI/2),y=m*(1-Math.min(Math.max(o.penumbra,0),1));e[i.spotCone+u*4]=Math.cos(m),e[i.spotCone+u*4+1]=Math.max(Math.cos(y),Math.cos(m)+1e-4)});let p=t.clippingPlanes,v=Math.min(p.length,4);for(let o=0;o<v;o++)e.set(p[o],i.clipPlanes+o*4);e[i.clipInfo]=v,e[i.output]=t.environmentIntensity,e[i.output+1]=c.environmentMaxMip,e[i.output+2]=c.exposure,e[i.output+3]=c.toneMapping==="aces"?2:c.toneMapping==="reinhard"?1:0}function Te(e,t,r,s,a,c,n){e.fill(0,i.cascadeSplits,i.pointShadow+2),e[i.cascadeInfo]=-1,e[i.pointShadow]=-1;let l=I(t),f=l==="low"?256:l==="medium"?512:r>>1,p=se(t,r,s,n,c,f,Z(t));for(let{slot:v,x:o,y:u,tile:m,matrix:y,bias:w,normalBias:h,radiusPixels:g}of p.tiles)e.set(y,i.shadowMatrix+v*16),e[i.shadowRect+v*4]=o/r,e[i.shadowRect+v*4+1]=(a?u+m:u)/r,e[i.shadowRect+v*4+2]=m/r,e[i.shadowRect+v*4+3]=(a?-m:m)/r,e[i.shadowParams+v*4]=w,e[i.shadowParams+v*4+1]=h,e[i.shadowParams+v*4+2]=g/r,e[i.shadowParams+v*4+3]=0;if(p.cascade){let{index:v,splits:o,blend:u}=p.cascade;for(let m=0;m<o.length;m++)e[i.cascadeSplits+m]=o[m];e[i.cascadeInfo]=v,e[i.cascadeInfo+1]=o.length,e[i.cascadeInfo+2]=u}return p.point&&(e[i.pointShadow]=p.point.index,e[i.pointShadow+1]=p.point.slot),p.tiles}var he=Object.freeze({width:512,rows:17,maxLights:256,headerBase:512,maxTiles:4096,indexBase:4608,maxIndices:16384,maxPerTile:32});function Le(e,t,r,s,a,c,n,l=0,f=0){let p=he,v=Math.min(r.length,p.maxLights);if(v===0||!(a>0)||!(c>0))return e.fill(0,i.tileGrid,i.tileInfo+4),0;let o=32;for(;Math.ceil(a/o)*Math.ceil(c/o)>p.maxTiles;)o*=2;let u=Math.ceil(a/o),m=Math.ceil(c/o),y=u*m,w=Array.from({length:y},()=>[]),h=s;for(let d=0;d<v;d++){let x=r[d],S=x.matrixWorld,D=S[12],M=S[13],Y=S[14],A=x.range;t[d*8]=D,t[d*8+1]=M,t[d*8+2]=Y,t[d*8+3]=A,t[d*8+4]=x.color[0]*x.intensity,t[d*8+5]=x.color[1]*x.intensity,t[d*8+6]=x.color[2]*x.intensity,t[d*8+7]=0;let L=1/0,B=1/0,O=-1/0,z=-1/0,N=!1,X=!1;for(let b=0;b<8;b++){let P=D+(b&1?A:-A),U=M+(b&2?A:-A),F=Y+(b&4?A:-A),G=h[3]*P+h[7]*U+h[11]*F+h[15];if(G<=1e-6){N=!0;continue}X=!0;let K=(h[0]*P+h[4]*U+h[8]*F+h[12])/G,$=(h[1]*P+h[5]*U+h[9]*F+h[13])/G;L=Math.min(L,K),O=Math.max(O,K),B=Math.min(B,$),z=Math.max(z,$)}if(!X||(N&&(L=-1,B=-1,O=1,z=1),O<-1||L>1||z<-1||B>1))continue;let ce=Math.max(0,Math.floor((Math.max(L,-1)+1)/2*a/o)),ue=Math.min(u-1,Math.floor((Math.min(O,1)+1)/2*a/o)),q=Math.max(B,-1),H=Math.min(z,1),le=(n?1-H:1+q)*.5*c,ve=(n?1-q:1+H)*.5*c,fe=Math.floor(le/o),pe=Math.min(m-1,Math.floor(ve/o));for(let b=fe;b<=pe;b++)for(let P=ce;P<=ue;P++){let U=w[b*u+P];U.length<p.maxPerTile&&U.push(d)}}let g=0;for(let d=0;d<y;d++){let x=w[d],S=Math.min(x.length,p.maxIndices-g),D=(p.headerBase+d)*4;t[D]=g,t[D+1]=S,t[D+2]=t[D+3]=0;for(let M=0;M<S;M++)t[p.indexBase*4+g+M]=x[M];g+=S}return e[i.tileGrid]=u,e[i.tileGrid+1]=m,e[i.tileGrid+2]=o,e[i.tileGrid+3]=l,e[i.tileInfo]=v,e[i.tileInfo+1]=p.headerBase,e[i.tileInfo+2]=p.indexBase,e[i.tileInfo+3]=f,v}var j=1024*1024,R=64*j,de=48*j,ie=96*j,ae=8*j;function W(e,t,r,s){let a=k(s),c=a?4:1,n=a?Q[s.format]:4,l=0;for(let f=0;f<r;f++)l+=Math.ceil(e/c)*Math.ceil(t/c)*n,e=Math.max(1,e>>1),t=Math.max(1,t>>1);return l}function ne(e,t){let r=e.source;return e.version===1&&t<=ae&&!e.flipY&&te(e)&&k(r)&&r.levels.length>1&&r.width>=512&&r.height>=512&&r.width%16===0&&r.height%16===0}function V(e){let t=e.texture.source;if(!k(t)||t.width!==e.width||t.height!==e.height||t.format!==e.format||t.levels.length!==e.levels)return!1;for(let r=0;r<e.levels;r++){let s=t.levels[r];if(!(s instanceof Uint8Array)||!(s.buffer instanceof ArrayBuffer)||"resizable"in s.buffer&&s.buffer.resizable===!0||s.byteLength!==W(Math.max(1,e.width>>r),Math.max(1,e.height>>r),1,t))return!1}return!0}var xe=ee,oe=class{owner;prepare;evict;#s=new Map;#t;#e=0;#n=0;#o=0;#i=!1;#r={residentBytes:0,fullBytes:0,pendingBytes:0,peakBytes:0,replacementUploadBytes:0,replacements:0,failures:0,evictions:0};constructor(t,r,s){this.owner=t,this.prepare=r,this.evict=s}get info(){let t=this.#r;return Object.freeze({get residentBytes(){return t.residentBytes},get fullBytes(){return t.fullBytes},get peakBytes(){return t.peakBytes},get pendingBytes(){return t.pendingBytes},get replacementUploadBytes(){return t.replacementUploadBytes},get replacements(){return t.replacements},get failures(){return t.failures},get evictions(){return t.evictions}})}register(t,r,s,a,c){r.bytes&&this.release(t,r),r.bytes=W(s,a,c,t.source),r.firstMip=0,r.revision=++this.#o;let n=this.#r;n.residentBytes+=r.bytes,n.fullBytes+=r.bytes,n.peakBytes=Math.max(n.peakBytes,n.residentBytes+n.pendingBytes),ne(t,r.bytes)&&k(t.source)&&this.#s.set(t,{texture:t,entry:r,full:r.bytes,width:s,height:a,levels:c,format:t.source.format,seen:this.#e,protectedUntil:-1,retry:0})}release(t,r){this.#t?.page.texture===t&&this.finish(!1);let s=this.#s.get(t);this.#r.fullBytes-=s?.full??r.bytes,this.#r.residentBytes-=r.bytes,this.#s.delete(t),r.bytes=0}clear(t){t||this.finish(!1),this.#t=void 0,this.#s.clear(),this.#i=!1;let r=this.#r;for(let s of Object.keys(r))r[s]=0}begin(t,r){if(!this.#s.size)return;let s=this.#r;if(s.fullBytes<=de?this.#i=!1:s.residentBytes>R&&(this.#i=!0),!this.#t&&s.residentBytes===s.fullBytes&&(s.residentBytes<=R||I(this.owner)==="high"))return;this.#n=this.#e+1,r&&this.#e++;for(let n of t.opaque)this.observe(n.material,t);for(let n of t.transparent)this.observe(n.material,t);for(let n of t.shadowCasters){let l=n.material;if(Array.isArray(l))for(let f of l)this.observe(f,t);else this.observe(l,t)}if(!r)return;if(this.#t){let{page:n,first:l,started:f,candidate:p}=this.#t;if(n.seen!==this.#e||this.desired(n)!==l||s.residentBytes+s.pendingBytes>ie)this.finish(!1);else{let v;try{v=p.poll()}catch{v="failed"}if(v==="pending"&&this.#e-f<120)return;v==="ready"&&!V(n)&&(v="failed"),v!=="ready"&&this.failed(n),this.finish(v==="ready")}}let a,c=0;for(let n of this.#s.values()){if(n.seen!==this.#e){if(this.#i&&this.#e-n.seen>120&&n.retry<=this.#e&&n.texture.version===1){if(!V(n)){n.retry=this.#e+120;continue}this.evict(n.texture),s.evictions++;return}continue}if(n.retry>this.#e)continue;let l=this.desired(n);if(l===n.entry.firstMip)continue;let f=l<n.entry.firstMip;if(!(!f&&s.residentBytes<=R)&&(f||!a||n.full>a.full)&&(a=n,c=l,f))break}a&&this.start(a,c)}observe(t,r){let s=xe(t,r);if(this.use(t.map,s),this.use(t.normalMap,s),this.use(t.metallicRoughnessMap,s),this.use(t.occlusionMap,s),this.use(t.emissiveMap,s),this.use(t.lightMap,s),this.use(t.reflectionMap,!1),t.splat){for(let a of t.splat.layers)this.use(a,s);this.use(t.splat.weights,!1)}}use(t,r){if(!t)return;let s=this.#s.get(t);s&&(s.seen=this.#n,r||(s.protectedUntil=this.#n+8))}desired(t){let{texture:r,entry:s,full:a}=t;if(r.version!==1||r.isDisposed)return s.firstMip;let c=r.source;return!this.#i||this.#e<=t.protectedUntil||!ne(r,a)||!k(c)?0:re(this.owner,c.width,c.height,c.levels.length-1)}start(t,r){let s=t.texture.source;if(!k(s))return;let a=this.#r,c=s.width>>r,n=s.height>>r,l=W(c,n,s.levels.length-r,s);if(!(l>ae||a.residentBytes+l>ie)){if(!V(t)){this.failed(t);return}try{let f=this.prepare(t.texture,{width:c,height:n,levels:s.levels.slice(r),format:s.format});a.pendingBytes=l,a.peakBytes=Math.max(a.peakBytes,a.residentBytes+l),a.replacementUploadBytes+=l,this.#t={page:t,first:r,bytes:l,candidate:f,started:this.#e}}catch{this.failed(t)}}}failed(t){this.#r.failures++,t.retry=this.#e+120}finish(t){if(!this.#t)return;let{page:r,first:s,bytes:a,candidate:c}=this.#t;this.#t=void 0;let n=this.#r;n.pendingBytes=0,c.finish(t),t&&(n.residentBytes+=a-r.entry.bytes,r.entry.bytes=a,r.entry.firstMip=s,r.entry.revision=++this.#o,n.replacements++)}};function Ge(e){if(!e||typeof e.key!="string"||e.key.length===0||/[\s|/]/.test(e.key))throw new C("WORLD3D_INPUT_INVALID","post key");if(e.glsl===void 0&&e.wgsl===void 0&&e.msl===void 0)throw new C("WORLD3D_INPUT_INVALID","post source");let t=new Float32Array(16);return e.uniforms&&t.set(Array.from(e.uniforms).slice(0,16)),Object.freeze({key:e.key,...e.glsl===void 0?{}:{glsl:e.glsl},...e.msl===void 0?{}:{msl:e.msl},...e.wgsl===void 0?{}:{wgsl:e.wgsl},uniforms:t})}function Re(e){let t=new Float32Array(16);if(!J(t,e.projectionMatrix))throw new C("WORLD3D_INPUT_INVALID","post-processing projection is singular");return{inverseProjection:t}}function Ve(e){return e.outlineLayers!==0&&e.outlineThickness>0}var We=48;function Ee(e,t,r,s,a,c,n,l,f){e.fill(0),e.set(t,0),e.set(r,4),e[9]=a?1:0,e[10]=1/c,e[11]=1/n,l&&e.set(l.uniforms,12),f&&(e.set(f.outlineColor,28),e[31]=f.outlineThickness),e.set(s.inverseProjection,32)}var ge=Object.freeze({maxBloomLevels:8});function Ye(){return{enabled:!1,bloom:!0,bloomThreshold:1,bloomKnee:.5,bloomIntensity:.6,bloomLevels:5,fxaa:!0,msaa:!1,saturation:1,contrast:1,brightness:1,vignette:0,ssao:!1,ssaoRadius:.5,ssaoIntensity:1,ssaoBias:.025,dof:!1,dofFocus:10,dofRange:3,dofRadius:6,custom:void 0,outlineLayers:0,outlineColor:[1,.6,.1],outlineThickness:2}}function Ne(e,t,r){return!e.msaa||t>1||e.fxaa?e:(Object.assign(r,e),r.fxaa=!0,r)}function Xe(e,t,r){if(!e.bloom||!(e.bloomIntensity>0))return 0;let s=Math.min(Math.max(Math.floor(e.bloomLevels)||1,1),ge.maxBloomLevels),a=0,c=t,n=r;for(;a<s&&c>=4&&n>=4;)c>>=1,n>>=1,a++;return a}function qe(e,t,r,s,a){e[0]=r>0?t.bloomIntensity/r:0,e[1]=s==="aces"?2:s==="reinhard"?1:0,e[2]=a?1:0,e[3]=Math.min(Math.max(t.vignette,0),1),e[4]=Math.max(t.saturation,0),e[5]=Math.max(t.contrast,0),e[6]=Math.max(t.brightness,0),e[7]=0}var He=`#version 300 es
out vec2 vUv;
void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,_=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSource;
uniform vec4 uA; // per pass, see below
uniform vec4 uB;
`,E=`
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
`,Ke=_+E+`
vec3 viewPosition(vec2 uv) {
    return unprojectDepth(uv, rawDepth(uv));
}
void main() {
    float depth = rawDepth(vUv);
    vec3 p = unprojectDepth(vUv, depth);
    // The surface normal comes from neighbouring depths, so no extra buffer is needed.
    vec3 n = normalize(cross(dFdx(p), dFdy(p)));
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
    // The far plane is sky: never occluded.
    if (depth >= 0.99999) open = 1.0;
    outColor = vec4(vec3(open), 1.0);
}`,$e=_+`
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
}`,Je=_+`
void main() {
    vec2 h = uA.xy;
    vec3 c = texture(uSource, vUv + vec2(-2.0 * h.x, 0.0)).rgb + texture(uSource, vUv + vec2(2.0 * h.x, 0.0)).rgb
        + texture(uSource, vUv + vec2(0.0, 2.0 * h.y)).rgb + texture(uSource, vUv + vec2(0.0, -2.0 * h.y)).rgb;
    c += 2.0 * (texture(uSource, vUv + vec2(-h.x, h.y)).rgb + texture(uSource, vUv + vec2(h.x, h.y)).rgb
        + texture(uSource, vUv + vec2(h.x, -h.y)).rgb + texture(uSource, vUv + vec2(-h.x, -h.y)).rgb);
    outColor = vec4(c / 12.0, 1.0);
}`,Qe=_+E+`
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
}`;function Ze(e){return _.replace(`#version 300 es
`,`#version 300 es
`+(e===void 0?"":`#define CUSTOM_POST
`))+E+`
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
}`}var et=_+`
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
}`,T=`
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
`,tt=T+`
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
}`,rt=T+`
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
}`,st=T+`
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    let h = params.a.xy;
    let uv = input.uv;
    var c = tap(uv + vec2f(-2.0 * h.x, 0.0)) + tap(uv + vec2f(2.0 * h.x, 0.0)) + tap(uv + vec2f(0.0, 2.0 * h.y)) + tap(uv + vec2f(0.0, -2.0 * h.y));
    c += 2.0 * (tap(uv + vec2f(-h.x, h.y)) + tap(uv + vec2f(h.x, h.y)) + tap(uv + vec2f(h.x, -h.y)) + tap(uv + vec2f(-h.x, -h.y)));
    return vec4f(c / 12.0, 1.0);
}`,it=T+`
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
}`;function nt(e){return T+(e??"")+`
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
}`}var ot=T+`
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
}`;export{Me as a,Ae as b,Pe as c,ke as d,Ue as e,me as f,_e as g,Te as h,he as i,Le as j,oe as k,Ge as l,Re as m,Ve as n,We as o,Ee as p,ge as q,Ye as r,Ne as s,Xe as t,qe as u,He as v,Ke as w,$e as x,Je as y,Qe as z,Ze as A,et as B,tt as C,rt as D,st as E,it as F,nt as G,ot as H};
