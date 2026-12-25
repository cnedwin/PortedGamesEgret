// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{$a as C,D as Q,Fa as Ne,G as H,Ga as te,Ha as Ie,Ia as Ce,Ja as ie,Ka as re,La as ne,Ma as V,Na as Oe,Oa as se,P as ve,Pa as Be,Qa as Xe,Ra as G,Sa as Ge,Ta as We,Ua as ze,W as _e,Xa as oe,Ya as Ve,Za as ke,_a as ae,a as p,aa as j,ab as He,ba as z,bb as je,ca as Re,cb as Ye,da as Z,db as Ke,ea as xe,eb as qe,f as de,fb as Je,g as he,ga as be,h as pe,ha as we,i as me,ia as Y,j as Ee,ja as Ae,ka as Se,la as De,ma as Me,mb as Qe,na as $,nb as Ze,oa as ee,ob as $e,pb as et,ra as Pe,s as Te,ta as K,ua as Ue,va as Le,wa as Fe,xa as ye,ya as X,z as ge}from"./chunk-4YL46NPV.mjs";import{a as w}from"./chunk-2PKRZAXY.mjs";var q=class{static{w(this,"PostChainWebGL23D")}scene=new X(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new X(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let t=new H("unlit",{side:"double"});return t.fog=!1,t.toneMapped=!1,t})();#e;#c;#s=[];#r;#n;#o;#f=null;#d=new Float32Array(8);#a;#l=!1;#u;#h;constructor(t,r){this.#e=t,this.#c=r}surface(t,r,e,i){let s=this.#e;if(t&&t.width===r&&t.height===e&&t.format===i)return t;let n=t?.texture??s.createTexture(),o=t?.framebuffer??s.createFramebuffer();if(!n||!o)throw new p("WORLD3D_CONTEXT_LOST","post surface");return s.bindTexture(s.TEXTURE_2D,n),i===s.R8?s.texImage2D(s.TEXTURE_2D,0,s.R8,r,e,0,s.RED,s.UNSIGNED_BYTE,null):i===s.RGBA16F?s.texImage2D(s.TEXTURE_2D,0,s.RGBA16F,r,e,0,s.RGBA,s.HALF_FLOAT,null):s.texImage2D(s.TEXTURE_2D,0,s.RGBA8,r,e,0,s.RGBA,s.UNSIGNED_BYTE,null),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.bindFramebuffer(s.FRAMEBUFFER,o),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,n,0),{texture:n,framebuffer:o,width:r,height:e,format:i}}pass(t,r,e,i,s,n,o){let a=this.#e,f=t.uniforms;a.useProgram(t.program),a.bindFramebuffer(a.FRAMEBUFFER,e),a.viewport(0,0,i,s),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,r),f.uSource&&a.uniform1i(f.uSource,0),f.uBloom&&a.uniform1i(f.uBloom,1),f.uA&&a.uniform4f(f.uA,n[0],n[1],n[2],n[3]),f.uB&&a.uniform4f(f.uB,o[0],o[1],o[2],o[3]),f.uDepth&&a.uniform1i(f.uDepth,2),f.uAo&&a.uniform1i(f.uAo,3),f.uMask&&a.uniform1i(f.uMask,4);let u=this.#h;f.uOutline&&a.uniform4f(f.uOutline,u?u.outlineColor[0]:0,u?u.outlineColor[1]:0,u?u.outlineColor[2]:0,u?u.outlineThickness:0);let c=this.#a;f.uInverseProjection&&c&&a.uniformMatrix4fv(f.uInverseProjection,!1,c.inverseProjection),f.uFlags&&a.uniform4f(f.uFlags,0,this.#l?1:0,1/i,1/s);let l=f["uPostCustom[0]"]??f.uPostCustom;l&&this.#u&&a.uniform4fv(l,this.#u),a.drawArrays(a.TRIANGLES,0,3)}run(t,r,e,i,s,n,o,a,f,u,c){let l=this.#e,E=this.#c;l.bindVertexArray(c),l.disable(l.DEPTH_TEST),l.disable(l.CULL_FACE),l.disable(l.BLEND),l.disable(l.SCISSOR_TEST),l.depthMask(!1),l.colorMask(!0,!0,!0,!0);let v=0;this.#a=i,this.#l=!1,this.#u=void 0,this.#h=e?f:void 0;let g=f.ssao&&r!==void 0&&f.ssaoIntensity>0,b=f.custom?.glsl!==void 0?l.RGBA8:l.R8,T=g?this.#n=this.surface(this.#n,s,n,b):void 0,D=E.floatTargets?l.RGBA16F:l.RGBA8;if(l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,r??null),l.activeTexture(l.TEXTURE0),T){let P=E.program("post/ssao",()=>({vertex:C,fragment:He}));this.pass(P,t,T.framebuffer,s,n,[Math.max(f.ssaoRadius,.001),f.ssaoIntensity,f.ssaoBias,0],[0,0,0,0]),v++}if(f.dof&&r!==void 0&&f.dofRadius>0){let P=this.#o=this.surface(this.#o,s,n,D),B=E.program("post/dof",()=>({vertex:C,fragment:Ke}));this.pass(B,t,P.framebuffer,s,n,[f.dofFocus,Math.max(f.dofRange,.001),f.dofRadius,0],[0,0,0,0]),t=P.texture,v++}let x=ke(f,s,n);if(x>0){let P=E.program("post/down",()=>({vertex:C,fragment:je})),B=E.program("post/up",()=>({vertex:C,fragment:Ye})),I=s,S=n,U=t;for(let L=0;L<x;L++){let F=I,N=S;I=Math.max(I>>1,1),S=Math.max(S>>1,1);let y=this.#s[L]=this.surface(this.#s[L],I,S,D);this.pass(P,U,y.framebuffer,I,S,[1/F,1/N,f.bloomThreshold,Math.min(Math.max(f.bloomKnee,0),1)],[L===0?1:0,0,0,0]),U=y.texture,v++}l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE);for(let L=x-1;L>0;L--){let F=this.#s[L],N=this.#s[L-1];this.pass(B,F.texture,N.framebuffer,N.width,N.height,[1/F.width,1/F.height,0,0],[0,0,0,0]),v++}l.disable(l.BLEND)}this.#f||(this.#f=l.createTexture(),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,this.#f),l.texImage2D(l.TEXTURE_2D,0,l.RGBA8,1,1,0,l.RGBA,l.UNSIGNED_BYTE,new Uint8Array(4)));let _=f.fxaa?this.#r=this.surface(this.#r,s,n,l.RGBA8):void 0;l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,x>0?this.#s[0].texture:this.#f),l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,e??this.#f),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,T?T.texture:this.#f),this.#l=T!==void 0;let M=r!==void 0&&f.custom?.glsl!==void 0?f.custom:void 0;this.#u=M?.uniforms;let R=E.program("post/composite"+(M?"|"+M.key:""),()=>({vertex:C,fragment:qe(M?.glsl)})),A=this.#d;if(_){ae(A,f,x,u,!0),this.pass(R,t,_.framebuffer,s,n,[A[0],A[1],A[2],A[3]],[A[4],A[5],A[6],A[7]]);let P=E.program("post/fxaa",()=>({vertex:C,fragment:Je}));this.pass(P,_.texture,o,s,n,[1/s,1/n,a?1:0,0],[0,0,0,0]),v+=2}else ae(A,f,x,u,!a),this.pass(R,t,o,s,n,[A[0],A[1],A[2],A[3]],[A[4],A[5],A[6],A[7]]),v++;return l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,null),l.bindFramebuffer(l.FRAMEBUFFER,null),l.bindVertexArray(null),l.depthMask(!0),v}dispose(t=!1){let r=this.#e;if(!t){for(let e of[...this.#s,...this.#r?[this.#r]:[],...this.#n?[this.#n]:[],...this.#o?[this.#o]:[]])r.deleteTexture(e.texture),r.deleteFramebuffer(e.framebuffer);this.#f&&r.deleteTexture(this.#f)}this.#s.length=0,this.#r=void 0,this.#n=void 0,this.#o=void 0,this.#f=null,this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var lt=64,J=class{static{w(this,"WebGL2FrameMetrics3D")}gl;#e;#c;#s;#r=[];constructor(t){this.gl=t}capture(t,r){if(this.#e)throw new p("WORLD3D_INPUT_INVALID","nested frame measurement");(r||this.#r.length>0)&&this.poll();let e={passes:[],gpu:r,cpuSubmissionMs:0,viewIndex:0,reflections:{rendered:0,reused:0}};this.#e=e;try{let i=t();if(i&&typeof i.then=="function")throw Promise.resolve(i).catch(()=>{}),new p("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");let s=Object.freeze(e.passes),n=0,o=0;for(let a of s)n+=a.drawCalls,o+=a.triangles;return Object.freeze({drawCalls:n,triangles:o,cpuSubmissionMs:e.cpuSubmissionMs,passes:s,reflections:Object.freeze(e.reflections)})}finally{this.#e=void 0}}recordReflection(t){this.#e&&this.#e.reflections[t]++}beginView(){return this.#e?this.#e.viewIndex++:-1}endView(t){this.#e&&(this.#e.cpuSubmissionMs+=performance.now()-t)}begin(t,r,e,i,s,n){let o=this.#e;if(!o)return;let a=Object.freeze({status:"disabled"}),f={view:t,viewIndex:r,kind:e,width:i,height:s,...n?{shadowMapSizes:Object.freeze(n)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return a}},u=o.gpu?this.startQuery(c=>{a=Object.freeze(c)}):void 0;return this.#c=f,{pass:f,started:performance.now(),...u?{timer:u}:{}}}end(t){if(!t)return;let{pass:r,timer:e}=t;if(r.cpuSubmissionMs=performance.now()-t.started,this.#c=void 0,this.#e?.passes.push(Object.freeze(r)),!!e){if(this.gl.isContextLost()){e.setResult({status:"context-lost"});return}this.gl.endQuery(this.#s.TIME_ELAPSED_EXT),this.#r.push(e)}}record(t,r){let e=this.#c;e&&(e.drawCalls+=t,e.triangles+=r)}startQuery(t){let r=this.gl;if(r.isContextLost()){t({status:"context-lost"});return}if(this.#s===void 0){let s=r.getExtension("EXT_disjoint_timer_query_webgl2"),n=s&&r.getQuery(s.TIME_ELAPSED_EXT,s.QUERY_COUNTER_BITS_EXT);this.#s=typeof n=="number"&&n>0?s:null}let e=this.#s;if(!e){t({status:"unsupported"});return}if(this.#r.length>=lt||r.getQuery(e.TIME_ELAPSED_EXT,r.CURRENT_QUERY)){t({status:"unavailable"});return}let i=r.createQuery();if(!i){t({status:"unavailable"});return}return this.#r.length||r.getParameter(e.GPU_DISJOINT_EXT),r.beginQuery(e.TIME_ELAPSED_EXT,i),t({status:"pending"}),{query:i,setResult:t}}poll(){if(!this.#r.length)return;let t=this.gl,r=this.#s;if(t.isContextLost()){this.reset(!0);return}let e=0;for(;e<this.#r.length&&t.getQueryParameter(this.#r[e].query,t.QUERY_RESULT_AVAILABLE);)e++;if(t.getParameter(r.GPU_DISJOINT_EXT)){this.settlePending("disjoint",!0);return}for(let i=0;i<e;i++){let{query:s,setResult:n}=this.#r[i],o=t.getQueryParameter(s,t.QUERY_RESULT);t.deleteQuery(s),n(typeof o=="number"&&Number.isFinite(o)&&o>=0?{status:"ready",milliseconds:o/1e6}:{status:"unavailable"})}e>0&&this.#r.splice(0,e)}reset(t){this.settlePending(t?"context-lost":"unavailable",!t),this.#s=void 0}settlePending(t,r){for(let{query:e,setResult:i}of this.#r)r&&this.gl.deleteQuery(e),i({status:t});this.#r.length=0}};var O=Object.freeze({position:0,normal:1,uv:2,tangent:3,color:4,joints:5,weights:6,uv1:7,instanceMatrix:8,instanceColor:12,instanceAnimation:13,instanceAnimation2:14,instanceLook:15}),m=Object.freeze({map:0,normalMap:1,metallicRoughnessMap:2,occlusionMap:3,emissiveMap:4,environment:5,shadow:6,bones:7,morph:8,lightMap:9,sceneColor:10,reflectionMap:11,sceneDepth:12,tiledLights:13}),W=8,it=`
layout(std140) uniform Frame {
    mat4 uViewProjection;
    mat4 uView;
    vec4 uCameraPosition;
    vec4 uFogColor;
    vec4 uFogParams;       // x: 0 none, 1 linear, 2 exponential; y: near or density; z: far
    vec4 uAmbient;
    vec4 uHemisphereSky;
    vec4 uHemisphereGround;
    vec4 uLightCounts;     // directional, point, spot
    vec4 uDirectionalDirection[4]; // xyz: travel direction; w: shadow slot or -1
    vec4 uDirectionalColor[4];
    vec4 uPointPosition[8];        // w: range, 0 = unbounded
    vec4 uPointColor[8];
    vec4 uSpotPosition[4];         // w: range
    vec4 uSpotDirection[4];        // w: shadow slot or -1
    vec4 uSpotColor[4];
    vec4 uSpotCone[4];             // x: cos(outer), y: cos(inner)
    mat4 uShadowMatrix[4];
    vec4 uShadowRect[4];           // atlas uv offset (xy) and scale (zw)
    vec4 uShadowParams[4];         // x: depth bias, y: normal bias, z: filter radius in atlas uv
    vec4 uOutput;                  // x: environment intensity, y: environment max mip, z: exposure, w: tone mapping
    vec4 uCascadeSplits;           // view-space far distance of each cascade
    vec4 uCascadeInfo;             // x: cascaded directional light index or -1, y: cascade count, z: blend fraction
    vec4 uPointShadow;             // x: shadowed point light index or -1, y: first of its four slots
    vec4 uClipPlanes[4];           // world-space planes; the negative side is discarded
    vec4 uClipInfo;                // x: plane count; zw: share of the output the view covers
    vec4 uTileGrid;                // tiles across, tiles down, tile edge in pixels, viewport origin x
    vec4 uTileInfo;                // x: tiled point lights (0 = none), y: header base, z: index base, w: viewport origin y
};
`,ut=`
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in vec4 aTangent;
layout(location = 4) in vec4 aColor;
layout(location = 5) in uvec4 aJoints;
layout(location = 6) in vec4 aWeights;
layout(location = 7) in vec2 aUv1;
layout(location = 8) in mat4 aInstanceMatrix;
layout(location = 12) in vec4 aInstanceColor;
layout(location = 13) in vec4 aInstanceAnimation;  // first frame, second frame, blend, shared numbers
layout(location = 14) in vec4 aInstanceAnimation2; // the same for a second clip, and its weight
layout(location = 15) in vec4 aInstanceLook;       // rotation of the look bone
${it}
uniform mat4 uModel;
uniform mat3 uNormalMatrix;
uniform mat3 uUvTransform;
uniform float uLines;            // below 0 where the draw takes the other front face, 2 off 0 for lines and points
#ifdef DEPTH_ONLY
uniform mat4 uDepthViewProjection;
#endif
#ifdef USE_SKINNING
uniform highp sampler2D uBoneTexture;
uniform mat4 uBindMatrix;
#endif
#ifdef USE_SKIN_INSTANCING
uniform highp sampler2D uBoneTexture; // every frame of every clip: four texels per bone matrix, rows wrap
#endif
#ifdef USE_MORPH
uniform highp sampler2D uMorphTexture;
uniform ivec3 uMorphLayout;      // vertex count, texture width, attributes per target
uniform int uMorphCount;
uniform int uMorphIndices[${W}];
uniform float uMorphWeights[${W}];
#endif
#ifdef BILLBOARD
uniform vec4 uSprite;            // x: rotation, y: size attenuation flag
#endif
#ifdef POINTS
uniform vec2 uPointSize;         // x: size in pixels, y: size attenuation flag
#endif
out vec3 vWorldPosition;
out vec3 vNormal;
out vec2 vUv;
out vec2 vUv1;
out vec4 vTangent;
out vec4 vColor;

#ifdef USE_SKINNING
mat4 boneMatrix(uint index) {
    int row = int(index);
    return mat4(texelFetch(uBoneTexture, ivec2(0, row), 0), texelFetch(uBoneTexture, ivec2(1, row), 0),
        texelFetch(uBoneTexture, ivec2(2, row), 0), texelFetch(uBoneTexture, ivec2(3, row), 0));
}
#endif
#ifdef USE_SKIN_INSTANCING
// The fourth float carries what every instance shares: matrices per frame, and the bone that may turn.
int crowdStride() { return int(mod(aInstanceAnimation.w, 2048.0)); }
mat4 bakedBone(int joint, float frame) {
    int texel = (int(frame) * crowdStride() + joint) * 4, width = textureSize(uBoneTexture, 0).x;
    ivec2 at = ivec2(texel % width, texel / width);
    return mat4(texelFetch(uBoneTexture, at, 0), texelFetch(uBoneTexture, at + ivec2(1, 0), 0),
        texelFetch(uBoneTexture, at + ivec2(2, 0), 0), texelFetch(uBoneTexture, at + ivec2(3, 0), 0));
}
// One table entry for this instance: between two frames of its clip, and of a second clip when it has one.
mat4 bakedBlend(int joint) {
    mat4 pose = bakedBone(joint, aInstanceAnimation.x) * (1.0 - aInstanceAnimation.z) + bakedBone(joint, aInstanceAnimation.y) * aInstanceAnimation.z;
    if (aInstanceAnimation2.w > 0.0) {
        pose = pose * (1.0 - aInstanceAnimation2.w)
            + (bakedBone(joint, aInstanceAnimation2.x) * (1.0 - aInstanceAnimation2.z) + bakedBone(joint, aInstanceAnimation2.y) * aInstanceAnimation2.z) * aInstanceAnimation2.w;
    }
    return pose;
}
mat4 bakedJoint(uint joint) {
    mat4 pose = bakedBlend(int(joint));
    int look = int(aInstanceAnimation.w / 2048.0) - 1;
    if (int(joint) == look) {
        // Turn the bone about its joint, whose place in the bind pose is kept in frame 0.
        vec3 pivot = bakedBone(look, 0.0)[3].xyz, v = aInstanceLook.xyz;
        float w = aInstanceLook.w;
        mat3 turn = mat3(1.0 - 2.0 * (v.y * v.y + v.z * v.z), 2.0 * (v.x * v.y + v.z * w), 2.0 * (v.x * v.z - v.y * w),
            2.0 * (v.x * v.y - v.z * w), 1.0 - 2.0 * (v.x * v.x + v.z * v.z), 2.0 * (v.y * v.z + v.x * w),
            2.0 * (v.x * v.z + v.y * w), 2.0 * (v.y * v.z - v.x * w), 1.0 - 2.0 * (v.x * v.x + v.y * v.y));
        pose = pose * mat4(vec4(turn[0], 0.0), vec4(turn[1], 0.0), vec4(turn[2], 0.0), vec4(pivot - turn * pivot, 1.0));
    }
    return pose;
}
#endif
#ifdef USE_MORPH
vec3 morphDelta(int targetIndex, int channel) {
    int texel = (targetIndex * uMorphLayout.z + channel) * uMorphLayout.x + gl_VertexID;
    return texelFetch(uMorphTexture, ivec2(texel % uMorphLayout.y, texel / uMorphLayout.y), 0).xyz;
}
#endif

