// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{$ as X,A as ue,Aa as xe,Ba as be,Ca as O,D as Y,Da as Ae,Ea as we,Fa as Se,H as W,Ia as J,Ja as De,Ka as Me,La as Z,Ma as y,Na as Pe,Oa as Ue,Pa as Le,Qa as Fe,Ra as ye,Sa as Ie,X as ce,Za as Ce,a as p,aa as de,da as he,e as re,f as ne,fa as z,g as se,ga as pe,h as oe,ha as me,i as ae,ia as Ee,ja as N,qa as Te,r as fe,ra as ge,s as le,sa as ve,ta as _e,ua as j,va as q,wa as K,xa as V,ya as Re,za as Q}from"./chunk-AYPOBQFR.mjs";import{a as S}from"./chunk-2PKRZAXY.mjs";var k=class{static{S(this,"PostChainWebGL23D")}scene=new N(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new N(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let t=new W("unlit",{side:"double"});return t.fog=!1,t.toneMapped=!1,t})();#e;#u;#s=[];#n;#i;#o;#f=null;#d=new Float32Array(8);#a;#l=!1;#c;#h;constructor(t,i){this.#e=t,this.#u=i}surface(t,i,e,r){let n=this.#e;if(t&&t.width===i&&t.height===e)return t;let o=t?.texture??n.createTexture(),s=t?.framebuffer??n.createFramebuffer();if(!o||!s)throw new p("WORLD3D_CONTEXT_LOST","post surface");return n.bindTexture(n.TEXTURE_2D,o),r?n.texImage2D(n.TEXTURE_2D,0,n.RGBA16F,i,e,0,n.RGBA,n.HALF_FLOAT,null):n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,i,e,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.bindFramebuffer(n.FRAMEBUFFER,s),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,o,0),{texture:o,framebuffer:s,width:i,height:e}}pass(t,i,e,r,n,o,s){let a=this.#e,l=t.uniforms;a.useProgram(t.program),a.bindFramebuffer(a.FRAMEBUFFER,e),a.viewport(0,0,r,n),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,i),l.uSource&&a.uniform1i(l.uSource,0),l.uBloom&&a.uniform1i(l.uBloom,1),l.uA&&a.uniform4f(l.uA,o[0],o[1],o[2],o[3]),l.uB&&a.uniform4f(l.uB,s[0],s[1],s[2],s[3]),l.uDepth&&a.uniform1i(l.uDepth,2),l.uAo&&a.uniform1i(l.uAo,3),l.uMask&&a.uniform1i(l.uMask,4);let u=this.#h;l.uOutline&&a.uniform4f(l.uOutline,u?u.outlineColor[0]:0,u?u.outlineColor[1]:0,u?u.outlineColor[2]:0,u?u.outlineThickness:0);let c=this.#a;l.uInverseProjection&&c&&a.uniformMatrix4fv(l.uInverseProjection,!1,c.inverseProjection),l.uFlags&&a.uniform4f(l.uFlags,0,this.#l?1:0,1/r,1/n);let f=l["uPostCustom[0]"]??l.uPostCustom;f&&this.#c&&a.uniform4fv(f,this.#c),a.drawArrays(a.TRIANGLES,0,3)}run(t,i,e,r,n,o,s,a,l,u,c){let f=this.#e,E=this.#u;f.bindVertexArray(c),f.disable(f.DEPTH_TEST),f.disable(f.CULL_FACE),f.disable(f.BLEND),f.disable(f.SCISSOR_TEST),f.depthMask(!1),f.colorMask(!0,!0,!0,!0);let g=0;this.#a=r,this.#l=!1,this.#c=void 0,this.#h=e?l:void 0;let w=l.ssao&&i!==void 0&&l.ssaoIntensity>0?this.#i=this.surface(this.#i,n,o,!1):void 0;if(f.activeTexture(f.TEXTURE2),f.bindTexture(f.TEXTURE_2D,i??null),f.activeTexture(f.TEXTURE0),w){let R=E.program("post/ssao",()=>({vertex:y,fragment:Pe}));this.pass(R,t,w.framebuffer,n,o,[Math.max(l.ssaoRadius,.001),l.ssaoIntensity,l.ssaoBias,0],[0,0,0,0]),g++}if(l.dof&&i!==void 0&&l.dofRadius>0){let R=this.#o=this.surface(this.#o,n,o,this.#u.floatTargets),C=E.program("post/dof",()=>({vertex:y,fragment:Fe}));this.pass(C,t,R.framebuffer,n,o,[l.dofFocus,Math.max(l.dofRange,.001),l.dofRadius,0],[0,0,0,0]),t=R.texture,g++}let T=Me(l,n,o);if(T>0){let R=E.program("post/down",()=>({vertex:y,fragment:Ue})),C=E.program("post/up",()=>({vertex:y,fragment:Le})),x=n,U=o,L=t;for(let P=0;P<T;P++){let D=x,F=U;x=Math.max(x>>1,1),U=Math.max(U>>1,1);let ie=this.#s[P]=this.surface(this.#s[P],x,U,this.#u.floatTargets);this.pass(R,L,ie.framebuffer,x,U,[1/D,1/F,l.bloomThreshold,Math.min(Math.max(l.bloomKnee,0),1)],[P===0?1:0,0,0,0]),L=ie.texture,g++}f.enable(f.BLEND),f.blendFunc(f.ONE,f.ONE);for(let P=T-1;P>0;P--){let D=this.#s[P],F=this.#s[P-1];this.pass(C,D.texture,F.framebuffer,F.width,F.height,[1/D.width,1/D.height,0,0],[0,0,0,0]),g++}f.disable(f.BLEND)}this.#f||(this.#f=f.createTexture(),f.activeTexture(f.TEXTURE0),f.bindTexture(f.TEXTURE_2D,this.#f),f.texImage2D(f.TEXTURE_2D,0,f.RGBA8,1,1,0,f.RGBA,f.UNSIGNED_BYTE,new Uint8Array(4)));let A=l.fxaa?this.#n=this.surface(this.#n,n,o,!1):void 0;f.activeTexture(f.TEXTURE1),f.bindTexture(f.TEXTURE_2D,T>0?this.#s[0].texture:this.#f),f.activeTexture(f.TEXTURE4),f.bindTexture(f.TEXTURE_2D,e??this.#f),f.activeTexture(f.TEXTURE3),f.bindTexture(f.TEXTURE_2D,w?w.texture:this.#f),this.#l=w!==void 0;let _=i!==void 0&&l.custom?.glsl!==void 0?l.custom:void 0;this.#c=_?.uniforms;let M=E.program("post/composite"+(_?"|"+_.key:""),()=>({vertex:y,fragment:ye(_?.glsl)})),b=this.#d;if(A){Z(b,l,T,u,!0),this.pass(M,t,A.framebuffer,n,o,[b[0],b[1],b[2],b[3]],[b[4],b[5],b[6],b[7]]);let R=E.program("post/fxaa",()=>({vertex:y,fragment:Ie}));this.pass(R,A.texture,s,n,o,[1/n,1/o,a?1:0,0],[0,0,0,0]),g+=2}else Z(b,l,T,u,!a),this.pass(M,t,s,n,o,[b[0],b[1],b[2],b[3]],[b[4],b[5],b[6],b[7]]),g++;return f.activeTexture(f.TEXTURE4),f.bindTexture(f.TEXTURE_2D,null),f.activeTexture(f.TEXTURE3),f.bindTexture(f.TEXTURE_2D,null),f.activeTexture(f.TEXTURE2),f.bindTexture(f.TEXTURE_2D,null),f.activeTexture(f.TEXTURE1),f.bindTexture(f.TEXTURE_2D,null),f.activeTexture(f.TEXTURE0),f.bindTexture(f.TEXTURE_2D,null),f.bindFramebuffer(f.FRAMEBUFFER,null),f.bindVertexArray(null),f.depthMask(!0),g}dispose(t=!1){let i=this.#e;if(!t){for(let e of[...this.#s,...this.#n?[this.#n]:[],...this.#i?[this.#i]:[],...this.#o?[this.#o]:[]])i.deleteTexture(e.texture),i.deleteFramebuffer(e.framebuffer);this.#f&&i.deleteTexture(this.#f)}this.#s.length=0,this.#n=void 0,this.#i=void 0,this.#o=void 0,this.#f=null,this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var ze=64,H=class{static{S(this,"WebGL2FrameMetrics3D")}gl;#e;#u;#s;#n=[];constructor(t){this.gl=t}capture(t,i){if(this.#e)throw new p("WORLD3D_INPUT_INVALID","nested frame measurement");(i||this.#n.length>0)&&this.poll();let e={passes:[],gpu:i,cpuSubmissionMs:0,viewIndex:0,reflections:{rendered:0,reused:0}};this.#e=e;try{let r=t();if(r&&typeof r.then=="function")throw Promise.resolve(r).catch(()=>{}),new p("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");let n=Object.freeze(e.passes),o=0,s=0;for(let a of n)o+=a.drawCalls,s+=a.triangles;return Object.freeze({drawCalls:o,triangles:s,cpuSubmissionMs:e.cpuSubmissionMs,passes:n,reflections:Object.freeze(e.reflections)})}finally{this.#e=void 0}}recordReflection(t){this.#e&&this.#e.reflections[t]++}beginView(){return this.#e?this.#e.viewIndex++:-1}endView(t){this.#e&&(this.#e.cpuSubmissionMs+=performance.now()-t)}begin(t,i,e,r,n,o){let s=this.#e;if(!s)return;let a=Object.freeze({status:"disabled"}),l={view:t,viewIndex:i,kind:e,width:r,height:n,...o?{shadowMapSizes:Object.freeze(o)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return a}},u=s.gpu?this.startQuery(c=>{a=Object.freeze(c)}):void 0;return this.#u=l,{pass:l,started:performance.now(),...u?{timer:u}:{}}}end(t){if(!t)return;let{pass:i,timer:e}=t;if(i.cpuSubmissionMs=performance.now()-t.started,this.#u=void 0,this.#e?.passes.push(Object.freeze(i)),!!e){if(this.gl.isContextLost()){e.setResult({status:"context-lost"});return}this.gl.endQuery(this.#s.TIME_ELAPSED_EXT),this.#n.push(e)}}record(t,i){let e=this.#u;e&&(e.drawCalls+=t,e.triangles+=i)}startQuery(t){let i=this.gl;if(i.isContextLost()){t({status:"context-lost"});return}if(this.#s===void 0){let n=i.getExtension("EXT_disjoint_timer_query_webgl2"),o=n&&i.getQuery(n.TIME_ELAPSED_EXT,n.QUERY_COUNTER_BITS_EXT);this.#s=typeof o=="number"&&o>0?n:null}let e=this.#s;if(!e){t({status:"unsupported"});return}if(this.#n.length>=ze||i.getQuery(e.TIME_ELAPSED_EXT,i.CURRENT_QUERY)){t({status:"unavailable"});return}let r=i.createQuery();if(!r){t({status:"unavailable"});return}return this.#n.length||i.getParameter(e.GPU_DISJOINT_EXT),i.beginQuery(e.TIME_ELAPSED_EXT,r),t({status:"pending"}),{query:r,setResult:t}}poll(){if(!this.#n.length)return;let t=this.gl,i=this.#s;if(t.isContextLost()){this.reset(!0);return}let e=0;for(;e<this.#n.length&&t.getQueryParameter(this.#n[e].query,t.QUERY_RESULT_AVAILABLE);)e++;if(t.getParameter(i.GPU_DISJOINT_EXT)){this.settlePending("disjoint",!0);return}for(let r=0;r<e;r++){let{query:n,setResult:o}=this.#n[r],s=t.getQueryParameter(n,t.QUERY_RESULT);t.deleteQuery(n),o(typeof s=="number"&&Number.isFinite(s)&&s>=0?{status:"ready",milliseconds:s/1e6}:{status:"unavailable"})}e>0&&this.#n.splice(0,e)}reset(t){this.settlePending(t?"context-lost":"unavailable",!t),this.#s=void 0}settlePending(t,i){for(let{query:e,setResult:r}of this.#n)i&&this.gl.deleteQuery(e),r({status:t});this.#n.length=0}};var I=Object.freeze({position:0,normal:1,uv:2,tangent:3,color:4,joints:5,weights:6,uv1:7,instanceMatrix:8,instanceColor:12,instanceAnimation:13,instanceAnimation2:14,instanceLook:15}),m=Object.freeze({map:0,normalMap:1,metallicRoughnessMap:2,occlusionMap:3,emissiveMap:4,environment:5,shadow:6,bones:7,morph:8,lightMap:9,sceneColor:10,reflectionMap:11,sceneDepth:12,tiledLights:13}),B=8,Ne=`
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
`,Ve=`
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
${Ne}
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
    normalMatrix = normalMatrix * mat3(aInstanceMatrix);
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
`,ke=`
${Ne}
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
`;function Oe(h,t="",i="",e=""){let r=`#version 300 es
precision highp float;
precision highp int;
`+h.map(n=>"#define "+n+`
`).join("");return{vertex:r+Ve.replace("/*CUSTOM_VERTEX*/",()=>i),fragment:r+ke.replace("/*CUSTOM_FRAGMENT*/",()=>t).replace("/*CUSTOM_NORMAL*/",()=>e)}}S(Oe,"buildMaterialShader3D");var Be=Object.freeze({vertex:`#version 300 es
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
`});var Xe=["position","normal","uv","tangent","color","joints","weights","uv1"],$=600,G=class{static{S(this,"GpuResources3D")}#e;#u;residency;#s=new Map;#n=new Map;#i;#o=new Map;#f=new Map;#d=new Map;#a=new Map;#l=new Map;#c=new Map;#h=new Map;#_;#m;#b;#g;#R=1;constructor(t,i){this.#e=t,this.#u=i,this.residency=new Ce(i,(e,r)=>this.prepareChain(e,r),e=>this.releaseTexture(e)),this.#_=t.getExtension("EXT_texture_filter_anisotropic"),this.#m=this.#_?t.getParameter(34047):1,this.#b=t.getParameter(t.MAX_TEXTURE_SIZE),this.#g=t.getExtension("EXT_color_buffer_float")!==null||t.getExtension("EXT_color_buffer_half_float")!==null}get floatTargets(){return this.#g}get counts(){return{programs:this.#s.size,geometries:this.#o.size,textures:this.#l.size}}get hasPendingPrograms(){return this.#n.size>0}canUsePreparedAlternative(t,i){return this.#n.has(t)&&this.#s.has(i)}program(t,i){let e=this.#s.get(t);return e||this.finishProgram(this.startProgram(t,i),!1)}async preparePrograms(t){let i=this.#e;if(this.requireProgramContext(),!t.some(({key:o})=>!this.#s.has(o)))return;let e=i.getExtension("KHR_parallel_shader_compile")?.COMPLETION_STATUS_KHR,r=new Set,n;try{for(let{key:o,sources:s}of t)this.#s.has(o)||r.add(this.startProgram(o,s))}catch(o){n={error:o}}for(;r.size;){this.requireProgramContext();for(let o of r)if(!(!o.result&&e!==void 0&&!i.getProgramParameter(o.program,e))){try{this.finishProgram(o,!0)}catch(s){n??={error:s}}r.delete(o)}r.size&&await new Promise(o=>setTimeout(o,0))}if(n)throw n.error}requireProgramContext(){if(this.#i==="disposed")throw new p("WORLD3D_DISPOSED","renderer");if(this.#i==="lost"||this.#e.isContextLost())throw new p("WORLD3D_CONTEXT_LOST","program preparation")}startProgram(t,i){this.requireProgramContext();let e=this.#n.get(t);if(e)return e;let r=this.#e,{vertex:n,fragment:o}=i(),s=[],a=null;try{for(let[u,c]of[[r.VERTEX_SHADER,n],[r.FRAGMENT_SHADER,o]]){let f=r.createShader(u);if(!f)throw new p("WORLD3D_CONTEXT_LOST","createShader");s.push(f),r.shaderSource(f,c),r.compileShader(f)}if(a=r.createProgram(),!a)throw new p("WORLD3D_CONTEXT_LOST","createProgram");for(let u of s)r.attachShader(a,u);r.linkProgram(a);let l={key:t,program:a,shaders:s};return this.#n.set(t,l),l}catch(l){if(!r.isContextLost()){for(let u of s)r.deleteShader(u);a&&r.deleteProgram(a)}throw l}}finishProgram(t,i){this.requireProgramContext();let e=t.result;if(e){if("error"in e)throw e.error;return e.value}let r=this.#e,{key:n,program:o,shaders:s}=t;try{let a=r.getProgramParameter(o,r.LINK_STATUS);if(this.requireProgramContext(),!a){let u=[...s.map(c=>r.getShaderInfoLog(c)),r.getProgramInfoLog(o)].filter(Boolean).join(`
`);throw new p("WORLD3D_SHADER_FAILED",n+`
`+u)}let l=this.initializeProgram(o,i);return this.requireProgramContext(),t.result={value:l},this.#s.set(n,l),l}catch(a){throw t.result={error:a},r.isContextLost()||r.deleteProgram(o),a}finally{if(this.#n.delete(n),!r.isContextLost())for(let a of s)r.deleteShader(a)}}initializeProgram(t,i){let e=this.#e,r={},n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let l=0;l<n;l++){let u=e.getActiveUniform(t,l);if(!u)continue;let c=u.name.replace(/\[0\]$/,""),f=e.getUniformLocation(t,u.name);f&&(r[c]=f)}let o=e.getUniformBlockIndex(t,"Frame");o!==e.INVALID_INDEX&&e.uniformBlockBinding(t,o,0);let s={uMap:m.map,uNormalMap:m.normalMap,uMetallicRoughnessMap:m.metallicRoughnessMap,uOcclusionMap:m.occlusionMap,uEmissiveMap:m.emissiveMap,uLightMap:m.lightMap,uReflectionMap:m.reflectionMap,uSceneDepth:m.sceneDepth,uTiledLights:m.tiledLights,uSplatWeights:m.lightMap,uSplat0:m.map,uSplat1:m.emissiveMap,uSplat2:m.occlusionMap,uSplat3:m.metallicRoughnessMap,uEnvironment:m.environment,uShadowMap:m.shadow,uBoneTexture:m.bones,uMorphTexture:m.morph,uSceneColor:m.sceneColor},a=i?e.getParameter(e.CURRENT_PROGRAM):void 0;e.useProgram(t);try{for(let l in s)r[l]&&e.uniform1i(r[l],s[l])}finally{a!==void 0&&a!==t&&!e.isContextLost()&&e.useProgram(a)}return{id:this.#R++,program:t,uniforms:r}}get geometryMemory(){let t=0,i=0,e=0,r=0,n=0;for(let o of this.#f.values())o.byteLength<0||(t++,i+=o.byteLength,n+=(o.references-1)*o.byteLength);for(let o of this.#o.values()){for(let s of o.buffers.values())!s.dynamic||s.byteLength<0||(t++,i+=s.byteLength);o.index&&o.index.byteLength>=0&&(e++,r+=o.index.byteLength),o.wire&&(e++,r+=o.wire.byteLength)}return Object.freeze({vertexBuffers:t,vertexBytes:i,indexBuffers:e,indexBytes:r,sharedVertexBytes:n,totalBytes:i+r})}releaseVertex(t){--t.references===0&&(t.dynamic||this.#f.delete(t.source),this.#e.deleteBuffer(t.buffer))}vertexBuffer(t,i){let e=t.dynamic;if(i?.source===t&&i.dynamic===e)return i;let r=e?void 0:this.#f.get(t);return r?r.references++:i?.references===1&&i.dynamic===e?(e||this.#f.delete(i.source),i.source=t,i.version=-1,r=i):r={buffer:this.buffer(),source:t,version:-1,byteLength:-1,dynamic:e,references:1},i&&i!==r&&this.releaseVertex(i),e||this.#f.set(t,r),r}upload(t,i,e){if(i.source===e&&i.version===e.version)return;let r=this.#e,n=e.data;r.bindBuffer(t,i.buffer),i.byteLength===n.byteLength?r.bufferSubData(t,0,n):r.bufferData(t,n,e.dynamic?r.DYNAMIC_DRAW:r.STATIC_DRAW),i.byteLength=n.byteLength,i.source=e,i.version=e.version}glType(t){let i=this.#e;return t instanceof Float32Array?i.FLOAT:t instanceof Uint16Array?i.UNSIGNED_SHORT:t instanceof Uint32Array?i.UNSIGNED_INT:t instanceof Uint8Array?i.UNSIGNED_BYTE:t instanceof Int16Array?i.SHORT:i.BYTE}buffer(){let t=this.#e.createBuffer();if(!t)throw new p("WORLD3D_CONTEXT_LOST","createBuffer");return t}bindAttributes(t,i){let e=this.#e;for(let r of Xe){let n=I[r],o=t.getAttribute(r),s=i.buffers.get(r);if(!o||!s){e.disableVertexAttribArray(n);continue}e.bindBuffer(e.ARRAY_BUFFER,s.buffer),e.enableVertexAttribArray(n),r==="joints"?e.vertexAttribIPointer(n,o.itemSize,this.glType(o.data),0,0):e.vertexAttribPointer(n,o.itemSize,this.glType(o.data),o.normalized,0,0)}e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,i.index?i.index.buffer:null)}geometry(t){let i=this.#e,e=this.#o.get(t);if(e&&!e.bindingsDirty&&e.version===t.version&&e.layoutVersion===t.layoutVersion){let s=!1;for(let[l,u]of e.buffers){let c=t.getAttribute(l);if(c!==u.source||c.version!==u.version||c.dynamic!==u.dynamic){s=!0;break}}let a=t.index;if(!s&&(!e.index||e.index.source===a&&e.index.version===a?.version))return e}if(!e){let s=i.createVertexArray();if(!s)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");let a={vao:s,buffers:new Map,bindingsDirty:!0,index:void 0,wire:void 0,layoutVersion:-1,version:-1,indexType:i.UNSIGNED_SHORT,indexed:!1,morph:void 0,unsubscribe:t.onDispose(()=>this.releaseGeometry(t))};this.#o.set(t,e=a)}let r=e.layoutVersion!==t.layoutVersion,n=!1;i.bindVertexArray(null);for(let s of Xe){let a=t.getAttribute(s),l=e.buffers.get(s);if(!a){if(l){if(!n){let c=i.createVertexArray();if(!c)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");i.deleteVertexArray(e.vao),e.vao=c,n=!0}this.releaseVertex(l),e.buffers.delete(s)}continue}let u=this.vertexBuffer(a,l);u!==l&&(e.buffers.set(s,u),e.bindingsDirty=!0),this.upload(i.ARRAY_BUFFER,u,a)}let o=t.index;return o?(e.index??={buffer:this.buffer(),source:void 0,version:-1,byteLength:-1},i.bindVertexArray(e.vao),this.upload(i.ELEMENT_ARRAY_BUFFER,e.index,o),e.indexType=this.glType(o.data)):e.index&&(i.deleteBuffer(e.index.buffer),e.index=void 0),e.indexed=o!==void 0,(r||e.bindingsDirty)&&(i.bindVertexArray(e.vao),this.bindAttributes(t,e),r&&this.buildMorph(t,e),this.releaseWire(e),this.releaseInstanceArrays(e),e.bindingsDirty=!1),i.bindVertexArray(null),e.layoutVersion=t.layoutVersion,e.version=t.version,e}buildMorph(t,i){let e=this.#e,r=t.morphTargets;if(i.morph&&(e.deleteTexture(i.morph.texture),i.morph=void 0),r.length===0)return;let n=t.vertexCount,o=r.some(f=>f.normal)?2:1,s=r.length*o*n,a=Math.min(this.#b,Math.max(1,Math.ceil(Math.sqrt(s)))),l=Math.ceil(s/a);if(l>this.#b)throw new p("WORLD3D_BUDGET","morph target data");let u=new Float32Array(a*l*4);r.forEach((f,E)=>{[f.position,f.normal].slice(0,o).forEach((g,v)=>{if(!g)return;let w=(E*o+v)*n*4;for(let T=0;T<n;T++)u[w+T*4]=g[T*3],u[w+T*4+1]=g[T*3+1],u[w+T*4+2]=g[T*3+2]})});let c=this.dataTexture(a,l,u);i.morph={texture:c,width:a,attributes:o,vertexCount:n}}dataTexture(t,i,e){let r=this.#e,n=r.createTexture();if(!n)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return r.activeTexture(r.TEXTURE0+m.morph),r.bindTexture(r.TEXTURE_2D,n),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA32F,t,i,0,r.RGBA,r.FLOAT,e),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),n}wireframe(t){let i=this.#o.get(t);if(i.wire&&i.wire.version===t.version)return i.wire;let e=this.#e,r=t.index?.data,n=Math.floor(t.drawCount/3),o=t.vertexCount>65535?new Uint32Array(n*6):new Uint16Array(n*6);for(let u=0;u<n;u++){let c=r?r[u*3]:u*3,f=r?r[u*3+1]:u*3+1,E=r?r[u*3+2]:u*3+2;o.set([c,f,f,E,E,c],u*6)}this.releaseWire(i);let s=this.buffer(),a=e.createVertexArray();if(!a)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");e.bindVertexArray(a),this.bindAttributes(t,i),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,s),e.bufferData(e.ELEMENT_ARRAY_BUFFER,o,e.STATIC_DRAW),e.bindVertexArray(null);let l={vao:a,buffer:s,source:void 0,version:t.version,byteLength:o.byteLength,count:o.length,type:this.glType(o)};return i.wire=l,l}releaseWire(t){t.wire&&(this.#e.deleteBuffer(t.wire.buffer),this.#e.deleteVertexArray(t.wire.vao),t.wire=void 0)}releaseGeometry(t){let i=this.#o.get(t),e=this.#e;if(i){this.#o.delete(t),this.releaseInstanceArrays(i);for(let r of i.buffers.values())this.releaseVertex(r);i.index&&e.deleteBuffer(i.index.buffer),this.releaseWire(i),i.morph&&e.deleteTexture(i.morph.texture),e.deleteVertexArray(i.vao)}}releaseInstanceArrays(t){if(t.instances){for(let i of t.instances)i.vao&&this.#e.deleteVertexArray(i.vao),i.vao=void 0,i.owner=void 0;t.instances.clear()}}instanceBuffer(){return{buffer:this.buffer(),source:void 0,version:-1,byteLength:-1,uploadedCount:0}}uploadInstances(t,i,e,r,n){if(t.source===i&&t.version===n&&r<=t.uploadedCount)return;let o=this.#e;o.bindBuffer(o.ARRAY_BUFFER,t.buffer),t.byteLength!==i.byteLength?(o.bufferData(o.ARRAY_BUFFER,i,o.DYNAMIC_DRAW),t.byteLength=i.byteLength,t.uploadedCount=i.length/e):(r>0&&o.bufferSubData(o.ARRAY_BUFFER,0,i,0,r*e),t.uploadedCount=r),t.source=i,t.version=n}instances(t,i){let e=this.#e,r=t.geometry;this.geometry(r);let n=this.#o.get(r),o=n.instances??=new Set,s=this.#d.get(t);s||(s={vao:void 0,owner:void 0,matrices:this.instanceBuffer(),colors:void 0,lastFrame:i},this.#d.set(t,s)),s.lastFrame=i;let a=t instanceof X?t:void 0,l=a?.drawMatrices??t.instanceMatrices,u=a?a.drawColors:t.instanceColors,c=a?.drawCount??t.count,f=a?.drawAnimation,E=s.owner!==o||!!u!=!!s.colors?.source||f!==void 0&&!s.animation,g=a?void 0:ce(t),v=g?.matrices??t.instanceVersion,w=g?.colors??t.instanceVersion;if(this.uploadInstances(s.matrices,l,16,c,v),u?(s.colors??=this.instanceBuffer(),this.uploadInstances(s.colors,u,t.instanceColorSize,c,w)):s.colors&&(s.colors.source=void 0),f&&(s.animation??=this.instanceBuffer(),this.uploadInstances(s.animation,f,12,c,t.instanceVersion)),!s.vao||s.owner!==o){let T=e.createVertexArray();if(!T)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");s.vao&&e.deleteVertexArray(s.vao),s.owner?.delete(s),s.vao=T,s.owner=o,o.add(s)}if(E){e.bindVertexArray(s.vao),this.bindAttributes(r,n),e.bindBuffer(e.ARRAY_BUFFER,s.matrices.buffer);for(let T=0;T<4;T++){let A=I.instanceMatrix+T;e.enableVertexAttribArray(A),e.vertexAttribPointer(A,4,e.FLOAT,!1,64,T*16),e.vertexAttribDivisor(A,1)}if(s.colors?.source?(e.bindBuffer(e.ARRAY_BUFFER,s.colors.buffer),e.enableVertexAttribArray(I.instanceColor),e.vertexAttribPointer(I.instanceColor,t.instanceColorSize,e.FLOAT,!1,0,0),e.vertexAttribDivisor(I.instanceColor,1)):s.colors&&e.disableVertexAttribArray(I.instanceColor),s.animation){e.bindBuffer(e.ARRAY_BUFFER,s.animation.buffer);for(let T=0;T<3;T++)e.enableVertexAttribArray(I.instanceAnimation+T),e.vertexAttribPointer(I.instanceAnimation+T,4,e.FLOAT,!1,48,T*16),e.vertexAttribDivisor(I.instanceAnimation+T,1)}e.bindVertexArray(null)}return s.vao}bones(t,i){let e=this.#e,r=t.bones.length,n=this.#c.get(t);return(!n||n.count!==r)&&(n&&e.deleteTexture(n.texture),this.#c.set(t,n={texture:this.dataTexture(4,Math.max(r,1),null),version:-1,count:r,lastFrame:i})),n.lastFrame=i,n.version!==t.version&&r>0&&(e.activeTexture(e.TEXTURE0+m.bones),e.bindTexture(e.TEXTURE_2D,n.texture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,4,r,e.RGBA,e.FLOAT,t.boneMatrices),n.version=t.version),n.texture}animations(t){let i=this.#a.get(t);if(!i){let r=Math.max(1,Math.ceil(t.data.length/4/2048)),n=t.data;n.length!==2048*r*4&&(n=new Float32Array(2048*r*4),n.set(t.data)),i=this.dataTexture(2048,r,n),this.#a.set(t,i);let o=this.#e,s=i;t.onDispose(()=>{this.#a.get(t)===s&&(o.deleteTexture(s),this.#a.delete(t))})}return i}applySampler(t,i){let e=this.#e,r=S(o=>o==="clamp"?e.CLAMP_TO_EDGE:o==="mirror"?e.MIRRORED_REPEAT:e.REPEAT,"wrap");e.texParameteri(t,e.TEXTURE_WRAP_S,r(i.wrapS)),e.texParameteri(t,e.TEXTURE_WRAP_T,r(i.wrapT)),e.texParameteri(t,e.TEXTURE_MAG_FILTER,i.magFilter==="nearest"?e.NEAREST:e.LINEAR);let n=i.mipmaps?i.minFilter==="nearest"?e.NEAREST_MIPMAP_LINEAR:e.LINEAR_MIPMAP_LINEAR:i.minFilter==="nearest"?e.NEAREST:e.LINEAR;e.texParameteri(t,e.TEXTURE_MIN_FILTER,n),this.#_&&i.anisotropy>1&&e.texParameterf(t,this.#_.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(i.anisotropy,this.#m))}image(t,i,e){let r=this.#e;if(pe(i))return r.texImage2D(t,0,e,i.width,i.height,0,r.RGBA,r.UNSIGNED_BYTE,i.data),[i.width,i.height];r.texImage2D(t,0,e,r.RGBA,r.UNSIGNED_BYTE,i);let n=i;return[n.videoWidth??n.naturalWidth??n.width??1,n.videoHeight??n.naturalHeight??n.height??1]}releaseTexture(t){let i=this.#l.get(t);i&&(this.#l.delete(t),i.unsubscribe(),t instanceof me&&this.residency.release(t,i),this.#e.deleteTexture(i.texture))}prepareChain(t,i){let e=this.#e,r=this.#l.get(t),n=e.createTexture();if(!n)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture replacement");try{if(e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,n),this.compressedImage(i,t.colorSpace==="srgb"),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,i.levels.length-1),this.applySampler(e.TEXTURE_2D,t),e.getError()!==e.NO_ERROR)throw new p("WORLD3D_RESOURCE_FAILED","compressed texture upload");let o=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);if(!o)throw new p("WORLD3D_RESOURCE_FAILED","texture upload fence");return{poll(){let s=e.clientWaitSync(o,0,0);return s===e.TIMEOUT_EXPIRED?"pending":(s===e.ALREADY_SIGNALED||s===e.CONDITION_SATISFIED)&&!e.isContextLost()?"ready":"failed"},finish(s){e.deleteSync(o);let a=r.texture;s&&(r.texture=n,r.minLod=0),e.deleteTexture(s?a:n)}}}catch(o){throw e.deleteTexture(n),o}}textureEntry(t){let i=this.#l.get(t);if(!i){let e=this.#e.createTexture();if(!e)throw new p("WORLD3D_CONTEXT_LOST","createTexture");let r={texture:e,version:-1,maxMip:0,minLod:0,bytes:0,firstMip:0,revision:0,width:1,height:1,unsubscribe:t.onDispose(()=>this.releaseTexture(t))};this.#l.set(t,i=r)}return i}drawing;#r;clearTexture(){if(this.#r)return this.#r;let t=this.#e,i=t.createTexture();if(!i)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),this.#r=i}adaptiveMaps=!1;bindTexture(t,i){let e=this.#e;if(i.source instanceof N){let o=i.source===this.drawing?void 0:this.target(i.source).color;e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,o??this.clearTexture());return}let r=this.textureEntry(i);e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,r.texture),r.version!==i.version&&this.uploadTexture(i,r);let n=this.adaptiveMaps&&oe(i)?Math.max(0,ae(this.#u,r.width,r.height,r.maxMip)-r.firstMip):0;r.minLod!==n&&(e.texParameterf(e.TEXTURE_2D,e.TEXTURE_MIN_LOD,n||-1e3),r.minLod=n)}uploadTexture(t,i){let e=this.#e;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,t.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),z(t.source)?(this.compressedImage(t.source,t.colorSpace==="srgb"),i.width=t.source.width,i.height=t.source.height,i.maxMip=t.source.levels.length-1,e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,i.maxMip)):(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,1e3),[i.width,i.height]=this.image(e.TEXTURE_2D,t.source,t.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8),i.maxMip=t.mipmaps?Math.floor(Math.log2(Math.max(i.width,i.height))):0,t.mipmaps&&e.generateMipmap(e.TEXTURE_2D)),this.applySampler(e.TEXTURE_2D,t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),i.version=t.version,this.residency.register(t,i,i.width,i.height,i.maxMip+1)}compressedFormat(t,i){let e=this.#e,n={bc1:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33777,35917],bc3:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33779,35919],bc7:[["EXT_texture_compression_bptc"],36492,36493],"etc2-rgb8":[["WEBGL_compressed_texture_etc"],37492,37493],"etc2-rgba8":[["WEBGL_compressed_texture_etc"],37496,37497],"astc-4x4":[["WEBGL_compressed_texture_astc"],37808,37840]}[t];if(!n)return;let o=n[0].length===2?[n[0][i?1:0]]:n[0];for(let s of o)if(!e.getExtension(s))return;return i?n[2]:n[1]}compressedImage(t,i,e=this.#e.TEXTURE_2D){let r=this.#e,n=this.compressedFormat(t.format,i);if(n===void 0)throw new p("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let o=t.width,s=t.height;t.levels.forEach((a,l)=>{r.compressedTexImage2D(e,l,n,o,s,0,a),o=Math.max(1,o>>1),s=Math.max(1,s>>1)})}bindCube(t,i){let e=this.#e,r=this.textureEntry(i);if(e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_CUBE_MAP,r.texture),r.version===i.version)return r.maxMip;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);let n=i.faces[0];if(z(n)){let s=i.faces.filter(z);if(s.length!==6||s.some(a=>a.format!==n.format||a.width!==n.width||a.height!==n.width||a.levels.length!==n.levels.length))throw new p("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");return s.forEach((a,l)=>this.compressedImage(a,i.colorSpace==="srgb",e.TEXTURE_CUBE_MAP_POSITIVE_X+l)),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.levels.length-1),this.applySampler(e.TEXTURE_CUBE_MAP,i),r.maxMip=n.levels.length-1,r.version=i.version,r.maxMip}let o=1;return i.faces.forEach((s,a)=>{o=Math.max(...this.image(e.TEXTURE_CUBE_MAP_POSITIVE_X+a,s,i.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8))}),i.mipmaps&&e.generateMipmap(e.TEXTURE_CUBE_MAP),this.applySampler(e.TEXTURE_CUBE_MAP,i),r.maxMip=i.mipmaps?Math.floor(Math.log2(o)):0,r.version=i.version,r.maxMip}target(t,i=!1){let e=this.#e;if(t.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let r=this.#h.get(t);if(r&&r.version===t.version)return r;if(t.width>this.#b||t.height>this.#b)throw new p("WORLD3D_BUDGET","render target size");let n=!r;if(!r){let c=e.createFramebuffer(),f=e.createTexture();if(!c||!f)throw c&&e.deleteFramebuffer(c),f&&e.deleteTexture(f),new p("WORLD3D_CONTEXT_LOST","createFramebuffer");r={framebuffer:c,color:f,depth:void 0,depthTexture:void 0,version:-1,unsubscribe:t.onDispose(()=>this.releaseTarget(t))},this.#h.set(t,r)}let o=e.getParameter(e.DRAW_FRAMEBUFFER_BINDING),s=e.getParameter(e.TEXTURE_BINDING_2D),a=e.getParameter(e.RENDERBUFFER_BINDING),l=r.color,u=S(c=>{e.bindTexture(e.TEXTURE_2D,l),c?e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,t.width,t.height,0,e.RGBA,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,i?e.RGBA8:e.SRGB8_ALPHA8,t.width,t.height,0,e.RGBA,e.UNSIGNED_BYTE,null)},"storeColor");try{let c=t.format==="rgba16f"&&this.#g;if(u(c),this.applySampler(e.TEXTURE_2D,t.texture),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,r.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r.color,0),t.depthTexture){if(r.depthTexture??=e.createTexture()??void 0,!r.depthTexture)throw new p("WORLD3D_CONTEXT_LOST","createTexture");e.bindTexture(e.TEXTURE_2D,r.depthTexture),e.texImage2D(e.TEXTURE_2D,0,e.DEPTH_COMPONENT24,t.width,t.height,0,e.DEPTH_COMPONENT,e.UNSIGNED_INT,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,r.depthTexture,0)}else if(t.depth){if(r.depth??=e.createRenderbuffer()??void 0,!r.depth)throw new p("WORLD3D_CONTEXT_LOST","createRenderbuffer");e.bindRenderbuffer(e.RENDERBUFFER,r.depth),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,t.width,t.height),e.framebufferRenderbuffer(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,r.depth)}let f=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(!f&&c&&!e.isContextLost()&&(this.#g=!1,u(!1),f=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE),!f&&!e.isContextLost())throw new p("WORLD3D_RESOURCE_FAILED","render target is incomplete");return r.version=t.version,r}catch(c){throw n&&(r.unsubscribe(),this.releaseTarget(t)),c}finally{e.bindFramebuffer(e.DRAW_FRAMEBUFFER,o),e.bindTexture(e.TEXTURE_2D,s),e.bindRenderbuffer(e.RENDERBUFFER,a)}}releaseTarget(t){let i=this.#h.get(t),e=this.#e;i&&(this.#h.delete(t),e.deleteFramebuffer(i.framebuffer),e.deleteTexture(i.color),i.depth&&e.deleteRenderbuffer(i.depth),i.depthTexture&&e.deleteTexture(i.depthTexture))}prune(t){if(t%$!==0)return;let i=this.#e;for(let[e,r]of this.#d)t-r.lastFrame<$||(i.deleteBuffer(r.matrices.buffer),r.colors&&i.deleteBuffer(r.colors.buffer),r.animation&&i.deleteBuffer(r.animation.buffer),r.vao&&i.deleteVertexArray(r.vao),r.owner?.delete(r),this.#d.delete(e));for(let[e,r]of this.#c)t-r.lastFrame<$||(i.deleteTexture(r.texture),this.#c.delete(e))}reset(){this.#i="lost",this.residency.clear(!0),this.#n.clear(),this.#r=void 0,this.drawing=void 0;for(let t of this.#o.values())t.unsubscribe();for(let t of this.#l.values())t.unsubscribe();for(let t of this.#h.values())t.unsubscribe();this.#s.clear(),this.#o.clear(),this.#f.clear(),this.#d.clear(),this.#l.clear(),this.#c.clear(),this.#h.clear(),this.#a.clear()}dispose(){let t=this.#e;this.#i="disposed",this.residency.clear(!1);for(let{program:i,shaders:e}of this.#n.values()){for(let r of e)t.deleteShader(r);t.deleteProgram(i)}this.#n.clear();for(let i of[...this.#o.keys()])this.#o.get(i).unsubscribe(),this.releaseGeometry(i);for(let i of this.#l.values())i.unsubscribe(),t.deleteTexture(i.texture);for(let i of this.#d.values())t.deleteBuffer(i.matrices.buffer),i.colors&&t.deleteBuffer(i.colors.buffer),i.animation&&t.deleteBuffer(i.animation.buffer),i.vao&&t.deleteVertexArray(i.vao);for(let i of this.#a.values())t.deleteTexture(i);this.#a.clear();for(let i of this.#c.values())t.deleteTexture(i.texture);for(let i of[...this.#h.keys()])this.#h.get(i).unsubscribe(),this.releaseTarget(i);for(let i of this.#s.values())t.deleteProgram(i.program);this.#r&&t.deleteTexture(this.#r),this.#r=void 0,this.drawing=void 0,this.#s.clear(),this.#l.clear(),this.#d.clear(),this.#c.clear()}};var d=Object.freeze({normal:1,tangent:2,uv:4,color:8,skin:16,morph:32,morphNormals:64,instancing:128,instanceColor:256,receiveShadow:512,fog:1024,toneMapped:2048,environment:4096,points:8192,depthOnly:16384,linearOutput:32768,mapFromTarget:65536,uv1:131072,occlusionSecond:262144,emissiveSecond:524288,lightSecond:1048576,transmission:2097152,skinInstancing:4194304,gpuParticles:8388608,softDepth:16777216,alphaToCoverage:33554432}),He=new Float32Array([1,0,0,0,1,0,0,0,1]);function Ge(h,t,i){let e=S(o=>(t&o)!==0,"has"),r=e(d.uv),n=[];if(i?n.push("DEPTH_ONLY"):n.push(h.shading==="unlit"?"SHADING_UNLIT":h.shading==="lambert"?"SHADING_LAMBERT":h.shading==="phong"?"SHADING_PHONG":h.shading==="toon"?"SHADING_TOON":h.shading==="matcap"?"SHADING_MATCAP":"SHADING_STANDARD"),e(d.normal)&&n.push("USE_NORMAL"),e(d.skin)&&n.push("USE_SKINNING"),e(d.morph)&&n.push("USE_MORPH"),e(d.morphNormals)&&(!i||h.shader?.glslVertex!==void 0)&&n.push("USE_MORPH_NORMALS"),e(d.instancing)&&n.push("USE_INSTANCING"),e(d.skinInstancing)&&n.push("USE_SKIN_INSTANCING"),e(d.gpuParticles)&&!i&&n.push("GPU_PARTICLES"),e(d.softDepth)&&n.push("USE_SOFT_DEPTH"),e(d.points)&&n.push("POINTS"),h.screenSpace?n.push("SCREEN_SPACE"):h.billboard&&n.push("BILLBOARD"),r&&h.map&&(n.push("USE_MAP"),e(d.mapFromTarget)&&n.push("MAP_FROM_TARGET")),r&&h.splat&&!i&&n.push("USE_SPLAT"),h.alphaMode==="mask"&&(n.push("ALPHA_MASK"),!i&&e(d.alphaToCoverage)&&n.push("ALPHA_TO_COVERAGE")),h.alphaMode==="blend"&&(n.push("ALPHA_BLEND"),!i&&h.blending==="premultiplied"&&n.push("PREMULTIPLIED_ALPHA")),e(d.color)&&n.push("USE_VERTEX_COLOR"),!i){let o=h.shading!=="unlit"&&h.shading!=="matcap";e(d.instanceColor)&&n.push("USE_INSTANCE_COLOR"),o&&r&&h.normalMap&&(n.push("USE_NORMAL_MAP"),e(d.tangent)&&n.push("USE_TANGENT")),o&&r&&h.metallicRoughnessMap&&h.shading==="standard"&&n.push("USE_MR_MAP");let s=e(d.occlusionSecond),a=e(d.emissiveSecond);o&&(r||s)&&h.occlusionMap&&(n.push("USE_AO_MAP"),s&&n.push("AO_UV1")),(r||a)&&h.emissiveMap&&h.shading!=="matcap"&&(n.push("USE_EMISSIVE_MAP"),a&&n.push("EMISSIVE_UV1")),o&&h.lightMap&&(r||e(d.lightSecond))&&(n.push("USE_LIGHT_MAP"),e(d.lightSecond)&&n.push("LIGHT_UV1")),h.flatShading&&n.push("FLAT_SHADED"),h.side==="double"&&n.push("DOUBLE_SIDED"),o&&e(d.receiveShadow)&&n.push("RECEIVE_SHADOW"),o&&e(d.environment)&&n.push("USE_ENVIRONMENT"),e(d.fog)&&h.fog&&n.push("USE_FOG"),e(d.toneMapped)&&h.toneMapped&&n.push("TONE_MAPPED"),e(d.linearOutput)&&n.push("LINEAR_OUTPUT"),e(d.transmission)&&h.shading==="standard"&&n.push("USE_TRANSMISSION"),h.reflectionMap&&h.shading==="standard"&&n.push("USE_REFLECTION_MAP")}return n}S(Ge,"buildMaterialDefinesWebGL23D");function We(h,t,i,e,r,n){t.uColor&&h.uniform4f(t.uColor,r.color[0],r.color[1],r.color[2],r.opacity),t.uAlphaCutoff&&h.uniform1f(t.uAlphaCutoff,r.alphaCutoff);let o=t["uCustom[0]"]??t.uCustom;if(o&&r.shader&&h.uniform4fv(o,r.shader.uniforms),t.uMap&&r.map&&i.bindTexture(m.map,r.map),t.uUvTransform){let l=r.map;if(l?.hasTransform){let u=Math.cos(l.rotation),c=Math.sin(l.rotation),f=e;f[0]=u*l.repeat[0],f[1]=c*l.repeat[0],f[2]=0,f[3]=-c*l.repeat[1],f[4]=u*l.repeat[1],f[5]=0,f[6]=l.offset[0],f[7]=l.offset[1],f[8]=1,h.uniformMatrix3fv(t.uUvTransform,!1,f)}else h.uniformMatrix3fv(t.uUvTransform,!1,He)}if(t.uSprite&&h.uniform4f(t.uSprite,r.rotation,r.sizeAttenuation?1:0,0,0),t.uPointSize&&h.uniform2f(t.uPointSize,r.pointSize,r.sizeAttenuation?1:0),n)return;let s=r.emissiveIntensity;t.uEmissive&&h.uniform3f(t.uEmissive,r.emissive[0]*s,r.emissive[1]*s,r.emissive[2]*s),t.uClearcoat&&h.uniform2f(t.uClearcoat,r.clearcoat,r.clearcoatRoughness),t.uSurface&&h.uniform4f(t.uSurface,r.metallic,r.roughness,r.normalScale,r.occlusionStrength),t.uSpecular&&h.uniform4f(t.uSpecular,r.specular[0],r.specular[1],r.specular[2],r.shading==="toon"?r.toonSteps:r.shininess),t.uEnvironmentScale&&h.uniform1f(t.uEnvironmentScale,r.environmentIntensity),t.uNormalMap&&r.normalMap&&i.bindTexture(m.normalMap,r.normalMap),t.uMetallicRoughnessMap&&r.metallicRoughnessMap&&i.bindTexture(m.metallicRoughnessMap,r.metallicRoughnessMap),t.uOcclusionMap&&r.occlusionMap&&i.bindTexture(m.occlusionMap,r.occlusionMap),t.uEmissiveMap&&r.emissiveMap&&i.bindTexture(m.emissiveMap,r.emissiveMap),t.uLightMap&&r.lightMap&&i.bindTexture(m.lightMap,r.lightMap),t.uReflectionMap&&r.reflectionMap&&i.bindTexture(m.reflectionMap,r.reflectionMap);let a=r.splat;if(t.uSplatRepeat&&a){let l=S(u=>a.layers[u]??a.layers[0],"layer");i.bindTexture(m.map,l(0)),i.bindTexture(m.emissiveMap,l(1)),i.bindTexture(m.occlusionMap,l(2)),i.bindTexture(m.metallicRoughnessMap,l(3)),i.bindTexture(m.lightMap,a.weights),h.uniform4f(t.uSplatRepeat,a.repeat[0]??1,a.repeat[1]??1,a.repeat[2]??1,a.repeat[3]??1)}t.uSoftness&&h.uniform1f(t.uSoftness,r.softness),t.uReflection&&h.uniform2f(t.uReflection,r.reflectionStrength,r.reflectionDistortion),t.uSheen&&h.uniform4f(t.uSheen,r.sheenColor[0]*r.sheen,r.sheenColor[1]*r.sheen,r.sheenColor[2]*r.sheen,r.sheenRoughness),t.uExtra&&h.uniform2f(t.uExtra,r.lightMapIntensity,r.transmission),t.uRefraction&&h.uniform4f(t.uRefraction,r.ior,r.thickness,Number.isFinite(r.attenuationDistance)?r.attenuationDistance:0,0),t.uAttenuation&&h.uniform3f(t.uAttenuation,r.attenuationColor[0],r.attenuationColor[1],r.attenuationColor[2])}S(We,"applyMaterialWebGL23D");function Ye(h,t,i){if(!i&&(h.layers&t.layerMask)===0)return!1;for(let e=h;e;e=e.parent)if(t.hidden.includes(e))return!1;return!0}S(Ye,"includesReflectionMesh");var je=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function ee(h,t,i,e){return(h?d.fog:0)|(t!=="none"?d.toneMapped:0)|(i?d.environment:0)|(e?d.linearOutput:0)}S(ee,"colorProgramFlags");var qe=`#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
out vec4 outColor;
void main() {
    gl_FragDepth = texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r;
    outColor = vec4(0.0);
}`,Ke=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
out vec4 outColor;
void main() {
    outColor = texture(uSource, vUv);
}`,te=class{static{S(this,"WebGL2Renderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=J();viewport;autoClear=!0;presentationResize;#e=!1;#u;#s;#n;#i;#o="main";#f;#d=new WeakSet;#a=-1;#l="none";#c;#h=[];#_={fog:!1,environment:void 0};info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#m;#b=J();#g=new Map;#R;#r;#O;#B;#re;#p=new _e;#A=new Float32Array(Re);#y=new Map;#t;#x=null;#w=null;#U;#I;#E;#X=!1;#Z;#$;#C=0;#k=!1;#v=!1;#L;#G="";#W="";#z;#S;#D;#H=!1;#Y;#ee=new Float32Array(16);#V=new Float32Array(9);#j=new Float32Array(16);#ne=new Int32Array(B);#se=new Float32Array(B);#q;#K;constructor(t){let i=t?.canvas;if(!i||typeof i.getContext!="function")throw new p("WORLD3D_INPUT_INVALID","canvas");if(t.presentationResize!==void 0&&t.presentationResize!=="direct"&&t.presentationResize!=="stable")throw new p("WORLD3D_INPUT_INVALID","presentation resize");this.presentationResize=t.presentationResize??"direct",this.#re=t,this.#O=t.alpha??!1;let e=i.getContext("webgl2",{alpha:this.#O,antialias:t.antialias??!0,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:t.powerPreference??"high-performance",preserveDrawingBuffer:t.preserveDrawingBuffer??!1});if(!e)throw new p("WORLD3D_CONTEXT_UNAVAILABLE","webgl2");this.canvas=i,this.#r=e,this.#B=typeof e.getContextAttributes=="function"&&e.getContextAttributes()?.antialias===!0,this.#i=new H(e),this.toneMapping=t.toneMapping??"aces",this.exposure=t.exposure??1,this.shadowsEnabled=t.shadows??!0;let r=S(()=>{let n=e.getParameter(e.MAX_TEXTURE_SIZE),o=e.getParameter(e.MAX_RENDERBUFFER_SIZE);this.#Z=Math.min(t.shadowAtlasSize??2048,n),this.#$=Math.min(he.maxEdge,n,o??n)},"refreshLimits");r(),this.#t=new G(e,this),this.info.textureResidency=this.#t.residency.info,this.#q=n=>{n.preventDefault(),this.#k=!0,this.#t.reset(),this.#i.reset(!0),this.#d=new WeakSet,t.onContextLost?.()},this.#K=()=>{r(),this.#t.reset(),this.#t=new G(e,this),this.info.textureResidency=this.#t.residency.info,this.#n?.dispose(!0),this.#n=void 0,this.#m=this.#R=void 0,this.#g.clear(),this.clearMaterialPrograms(),this.#x=this.#w=null,this.#T=null,this.#U=this.#I=void 0,this.#E=void 0,this.#X=!1,this.#M=void 0,this.resetState(),this.#k=!1,t.onContextRestored?.()},i.addEventListener("webglcontextlost",this.#q),i.addEventListener("webglcontextrestored",this.#K)}get isContextLost(){return this.#k||this.#r.isContextLost()}async preparePrograms(t,i={}){if(this.#v)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","program preparation");let e=[];for(let r of t){let{mesh:n,material:o,reflection:s}=r,a=s?.target??r.target;if(s&&r.target&&s.target!==r.target)throw new p("WORLD3D_INPUT_INVALID","reflection program target");let l,u;if(n===void 0){if(!("geometry"in r)||!(r.geometry instanceof Y)||!(o instanceof W)||s!==void 0||r.receiveShadow!==void 0&&typeof r.receiveShadow!="boolean")throw new p("WORLD3D_INPUT_INVALID","plain program preparation input");l=r.geometry,u=r.receiveShadow??!0}else{if("geometry"in r)throw new p("WORLD3D_INPUT_INVALID","mixed program preparation input");l=n.geometry}if(l.isDisposed||o.isDisposed||a?.isDisposed)throw new p("WORLD3D_DISPOSED","program preparation input");let c=r.pass??"color";if(c!=="color"&&c!=="shadow"&&c!=="depth-prepass")throw new p("WORLD3D_INPUT_INVALID","program preparation pass");let f=this.shadowsEnabled&&(s?.shadows??!0);if(s&&n&&(c==="shadow"&&!f||!Ye(n,s,c==="shadow")))continue;let E=!s&&this.postProcess.enabled,g=E&&c==="color"&&V(o),v=E?"none":q(K(this.toneMapping,this.postProcess.enabled,s),a),w=!s&&(E&&!g?this.postProcess.msaa:!a&&this.#B&&!(this.presentationResize==="stable"&&this.#u)),T=c==="color"?ee(r.fog===!0,v,r.environment===!0,g?!!a:E||!!a)|(r.receiveShadows&&(!s||f)?d.receiveShadow:0)|(r.softDepth?d.softDepth:0)|(r.transmission?d.transmission:0)|(w?d.alphaToCoverage:0):d.depthOnly,A=l.morphTargets,_=A.length?A.some(b=>b.normal)?2:1:0,M=this.meshProgramVariant(n,l,o,T,_,u);if(e.push(this.programRequest(o,M)),n&&i.includeAutoInstancing&&this.autoInstancing){n.updateWorldMatrix();let b=c==="shadow";ve(n,o,b)&&(!b||f&&n.castShadow)&&(c==="color"||l.topology==="triangles")&&(c!=="depth-prepass"||o.depthWrite)&&e.push(this.programRequest(o,M|d.instancing))}}await this.#t.preparePrograms(e)}async prepareGeometries(t,i={}){let e=this.#r,r=this.#t,n=S(()=>{if(this.#v)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost||this.#t!==r)throw new p("WORLD3D_CONTEXT_LOST","geometry preparation")},"requireCurrent");if(n(),!Array.isArray(t)||!i||typeof i!="object")throw new p("WORLD3D_INPUT_INVALID","geometry preparation");if(t.length>16384)throw new p("WORLD3D_BUDGET","geometry preparation list");let{budgetMs:o=4,maxPerSlice:s=16,signal:a}=i;if(!Number.isFinite(o)||o<.25||o>16||!Number.isInteger(s)||s<1||s>64||a!==void 0&&(!a||typeof a!="object"||typeof a.aborted!="boolean"))throw new p("WORLD3D_INPUT_INVALID","geometry preparation options");let l=S(()=>{if(n(),a?.aborted)throw new p("WORLD3D_RESOURCE_FAILED","geometry preparation cancelled",a.reason)},"check");l();let u=new Set;for(let E of t){if(!(E instanceof Y))throw new p("WORLD3D_INPUT_INVALID","geometry preparation input");if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");u.add(E)}let c=[...u],f=0;for(;f<c.length;){await new Promise(R=>setTimeout(R,0)),l();let E=performance.now(),g=Math.min(c.length,f+s),v=e.getParameter(e.VERTEX_ARRAY_BINDING),w=e.getParameter(e.ARRAY_BUFFER_BINDING),T=c.slice(f,g).some(R=>R.morphTargets.length>0),A=e.TEXTURE0+m.morph,_,M=null,b=!1;try{T&&(_=e.getParameter(e.ACTIVE_TEXTURE),b=e.getParameter(e.UNPACK_FLIP_Y_WEBGL),e.activeTexture(A),M=e.getParameter(e.TEXTURE_BINDING_2D),e.activeTexture(_));do{l();let R=c[f];if(R.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");r.geometry(R),f++,l()}while(f<g&&performance.now()-E<o)}finally{!this.#v&&this.#t===r&&!this.isContextLost&&(e.bindVertexArray(v&&e.isVertexArray(v)?v:null),e.bindBuffer(e.ARRAY_BUFFER,w&&e.isBuffer(w)?w:null),_!==void 0&&(e.activeTexture(A),e.bindTexture(e.TEXTURE_2D,M&&e.isTexture(M)?M:null),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,b),e.activeTexture(_)))}}l();for(let E of c)if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input")}get context(){return this.#r}get geometryMemory(){return this.#t.geometryMemory}get renderSize(){return this.#u??{width:this.canvas.width,height:this.canvas.height}}resizeOutput(t,i){let e=this.renderSize;return e.width===t&&e.height===i?!1:(this.presentationResize==="stable"&&this.#e?this.#u=Object.freeze({width:t,height:i}):(this.canvas.width!==t&&(this.canvas.width=t),this.canvas.height!==i&&(this.canvas.height=i)),!0)}setSize(t,i,e=1){let r=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(i*e));if(!Number.isFinite(r)||!Number.isFinite(n))throw new p("WORLD3D_INPUT_INVALID","size");this.resizeOutput(r,n)}resizeToDisplaySize(t=1){let i=this.canvas,e=i.clientWidth;if(typeof e!="number")return!1;let r=i.clientHeight,n=Math.min(t,this.#$/Math.max(1,e,r)),o=Math.max(1,Math.floor(e*n)),s=Math.max(1,Math.floor(r*n));return this.resizeOutput(o,s)}get autoInstancing(){return this.#p.autoInstanceThreshold>1}set autoInstancing(t){this.#p.autoInstanceThreshold=t?8:0}get tiledLights(){return this.#p.tiledLights}set tiledLights(t){this.#p.tiledLights=!!t}#Q=new Float32Array(O.width*O.rows*4);#T=null;bindTiledLights(t,i,e,r,n){let o=this.#r,s=Ae(this.#A,this.#Q,this.#p.tiledPointLights,t.viewProjectionMatrix,i,e,!1,r,n);o.activeTexture(o.TEXTURE0+m.tiledLights),this.#T?o.bindTexture(o.TEXTURE_2D,this.#T):(this.#T=o.createTexture(),o.bindTexture(o.TEXTURE_2D,this.#T),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.texImage2D(o.TEXTURE_2D,0,o.RGBA32F,O.width,O.rows,0,o.RGBA,o.FLOAT,this.#Q)),s>0&&o.texSubImage2D(o.TEXTURE_2D,0,0,0,O.width,O.rows,o.RGBA,o.FLOAT,this.#Q),this.info.lightsTiled=s}measureFrame(t,i){if(this.#v)throw new p("WORLD3D_DISPOSED","renderer");return this.#i.capture(t,i?.gpuTiming===!0)}pollFrameTimings(){this.#i.poll()}render(t,i,e){if(!e&&this.presentationResize==="stable"&&this.#u){let{width:n,height:o}=this.#u;if(n!==this.canvas.width||o!==this.canvas.height){let s=this.#s??=new N(n,o,{name:"world3d.presentation"});return s.setSize(n,o),this.renderMeasuredView(t,i,s,"main")}this.#s?.dispose(),this.#s=void 0}let r=this.renderMeasuredView(t,i,e,e!==void 0&&this.#f===e?"reflection":e?"offscreen":"main");return!e&&r&&(this.#e=!0),r}renderReflection(t,i,e){let r=this.#f;this.#f=e;try{return this.recordReflection(e,this.render(t,i,e))}finally{this.#f=r}}renderReflectionPass(t,i,e){return this.recordReflection(e.target,this.renderMeasuredView(t,i,e.target,"reflection",e))}recordReflection(t,i){return i&&(this.#d.add(t),this.#i.recordReflection("rendered")),i}reuseReflection(t){return this.#v||this.isContextLost||!this.#d.has(t)?!1:(this.#i.recordReflection("reused"),!0)}renderMeasuredView(t,i,e,r,n){if(this.#v)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)return!1;e&&Te(e);let o=this.#i.beginView(),s=!n&&this.postProcess.enabled;if(o<0)return this.renderOutput(t,i,e,s,n);let a=performance.now(),l=this.#a,u=this.#o;this.#a=o,this.#o=r;try{return this.renderOutput(t,i,e,s,n)}finally{this.#a=l,this.#o=u,this.#i.endView(a)}}isPresentationTarget(t){return t!==void 0&&t===this.#s}renderOutput(t,i,e,r,n){let o=r?this.renderPost(t,i,e):this.renderView(t,i,e,"color",n);return o&&e&&this.isPresentationTarget(e)&&this.presentStableOutput(e),o}presentStableOutput(t){let i=this.#r,e=i.drawingBufferWidth,r=i.drawingBufferHeight,n=this.#t.target(t,!0).color,o=this.#t.program("presentation/encoded",()=>({vertex:y,fragment:Ke})),s=this.#i.begin(this.#o,this.#a,"postprocess",e,r);try{i.bindFramebuffer(i.FRAMEBUFFER,null),i.viewport(0,0,e,r),i.disable(i.DEPTH_TEST),i.disable(i.CULL_FACE),i.disable(i.BLEND),i.disable(i.SCISSOR_TEST),i.depthMask(!1),i.colorMask(!0,!0,!0,!0),i.useProgram(o.program),i.bindVertexArray(this.#w??=i.createVertexArray()),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,n),o.uniforms.uSource&&i.uniform1i(o.uniforms.uSource,0),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null),this.info.drawCalls++,this.info.triangles++,this.info.programs=this.#t.counts.programs,this.#i.record(1,1)}finally{this.#i.end(s),this.resetState()}}renderView(t,i,e,r="color",n){let o=this.#t,s=o.drawing;o.drawing=e;try{return this.drawView(t,i,e,r,n)}finally{o.drawing=s}}drawView(t,i,e,r,n){if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let o=this.#r,s=this.#p,a=this.info,l=this.#c;this.#c=void 0;let u=this.#l=q(K(this.toneMapping,this.postProcess.enabled,n),e),c=r!=="outline-mask"&&this.shadowsEnabled&&(n?.shadows??!0);re(s,ne(this)),s.build(t,i,n,c),this.#t.residency.begin(s,!n&&(!e||this.isPresentationTarget(e)||e===this.#n?.scene)),a.frame=s.frame,a.drawCalls=a.triangles=0,a.visited=s.stats.visited,a.culled=s.stats.culled,a.lightsDropped=s.stats.lightsDropped,this.resetState(),this.bindFrameBlock(),this.renderShadows(i,c),this.#X=s.transparent.some(_=>_.material.softness>0)&&this.renderSceneDepth(i,e);let f=this.viewport,E=e?.width??o.drawingBufferWidth,g=e?.height??o.drawingBufferHeight,v=f?Math.max(Math.round(f[2]*E),1):E,w=f?Math.max(Math.round(f[3]*g),1):g,T=this.#i.begin(this.#o,this.#a,r,E,g);try{if(e){let x=this.#t.target(e,this.isPresentationTarget(e));o.bindFramebuffer(o.FRAMEBUFFER,this.#R??x.framebuffer),o.viewport(0,0,e.width,e.height)}else o.bindFramebuffer(o.FRAMEBUFFER,null),o.viewport(0,0,o.drawingBufferWidth,o.drawingBufferHeight);this.#P=e!==void 0&&!this.isPresentationTarget(e);let _=t.background;o.depthMask(!0),this.#S=!0;let M=this.#P?x=>x:ue;if(Array.isArray(_)?o.clearColor(M(_[0]),M(_[1]),M(_[2]),1):o.clearColor(0,0,0,(this.#P||this.#O)&&!_?0:1),o.clear(this.autoClear?o.COLOR_BUFFER_BIT|o.DEPTH_BUFFER_BIT:o.DEPTH_BUFFER_BIT),f){let x=Math.round(f[0]*E),U=Math.round(f[1]*g);o.viewport(x,U,v,w),o.enable(o.SCISSOR_TEST),o.scissor(x,U,v,w)}let b=0;this.#ie=t.environment,t.environment&&(b=this.#t.bindCube(m.environment,t.environment)),xe(this.#A,t,i,s,this.#te,{exposure:this.exposure,toneMapping:u,environmentMaxMip:b}),this.#A[Q.clipInfo+2]=f?f[2]:1,this.#A[Q.clipInfo+3]=f?f[3]:1,this.bindTiledLights(i,v,w,f?Math.round(f[0]*E):0,f?Math.round(f[1]*g):0),this.uploadFrameBlock();let R=ee(!!t.fog,u,!!t.environment,this.#P)|((e?this.#R!==void 0:this.#B)?d.alphaToCoverage:0),C=S(x=>!l||!V(x.material)?!0:(l.push(x),!1),"drawn");l&&(this.#_={fog:!!t.fog,environment:t.environment});for(let x of s.opaque)C(x)&&this.draw(x,R);_ instanceof Ee&&this.drawSkybox(_,t.backgroundIntensity,i),this.#N=!1;for(let x of s.transparent)if(x.material.transmission>0&&x.material.shading==="standard"&&!(l&&V(x.material))){this.#N=this.grabScene(e);break}for(let x of s.transparent)C(x)&&this.draw(x,R);this.#N=!1,o.bindVertexArray(null),f&&o.disable(o.SCISSOR_TEST),e&&o.bindFramebuffer(o.FRAMEBUFFER,null)}finally{this.#D!==!1&&!o.isContextLost()&&o.disable(o.SAMPLE_ALPHA_TO_COVERAGE),this.#D=!1,this.#i.end(T)}this.#t.prune(s.frame);let A=this.#t.counts;return a.programs=A.programs,a.geometries=A.geometries,a.textures=A.textures,a.shadowMaps=this.#C,!0}renderPost(t,i,e){let r=this.#r;if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let n=e?e.width:r.drawingBufferWidth,o=e?e.height:r.drawingBufferHeight,s=this.#n??=new k(r,this.#t);if(s.scene.setSize(Math.max(n,1),Math.max(o,1)),this.isContextLost)return!1;this.#t.target(s.scene);let a=this.postProcess.msaa?this.multisample(s.scene.width,s.scene.height,this.#t.floatTargets?r.RGBA16F:r.SRGB8_ALPHA8):void 0;this.info.postSamples=a?.samples??1;let l;if(Se(this.postProcess)){s.mask.setSize(Math.max(n,1),Math.max(o,1));let v={layerMask:i.layerMask,override:t.overrideMaterial,background:t.background};i.layerMask=this.postProcess.outlineLayers,t.overrideMaterial=s.maskMaterial,t.background=[0,0,0];let w={...this.info};try{!this.isContextLost&&this.renderView(t,i,s.mask,"outline-mask")&&(l=this.#t.target(s.mask).color)}finally{i.layerMask=v.layerMask,t.overrideMaterial=v.override,t.background=v.background,Object.assign(this.info,w)}}let u=this.#h;u.length=0,this.#c=u,this.#R=a?.framebuffer;let c;try{c=this.renderView(t,i,s.scene)}finally{this.#c=void 0,this.#R=void 0}if(!c)return u.length=0,!1;a&&(r.bindFramebuffer(r.READ_FRAMEBUFFER,a.framebuffer),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,this.#t.target(s.scene).framebuffer),r.blitFramebuffer(0,0,a.width,a.height,0,0,a.width,a.height,r.COLOR_BUFFER_BIT|r.DEPTH_BUFFER_BIT,r.NEAREST),r.bindFramebuffer(r.FRAMEBUFFER,null));let f=e?this.#t.target(e,this.isPresentationTarget(e)).framebuffer:null,E=this.#t.target(s.scene),g=this.#i.begin(this.#o,this.#a,"postprocess",n,o);try{let v=s.run(E.color,E.depthTexture,l,we(i),n,o,f,e!==void 0&&!this.isPresentationTarget(e),De(this.postProcess,a?.samples??1,this.#b),e?.format==="rgba16f"?"none":this.toneMapping,this.#w??=r.createVertexArray());this.info.drawCalls+=v,this.#i.record(v,v)}finally{this.#i.end(g)}this.resetState();try{u.length>0&&this.drawAfterPost(u,E.depthTexture,f,e,n,o)}finally{u.length=0,this.#_={fog:!1,environment:void 0}}return!0}drawAfterPost(t,i,e,r,n,o){let s=this.#r,a=this.#t,l=a.drawing,u=this.#i.begin(this.#o,this.#a,"color",n,o);a.drawing=r;try{s.bindFramebuffer(s.FRAMEBUFFER,e);let c=this.viewport,f=S(()=>{if(!c){s.viewport(0,0,n,o);return}let T=Math.round(c[0]*n),A=Math.round(c[1]*o),_=Math.max(Math.round(c[2]*n),1),M=Math.max(Math.round(c[3]*o),1);s.viewport(T,A,_,M),s.enable(s.SCISSOR_TEST),s.scissor(T,A,_,M)},"frame");if(f(),i){let T=a.program("post/scene-depth",()=>({vertex:y,fragment:qe}));s.useProgram(T.program),s.bindVertexArray(this.#w??=s.createVertexArray()),s.disable(s.BLEND),s.disable(s.CULL_FACE),s.enable(s.DEPTH_TEST),s.depthFunc(s.ALWAYS),s.depthMask(!0),s.colorMask(!1,!1,!1,!1),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,i),T.uniforms.uDepth&&s.uniform1i(T.uniforms.uDepth,0),s.drawArrays(s.TRIANGLES,0,3),s.bindTexture(s.TEXTURE_2D,null),s.bindVertexArray(null),this.resetState(),f()}let E=this.#C>0?this.#U:this.#I??this.#U;E&&(s.activeTexture(s.TEXTURE0+m.shadow),s.bindTexture(s.TEXTURE_2D,E.texture)),this.#X&&this.#E&&(s.activeTexture(s.TEXTURE0+m.sceneDepth),s.bindTexture(s.TEXTURE_2D,this.#E.texture)),this.#T&&(s.activeTexture(s.TEXTURE0+m.tiledLights),s.bindTexture(s.TEXTURE_2D,this.#T));let{fog:g,environment:v}=this.#_;v&&a.bindCube(m.environment,v),this.#P=r!==void 0&&!this.isPresentationTarget(r),this.#N=!1;let w=ee(g,"none",v!==void 0,this.#P)|(e===null&&this.#B?d.alphaToCoverage:0);for(let T of t)this.draw(T,w);s.bindVertexArray(null),s.bindFramebuffer(s.FRAMEBUFFER,null)}finally{this.#D!==!1&&!s.isContextLost()&&s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),this.#D=!1,a.drawing=l,this.#i.end(u),this.resetState()}}multisample(t,i,e){let r=this.#r,n=this.#g.get(e);if(n===void 0){n=1;try{let E=r.getInternalformatParameter(r.RENDERBUFFER,e,r.SAMPLES),g=r.getInternalformatParameter(r.RENDERBUFFER,r.DEPTH_COMPONENT24,r.SAMPLES);if(E&&g)for(let v of E)v>n&&v<=4&&g.includes(v)&&(n=v)}catch{n=1}this.#g.set(e,n)}if(n<2)return;let o=this.#m;if(o&&o.width===t&&o.height===i&&o.samples===n&&o.format===e)return o;this.releaseMultisample();let s=r.createFramebuffer(),a=r.createRenderbuffer(),l=r.createRenderbuffer(),u={framebuffer:s,color:a,depth:l,width:t,height:i,samples:n,format:e};if(!s||!a||!l){this.releaseMultisample(u);return}let c=r.getParameter(r.RENDERBUFFER_BINDING);r.bindRenderbuffer(r.RENDERBUFFER,a),r.renderbufferStorageMultisample(r.RENDERBUFFER,n,e,t,i),r.bindRenderbuffer(r.RENDERBUFFER,l),r.renderbufferStorageMultisample(r.RENDERBUFFER,n,r.DEPTH_COMPONENT24,t,i),r.bindRenderbuffer(r.RENDERBUFFER,c),r.bindFramebuffer(r.FRAMEBUFFER,s),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.RENDERBUFFER,a),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.RENDERBUFFER,l);let f=r.checkFramebufferStatus(r.FRAMEBUFFER)===r.FRAMEBUFFER_COMPLETE;if(r.bindFramebuffer(r.FRAMEBUFFER,null),!f){this.releaseMultisample(u),r.isContextLost()||this.#g.set(e,1);return}return this.#m=u}releaseMultisample(t=this.#m){if(t===this.#m&&(this.#m=void 0),!t||this.isContextLost)return;let i=this.#r;t.framebuffer&&i.deleteFramebuffer(t.framebuffer),t.color&&i.deleteRenderbuffer(t.color),t.depth&&i.deleteRenderbuffer(t.depth)}grabScene(t){let i=this.#r,e=t?this.#R??this.#t.target(t,this.isPresentationTarget(t)).framebuffer:null,r=t?t.width:i.drawingBufferWidth,n=t?t.height:i.drawingBufferHeight,o=this.isPresentationTarget(t)?i.RGBA8:t?t.format==="rgba16f"&&this.#t.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8:this.#O?i.RGBA8:i.RGB8,s=this.#M;if(i.activeTexture(i.TEXTURE0+m.sceneColor),s)i.bindTexture(i.TEXTURE_2D,s.texture);else{let a=i.createTexture(),l=i.createFramebuffer();if(!a||!l)return a&&i.deleteTexture(a),l&&i.deleteFramebuffer(l),i.activeTexture(i.TEXTURE0),!1;s=this.#M={texture:a,framebuffer:l,width:0,height:0,format:0},i.bindTexture(i.TEXTURE_2D,a),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}return(s.width!==r||s.height!==n||s.format!==o)&&(o===i.RGBA16F?i.texImage2D(i.TEXTURE_2D,0,o,r,n,0,i.RGBA,i.HALF_FLOAT,null):o===i.RGB8?i.texImage2D(i.TEXTURE_2D,0,o,r,n,0,i.RGB,i.UNSIGNED_BYTE,null):i.texImage2D(i.TEXTURE_2D,0,o,r,n,0,i.RGBA,i.UNSIGNED_BYTE,null),s.width=r,s.height=n,s.format=o,i.bindFramebuffer(i.FRAMEBUFFER,s.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,s.texture,0)),t?(i.bindFramebuffer(i.READ_FRAMEBUFFER,e),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,s.framebuffer),i.blitFramebuffer(0,0,r,n,0,0,r,n,i.COLOR_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.FRAMEBUFFER,e)):(i.bindFramebuffer(i.FRAMEBUFFER,null),i.copyTexSubImage2D(i.TEXTURE_2D,0,0,0,0,0,r,n)),i.activeTexture(i.TEXTURE0),!0}#M;#N=!1;#oe={};resetState(){let t=this.#r;this.#F=void 0,this.#J=void 0,this.#L=void 0,this.#G="",this.#W="",this.#z=void 0,this.#S=void 0,this.#D=void 0,this.#Y=void 0,this.#H=!1,!this.#r.isContextLost()&&(t.frontFace(t.CCW),t.depthFunc(t.LEQUAL),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.colorMask(!0,!0,!0,!0))}bindFrameBlock(){let t=this.#r;this.#x||(this.#x=t.createBuffer(),t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferData(t.UNIFORM_BUFFER,this.#A.byteLength,t.DYNAMIC_DRAW)),t.bindBufferBase(t.UNIFORM_BUFFER,0,this.#x)}uploadFrameBlock(){let t=this.#r;t.bindBuffer(t.UNIFORM_BUFFER,this.#x),t.bufferSubData(t.UNIFORM_BUFFER,0,this.#A)}#te=new Map;createShadowAtlas(t){let i=this.#r,e=i.createTexture(),r=i.createFramebuffer();if(!e||!r)throw e&&i.deleteTexture(e),r&&i.deleteFramebuffer(r),new p("WORLD3D_CONTEXT_LOST","shadow atlas");return i.activeTexture(i.TEXTURE0+m.shadow),i.bindTexture(i.TEXTURE_2D,e),i.texStorage2D(i.TEXTURE_2D,1,i.DEPTH_COMPONENT24,t,t),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_COMPARE_FUNC,i.LEQUAL),i.bindFramebuffer(i.FRAMEBUFFER,r),i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,e,0),i.drawBuffers([i.NONE]),i.readBuffer(i.NONE),i.clearDepth(1),i.depthMask(!0),i.clear(i.DEPTH_BUFFER_BIT),i.bindFramebuffer(i.FRAMEBUFFER,null),{texture:e,framebuffer:r,size:t}}renderShadows(t,i){let e=this.#r,r=i?this.#U??=this.createShadowAtlas(this.#Z):this.#I??=this.createShadowAtlas(1);this.#C=0,e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,r.texture);let n=be(this.#A,this.#p,r.size,i,!1,this.#te,t);if(n.length===0)return;let o=this.#a<0?void 0:this.#i.begin(this.#o,this.#a,"shadow",r.size,r.size,n.map(s=>s.tile));try{e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,r.framebuffer),e.viewport(0,0,r.size,r.size),e.depthMask(!0),this.#S=!0,e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.SCISSOR_TEST),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1.5,4),e.colorMask(!1,!1,!1,!1);for(let s of n){e.viewport(s.x,s.y,s.tile,s.tile),e.scissor(s.x,s.y,s.tile,s.tile),this.#j=s.matrix;for(let a of s.casters)this.drawDepth(a)}e.colorMask(!0,!0,!0,!0),e.disable(e.SCISSOR_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,r.texture),this.#C=n.length,this.#L=void 0,this.#F=void 0}finally{this.#i.end(o)}}renderSceneDepth(t,i){let e=this.#r,r=i?i.width:e.drawingBufferWidth,n=i?i.height:e.drawingBufferHeight,o=this.viewport,s=o?Math.max(Math.round(o[2]*r),1):r,a=o?Math.max(Math.round(o[3]*n),1):n,l=this.#i.begin(this.#o,this.#a,"depth-prepass",r,n);try{let u=this.#E;if(!u||u.width!==r||u.height!==n){u&&(e.deleteTexture(u.texture),e.deleteFramebuffer(u.framebuffer),this.#E=void 0);let c=e.createTexture(),f=e.createFramebuffer();if(!c||!f)return c&&e.deleteTexture(c),f&&e.deleteFramebuffer(f),!1;e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,c),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,r,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,f),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,c,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),u=this.#E={texture:c,framebuffer:f,width:r,height:n}}e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,u.framebuffer),o?e.viewport(Math.round(o[0]*r),Math.round(o[1]*n),s,a):e.viewport(0,0,r,n),e.depthMask(!0),this.#S=!0,e.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),this.#j=t.viewProjectionMatrix;for(let c of this.#p.opaque)c.geometry.topology==="triangles"&&c.material.depthWrite&&!c.material.billboard&&!c.material.screenSpace&&this.draw(c,0,"scene");return e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,u.texture),this.#L=void 0,this.#F=void 0,!0}finally{this.#i.end(l)}}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(t){let i=t.geometry,e=this.depthItem,r=i.groups;if(i.topology==="triangles")if(e.mesh=t,e.geometry=i,Array.isArray(t.material)&&r.length>0)for(let n of r)e.material=t.materialAt(n.materialIndex),e.start=n.start,e.count=n.count,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow");else e.material=t.materialAt(0),e.start=0,e.count=i.drawCount,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow")}selectProgram(t,i){let e=this.#y.get(t.id);if(e)e.version!==t.version&&(e.version=t.version,e.variants.clear());else{let s=t.onDispose(()=>{this.#y.delete(t.id)});e={version:t.version,variants:new Map,unsubscribe:s},this.#y.set(t.id,e)}let r=e.variants.get(i);if(r)return r;let{key:n,sources:o}=this.programRequest(t,i);try{r=this.#t.program(n,o)}catch(s){if(!(s instanceof p&&s.code==="WORLD3D_SHADER_FAILED")||(i&d.depthOnly)===0||!j(t.shader?.glsl))throw s;let a=this.programRequest(t,i,!1);r=this.#t.program(a.key,a.sources)}return e.variants.set(i,r),r}programRequest(t,i,e=!0){let r=(i&d.depthOnly)!==0,n=Ge(t,i,r),o=r?e&&j(t.shader?.glsl)?t.shader?.glsl:void 0:t.shader?.glsl,s=t.shader?.glslVertex,a=r||t.shading==="unlit"||t.shading==="matcap"?void 0:t.shader?.glslNormal;return o!==void 0&&n.push("CUSTOM_FRAGMENT"),s!==void 0&&n.push("CUSTOM_VERTEX"),a!==void 0&&n.push("CUSTOM_NORMAL"),{key:n.join(" ")+(o===void 0&&s===void 0&&a===void 0?"":"|"+t.shader.key),sources:S(()=>Oe(n,o,s,a),"sources")}}applyMaterial(t,i,e){this.#t.adaptiveMaps=se(i,this.#p),We(this.#r,t.uniforms,this.#t,this.#V,i,e)}applyState(t,i,e,r=!1){let n=this.#r;r!==this.#D&&(r?n.enable(n.SAMPLE_ALPHA_TO_COVERAGE):n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),this.#D=r);let o=i||t.side==="double"||t.billboard?"none":t.side;o!==this.#G&&(o==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(o==="back"?n.FRONT:n.BACK)),this.#G=o),e!==this.#H&&(n.frontFace(e?n.CW:n.CCW),this.#H=e);let s=t.depthTest,a=i||t.depthWrite;if(s!==this.#z&&(s?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),this.#z=s),a!==this.#S&&(n.depthMask(a),this.#S=a),i)return;let l=t.alphaMode==="blend"?t.blending:"off";l!==this.#W&&(l==="off"?n.disable(n.BLEND):(n.enable(n.BLEND),l==="additive"?n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ZERO,n.ONE):l==="multiply"?n.blendFuncSeparate(n.DST_COLOR,n.ZERO,n.ZERO,n.ONE):l==="premultiplied"?n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)),this.#W=l);let u=t.polygonOffset;u!==this.#Y&&(u?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(u[0],u[1])):n.disable(n.POLYGON_OFFSET_FILL),this.#Y=u)}meshProgramVariant(t,i,e,r,n,o=t?.receiveShadow??!0){let s=(r&d.depthOnly)!==0,a=t?.isInstanced===!0,l=t?.skeleton!==void 0&&i.getAttribute("joints")!==void 0&&i.getAttribute("weights")!==void 0;i.getAttribute("normal")&&(r|=d.normal);let u=t instanceof X&&t.skeleton===void 0;return i.getAttribute("tangent")&&!u&&(r|=d.tangent),i.getAttribute("uv1")&&!u&&(r|=d.uv1,!s&&e.occlusionMap?.channel===1&&(r|=d.occlusionSecond),!s&&e.emissiveMap?.channel===1&&(r|=d.emissiveSecond),!s&&e.lightMap?.channel===1&&(r|=d.lightSecond)),i.getAttribute("uv")&&(r|=d.uv,!s&&e.map?.source instanceof N&&(r|=d.mapFromTarget)),e.vertexColors&&i.getAttribute("color")&&!u&&(r|=d.color),l&&(r|=d.skin),n>0&&(r|=d.morph|(n===2?d.morphNormals:0)),a&&(r|=d.instancing|(t.instanceColors?d.instanceColor:0)),!l&&t instanceof X&&i.getAttribute("joints")!==void 0&&i.getAttribute("weights")!==void 0&&(r|=d.skinInstancing),a&&t instanceof de&&(r|=d.gpuParticles),i.topology==="points"&&(r|=d.points),s||(e.softness>0||(r&=~d.softDepth),o||(r&=~d.receiveShadow),e.transmission>0||(r&=~d.transmission),e.alphaMode!=="mask"&&(r&=~d.alphaToCoverage)),r}draw(t,i,e,r){let n=e!==void 0,o=e==="shadow",s=this.#r,{mesh:a,geometry:l,material:u}=t,c=this.#t,f=c.geometry(l),E=n?d.depthOnly:i|(this.#X?d.softDepth:0)|(this.#C>0?d.receiveShadow:0)|(this.#N?d.transmission:0),g=this.meshProgramVariant(a,l,u,E,f.morph?.attributes??0);if(r)g&=~d.instancing;else if(c.hasPendingPrograms&&a instanceof ge&&u.shader===void 0&&c.canUsePreparedAlternative(this.programRequest(u,g).key,this.programRequest(u,g&~d.instancing).key)){for(let D=0;D<a.count;D++)this.draw(t,i,e,a.instanceMatrices.subarray(D*16,D*16+16));return}let v=(g&d.instancing)!==0,w=(g&d.skin)!==0,T=(g&d.skinInstancing)!==0?a:void 0,A=this.selectProgram(u,g),_=A.uniforms,M=this.#p.frame;A!==this.#L&&(s.useProgram(A.program),this.#L=A);let b=n&&u.alphaMode==="opaque"&&u.shader===void 0?this.#oe:u;(A!==this.#F||b!==this.#J)&&(this.applyMaterial(A,u,n),this.#F=A,this.#J=b),n&&_.uDepthViewProjection&&s.uniformMatrix4fv(_.uDepthViewProjection,!1,this.#j);let R=r??a.matrixWorld,C=R[0]*(R[5]*R[10]-R[6]*R[9])-R[4]*(R[1]*R[10]-R[2]*R[9])+R[8]*(R[1]*R[6]-R[2]*R[5]);if(this.applyState(u,o,C<0&&!w,(g&d.alphaToCoverage)!==0),w){let D=c.bones(a.skeleton,M);s.activeTexture(s.TEXTURE0+m.bones),s.bindTexture(s.TEXTURE_2D,D),_.uBindMatrix&&s.uniformMatrix4fv(_.uBindMatrix,!1,a.bindMatrix),_.uModel&&s.uniformMatrix4fv(_.uModel,!1,je)}else{if(T){let D=c.animations(T.animations);s.activeTexture(s.TEXTURE0+m.bones),s.bindTexture(s.TEXTURE_2D,D)}if(_.uModel&&s.uniformMatrix4fv(_.uModel,!1,R),_.uNormalMatrix){if(r)for(let D=0;D<3;D++)for(let F=0;F<3;F++)this.#V[D*3+F]=R[D*4+F];else le(this.#V,R);s.uniformMatrix3fv(_.uNormalMatrix,!1,this.#V)}}f.morph&&this.applyMorph(A,a,f),f.morph&&T&&_.uMorphCount&&s.uniform1i(_.uMorphCount,Math.min(B,T.animations.morphCount,l.morphTargets.length));let x=u.wireframe&&!o&&l.topology==="triangles"?c.wireframe(l):void 0;s.bindVertexArray(x?x.vao:v?c.instances(a,M):f.vao);let U=l.topology,L=x?s.LINES:U==="triangles"?s.TRIANGLES:U==="lines"?s.LINES:U==="line-strip"?s.LINE_STRIP:s.POINTS,P=a instanceof X?a.drawCount:v?a.count:1;if(!(P<=0)){if(x)v?s.drawElementsInstanced(L,x.count,x.type,0,P):s.drawElements(L,x.count,x.type,0);else if(f.indexed){let D=f.indexType===s.UNSIGNED_INT?4:f.indexType===s.UNSIGNED_SHORT?2:1;v?s.drawElementsInstanced(L,t.count,f.indexType,t.start*D,P):s.drawElements(L,t.count,f.indexType,t.start*D)}else v?s.drawArraysInstanced(L,t.start,t.count,P):s.drawArrays(L,t.start,t.count);this.#a>=0&&this.#i.record(1,L===s.TRIANGLES?Math.floor(t.count/3)*P:0),n||(this.info.drawCalls++,L===s.TRIANGLES&&(this.info.triangles+=t.count/3*P))}}applyMorph(t,i,e){let r=this.#r,n=t.uniforms,o=e.morph,s=i.morphWeights,a=this.#ne,l=this.#se,u=0;for(let c=0;c<s.length;c++){let f=s[c];if(f===0)continue;if(u<B){a[u]=c,l[u]=f,u++;continue}let E=0;for(let g=1;g<u;g++)Math.abs(l[g])<Math.abs(l[E])&&(E=g);Math.abs(f)>Math.abs(l[E])&&(a[E]=c,l[E]=f)}r.activeTexture(r.TEXTURE0+m.morph),r.bindTexture(r.TEXTURE_2D,o.texture),n.uMorphLayout&&r.uniform3i(n.uMorphLayout,o.vertexCount,o.width,o.attributes),n.uMorphCount&&r.uniform1i(n.uMorphCount,u),n.uMorphIndices&&r.uniform1iv(n.uMorphIndices,a),n.uMorphWeights&&r.uniform1fv(n.uMorphWeights,l)}drawSkybox(t,i,e){let r=this.#r,n=this.#t.program("skybox",()=>Be),o=n.uniforms;if(r.useProgram(n.program),this.#L=n,this.#F=void 0,this.#t.bindCube(m.environment,t),!fe(this.#ee,e.viewProjectionMatrix))return;o.uInverseViewProjection&&r.uniformMatrix4fv(o.uInverseViewProjection,!1,this.#ee),o.uOutput&&r.uniform4f(o.uOutput,i,this.#P?1:0,this.exposure,this.#l==="aces"?2:this.#l==="reinhard"?1:0),r.disable(r.CULL_FACE),this.#G="none",r.disable(r.BLEND),this.#W="off",r.enable(r.DEPTH_TEST),this.#z=!0,r.depthMask(!1),this.#S=!1,r.bindVertexArray(this.#w??=r.createVertexArray()),r.drawArrays(r.TRIANGLES,0,3),this.#a>=0&&this.#i.record(1,1),this.info.drawCalls++;let s=this.#ie;s&&s!==t&&this.#t.bindCube(m.environment,s)}#ie;#P=!1;#F;#J;assertReadbackAvailable(){if(this.#v)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","readback")}readFramebuffer(t,i,e,r,n){let o=this.#r,s=new Uint8Array(r*n*4),a=o.getParameter(o.READ_FRAMEBUFFER_BINDING);o.bindFramebuffer(o.READ_FRAMEBUFFER,t);try{o.readPixels(i,e,r,n,o.RGBA,o.UNSIGNED_BYTE,s)}finally{o.bindFramebuffer(o.READ_FRAMEBUFFER,a)}return s}readPixels(t=0,i=0,e=this.#r.drawingBufferWidth,r=this.#r.drawingBufferHeight){return this.assertReadbackAvailable(),this.readFramebuffer(null,t,i,e,r)}async readRenderTargetPixels(t){this.assertReadbackAvailable();let i=t.width,e=t.height;if(t.format==="rgba16f")throw new p("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");let r=this.readFramebuffer(this.#t.target(t).framebuffer,0,0,i,e),n=new Uint8Array(r.length);for(let o=0;o<e;o++)n.set(r.subarray((e-1-o)*i*4,(e-o)*i*4),o*i*4);return n}clearMaterialPrograms(){for(let t of this.#y.values())t.unsubscribe();this.#y.clear()}supportsCompressedFormat(t,i){let e=this.#t;return i!==void 0?e.compressedFormat(t,i==="srgb")!==void 0:e.compressedFormat(t,!1)!==void 0&&e.compressedFormat(t,!0)!==void 0}dispose(){if(this.#v)return;this.#v=!0,this.#i.reset(this.isContextLost);let t=this.#r;if(this.canvas.removeEventListener("webglcontextlost",this.#q),this.canvas.removeEventListener("webglcontextrestored",this.#K),this.#p.clear(),this.#s?.dispose(),this.#s=void 0,this.clearMaterialPrograms(),this.isContextLost){this.#n?.dispose(!0),this.#n=void 0,this.#m=void 0,this.#t.reset();return}this.#n?.dispose(),this.#n=void 0,this.#t.dispose(),this.#x&&t.deleteBuffer(this.#x),this.#T&&t.deleteTexture(this.#T),this.#T=null,this.#w&&t.deleteVertexArray(this.#w);for(let i of[this.#U,this.#I])i&&(t.deleteTexture(i.texture),t.deleteFramebuffer(i.framebuffer));this.#U=this.#I=void 0,this.#M&&(t.deleteTexture(this.#M.texture),t.deleteFramebuffer(this.#M.framebuffer),this.#M=void 0),this.#E&&(t.deleteTexture(this.#E.texture),t.deleteFramebuffer(this.#E.framebuffer),this.#E=void 0),this.releaseMultisample()}};function Nt(h){return new te(h)}S(Nt,"createWebGL2Renderer3D");export{te as a,Nt as b};
