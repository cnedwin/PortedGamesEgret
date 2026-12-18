// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{A as pe,Aa as z,Ba as Se,Ca as $,D as K,Da as we,Ea as Me,Fa as O,Ga as Pe,H as k,Ha as Ue,Ia as Le,La as ee,Ma as Fe,Na as ye,Oa as te,Pa as I,Qa as Ie,Ra as Ce,Sa as Ne,Ta as Oe,Ua as Be,Va as Xe,X as me,a as p,aa as H,ab as Ge,ba as W,bb as We,ca as Ee,cb as ze,db as Ve,e as ae,f as fe,fa as Te,g as le,h as ue,ha as Y,i as ce,ia as ge,ja as ve,ka as Re,la as _e,ma as N,r as de,s as he,ta as xe,ua as be,va as Ae,wa as De,xa as Q,ya as J,za as Z}from"./chunk-6PVZ3IQT.mjs";import{a as A}from"./chunk-2PKRZAXY.mjs";var j=class{static{A(this,"PostChainWebGL23D")}scene=new N(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new N(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let t=new k("unlit",{side:"double"});return t.fog=!1,t.toneMapped=!1,t})();#e;#c;#s=[];#r;#n;#o;#f=null;#d=new Float32Array(8);#a;#l=!1;#u;#h;constructor(t,r){this.#e=t,this.#c=r}surface(t,r,e,i){let n=this.#e;if(t&&t.width===r&&t.height===e&&t.format===i)return t;let s=t?.texture??n.createTexture(),o=t?.framebuffer??n.createFramebuffer();if(!s||!o)throw new p("WORLD3D_CONTEXT_LOST","post surface");return n.bindTexture(n.TEXTURE_2D,s),i===n.R8?n.texImage2D(n.TEXTURE_2D,0,n.R8,r,e,0,n.RED,n.UNSIGNED_BYTE,null):i===n.RGBA16F?n.texImage2D(n.TEXTURE_2D,0,n.RGBA16F,r,e,0,n.RGBA,n.HALF_FLOAT,null):n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,r,e,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,s,0),{texture:s,framebuffer:o,width:r,height:e,format:i}}pass(t,r,e,i,n,s,o){let a=this.#e,f=t.uniforms;a.useProgram(t.program),a.bindFramebuffer(a.FRAMEBUFFER,e),a.viewport(0,0,i,n),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,r),f.uSource&&a.uniform1i(f.uSource,0),f.uBloom&&a.uniform1i(f.uBloom,1),f.uA&&a.uniform4f(f.uA,s[0],s[1],s[2],s[3]),f.uB&&a.uniform4f(f.uB,o[0],o[1],o[2],o[3]),f.uDepth&&a.uniform1i(f.uDepth,2),f.uAo&&a.uniform1i(f.uAo,3),f.uMask&&a.uniform1i(f.uMask,4);let u=this.#h;f.uOutline&&a.uniform4f(f.uOutline,u?u.outlineColor[0]:0,u?u.outlineColor[1]:0,u?u.outlineColor[2]:0,u?u.outlineThickness:0);let c=this.#a;f.uInverseProjection&&c&&a.uniformMatrix4fv(f.uInverseProjection,!1,c.inverseProjection),f.uFlags&&a.uniform4f(f.uFlags,0,this.#l?1:0,1/i,1/n);let l=f["uPostCustom[0]"]??f.uPostCustom;l&&this.#u&&a.uniform4fv(l,this.#u),a.drawArrays(a.TRIANGLES,0,3)}run(t,r,e,i,n,s,o,a,f,u,c){let l=this.#e,v=this.#c;l.bindVertexArray(c),l.disable(l.DEPTH_TEST),l.disable(l.CULL_FACE),l.disable(l.BLEND),l.disable(l.SCISSOR_TEST),l.depthMask(!1),l.colorMask(!0,!0,!0,!0);let g=0;this.#a=i,this.#l=!1,this.#u=void 0,this.#h=e?f:void 0;let T=f.ssao&&r!==void 0&&f.ssaoIntensity>0,D=f.custom?.glsl!==void 0?l.RGBA8:l.R8,E=T?this.#n=this.surface(this.#n,n,s,D):void 0,x=v.floatTargets?l.RGBA16F:l.RGBA8;if(l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,r??null),l.activeTexture(l.TEXTURE0),E){let w=v.program("post/ssao",()=>({vertex:I,fragment:Ie}));this.pass(w,t,E.framebuffer,n,s,[Math.max(f.ssaoRadius,.001),f.ssaoIntensity,f.ssaoBias,0],[0,0,0,0]),g++}if(f.dof&&r!==void 0&&f.dofRadius>0){let w=this.#o=this.surface(this.#o,n,s,x),F=v.program("post/dof",()=>({vertex:I,fragment:Oe}));this.pass(F,t,w.framebuffer,n,s,[f.dofFocus,Math.max(f.dofRange,.001),f.dofRadius,0],[0,0,0,0]),t=w.texture,g++}let _=ye(f,n,s);if(_>0){let w=v.program("post/down",()=>({vertex:I,fragment:Ce})),F=v.program("post/up",()=>({vertex:I,fragment:Ne})),U=n,b=s,L=t;for(let y=0;y<_;y++){let X=U,G=b;U=Math.max(U>>1,1),b=Math.max(b>>1,1);let oe=this.#s[y]=this.surface(this.#s[y],U,b,x);this.pass(w,L,oe.framebuffer,U,b,[1/X,1/G,f.bloomThreshold,Math.min(Math.max(f.bloomKnee,0),1)],[y===0?1:0,0,0,0]),L=oe.texture,g++}l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE);for(let y=_-1;y>0;y--){let X=this.#s[y],G=this.#s[y-1];this.pass(F,X.texture,G.framebuffer,G.width,G.height,[1/X.width,1/X.height,0,0],[0,0,0,0]),g++}l.disable(l.BLEND)}this.#f||(this.#f=l.createTexture(),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,this.#f),l.texImage2D(l.TEXTURE_2D,0,l.RGBA8,1,1,0,l.RGBA,l.UNSIGNED_BYTE,new Uint8Array(4)));let M=f.fxaa?this.#r=this.surface(this.#r,n,s,l.RGBA8):void 0;l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,_>0?this.#s[0].texture:this.#f),l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,e??this.#f),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,E?E.texture:this.#f),this.#l=E!==void 0;let P=r!==void 0&&f.custom?.glsl!==void 0?f.custom:void 0;this.#u=P?.uniforms;let R=v.program("post/composite"+(P?"|"+P.key:""),()=>({vertex:I,fragment:Be(P?.glsl)})),S=this.#d;if(M){te(S,f,_,u,!0),this.pass(R,t,M.framebuffer,n,s,[S[0],S[1],S[2],S[3]],[S[4],S[5],S[6],S[7]]);let w=v.program("post/fxaa",()=>({vertex:I,fragment:Xe}));this.pass(w,M.texture,o,n,s,[1/n,1/s,a?1:0,0],[0,0,0,0]),g+=2}else te(S,f,_,u,!a),this.pass(R,t,o,n,s,[S[0],S[1],S[2],S[3]],[S[4],S[5],S[6],S[7]]),g++;return l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,null),l.bindFramebuffer(l.FRAMEBUFFER,null),l.bindVertexArray(null),l.depthMask(!0),g}dispose(t=!1){let r=this.#e;if(!t){for(let e of[...this.#s,...this.#r?[this.#r]:[],...this.#n?[this.#n]:[],...this.#o?[this.#o]:[]])r.deleteTexture(e.texture),r.deleteFramebuffer(e.framebuffer);this.#f&&r.deleteTexture(this.#f)}this.#s.length=0,this.#r=void 0,this.#n=void 0,this.#o=void 0,this.#f=null,this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var Je=64,q=class{static{A(this,"WebGL2FrameMetrics3D")}gl;#e;#c;#s;#r=[];constructor(t){this.gl=t}capture(t,r){if(this.#e)throw new p("WORLD3D_INPUT_INVALID","nested frame measurement");(r||this.#r.length>0)&&this.poll();let e={passes:[],gpu:r,cpuSubmissionMs:0,viewIndex:0,reflections:{rendered:0,reused:0}};this.#e=e;try{let i=t();if(i&&typeof i.then=="function")throw Promise.resolve(i).catch(()=>{}),new p("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");let n=Object.freeze(e.passes),s=0,o=0;for(let a of n)s+=a.drawCalls,o+=a.triangles;return Object.freeze({drawCalls:s,triangles:o,cpuSubmissionMs:e.cpuSubmissionMs,passes:n,reflections:Object.freeze(e.reflections)})}finally{this.#e=void 0}}recordReflection(t){this.#e&&this.#e.reflections[t]++}beginView(){return this.#e?this.#e.viewIndex++:-1}endView(t){this.#e&&(this.#e.cpuSubmissionMs+=performance.now()-t)}begin(t,r,e,i,n,s){let o=this.#e;if(!o)return;let a=Object.freeze({status:"disabled"}),f={view:t,viewIndex:r,kind:e,width:i,height:n,...s?{shadowMapSizes:Object.freeze(s)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return a}},u=o.gpu?this.startQuery(c=>{a=Object.freeze(c)}):void 0;return this.#c=f,{pass:f,started:performance.now(),...u?{timer:u}:{}}}end(t){if(!t)return;let{pass:r,timer:e}=t;if(r.cpuSubmissionMs=performance.now()-t.started,this.#c=void 0,this.#e?.passes.push(Object.freeze(r)),!!e){if(this.gl.isContextLost()){e.setResult({status:"context-lost"});return}this.gl.endQuery(this.#s.TIME_ELAPSED_EXT),this.#r.push(e)}}record(t,r){let e=this.#c;e&&(e.drawCalls+=t,e.triangles+=r)}startQuery(t){let r=this.gl;if(r.isContextLost()){t({status:"context-lost"});return}if(this.#s===void 0){let n=r.getExtension("EXT_disjoint_timer_query_webgl2"),s=n&&r.getQuery(n.TIME_ELAPSED_EXT,n.QUERY_COUNTER_BITS_EXT);this.#s=typeof s=="number"&&s>0?n:null}let e=this.#s;if(!e){t({status:"unsupported"});return}if(this.#r.length>=Je||r.getQuery(e.TIME_ELAPSED_EXT,r.CURRENT_QUERY)){t({status:"unavailable"});return}let i=r.createQuery();if(!i){t({status:"unavailable"});return}return this.#r.length||r.getParameter(e.GPU_DISJOINT_EXT),r.beginQuery(e.TIME_ELAPSED_EXT,i),t({status:"pending"}),{query:i,setResult:t}}poll(){if(!this.#r.length)return;let t=this.gl,r=this.#s;if(t.isContextLost()){this.reset(!0);return}let e=0;for(;e<this.#r.length&&t.getQueryParameter(this.#r[e].query,t.QUERY_RESULT_AVAILABLE);)e++;if(t.getParameter(r.GPU_DISJOINT_EXT)){this.settlePending("disjoint",!0);return}for(let i=0;i<e;i++){let{query:n,setResult:s}=this.#r[i],o=t.getQueryParameter(n,t.QUERY_RESULT);t.deleteQuery(n),s(typeof o=="number"&&Number.isFinite(o)&&o>=0?{status:"ready",milliseconds:o/1e6}:{status:"unavailable"})}e>0&&this.#r.splice(0,e)}reset(t){this.settlePending(t?"context-lost":"unavailable",!t),this.#s=void 0}settlePending(t,r){for(let{query:e,setResult:i}of this.#r)r&&this.gl.deleteQuery(e),i({status:t});this.#r.length=0}};var C=Object.freeze({position:0,normal:1,uv:2,tangent:3,color:4,joints:5,weights:6,uv1:7,instanceMatrix:8,instanceColor:12,instanceAnimation:13,instanceAnimation2:14,instanceLook:15}),m=Object.freeze({map:0,normalMap:1,metallicRoughnessMap:2,occlusionMap:3,emissiveMap:4,environment:5,shadow:6,bones:7,morph:8,lightMap:9,sceneColor:10,reflectionMap:11,sceneDepth:12,tiledLights:13}),B=8,ke=`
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
`,Ze=`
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
${ke}
uniform mat4 uModel;
uniform mat3 uNormalMatrix;
uniform mat3 uUvTransform;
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
uniform int uMorphIndices[${B}];
uniform float uMorphWeights[${B}];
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
${Ve.glsl}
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
    normalMatrix = normalMatrix * egretInstanceNormal(aInstanceMatrix);
    #endif
    #ifdef USE_SKIN_INSTANCING
    // Each instance is posed in its own space before its transform places it.
    model = model * (aWeights.x * bakedJoint(aJoints.x) + aWeights.y * bakedJoint(aJoints.y) + aWeights.z * bakedJoint(aJoints.z) + aWeights.w * bakedJoint(aJoints.w));
    normalMatrix = mat3(model);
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
    #ifdef USE_TANGENT
    // A model matrix that mirrors turns the surface over, and with it the bitangent the fragment stage builds from the
    // normal and the tangent: the handedness is turned too.
    vTangent = vec4(mat3(model) * aTangent.xyz, (aTangent.w < 0.0 ? -1.0 : 1.0) * (determinant(mat3(model)) < 0.0 ? -1.0 : 1.0));
    #else
    vTangent = vec4(1.0, 0.0, 0.0, 1.0);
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
`,$e=`
${ke}
uniform vec4 uColor;             // linear rgb and opacity
uniform vec3 uEmissive;
uniform vec4 uSurface;           // metallic, roughness, normal scale, occlusion strength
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
    #if defined(FLAT_SHADED) || !defined(USE_NORMAL)
    // This normal faces the viewer: from behind, the side the tangents were made for is the other one.
    vec3 n = normalize(cross(dFdx(vWorldPosition), dFdy(vWorldPosition)));
    float facing = gl_FrontFacing ? 1.0 : -1.0;
    #else
    vec3 n = normalize(vNormal);
    float facing = 1.0;
    #ifdef DOUBLE_SIDED
    if (!gl_FrontFacing) {
        n = -n;
        facing = -1.0;
    }
    #endif
    #endif
    #ifdef USE_NORMAL_MAP
    vec3 mapped = texture(uNormalMap, vUv).xyz * 2.0 - 1.0;
    mapped.xy *= uSurface.z;
    #ifdef USE_TANGENT
    // The frame is built on the side the tangents were made for: the tangent is made perpendicular to that side's
    // normal, and the bitangent follows the handedness. Seen from behind, the whole mapped normal is turned round, as the
    // derived frame gives it.
    vec3 front = n * facing;
    vec3 t = normalize(vTangent.xyz - front * dot(front, vTangent.xyz));
    vec3 b = cross(front, t) * (vTangent.w < 0.0 ? -1.0 : 1.0);
    n = normalize(mat3(t, b, front) * mapped) * facing;
    #else
    // Derive a cotangent frame from screen-space derivatives.
    vec3 dp1 = dFdx(vWorldPosition), dp2 = dFdy(vWorldPosition);
    vec2 duv1 = dFdx(vUv), duv2 = dFdy(vUv);
    vec3 dp2perp = cross(dp2, n), dp1perp = cross(n, dp1);
    vec3 t = dp2perp * duv1.x + dp1perp * duv2.x;
    vec3 b = dp2perp * duv1.y + dp1perp * duv2.y;
    float invmax = inversesqrt(max(dot(t, t), dot(b, b)));
    t *= invmax; b *= invmax;
    n = normalize(mat3(t, b, n) * mapped);
    #endif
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
    float nv = max(dot(s.normal, s.view), 0.0001), nh = max(dot(s.normal, h), 0.0), vh = max(dot(s.view, h), 0.0);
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
    float through = uExtra.y * (1.0 - s.metallic) * (1.0 - (0.04 + 0.96 * pow(1.0 - max(dot(s.normal, s.view), 0.0), 5.0)));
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
        float facing = max(dot(s.normal, s.view), 0.0);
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
`;function He(h,t="",r="",e=""){let i=`#version 300 es
precision highp float;
precision highp int;
`+h.map(n=>"#define "+n+`
`).join("");return{vertex:i+Ze.replace("/*CUSTOM_VERTEX*/",()=>r),fragment:i+$e.replace("/*CUSTOM_FRAGMENT*/",()=>t).replace("/*CUSTOM_NORMAL*/",()=>e)}}A(He,"buildMaterialShader3D");var Ye=Object.freeze({vertex:`#version 300 es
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
`});var je=["position","normal","uv","tangent","color","joints","weights","uv1"],ie=600,V=class{static{A(this,"GpuResources3D")}#e;#c;residency;#s=new Map;#r=new Map;#n;#o=new Map;#f=new Map;#d=new Map;#a=new Map;#l=new Map;#u=new Map;#h=new Map;#_;#m;#A;#g;#v=1;constructor(t,r){this.#e=t,this.#c=r,this.residency=new ze(r,(e,i)=>this.prepareChain(e,i),e=>this.releaseTexture(e)),this.#_=t.getExtension("EXT_texture_filter_anisotropic"),this.#m=this.#_?t.getParameter(34047):1,this.#A=t.getParameter(t.MAX_TEXTURE_SIZE),this.#g=t.getExtension("EXT_color_buffer_float")!==null||t.getExtension("EXT_color_buffer_half_float")!==null}get floatTargets(){return this.#g}get counts(){return{programs:this.#s.size,geometries:this.#o.size,textures:this.#l.size}}get hasPendingPrograms(){return this.#r.size>0}canUsePreparedAlternative(t,r){return this.#r.has(t)&&this.#s.has(r)}program(t,r){let e=this.#s.get(t);return e||this.finishProgram(this.startProgram(t,r),!1)}async preparePrograms(t){let r=this.#e;if(this.requireProgramContext(),!t.some(({key:s})=>!this.#s.has(s)))return;let e=r.getExtension("KHR_parallel_shader_compile")?.COMPLETION_STATUS_KHR,i=new Set,n;try{for(let{key:s,sources:o}of t)this.#s.has(s)||i.add(this.startProgram(s,o))}catch(s){n={error:s}}for(;i.size;){this.requireProgramContext();for(let s of i)if(!(!s.result&&e!==void 0&&!r.getProgramParameter(s.program,e))){try{this.finishProgram(s,!0)}catch(o){n??={error:o}}i.delete(s)}i.size&&await new Promise(s=>setTimeout(s,0))}if(n)throw n.error}requireProgramContext(){if(this.#n==="disposed")throw new p("WORLD3D_DISPOSED","renderer");if(this.#n==="lost"||this.#e.isContextLost())throw new p("WORLD3D_CONTEXT_LOST","program preparation")}startProgram(t,r){this.requireProgramContext();let e=this.#r.get(t);if(e)return e;let i=this.#e,{vertex:n,fragment:s}=r(),o=[],a=null;try{for(let[u,c]of[[i.VERTEX_SHADER,n],[i.FRAGMENT_SHADER,s]]){let l=i.createShader(u);if(!l)throw new p("WORLD3D_CONTEXT_LOST","createShader");o.push(l),i.shaderSource(l,c),i.compileShader(l)}if(a=i.createProgram(),!a)throw new p("WORLD3D_CONTEXT_LOST","createProgram");for(let u of o)i.attachShader(a,u);i.linkProgram(a);let f={key:t,program:a,shaders:o};return this.#r.set(t,f),f}catch(f){if(!i.isContextLost()){for(let u of o)i.deleteShader(u);a&&i.deleteProgram(a)}throw f}}finishProgram(t,r){this.requireProgramContext();let e=t.result;if(e){if("error"in e)throw e.error;return e.value}let i=this.#e,{key:n,program:s,shaders:o}=t;try{let a=i.getProgramParameter(s,i.LINK_STATUS);if(this.requireProgramContext(),!a){let u=[...o.map(c=>i.getShaderInfoLog(c)),i.getProgramInfoLog(s)].filter(Boolean).join(`
`);throw new p("WORLD3D_SHADER_FAILED",n+`
`+u)}let f=this.initializeProgram(s,r);return this.requireProgramContext(),t.result={value:f},this.#s.set(n,f),f}catch(a){throw t.result={error:a},i.isContextLost()||i.deleteProgram(s),a}finally{if(this.#r.delete(n),!i.isContextLost())for(let a of o)i.deleteShader(a)}}initializeProgram(t,r){let e=this.#e,i={},n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let f=0;f<n;f++){let u=e.getActiveUniform(t,f);if(!u)continue;let c=u.name.replace(/\[0\]$/,""),l=e.getUniformLocation(t,u.name);l&&(i[c]=l)}let s=e.getUniformBlockIndex(t,"Frame");s!==e.INVALID_INDEX&&e.uniformBlockBinding(t,s,0);let o={uMap:m.map,uNormalMap:m.normalMap,uMetallicRoughnessMap:m.metallicRoughnessMap,uOcclusionMap:m.occlusionMap,uEmissiveMap:m.emissiveMap,uLightMap:m.lightMap,uReflectionMap:m.reflectionMap,uSceneDepth:m.sceneDepth,uTiledLights:m.tiledLights,uSplatWeights:m.lightMap,uSplat0:m.map,uSplat1:m.emissiveMap,uSplat2:m.occlusionMap,uSplat3:m.metallicRoughnessMap,uEnvironment:m.environment,uShadowMap:m.shadow,uBoneTexture:m.bones,uMorphTexture:m.morph,uSceneColor:m.sceneColor},a=r?e.getParameter(e.CURRENT_PROGRAM):void 0;e.useProgram(t);try{for(let f in o)i[f]&&e.uniform1i(i[f],o[f])}finally{a!==void 0&&a!==t&&!e.isContextLost()&&e.useProgram(a)}return{id:this.#v++,program:t,uniforms:i}}get geometryMemory(){let t=0,r=0,e=0,i=0,n=0;for(let s of this.#f.values())s.byteLength<0||(t++,r+=s.byteLength,n+=(s.references-1)*s.byteLength);for(let s of this.#o.values()){for(let o of s.buffers.values())!o.dynamic||o.byteLength<0||(t++,r+=o.byteLength);s.index&&s.index.byteLength>=0&&(e++,i+=s.index.byteLength),s.wire&&(e++,i+=s.wire.byteLength)}return Object.freeze({vertexBuffers:t,vertexBytes:r,indexBuffers:e,indexBytes:i,sharedVertexBytes:n,totalBytes:r+i})}releaseVertex(t){--t.references===0&&(t.dynamic||this.#f.delete(t.source),this.#e.deleteBuffer(t.buffer))}vertexBuffer(t,r){let e=t.dynamic;if(r?.source===t&&r.dynamic===e)return r;let i=e?void 0:this.#f.get(t);return i?i.references++:r?.references===1&&r.dynamic===e?(e||this.#f.delete(r.source),r.source=t,r.version=-1,i=r):i={buffer:this.buffer(),source:t,version:-1,byteLength:-1,dynamic:e,references:1},r&&r!==i&&this.releaseVertex(r),e||this.#f.set(t,i),i}upload(t,r,e){if(r.source===e&&r.version===e.version)return;let i=this.#e,n=e.data;i.bindBuffer(t,r.buffer),r.byteLength===n.byteLength?i.bufferSubData(t,0,n):i.bufferData(t,n,e.dynamic?i.DYNAMIC_DRAW:i.STATIC_DRAW),r.byteLength=n.byteLength,r.source=e,r.version=e.version}glType(t){let r=this.#e;return t instanceof Float32Array?r.FLOAT:t instanceof Uint16Array?r.UNSIGNED_SHORT:t instanceof Uint32Array?r.UNSIGNED_INT:t instanceof Uint8Array?r.UNSIGNED_BYTE:t instanceof Int16Array?r.SHORT:r.BYTE}buffer(){let t=this.#e.createBuffer();if(!t)throw new p("WORLD3D_CONTEXT_LOST","createBuffer");return t}bindAttributes(t,r){let e=this.#e;for(let i of je){let n=C[i],s=t.getAttribute(i),o=r.buffers.get(i);if(!s||!o){e.disableVertexAttribArray(n);continue}e.bindBuffer(e.ARRAY_BUFFER,o.buffer),e.enableVertexAttribArray(n),i==="joints"?e.vertexAttribIPointer(n,s.itemSize,this.glType(s.data),0,0):e.vertexAttribPointer(n,s.itemSize,this.glType(s.data),s.normalized,0,0)}e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,r.index?r.index.buffer:null)}geometry(t){let r=this.#e,e=this.#o.get(t);if(e&&!e.bindingsDirty&&e.version===t.version&&e.layoutVersion===t.layoutVersion){let o=!1;for(let[f,u]of e.buffers){let c=t.getAttribute(f);if(c!==u.source||c.version!==u.version||c.dynamic!==u.dynamic){o=!0;break}}let a=t.index;if(!o&&(!e.index||e.index.source===a&&e.index.version===a?.version))return e}if(!e){let o=r.createVertexArray();if(!o)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");let a={vao:o,buffers:new Map,bindingsDirty:!0,index:void 0,wire:void 0,layoutVersion:-1,version:-1,indexType:r.UNSIGNED_SHORT,indexed:!1,morph:void 0,unsubscribe:t.onDispose(()=>this.releaseGeometry(t))};this.#o.set(t,e=a)}let i=e.layoutVersion!==t.layoutVersion,n=!1;r.bindVertexArray(null);for(let o of je){let a=t.getAttribute(o),f=e.buffers.get(o);if(!a){if(f){if(!n){let c=r.createVertexArray();if(!c)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");r.deleteVertexArray(e.vao),e.vao=c,n=!0}this.releaseVertex(f),e.buffers.delete(o)}continue}let u=this.vertexBuffer(a,f);u!==f&&(e.buffers.set(o,u),e.bindingsDirty=!0),this.upload(r.ARRAY_BUFFER,u,a)}let s=t.index;return s?(e.index??={buffer:this.buffer(),source:void 0,version:-1,byteLength:-1},r.bindVertexArray(e.vao),this.upload(r.ELEMENT_ARRAY_BUFFER,e.index,s),e.indexType=this.glType(s.data)):e.index&&(r.deleteBuffer(e.index.buffer),e.index=void 0),e.indexed=s!==void 0,(i||e.bindingsDirty)&&(r.bindVertexArray(e.vao),this.bindAttributes(t,e),i&&this.buildMorph(t,e),this.releaseWire(e),this.releaseInstanceArrays(e),e.bindingsDirty=!1),r.bindVertexArray(null),e.layoutVersion=t.layoutVersion,e.version=t.version,e}buildMorph(t,r){let e=this.#e,i=t.morphTargets;if(r.morph&&(e.deleteTexture(r.morph.texture),r.morph=void 0),i.length===0)return;let n=t.vertexCount,s=i.some(l=>l.normal)?2:1,o=i.length*s*n,a=Math.min(this.#A,Math.max(1,Math.ceil(Math.sqrt(o)))),f=Math.ceil(o/a);if(f>this.#A)throw new p("WORLD3D_BUDGET","morph target data");let u=new Float32Array(a*f*4);i.forEach((l,v)=>{[l.position,l.normal].slice(0,s).forEach((g,T)=>{if(!g)return;let D=(v*s+T)*n*4;for(let E=0;E<n;E++)u[D+E*4]=g[E*3],u[D+E*4+1]=g[E*3+1],u[D+E*4+2]=g[E*3+2]})});let c=this.dataTexture(a,f,u);r.morph={texture:c,width:a,attributes:s,vertexCount:n}}dataTexture(t,r,e){let i=this.#e,n=i.createTexture();if(!n)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return i.activeTexture(i.TEXTURE0+m.morph),i.bindTexture(i.TEXTURE_2D,n),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,t,r,0,i.RGBA,i.FLOAT,e),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),n}wireframe(t){let r=this.#o.get(t),e=Ge(t);if(r.wire&&r.wire.version===e)return r.wire;let i=this.#e,n=We(t,t.vertexCount>65535);this.releaseWire(r);let s=this.buffer(),o=i.createVertexArray();if(!o)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");i.bindVertexArray(o),this.bindAttributes(t,r),i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,s),i.bufferData(i.ELEMENT_ARRAY_BUFFER,n,i.STATIC_DRAW),i.bindVertexArray(null);let a={vao:o,buffer:s,source:void 0,version:e,byteLength:n.byteLength,count:n.length,type:this.glType(n)};return r.wire=a,a}releaseWire(t){t.wire&&(this.#e.deleteBuffer(t.wire.buffer),this.#e.deleteVertexArray(t.wire.vao),t.wire=void 0)}releaseGeometry(t){let r=this.#o.get(t),e=this.#e;if(r){this.#o.delete(t),this.releaseInstanceArrays(r);for(let i of r.buffers.values())this.releaseVertex(i);r.index&&e.deleteBuffer(r.index.buffer),this.releaseWire(r),r.morph&&e.deleteTexture(r.morph.texture),e.deleteVertexArray(r.vao)}}releaseInstanceArrays(t){if(t.instances){for(let r of t.instances)r.vao&&this.#e.deleteVertexArray(r.vao),r.vao=void 0,r.owner=void 0;t.instances.clear()}}instanceBuffer(){return{buffer:this.buffer(),source:void 0,version:-1,byteLength:-1,uploadedCount:0}}uploadInstances(t,r,e,i,n){if(t.source===r&&t.version===n&&i<=t.uploadedCount)return;let s=this.#e;s.bindBuffer(s.ARRAY_BUFFER,t.buffer),t.byteLength!==r.byteLength?(s.bufferData(s.ARRAY_BUFFER,r,s.DYNAMIC_DRAW),t.byteLength=r.byteLength,t.uploadedCount=r.length/e):(i>0&&s.bufferSubData(s.ARRAY_BUFFER,0,r,0,i*e),t.uploadedCount=i),t.source=r,t.version=n}instances(t,r){let e=this.#e,i=t.geometry;this.geometry(i);let n=this.#o.get(i),s=n.instances??=new Set,o=this.#d.get(t);o||(o={vao:void 0,owner:void 0,matrices:this.instanceBuffer(),colors:void 0,lastFrame:r},this.#d.set(t,o)),o.lastFrame=r;let a=t instanceof W?t:void 0,f=a?.drawMatrices??t.instanceMatrices,u=a?a.drawColors:t.instanceColors,c=H(t),l=a?.drawAnimation,v=o.owner!==s||!!u!=!!o.colors?.source||l!==void 0&&!o.animation,g=a?void 0:me(t),T=g?.matrices??t.instanceVersion,D=g?.colors??t.instanceVersion;if(this.uploadInstances(o.matrices,f,16,c,T),u?(o.colors??=this.instanceBuffer(),this.uploadInstances(o.colors,u,t.instanceColorSize,c,D)):o.colors&&(o.colors.source=void 0),l&&(o.animation??=this.instanceBuffer(),this.uploadInstances(o.animation,l,12,c,t.instanceVersion)),!o.vao||o.owner!==s){let E=e.createVertexArray();if(!E)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");o.vao&&e.deleteVertexArray(o.vao),o.owner?.delete(o),o.vao=E,o.owner=s,s.add(o)}if(v){e.bindVertexArray(o.vao),this.bindAttributes(i,n),e.bindBuffer(e.ARRAY_BUFFER,o.matrices.buffer);for(let E=0;E<4;E++){let x=C.instanceMatrix+E;e.enableVertexAttribArray(x),e.vertexAttribPointer(x,4,e.FLOAT,!1,64,E*16),e.vertexAttribDivisor(x,1)}if(o.colors?.source?(e.bindBuffer(e.ARRAY_BUFFER,o.colors.buffer),e.enableVertexAttribArray(C.instanceColor),e.vertexAttribPointer(C.instanceColor,t.instanceColorSize,e.FLOAT,!1,0,0),e.vertexAttribDivisor(C.instanceColor,1)):o.colors&&e.disableVertexAttribArray(C.instanceColor),o.animation){e.bindBuffer(e.ARRAY_BUFFER,o.animation.buffer);for(let E=0;E<3;E++)e.enableVertexAttribArray(C.instanceAnimation+E),e.vertexAttribPointer(C.instanceAnimation+E,4,e.FLOAT,!1,48,E*16),e.vertexAttribDivisor(C.instanceAnimation+E,1)}e.bindVertexArray(null)}return o.vao}bones(t,r){let e=this.#e,i=t.bones.length,n=this.#u.get(t);return(!n||n.count!==i)&&(n&&e.deleteTexture(n.texture),this.#u.set(t,n={texture:this.dataTexture(4,Math.max(i,1),null),version:-1,count:i,lastFrame:r})),n.lastFrame=r,n.version!==t.version&&i>0&&(e.activeTexture(e.TEXTURE0+m.bones),e.bindTexture(e.TEXTURE_2D,n.texture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,4,i,e.RGBA,e.FLOAT,t.boneMatrices),n.version=t.version),n.texture}animations(t){let r=this.#a.get(t);if(!r){let i=Math.max(1,Math.ceil(t.data.length/4/2048)),n=t.data;n.length!==2048*i*4&&(n=new Float32Array(2048*i*4),n.set(t.data)),r=this.dataTexture(2048,i,n),this.#a.set(t,r);let s=this.#e,o=r;t.onDispose(()=>{this.#a.get(t)===o&&(s.deleteTexture(o),this.#a.delete(t))})}return r}applySampler(t,r){let e=this.#e,i=A(s=>s==="clamp"?e.CLAMP_TO_EDGE:s==="mirror"?e.MIRRORED_REPEAT:e.REPEAT,"wrap");e.texParameteri(t,e.TEXTURE_WRAP_S,i(r.wrapS)),e.texParameteri(t,e.TEXTURE_WRAP_T,i(r.wrapT)),e.texParameteri(t,e.TEXTURE_MAG_FILTER,r.magFilter==="nearest"?e.NEAREST:e.LINEAR);let n=r.mipmaps?r.minFilter==="nearest"?e.NEAREST_MIPMAP_LINEAR:e.LINEAR_MIPMAP_LINEAR:r.minFilter==="nearest"?e.NEAREST:e.LINEAR;e.texParameteri(t,e.TEXTURE_MIN_FILTER,n),this.#_&&r.anisotropy>1&&e.texParameterf(t,this.#_.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(r.anisotropy,this.#m))}image(t,r,e){let i=this.#e;if(ge(r))return i.texImage2D(t,0,e,r.width,r.height,0,i.RGBA,i.UNSIGNED_BYTE,r.data),[r.width,r.height];i.texImage2D(t,0,e,i.RGBA,i.UNSIGNED_BYTE,r);let n=r;return[n.videoWidth??n.naturalWidth??n.width??1,n.videoHeight??n.naturalHeight??n.height??1]}releaseTexture(t){let r=this.#l.get(t);r&&(this.#l.delete(t),r.unsubscribe(),t instanceof Re&&this.residency.release(t,r),this.#e.deleteTexture(r.texture))}prepareChain(t,r){let e=this.#e,i=this.#l.get(t),n=e.createTexture();if(!n)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture replacement");try{if(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,n),this.compressedImage(r,t.colorSpace==="srgb"),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,r.levels.length-1),this.applySampler(e.TEXTURE_2D,t),e.getError()!==e.NO_ERROR)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture upload");let s=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);if(!s)throw new p("WORLD3D_RESOURCE_FAILED","texture upload fence");return{poll(){let o=e.clientWaitSync(s,0,0);return o===e.TIMEOUT_EXPIRED?"pending":(o===e.ALREADY_SIGNALED||o===e.CONDITION_SATISFIED)&&!e.isContextLost()?"ready":"failed"},finish(o){e.deleteSync(s);let a=i.texture;o&&(i.texture=n,i.minLod=0),e.deleteTexture(o?a:n)}}}catch(s){throw e.deleteTexture(n),s}}textureEntry(t){let r=this.#l.get(t);if(!r){let e=this.#e.createTexture();if(!e)throw new p("WORLD3D_CONTEXT_LOST","createTexture");let i={texture:e,version:-1,maxMip:0,minLod:0,bytes:0,firstMip:0,revision:0,width:1,height:1,unsubscribe:t.onDispose(()=>this.releaseTexture(t))};this.#l.set(t,r=i)}return r}drawing;#i;clearTexture(){if(this.#i)return this.#i;let t=this.#e,r=t.createTexture();if(!r)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return t.bindTexture(t.TEXTURE_2D,r),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),this.#i=r}adaptiveMaps=!1;bindTexture(t,r){let e=this.#e;if(r.source instanceof N){let s=r.source===this.drawing?void 0:this.target(r.source).color;e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,s??this.clearTexture());return}let i=this.textureEntry(r);e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,i.texture),i.version!==r.version&&this.uploadTexture(r,i);let n=this.adaptiveMaps&&ue(r)?Math.max(0,ce(this.#c,i.width,i.height,i.maxMip)-i.firstMip):0;i.minLod!==n&&(e.texParameterf(e.TEXTURE_2D,e.TEXTURE_MIN_LOD,n||-1e3),i.minLod=n)}uploadTexture(t,r){let e=this.#e;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,t.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),Y(t.source)?(this.compressedImage(t.source,t.colorSpace==="srgb"),r.width=t.source.width,r.height=t.source.height,r.maxMip=t.source.levels.length-1,e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,r.maxMip)):(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,1e3),[r.width,r.height]=this.image(e.TEXTURE_2D,t.source,t.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8),r.maxMip=t.mipmaps?Math.floor(Math.log2(Math.max(r.width,r.height))):0,t.mipmaps&&e.generateMipmap(e.TEXTURE_2D)),this.applySampler(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),r.version=t.version,this.residency.register(t,r,r.width,r.height,r.maxMip+1)}compressedFormat(t,r){let e=this.#e,n={bc1:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33777,35917],bc3:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33779,35919],bc7:[["EXT_texture_compression_bptc"],36492,36493],"etc2-rgb8":[["WEBGL_compressed_texture_etc"],37492,37493],"etc2-rgba8":[["WEBGL_compressed_texture_etc"],37496,37497],"astc-4x4":[["WEBGL_compressed_texture_astc"],37808,37840]}[t];if(!n)return;let s=n[0].length===2?[n[0][r?1:0]]:n[0];for(let o of s)if(!e.getExtension(o))return;return r?n[2]:n[1]}compressedImage(t,r,e=this.#e.TEXTURE_2D){let i=this.#e,n=this.compressedFormat(t.format,r);if(n===void 0)throw new p("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let s=ve(t,!1);t.levels.forEach((o,a)=>{let{uploadWidth:f,uploadHeight:u}=s.levels[a];i.compressedTexImage2D(e,a,n,f,u,0,o)})}bindCube(t,r){let e=this.#e,i=this.textureEntry(r);if(e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_CUBE_MAP,i.texture),i.version===r.version)return i.maxMip;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);let n=r.faces[0];if(Y(n)){let o=r.faces.filter(Y);if(o.length!==6||o.some(a=>a.format!==n.format||a.width!==n.width||a.height!==n.width||a.levels.length!==n.levels.length))throw new p("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");return o.forEach((a,f)=>this.compressedImage(a,r.colorSpace==="srgb",e.TEXTURE_CUBE_MAP_POSITIVE_X+f)),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.levels.length-1),this.applySampler(e.TEXTURE_CUBE_MAP,r),i.maxMip=n.levels.length-1,i.version=r.version,i.maxMip}let s=1;return r.faces.forEach((o,a)=>{s=Math.max(...this.image(e.TEXTURE_CUBE_MAP_POSITIVE_X+a,o,r.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8))}),r.mipmaps&&e.generateMipmap(e.TEXTURE_CUBE_MAP),this.applySampler(e.TEXTURE_CUBE_MAP,r),i.maxMip=r.mipmaps?Math.floor(Math.log2(s)):0,i.version=r.version,i.maxMip}target(t,r=!1){let e=this.#e;if(t.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let i=this.#h.get(t);if(i&&i.version===t.version)return i;if(t.width>this.#A||t.height>this.#A)throw new p("WORLD3D_BUDGET","render target size");let n=!i;if(!i){let c=e.createFramebuffer(),l=e.createTexture();if(!c||!l)throw c&&e.deleteFramebuffer(c),l&&e.deleteTexture(l),new p("WORLD3D_CONTEXT_LOST","createFramebuffer");i={framebuffer:c,color:l,depth:void 0,depthTexture:void 0,version:-1,unsubscribe:t.onDispose(()=>this.releaseTarget(t))},this.#h.set(t,i)}let s=e.getParameter(e.DRAW_FRAMEBUFFER_BINDING),o=e.getParameter(e.TEXTURE_BINDING_2D),a=e.getParameter(e.RENDERBUFFER_BINDING),f=i.color,u=A(c=>{e.bindTexture(e.TEXTURE_2D,f),c?e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,t.width,t.height,0,e.RGBA,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,r?e.RGBA8:e.SRGB8_ALPHA8,t.width,t.height,0,e.RGBA,e.UNSIGNED_BYTE,null)},"storeColor");try{let c=t.format==="rgba16f"&&this.#g;if(u(c),this.applySampler(e.TEXTURE_2D,t.texture),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,i.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,i.color,0),t.depthTexture){if(i.depthTexture??=e.createTexture()??void 0,!i.depthTexture)throw new p("WORLD3D_CONTEXT_LOST","createTexture");e.bindTexture(e.TEXTURE_2D,i.depthTexture),e.texImage2D(e.TEXTURE_2D,0,e.DEPTH_COMPONENT24,t.width,t.height,0,e.DEPTH_COMPONENT,e.UNSIGNED_INT,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,i.depthTexture,0)}else if(t.depth){if(i.depth??=e.createRenderbuffer()??void 0,!i.depth)throw new p("WORLD3D_CONTEXT_LOST","createRenderbuffer");e.bindRenderbuffer(e.RENDERBUFFER,i.depth),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,t.width,t.height),e.framebufferRenderbuffer(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,i.depth)}let l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(!l&&c&&!e.isContextLost()&&(this.#g=!1,u(!1),l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE),!l&&!e.isContextLost())throw new p("WORLD3D_RESOURCE_FAILED","render target is incomplete");return i.version=t.version,i}catch(c){throw n&&(i.unsubscribe(),this.releaseTarget(t)),c}finally{e.bindFramebuffer(e.DRAW_FRAMEBUFFER,s),e.bindTexture(e.TEXTURE_2D,o),e.bindRenderbuffer(e.RENDERBUFFER,a)}}releaseTarget(t){let r=this.#h.get(t),e=this.#e;r&&(this.#h.delete(t),e.deleteFramebuffer(r.framebuffer),e.deleteTexture(r.color),r.depth&&e.deleteRenderbuffer(r.depth),r.depthTexture&&e.deleteTexture(r.depthTexture))}prune(t){if(t%ie!==0)return;let r=this.#e;for(let[e,i]of this.#d)t-i.lastFrame<ie||(r.deleteBuffer(i.matrices.buffer),i.colors&&r.deleteBuffer(i.colors.buffer),i.animation&&r.deleteBuffer(i.animation.buffer),i.vao&&r.deleteVertexArray(i.vao),i.owner?.delete(i),this.#d.delete(e));for(let[e,i]of this.#u)t-i.lastFrame<ie||(r.deleteTexture(i.texture),this.#u.delete(e))}reset(){this.#n="lost",this.residency.clear(!0),this.#r.clear(),this.#i=void 0,this.drawing=void 0;for(let t of this.#o.values())t.unsubscribe();for(let t of this.#l.values())t.unsubscribe();for(let t of this.#h.values())t.unsubscribe();this.#s.clear(),this.#o.clear(),this.#f.clear(),this.#d.clear(),this.#l.clear(),this.#u.clear(),this.#h.clear(),this.#a.clear()}dispose(){let t=this.#e;this.#n="disposed",this.residency.clear(!1);for(let{program:r,shaders:e}of this.#r.values()){for(let i of e)t.deleteShader(i);t.deleteProgram(r)}this.#r.clear();for(let r of[...this.#o.keys()])this.#o.get(r).unsubscribe(),this.releaseGeometry(r);for(let r of this.#l.values())r.unsubscribe(),t.deleteTexture(r.texture);for(let r of this.#d.values())t.deleteBuffer(r.matrices.buffer),r.colors&&t.deleteBuffer(r.colors.buffer),r.animation&&t.deleteBuffer(r.animation.buffer),r.vao&&t.deleteVertexArray(r.vao);for(let r of this.#a.values())t.deleteTexture(r);this.#a.clear();for(let r of this.#u.values())t.deleteTexture(r.texture);for(let r of[...this.#h.keys()])this.#h.get(r).unsubscribe(),this.releaseTarget(r);for(let r of this.#s.values())t.deleteProgram(r.program);this.#i&&t.deleteTexture(this.#i),this.#i=void 0,this.drawing=void 0,this.#s.clear(),this.#l.clear(),this.#d.clear(),this.#u.clear()}};var d=Object.freeze({normal:1,tangent:2,uv:4,color:8,skin:16,morph:32,morphNormals:64,instancing:128,instanceColor:256,receiveShadow:512,fog:1024,toneMapped:2048,environment:4096,points:8192,depthOnly:16384,linearOutput:32768,mapFromTarget:65536,uv1:131072,occlusionSecond:262144,emissiveSecond:524288,lightSecond:1048576,transmission:2097152,skinInstancing:4194304,gpuParticles:8388608,softDepth:16777216,alphaToCoverage:33554432}),et=new Float32Array([1,0,0,0,1,0,0,0,1]);function qe(h,t,r){let e=A(s=>(t&s)!==0,"has"),i=e(d.uv),n=[];if(r?n.push("DEPTH_ONLY"):n.push(h.shading==="unlit"?"SHADING_UNLIT":h.shading==="lambert"?"SHADING_LAMBERT":h.shading==="phong"?"SHADING_PHONG":h.shading==="toon"?"SHADING_TOON":h.shading==="matcap"?"SHADING_MATCAP":"SHADING_STANDARD"),e(d.normal)&&n.push("USE_NORMAL"),e(d.skin)&&n.push("USE_SKINNING"),e(d.morph)&&n.push("USE_MORPH"),e(d.morphNormals)&&(!r||h.shader?.glslVertex!==void 0)&&n.push("USE_MORPH_NORMALS"),e(d.instancing)&&n.push("USE_INSTANCING"),e(d.skinInstancing)&&n.push("USE_SKIN_INSTANCING"),e(d.gpuParticles)&&!r&&n.push("GPU_PARTICLES"),e(d.softDepth)&&n.push("USE_SOFT_DEPTH"),e(d.points)&&n.push("POINTS"),h.screenSpace?n.push("SCREEN_SPACE"):h.billboard&&n.push("BILLBOARD"),i&&h.map&&(n.push("USE_MAP"),e(d.mapFromTarget)&&n.push("MAP_FROM_TARGET")),i&&h.splat&&!r&&n.push("USE_SPLAT"),h.alphaMode==="mask"&&(n.push("ALPHA_MASK"),!r&&e(d.alphaToCoverage)&&n.push("ALPHA_TO_COVERAGE")),h.alphaMode==="blend"&&(n.push("ALPHA_BLEND"),!r&&h.blending==="premultiplied"&&n.push("PREMULTIPLIED_ALPHA")),e(d.color)&&n.push("USE_VERTEX_COLOR"),!r){let s=h.shading!=="unlit"&&h.shading!=="matcap";e(d.instanceColor)&&n.push("USE_INSTANCE_COLOR"),s&&i&&h.normalMap&&(n.push("USE_NORMAL_MAP"),e(d.tangent)&&n.push("USE_TANGENT")),s&&i&&h.metallicRoughnessMap&&h.shading==="standard"&&n.push("USE_MR_MAP");let o=e(d.occlusionSecond),a=e(d.emissiveSecond);s&&(i||o)&&h.occlusionMap&&(n.push("USE_AO_MAP"),o&&n.push("AO_UV1")),(i||a)&&h.emissiveMap&&h.shading!=="matcap"&&(n.push("USE_EMISSIVE_MAP"),a&&n.push("EMISSIVE_UV1")),s&&h.lightMap&&(i||e(d.lightSecond))&&(n.push("USE_LIGHT_MAP"),e(d.lightSecond)&&n.push("LIGHT_UV1")),h.flatShading&&n.push("FLAT_SHADED"),h.side==="double"&&n.push("DOUBLE_SIDED"),s&&e(d.receiveShadow)&&n.push("RECEIVE_SHADOW"),s&&e(d.environment)&&n.push("USE_ENVIRONMENT"),e(d.fog)&&h.fog&&n.push("USE_FOG"),e(d.toneMapped)&&h.toneMapped&&n.push("TONE_MAPPED"),e(d.linearOutput)&&n.push("LINEAR_OUTPUT"),e(d.transmission)&&h.shading==="standard"&&n.push("USE_TRANSMISSION"),h.reflectionMap&&h.shading==="standard"&&n.push("USE_REFLECTION_MAP")}return n}A(qe,"buildMaterialDefinesWebGL23D");function Ke(h,t,r,e,i,n){t.uColor&&h.uniform4f(t.uColor,i.color[0],i.color[1],i.color[2],i.opacity),t.uAlphaCutoff&&h.uniform1f(t.uAlphaCutoff,i.alphaCutoff);let s=t["uCustom[0]"]??t.uCustom;if(s&&i.shader&&h.uniform4fv(s,i.shader.uniforms),t.uMap&&i.map&&r.bindTexture(m.map,i.map),t.uUvTransform){let f=i.map;if(f?.hasTransform){let u=Math.cos(f.rotation),c=Math.sin(f.rotation),l=e;l[0]=u*f.repeat[0],l[1]=c*f.repeat[0],l[2]=0,l[3]=-c*f.repeat[1],l[4]=u*f.repeat[1],l[5]=0,l[6]=f.offset[0],l[7]=f.offset[1],l[8]=1,h.uniformMatrix3fv(t.uUvTransform,!1,l)}else h.uniformMatrix3fv(t.uUvTransform,!1,et)}if(t.uSprite&&h.uniform4f(t.uSprite,i.rotation,i.sizeAttenuation?1:0,0,0),t.uPointSize&&h.uniform2f(t.uPointSize,i.pointSize,i.sizeAttenuation?1:0),n)return;let o=i.emissiveIntensity;t.uEmissive&&h.uniform3f(t.uEmissive,i.emissive[0]*o,i.emissive[1]*o,i.emissive[2]*o),t.uClearcoat&&h.uniform2f(t.uClearcoat,i.clearcoat,i.clearcoatRoughness),t.uSurface&&h.uniform4f(t.uSurface,i.metallic,i.roughness,i.normalScale,i.occlusionStrength),t.uSpecular&&h.uniform4f(t.uSpecular,i.specular[0],i.specular[1],i.specular[2],i.shading==="toon"?i.toonSteps:i.shininess),t.uEnvironmentScale&&h.uniform1f(t.uEnvironmentScale,i.environmentIntensity),t.uNormalMap&&i.normalMap&&r.bindTexture(m.normalMap,i.normalMap),t.uMetallicRoughnessMap&&i.metallicRoughnessMap&&r.bindTexture(m.metallicRoughnessMap,i.metallicRoughnessMap),t.uOcclusionMap&&i.occlusionMap&&r.bindTexture(m.occlusionMap,i.occlusionMap),t.uEmissiveMap&&i.emissiveMap&&r.bindTexture(m.emissiveMap,i.emissiveMap),t.uLightMap&&i.lightMap&&r.bindTexture(m.lightMap,i.lightMap),t.uReflectionMap&&i.reflectionMap&&r.bindTexture(m.reflectionMap,i.reflectionMap);let a=i.splat;if(t.uSplatRepeat&&a){let f=A(u=>a.layers[u]??a.layers[0],"layer");r.bindTexture(m.map,f(0)),r.bindTexture(m.emissiveMap,f(1)),r.bindTexture(m.occlusionMap,f(2)),r.bindTexture(m.metallicRoughnessMap,f(3)),r.bindTexture(m.lightMap,a.weights),h.uniform4f(t.uSplatRepeat,a.repeat[0]??1,a.repeat[1]??1,a.repeat[2]??1,a.repeat[3]??1)}t.uSoftness&&h.uniform1f(t.uSoftness,i.softness),t.uReflection&&h.uniform2f(t.uReflection,i.reflectionStrength,i.reflectionDistortion),t.uSheen&&h.uniform4f(t.uSheen,i.sheenColor[0]*i.sheen,i.sheenColor[1]*i.sheen,i.sheenColor[2]*i.sheen,i.sheenRoughness),t.uExtra&&h.uniform2f(t.uExtra,i.lightMapIntensity,i.transmission),t.uRefraction&&h.uniform4f(t.uRefraction,i.ior,i.thickness,Number.isFinite(i.attenuationDistance)?i.attenuationDistance:0,0),t.uAttenuation&&h.uniform3f(t.uAttenuation,i.attenuationColor[0],i.attenuationColor[1],i.attenuationColor[2])}A(Ke,"applyMaterialWebGL23D");function tt(h,t,r){if(!r&&(h.layers&t.layerMask)===0)return!1;for(let e=h;e;e=e.parent)if(t.hidden.includes(e))return!1;return!0}A(tt,"includesReflectionMesh");var it=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function re(h,t,r,e){return(h?d.fog:0)|(t!=="none"?d.toneMapped:0)|(r?d.environment:0)|(e?d.linearOutput:0)}A(re,"colorProgramFlags");var rt=`#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
out vec4 outColor;
void main() {
    gl_FragDepth = texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r;
    outColor = vec4(0.0);
}`,nt=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
out vec4 outColor;
void main() {
    outColor = texture(uSource, vUv);
}`,Qe=new WeakMap;function st({geometry:h,material:t}){if(t.softness>0)return!1;if(!t.depthWrite)return!0;if(h.topology!=="triangles"||!t.depthTest||t.billboard||t.screenSpace||t.wireframe||t.alphaMode!=="opaque"||z(t))return!1;let r=t.shader;if(!r)return!0;let e=r.glsl??"",i=r.glslNormal??"",n=r.glslVertex??"",s=Qe.get(r);if(s&&s.source===e&&s.normal===i&&s.vertex===n)return s.compatible;let o=!ne.test(e)&&!ne.test(i)&&!ne.test(n)&&!/\bu(?!Custom\b)[A-Z]/.test(n);return Qe.set(r,{source:e,normal:i,vertex:n,compatible:o}),o}A(st,"matchesSceneDepth");var ne=/#|discard|gl_FragDepth|gl_Position|uDepthViewProjection/,se=class{static{A(this,"WebGL2Renderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=ee();viewport;autoClear=!0;presentationResize;#e=!1;#c;#s;#r;#n;#o="main";#f;#d=new WeakSet;#a=-1;#l="none";#u;#h=[];#_={fog:!1,environment:void 0};info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#m;#A=ee();#g=new Map;#v;#i;#X;#G;#ne;#p=new De;#D=new Float32Array(Se);#I=new Map;#t;#x=null;#S=null;#U;#C;#E;#N=!1;#$;#ee;#O=0;#k=!1;#R=!1;#L;#W="";#z="";#V;#w;#M;#H=!1;#Y;#te=new Float32Array(16);#j=new Float32Array(9);#q=new Float32Array(16);#se=new Int32Array(B);#oe=new Float32Array(B);#K;#Q;constructor(t){let r=t?.canvas;if(!r||typeof r.getContext!="function")throw new p("WORLD3D_INPUT_INVALID","canvas");if(t.presentationResize!==void 0&&t.presentationResize!=="direct"&&t.presentationResize!=="stable")throw new p("WORLD3D_INPUT_INVALID","presentation resize");this.presentationResize=t.presentationResize??"direct",this.#ne=t,this.#X=t.alpha??!1;let e=r.getContext("webgl2",{alpha:this.#X,antialias:t.antialias??!0,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:t.powerPreference??"high-performance",preserveDrawingBuffer:t.preserveDrawingBuffer??!1});if(!e)throw new p("WORLD3D_CONTEXT_UNAVAILABLE","webgl2");this.canvas=r,this.#i=e,this.#G=typeof e.getContextAttributes=="function"&&e.getContextAttributes()?.antialias===!0,this.#n=new q(e),this.toneMapping=t.toneMapping??"aces",this.exposure=t.exposure??1,this.shadowsEnabled=t.shadows??!0;let i=A(()=>{let n=e.getParameter(e.MAX_TEXTURE_SIZE),s=e.getParameter(e.MAX_RENDERBUFFER_SIZE);this.#$=Math.min(t.shadowAtlasSize??2048,n),this.#ee=Math.min(Te.maxEdge,n,s??n)},"refreshLimits");i(),this.#t=new V(e,this),this.info.textureResidency=this.#t.residency.info,this.#K=n=>{n.preventDefault(),this.#k=!0,this.#t.reset(),this.#n.reset(!0),this.#d=new WeakSet,t.onContextLost?.()},this.#Q=()=>{i(),this.#t.reset(),this.#t=new V(e,this),this.info.textureResidency=this.#t.residency.info,this.#r?.dispose(!0),this.#r=void 0,this.#m=this.#v=void 0,this.#g.clear(),this.clearMaterialPrograms(),this.#x=this.#S=null,this.#T=null,this.#U=this.#C=void 0,this.#E=void 0,this.#N=!1,this.#b=this.#B=void 0,this.resetState(),this.#k=!1,t.onContextRestored?.()},r.addEventListener("webglcontextlost",this.#K),r.addEventListener("webglcontextrestored",this.#Q)}get isContextLost(){return this.#k||this.#i.isContextLost()}async preparePrograms(t,r={}){if(this.#R)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","program preparation");let e=[];for(let i of t){let{mesh:n,material:s,reflection:o}=i,a=o?.target??i.target;if(o&&i.target&&o.target!==i.target)throw new p("WORLD3D_INPUT_INVALID","reflection program target");let f,u;if(n===void 0){if(!("geometry"in i)||!(i.geometry instanceof K)||!(s instanceof k)||o!==void 0||i.receiveShadow!==void 0&&typeof i.receiveShadow!="boolean")throw new p("WORLD3D_INPUT_INVALID","plain program preparation input");f=i.geometry,u=i.receiveShadow??!0}else{if("geometry"in i)throw new p("WORLD3D_INPUT_INVALID","mixed program preparation input");f=n.geometry}if(f.isDisposed||s.isDisposed||a?.isDisposed)throw new p("WORLD3D_DISPOSED","program preparation input");let c=i.pass??"color";if(c!=="color"&&c!=="shadow"&&c!=="depth-prepass")throw new p("WORLD3D_INPUT_INVALID","program preparation pass");let l=this.shadowsEnabled&&(o?.shadows??!0);if(o&&n&&(c==="shadow"&&!l||!tt(n,o,c==="shadow")))continue;let v=!o&&this.postProcess.enabled,g=v&&c==="color"&&z(s),T=v?"none":J(Z(this.toneMapping,this.postProcess.enabled,o),a),D=!o&&(v&&!g?this.postProcess.msaa:!a&&this.#G&&!(this.presentationResize==="stable"&&this.#c)),E=c==="color"?re(i.fog===!0,T,i.environment===!0,g?!!a:v||!!a)|(i.receiveShadows&&(!o||l)?d.receiveShadow:0)|(i.softDepth?d.softDepth:0)|(i.transmission?d.transmission:0)|(D?d.alphaToCoverage:0):d.depthOnly,x=f.morphTargets,_=x.length?x.some(P=>P.normal)?2:1:0,M=this.meshProgramVariant(n,f,s,E,_,u);if(e.push(this.programRequest(s,M)),n&&r.includeAutoInstancing&&this.autoInstancing){n.updateWorldMatrix();let P=c==="shadow";Ae(n,s,P)&&(!P||l&&n.castShadow)&&(c==="color"||f.topology==="triangles")&&(c!=="depth-prepass"||s.depthWrite)&&e.push(this.programRequest(s,M|d.instancing))}}await this.#t.preparePrograms(e)}async prepareGeometries(t,r={}){let e=this.#i,i=this.#t,n=A(()=>{if(this.#R)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost||this.#t!==i)throw new p("WORLD3D_CONTEXT_LOST","geometry preparation")},"requireCurrent");if(n(),!Array.isArray(t)||!r||typeof r!="object")throw new p("WORLD3D_INPUT_INVALID","geometry preparation");if(t.length>16384)throw new p("WORLD3D_BUDGET","geometry preparation list");let{budgetMs:s=4,maxPerSlice:o=16,signal:a}=r;if(!Number.isFinite(s)||s<.25||s>16||!Number.isInteger(o)||o<1||o>64||a!==void 0&&(!a||typeof a!="object"||typeof a.aborted!="boolean"))throw new p("WORLD3D_INPUT_INVALID","geometry preparation options");let f=A(()=>{if(n(),a?.aborted)throw new p("WORLD3D_RESOURCE_FAILED","geometry preparation cancelled",a.reason)},"check");f();let u=new Set;for(let v of t){if(!(v instanceof K))throw new p("WORLD3D_INPUT_INVALID","geometry preparation input");if(v.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");u.add(v)}let c=[...u],l=0;for(;l<c.length;){await new Promise(R=>setTimeout(R,0)),f();let v=performance.now(),g=Math.min(c.length,l+o),T=e.getParameter(e.VERTEX_ARRAY_BINDING),D=e.getParameter(e.ARRAY_BUFFER_BINDING),E=c.slice(l,g).some(R=>R.morphTargets.length>0),x=e.TEXTURE0+m.morph,_,M=null,P=!1;try{E&&(_=e.getParameter(e.ACTIVE_TEXTURE),P=e.getParameter(e.UNPACK_FLIP_Y_WEBGL),e.activeTexture(x),M=e.getParameter(e.TEXTURE_BINDING_2D),e.activeTexture(_));do{f();let R=c[l];if(R.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");i.geometry(R),l++,f()}while(l<g&&performance.now()-v<s)}finally{!this.#R&&this.#t===i&&!this.isContextLost&&(e.bindVertexArray(T&&e.isVertexArray(T)?T:null),e.bindBuffer(e.ARRAY_BUFFER,D&&e.isBuffer(D)?D:null),_!==void 0&&(e.activeTexture(x),e.bindTexture(e.TEXTURE_2D,M&&e.isTexture(M)?M:null),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,P),e.activeTexture(_)))}}f();for(let v of c)if(v.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input")}get context(){return this.#i}get geometryMemory(){return this.#t.geometryMemory}get renderSize(){return this.#c??{width:this.canvas.width,height:this.canvas.height}}resizeOutput(t,r){let e=this.renderSize;return e.width===t&&e.height===r?!1:(this.presentationResize==="stable"&&this.#e?this.#c=Object.freeze({width:t,height:r}):(this.canvas.width!==t&&(this.canvas.width=t),this.canvas.height!==r&&(this.canvas.height=r)),!0)}setSize(t,r,e=1){let i=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(r*e));if(!Number.isFinite(i)||!Number.isFinite(n))throw new p("WORLD3D_INPUT_INVALID","size");this.resizeOutput(i,n)}resizeToDisplaySize(t=1){let r=this.canvas,e=r.clientWidth;if(typeof e!="number")return!1;let i=r.clientHeight,n=Math.min(t,this.#ee/Math.max(1,e,i)),s=Math.max(1,Math.floor(e*n)),o=Math.max(1,Math.floor(i*n));return this.resizeOutput(s,o)}get autoInstancing(){return this.#p.autoInstanceThreshold>1}set autoInstancing(t){this.#p.autoInstanceThreshold=t?8:0}get tiledLights(){return this.#p.tiledLights}set tiledLights(t){this.#p.tiledLights=!!t}#J=new Float32Array(O.width*O.rows*4);#T=null;bindTiledLights(t,r,e,i,n){let s=this.#i,o=Pe(this.#D,this.#J,this.#p.tiledPointLights,t.viewProjectionMatrix,r,e,!1,i,n);s.activeTexture(s.TEXTURE0+m.tiledLights),this.#T?s.bindTexture(s.TEXTURE_2D,this.#T):(this.#T=s.createTexture(),s.bindTexture(s.TEXTURE_2D,this.#T),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.texImage2D(s.TEXTURE_2D,0,s.RGBA32F,O.width,O.rows,0,s.RGBA,s.FLOAT,this.#J)),o>0&&s.texSubImage2D(s.TEXTURE_2D,0,0,0,O.width,O.rows,s.RGBA,s.FLOAT,this.#J),this.info.lightsTiled=o}measureFrame(t,r){if(this.#R)throw new p("WORLD3D_DISPOSED","renderer");return this.#n.capture(t,r?.gpuTiming===!0)}pollFrameTimings(){this.#n.poll()}render(t,r,e){if(!e&&this.presentationResize==="stable"&&this.#c){let{width:n,height:s}=this.#c;if(n!==this.canvas.width||s!==this.canvas.height){let o=this.#s??=new N(n,s,{name:"world3d.presentation"});return o.setSize(n,s),this.renderMeasuredView(t,r,o,"main")}this.#s?.dispose(),this.#s=void 0}let i=this.renderMeasuredView(t,r,e,e!==void 0&&this.#f===e?"reflection":e?"offscreen":"main");return!e&&i&&(this.#e=!0),i}renderReflection(t,r,e){let i=this.#f;this.#f=e;try{return this.recordReflection(e,this.render(t,r,e))}finally{this.#f=i}}renderReflectionPass(t,r,e){return this.recordReflection(e.target,this.renderMeasuredView(t,r,e.target,"reflection",e))}recordReflection(t,r){return r&&(this.#d.add(t),this.#n.recordReflection("rendered")),r}reuseReflection(t){return this.#R||this.isContextLost||!this.#d.has(t)?!1:(this.#n.recordReflection("reused"),!0)}renderMeasuredView(t,r,e,i,n){if(this.#R)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)return!1;e&&xe(e);let s=this.#n.beginView(),o=!n&&this.postProcess.enabled;if(s<0)return this.renderOutput(t,r,e,o,n);let a=performance.now(),f=this.#a,u=this.#o;this.#a=s,this.#o=i;try{return this.renderOutput(t,r,e,o,n)}finally{this.#a=f,this.#o=u,this.#n.endView(a)}}isPresentationTarget(t){return t!==void 0&&t===this.#s}renderOutput(t,r,e,i,n){let s=i?this.renderPost(t,r,e):this.renderView(t,r,e,"color",n);return s&&e&&this.isPresentationTarget(e)&&this.presentStableOutput(e),s}presentStableOutput(t){let r=this.#i,e=r.drawingBufferWidth,i=r.drawingBufferHeight,n=this.#t.target(t,!0).color,s=this.#t.program("presentation/encoded",()=>({vertex:I,fragment:nt})),o=this.#n.begin(this.#o,this.#a,"postprocess",e,i);try{r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,e,i),r.disable(r.DEPTH_TEST),r.disable(r.CULL_FACE),r.disable(r.BLEND),r.disable(r.SCISSOR_TEST),r.depthMask(!1),r.colorMask(!0,!0,!0,!0),r.useProgram(s.program),r.bindVertexArray(this.#S??=r.createVertexArray()),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,n),s.uniforms.uSource&&r.uniform1i(s.uniforms.uSource,0),r.drawArrays(r.TRIANGLES,0,3),r.bindVertexArray(null),this.info.drawCalls++,this.info.triangles++,this.info.programs=this.#t.counts.programs,this.#n.record(1,1)}finally{this.#n.end(o),this.resetState()}}renderView(t,r,e,i="color",n){let s=this.#t,o=s.drawing;s.drawing=e;try{return this.drawView(t,r,e,i,n)}finally{s.drawing=o}}drawView(t,r,e,i,n){if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let s=this.#i,o=this.#p,a=this.info,f=this.#u;this.#u=void 0;let u=this.#l=J(Z(this.toneMapping,this.postProcess.enabled,n),e),c=i!=="outline-mask"&&this.shadowsEnabled&&(n?.shadows??!0);ae(o,fe(this)),o.build(t,r,n,c),this.#t.residency.begin(o,!n&&(!e||this.isPresentationTarget(e)||e===this.#r?.scene)),a.frame=o.frame,a.drawCalls=a.triangles=0,a.visited=o.stats.visited,a.culled=o.stats.culled,a.lightsDropped=o.stats.lightsDropped,this.resetState(),this.bindFrameBlock(),this.renderShadows(r,c);let l=o.transparent.some(R=>R.material.softness>0),v=o.transparent.some(({material:R})=>R.transmission>0&&R.shading==="standard"&&!(f&&z(R))),g=l&&v&&e!==void 0&&e===this.#r?.scene&&!n&&!this.#v&&!this.viewport&&t.clippingPlanes.length===0&&o.opaque.every(st)&&this.ensureGrab(!1)&&this.ensureSceneDepth(e.width,e.height)?.texture;g&&s.clearDepth(1),this.#N=l&&!g&&this.renderSceneDepth(r,e);let T=this.viewport,D=e?.width??s.drawingBufferWidth,E=e?.height??s.drawingBufferHeight,x=T?Math.max(Math.round(T[2]*D),1):D,_=T?Math.max(Math.round(T[3]*E),1):E,M=this.#n.begin(this.#o,this.#a,i,D,E);try{if(e){let b=this.#t.target(e,this.isPresentationTarget(e));s.bindFramebuffer(s.FRAMEBUFFER,this.#v??b.framebuffer),s.viewport(0,0,e.width,e.height)}else s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,s.drawingBufferWidth,s.drawingBufferHeight);this.#P=e!==void 0&&!this.isPresentationTarget(e);let R=t.background;s.depthMask(!0),this.#w=!0;let S=this.#P?b=>b:pe;if(Array.isArray(R)?s.clearColor(S(R[0]),S(R[1]),S(R[2]),1):s.clearColor(0,0,0,(this.#P||this.#X)&&!R?0:1),s.clear(this.autoClear?s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT:s.DEPTH_BUFFER_BIT),T){let b=Math.round(T[0]*D),L=Math.round(T[1]*E);s.viewport(b,L,x,_),s.enable(s.SCISSOR_TEST),s.scissor(b,L,x,_)}let w=0;this.#re=t.environment,t.environment&&(w=this.#t.bindCube(m.environment,t.environment)),we(this.#D,t,r,o,this.#ie,{exposure:this.exposure,toneMapping:u,environmentMaxMip:w}),this.#D[$.clipInfo+2]=T?T[2]:1,this.#D[$.clipInfo+3]=T?T[3]:1,this.bindTiledLights(r,x,_,T?Math.round(T[0]*D):0,T?Math.round(T[1]*E):0),this.uploadFrameBlock();let F=re(!!t.fog,u,!!t.environment,this.#P)|((e?this.#v!==void 0:this.#G)?d.alphaToCoverage:0),U=A(b=>!f||!z(b.material)?!0:(f.push(b),!1),"drawn");f&&(this.#_={fog:!!t.fog,environment:t.environment});for(let b of o.opaque)U(b)&&this.draw(b,F);R instanceof _e&&this.drawSkybox(R,t.backgroundIntensity,r),this.#F=!1,v&&(this.#F=this.grabScene(e,n!==void 0,g||void 0),g&&(this.#N=this.#F));for(let b of o.transparent)U(b)&&this.draw(b,F);this.#F=!1,s.bindVertexArray(null),T&&s.disable(s.SCISSOR_TEST),e&&s.bindFramebuffer(s.FRAMEBUFFER,null)}finally{this.#M!==!1&&!s.isContextLost()&&s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),this.#M=!1,this.#n.end(M)}this.#t.prune(o.frame);let P=this.#t.counts;return a.programs=P.programs,a.geometries=P.geometries,a.textures=P.textures,a.shadowMaps=this.#O,!0}renderPost(t,r,e){let i=this.#i;if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let n=e?e.width:i.drawingBufferWidth,s=e?e.height:i.drawingBufferHeight,o=this.#r??=new j(i,this.#t);if(o.scene.setSize(Math.max(n,1),Math.max(s,1)),this.isContextLost)return!1;this.#t.target(o.scene);let a=this.postProcess.msaa?this.multisample(o.scene.width,o.scene.height,this.#t.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8):void 0;this.info.postSamples=a?.samples??1;let f;if(Le(this.postProcess)){o.mask.setSize(Math.max(n,1),Math.max(s,1));let T={layerMask:r.layerMask,override:t.overrideMaterial,background:t.background};r.layerMask=this.postProcess.outlineLayers,t.overrideMaterial=o.maskMaterial,t.background=[0,0,0];let D={...this.info};try{!this.isContextLost&&this.renderView(t,r,o.mask,"outline-mask")&&(f=this.#t.target(o.mask).color)}finally{r.layerMask=T.layerMask,t.overrideMaterial=T.override,t.background=T.background,Object.assign(this.info,D)}}let u=this.#h;u.length=0,this.#u=u,this.#v=a?.framebuffer;let c;try{c=this.renderView(t,r,o.scene)}finally{this.#u=void 0,this.#v=void 0}if(!c)return u.length=0,!1;a&&(i.bindFramebuffer(i.READ_FRAMEBUFFER,a.framebuffer),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,this.#t.target(o.scene).framebuffer),i.blitFramebuffer(0,0,a.width,a.height,0,0,a.width,a.height,i.COLOR_BUFFER_BIT|i.DEPTH_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.FRAMEBUFFER,null));let l=e?this.#t.target(e,this.isPresentationTarget(e)).framebuffer:null,v=this.#t.target(o.scene),g=this.#n.begin(this.#o,this.#a,"postprocess",n,s);try{let T=o.run(v.color,v.depthTexture,f,Ue(r),n,s,l,e!==void 0&&!this.isPresentationTarget(e),Fe(this.postProcess,a?.samples??1,this.#A),e?.format==="rgba16f"?"none":this.toneMapping,this.#S??=i.createVertexArray());this.info.drawCalls+=T,this.#n.record(T,T)}finally{this.#n.end(g)}this.resetState();try{u.length>0&&this.drawAfterPost(u,v.depthTexture,l,e,n,s)}finally{u.length=0,this.#_={fog:!1,environment:void 0}}return!0}drawAfterPost(t,r,e,i,n,s){let o=this.#i,a=this.#t,f=a.drawing,u=this.#n.begin(this.#o,this.#a,"color",n,s);a.drawing=i;try{o.bindFramebuffer(o.FRAMEBUFFER,e);let c=this.viewport,l=A(()=>{if(!c){o.viewport(0,0,n,s);return}let E=Math.round(c[0]*n),x=Math.round(c[1]*s),_=Math.max(Math.round(c[2]*n),1),M=Math.max(Math.round(c[3]*s),1);o.viewport(E,x,_,M),o.enable(o.SCISSOR_TEST),o.scissor(E,x,_,M)},"frame");if(l(),r){let E=a.program("post/scene-depth",()=>({vertex:I,fragment:rt}));o.useProgram(E.program),o.bindVertexArray(this.#S??=o.createVertexArray()),o.disable(o.BLEND),o.disable(o.CULL_FACE),o.enable(o.DEPTH_TEST),o.depthFunc(o.ALWAYS),o.depthMask(!0),o.colorMask(!1,!1,!1,!1),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,r),E.uniforms.uDepth&&o.uniform1i(E.uniforms.uDepth,0),o.drawArrays(o.TRIANGLES,0,3),o.bindTexture(o.TEXTURE_2D,null),o.bindVertexArray(null),this.resetState(),l()}let v=this.#O>0?this.#U:this.#C??this.#U;v&&(o.activeTexture(o.TEXTURE0+m.shadow),o.bindTexture(o.TEXTURE_2D,v.texture)),this.#N&&this.#E&&(o.activeTexture(o.TEXTURE0+m.sceneDepth),o.bindTexture(o.TEXTURE_2D,this.#E.texture)),this.#T&&(o.activeTexture(o.TEXTURE0+m.tiledLights),o.bindTexture(o.TEXTURE_2D,this.#T));let{fog:g,environment:T}=this.#_;T&&a.bindCube(m.environment,T),this.#P=i!==void 0&&!this.isPresentationTarget(i),this.#F=!1;let D=re(g,"none",T!==void 0,this.#P)|(e===null&&this.#G?d.alphaToCoverage:0);for(let E of t)this.draw(E,D);o.bindVertexArray(null),o.bindFramebuffer(o.FRAMEBUFFER,null)}finally{this.#M!==!1&&!o.isContextLost()&&o.disable(o.SAMPLE_ALPHA_TO_COVERAGE),this.#M=!1,a.drawing=f,this.#n.end(u),this.resetState()}}multisample(t,r,e){let i=this.#i,n=this.#g.get(e);if(n===void 0){n=1;try{let v=i.getInternalformatParameter(i.RENDERBUFFER,e,i.SAMPLES),g=i.getInternalformatParameter(i.RENDERBUFFER,i.DEPTH_COMPONENT24,i.SAMPLES);if(v&&g)for(let T of v)T>n&&T<=4&&g.includes(T)&&(n=T)}catch{n=1}this.#g.set(e,n)}if(n<2)return;let s=this.#m;if(s&&s.width===t&&s.height===r&&s.samples===n&&s.format===e)return s;this.releaseMultisample();let o=i.createFramebuffer(),a=i.createRenderbuffer(),f=i.createRenderbuffer(),u={framebuffer:o,color:a,depth:f,width:t,height:r,samples:n,format:e};if(!o||!a||!f){this.releaseMultisample(u);return}let c=i.getParameter(i.RENDERBUFFER_BINDING);i.bindRenderbuffer(i.RENDERBUFFER,a),i.renderbufferStorageMultisample(i.RENDERBUFFER,n,e,t,r),i.bindRenderbuffer(i.RENDERBUFFER,f),i.renderbufferStorageMultisample(i.RENDERBUFFER,n,i.DEPTH_COMPONENT24,t,r),i.bindRenderbuffer(i.RENDERBUFFER,c),i.bindFramebuffer(i.FRAMEBUFFER,o),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,a),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.RENDERBUFFER,f);let l=i.checkFramebufferStatus(i.FRAMEBUFFER)===i.FRAMEBUFFER_COMPLETE;if(i.bindFramebuffer(i.FRAMEBUFFER,null),!l){this.releaseMultisample(u),i.isContextLost()||this.#g.set(e,1);return}return this.#m=u}releaseMultisample(t=this.#m){if(t===this.#m&&(this.#m=void 0),!t||this.isContextLost)return;let r=this.#i;t.framebuffer&&r.deleteFramebuffer(t.framebuffer),t.color&&r.deleteRenderbuffer(t.color),t.depth&&r.deleteRenderbuffer(t.depth)}ensureGrab(t){let r=this.#i,e=t?this.#B:this.#b;if(!e){let i=r.createTexture(),n=r.createFramebuffer();if(!i||!n){i&&r.deleteTexture(i),n&&r.deleteFramebuffer(n),r.activeTexture(r.TEXTURE0);return}e={texture:i,framebuffer:n,width:0,height:0,format:0},t?this.#B=e:this.#b=e,r.activeTexture(r.TEXTURE0+m.sceneColor),r.bindTexture(r.TEXTURE_2D,i),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE)}return e}grabScene(t,r,e){let i=this.#i,n=t?this.#v??this.#t.target(t,this.isPresentationTarget(t)).framebuffer:null,s=t?t.width:i.drawingBufferWidth,o=t?t.height:i.drawingBufferHeight,a=this.isPresentationTarget(t)?i.RGBA8:t?t.format==="rgba16f"&&this.#t.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8:this.#X?i.RGBA8:i.RGB8,f=r&&s*o*(a===i.RGBA16F?8:4)<=1024*1024,u=this.ensureGrab(f);if(!u)return!1;if(i.activeTexture(i.TEXTURE0+m.sceneColor),i.bindTexture(i.TEXTURE_2D,u.texture),(u.width!==s||u.height!==o||u.format!==a)&&(a===i.RGBA16F?i.texImage2D(i.TEXTURE_2D,0,a,s,o,0,i.RGBA,i.HALF_FLOAT,null):a===i.RGB8?i.texImage2D(i.TEXTURE_2D,0,a,s,o,0,i.RGB,i.UNSIGNED_BYTE,null):i.texImage2D(i.TEXTURE_2D,0,a,s,o,0,i.RGBA,i.UNSIGNED_BYTE,null),u.width=s,u.height=o,u.format=a,i.bindFramebuffer(i.FRAMEBUFFER,u.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,u.texture,0)),t){i.bindFramebuffer(i.READ_FRAMEBUFFER,n),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,u.framebuffer),(u.depth??null)!==(e??null)&&(i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,e??null,0),u.depth=e??null);let c=i.COLOR_BUFFER_BIT|(e?i.DEPTH_BUFFER_BIT:0);i.blitFramebuffer(0,0,s,o,0,0,s,o,c,i.NEAREST),e&&(i.activeTexture(i.TEXTURE0+m.sceneDepth),i.bindTexture(i.TEXTURE_2D,e)),i.bindFramebuffer(i.FRAMEBUFFER,n)}else i.bindFramebuffer(i.FRAMEBUFFER,null),i.copyTexSubImage2D(i.TEXTURE_2D,0,0,0,0,0,s,o);return i.activeTexture(i.TEXTURE0),!0}#b;#B;#F=!1;#ae={};resetState(){let t=this.#i;this.#y=void 0,this.#Z=void 0,this.#L=void 0,this.#W="",this.#z="",this.#V=void 0,this.#w=void 0,this.#M=void 0,this.#Y=void 0,this.#H=!1,!this.#i.isContextLost()&&(t.frontFace(t.CCW),t.depthFunc(t.LEQUAL),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.colorMask(!0,!0,!0,!0))}bindFrameBlock(){let t=this.#i;this.#x||(this.#x=t.createBuffer(),t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferData(t.UNIFORM_BUFFER,this.#D.byteLength,t.DYNAMIC_DRAW)),t.bindBufferBase(t.UNIFORM_BUFFER,0,this.#x)}uploadFrameBlock(){let t=this.#i;t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferSubData(t.UNIFORM_BUFFER,0,this.#D)}#ie=new Map;createShadowAtlas(t){let r=this.#i,e=r.createTexture(),i=r.createFramebuffer();if(!e||!i)throw e&&r.deleteTexture(e),i&&r.deleteFramebuffer(i),new p("WORLD3D_CONTEXT_LOST","shadow atlas");return r.activeTexture(r.TEXTURE0+m.shadow),r.bindTexture(r.TEXTURE_2D,e),r.texStorage2D(r.TEXTURE_2D,1,r.DEPTH_COMPONENT24,t,t),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_COMPARE_MODE,r.COMPARE_REF_TO_TEXTURE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_COMPARE_FUNC,r.LEQUAL),r.bindFramebuffer(r.FRAMEBUFFER,i),r.framebufferTexture2D(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.TEXTURE_2D,e,0),r.drawBuffers([r.NONE]),r.readBuffer(r.NONE),r.clearDepth(1),r.depthMask(!0),r.clear(r.DEPTH_BUFFER_BIT),r.bindFramebuffer(r.FRAMEBUFFER,null),{texture:e,framebuffer:i,size:t}}renderShadows(t,r){let e=this.#i,i=r?this.#U??=this.createShadowAtlas(this.#$):this.#C??=this.createShadowAtlas(1);this.#O=0,e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,i.texture);let n=Me(this.#D,this.#p,i.size,r,!1,this.#ie,t);if(n.length===0)return;let s=this.#a<0?void 0:this.#n.begin(this.#o,this.#a,"shadow",i.size,i.size,n.map(o=>o.tile));try{e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,i.framebuffer),e.viewport(0,0,i.size,i.size),e.depthMask(!0),this.#w=!0,e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.SCISSOR_TEST),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1.5,4),e.colorMask(!1,!1,!1,!1);for(let o of n){e.viewport(o.x,o.y,o.tile,o.tile),e.scissor(o.x,o.y,o.tile,o.tile),this.#q=o.matrix;for(let a of o.casters)this.drawDepth(a)}e.colorMask(!0,!0,!0,!0),e.disable(e.SCISSOR_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,i.texture),this.#O=n.length,this.#L=void 0,this.#y=void 0}finally{this.#n.end(s)}}ensureSceneDepth(t,r){let e=this.#i,i=this.#E;if(!i||i.width!==t||i.height!==r){i&&(this.#b?.depth===i.texture&&(e.bindFramebuffer(e.DRAW_FRAMEBUFFER,this.#b.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,null,0),this.#b.depth=null),e.deleteTexture(i.texture),e.deleteFramebuffer(i.framebuffer),this.#E=void 0);let n=e.createTexture(),s=e.createFramebuffer();if(!n||!s){n&&e.deleteTexture(n),s&&e.deleteFramebuffer(s);return}e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,n),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,t,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,s),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,n,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),i=this.#E={texture:n,framebuffer:s,width:t,height:r}}return i}renderSceneDepth(t,r){let e=this.#i,i=r?r.width:e.drawingBufferWidth,n=r?r.height:e.drawingBufferHeight,s=this.viewport,o=s?Math.max(Math.round(s[2]*i),1):i,a=s?Math.max(Math.round(s[3]*n),1):n,f=this.#n.begin(this.#o,this.#a,"depth-prepass",i,n);try{let u=this.ensureSceneDepth(i,n);if(!u)return!1;e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,u.framebuffer),s?e.viewport(Math.round(s[0]*i),Math.round(s[1]*n),o,a):e.viewport(0,0,i,n),e.depthMask(!0),this.#w=!0,e.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),this.#q=t.viewProjectionMatrix;for(let c of this.#p.opaque)c.geometry.topology==="triangles"&&c.material.depthWrite&&!c.material.billboard&&!c.material.screenSpace&&this.draw(c,0,"scene");return e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,u.texture),this.#L=void 0,this.#y=void 0,!0}finally{this.#n.end(f)}}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(t){let r=t.geometry,e=this.depthItem,i=r.groups;if(r.topology==="triangles")if(e.mesh=t,e.geometry=r,Array.isArray(t.material)&&i.length>0)for(let n of i)e.material=t.materialAt(n.materialIndex),e.start=n.start,e.count=n.count,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow");else e.material=t.materialAt(0),e.start=0,e.count=r.drawCount,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow")}selectProgram(t,r){let e=this.#I.get(t.id);if(e)e.version!==t.version&&(e.version=t.version,e.variants.clear());else{let o=t.onDispose(()=>{this.#I.delete(t.id)});e={version:t.version,variants:new Map,unsubscribe:o},this.#I.set(t.id,e)}let i=e.variants.get(r);if(i)return i;let{key:n,sources:s}=this.programRequest(t,r);try{i=this.#t.program(n,s)}catch(o){if(!(o instanceof p&&o.code==="WORLD3D_SHADER_FAILED")||(r&d.depthOnly)===0||!Q(t.shader?.glsl))throw o;let a=this.programRequest(t,r,!1);i=this.#t.program(a.key,a.sources)}return e.variants.set(r,i),i}programRequest(t,r,e=!0){let i=(r&d.depthOnly)!==0,n=qe(t,r,i),s=i?e&&Q(t.shader?.glsl)?t.shader?.glsl:void 0:t.shader?.glsl,o=t.shader?.glslVertex,a=i||t.shading==="unlit"||t.shading==="matcap"?void 0:t.shader?.glslNormal;return s!==void 0&&n.push("CUSTOM_FRAGMENT"),o!==void 0&&n.push("CUSTOM_VERTEX"),a!==void 0&&n.push("CUSTOM_NORMAL"),{key:n.join(" ")+(s===void 0&&o===void 0&&a===void 0?"":"|"+t.shader.key),sources:A(()=>He(n,s,o,a),"sources")}}applyMaterial(t,r,e){this.#t.adaptiveMaps=le(r,this.#p),Ke(this.#i,t.uniforms,this.#t,this.#j,r,e)}applyState(t,r,e,i=!1){let n=this.#i;i!==this.#M&&(i?n.enable(n.SAMPLE_ALPHA_TO_COVERAGE):n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),this.#M=i);let s=r||t.side==="double"||t.billboard?"none":t.side;s!==this.#W&&(s==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(s==="back"?n.FRONT:n.BACK)),this.#W=s),e!==this.#H&&(n.frontFace(e?n.CW:n.CCW),this.#H=e);let o=r||t.depthTest,a=r||t.depthWrite;if(o!==this.#V&&(o?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),this.#V=o),a!==this.#w&&(n.depthMask(a),this.#w=a),r)return;let f=t.alphaMode==="blend"?t.blending:"off";f!==this.#z&&(f==="off"?n.disable(n.BLEND):(n.enable(n.BLEND),f==="additive"?n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ZERO,n.ONE):f==="multiply"?n.blendFuncSeparate(n.DST_COLOR,n.ZERO,n.ZERO,n.ONE):f==="premultiplied"?n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)),this.#z=f);let u=t.polygonOffset;u!==this.#Y&&(u?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(u[0],u[1])):n.disable(n.POLYGON_OFFSET_FILL),this.#Y=u)}meshProgramVariant(t,r,e,i,n,s=t?.receiveShadow??!0){let o=(i&d.depthOnly)!==0,a=t?.isInstanced===!0,f=t?.skeleton!==void 0&&r.getAttribute("joints")!==void 0&&r.getAttribute("weights")!==void 0;r.getAttribute("normal")&&(i|=d.normal);let u=t instanceof W&&t.skeleton===void 0;return r.getAttribute("tangent")&&!u&&(i|=d.tangent),r.getAttribute("uv1")&&!u&&(i|=d.uv1,!o&&e.occlusionMap?.channel===1&&(i|=d.occlusionSecond),!o&&e.emissiveMap?.channel===1&&(i|=d.emissiveSecond),!o&&e.lightMap?.channel===1&&(i|=d.lightSecond)),r.getAttribute("uv")&&(i|=d.uv,!o&&e.map?.source instanceof N&&(i|=d.mapFromTarget)),e.vertexColors&&r.getAttribute("color")&&!u&&(i|=d.color),f&&(i|=d.skin),n>0&&(i|=d.morph|(n===2?d.morphNormals:0)),a&&(i|=d.instancing|(t.instanceColors?d.instanceColor:0)),!f&&t instanceof W&&r.getAttribute("joints")!==void 0&&r.getAttribute("weights")!==void 0&&(i|=d.skinInstancing),a&&t instanceof Ee&&(i|=d.gpuParticles),r.topology==="points"&&(i|=d.points),o||(e.softness>0||(i&=~d.softDepth),s||(i&=~d.receiveShadow),e.transmission>0||(i&=~d.transmission),e.alphaMode!=="mask"&&(i&=~d.alphaToCoverage)),i}draw(t,r,e,i){let n=e!==void 0,s=e==="shadow",o=this.#i,{mesh:a,geometry:f,material:u}=t,c=this.#t,l=c.geometry(f),v=n?d.depthOnly:r|(this.#N?d.softDepth:0)|(this.#O>0?d.receiveShadow:0)|(this.#F?d.transmission:0),g=this.meshProgramVariant(a,f,u,v,l.morph?.attributes??0);if(i)g&=~d.instancing;else if(c.hasPendingPrograms&&a instanceof be&&u.shader===void 0&&c.canUsePreparedAlternative(this.programRequest(u,g).key,this.programRequest(u,g&~d.instancing).key)){for(let L=0;L<a.count;L++)this.draw(t,r,e,a.instanceMatrices.subarray(L*16,L*16+16));return}let T=(g&d.instancing)!==0,D=(g&d.skin)!==0,E=(g&d.skinInstancing)!==0?a:void 0,x=this.selectProgram(u,g),_=x.uniforms,M=this.#p.frame;x!==this.#L&&(o.useProgram(x.program),this.#L=x);let P=n&&u.alphaMode==="opaque"&&u.shader===void 0?this.#ae:u;(x!==this.#y||P!==this.#Z)&&(this.applyMaterial(x,u,n),this.#y=x,this.#Z=P),n&&_.uDepthViewProjection&&o.uniformMatrix4fv(_.uDepthViewProjection,!1,this.#q);let R=i??a.matrixWorld,S=R[0]*(R[5]*R[10]-R[6]*R[9])-R[4]*(R[1]*R[10]-R[2]*R[9])+R[8]*(R[1]*R[6]-R[2]*R[5]);if(this.applyState(u,s,S<0&&!D,(g&d.alphaToCoverage)!==0),D){let L=c.bones(a.skeleton,M);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,L),_.uBindMatrix&&o.uniformMatrix4fv(_.uBindMatrix,!1,a.bindMatrix),_.uModel&&o.uniformMatrix4fv(_.uModel,!1,it)}else{if(E){let L=c.animations(E.animations);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,L)}_.uModel&&o.uniformMatrix4fv(_.uModel,!1,R),_.uNormalMatrix&&(he(this.#j,R),o.uniformMatrix3fv(_.uNormalMatrix,!1,this.#j))}l.morph&&this.applyMorph(x,a,l),l.morph&&E&&_.uMorphCount&&o.uniform1i(_.uMorphCount,Math.min(B,E.animations.morphCount,f.morphTargets.length));let w=u.wireframe&&!s&&f.topology==="triangles"?c.wireframe(f):void 0;o.bindVertexArray(w?w.vao:T?c.instances(a,M):l.vao);let F=f.topology,U=w?o.LINES:F==="triangles"?o.TRIANGLES:F==="lines"?o.LINES:F==="line-strip"?o.LINE_STRIP:o.POINTS,b=T?H(a):1;if(!(b<=0)){if(w)T?o.drawElementsInstanced(U,w.count,w.type,0,b):o.drawElements(U,w.count,w.type,0);else if(l.indexed){let L=l.indexType===o.UNSIGNED_INT?4:l.indexType===o.UNSIGNED_SHORT?2:1;T?o.drawElementsInstanced(U,t.count,l.indexType,t.start*L,b):o.drawElements(U,t.count,l.indexType,t.start*L)}else T?o.drawArraysInstanced(U,t.start,t.count,b):o.drawArrays(U,t.start,t.count);this.#a>=0&&this.#n.record(1,U===o.TRIANGLES?Math.floor(t.count/3)*b:0),n||(this.info.drawCalls++,U===o.TRIANGLES&&(this.info.triangles+=t.count/3*b))}}applyMorph(t,r,e){let i=this.#i,n=t.uniforms,s=e.morph,o=r.morphWeights,a=this.#se,f=this.#oe,u=0;for(let c=0;c<o.length;c++){let l=o[c];if(l===0)continue;if(u<B){a[u]=c,f[u]=l,u++;continue}let v=0;for(let g=1;g<u;g++)Math.abs(f[g])<Math.abs(f[v])&&(v=g);Math.abs(l)>Math.abs(f[v])&&(a[v]=c,f[v]=l)}i.activeTexture(i.TEXTURE0+m.morph),i.bindTexture(i.TEXTURE_2D,s.texture),n.uMorphLayout&&i.uniform3i(n.uMorphLayout,s.vertexCount,s.width,s.attributes),n.uMorphCount&&i.uniform1i(n.uMorphCount,u),n.uMorphIndices&&i.uniform1iv(n.uMorphIndices,a),n.uMorphWeights&&i.uniform1fv(n.uMorphWeights,f)}drawSkybox(t,r,e){let i=this.#i,n=this.#t.program("skybox",()=>Ye),s=n.uniforms;if(i.useProgram(n.program),this.#L=n,this.#y=void 0,this.#t.bindCube(m.environment,t),!de(this.#te,e.viewProjectionMatrix))return;s.uInverseViewProjection&&i.uniformMatrix4fv(s.uInverseViewProjection,!1,this.#te),s.uOutput&&i.uniform4f(s.uOutput,r,this.#P?1:0,this.exposure,this.#l==="aces"?2:this.#l==="reinhard"?1:0),i.disable(i.CULL_FACE),this.#W="none",i.disable(i.BLEND),this.#z="off",i.enable(i.DEPTH_TEST),this.#V=!0,i.depthMask(!1),this.#w=!1,i.bindVertexArray(this.#S??=i.createVertexArray()),i.drawArrays(i.TRIANGLES,0,3),this.#a>=0&&this.#n.record(1,1),this.info.drawCalls++;let o=this.#re;o&&o!==t&&this.#t.bindCube(m.environment,o)}#re;#P=!1;#y;#Z;assertReadbackAvailable(){if(this.#R)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","readback")}readFramebuffer(t,r,e,i,n){let s=this.#i,o=new Uint8Array(i*n*4),a=s.getParameter(s.READ_FRAMEBUFFER_BINDING);s.bindFramebuffer(s.READ_FRAMEBUFFER,t);try{s.readPixels(r,e,i,n,s.RGBA,s.UNSIGNED_BYTE,o)}finally{s.bindFramebuffer(s.READ_FRAMEBUFFER,a)}return o}readPixels(t=0,r=0,e=this.#i.drawingBufferWidth,i=this.#i.drawingBufferHeight){return this.assertReadbackAvailable(),this.readFramebuffer(null,t,r,e,i)}async readRenderTargetPixels(t){this.assertReadbackAvailable();let r=t.width,e=t.height;if(t.format==="rgba16f")throw new p("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");let i=this.readFramebuffer(this.#t.target(t).framebuffer,0,0,r,e),n=new Uint8Array(i.length);for(let s=0;s<e;s++)n.set(i.subarray((e-1-s)*r*4,(e-s)*r*4),s*r*4);return n}clearMaterialPrograms(){for(let t of this.#I.values())t.unsubscribe();this.#I.clear()}supportsCompressedFormat(t,r){let e=this.#t;return r!==void 0?e.compressedFormat(t,r==="srgb")!==void 0:e.compressedFormat(t,!1)!==void 0&&e.compressedFormat(t,!0)!==void 0}dispose(){if(this.#R)return;this.#R=!0,this.#n.reset(this.isContextLost);let t=this.#i;if(this.canvas.removeEventListener("webglcontextlost",this.#K),this.canvas.removeEventListener("webglcontextrestored",this.#Q),this.#p.clear(),this.#s?.dispose(),this.#s=void 0,this.clearMaterialPrograms(),this.isContextLost){this.#r?.dispose(!0),this.#r=void 0,this.#m=void 0,this.#t.reset();return}this.#r?.dispose(),this.#r=void 0,this.#t.dispose(),this.#x&&t.deleteBuffer(this.#x),this.#T&&t.deleteTexture(this.#T),this.#T=null,this.#S&&t.deleteVertexArray(this.#S);for(let r of[this.#U,this.#C])r&&(t.deleteTexture(r.texture),t.deleteFramebuffer(r.framebuffer));this.#U=this.#C=void 0;for(let r of[this.#b,this.#B])r&&(t.deleteTexture(r.texture),t.deleteFramebuffer(r.framebuffer));this.#b=this.#B=void 0,this.#E&&(t.deleteTexture(this.#E.texture),t.deleteFramebuffer(this.#E.framebuffer),this.#E=void 0),this.releaseMultisample()}};function qt(h){return new se(h)}A(qt,"createWebGL2Renderer3D");export{se as a,qt as b};