#if defined(CUSTOM_VERTEX) || defined(GPU_PARTICLES)
uniform vec4 uCustom[4];
#endif
#ifdef CUSTOM_VERTEX
/*CUSTOM_VERTEX*/
#endif
#if defined(USE_INSTANCING) && !defined(GPU_PARTICLES)
${et.glsl}
#endif
#if !defined(BILLBOARD) && (defined(USE_INSTANCING) || defined(USE_SKINNING) || defined(USE_SKIN_INSTANCING))
${ve}
#endif
void main() {
    vec3 position = aPosition;
    #ifdef USE_NORMAL
    vec3 normal = aNormal;
    #else
    vec3 normal = vec3(0.0, 0.0, 1.0);
    #endif
    #if defined(USE_MORPH) && defined(USE_SKIN_INSTANCING)
    // Baked instances read their morph weights from the last entry of their frames.
    mat4 bakedWeights = bakedBlend(crowdStride() - 1);
    for (int i = 0; i < uMorphCount; i++) {
        position += morphDelta(i, 0) * bakedWeights[i / 4][i % 4];
        #ifdef USE_MORPH_NORMALS
        normal += morphDelta(i, 1) * bakedWeights[i / 4][i % 4];
        #endif
    }
    #elif defined(USE_MORPH)
    for (int i = 0; i < uMorphCount; i++) {
        position += morphDelta(uMorphIndices[i], 0) * uMorphWeights[i];
        #ifdef USE_MORPH_NORMALS
        normal += morphDelta(uMorphIndices[i], 1) * uMorphWeights[i];
        #endif
    }
    #endif
    mat4 model = uModel;
    mat3 normalMatrix = uNormalMatrix;
    #ifdef USE_SKINNING
    mat4 skin = aWeights.x * boneMatrix(aJoints.x) + aWeights.y * boneMatrix(aJoints.y)
        + aWeights.z * boneMatrix(aJoints.z) + aWeights.w * boneMatrix(aJoints.w);
    model = skin * uBindMatrix;
    normalMatrix = mat3(model);
    #endif
    float spriteTurn = 0.0;
    #ifdef GPU_PARTICLES
    // The instance slots carry a particle's start and birth, velocity and life, sizes and angles;
    // where it is now follows from the time alone.
    vec4 particleStart = aInstanceMatrix[0], particleMotion = aInstanceMatrix[1], particleLook = aInstanceMatrix[2];
    float particleLife = max(particleMotion.w, 0.0001), particleTime = uCustom[0].x - particleStart.w;
    bool particleAlive = true;
    if (uCustom[0].y > 0.5) particleTime = mod(particleTime, particleLife);
    else particleAlive = particleTime >= 0.0 && particleTime <= particleLife;
    float particleAge = clamp(particleTime / particleLife, 0.0, 1.0);
    float particleTravel = uCustom[1].w > 0.0001 ? (1.0 - exp(-uCustom[1].w * particleTime)) / uCustom[1].w : particleTime;
    vec3 particleCenter = particleStart.xyz + particleMotion.xyz * particleTravel + uCustom[1].xyz * (0.5 * particleTime * particleTime);
    if (uCustom[3].y > 0.5) {
        // A floor: find when the particle comes down on it, then let it leave again slower, once. Drag is not applied on this path.
        vec3 pull = uCustom[1].xyz, launch = particleMotion.xyz;
        float a = 0.5 * pull.y, b = launch.y, c = particleStart.y - uCustom[3].z, hit = -1.0;
        if (c == 0.0 && (b < 0.0 || (b == 0.0 && a < 0.0))) hit = 0.0;
        else if (abs(a) > 0.000001) {
            float discriminant = b * b - 4.0 * a * c;
            if (discriminant > 0.0) {
                float root = sqrt(discriminant);
                hit = b < 0.0 ? 2.0 * c / (root - b) : (-b - root) / (2.0 * a);
            }
        } else if (b < 0.0) hit = -c / b;
        particleCenter = particleStart.xyz + launch * particleTime + pull * (0.5 * particleTime * particleTime);
        if (c >= 0.0 && hit >= 0.0 && particleTime >= hit) {
            vec3 landed = particleStart.xyz + launch * hit + pull * (0.5 * hit * hit), away = (launch + pull * hit) * vec3(uCustom[3].w, -uCustom[3].w, uCustom[3].w);
            float since = particleTime - hit;
            particleCenter = landed + away * since + pull * (0.5 * since * since);
            particleCenter.y = max(particleCenter.y, uCustom[3].z);
        }
    }
    // Particles left behind in the world carry world positions and ignore the emitter's transform.
    if (uCustom[3].x > 0.5) model = mat4(1.0);
    float particleSize = mix(particleLook.x, particleLook.y, particleAge);
    model = model * mat4(vec4(particleSize, 0.0, 0.0, 0.0), vec4(0.0, particleSize, 0.0, 0.0), vec4(0.0, 0.0, particleSize, 0.0), vec4(particleCenter, 1.0));
    spriteTurn = particleLook.z + particleLook.w * particleTime;
    #elif defined(USE_INSTANCING)
    model = model * aInstanceMatrix;
    normalMatrix = egretInstanceNormal(model);
    #endif
    #ifdef USE_SKIN_INSTANCING
    // Each instance is posed in its own space before its transform places it.
    model = model * (aWeights.x * bakedJoint(aJoints.x) + aWeights.y * bakedJoint(aJoints.y) + aWeights.z * bakedJoint(aJoints.z) + aWeights.w * bakedJoint(aJoints.w));
    normalMatrix = mat3(model);
    #endif
    // How the draw sets its front face: by the place of the node, turned once more where every part of the draw mirrors.
    // A part with a matrix of its own is asked which way that turns. A flat one turns neither way: it is drawn, and lit,
    // as the draw is set, as a flat mesh is.
    float face = uLines < 0.0 ? -1.0 : 1.0, turn = face;
    #if !defined(BILLBOARD) && (defined(USE_INSTANCING) || defined(USE_SKINNING) || defined(USE_SKIN_INSTANCING))
    // Scaled by its longest column, so that the sides of very small and very large parts stay in reach. Those of a part
    // scaled to nothing stay 0: triangles that join it to another part show, and take the normal of that one.
    mat3 place = mat3(model), sides = egretCofactors(place) * (1.0 / max(egretLongest(place), 1.0e-36));
    float own = egretTurn(place, sides);
    if (own != 0.0) turn = own;
    else normalMatrix = sides * face;
    #endif
    vec4 world = model * vec4(position, 1.0);
    #ifdef CUSTOM_VERTEX
    #ifdef USE_VERTEX_COLOR
    world.xyz = customVertex(world.xyz, position, normal, aUv, aColor);
    #else
    world.xyz = customVertex(world.xyz, position, normal, aUv, vec4(1.0));
    #endif
    #endif
    #ifdef DEPTH_ONLY
    mat4 viewProjection = uDepthViewProjection;
    #else
    mat4 viewProjection = uViewProjection;
    #endif
    #ifdef SCREEN_SPACE
    // Positions are already in normalized device coordinates.
    world = vec4(uCameraPosition.xyz, 1.0);
    gl_Position = vec4(position.xy, 0.0, 1.0);
    #elif defined(BILLBOARD)
    // Expand the quad in view space around the transformed node origin.
    vec4 center = uView * (model * vec4(0.0, 0.0, 0.0, 1.0));
    vec2 scale = vec2(length(model[0].xyz), length(model[1].xyz));
    if (uSprite.y < 0.5) scale *= -center.z;
    float c = cos(uSprite.x + spriteTurn), s = sin(uSprite.x + spriteTurn);
    vec2 corner = position.xy * scale;
    center.xy += vec2(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
    world = inverse(uView) * center;
    gl_Position = viewProjection * world;
    normal = vec3(0.0, 0.0, 1.0);
    normalMatrix = transpose(mat3(uView));
    #else
    gl_Position = viewProjection * world;
    #endif
    #ifdef POINTS
    gl_PointSize = uPointSize.y > 0.5 ? uPointSize.x / max(gl_Position.w, 0.0001) : uPointSize.x;
    #endif
    vWorldPosition = world.xyz;
    vNormal = normalMatrix * normal;
    vUv = (uUvTransform * vec3(aUv, 1.0)).xy;
    vUv1 = aUv1;
    // Where a part turns the other way than the draw is set for, the handedness is 64 more, which tells the fragment
    // stage: far enough that no sample beside a triangle mistakes one for the other.
    float winding = turn == face ? 0.0 : 64.0;
    #if defined(USE_TANGENT) && defined(BILLBOARD) && !defined(SCREEN_SPACE)
    // The tangent is laid out as the corners are.
    vTangent = vec4(normalMatrix * vec3(c * aTangent.x - s * aTangent.y, s * aTangent.x + c * aTangent.y, aTangent.z), aTangent.w < 0.0 ? -1.0 : 1.0);
    #elif defined(USE_TANGENT) && defined(SCREEN_SPACE) && !defined(USE_INSTANCING) && !defined(USE_SKINNING) && !defined(USE_SKIN_INSTANCING)
    // The front face of a screen-space mesh may be set as that of a billboard is, whatever its matrix mirrors. That
    // matrix turns the tangent all the same.
    vTangent = vec4(mat3(model) * aTangent.xyz, (aTangent.w < 0.0 ? -1.0 : 1.0) * (determinant(mat3(model)) < 0.0 ? -1.0 : 1.0) + winding);
    #elif defined(USE_TANGENT)
    // A model matrix that mirrors turns the surface over, and with it the bitangent the fragment stage builds from the
    // normal and the tangent: the handedness is turned too.
    vTangent = vec4(mat3(model) * aTangent.xyz, (aTangent.w < 0.0 ? -1.0 : 1.0) * turn + winding);
    #else
    vTangent = vec4(1.0, 0.0, 0.0, 1.0 + winding);
    #endif
    vColor = vec4(1.0);
    #ifdef USE_VERTEX_COLOR
    vColor = aColor;
    #endif
    #ifdef USE_INSTANCE_COLOR
    vColor *= aInstanceColor;
    #endif
    #ifdef GPU_PARTICLES
    // From the instance's color to the shared end color over the particle's life, fading at both ends.
    vColor = mix(aInstanceColor, uCustom[2], particleAge);
    vColor.a *= smoothstep(0.0, max(uCustom[0].z, 0.0001), particleAge) * (1.0 - smoothstep(1.0 - max(uCustom[0].w, 0.0001), 1.0, particleAge));
    if (!particleAlive) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    #endif
}
`,ct=`
${it}
uniform vec4 uColor;             // linear rgb and opacity
uniform vec3 uEmissive;
uniform vec4 uSurface;           // metallic, roughness, unused, occlusion strength
uniform vec2 uNormalScale;       // along u and v; the sign along v says which way the map's green points
uniform float uLines;            // 2 or -2 for lines and points, which have one side
uniform vec4 uSpecular;          // rgb and shininess
uniform float uAlphaCutoff;
uniform vec2 uClearcoat;         // strength and roughness
uniform float uEnvironmentScale;
uniform sampler2D uMap;
uniform sampler2D uNormalMap;
uniform sampler2D uMetallicRoughnessMap;
uniform sampler2D uOcclusionMap;
uniform sampler2D uEmissiveMap;
uniform sampler2D uLightMap;
uniform vec4 uSheen;             // color scaled by strength, roughness
uniform vec2 uExtra;             // light map intensity, transmission
uniform highp sampler2D uTiledLights; // tiled point lights: lights, tile headers, light indices
vec4 tiledTexel(int i) {
    return texelFetch(uTiledLights, ivec2(i % 512, i / 512), 0);
}
#ifdef USE_TRANSMISSION
uniform sampler2D uSceneColor;   // what was drawn before the see-through surfaces
uniform vec4 uRefraction;        // index of refraction, thickness, attenuation distance (0 = none)
uniform vec3 uAttenuation;
#endif
#ifdef USE_SOFT_DEPTH
uniform highp sampler2D uSceneDepth; // depth of the solid scene, drawn before the frame
uniform float uSoftness;
#endif
#ifdef USE_SPLAT
uniform sampler2D uSplatWeights;
uniform sampler2D uSplat0;
uniform sampler2D uSplat1;
uniform sampler2D uSplat2;
uniform sampler2D uSplat3;
uniform vec4 uSplatRepeat;
#endif
// Distance from the camera plane to the solid scene behind this pixel and to the surface itself;
// hooks may read them. Without a depth image the scene counts as far away.
float sceneDistance = 1.0e9;
float surfaceDistance = 0.0;
// This pixel's place on the output, counted from the top row when a depth image tells its height.
vec2 surfacePixel = vec2(0.0);
#ifdef USE_REFLECTION_MAP
uniform sampler2D uReflectionMap; // mirror image of the scene, read at the pixel's place on screen
uniform vec2 uReflection;         // strength, distortion by the normal
#endif
uniform samplerCube uEnvironment;
uniform highp sampler2DShadow uShadowMap;
in vec3 vWorldPosition;
in vec3 vNormal;
in vec2 vUv;
in vec2 vUv1;
in vec4 vTangent;
in vec4 vColor;
out vec4 outColor;

const float PI = 3.141592653589793;

// A depth pass compiles these too when it runs a fragment hook, so that the hook finds what the color pass gives it.
#if !defined(DEPTH_ONLY) || defined(CUSTOM_FRAGMENT)
vec3 surfaceNormal() {
    // An instance or a bone that mirrors turns the winding, which is set for a whole draw.
    bool nearSide = abs(uLines) > 1.5 || gl_FrontFacing != (vTangent.w > 32.0);
    #if defined(FLAT_SHADED) || !defined(USE_NORMAL)
    // This normal faces the viewer: from behind, the side the tangents were made for is the other one.
    vec3 n = normalize(cross(dFdx(vWorldPosition), dFdy(vWorldPosition)));
    float facing = nearSide ? 1.0 : -1.0;
    #else
    vec3 n = normalize(vNormal);
    float facing = 1.0;
    #ifdef DOUBLE_SIDED
    if (!nearSide) {
        n = -n;
        facing = -1.0;
    }
    #endif
    #endif
    #ifdef USE_NORMAL_MAP
    vec3 mapped = texture(uNormalMap, vUv).xyz * 2.0 - 1.0;
    mapped.xy *= uNormalScale;
    vec3 dp1 = dFdx(vWorldPosition), dp2 = dFdy(vWorldPosition);
    vec2 duv1 = dFdx(vUv), duv2 = dFdy(vUv);
    #ifdef USE_TANGENT
    // The frame is built on the side the tangents were made for: the tangent is made perpendicular to the normal of
    // that side, and the bitangent follows the handedness. Seen from behind, the whole mapped normal is turned round.
    // A part without a mapping, joined to others, has tangents of no length.
    vec3 front = n * facing;
    vec3 along = vTangent.xyz - front * dot(front, vTangent.xyz);
    float extent = dot(along, along);
    if (extent > 0.0) {
        along *= inversesqrt(extent);
        vec3 across = cross(front, along) * ((vTangent.w > 32.0 ? vTangent.w - 64.0 : vTangent.w) < 0.0 ? -1.0 : 1.0);
        n = normalize(mat3(along, across, front) * mapped) * facing;
    } else
    #endif
    {
    // Derive a cotangent frame from screen-space derivatives. It lies the same way seen from either side, where a
    // bump seen from behind is a dent: there the slopes are turned round, as with tangents.
    mapped.xy *= nearSide ? 1.0 : -1.0;
    vec3 dp2perp = cross(dp2, n), dp1perp = cross(n, dp1);
    vec3 t = dp2perp * duv1.x + dp1perp * duv2.x;
    vec3 b = dp2perp * duv1.y + dp1perp * duv2.y;
    // Coordinates that do not change across a face give it no relief. Perspective leaves a few rounding steps in them.
    // Large ones are of a tiled map, which changes: its steps grow with them, and are not mistaken for none.
    float reach = max(dot(t, t), dot(b, b));
    bool changes = any(greaterThan(max(abs(duv1), abs(duv2)), min(abs(vUv), vec2(16.0)) * 5.0e-7));
    float invmax = changes && reach > 0.0 ? inversesqrt(reach) : 0.0;
    t *= invmax; b *= invmax;
    n = normalize(mat3(t, b, n) * mapped);
    }
    #endif
    return n;
}

#ifdef RECEIVE_SHADOW
float shadowFactor(int slot, vec3 at, vec3 normal) {
    vec4 params = uShadowParams[slot];
    vec4 clip = uShadowMatrix[slot] * vec4(at + normal * params.y, 1.0);
    vec3 ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (clip.w <= 0.0 || any(lessThan(ndc, vec3(0.0))) || any(greaterThan(ndc, vec3(1.0)))) return 1.0;
    vec4 rect = uShadowRect[slot];
    float depth = ndc.z - params.x;
    // Comparison filtering reads the 2x2 texels around a tap, so taps keep half a texel inside the tile even
    // when the filter radius is smaller; nearer the edge they would read the neighbouring light's depth.
    vec2 margin = max(vec2(params.z), 0.5 / vec2(textureSize(uShadowMap, 0)));
    vec2 lower = rect.xy + margin, upper = rect.xy + rect.zw - margin;
    float lit = 0.0;
    // 3x3 taps on top of hardware 2x2 comparison filtering.
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 uv = clamp(rect.xy + ndc.xy * rect.zw + vec2(float(x), float(y)) * params.z, lower, upper);
            lit += texture(uShadowMap, vec3(uv, depth));
        }
    }
    return lit / 9.0;
}
// Read the four packed split distances through fixed components. Dynamic vector
// indexing here can fail ANGLE's D3D11 draw-time pixel shader compilation.
int selectCascade(float viewDepth, int count, out float edge) {
    if (count > 3 && viewDepth > uCascadeSplits.z) { edge = uCascadeSplits.w; return 3; }
    if (count > 2 && viewDepth > uCascadeSplits.y) { edge = uCascadeSplits.z; return 2; }
    if (count > 1 && viewDepth > uCascadeSplits.x) { edge = uCascadeSplits.y; return 1; }
    edge = uCascadeSplits.x;
    return 0;
}
// One unfiltered lookup for a point in the air, as fog marching needs many; the flag picks the cascade for that depth.
float volumeShadow(int slot, vec3 at, bool cascaded) {
    if (cascaded) {
        float viewDepth = -(uView * vec4(at, 1.0)).z;
        float edge;
        int cascade = selectCascade(viewDepth, int(uCascadeInfo.y), edge);
        if (viewDepth >= edge) return 1.0;
        slot += cascade;
    }
    vec4 clip = uShadowMatrix[slot] * vec4(at, 1.0);
    vec3 ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (clip.w <= 0.0 || any(lessThan(ndc, vec3(0.0))) || any(greaterThan(ndc, vec3(1.0)))) return 1.0;
    vec4 rect = uShadowRect[slot];
    vec2 margin = 0.5 / vec2(textureSize(uShadowMap, 0));
    vec2 uv = clamp(rect.xy + ndc.xy * rect.zw, rect.xy + margin, rect.xy + rect.zw - margin);
    return texture(uShadowMap, vec3(uv, ndc.z - uShadowParams[slot].x));
}
float pointShadowFactor(int slot, vec3 fromLight, vec3 at, vec3 normal) {
    // Faces of the tetrahedron the four maps were rendered through.
    const float k = 0.5773502691896258;
    float d0 = dot(fromLight, vec3(k, k, k)), d1 = dot(fromLight, vec3(-k, -k, k)), d2 = dot(fromLight, vec3(-k, k, -k)), d3 = dot(fromLight, vec3(k, -k, -k));
    int face = 0; float best = d0;
    if (d1 > best) { best = d1; face = 1; }
    if (d2 > best) { best = d2; face = 2; }
    if (d3 > best) face = 3;
    return shadowFactor(slot + face, at, normal);
}
float cascadedShadowFactor(int slot, vec3 at, vec3 normal) {
    float viewDepth = -(uView * vec4(at, 1.0)).z;
    int count = int(uCascadeInfo.y);
    float edge;
    int cascade = selectCascade(viewDepth, count, edge);
    if (viewDepth >= edge) return 1.0;
    float visible = shadowFactor(slot + cascade, at, normal);
    // Blend into the next cascade, or out to unshadowed past the last one.
    float t = smoothstep(edge * (1.0 - uCascadeInfo.z), edge, viewDepth);
    if (t > 0.0) visible = mix(visible, cascade < count - 1 ? shadowFactor(slot + cascade + 1, at, normal) : 1.0, t);
    return visible;
}
#endif

float rangeFalloff(float dist, float range) {
    float inverseSquare = 1.0 / max(dist * dist, 0.0001);
    if (range <= 0.0) return inverseSquare;
    float ratio = dist / range;
    float window = clamp(1.0 - ratio * ratio * ratio * ratio, 0.0, 1.0);
    return inverseSquare * window * window;
}

struct Surface {
    vec3 albedo;
    vec3 normal;
    vec3 view;
    vec3 f0;
    float roughness;
    float metallic;
};

// Radiance leaving the surface for one light of unit-normalized direction l.
vec3 shade(Surface s, vec3 l, vec3 radiance) {
    float nl = max(dot(s.normal, l), 0.0);
    if (nl <= 0.0) return vec3(0.0);
    #if defined(SHADING_LAMBERT)
    return s.albedo * radiance * nl;
    #elif defined(SHADING_TOON)
    // uSpecular.w carries the band count for toon shading.
    return s.albedo * radiance * (ceil(nl * uSpecular.w - 0.001) / max(uSpecular.w, 1.0));
    #elif defined(SHADING_PHONG)
    vec3 h = normalize(l + s.view);
    float specular = pow(max(dot(s.normal, h), 0.0), max(uSpecular.w, 1.0));
    return (s.albedo + uSpecular.rgb * specular) * radiance * nl;
    #else
    vec3 h = normalize(l + s.view);
    float nv = max(dot(s.normal, s.view), 0.0001), nh = max(dot(s.normal, h), 0.0), vh = clamp(dot(s.view, h), 0.0, 1.0);
    float a = s.roughness * s.roughness, a2 = a * a;
    float d = nh * nh * (a2 - 1.0) + 1.0;
    float distribution = a2 / (PI * d * d);
    float visibility = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2), 0.0001);
    vec3 fresnel = s.f0 + (1.0 - s.f0) * pow(1.0 - vh, 5.0);
    vec3 diffuse = s.albedo * (1.0 - s.metallic) * (1.0 - fresnel);
    // Light units are scaled by PI so a unit white light fully lights a white diffuse surface.
    vec3 lit = diffuse + distribution * visibility * fresnel * PI;
    if (uSheen.r + uSheen.g + uSheen.b > 0.0) {
        // Cloth lobe: an inverted Gaussian that brightens toward grazing angles.
        float inverse = 1.0 / max(uSheen.w, 0.07);
        lit += uSheen.rgb * ((2.0 + inverse) * pow(max(1.0 - nh * nh, 0.0), inverse * 0.5) / (2.0 * PI)) / (4.0 * (nl + nv - nl * nv)) * PI;
    }
    if (uClearcoat.x > 0.0) {
        // A second, dielectric lobe on top; the base layer loses what the coat reflects.
        float ca = max(uClearcoat.y, 0.045); ca *= ca;
        float ca2 = ca * ca, cd = nh * nh * (ca2 - 1.0) + 1.0;
        float coatFresnel = (0.04 + 0.96 * pow(1.0 - vh, 5.0)) * uClearcoat.x;
        lit = lit * (1.0 - coatFresnel) + ca2 / (PI * cd * cd) * (0.25 / max(vh * vh, 0.0001)) * coatFresnel * PI;
    }
    return lit * radiance * nl;
    #endif
}

#if defined(CUSTOM_FRAGMENT) || defined(CUSTOM_NORMAL)
uniform vec4 uCustom[4];
#endif
#ifdef CUSTOM_FRAGMENT
/*CUSTOM_FRAGMENT*/
#endif
#ifdef CUSTOM_NORMAL
/*CUSTOM_NORMAL*/
#endif

vec3 toneMap(vec3 color) {
    color *= uOutput.z;
    if (uOutput.w > 1.5) {
        // Filmic curve fit commonly used for ACES-like output.
        color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), 0.0, 1.0);
    } else if (uOutput.w > 0.5) color = color / (1.0 + color);
    return color;
}
vec3 encodeSrgb(vec3 color) {
    color = clamp(color, 0.0, 1.0);
    return mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), color));
}
#endif

void main() {
    // Some instances or bones mirror and some do not, so no culling fits them all: the side not shown is left out here.
    #if defined(DISCARD_FAR)
    if (gl_FrontFacing == (vTangent.w > 32.0)) discard;
    #elif defined(DISCARD_NEAR)
    if (gl_FrontFacing != (vTangent.w > 32.0)) discard;
    #endif
    #ifndef DEPTH_ONLY
    for (int i = 0; i < int(uClipInfo.x); i++) if (dot(vWorldPosition, uClipPlanes[i].xyz) + uClipPlanes[i].w < 0.0) discard;
    #endif
    #if !defined(DEPTH_ONLY) || defined(CUSTOM_FRAGMENT)
    surfacePixel = gl_FragCoord.xy;
    #endif
    vec4 base = uColor * vColor;
    #ifdef USE_MAP
    vec4 mapColor = texture(uMap, vUv);
    #ifdef MAP_FROM_TARGET
    // Target pixels carry alpha-weighted RGB. Material shading uses straight color.
    mapColor.rgb = mapColor.a > 0.0 ? mapColor.rgb / mapColor.a : vec3(0.0);
    #endif
    base *= mapColor;
    #endif
    #ifdef USE_SPLAT
    {
        // Ground layers, each weighted by its channel of the weight map.
        vec4 share = texture(uSplatWeights, vUv);
        float total = share.r + share.g + share.b + share.a;
        share = total > 0.0001 ? share / total : vec4(1.0, 0.0, 0.0, 0.0);
        base.rgb *= texture(uSplat0, vUv * uSplatRepeat.x).rgb * share.r + texture(uSplat1, vUv * uSplatRepeat.y).rgb * share.g
            + texture(uSplat2, vUv * uSplatRepeat.z).rgb * share.b + texture(uSplat3, vUv * uSplatRepeat.w).rgb * share.a;
    }
    #endif
    #ifdef USE_SOFT_DEPTH
    {
        // Fade out over the last stretch before the solid surface behind this pixel.
        float stored = texelFetch(uSceneDepth, ivec2(gl_FragCoord.xy), 0).r * 2.0 - 1.0;
        surfacePixel = vec2(gl_FragCoord.x, float(textureSize(uSceneDepth, 0).y) - gl_FragCoord.y);
        sceneDistance = uLightCounts.w > 0.5 ? (uPointShadow.w - stored) / uPointShadow.z : uPointShadow.w / (stored + uPointShadow.z);
        surfaceDistance = -(uView * vec4(vWorldPosition, 1.0)).z;
        #ifndef USE_TRANSMISSION
        base.a *= clamp((sceneDistance - surfaceDistance) / max(uSoftness, 0.0001), 0.0, 1.0);
        #endif
    }
    #endif
    #ifdef POINTS
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    #endif
    #if defined(ALPHA_MASK) && defined(ALPHA_TO_COVERAGE)
    // The cut is spread over about a pixel, and the multisampled pass covers that share of the pixel's samples.
    float alphaCoverage = clamp((base.a - uAlphaCutoff) / max(fwidth(base.a), 0.0001) + 0.5, 0.0, 1.0);
    if (alphaCoverage <= 0.0) discard;
    #elif defined(ALPHA_MASK)
    if (base.a < uAlphaCutoff) discard;
    #endif
    #ifdef DEPTH_ONLY
    #ifdef CUSTOM_FRAGMENT
    // The hook runs for its discard, given the unlit color; a blended surface keeps the hook's alpha.
    base.a = customFragment(base, vWorldPosition, normalize(vNormal), vUv).a;
    #endif
    #ifdef ALPHA_BLEND
    if (base.a < 0.5) discard;
    #endif
    outColor = vec4(1.0);
    #else
    vec3 color;
    #ifdef SHADING_UNLIT
    color = base.rgb;
    #elif defined(SHADING_MATCAP)
    vec3 viewNormal = normalize(mat3(uView) * surfaceNormal());
    color = base.rgb * texture(uEmissiveMap, viewNormal.xy * 0.5 + 0.5).rgb;
    #else
    Surface s;
    s.normal = surfaceNormal();
    #ifdef CUSTOM_NORMAL
    s.normal = normalize(customNormal(s.normal, vWorldPosition, vUv));
    #endif
    s.view = normalize(uCameraPosition.xyz - vWorldPosition);
    s.albedo = base.rgb;
    s.metallic = uSurface.x;
    s.roughness = uSurface.y;
    #ifdef USE_MR_MAP
    vec4 mr = texture(uMetallicRoughnessMap, vUv);
    s.metallic *= mr.b;
    s.roughness *= mr.g;
    #endif
    s.roughness = clamp(s.roughness, 0.045, 1.0);
    s.f0 = mix(vec3(0.04), s.albedo, s.metallic);
    float occlusion = 1.0;
    #ifdef USE_AO_MAP
    #ifdef AO_UV1
    occlusion = mix(1.0, texture(uOcclusionMap, vUv1).r, uSurface.w);
    #else
    occlusion = mix(1.0, texture(uOcclusionMap, vUv).r, uSurface.w);
    #endif
    #endif

    #ifdef USE_TRANSMISSION
    // Light that passes through replaces that share of the diffuse reflection.
    // What the surface reflects at this angle does not pass through it.
    float through = uExtra.y * (1.0 - s.metallic) * (1.0 - (0.04 + 0.96 * pow(1.0 - clamp(dot(s.normal, s.view), 0.0, 1.0), 5.0)));
    vec3 passed = vec3(0.0);
    {
        vec3 bent = refract(-s.view, s.normal, 1.0 / max(uRefraction.x, 1.0));
        vec4 here = uViewProjection * vec4(vWorldPosition, 1.0), there = uViewProjection * vec4(vWorldPosition + bent * uRefraction.y, 1.0);
        vec2 at = gl_FragCoord.xy / vec2(textureSize(uSceneColor, 0)) + (there.xy / max(there.w, 0.0001) - here.xy / here.w) * 0.5 * uClipInfo.zw;
        // A rough surface scatters the view: average a spiral of taps that widens with roughness.
        float spread = s.roughness * s.roughness * 0.25 / max(here.w, 1.0);
        for (int i = 0; i < 12; i++) {
            float turn = float(i) * 2.399963, reach = sqrt((float(i) + 0.5) / 12.0) * spread;
            passed += texture(uSceneColor, clamp(at + vec2(cos(turn), sin(turn)) * reach, vec2(0.0), vec2(1.0))).rgb;
        }
        passed /= 12.0;
    }
    // Tint of the material, deepened by the distance travelled inside it.
    vec3 tint = s.albedo;
    float travelled = uRefraction.y;
    #ifdef USE_SOFT_DEPTH
    // With a depth image the light's path through the material is the real gap to what lies behind.
    travelled = max(sceneDistance - surfaceDistance, 0.0);
    #endif
    if (uRefraction.z > 0.0) tint *= pow(max(uAttenuation, vec3(0.0001)), vec3(travelled / uRefraction.z));
    s.albedo *= 1.0 - through;
    float clear = 1.0;
    #endif
    #ifdef USE_REFLECTION_MAP
    vec3 mirrored;
    float mirrorClear = 1.0;
    {
        // The mirror camera sees the scene flipped left to right.
        vec4 at = uViewProjection * vec4(vWorldPosition, 1.0);
        vec2 where = at.xy / max(at.w, 0.0001) * 0.5 + 0.5;
        where = vec2(1.0 - where.x, where.y) + s.normal.xz * uReflection.y;
        float facing = clamp(dot(s.normal, s.view), 0.0, 1.0);
        mirrored = texture(uReflectionMap, clamp(where, vec2(0.002), vec2(0.998))).rgb * (s.f0 + (1.0 - s.f0) * pow(1.0 - facing, 5.0)) * uReflection.x;
    }
    #endif
    // Indirect light: ambient, hemisphere and optional environment map.
    vec3 diffuseAlbedo = s.albedo;
    #ifdef SHADING_STANDARD
    diffuseAlbedo *= 1.0 - s.metallic;
    #endif
    vec3 irradiance = uAmbient.rgb + mix(uHemisphereGround.rgb, uHemisphereSky.rgb, s.normal.y * 0.5 + 0.5);
    #ifdef USE_ENVIRONMENT
    irradiance += textureLod(uEnvironment, s.normal, uOutput.y).rgb * uOutput.x * uEnvironmentScale;
    #endif
    #ifdef USE_LIGHT_MAP
    #ifdef LIGHT_UV1
    irradiance += texture(uLightMap, vUv1).rgb * uExtra.x;
    #else
    irradiance += texture(uLightMap, vUv).rgb * uExtra.x;
    #endif
    #endif
    color = diffuseAlbedo * irradiance * occlusion;
    #if defined(SHADING_STANDARD) && !defined(USE_REFLECTION_MAP)
    {
        vec3 reflected = reflect(-s.view, s.normal);
        float nv = max(dot(s.normal, s.view), 0.0);
        #ifdef USE_ENVIRONMENT
        vec3 prefiltered = textureLod(uEnvironment, reflected, s.roughness * uOutput.y).rgb * uOutput.x * uEnvironmentScale;
        #else
        // The ambient and hemisphere light stand in for a missing environment map, so metals do not go black.
        vec3 prefiltered = (uAmbient.rgb + mix(uHemisphereGround.rgb, uHemisphereSky.rgb, reflected.y * 0.5 + 0.5)) * uEnvironmentScale;
        #endif
        // Analytic approximation of the split-sum environment BRDF.
        vec4 r = s.roughness * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
        float a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
        vec2 scaleBias = vec2(-1.04, 1.04) * a004 + r.zw;
        color += prefiltered * (s.f0 * scaleBias.x + scaleBias.y) * occlusion;
    }
    #endif

    int directionalCount = int(uLightCounts.x), pointCount = int(uLightCounts.y), spotCount = int(uLightCounts.z);
    for (int i = 0; i < directionalCount; i++) {
        float visible = 1.0;
        #ifdef RECEIVE_SHADOW
        if (uDirectionalDirection[i].w >= 0.0) {
            visible = float(i) == uCascadeInfo.x ? cascadedShadowFactor(int(uDirectionalDirection[i].w), vWorldPosition, s.normal) : shadowFactor(int(uDirectionalDirection[i].w), vWorldPosition, s.normal);
        }
        #endif
        if (visible > 0.0) color += shade(s, -uDirectionalDirection[i].xyz, uDirectionalColor[i].rgb) * visible;
    }
    for (int i = 0; i < pointCount; i++) {
        vec3 toLight = uPointPosition[i].xyz - vWorldPosition;
        float dist = length(toLight);
        float visible = 1.0;
        #ifdef RECEIVE_SHADOW
        if (float(i) == uPointShadow.x) visible = pointShadowFactor(int(uPointShadow.y), -toLight, vWorldPosition, s.normal);
        #endif
        color += shade(s, toLight / max(dist, 0.0001), uPointColor[i].rgb * rangeFalloff(dist, uPointPosition[i].w)) * visible;
    }
    // Point lights past the eight: only those whose range reaches this pixel's screen tile are visited.
    if (uTileInfo.x > 0.5) {
        ivec2 tileAt = clamp(ivec2((gl_FragCoord.xy - vec2(uTileGrid.w, uTileInfo.w)) / uTileGrid.z), ivec2(0), ivec2(uTileGrid.xy) - 1);
        vec4 head = tiledTexel(int(uTileInfo.y) + tileAt.y * int(uTileGrid.x) + tileAt.x);
        int first = int(head.x), tileCount = int(head.y);
        for (int k = 0; k < 32; k++) {
            if (k >= tileCount) break;
            int slot = first + k;
            int lightIndex = int(tiledTexel(int(uTileInfo.z) + slot / 4)[slot % 4]);
            vec4 lightPosition = tiledTexel(lightIndex * 2), lightColor = tiledTexel(lightIndex * 2 + 1);
            vec3 toLight = lightPosition.xyz - vWorldPosition;
            float dist = length(toLight);
            if (dist >= lightPosition.w) continue;
            color += shade(s, toLight / max(dist, 0.0001), lightColor.rgb * rangeFalloff(dist, lightPosition.w));
        }
    }
    for (int i = 0; i < spotCount; i++) {
        vec3 toLight = uSpotPosition[i].xyz - vWorldPosition;
        float dist = length(toLight);
        vec3 l = toLight / max(dist, 0.0001);
        float cone = smoothstep(uSpotCone[i].x, uSpotCone[i].y, dot(-l, uSpotDirection[i].xyz));
        if (cone <= 0.0) continue;
        float visible = 1.0;
        #ifdef RECEIVE_SHADOW
        if (uSpotDirection[i].w >= 0.0) visible = shadowFactor(int(uSpotDirection[i].w), vWorldPosition, s.normal);
        #endif
        color += shade(s, l, uSpotColor[i].rgb * rangeFalloff(dist, uSpotPosition[i].w) * cone) * visible;
    }
    #endif

    #ifndef SHADING_MATCAP
    vec3 emissive = uEmissive;
    #ifdef USE_EMISSIVE_MAP
    #ifdef EMISSIVE_UV1
    emissive *= texture(uEmissiveMap, vUv1).rgb;
    #else
    emissive *= texture(uEmissiveMap, vUv).rgb;
    #endif
    #endif
    color += emissive;
    #endif

    #ifdef CUSTOM_FRAGMENT
    vec4 customized = customFragment(vec4(color, base.a), vWorldPosition, normalize(vNormal), vUv);
    color = customized.rgb; base.a = customized.a;
    #ifdef USE_TRANSMISSION
    // On a see-through material the hook's alpha is how much still passes: 0 covers what lies behind.
    through *= clamp(customized.a, 0.0, 1.0);
    #endif
    #endif
    #ifdef USE_FOG
    if (uFogParams.x > 0.5) {
        float dist = length(uCameraPosition.xyz - vWorldPosition);
        float fog = uFogParams.x > 1.5 ? 1.0 - exp(-uFogParams.y * uFogParams.y * dist * dist)
            : smoothstep(uFogParams.y, uFogParams.z, dist);
        color = mix(color, uFogColor.rgb, clamp(fog, 0.0, 1.0));
        #ifdef USE_TRANSMISSION
        clear = 1.0 - clamp(fog, 0.0, 1.0);
        #endif
        #ifdef USE_REFLECTION_MAP
        mirrorClear = 1.0 - clamp(fog, 0.0, 1.0);
        #endif
    }
    #endif
    #ifdef TONE_MAPPED
    color = toneMap(color);
    #endif
    #ifdef USE_TRANSMISSION
    // The stored scene is display-ready, so it joins after tone mapping; the canvas holds it sRGB-encoded.
    #ifndef LINEAR_OUTPUT
    passed = mix(passed / 12.92, pow((passed + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), passed));
    #endif
    color += passed * tint * through * clear;
    #endif
    #ifdef USE_REFLECTION_MAP
    // The mirror image is display-ready too.
    color += mirrored * mirrorClear;
    #endif
    #ifdef LINEAR_OUTPUT
    // sRGB render targets encode on write; hand them linear values. Fixed-point
    // targets clamp by themselves, and half-float targets must keep values above 1.
    color = max(color, vec3(0.0));
    #else
    color = encodeSrgb(color);
    #endif
    #ifdef ALPHA_BLEND
    #ifdef PREMULTIPLIED_ALPHA
    color *= base.a;
    #endif
    outColor = vec4(color, base.a);
    #elif defined(ALPHA_TO_COVERAGE)
    outColor = vec4(color, alphaCoverage);
    #else
    outColor = vec4(color, 1.0);
    #endif
    #endif
}
`,dt={declare:`out vec3 vObjectPosition;
out vec3 vObjectNormal;
`,write:`
    vObjectPosition = aPosition;
    #ifdef USE_NORMAL
    vObjectNormal = aNormal;
    #else
    // Without normals the facet gives one from derivatives: which way round depends on whether the model is mirrored.
    vObjectNormal = vec3(turn);
    #endif`},ht={declare:`in vec3 vObjectPosition;
in vec3 vObjectNormal;
// The surface here in the coordinates of the geometry, and its normal there; hooks may read them.
vec3 objectPosition;
vec3 objectNormal;
// How both places change from this pixel to its neighbours: together they tell how the geometry lies in the world.
vec3 objectAcross, objectDown, worldAcross, worldDown;
// The slope of a height over the geometry's coordinates, as a vector along the surface in the world: a hook takes it
// from the normal to draw relief. It is as steep on a large model as on a small one.
vec3 objectSlopeToWorld(vec3 slope, vec3 normal) {
    vec3 a = cross(worldDown, normal), b = cross(normal, worldAcross);
    float turn = dot(worldAcross, a), spread = length(cross(objectAcross, objectDown)), area = length(cross(worldAcross, worldDown));
    if (area < 1.0e-30 || spread < 1.0e-30) return vec3(0.0);
    // Where a smooth normal leans far from its facet the division would run away, so the lean counts to a quarter.
    turn = (turn < 0.0 ? -1.0 : 1.0) * max(abs(turn), 0.25 * area);
    return (a * dot(slope, objectAcross) + b * dot(slope, objectDown)) / turn * sqrt(area / spread);
}
`,read:`
    objectPosition = vObjectPosition;
    objectAcross = dFdx(vObjectPosition); objectDown = dFdy(vObjectPosition);
    worldAcross = dFdx(vWorldPosition); worldDown = dFdy(vWorldPosition);
    #ifdef USE_NORMAL
    objectNormal = vObjectNormal;
    #else
    objectNormal = cross(objectAcross, objectDown) * vObjectNormal.x;
    #endif
    objectNormal /= max(length(objectNormal), 1.0e-30);`};function tt(h,t,r){let e=h.lastIndexOf(t)+t.length;return h.slice(0,e)+r+h.slice(e)}w(tt,"after");function rt(h,t="",r="",e=""){let i=`#version 300 es
precision highp float;
precision highp int;
`+h.map(a=>"#define "+a+`
`).join(""),s={vertex:i+ut.replace("/*CUSTOM_VERTEX*/",()=>r),fragment:i+ct.replace("/*CUSTOM_FRAGMENT*/",()=>t).replace("/*CUSTOM_NORMAL*/",()=>e)};if(!h.includes("OBJECT_SPACE"))return s;let n=dt,o=ht;return{vertex:tt(s.vertex,"vWorldPosition = world.xyz;",n.write).replace(`
out vec4 vColor;
`,a=>a+n.declare),fragment:tt(s.fragment,"void main() {",o.read).replace(`
in vec4 vColor;
`,a=>a+o.declare)}}w(rt,"buildMaterialShader3D");var nt=Object.freeze({vertex:`#version 300 es
precision highp float;
uniform mat4 uInverseViewProjection;
out vec3 vDirection;
void main() {
    vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
    vec4 far = uInverseViewProjection * vec4(corner, 1.0, 1.0);
    vec4 near = uInverseViewProjection * vec4(corner, -1.0, 1.0);
    vDirection = far.xyz / far.w - near.xyz / near.w;
    gl_Position = vec4(corner, 1.0, 1.0);
}
`,fragment:`#version 300 es
precision highp float;
uniform samplerCube uEnvironment;
uniform vec4 uOutput; // x: intensity, y: 1 keeps linear output, z: exposure, w: tone mapping
in vec3 vDirection;
out vec4 outColor;
void main() {
    vec3 color = texture(uEnvironment, normalize(vDirection)).rgb * uOutput.x * uOutput.z;
    if (uOutput.w > 1.5) color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), 0.0, 1.0);
    else if (uOutput.w > 0.5) color = color / (1.0 + color);
    color = clamp(color, 0.0, 1.0);
    if (uOutput.y < 0.5) color = mix(color * 12.92, 1.055 * pow(color, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), color));
    outColor = vec4(color, 1.0);
}
`});var st=["position","normal","uv","tangent","color","joints","weights","uv1"],fe=600,k=class{static{w(this,"GpuResources3D")}#e;#c;residency;#s=new Map;#r=new Map;#n;#o=new Map;#f=new Map;#d=new Map;#a=new Map;#l=new Map;#u=new Map;#h=new Map;#R;#m;#w;#g;#v=1;constructor(t,r){this.#e=t,this.#c=r,this.residency=new $e(r,(e,i)=>this.prepareChain(e,i),e=>this.releaseTexture(e)),this.#R=t.getExtension("EXT_texture_filter_anisotropic"),this.#m=this.#R?t.getParameter(34047):1,this.#w=t.getParameter(t.MAX_TEXTURE_SIZE),this.#g=t.getExtension("EXT_color_buffer_float")!==null||t.getExtension("EXT_color_buffer_half_float")!==null}get floatTargets(){return this.#g}get counts(){return{programs:this.#s.size,geometries:this.#o.size,textures:this.#l.size}}get hasPendingPrograms(){return this.#r.size>0}canUsePreparedAlternative(t,r){return this.#r.has(t)&&this.#s.has(r)}program(t,r){let e=this.#s.get(t);return e||this.finishProgram(this.startProgram(t,r),!1)}async preparePrograms(t){let r=this.#e;if(this.requireProgramContext(),!t.some(({key:n})=>!this.#s.has(n)))return;let e=r.getExtension("KHR_parallel_shader_compile")?.COMPLETION_STATUS_KHR,i=new Set,s;try{for(let{key:n,sources:o}of t)this.#s.has(n)||i.add(this.startProgram(n,o))}catch(n){s={error:n}}for(;i.size;){this.requireProgramContext();for(let n of i)if(!(!n.result&&e!==void 0&&!r.getProgramParameter(n.program,e))){try{this.finishProgram(n,!0)}catch(o){s??={error:o}}i.delete(n)}i.size&&await new Promise(n=>setTimeout(n,0))}if(s)throw s.error}requireProgramContext(){if(this.#n==="disposed")throw new p("WORLD3D_DISPOSED","renderer");if(this.#n==="lost"||this.#e.isContextLost())throw new p("WORLD3D_CONTEXT_LOST","program preparation")}startProgram(t,r){this.requireProgramContext();let e=this.#r.get(t);if(e)return e;let i=this.#e,{vertex:s,fragment:n}=r(),o=[],a=null;try{for(let[u,c]of[[i.VERTEX_SHADER,s],[i.FRAGMENT_SHADER,n]]){let l=i.createShader(u);if(!l)throw new p("WORLD3D_CONTEXT_LOST","createShader");o.push(l),i.shaderSource(l,c),i.compileShader(l)}if(a=i.createProgram(),!a)throw new p("WORLD3D_CONTEXT_LOST","createProgram");for(let u of o)i.attachShader(a,u);i.linkProgram(a);let f={key:t,program:a,shaders:o};return this.#r.set(t,f),f}catch(f){if(!i.isContextLost()){for(let u of o)i.deleteShader(u);a&&i.deleteProgram(a)}throw f}}finishProgram(t,r){this.requireProgramContext();let e=t.result;if(e){if("error"in e)throw e.error;return e.value}let i=this.#e,{key:s,program:n,shaders:o}=t;try{let a=i.getProgramParameter(n,i.LINK_STATUS);if(this.requireProgramContext(),!a){let u=[...o.map(c=>i.getShaderInfoLog(c)),i.getProgramInfoLog(n)].filter(Boolean).join(`
`);throw new p("WORLD3D_SHADER_FAILED",s+`
`+u)}let f=this.initializeProgram(n,r);return this.requireProgramContext(),t.result={value:f},this.#s.set(s,f),f}catch(a){throw t.result={error:a},i.isContextLost()||i.deleteProgram(n),a}finally{if(this.#r.delete(s),!i.isContextLost())for(let a of o)i.deleteShader(a)}}initializeProgram(t,r){let e=this.#e,i={},s=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let f=0;f<s;f++){let u=e.getActiveUniform(t,f);if(!u)continue;let c=u.name.replace(/\[0\]$/,""),l=e.getUniformLocation(t,u.name);l&&(i[c]=l)}let n=e.getUniformBlockIndex(t,"Frame");n!==e.INVALID_INDEX&&e.uniformBlockBinding(t,n,0);let o={uMap:m.map,uNormalMap:m.normalMap,uMetallicRoughnessMap:m.metallicRoughnessMap,uOcclusionMap:m.occlusionMap,uEmissiveMap:m.emissiveMap,uLightMap:m.lightMap,uReflectionMap:m.reflectionMap,uSceneDepth:m.sceneDepth,uTiledLights:m.tiledLights,uSplatWeights:m.lightMap,uSplat0:m.map,uSplat1:m.emissiveMap,uSplat2:m.occlusionMap,uSplat3:m.metallicRoughnessMap,uEnvironment:m.environment,uShadowMap:m.shadow,uBoneTexture:m.bones,uMorphTexture:m.morph,uSceneColor:m.sceneColor},a=r?e.getParameter(e.CURRENT_PROGRAM):void 0;e.useProgram(t);try{for(let f in o)i[f]&&e.uniform1i(i[f],o[f])}finally{a!==void 0&&a!==t&&!e.isContextLost()&&e.useProgram(a)}return{id:this.#v++,program:t,uniforms:i}}get geometryMemory(){let t=0,r=0,e=0,i=0,s=0;for(let n of this.#f.values())n.byteLength<0||(t++,r+=n.byteLength,s+=(n.references-1)*n.byteLength);for(let n of this.#o.values()){for(let o of n.buffers.values())!o.dynamic||o.byteLength<0||(t++,r+=o.byteLength);n.index&&n.index.byteLength>=0&&(e++,i+=n.index.byteLength),n.wire&&(e++,i+=n.wire.byteLength)}return Object.freeze({vertexBuffers:t,vertexBytes:r,indexBuffers:e,indexBytes:i,sharedVertexBytes:s,totalBytes:r+i})}releaseVertex(t){--t.references===0&&(t.dynamic||this.#f.delete(t.source),this.#e.deleteBuffer(t.buffer))}vertexBuffer(t,r){let e=t.dynamic;if(r?.source===t&&r.dynamic===e)return r;let i=e?void 0:this.#f.get(t);return i?i.references++:r?.references===1&&r.dynamic===e?(e||this.#f.delete(r.source),r.source=t,r.version=-1,i=r):i={buffer:this.buffer(),source:t,version:-1,byteLength:-1,dynamic:e,references:1},r&&r!==i&&this.releaseVertex(r),e||this.#f.set(t,i),i}upload(t,r,e){if(r.source===e&&r.version===e.version)return;let i=this.#e,s=e.data;i.bindBuffer(t,r.buffer),r.byteLength===s.byteLength?i.bufferSubData(t,0,s):i.bufferData(t,s,e.dynamic?i.DYNAMIC_DRAW:i.STATIC_DRAW),r.byteLength=s.byteLength,r.source=e,r.version=e.version}glType(t){let r=this.#e;return t instanceof Float32Array?r.FLOAT:t instanceof Uint16Array?r.UNSIGNED_SHORT:t instanceof Uint32Array?r.UNSIGNED_INT:t instanceof Uint8Array?r.UNSIGNED_BYTE:t instanceof Int16Array?r.SHORT:r.BYTE}buffer(){let t=this.#e.createBuffer();if(!t)throw new p("WORLD3D_CONTEXT_LOST","createBuffer");return t}bindAttributes(t,r){let e=this.#e;for(let i of st){let s=O[i],n=t.getAttribute(i),o=r.buffers.get(i);if(!n||!o){e.disableVertexAttribArray(s);continue}e.bindBuffer(e.ARRAY_BUFFER,o.buffer),e.enableVertexAttribArray(s),i==="joints"?e.vertexAttribIPointer(s,n.itemSize,this.glType(n.data),0,0):e.vertexAttribPointer(s,n.itemSize,this.glType(n.data),n.normalized,0,0)}e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,r.index?r.index.buffer:null)}geometry(t){let r=this.#e,e=this.#o.get(t);if(e&&!e.bindingsDirty&&e.version===t.version&&e.layoutVersion===t.layoutVersion){let o=!1;for(let[f,u]of e.buffers){let c=t.getAttribute(f);if(c!==u.source||c.version!==u.version||c.dynamic!==u.dynamic){o=!0;break}}let a=t.index;if(!o&&(!e.index||e.index.source===a&&e.index.version===a?.version))return e}if(!e){let o=r.createVertexArray();if(!o)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");let a={vao:o,buffers:new Map,bindingsDirty:!0,index:void 0,wire:void 0,layoutVersion:-1,version:-1,indexType:r.UNSIGNED_SHORT,indexed:!1,morph:void 0,unsubscribe:t.onDispose(()=>this.releaseGeometry(t))};this.#o.set(t,e=a)}let i=e.layoutVersion!==t.layoutVersion,s=!1;r.bindVertexArray(null);for(let o of st){let a=t.getAttribute(o),f=e.buffers.get(o);if(!a){if(f){if(!s){let c=r.createVertexArray();if(!c)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");r.deleteVertexArray(e.vao),e.vao=c,s=!0}this.releaseVertex(f),e.buffers.delete(o)}continue}let u=this.vertexBuffer(a,f);u!==f&&(e.buffers.set(o,u),e.bindingsDirty=!0),this.upload(r.ARRAY_BUFFER,u,a)}let n=t.index;return n?(e.index??={buffer:this.buffer(),source:void 0,version:-1,byteLength:-1},r.bindVertexArray(e.vao),this.upload(r.ELEMENT_ARRAY_BUFFER,e.index,n),e.indexType=this.glType(n.data)):e.index&&(r.deleteBuffer(e.index.buffer),e.index=void 0),e.indexed=n!==void 0,(i||e.bindingsDirty)&&(r.bindVertexArray(e.vao),this.bindAttributes(t,e),i&&this.buildMorph(t,e),this.releaseWire(e),this.releaseInstanceArrays(e),e.bindingsDirty=!1),r.bindVertexArray(null),e.layoutVersion=t.layoutVersion,e.version=t.version,e}buildMorph(t,r){let e=this.#e,i=t.morphTargets;if(r.morph&&(e.deleteTexture(r.morph.texture),r.morph=void 0),i.length===0)return;let s=t.vertexCount,n=i.some(l=>l.normal)?2:1,o=i.length*n*s,a=Math.min(this.#w,Math.max(1,Math.ceil(Math.sqrt(o)))),f=Math.ceil(o/a);if(f>this.#w)throw new p("WORLD3D_BUDGET","morph target data");let u=new Float32Array(a*f*4);i.forEach((l,E)=>{[l.position,l.normal].slice(0,n).forEach((v,g)=>{if(!v)return;let b=(E*n+g)*s*4;for(let T=0;T<s;T++)u[b+T*4]=v[T*3],u[b+T*4+1]=v[T*3+1],u[b+T*4+2]=v[T*3+2]})});let c=this.dataTexture(a,f,u);r.morph={texture:c,width:a,attributes:n,vertexCount:s}}dataTexture(t,r,e){let i=this.#e,s=i.createTexture();if(!s)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return i.activeTexture(i.TEXTURE0+m.morph),i.bindTexture(i.TEXTURE_2D,s),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,t,r,0,i.RGBA,i.FLOAT,e),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),s}wireframe(t){let r=this.#o.get(t),e=Qe(t);if(r.wire&&r.wire.version===e)return r.wire;let i=this.#e,s=Ze(t,t.vertexCount>65535);this.releaseWire(r);let n=this.buffer(),o=i.createVertexArray();if(!o)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");i.bindVertexArray(o),this.bindAttributes(t,r),i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,n),i.bufferData(i.ELEMENT_ARRAY_BUFFER,s,i.STATIC_DRAW),i.bindVertexArray(null);let a={vao:o,buffer:n,source:void 0,version:e,byteLength:s.byteLength,count:s.length,type:this.glType(s)};return r.wire=a,a}indexBuffer(t){return this.#o.get(t)?.index?.buffer??null}releaseWire(t){t.wire&&(this.#e.deleteBuffer(t.wire.buffer),this.#e.deleteVertexArray(t.wire.vao),t.wire=void 0)}releaseGeometry(t){let r=this.#o.get(t),e=this.#e;if(r){this.#o.delete(t),this.releaseInstanceArrays(r);for(let i of r.buffers.values())this.releaseVertex(i);r.index&&e.deleteBuffer(r.index.buffer),this.releaseWire(r),r.morph&&e.deleteTexture(r.morph.texture),e.deleteVertexArray(r.vao)}}releaseInstanceArrays(t){if(t.instances){for(let r of t.instances)r.vao&&this.#e.deleteVertexArray(r.vao),r.vao=void 0,r.owner=void 0;t.instances.clear()}}instanceBuffer(){return{buffer:this.buffer(),source:void 0,version:-1,byteLength:-1,uploadedCount:0}}uploadInstances(t,r,e,i,s){if(t.source===r&&t.version===s&&i<=t.uploadedCount)return;let n=this.#e;n.bindBuffer(n.ARRAY_BUFFER,t.buffer),t.byteLength!==r.byteLength?(n.bufferData(n.ARRAY_BUFFER,r,n.DYNAMIC_DRAW),t.byteLength=r.byteLength,t.uploadedCount=r.length/e):(i>0&&n.bufferSubData(n.ARRAY_BUFFER,0,r,0,i*e),t.uploadedCount=i),t.source=r,t.version=s}instances(t,r){let e=this.#e,i=t.geometry;this.geometry(i);let s=this.#o.get(i),n=s.instances??=new Set,o=this.#d.get(t);o||(o={vao:void 0,owner:void 0,matrices:this.instanceBuffer(),colors:void 0,lastFrame:r},this.#d.set(t,o)),o.lastFrame=r;let a=t instanceof z?t:void 0,f=a?.drawMatrices??t.instanceMatrices,u=a?a.drawColors:t.instanceColors,c=j(t),l=a?.drawAnimation,E=o.owner!==n||!!u!=!!o.colors?.source||l!==void 0&&!o.animation,v=a?void 0:_e(t),g=v?.matrices??t.instanceVersion,b=v?.colors??t.instanceVersion;if(this.uploadInstances(o.matrices,f,16,c,g),u?(o.colors??=this.instanceBuffer(),this.uploadInstances(o.colors,u,t.instanceColorSize,c,b)):o.colors&&(o.colors.source=void 0),l&&(o.animation??=this.instanceBuffer(),this.uploadInstances(o.animation,l,12,c,t.instanceVersion)),!o.vao||o.owner!==n){let T=e.createVertexArray();if(!T)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");o.vao&&e.deleteVertexArray(o.vao),o.owner?.delete(o),o.vao=T,o.owner=n,n.add(o)}if(E){e.bindVertexArray(o.vao),this.bindAttributes(i,s),e.bindBuffer(e.ARRAY_BUFFER,o.matrices.buffer);for(let T=0;T<4;T++){let D=O.instanceMatrix+T;e.enableVertexAttribArray(D),e.vertexAttribPointer(D,4,e.FLOAT,!1,64,T*16),e.vertexAttribDivisor(D,1)}if(o.colors?.source?(e.bindBuffer(e.ARRAY_BUFFER,o.colors.buffer),e.enableVertexAttribArray(O.instanceColor),e.vertexAttribPointer(O.instanceColor,t.instanceColorSize,e.FLOAT,!1,0,0),e.vertexAttribDivisor(O.instanceColor,1)):o.colors&&e.disableVertexAttribArray(O.instanceColor),o.animation){e.bindBuffer(e.ARRAY_BUFFER,o.animation.buffer);for(let T=0;T<3;T++)e.enableVertexAttribArray(O.instanceAnimation+T),e.vertexAttribPointer(O.instanceAnimation+T,4,e.FLOAT,!1,48,T*16),e.vertexAttribDivisor(O.instanceAnimation+T,1)}e.bindVertexArray(null)}return o.vao}bones(t,r){let e=this.#e,i=t.bones.length,s=this.#u.get(t);return(!s||s.count!==i)&&(s&&e.deleteTexture(s.texture),this.#u.set(t,s={texture:this.dataTexture(4,Math.max(i,1),null),version:-1,count:i,lastFrame:r})),s.lastFrame=r,s.version!==t.version&&i>0&&(e.activeTexture(e.TEXTURE0+m.bones),e.bindTexture(e.TEXTURE_2D,s.texture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,4,i,e.RGBA,e.FLOAT,t.boneMatrices),s.version=t.version),s.texture}animations(t){let r=this.#a.get(t);if(!r){let i=Math.max(1,Math.ceil(t.data.length/4/2048)),s=t.data;s.length!==2048*i*4&&(s=new Float32Array(2048*i*4),s.set(t.data)),r=this.dataTexture(2048,i,s),this.#a.set(t,r);let n=this.#e,o=r;t.onDispose(()=>{this.#a.get(t)===o&&(n.deleteTexture(o),this.#a.delete(t))})}return r}applySampler(t,r){let e=this.#e,i=w(n=>n==="clamp"?e.CLAMP_TO_EDGE:n==="mirror"?e.MIRRORED_REPEAT:e.REPEAT,"wrap");e.texParameteri(t,e.TEXTURE_WRAP_S,i(r.wrapS)),e.texParameteri(t,e.TEXTURE_WRAP_T,i(r.wrapT)),e.texParameteri(t,e.TEXTURE_MAG_FILTER,r.magFilter==="nearest"?e.NEAREST:e.LINEAR);let s=r.mipmaps?r.minFilter==="nearest"?e.NEAREST_MIPMAP_LINEAR:e.LINEAR_MIPMAP_LINEAR:r.minFilter==="nearest"?e.NEAREST:e.LINEAR;e.texParameteri(t,e.TEXTURE_MIN_FILTER,s),this.#R&&r.anisotropy>1&&e.texParameterf(t,this.#R.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(r.anisotropy,this.#m))}image(t,r,e){let i=this.#e;if(Ue(r))return i.texImage2D(t,0,e,r.width,r.height,0,i.RGBA,i.UNSIGNED_BYTE,r.data),[r.width,r.height];i.texImage2D(t,0,e,i.RGBA,i.UNSIGNED_BYTE,r);let s=r;return[s.videoWidth??s.naturalWidth??s.width??1,s.videoHeight??s.naturalHeight??s.height??1]}releaseTexture(t){let r=this.#l.get(t);r&&(this.#l.delete(t),r.unsubscribe(),t instanceof Fe&&this.residency.release(t,r),this.#e.deleteTexture(r.texture))}prepareChain(t,r){let e=this.#e,i=this.#l.get(t),s=e.createTexture();if(!s)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture replacement");try{if(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,s),this.compressedImage(r,t.colorSpace==="srgb"),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,r.levels.length-1),this.applySampler(e.TEXTURE_2D,t),e.getError()!==e.NO_ERROR)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture upload");let n=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);if(!n)throw new p("WORLD3D_RESOURCE_FAILED","texture upload fence");return{poll(){let o=e.clientWaitSync(n,0,0);return o===e.TIMEOUT_EXPIRED?"pending":(o===e.ALREADY_SIGNALED||o===e.CONDITION_SATISFIED)&&!e.isContextLost()?"ready":"failed"},finish(o){e.deleteSync(n);let a=i.texture;o&&(i.texture=s,i.minLod=0),e.deleteTexture(o?a:s)}}}catch(n){throw e.deleteTexture(s),n}}textureEntry(t){let r=this.#l.get(t);if(!r){let e=this.#e.createTexture();if(!e)throw new p("WORLD3D_CONTEXT_LOST","createTexture");let i={texture:e,version:-1,maxMip:0,minLod:0,bytes:0,firstMip:0,revision:0,width:1,height:1,unsubscribe:t.onDispose(()=>this.releaseTexture(t))};this.#l.set(t,r=i)}return r}drawing;#i;clearTexture(){if(this.#i)return this.#i;let t=this.#e,r=t.createTexture();if(!r)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return t.bindTexture(t.TEXTURE_2D,r),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),this.#i=r}adaptiveMaps=!1;bindTexture(t,r){let e=this.#e;if(r.source instanceof X){let n=r.source===this.drawing?void 0:this.target(r.source).color;e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,n??this.clearTexture());return}let i=this.textureEntry(r);e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,i.texture),i.version!==r.version&&this.uploadTexture(r,i);let s=this.adaptiveMaps&&me(r)?Math.max(0,Ee(this.#c,i.width,i.height,i.maxMip)-i.firstMip):0;i.minLod!==s&&(e.texParameterf(e.TEXTURE_2D,e.TEXTURE_MIN_LOD,s||-1e3),i.minLod=s)}uploadTexture(t,r){let e=this.#e;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,t.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),K(t.source)?(this.compressedImage(t.source,t.colorSpace==="srgb"),r.width=t.source.width,r.height=t.source.height,r.maxMip=t.source.levels.length-1,e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,r.maxMip)):(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,1e3),[r.width,r.height]=this.image(e.TEXTURE_2D,t.source,t.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8),r.maxMip=t.mipmaps?Math.floor(Math.log2(Math.max(r.width,r.height))):0,t.mipmaps&&e.generateMipmap(e.TEXTURE_2D)),this.applySampler(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),r.version=t.version,this.residency.register(t,r,r.width,r.height,r.maxMip+1)}compressedFormat(t,r){let e=this.#e,s={bc1:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33777,35917],bc3:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33779,35919],bc7:[["EXT_texture_compression_bptc"],36492,36493],"etc2-rgb8":[["WEBGL_compressed_texture_etc"],37492,37493],"etc2-rgba8":[["WEBGL_compressed_texture_etc"],37496,37497],"astc-4x4":[["WEBGL_compressed_texture_astc"],37808,37840]}[t];if(!s)return;let n=s[0].length===2?[s[0][r?1:0]]:s[0];for(let o of n)if(!e.getExtension(o))return;return r?s[2]:s[1]}compressedImage(t,r,e=this.#e.TEXTURE_2D){let i=this.#e,s=this.compressedFormat(t.format,r);if(s===void 0)throw new p("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let n=Le(t,!1);t.levels.forEach((o,a)=>{let{uploadWidth:f,uploadHeight:u}=n.levels[a];i.compressedTexImage2D(e,a,s,f,u,0,o)})}bindCube(t,r){let e=this.#e,i=this.textureEntry(r);if(e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_CUBE_MAP,i.texture),i.version===r.version)return i.maxMip;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);let s=r.faces[0];if(K(s)){let o=r.faces.filter(K);if(o.length!==6||o.some(a=>a.format!==s.format||a.width!==s.width||a.height!==s.width||a.levels.length!==s.levels.length))throw new p("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");return o.forEach((a,f)=>this.compressedImage(a,r.colorSpace==="srgb",e.TEXTURE_CUBE_MAP_POSITIVE_X+f)),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,s.levels.length-1),this.applySampler(e.TEXTURE_CUBE_MAP,r),i.maxMip=s.levels.length-1,i.version=r.version,i.maxMip}let n=1;return r.faces.forEach((o,a)=>{n=Math.max(...this.image(e.TEXTURE_CUBE_MAP_POSITIVE_X+a,o,r.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8))}),r.mipmaps&&e.generateMipmap(e.TEXTURE_CUBE_MAP),this.applySampler(e.TEXTURE_CUBE_MAP,r),i.maxMip=r.mipmaps?Math.floor(Math.log2(n)):0,i.version=r.version,i.maxMip}target(t,r=!1){let e=this.#e;if(t.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let i=this.#h.get(t);if(i&&i.version===t.version)return i;if(t.width>this.#w||t.height>this.#w)throw new p("WORLD3D_BUDGET","render target size");let s=!i;if(!i){let c=e.createFramebuffer(),l=e.createTexture();if(!c||!l)throw c&&e.deleteFramebuffer(c),l&&e.deleteTexture(l),new p("WORLD3D_CONTEXT_LOST","createFramebuffer");i={framebuffer:c,color:l,depth:void 0,depthTexture:void 0,version:-1,unsubscribe:t.onDispose(()=>this.releaseTarget(t))},this.#h.set(t,i)}let n=e.getParameter(e.DRAW_FRAMEBUFFER_BINDING),o=e.getParameter(e.TEXTURE_BINDING_2D),a=e.getParameter(e.RENDERBUFFER_BINDING),f=i.color,u=w(c=>{e.bindTexture(e.TEXTURE_2D,f),c?e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,t.width,t.height,0,e.RGBA,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,r?e.RGBA8:e.SRGB8_ALPHA8,t.width,t.height,0,e.RGBA,e.UNSIGNED_BYTE,null)},"storeColor");try{let c=t.format==="rgba16f"&&this.#g;if(u(c),this.applySampler(e.TEXTURE_2D,t.texture),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,i.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i.color,0),t.depthTexture){if(i.depthTexture??=e.createTexture()??void 0,!i.depthTexture)throw new p("WORLD3D_CONTEXT_LOST","createTexture");e.bindTexture(e.TEXTURE_2D,i.depthTexture),e.texImage2D(e.TEXTURE_2D,0,e.DEPTH_COMPONENT24,t.width,t.height,0,e.DEPTH_COMPONENT,e.UNSIGNED_INT,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,i.depthTexture,0)}else if(t.depth){if(i.depth??=e.createRenderbuffer()??void 0,!i.depth)throw new p("WORLD3D_CONTEXT_LOST","createRenderbuffer");e.bindRenderbuffer(e.RENDERBUFFER,i.depth),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,t.width,t.height),e.framebufferRenderbuffer(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,i.depth)}let l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(!l&&c&&!e.isContextLost()&&(this.#g=!1,u(!1),l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE),!l&&!e.isContextLost())throw new p("WORLD3D_RESOURCE_FAILED","render target is incomplete");return i.version=t.version,i}catch(c){throw s&&(i.unsubscribe(),this.releaseTarget(t)),c}finally{e.bindFramebuffer(e.DRAW_FRAMEBUFFER,n),e.bindTexture(e.TEXTURE_2D,o),e.bindRenderbuffer(e.RENDERBUFFER,a)}}releaseTarget(t){let r=this.#h.get(t),e=this.#e;r&&(this.#h.delete(t),e.deleteFramebuffer(r.framebuffer),e.deleteTexture(r.color),r.depth&&e.deleteRenderbuffer(r.depth),r.depthTexture&&e.deleteTexture(r.depthTexture))}prune(t){if(t%fe!==0)return;let r=this.#e;for(let[e,i]of this.#d)t-i.lastFrame<fe||(r.deleteBuffer(i.matrices.buffer),i.colors&&r.deleteBuffer(i.colors.buffer),i.animation&&r.deleteBuffer(i.animation.buffer),i.vao&&r.deleteVertexArray(i.vao),i.owner?.delete(i),this.#d.delete(e));for(let[e,i]of this.#u)t-i.lastFrame<fe||(r.deleteTexture(i.texture),this.#u.delete(e))}reset(){this.#n="lost",this.residency.clear(!0),this.#r.clear(),this.#i=void 0,this.drawing=void 0;for(let t of this.#o.values())t.unsubscribe();for(let t of this.#l.values())t.unsubscribe();for(let t of this.#h.values())t.unsubscribe();this.#s.clear(),this.#o.clear(),this.#f.clear(),this.#d.clear(),this.#l.clear(),this.#u.clear(),this.#h.clear(),this.#a.clear()}dispose(){let t=this.#e;this.#n="disposed",this.residency.clear(!1);for(let{program:r,shaders:e}of this.#r.values()){for(let i of e)t.deleteShader(i);t.deleteProgram(r)}this.#r.clear();for(let r of[...this.#o.keys()])this.#o.get(r).unsubscribe(),this.releaseGeometry(r);for(let r of this.#l.values())r.unsubscribe(),t.deleteTexture(r.texture);for(let r of this.#d.values())t.deleteBuffer(r.matrices.buffer),r.colors&&t.deleteBuffer(r.colors.buffer),r.animation&&t.deleteBuffer(r.animation.buffer),r.vao&&t.deleteVertexArray(r.vao);for(let r of this.#a.values())t.deleteTexture(r);this.#a.clear();for(let r of this.#u.values())t.deleteTexture(r.texture);for(let r of[...this.#h.keys()])this.#h.get(r).unsubscribe(),this.releaseTarget(r);for(let r of this.#s.values())t.deleteProgram(r.program);this.#i&&t.deleteTexture(this.#i),this.#i=void 0,this.drawing=void 0,this.#s.clear(),this.#l.clear(),this.#d.clear(),this.#u.clear()}};var d=Object.freeze({normal:1,tangent:2,uv:4,color:8,skin:16,morph:32,morphNormals:64,instancing:128,instanceColor:256,receiveShadow:512,fog:1024,toneMapped:2048,environment:4096,points:8192,depthOnly:16384,linearOutput:32768,mapFromTarget:65536,uv1:131072,occlusionSecond:262144,emissiveSecond:524288,lightSecond:1048576,transmission:2097152,skinInstancing:4194304,gpuParticles:8388608,softDepth:16777216,alphaToCoverage:33554432,discardFar:67108864,discardNear:134217728}),pt=new Float32Array([1,0,0,0,1,0,0,0,1]);function ot(h,t,r){let e=w(n=>(t&n)!==0,"has"),i=e(d.uv),s=[];if(r?s.push("DEPTH_ONLY"):s.push(h.shading==="unlit"?"SHADING_UNLIT":h.shading==="lambert"?"SHADING_LAMBERT":h.shading==="phong"?"SHADING_PHONG":h.shading==="toon"?"SHADING_TOON":h.shading==="matcap"?"SHADING_MATCAP":"SHADING_STANDARD"),e(d.normal)&&s.push("USE_NORMAL"),e(d.skin)&&s.push("USE_SKINNING"),e(d.morph)&&s.push("USE_MORPH"),e(d.morphNormals)&&(!r||h.shader?.glslVertex!==void 0)&&s.push("USE_MORPH_NORMALS"),e(d.instancing)&&s.push("USE_INSTANCING"),e(d.skinInstancing)&&s.push("USE_SKIN_INSTANCING"),e(d.gpuParticles)&&!r&&s.push("GPU_PARTICLES"),e(d.softDepth)&&s.push("USE_SOFT_DEPTH"),e(d.points)&&s.push("POINTS"),e(d.discardFar)&&s.push("DISCARD_FAR"),e(d.discardNear)&&s.push("DISCARD_NEAR"),h.screenSpace?s.push("SCREEN_SPACE"):h.billboard&&s.push("BILLBOARD"),i&&h.map&&(s.push("USE_MAP"),e(d.mapFromTarget)&&s.push("MAP_FROM_TARGET")),i&&h.splat&&!r&&s.push("USE_SPLAT"),h.alphaMode==="mask"&&(s.push("ALPHA_MASK"),!r&&e(d.alphaToCoverage)&&s.push("ALPHA_TO_COVERAGE")),h.alphaMode==="blend"&&(s.push("ALPHA_BLEND"),!r&&h.blending==="premultiplied"&&s.push("PREMULTIPLIED_ALPHA")),e(d.color)&&s.push("USE_VERTEX_COLOR"),!r){let n=h.shading!=="unlit"&&h.shading!=="matcap";e(d.instanceColor)&&s.push("USE_INSTANCE_COLOR"),n&&i&&h.normalMap&&(s.push("USE_NORMAL_MAP"),e(d.tangent)&&s.push("USE_TANGENT")),n&&i&&h.metallicRoughnessMap&&h.shading==="standard"&&s.push("USE_MR_MAP");let o=e(d.occlusionSecond),a=e(d.emissiveSecond);n&&(i||o)&&h.occlusionMap&&(s.push("USE_AO_MAP"),o&&s.push("AO_UV1")),(i||a)&&h.emissiveMap&&h.shading!=="matcap"&&(s.push("USE_EMISSIVE_MAP"),a&&s.push("EMISSIVE_UV1")),n&&h.lightMap&&(i||e(d.lightSecond))&&(s.push("USE_LIGHT_MAP"),e(d.lightSecond)&&s.push("LIGHT_UV1")),h.flatShading&&s.push("FLAT_SHADED"),h.side==="double"&&s.push("DOUBLE_SIDED"),n&&e(d.receiveShadow)&&s.push("RECEIVE_SHADOW"),n&&e(d.environment)&&s.push("USE_ENVIRONMENT"),e(d.fog)&&h.fog&&s.push("USE_FOG"),e(d.toneMapped)&&h.toneMapped&&s.push("TONE_MAPPED"),e(d.linearOutput)&&s.push("LINEAR_OUTPUT"),e(d.transmission)&&h.shading==="standard"&&s.push("USE_TRANSMISSION"),h.reflectionMap&&h.shading==="standard"&&s.push("USE_REFLECTION_MAP")}return s}w(ot,"buildMaterialDefinesWebGL23D");function at(h,t,r,e,i,s,n){t.uColor&&h.uniform4f(t.uColor,i.color[0],i.color[1],i.color[2],i.opacity),t.uAlphaCutoff&&h.uniform1f(t.uAlphaCutoff,i.alphaCutoff);let o=t["uCustom[0]"]??t.uCustom;if(o&&i.shader&&h.uniform4fv(o,i.shader.uniforms),t.uMap&&i.map&&r.bindTexture(m.map,i.map),t.uUvTransform){let u=i.map;if(u?.hasTransform){let c=Math.cos(u.rotation),l=Math.sin(u.rotation),E=e;E[0]=c*u.repeat[0],E[1]=l*u.repeat[0],E[2]=0,E[3]=-l*u.repeat[1],E[4]=c*u.repeat[1],E[5]=0,E[6]=u.offset[0],E[7]=u.offset[1],E[8]=1,h.uniformMatrix3fv(t.uUvTransform,!1,E)}else h.uniformMatrix3fv(t.uUvTransform,!1,pt)}if(t.uSprite&&h.uniform4f(t.uSprite,i.rotation,i.sizeAttenuation?1:0,0,0),t.uPointSize&&h.uniform2f(t.uPointSize,i.pointSize,i.sizeAttenuation?1:0),s)return;let a=i.emissiveIntensity;t.uEmissive&&h.uniform3f(t.uEmissive,i.emissive[0]*a,i.emissive[1]*a,i.emissive[2]*a),t.uClearcoat&&h.uniform2f(t.uClearcoat,i.clearcoat,i.clearcoatRoughness),t.uSurface&&h.uniform4f(t.uSurface,i.metallic,i.roughness,0,i.occlusionStrength),t.uNormalScale&&h.uniform2f(t.uNormalScale,n.red?-i.normalScale:i.normalScale,i.invertNormalMapY!==n.green?-i.normalScale:i.normalScale),t.uSpecular&&h.uniform4f(t.uSpecular,i.specular[0],i.specular[1],i.specular[2],i.shading==="toon"?i.toonSteps:i.shininess),t.uEnvironmentScale&&h.uniform1f(t.uEnvironmentScale,i.environmentIntensity),t.uNormalMap&&i.normalMap&&r.bindTexture(m.normalMap,i.normalMap),t.uMetallicRoughnessMap&&i.metallicRoughnessMap&&r.bindTexture(m.metallicRoughnessMap,i.metallicRoughnessMap),t.uOcclusionMap&&i.occlusionMap&&r.bindTexture(m.occlusionMap,i.occlusionMap),t.uEmissiveMap&&i.emissiveMap&&r.bindTexture(m.emissiveMap,i.emissiveMap),t.uLightMap&&i.lightMap&&r.bindTexture(m.lightMap,i.lightMap),t.uReflectionMap&&i.reflectionMap&&r.bindTexture(m.reflectionMap,i.reflectionMap);let f=i.splat;if(t.uSplatRepeat&&f){let u=w(c=>f.layers[c]??f.layers[0],"layer");r.bindTexture(m.map,u(0)),r.bindTexture(m.emissiveMap,u(1)),r.bindTexture(m.occlusionMap,u(2)),r.bindTexture(m.metallicRoughnessMap,u(3)),r.bindTexture(m.lightMap,f.weights),h.uniform4f(t.uSplatRepeat,f.repeat[0]??1,f.repeat[1]??1,f.repeat[2]??1,f.repeat[3]??1)}t.uSoftness&&h.uniform1f(t.uSoftness,i.softness),t.uReflection&&h.uniform2f(t.uReflection,i.reflectionStrength,i.reflectionDistortion),t.uSheen&&h.uniform4f(t.uSheen,i.sheenColor[0]*i.sheen,i.sheenColor[1]*i.sheen,i.sheenColor[2]*i.sheen,i.sheenRoughness),t.uExtra&&h.uniform2f(t.uExtra,i.lightMapIntensity,i.transmission),t.uRefraction&&h.uniform4f(t.uRefraction,i.ior,i.thickness,Number.isFinite(i.attenuationDistance)?i.attenuationDistance:0,0),t.uAttenuation&&h.uniform3f(t.uAttenuation,i.attenuationColor[0],i.attenuationColor[1],i.attenuationColor[2])}w(at,"applyMaterialWebGL23D");function mt(h,t,r){if(!r&&(h.layers&t.layerMask)===0)return!1;for(let e=h;e;e=e.parent)if(t.hidden.includes(e))return!1;return!0}w(mt,"includesReflectionMesh");var Et=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function le(h,t,r,e){return(h?d.fog:0)|(t!=="none"?d.toneMapped:0)|(r?d.environment:0)|(e?d.linearOutput:0)}w(le,"colorProgramFlags");var Tt=`#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
out vec4 outColor;
void main() {
    gl_FragDepth = texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r;
    outColor = vec4(0.0);
}`,gt=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
out vec4 outColor;
void main() {
    outColor = texture(uSource, vUv);
}`,ft=new WeakMap;function vt({geometry:h,material:t}){if(t.softness>0)return!1;if(!t.depthWrite)return!0;if(h.topology!=="triangles"||!t.depthTest||t.billboard||t.screenSpace||t.wireframe||t.alphaMode!=="opaque"||V(t))return!1;let r=t.shader;if(!r)return!0;let e=r.glsl??"",i=r.glslNormal??"",s=r.glslVertex??"",n=ft.get(r);if(n&&n.source===e&&n.normal===i&&n.vertex===s)return n.compatible;let o=!ue.test(e)&&!ue.test(i)&&!ue.test(s)&&!/\bu(?!Custom\b)[A-Z]/.test(s);return ft.set(r,{source:e,normal:i,vertex:s,compatible:o}),o}w(vt,"matchesSceneDepth");var ue=/#|discard|gl_FragDepth|gl_Position|uDepthViewProjection/,ce=class{static{w(this,"WebGL2Renderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=oe();viewport;autoClear=!0;presentationResize;#e=!1;#c;#s;#r;#n;#o="main";#f;#d=new WeakSet;#a=-1;#l="none";#u;#h=[];#R={fog:!1,environment:void 0};info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#m;#w=oe();#g=new Map;#v;#i;#X;#G;#oe;#p=new Ce;#A=new Float32Array(Oe);#N=new Map;#t;#x=null;#S=null;#L;#I;#E;#C=!1;#$;#ee;#O=0;#k=!1;#_=!1;#F;#W="";#z="";#V;#D;#M;#H=!1;#j;#te=new Float32Array(16);#Y=new Float32Array(9);#K=new Float32Array(16);#ae=new Int32Array(W);#fe=new Float32Array(W);#q;#J;constructor(t){let r=t?.canvas;if(!r||typeof r.getContext!="function")throw new p("WORLD3D_INPUT_INVALID","canvas");if(t.presentationResize!==void 0&&t.presentationResize!=="direct"&&t.presentationResize!=="stable")throw new p("WORLD3D_INPUT_INVALID","presentation resize");this.presentationResize=t.presentationResize??"direct",this.#oe=t,this.#X=t.alpha??!1;let e=r.getContext("webgl2",{alpha:this.#X,antialias:t.antialias??!0,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:t.powerPreference??"high-performance",preserveDrawingBuffer:t.preserveDrawingBuffer??!1});if(!e)throw new p("WORLD3D_CONTEXT_UNAVAILABLE","webgl2");this.canvas=r,this.#i=e,this.#G=typeof e.getContextAttributes=="function"&&e.getContextAttributes()?.antialias===!0,this.#n=new J(e),this.toneMapping=t.toneMapping??"aces",this.exposure=t.exposure??1,this.shadowsEnabled=t.shadows??!0;let i=w(()=>{let s=e.getParameter(e.MAX_TEXTURE_SIZE),n=e.getParameter(e.MAX_RENDERBUFFER_SIZE);this.#$=Math.min(t.shadowAtlasSize??2048,s),this.#ee=Math.min(Pe.maxEdge,s,n??s)},"refreshLimits");i(),this.#t=new k(e,this),this.info.textureResidency=this.#t.residency.info,this.#q=s=>{s.preventDefault(),this.#k=!0,this.#t.reset(),this.#n.reset(!0),this.#d=new WeakSet,t.onContextLost?.()},this.#J=()=>{i(),this.#t.reset(),this.#t=new k(e,this),this.info.textureResidency=this.#t.residency.info,this.#r?.dispose(!0),this.#r=void 0,this.#m=this.#v=void 0,this.#g.clear(),this.clearMaterialPrograms(),this.#x=this.#S=null,this.#T=null,this.#L=this.#I=void 0,this.#E=void 0,this.#C=!1,this.#b=this.#B=void 0,this.resetState(),this.#k=!1,t.onContextRestored?.()},r.addEventListener("webglcontextlost",this.#q),r.addEventListener("webglcontextrestored",this.#J)}get isContextLost(){return this.#k||this.#i.isContextLost()}async preparePrograms(t,r={}){if(this.#_)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","program preparation");let e=[];for(let i of t){let{mesh:s,material:n,reflection:o}=i,a=o?.target??i.target;if(o&&i.target&&o.target!==i.target)throw new p("WORLD3D_INPUT_INVALID","reflection program target");let f,u;if(s===void 0){if(!("geometry"in i)||!(i.geometry instanceof Q)||!(n instanceof H)||o!==void 0||i.receiveShadow!==void 0&&typeof i.receiveShadow!="boolean")throw new p("WORLD3D_INPUT_INVALID","plain program preparation input");f=i.geometry,u=i.receiveShadow??!0}else{if("geometry"in i)throw new p("WORLD3D_INPUT_INVALID","mixed program preparation input");f=s.geometry}if(f.isDisposed||n.isDisposed||a?.isDisposed)throw new p("WORLD3D_DISPOSED","program preparation input");let c=i.pass??"color";if(c!=="color"&&c!=="shadow"&&c!=="depth-prepass")throw new p("WORLD3D_INPUT_INVALID","program preparation pass");let l=this.shadowsEnabled&&(o?.shadows??!0);if(o&&s&&(c==="shadow"&&!l||!mt(s,o,c==="shadow")))continue;let E=!o&&this.postProcess.enabled,v=E&&c==="color"&&V(n),g=E?"none":re(ne(this.toneMapping,this.postProcess.enabled,o),a),b=!o&&(E&&!v?this.postProcess.msaa:!a&&this.#G&&!(this.presentationResize==="stable"&&this.#c)),T=c==="color"?le(i.fog===!0,g,i.environment===!0,v?!!a:E||!!a)|(i.receiveShadows&&(!o||l)?d.receiveShadow:0)|(i.softDepth?d.softDepth:0)|(i.transmission?d.transmission:0)|(b?d.alphaToCoverage:0):d.depthOnly,D=f.morphTargets,x=D.length?D.some(R=>R.normal)?2:1:0,_=this.meshProgramVariant(s,f,n,T,x,u),M=(_&d.skin)!==0;if(s&&c!=="shadow"&&(M||s.isInstanced)&&$(n,f.topology)&&ee(s,M,!0)===Y&&(_|=n.side==="back"?d.discardNear:d.discardFar),e.push(this.programRequest(n,_)),s&&r.includeAutoInstancing&&this.autoInstancing){s.updateWorldMatrix();let R=c==="shadow";Ie(s,n,R)&&(!R||l&&s.castShadow)&&(c==="color"||f.topology==="triangles")&&(c!=="depth-prepass"||n.depthWrite)&&e.push(this.programRequest(n,_|d.instancing))}}await this.#t.preparePrograms(e)}async prepareGeometries(t,r={}){let e=this.#i,i=this.#t,s=w(()=>{if(this.#_)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost||this.#t!==i)throw new p("WORLD3D_CONTEXT_LOST","geometry preparation")},"requireCurrent");if(s(),!Array.isArray(t)||!r||typeof r!="object")throw new p("WORLD3D_INPUT_INVALID","geometry preparation");if(t.length>16384)throw new p("WORLD3D_BUDGET","geometry preparation list");let{budgetMs:n=4,maxPerSlice:o=16,signal:a}=r;if(!Number.isFinite(n)||n<.25||n>16||!Number.isInteger(o)||o<1||o>64||a!==void 0&&(!a||typeof a!="object"||typeof a.aborted!="boolean"))throw new p("WORLD3D_INPUT_INVALID","geometry preparation options");let f=w(()=>{if(s(),a?.aborted)throw new p("WORLD3D_RESOURCE_FAILED","geometry preparation cancelled",a.reason)},"check");f();let u=new Set;for(let E of t){if(!(E instanceof Q))throw new p("WORLD3D_INPUT_INVALID","geometry preparation input");if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");u.add(E)}let c=[...u],l=0;for(;l<c.length;){await new Promise(R=>setTimeout(R,0)),f();let E=performance.now(),v=Math.min(c.length,l+o),g=e.getParameter(e.VERTEX_ARRAY_BINDING),b=e.getParameter(e.ARRAY_BUFFER_BINDING),T=c.slice(l,v).some(R=>R.morphTargets.length>0),D=e.TEXTURE0+m.morph,x,_=null,M=!1;try{T&&(x=e.getParameter(e.ACTIVE_TEXTURE),M=e.getParameter(e.UNPACK_FLIP_Y_WEBGL),e.activeTexture(D),_=e.getParameter(e.TEXTURE_BINDING_2D),e.activeTexture(x));do{f();let R=c[l];if(R.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");i.geometry(R),l++,f()}while(l<v&&performance.now()-E<n)}finally{!this.#_&&this.#t===i&&!this.isContextLost&&(e.bindVertexArray(g&&e.isVertexArray(g)?g:null),e.bindBuffer(e.ARRAY_BUFFER,b&&e.isBuffer(b)?b:null),x!==void 0&&(e.activeTexture(D),e.bindTexture(e.TEXTURE_2D,_&&e.isTexture(_)?_:null),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,M),e.activeTexture(x)))}}f();for(let E of c)if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input")}get context(){return this.#i}get geometryMemory(){return this.#t.geometryMemory}get renderSize(){return this.#c??{width:this.canvas.width,height:this.canvas.height}}resizeOutput(t,r){let e=this.renderSize;return e.width===t&&e.height===r?!1:(this.presentationResize==="stable"&&this.#e?this.#c=Object.freeze({width:t,height:r}):(this.canvas.width!==t&&(this.canvas.width=t),this.canvas.height!==r&&(this.canvas.height=r)),!0)}setSize(t,r,e=1){let i=Math.max(1,Math.floor(t*e)),s=Math.max(1,Math.floor(r*e));if(!Number.isFinite(i)||!Number.isFinite(s))throw new p("WORLD3D_INPUT_INVALID","size");this.resizeOutput(i,s)}resizeToDisplaySize(t=1){let r=this.canvas,e=r.clientWidth;if(typeof e!="number")return!1;let i=r.clientHeight,s=Math.min(t,this.#ee/Math.max(1,e,i)),n=Math.max(1,Math.floor(e*s)),o=Math.max(1,Math.floor(i*s));return this.resizeOutput(n,o)}get autoInstancing(){return this.#p.autoInstanceThreshold>1}set autoInstancing(t){this.#p.autoInstanceThreshold=t?8:0}get tiledLights(){return this.#p.tiledLights}set tiledLights(t){this.#p.tiledLights=!!t}#Q=new Float32Array(G.width*G.rows*4);#T=null;bindTiledLights(t,r,e,i,s){let n=this.#i,o=Ge(this.#A,this.#Q,this.#p.tiledPointLights,t.viewProjectionMatrix,r,e,!1,i,s);n.activeTexture(n.TEXTURE0+m.tiledLights),this.#T?n.bindTexture(n.TEXTURE_2D,this.#T):(this.#T=n.createTexture(),n.bindTexture(n.TEXTURE_2D,this.#T),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.texImage2D(n.TEXTURE_2D,0,n.RGBA32F,G.width,G.rows,0,n.RGBA,n.FLOAT,this.#Q)),o>0&&n.texSubImage2D(n.TEXTURE_2D,0,0,0,G.width,G.rows,n.RGBA,n.FLOAT,this.#Q),this.info.lightsTiled=o}measureFrame(t,r){if(this.#_)throw new p("WORLD3D_DISPOSED","renderer");return this.#n.capture(t,r?.gpuTiming===!0)}pollFrameTimings(){this.#n.poll()}render(t,r,e){if(!e&&this.presentationResize==="stable"&&this.#c){let{width:s,height:n}=this.#c;if(s!==this.canvas.width||n!==this.canvas.height){let o=this.#s??=new X(s,n,{name:"world3d.presentation"});return o.setSize(s,n),this.renderMeasuredView(t,r,o,"main")}this.#s?.dispose(),this.#s=void 0}let i=this.renderMeasuredView(t,r,e,e!==void 0&&this.#f===e?"reflection":e?"offscreen":"main");return!e&&i&&(this.#e=!0),i}renderReflection(t,r,e){let i=this.#f;this.#f=e;try{return this.recordReflection(e,this.render(t,r,e))}finally{this.#f=i}}renderReflectionPass(t,r,e){return this.recordReflection(e.target,this.renderMeasuredView(t,r,e.target,"reflection",e))}recordReflection(t,r){return r&&(this.#d.add(t),this.#n.recordReflection("rendered")),r}reuseReflection(t){return this.#_||this.isContextLost||!this.#d.has(t)?!1:(this.#n.recordReflection("reused"),!0)}renderMeasuredView(t,r,e,i,s){if(this.#_)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)return!1;e&&Ne(e);let n=this.#n.beginView(),o=!s&&this.postProcess.enabled;if(n<0)return this.renderOutput(t,r,e,o,s);let a=performance.now(),f=this.#a,u=this.#o;this.#a=n,this.#o=i;try{return this.renderOutput(t,r,e,o,s)}finally{this.#a=f,this.#o=u,this.#n.endView(a)}}isPresentationTarget(t){return t!==void 0&&t===this.#s}renderOutput(t,r,e,i,s){let n=i?this.renderPost(t,r,e):this.renderView(t,r,e,"color",s);return n&&e&&this.isPresentationTarget(e)&&this.presentStableOutput(e),n}presentStableOutput(t){let r=this.#i,e=r.drawingBufferWidth,i=r.drawingBufferHeight,s=this.#t.target(t,!0).color,n=this.#t.program("presentation/encoded",()=>({vertex:C,fragment:gt})),o=this.#n.begin(this.#o,this.#a,"postprocess",e,i);try{r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,e,i),r.disable(r.DEPTH_TEST),r.disable(r.CULL_FACE),r.disable(r.BLEND),r.disable(r.SCISSOR_TEST),r.depthMask(!1),r.colorMask(!0,!0,!0,!0),r.useProgram(n.program),r.bindVertexArray(this.#S??=r.createVertexArray()),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,s),n.uniforms.uSource&&r.uniform1i(n.uniforms.uSource,0),r.drawArrays(r.TRIANGLES,0,3),r.bindVertexArray(null),this.info.drawCalls++,this.info.triangles++,this.info.programs=this.#t.counts.programs,this.#n.record(1,1)}finally{this.#n.end(o),this.resetState()}}renderView(t,r,e,i="color",s){let n=this.#t,o=n.drawing;n.drawing=e;try{return this.drawView(t,r,e,i,s)}finally{n.drawing=o}}drawView(t,r,e,i,s){if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let n=this.#i,o=this.#p,a=this.info,f=this.#u;this.#u=void 0;let u=this.#l=re(ne(this.toneMapping,this.postProcess.enabled,s),e),c=i!=="outline-mask"&&this.shadowsEnabled&&(s?.shadows??!0);de(o,he(this)),o.build(t,r,s,c),this.#t.residency.begin(o,!s&&(!e||this.isPresentationTarget(e)||e===this.#r?.scene)),a.frame=o.frame,a.drawCalls=a.triangles=0,a.visited=o.stats.visited,a.culled=o.stats.culled,a.lightsDropped=o.stats.lightsDropped,this.resetState(),this.bindFrameBlock(),this.renderShadows(r,c);let l=o.transparent.some(R=>R.material.softness>0),E=o.transparent.some(({material:R})=>R.transmission>0&&R.shading==="standard"&&!(f&&V(R))),v=l&&E&&e!==void 0&&e===this.#r?.scene&&!s&&!this.#v&&!this.viewport&&t.clippingPlanes.length===0&&o.opaque.every(vt)&&this.ensureGrab(!1)&&this.ensureSceneDepth(e.width,e.height)?.texture;v&&n.clearDepth(1),this.#C=l&&!v&&this.renderSceneDepth(r,e);let g=this.viewport,b=e?.width??n.drawingBufferWidth,T=e?.height??n.drawingBufferHeight,D=g?Math.max(Math.round(g[2]*b),1):b,x=g?Math.max(Math.round(g[3]*T),1):T,_=this.#n.begin(this.#o,this.#a,i,b,T);try{if(e){let S=this.#t.target(e,this.isPresentationTarget(e));n.bindFramebuffer(n.FRAMEBUFFER,this.#v??S.framebuffer),n.viewport(0,0,e.width,e.height)}else n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,n.drawingBufferWidth,n.drawingBufferHeight);this.#P=e!==void 0&&!this.isPresentationTarget(e);let R=t.background;n.depthMask(!0),this.#D=!0;let A=this.#P?S=>S:ge;if(Array.isArray(R)?n.clearColor(A(R[0]),A(R[1]),A(R[2]),1):n.clearColor(0,0,0,(this.#P||this.#X)&&!R?0:1),n.clear(this.autoClear?n.COLOR_BUFFER_BIT|n.DEPTH_BUFFER_BIT:n.DEPTH_BUFFER_BIT),g){let S=Math.round(g[0]*b),U=Math.round(g[1]*T);n.viewport(S,U,D,x),n.enable(n.SCISSOR_TEST),n.scissor(S,U,D,x)}let P=0;this.#re=t.environment,t.environment&&(P=this.#t.bindCube(m.environment,t.environment)),Be(this.#A,t,r,o,this.#ie,{exposure:this.exposure,toneMapping:u,environmentMaxMip:P}),this.#A[se.clipInfo+2]=g?g[2]:1,this.#A[se.clipInfo+3]=g?g[3]:1,this.bindTiledLights(r,D,x,g?Math.round(g[0]*b):0,g?Math.round(g[1]*T):0),this.uploadFrameBlock();let B=le(!!t.fog,u,!!t.environment,this.#P)|((e?this.#v!==void 0:this.#G)?d.alphaToCoverage:0),I=w(S=>!f||!V(S.material)?!0:(f.push(S),!1),"drawn");f&&(this.#R={fog:!!t.fog,environment:t.environment});for(let S of o.opaque)I(S)&&this.draw(S,B);R instanceof ye&&this.drawSkybox(R,t.backgroundIntensity,r),this.#y=!1,E&&(this.#y=this.grabScene(e,s!==void 0,v||void 0),v&&(this.#C=this.#y));for(let S of o.transparent)I(S)&&this.draw(S,B);this.#y=!1,n.bindVertexArray(null),g&&n.disable(n.SCISSOR_TEST),e&&n.bindFramebuffer(n.FRAMEBUFFER,null)}finally{this.#M!==!1&&!n.isContextLost()&&n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),this.#M=!1,this.#n.end(_)}this.#t.prune(o.frame);let M=this.#t.counts;return a.programs=M.programs,a.geometries=M.geometries,a.textures=M.textures,a.shadowMaps=this.#O,!0}renderPost(t,r,e){let i=this.#i;if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let s=e?e.width:i.drawingBufferWidth,n=e?e.height:i.drawingBufferHeight,o=this.#r??=new q(i,this.#t);if(o.scene.setSize(Math.max(s,1),Math.max(n,1)),this.isContextLost)return!1;this.#t.target(o.scene);let a=this.postProcess.msaa?this.multisample(o.scene.width,o.scene.height,this.#t.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8):void 0;this.info.postSamples=a?.samples??1;let f;if(ze(this.postProcess)){o.mask.setSize(Math.max(s,1),Math.max(n,1));let g={layerMask:r.layerMask,override:t.overrideMaterial,background:t.background};r.layerMask=this.postProcess.outlineLayers,t.overrideMaterial=o.maskMaterial,t.background=[0,0,0];let b={...this.info};try{!this.isContextLost&&this.renderView(t,r,o.mask,"outline-mask")&&(f=this.#t.target(o.mask).color)}finally{r.layerMask=g.layerMask,t.overrideMaterial=g.override,t.background=g.background,Object.assign(this.info,b)}}let u=this.#h;u.length=0,this.#u=u,this.#v=a?.framebuffer;let c;try{c=this.renderView(t,r,o.scene)}finally{this.#u=void 0,this.#v=void 0}if(!c)return u.length=0,!1;a&&(i.bindFramebuffer(i.READ_FRAMEBUFFER,a.framebuffer),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,this.#t.target(o.scene).framebuffer),i.blitFramebuffer(0,0,a.width,a.height,0,0,a.width,a.height,i.COLOR_BUFFER_BIT|i.DEPTH_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.FRAMEBUFFER,null));let l=e?this.#t.target(e,this.isPresentationTarget(e)).framebuffer:null,E=this.#t.target(o.scene),v=this.#n.begin(this.#o,this.#a,"postprocess",s,n);try{let g=o.run(E.color,E.depthTexture,f,We(r),s,n,l,e!==void 0&&!this.isPresentationTarget(e),Ve(this.postProcess,a?.samples??1,this.#w),e?.format==="rgba16f"?"none":this.toneMapping,this.#S??=i.createVertexArray());this.info.drawCalls+=g,this.#n.record(g,g)}finally{this.#n.end(v)}this.resetState();try{u.length>0&&this.drawAfterPost(u,E.depthTexture,l,e,s,n)}finally{u.length=0,this.#R={fog:!1,environment:void 0}}return!0}drawAfterPost(t,r,e,i,s,n){let o=this.#i,a=this.#t,f=a.drawing,u=this.#n.begin(this.#o,this.#a,"color",s,n);a.drawing=i;try{o.bindFramebuffer(o.FRAMEBUFFER,e);let c=this.viewport,l=w(()=>{if(!c){o.viewport(0,0,s,n);return}let T=Math.round(c[0]*s),D=Math.round(c[1]*n),x=Math.max(Math.round(c[2]*s),1),_=Math.max(Math.round(c[3]*n),1);o.viewport(T,D,x,_),o.enable(o.SCISSOR_TEST),o.scissor(T,D,x,_)},"frame");if(l(),r){let T=a.program("post/scene-depth",()=>({vertex:C,fragment:Tt}));o.useProgram(T.program),o.bindVertexArray(this.#S??=o.createVertexArray()),o.disable(o.BLEND),o.disable(o.CULL_FACE),o.enable(o.DEPTH_TEST),o.depthFunc(o.ALWAYS),o.depthMask(!0),o.colorMask(!1,!1,!1,!1),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,r),T.uniforms.uDepth&&o.uniform1i(T.uniforms.uDepth,0),o.drawArrays(o.TRIANGLES,0,3),o.bindTexture(o.TEXTURE_2D,null),o.bindVertexArray(null),this.resetState(),l()}let E=this.#O>0?this.#L:this.#I??this.#L;E&&(o.activeTexture(o.TEXTURE0+m.shadow),o.bindTexture(o.TEXTURE_2D,E.texture)),this.#C&&this.#E&&(o.activeTexture(o.TEXTURE0+m.sceneDepth),o.bindTexture(o.TEXTURE_2D,this.#E.texture)),this.#T&&(o.activeTexture(o.TEXTURE0+m.tiledLights),o.bindTexture(o.TEXTURE_2D,this.#T));let{fog:v,environment:g}=this.#R;g&&a.bindCube(m.environment,g),this.#P=i!==void 0&&!this.isPresentationTarget(i),this.#y=!1;let b=le(v,"none",g!==void 0,this.#P)|(e===null&&this.#G?d.alphaToCoverage:0);for(let T of t)this.draw(T,b);o.bindVertexArray(null),o.bindFramebuffer(o.FRAMEBUFFER,null)}finally{this.#M!==!1&&!o.isContextLost()&&o.disable(o.SAMPLE_ALPHA_TO_COVERAGE),this.#M=!1,a.drawing=f,this.#n.end(u),this.resetState()}}multisample(t,r,e){let i=this.#i,s=this.#g.get(e);if(s===void 0){s=1;try{let E=i.getInternalformatParameter(i.RENDERBUFFER,e,i.SAMPLES),v=i.getInternalformatParameter(i.RENDERBUFFER,i.DEPTH_COMPONENT24,i.SAMPLES);if(E&&v)for(let g of E)g>s&&g<=4&&v.includes(g)&&(s=g)}catch{s=1}this.#g.set(e,s)}if(s<2)return;let n=this.#m;if(n&&n.width===t&&n.height===r&&n.samples===s&&n.format===e)return n;this.releaseMultisample();let o=i.createFramebuffer(),a=i.createRenderbuffer(),f=i.createRenderbuffer(),u={framebuffer:o,color:a,depth:f,width:t,height:r,samples:s,format:e};if(!o||!a||!f){this.releaseMultisample(u);return}let c=i.getParameter(i.RENDERBUFFER_BINDING);i.bindRenderbuffer(i.RENDERBUFFER,a),i.renderbufferStorageMultisample(i.RENDERBUFFER,s,e,t,r),i.bindRenderbuffer(i.RENDERBUFFER,f),i.renderbufferStorageMultisample(i.RENDERBUFFER,s,i.DEPTH_COMPONENT24,t,r),i.bindRenderbuffer(i.RENDERBUFFER,c),i.bindFramebuffer(i.FRAMEBUFFER,o),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,a),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.RENDERBUFFER,f);let l=i.checkFramebufferStatus(i.FRAMEBUFFER)===i.FRAMEBUFFER_COMPLETE;if(i.bindFramebuffer(i.FRAMEBUFFER,null),!l){this.releaseMultisample(u),i.isContextLost()||this.#g.set(e,1);return}return this.#m=u}releaseMultisample(t=this.#m){if(t===this.#m&&(this.#m=void 0),!t||this.isContextLost)return;let r=this.#i;t.framebuffer&&r.deleteFramebuffer(t.framebuffer),t.color&&r.deleteRenderbuffer(t.color),t.depth&&r.deleteRenderbuffer(t.depth)}ensureGrab(t){let r=this.#i,e=t?this.#B:this.#b;if(!e){let i=r.createTexture(),s=r.createFramebuffer();if(!i||!s){i&&r.deleteTexture(i),s&&r.deleteFramebuffer(s),r.activeTexture(r.TEXTURE0);return}e={texture:i,framebuffer:s,width:0,height:0,format:0},t?this.#B=e:this.#b=e,r.activeTexture(r.TEXTURE0+m.sceneColor),r.bindTexture(r.TEXTURE_2D,i),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE)}return e}grabScene(t,r,e){let i=this.#i,s=t?this.#v??this.#t.target(t,this.isPresentationTarget(t)).framebuffer:null,n=t?t.width:i.drawingBufferWidth,o=t?t.height:i.drawingBufferHeight,a=this.isPresentationTarget(t)?i.RGBA8:t?t.format==="rgba16f"&&this.#t.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8:this.#X?i.RGBA8:i.RGB8,f=r&&n*o*(a===i.RGBA16F?8:4)<=1024*1024,u=this.ensureGrab(f);if(!u)return!1;if(i.activeTexture(i.TEXTURE0+m.sceneColor),i.bindTexture(i.TEXTURE_2D,u.texture),(u.width!==n||u.height!==o||u.format!==a)&&(a===i.RGBA16F?i.texImage2D(i.TEXTURE_2D,0,a,n,o,0,i.RGBA,i.HALF_FLOAT,null):a===i.RGB8?i.texImage2D(i.TEXTURE_2D,0,a,n,o,0,i.RGB,i.UNSIGNED_BYTE,null):i.texImage2D(i.TEXTURE_2D,0,a,n,o,0,i.RGBA,i.UNSIGNED_BYTE,null),u.width=n,u.height=o,u.format=a,i.bindFramebuffer(i.FRAMEBUFFER,u.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,u.texture,0)),t){i.bindFramebuffer(i.READ_FRAMEBUFFER,s),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,u.framebuffer),(u.depth??null)!==(e??null)&&(i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,e??null,0),u.depth=e??null);let c=i.COLOR_BUFFER_BIT|(e?i.DEPTH_BUFFER_BIT:0);i.blitFramebuffer(0,0,n,o,0,0,n,o,c,i.NEAREST),e&&(i.activeTexture(i.TEXTURE0+m.sceneDepth),i.bindTexture(i.TEXTURE_2D,e)),i.bindFramebuffer(i.FRAMEBUFFER,s)}else i.bindFramebuffer(i.FRAMEBUFFER,null),i.copyTexSubImage2D(i.TEXTURE_2D,0,0,0,0,0,n,o);return i.activeTexture(i.TEXTURE0),!0}#b;#B;#y=!1;#le={};resetState(){let t=this.#i;this.#U=void 0,this.#Z=void 0,this.#F=void 0,this.#W="",this.#z="",this.#V=void 0,this.#D=void 0,this.#M=void 0,this.#j=void 0,this.#H=!1,!this.#i.isContextLost()&&(t.frontFace(t.CCW),t.depthFunc(t.LEQUAL),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.colorMask(!0,!0,!0,!0))}bindFrameBlock(){let t=this.#i;this.#x||(this.#x=t.createBuffer(),t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferData(t.UNIFORM_BUFFER,this.#A.byteLength,t.DYNAMIC_DRAW)),t.bindBufferBase(t.UNIFORM_BUFFER,0,this.#x)}uploadFrameBlock(){let t=this.#i;t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferSubData(t.UNIFORM_BUFFER,0,this.#A)}#ie=new Map;createShadowAtlas(t){let r=this.#i,e=r.createTexture(),i=r.createFramebuffer();if(!e||!i)throw e&&r.deleteTexture(e),i&&r.deleteFramebuffer(i),new p("WORLD3D_CONTEXT_LOST","shadow atlas");return r.activeTexture(r.TEXTURE0+m.shadow),r.bindTexture(r.TEXTURE_2D,e),r.texStorage2D(r.TEXTURE_2D,1,r.DEPTH_COMPONENT24,t,t),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_COMPARE_MODE,r.COMPARE_REF_TO_TEXTURE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_COMPARE_FUNC,r.LEQUAL),r.bindFramebuffer(r.FRAMEBUFFER,i),r.framebufferTexture2D(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.TEXTURE_2D,e,0),r.drawBuffers([r.NONE]),r.readBuffer(r.NONE),r.clearDepth(1),r.depthMask(!0),r.clear(r.DEPTH_BUFFER_BIT),r.bindFramebuffer(r.FRAMEBUFFER,null),{texture:e,framebuffer:i,size:t}}renderShadows(t,r){let e=this.#i,i=r?this.#L??=this.createShadowAtlas(this.#$):this.#I??=this.createShadowAtlas(1);this.#O=0,e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,i.texture);let s=Xe(this.#A,this.#p,i.size,r,!1,this.#ie,t);if(s.length===0)return;let n=this.#a<0?void 0:this.#n.begin(this.#o,this.#a,"shadow",i.size,i.size,s.map(o=>o.tile));try{e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,i.framebuffer),e.viewport(0,0,i.size,i.size),e.depthMask(!0),this.#D=!0,e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.SCISSOR_TEST),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1.5,4),e.colorMask(!1,!1,!1,!1);for(let o of s){e.viewport(o.x,o.y,o.tile,o.tile),e.scissor(o.x,o.y,o.tile,o.tile),this.#K=o.matrix;for(let a of o.casters)this.drawDepth(a)}e.colorMask(!0,!0,!0,!0),e.disable(e.SCISSOR_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,i.texture),this.#O=s.length,this.#F=void 0,this.#U=void 0}finally{this.#n.end(n)}}ensureSceneDepth(t,r){let e=this.#i,i=this.#E;if(!i||i.width!==t||i.height!==r){i&&(this.#b?.depth===i.texture&&(e.bindFramebuffer(e.DRAW_FRAMEBUFFER,this.#b.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,null,0),this.#b.depth=null),e.deleteTexture(i.texture),e.deleteFramebuffer(i.framebuffer),this.#E=void 0);let s=e.createTexture(),n=e.createFramebuffer();if(!s||!n){s&&e.deleteTexture(s),n&&e.deleteFramebuffer(n);return}e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,s),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,t,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,n),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,s,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),i=this.#E={texture:s,framebuffer:n,width:t,height:r}}return i}renderSceneDepth(t,r){let e=this.#i,i=r?r.width:e.drawingBufferWidth,s=r?r.height:e.drawingBufferHeight,n=this.viewport,o=n?Math.max(Math.round(n[2]*i),1):i,a=n?Math.max(Math.round(n[3]*s),1):s,f=this.#n.begin(this.#o,this.#a,"depth-prepass",i,s);try{let u=this.ensureSceneDepth(i,s);if(!u)return!1;e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,u.framebuffer),n?e.viewport(Math.round(n[0]*i),Math.round(n[1]*s),o,a):e.viewport(0,0,i,s),e.depthMask(!0),this.#D=!0,e.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),this.#K=t.viewProjectionMatrix;for(let c of this.#p.opaque)c.geometry.topology==="triangles"&&c.material.depthWrite&&!c.material.billboard&&!c.material.screenSpace&&this.draw(c,0,"scene");return e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,u.texture),this.#F=void 0,this.#U=void 0,!0}finally{this.#n.end(f)}}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(t){let r=t.geometry,e=this.depthItem,i=r.groups;if(r.topology==="triangles")if(e.mesh=t,e.geometry=r,Array.isArray(t.material)&&i.length>0)for(let s of i)e.material=t.materialAt(s.materialIndex),e.start=s.start,e.count=s.count,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow");else e.material=t.materialAt(0),e.start=0,e.count=r.drawCount,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow")}selectProgram(t,r){let e=this.#N.get(t.id);if(e)e.version!==t.version&&(e.version=t.version,e.variants.clear());else{let o=t.onDispose(()=>{this.#N.delete(t.id)});e={version:t.version,variants:new Map,unsubscribe:o},this.#N.set(t.id,e)}let i=e.variants.get(r);if(i)return i;let{key:s,sources:n}=this.programRequest(t,r);try{i=this.#t.program(s,n)}catch(o){if(!(o instanceof p&&o.code==="WORLD3D_SHADER_FAILED")||(r&d.depthOnly)===0||!ie(t.shader?.glsl))throw o;let a=this.programRequest(t,r,!1);i=this.#t.program(a.key,a.sources)}return e.variants.set(r,i),i}programRequest(t,r,e=!0){let i=(r&d.depthOnly)!==0,s=ot(t,r,i),n=i?e&&ie(t.shader?.glsl)?t.shader?.glsl:void 0:t.shader?.glsl,o=t.shader?.glslVertex,a=i||t.shading==="unlit"||t.shading==="matcap"?void 0:t.shader?.glslNormal;return n!==void 0&&s.push("CUSTOM_FRAGMENT"),o!==void 0&&s.push("CUSTOM_VERTEX"),a!==void 0&&s.push("CUSTOM_NORMAL"),t.shader?.objectSpace===!0&&(n!==void 0||a!==void 0)&&s.push("OBJECT_SPACE"),{key:s.join(" ")+(n===void 0&&o===void 0&&a===void 0?"":"|"+t.shader.key),sources:w(()=>rt(s,n,o,a),"sources")}}applyMaterial(t,r,e,i){this.#t.adaptiveMaps=pe(r,this.#p),at(this.#i,t.uniforms,this.#t,this.#Y,r,e,i)}applyState(t,r,e,i=!1,s=!1){let n=this.#i;i!==this.#M&&(i?n.enable(n.SAMPLE_ALPHA_TO_COVERAGE):n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),this.#M=i);let o=r||s||t.side==="double"||t.billboard?"none":t.side;o!==this.#W&&(o==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(o==="back"?n.FRONT:n.BACK)),this.#W=o),e!==this.#H&&(n.frontFace(e?n.CW:n.CCW),this.#H=e);let a=r||t.depthTest,f=r||t.depthWrite;if(a!==this.#V&&(a?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),this.#V=a),f!==this.#D&&(n.depthMask(f),this.#D=f),r)return;let u=t.alphaMode==="blend"?t.blending:"off";u!==this.#z&&(u==="off"?n.disable(n.BLEND):(n.enable(n.BLEND),u==="additive"?n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ZERO,n.ONE):u==="multiply"?n.blendFuncSeparate(n.DST_COLOR,n.ZERO,n.ZERO,n.ONE):u==="premultiplied"?n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)),this.#z=u);let c=t.polygonOffset;c!==this.#j&&(c?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(c[0],c[1])):n.disable(n.POLYGON_OFFSET_FILL),this.#j=c)}meshProgramVariant(t,r,e,i,s,n=t?.receiveShadow??!0){let o=(i&d.depthOnly)!==0,a=t?.isInstanced===!0,f=t?.skeleton!==void 0&&r.getAttribute("joints")!==void 0&&r.getAttribute("weights")!==void 0;r.getAttribute("normal")&&(i|=d.normal);let u=t instanceof z&&t.skeleton===void 0;return r.getAttribute("tangent")&&!u&&(i|=d.tangent),r.getAttribute("uv1")&&!u&&(i|=d.uv1,!o&&e.occlusionMap?.channel===1&&(i|=d.occlusionSecond),!o&&e.emissiveMap?.channel===1&&(i|=d.emissiveSecond),!o&&e.lightMap?.channel===1&&(i|=d.lightSecond)),r.getAttribute("uv")&&(i|=d.uv,!o&&e.map?.source instanceof X&&(i|=d.mapFromTarget)),e.vertexColors&&r.getAttribute("color")&&!u&&(i|=d.color),f&&(i|=d.skin),s>0&&(i|=d.morph|(s===2?d.morphNormals:0)),a&&(i|=d.instancing|(t.instanceColors?d.instanceColor:0)),!f&&t instanceof z&&r.getAttribute("joints")!==void 0&&r.getAttribute("weights")!==void 0&&(i|=d.skinInstancing),a&&t instanceof Re&&(i|=d.gpuParticles),r.topology==="points"&&(i|=d.points),o||(e.softness>0||(i&=~d.softDepth),n||(i&=~d.receiveShadow),e.transmission>0||(i&=~d.transmission),e.alphaMode!=="mask"&&(i&=~d.alphaToCoverage)),i}draw(t,r,e,i){let s=e!==void 0,n=e==="shadow",o=this.#i,{mesh:a,geometry:f,material:u}=t,c=this.#t,l=c.geometry(f),E=s?d.depthOnly:r|(this.#C?d.softDepth:0)|(this.#O>0?d.receiveShadow:0)|(this.#y?d.transmission:0),v=this.meshProgramVariant(a,f,u,E,l.morph?.attributes??0);if(i)v&=~d.instancing;else if(c.hasPendingPrograms&&a instanceof te&&u.shader===void 0&&c.canUsePreparedAlternative(this.programRequest(u,v).key,this.programRequest(u,v&~d.instancing).key)){for(let y=0;y<a.count;y++)this.draw(t,r,e,a.instanceMatrices.subarray(y*16,y*16+16));return}let g=(v&d.instancing)!==0,b=(v&d.skin)!==0,T=(v&d.skinInstancing)!==0?a:void 0,D=!n&&(g||b)&&!(a instanceof te)&&$(u,f.topology)?ee(a,b):be;D===Y&&(v|=u.side==="back"?d.discardNear:d.discardFar);let x=this.selectProgram(u,v),_=x.uniforms,M=this.#p.frame;x!==this.#F&&(o.useProgram(x.program),this.#F=x);let R=s&&u.alphaMode==="opaque"&&u.shader===void 0?this.#le:u,A=!s&&u.normalMap!==void 0&&(v&d.tangent)===0?xe(f,u.map):Z,P=i??Me(a),B=b?1:Ae(a,P),I=(!u.billboard&&B<0)!=(D===we),S=De(I,u.wireframe||f.topology!=="triangles");if(_.uLines&&(x!==this.#U||S!==this.#se)&&o.uniform1f(_.uLines,S),this.#se=S,(x!==this.#U||R!==this.#Z||A!==this.#ne)&&(this.applyMaterial(x,u,s,A),this.#U=x,this.#Z=R,this.#ne=A),s&&_.uDepthViewProjection&&o.uniformMatrix4fv(_.uDepthViewProjection,!1,this.#K),this.applyState(u,n,I,(v&d.alphaToCoverage)!==0,D===Y),b){let y=c.bones(a.skeleton,M);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,y),_.uBindMatrix&&o.uniformMatrix4fv(_.uBindMatrix,!1,a.bindMatrix),_.uModel&&o.uniformMatrix4fv(_.uModel,!1,Et)}else{if(T){let y=c.animations(T.animations);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,y)}_.uModel&&o.uniformMatrix4fv(_.uModel,!1,P),_.uNormalMatrix&&(Se(this.#Y,P,B),o.uniformMatrix3fv(_.uNormalMatrix,!1,this.#Y))}l.morph&&this.applyMorph(x,a,l),l.morph&&T&&_.uMorphCount&&o.uniform1i(_.uMorphCount,Math.min(W,T.animations.morphCount,f.morphTargets.length));let U=u.wireframe&&!n&&f.topology==="triangles"?c.wireframe(f):void 0;o.bindVertexArray(g?c.instances(a,M):U?U.vao:l.vao);let L=f.topology,F=U?o.LINES:L==="triangles"?o.TRIANGLES:L==="lines"?o.LINES:L==="line-strip"?o.LINE_STRIP:o.POINTS,N=g?j(a):1;if(!(N<=0)){if(U)g?(o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,U.buffer),o.drawElementsInstanced(F,U.count,U.type,0,N),o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,c.indexBuffer(f))):o.drawElements(F,U.count,U.type,0);else if(l.indexed){let y=l.indexType===o.UNSIGNED_INT?4:l.indexType===o.UNSIGNED_SHORT?2:1;g?o.drawElementsInstanced(F,t.count,l.indexType,t.start*y,N):o.drawElements(F,t.count,l.indexType,t.start*y)}else g?o.drawArraysInstanced(F,t.start,t.count,N):o.drawArrays(F,t.start,t.count);this.#a>=0&&this.#n.record(1,F===o.TRIANGLES?Math.floor(t.count/3)*N:0),s||(this.info.drawCalls++,F===o.TRIANGLES&&(this.info.triangles+=t.count/3*N))}}applyMorph(t,r,e){let i=this.#i,s=t.uniforms,n=e.morph,o=r.morphWeights,a=this.#ae,f=this.#fe,u=0;for(let c=0;c<o.length;c++){let l=o[c];if(l===0)continue;if(u<W){a[u]=c,f[u]=l,u++;continue}let E=0;for(let v=1;v<u;v++)Math.abs(f[v])<Math.abs(f[E])&&(E=v);Math.abs(l)>Math.abs(f[E])&&(a[E]=c,f[E]=l)}i.activeTexture(i.TEXTURE0+m.morph),i.bindTexture(i.TEXTURE_2D,n.texture),s.uMorphLayout&&i.uniform3i(s.uMorphLayout,n.vertexCount,n.width,n.attributes),s.uMorphCount&&i.uniform1i(s.uMorphCount,u),s.uMorphIndices&&i.uniform1iv(s.uMorphIndices,a),s.uMorphWeights&&i.uniform1fv(s.uMorphWeights,f)}drawSkybox(t,r,e){let i=this.#i,s=this.#t.program("skybox",()=>nt),n=s.uniforms;if(i.useProgram(s.program),this.#F=s,this.#U=void 0,this.#t.bindCube(m.environment,t),!Te(this.#te,e.viewProjectionMatrix))return;n.uInverseViewProjection&&i.uniformMatrix4fv(n.uInverseViewProjection,!1,this.#te),n.uOutput&&i.uniform4f(n.uOutput,r,this.#P?1:0,this.exposure,this.#l==="aces"?2:this.#l==="reinhard"?1:0),i.disable(i.CULL_FACE),this.#W="none",i.disable(i.BLEND),this.#z="off",i.enable(i.DEPTH_TEST),this.#V=!0,i.depthMask(!1),this.#D=!1,i.bindVertexArray(this.#S??=i.createVertexArray()),i.drawArrays(i.TRIANGLES,0,3),this.#a>=0&&this.#n.record(1,1),this.info.drawCalls++;let o=this.#re;o&&o!==t&&this.#t.bindCube(m.environment,o)}#re;#P=!1;#U;#Z;#ne=Z;#se=0;assertReadbackAvailable(){if(this.#_)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","readback")}readFramebuffer(t,r,e,i,s){let n=this.#i,o=new Uint8Array(i*s*4),a=n.getParameter(n.READ_FRAMEBUFFER_BINDING);n.bindFramebuffer(n.READ_FRAMEBUFFER,t);try{n.readPixels(r,e,i,s,n.RGBA,n.UNSIGNED_BYTE,o)}finally{n.bindFramebuffer(n.READ_FRAMEBUFFER,a)}return o}readPixels(t=0,r=0,e=this.#i.drawingBufferWidth,i=this.#i.drawingBufferHeight){return this.assertReadbackAvailable(),this.readFramebuffer(null,t,r,e,i)}async readRenderTargetPixels(t){this.assertReadbackAvailable();let r=t.width,e=t.height;if(t.format==="rgba16f")throw new p("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");let i=this.readFramebuffer(this.#t.target(t).framebuffer,0,0,r,e),s=new Uint8Array(i.length);for(let n=0;n<e;n++)s.set(i.subarray((e-1-n)*r*4,(e-n)*r*4),n*r*4);return s}clearMaterialPrograms(){for(let t of this.#N.values())t.unsubscribe();this.#N.clear()}supportsCompressedFormat(t,r){let e=this.#t;return r!==void 0?e.compressedFormat(t,r==="srgb")!==void 0:e.compressedFormat(t,!1)!==void 0&&e.compressedFormat(t,!0)!==void 0}dispose(){if(this.#_)return;this.#_=!0,this.#n.reset(this.isContextLost);let t=this.#i;if(this.canvas.removeEventListener("webglcontextlost",this.#q),this.canvas.removeEventListener("webglcontextrestored",this.#J),this.#p.clear(),this.#s?.dispose(),this.#s=void 0,this.clearMaterialPrograms(),this.isContextLost){this.#r?.dispose(!0),this.#r=void 0,this.#m=void 0,this.#t.reset();return}this.#r?.dispose(),this.#r=void 0,this.#t.dispose(),this.#x&&t.deleteBuffer(this.#x),this.#T&&t.deleteTexture(this.#T),this.#T=null,this.#S&&t.deleteVertexArray(this.#S);for(let r of[this.#L,this.#I])r&&(t.deleteTexture(r.texture),t.deleteFramebuffer(r.framebuffer));this.#L=this.#I=void 0;for(let r of[this.#b,this.#B])r&&(t.deleteTexture(r.texture),t.deleteFramebuffer(r.framebuffer));this.#b=this.#B=void 0,this.#E&&(t.deleteTexture(this.#E.texture),t.deleteFramebuffer(this.#E.framebuffer),this.#E=void 0),this.releaseMultisample()}};function ci(h){return new ce(h)}w(ci,"createWebGL2Renderer3D");export{ce as a,ci as b};
