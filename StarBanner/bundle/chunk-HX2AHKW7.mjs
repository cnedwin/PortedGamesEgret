// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{$ as W,Ba as J,C as z,Ca as ge,Da as _e,Ea as Z,Fa as I,Ga as Re,Ha as xe,Ia as be,Ja as Ae,Ka as Se,La as we,S as oe,W as X,X as ae,a as p,aa as fe,ca as le,da as N,ka as ue,la as ce,m as re,ma as de,n as ne,na as j,oa as q,pa as K,qa as V,ra as he,sa as Q,ta as pe,ua as me,v as se,va as O,wa as Ee,xa as Te,y as Y,ya as ve}from"./chunk-45XEEWDJ.mjs";import{a as w}from"./chunk-2PKRZAXY.mjs";var k=class{static{w(this,"PostChainWebGL23D")}scene=new N(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new N(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let t=new z("unlit",{side:"double"});return t.fog=!1,t.toneMapped=!1,t})();#e;#o;#r=[];#n;#t;#a;#l=null;#c=new Float32Array(8);#f;#u=!1;#d;#R;constructor(t,i){this.#e=t,this.#o=i}surface(t,i,e,r){let n=this.#e;if(t&&t.width===i&&t.height===e)return t;let s=t?.texture??n.createTexture(),o=t?.framebuffer??n.createFramebuffer();if(!s||!o)throw new p("WORLD3D_CONTEXT_LOST","post surface");return n.bindTexture(n.TEXTURE_2D,s),r?n.texImage2D(n.TEXTURE_2D,0,n.RGBA16F,i,e,0,n.RGBA,n.HALF_FLOAT,null):n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,i,e,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,s,0),{texture:s,framebuffer:o,width:i,height:e}}pass(t,i,e,r,n,s,o){let a=this.#e,f=t.uniforms;a.useProgram(t.program),a.bindFramebuffer(a.FRAMEBUFFER,e),a.viewport(0,0,r,n),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,i),f.uSource&&a.uniform1i(f.uSource,0),f.uBloom&&a.uniform1i(f.uBloom,1),f.uA&&a.uniform4f(f.uA,s[0],s[1],s[2],s[3]),f.uB&&a.uniform4f(f.uB,o[0],o[1],o[2],o[3]),f.uDepth&&a.uniform1i(f.uDepth,2),f.uAo&&a.uniform1i(f.uAo,3),f.uMask&&a.uniform1i(f.uMask,4);let u=this.#R;f.uOutline&&a.uniform4f(f.uOutline,u?u.outlineColor[0]:0,u?u.outlineColor[1]:0,u?u.outlineColor[2]:0,u?u.outlineThickness:0);let c=this.#f;f.uInverseProjection&&c&&a.uniformMatrix4fv(f.uInverseProjection,!1,c.inverseProjection),f.uFlags&&a.uniform4f(f.uFlags,0,this.#u?1:0,1/r,1/n);let l=f["uPostCustom[0]"]??f.uPostCustom;l&&this.#d&&a.uniform4fv(l,this.#d),a.drawArrays(a.TRIANGLES,0,3)}run(t,i,e,r,n,s,o,a,f,u,c){let l=this.#e,E=this.#o;l.bindVertexArray(c),l.disable(l.DEPTH_TEST),l.disable(l.CULL_FACE),l.disable(l.BLEND),l.disable(l.SCISSOR_TEST),l.depthMask(!1),l.colorMask(!0,!0,!0,!0);let T=0;this.#f=r,this.#u=!1,this.#d=void 0,this.#R=e?f:void 0;let g=f.ssao&&i!==void 0&&f.ssaoIntensity>0?this.#t=this.surface(this.#t,n,s,!1):void 0;if(l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,i??null),l.activeTexture(l.TEXTURE0),g){let R=E.program("post/ssao",()=>({vertex:I,fragment:Re}));this.pass(R,t,g.framebuffer,n,s,[Math.max(f.ssaoRadius,.001),f.ssaoIntensity,f.ssaoBias,0],[0,0,0,0]),T++}if(f.dof&&i!==void 0&&f.dofRadius>0){let R=this.#a=this.surface(this.#a,n,s,this.#o.floatTargets),S=E.program("post/dof",()=>({vertex:I,fragment:Ae}));this.pass(S,t,R.framebuffer,n,s,[f.dofFocus,Math.max(f.dofRange,.001),f.dofRadius,0],[0,0,0,0]),t=R.texture,T++}let v=_e(f,n,s);if(v>0){let R=E.program("post/down",()=>({vertex:I,fragment:xe})),S=E.program("post/up",()=>({vertex:I,fragment:be})),P=n,C=s,F=t;for(let U=0;U<v;U++){let D=P,L=C;P=Math.max(P>>1,1),C=Math.max(C>>1,1);let ie=this.#r[U]=this.surface(this.#r[U],P,C,this.#o.floatTargets);this.pass(R,F,ie.framebuffer,P,C,[1/D,1/L,f.bloomThreshold,Math.min(Math.max(f.bloomKnee,0),1)],[U===0?1:0,0,0,0]),F=ie.texture,T++}l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE);for(let U=v-1;U>0;U--){let D=this.#r[U],L=this.#r[U-1];this.pass(S,D.texture,L.framebuffer,L.width,L.height,[1/D.width,1/D.height,0,0],[0,0,0,0]),T++}l.disable(l.BLEND)}this.#l||(this.#l=l.createTexture(),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,this.#l),l.texImage2D(l.TEXTURE_2D,0,l.RGBA8,1,1,0,l.RGBA,l.UNSIGNED_BYTE,new Uint8Array(4)));let b=f.fxaa?this.#n=this.surface(this.#n,n,s,!1):void 0;l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,v>0?this.#r[0].texture:this.#l),l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,e??this.#l),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,g?g.texture:this.#l),this.#u=g!==void 0;let A=i!==void 0&&f.custom?.glsl!==void 0?f.custom:void 0;this.#d=A?.uniforms;let M=E.program("post/composite"+(A?"|"+A.key:""),()=>({vertex:I,fragment:Se(A?.glsl)})),x=this.#c;if(b){Z(x,f,v,u,!0),this.pass(M,t,b.framebuffer,n,s,[x[0],x[1],x[2],x[3]],[x[4],x[5],x[6],x[7]]);let R=E.program("post/fxaa",()=>({vertex:I,fragment:we}));this.pass(R,b.texture,o,n,s,[1/n,1/s,a?1:0,0],[0,0,0,0]),T+=2}else Z(x,f,v,u,!a),this.pass(M,t,o,n,s,[x[0],x[1],x[2],x[3]],[x[4],x[5],x[6],x[7]]),T++;return l.activeTexture(l.TEXTURE4),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,null),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,null),l.bindFramebuffer(l.FRAMEBUFFER,null),l.bindVertexArray(null),l.depthMask(!0),T}dispose(t=!1){let i=this.#e;if(!t){for(let e of[...this.#r,...this.#n?[this.#n]:[],...this.#t?[this.#t]:[],...this.#a?[this.#a]:[]])i.deleteTexture(e.texture),i.deleteFramebuffer(e.framebuffer);this.#l&&i.deleteTexture(this.#l)}this.#r.length=0,this.#n=void 0,this.#t=void 0,this.#a=void 0,this.#l=null,this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var Ie=64,H=class{static{w(this,"WebGL2FrameMetrics3D")}gl;#e;#o;#r;#n=[];constructor(t){this.gl=t}capture(t,i){if(this.#e)throw new p("WORLD3D_INPUT_INVALID","nested frame measurement");(i||this.#n.length>0)&&this.poll();let e={passes:[],gpu:i,cpuSubmissionMs:0,viewIndex:0,reflections:{rendered:0,reused:0}};this.#e=e;try{let r=t();if(r&&typeof r.then=="function")throw Promise.resolve(r).catch(()=>{}),new p("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");let n=Object.freeze(e.passes),s=0,o=0;for(let a of n)s+=a.drawCalls,o+=a.triangles;return Object.freeze({drawCalls:s,triangles:o,cpuSubmissionMs:e.cpuSubmissionMs,passes:n,reflections:Object.freeze(e.reflections)})}finally{this.#e=void 0}}recordReflection(t){this.#e&&this.#e.reflections[t]++}beginView(){return this.#e?this.#e.viewIndex++:-1}endView(t){this.#e&&(this.#e.cpuSubmissionMs+=performance.now()-t)}begin(t,i,e,r,n,s){let o=this.#e;if(!o)return;let a=Object.freeze({status:"disabled"}),f={view:t,viewIndex:i,kind:e,width:r,height:n,...s?{shadowMapSizes:Object.freeze(s)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return a}},u=o.gpu?this.startQuery(c=>{a=Object.freeze(c)}):void 0;return this.#o=f,{pass:f,started:performance.now(),...u?{timer:u}:{}}}end(t){if(!t)return;let{pass:i,timer:e}=t;if(i.cpuSubmissionMs=performance.now()-t.started,this.#o=void 0,this.#e?.passes.push(Object.freeze(i)),!!e){if(this.gl.isContextLost()){e.setResult({status:"context-lost"});return}this.gl.endQuery(this.#r.TIME_ELAPSED_EXT),this.#n.push(e)}}record(t,i){let e=this.#o;e&&(e.drawCalls+=t,e.triangles+=i)}startQuery(t){let i=this.gl;if(i.isContextLost()){t({status:"context-lost"});return}if(this.#r===void 0){let n=i.getExtension("EXT_disjoint_timer_query_webgl2"),s=n&&i.getQuery(n.TIME_ELAPSED_EXT,n.QUERY_COUNTER_BITS_EXT);this.#r=typeof s=="number"&&s>0?n:null}let e=this.#r;if(!e){t({status:"unsupported"});return}if(this.#n.length>=Ie||i.getQuery(e.TIME_ELAPSED_EXT,i.CURRENT_QUERY)){t({status:"unavailable"});return}let r=i.createQuery();if(!r){t({status:"unavailable"});return}return this.#n.length||i.getParameter(e.GPU_DISJOINT_EXT),i.beginQuery(e.TIME_ELAPSED_EXT,r),t({status:"pending"}),{query:r,setResult:t}}poll(){if(!this.#n.length)return;let t=this.gl,i=this.#r;if(t.isContextLost()){this.reset(!0);return}let e=0;for(;e<this.#n.length&&t.getQueryParameter(this.#n[e].query,t.QUERY_RESULT_AVAILABLE);)e++;if(t.getParameter(i.GPU_DISJOINT_EXT)){this.settlePending("disjoint",!0);return}for(let r=0;r<e;r++){let{query:n,setResult:s}=this.#n[r],o=t.getQueryParameter(n,t.QUERY_RESULT);t.deleteQuery(n),s(typeof o=="number"&&Number.isFinite(o)&&o>=0?{status:"ready",milliseconds:o/1e6}:{status:"unavailable"})}e>0&&this.#n.splice(0,e)}reset(t){this.settlePending(t?"context-lost":"unavailable",!t),this.#r=void 0}settlePending(t,i){for(let{query:e,setResult:r}of this.#n)i&&this.gl.deleteQuery(e),r({status:t});this.#n.length=0}};var y=Object.freeze({position:0,normal:1,uv:2,tangent:3,color:4,joints:5,weights:6,uv1:7,instanceMatrix:8,instanceColor:12,instanceAnimation:13,instanceAnimation2:14,instanceLook:15}),m=Object.freeze({map:0,normalMap:1,metallicRoughnessMap:2,occlusionMap:3,emissiveMap:4,environment:5,shadow:6,bones:7,morph:8,lightMap:9,sceneColor:10,reflectionMap:11,sceneDepth:12,tiledLights:13}),B=8,De=`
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
`,ye=`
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
${De}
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
`,Ce=`
${De}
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
`;function Me(h,t="",i="",e=""){let r=`#version 300 es
precision highp float;
precision highp int;
`+h.map(n=>"#define "+n+`
`).join("");return{vertex:r+ye.replace("/*CUSTOM_VERTEX*/",()=>i),fragment:r+Ce.replace("/*CUSTOM_FRAGMENT*/",()=>t).replace("/*CUSTOM_NORMAL*/",()=>e)}}w(Me,"buildMaterialShader3D");var Pe=Object.freeze({vertex:`#version 300 es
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
`});var Ue=["position","normal","uv","tangent","color","joints","weights","uv1"],$=600,G=class{static{w(this,"GpuResources3D")}#e;#o=new Map;#r=new Map;#n;#t=new Map;#a=new Map;#l=new Map;#c=new Map;#f=new Map;#u=new Map;#d;#R;#v;#h;#V=1;constructor(t){this.#e=t,this.#d=t.getExtension("EXT_texture_filter_anisotropic"),this.#R=this.#d?t.getParameter(34047):1,this.#v=t.getParameter(t.MAX_TEXTURE_SIZE),this.#h=t.getExtension("EXT_color_buffer_float")!==null||t.getExtension("EXT_color_buffer_half_float")!==null}get floatTargets(){return this.#h}get counts(){return{programs:this.#o.size,geometries:this.#t.size,textures:this.#c.size}}get hasPendingPrograms(){return this.#r.size>0}canUsePreparedAlternative(t,i){return this.#r.has(t)&&this.#o.has(i)}program(t,i){let e=this.#o.get(t);return e||this.finishProgram(this.startProgram(t,i),!1)}async preparePrograms(t){let i=this.#e;if(this.requireProgramContext(),!t.some(({key:s})=>!this.#o.has(s)))return;let e=i.getExtension("KHR_parallel_shader_compile")?.COMPLETION_STATUS_KHR,r=new Set,n;try{for(let{key:s,sources:o}of t)this.#o.has(s)||r.add(this.startProgram(s,o))}catch(s){n={error:s}}for(;r.size;){this.requireProgramContext();for(let s of r)if(!(!s.result&&e!==void 0&&!i.getProgramParameter(s.program,e))){try{this.finishProgram(s,!0)}catch(o){n??={error:o}}r.delete(s)}r.size&&await new Promise(s=>setTimeout(s,0))}if(n)throw n.error}requireProgramContext(){if(this.#n==="disposed")throw new p("WORLD3D_DISPOSED","renderer");if(this.#n==="lost"||this.#e.isContextLost())throw new p("WORLD3D_CONTEXT_LOST","program preparation")}startProgram(t,i){this.requireProgramContext();let e=this.#r.get(t);if(e)return e;let r=this.#e,{vertex:n,fragment:s}=i(),o=[],a=null;try{for(let[u,c]of[[r.VERTEX_SHADER,n],[r.FRAGMENT_SHADER,s]]){let l=r.createShader(u);if(!l)throw new p("WORLD3D_CONTEXT_LOST","createShader");o.push(l),r.shaderSource(l,c),r.compileShader(l)}if(a=r.createProgram(),!a)throw new p("WORLD3D_CONTEXT_LOST","createProgram");for(let u of o)r.attachShader(a,u);r.linkProgram(a);let f={key:t,program:a,shaders:o};return this.#r.set(t,f),f}catch(f){if(!r.isContextLost()){for(let u of o)r.deleteShader(u);a&&r.deleteProgram(a)}throw f}}finishProgram(t,i){this.requireProgramContext();let e=t.result;if(e){if("error"in e)throw e.error;return e.value}let r=this.#e,{key:n,program:s,shaders:o}=t;try{let a=r.getProgramParameter(s,r.LINK_STATUS);if(this.requireProgramContext(),!a){let u=[...o.map(c=>r.getShaderInfoLog(c)),r.getProgramInfoLog(s)].filter(Boolean).join(`
`);throw new p("WORLD3D_SHADER_FAILED",n+`
`+u)}let f=this.initializeProgram(s,i);return this.requireProgramContext(),t.result={value:f},this.#o.set(n,f),f}catch(a){throw t.result={error:a},r.isContextLost()||r.deleteProgram(s),a}finally{if(this.#r.delete(n),!r.isContextLost())for(let a of o)r.deleteShader(a)}}initializeProgram(t,i){let e=this.#e,r={},n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let f=0;f<n;f++){let u=e.getActiveUniform(t,f);if(!u)continue;let c=u.name.replace(/\[0\]$/,""),l=e.getUniformLocation(t,u.name);l&&(r[c]=l)}let s=e.getUniformBlockIndex(t,"Frame");s!==e.INVALID_INDEX&&e.uniformBlockBinding(t,s,0);let o={uMap:m.map,uNormalMap:m.normalMap,uMetallicRoughnessMap:m.metallicRoughnessMap,uOcclusionMap:m.occlusionMap,uEmissiveMap:m.emissiveMap,uLightMap:m.lightMap,uReflectionMap:m.reflectionMap,uSceneDepth:m.sceneDepth,uTiledLights:m.tiledLights,uSplatWeights:m.lightMap,uSplat0:m.map,uSplat1:m.emissiveMap,uSplat2:m.occlusionMap,uSplat3:m.metallicRoughnessMap,uEnvironment:m.environment,uShadowMap:m.shadow,uBoneTexture:m.bones,uMorphTexture:m.morph,uSceneColor:m.sceneColor},a=i?e.getParameter(e.CURRENT_PROGRAM):void 0;e.useProgram(t);try{for(let f in o)r[f]&&e.uniform1i(r[f],o[f])}finally{a!==void 0&&a!==t&&!e.isContextLost()&&e.useProgram(a)}return{id:this.#V++,program:t,uniforms:r}}upload(t,i,e){if(i.source===e&&i.version===e.version)return;let r=this.#e,n=e.data;r.bindBuffer(t,i.buffer),i.byteLength===n.byteLength?r.bufferSubData(t,0,n):r.bufferData(t,n,e.dynamic?r.DYNAMIC_DRAW:r.STATIC_DRAW),i.byteLength=n.byteLength,i.source=e,i.version=e.version}glType(t){let i=this.#e;return t instanceof Float32Array?i.FLOAT:t instanceof Uint16Array?i.UNSIGNED_SHORT:t instanceof Uint32Array?i.UNSIGNED_INT:t instanceof Uint8Array?i.UNSIGNED_BYTE:t instanceof Int16Array?i.SHORT:i.BYTE}buffer(){let t=this.#e.createBuffer();if(!t)throw new p("WORLD3D_CONTEXT_LOST","createBuffer");return t}bindAttributes(t,i){let e=this.#e;for(let r of Ue){let n=y[r],s=t.getAttribute(r),o=i.buffers.get(r);if(!s||!o){e.disableVertexAttribArray(n);continue}e.bindBuffer(e.ARRAY_BUFFER,o.buffer),e.enableVertexAttribArray(n),r==="joints"?e.vertexAttribIPointer(n,s.itemSize,this.glType(s.data),0,0):e.vertexAttribPointer(n,s.itemSize,this.glType(s.data),s.normalized,0,0)}e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,i.index?i.index.buffer:null)}geometry(t){let i=this.#e,e=this.#t.get(t);if(e&&e.version===t.version&&e.layoutVersion===t.layoutVersion){let s=!1;for(let[a,f]of e.buffers){let u=t.getAttribute(a);if(u!==f.source||u?.version!==f.version){s=!0;break}}let o=t.index;if(!s&&(!e.index||e.index.source===o&&e.index.version===o?.version))return e}if(!e){let s=i.createVertexArray();if(!s)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");let o={vao:s,buffers:new Map,index:void 0,wire:void 0,layoutVersion:-1,version:-1,indexType:i.UNSIGNED_SHORT,indexed:!1,morph:void 0,unsubscribe:t.onDispose(()=>this.releaseGeometry(t))};this.#t.set(t,e=o)}let r=e.layoutVersion!==t.layoutVersion;i.bindVertexArray(null);for(let s of Ue){let o=t.getAttribute(s),a=e.buffers.get(s);if(!o){a&&(i.deleteBuffer(a.buffer),e.buffers.delete(s));continue}a||e.buffers.set(s,a={buffer:this.buffer(),source:void 0,version:-1,byteLength:-1}),this.upload(i.ARRAY_BUFFER,a,o)}let n=t.index;return n?(e.index??={buffer:this.buffer(),source:void 0,version:-1,byteLength:-1},i.bindVertexArray(e.vao),this.upload(i.ELEMENT_ARRAY_BUFFER,e.index,n),e.indexType=this.glType(n.data)):e.index&&(i.deleteBuffer(e.index.buffer),e.index=void 0),e.indexed=n!==void 0,r&&(i.bindVertexArray(e.vao),this.bindAttributes(t,e),this.buildMorph(t,e),this.releaseWire(e)),i.bindVertexArray(null),e.layoutVersion=t.layoutVersion,e.version=t.version,e}buildMorph(t,i){let e=this.#e,r=t.morphTargets;if(i.morph&&(e.deleteTexture(i.morph.texture),i.morph=void 0),r.length===0)return;let n=t.vertexCount,s=r.some(l=>l.normal)?2:1,o=r.length*s*n,a=Math.min(this.#v,Math.max(1,Math.ceil(Math.sqrt(o)))),f=Math.ceil(o/a);if(f>this.#v)throw new p("WORLD3D_BUDGET","morph target data");let u=new Float32Array(a*f*4);r.forEach((l,E)=>{[l.position,l.normal].slice(0,s).forEach((T,_)=>{if(!T)return;let g=(E*s+_)*n*4;for(let v=0;v<n;v++)u[g+v*4]=T[v*3],u[g+v*4+1]=T[v*3+1],u[g+v*4+2]=T[v*3+2]})});let c=this.dataTexture(a,f,u);i.morph={texture:c,width:a,attributes:s,vertexCount:n}}dataTexture(t,i,e){let r=this.#e,n=r.createTexture();if(!n)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return r.activeTexture(r.TEXTURE0+m.morph),r.bindTexture(r.TEXTURE_2D,n),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA32F,t,i,0,r.RGBA,r.FLOAT,e),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),n}wireframe(t){let i=this.#t.get(t);if(i.wire&&i.wire.version===t.version)return i.wire;let e=this.#e,r=t.index?.data,n=Math.floor(t.drawCount/3),s=t.vertexCount>65535?new Uint32Array(n*6):new Uint16Array(n*6);for(let u=0;u<n;u++){let c=r?r[u*3]:u*3,l=r?r[u*3+1]:u*3+1,E=r?r[u*3+2]:u*3+2;s.set([c,l,l,E,E,c],u*6)}this.releaseWire(i);let o=this.buffer(),a=e.createVertexArray();if(!a)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");e.bindVertexArray(a),this.bindAttributes(t,i),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,o),e.bufferData(e.ELEMENT_ARRAY_BUFFER,s,e.STATIC_DRAW),e.bindVertexArray(null);let f={vao:a,buffer:o,source:void 0,version:t.version,byteLength:s.byteLength,count:s.length,type:this.glType(s)};return i.wire=f,f}releaseWire(t){t.wire&&(this.#e.deleteBuffer(t.wire.buffer),this.#e.deleteVertexArray(t.wire.vao),t.wire=void 0)}releaseGeometry(t){let i=this.#t.get(t),e=this.#e;if(i){this.#t.delete(t);for(let r of i.buffers.values())e.deleteBuffer(r.buffer);i.index&&e.deleteBuffer(i.index.buffer),this.releaseWire(i),i.morph&&e.deleteTexture(i.morph.texture),e.deleteVertexArray(i.vao)}}instanceBuffer(){return{buffer:this.buffer(),source:void 0,version:-1,byteLength:-1,uploadedCount:0}}uploadInstances(t,i,e,r,n){if(t.source===i&&t.version===n&&r<=t.uploadedCount)return;let s=this.#e;s.bindBuffer(s.ARRAY_BUFFER,t.buffer),t.byteLength!==i.byteLength?(s.bufferData(s.ARRAY_BUFFER,i,s.DYNAMIC_DRAW),t.byteLength=i.byteLength,t.uploadedCount=i.length/e):(r>0&&s.bufferSubData(s.ARRAY_BUFFER,0,i,0,r*e),t.uploadedCount=r),t.source=i,t.version=n}instances(t,i){let e=this.#e,r=t.geometry;this.geometry(r);let n=this.#t.get(r),s=this.#a.get(t);if(!s){let g=e.createVertexArray();if(!g)throw new p("WORLD3D_CONTEXT_LOST","createVertexArray");this.#a.set(t,s={vao:g,matrices:this.instanceBuffer(),colors:void 0,layoutVersion:-1,geometryId:-1,lastFrame:i})}s.lastFrame=i;let o=t instanceof X?t:void 0,a=o?.drawMatrices??t.instanceMatrices,f=o?o.drawColors:t.instanceColors,u=o?.drawCount??t.count,c=o?.drawAnimation,l=s.layoutVersion!==r.layoutVersion||s.geometryId!==r.id||!!f!=!!s.colors?.source||c!==void 0&&!s.animation,E=o?void 0:oe(t),T=E?.matrices??t.instanceVersion,_=E?.colors??t.instanceVersion;if(this.uploadInstances(s.matrices,a,16,u,T),f?(s.colors??=this.instanceBuffer(),this.uploadInstances(s.colors,f,t.instanceColorSize,u,_)):s.colors&&(s.colors.source=void 0),c&&(s.animation??=this.instanceBuffer(),this.uploadInstances(s.animation,c,12,u,t.instanceVersion)),l){e.bindVertexArray(s.vao),this.bindAttributes(r,n),e.bindBuffer(e.ARRAY_BUFFER,s.matrices.buffer);for(let g=0;g<4;g++){let v=y.instanceMatrix+g;e.enableVertexAttribArray(v),e.vertexAttribPointer(v,4,e.FLOAT,!1,64,g*16),e.vertexAttribDivisor(v,1)}if(s.colors?.source?(e.bindBuffer(e.ARRAY_BUFFER,s.colors.buffer),e.enableVertexAttribArray(y.instanceColor),e.vertexAttribPointer(y.instanceColor,t.instanceColorSize,e.FLOAT,!1,0,0),e.vertexAttribDivisor(y.instanceColor,1)):s.colors&&e.disableVertexAttribArray(y.instanceColor),s.animation){e.bindBuffer(e.ARRAY_BUFFER,s.animation.buffer);for(let g=0;g<3;g++)e.enableVertexAttribArray(y.instanceAnimation+g),e.vertexAttribPointer(y.instanceAnimation+g,4,e.FLOAT,!1,48,g*16),e.vertexAttribDivisor(y.instanceAnimation+g,1)}e.bindVertexArray(null),s.layoutVersion=r.layoutVersion,s.geometryId=r.id}return s.vao}bones(t,i){let e=this.#e,r=t.bones.length,n=this.#f.get(t);return(!n||n.count!==r)&&(n&&e.deleteTexture(n.texture),this.#f.set(t,n={texture:this.dataTexture(4,Math.max(r,1),null),version:-1,count:r,lastFrame:i})),n.lastFrame=i,n.version!==t.version&&r>0&&(e.activeTexture(e.TEXTURE0+m.bones),e.bindTexture(e.TEXTURE_2D,n.texture),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,4,r,e.RGBA,e.FLOAT,t.boneMatrices),n.version=t.version),n.texture}animations(t){let i=this.#l.get(t);if(!i){let r=Math.max(1,Math.ceil(t.data.length/4/2048)),n=t.data;n.length!==2048*r*4&&(n=new Float32Array(2048*r*4),n.set(t.data)),i=this.dataTexture(2048,r,n),this.#l.set(t,i);let s=this.#e,o=i;t.onDispose(()=>{this.#l.get(t)===o&&(s.deleteTexture(o),this.#l.delete(t))})}return i}applySampler(t,i){let e=this.#e,r=w(s=>s==="clamp"?e.CLAMP_TO_EDGE:s==="mirror"?e.MIRRORED_REPEAT:e.REPEAT,"wrap");e.texParameteri(t,e.TEXTURE_WRAP_S,r(i.wrapS)),e.texParameteri(t,e.TEXTURE_WRAP_T,r(i.wrapT)),e.texParameteri(t,e.TEXTURE_MAG_FILTER,i.magFilter==="nearest"?e.NEAREST:e.LINEAR);let n=i.mipmaps?i.minFilter==="nearest"?e.NEAREST_MIPMAP_LINEAR:e.LINEAR_MIPMAP_LINEAR:i.minFilter==="nearest"?e.NEAREST:e.LINEAR;e.texParameteri(t,e.TEXTURE_MIN_FILTER,n),this.#d&&i.anisotropy>1&&e.texParameterf(t,this.#d.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(i.anisotropy,this.#R))}image(t,i,e){let r=this.#e;if(fe(i))return r.texImage2D(t,0,e,i.width,i.height,0,r.RGBA,r.UNSIGNED_BYTE,i.data),Math.max(i.width,i.height);r.texImage2D(t,0,e,r.RGBA,r.UNSIGNED_BYTE,i);let n=i;return Math.max(n.videoWidth??n.width??1,n.videoHeight??n.height??1)}textureEntry(t){let i=this.#c.get(t);if(!i){let e=this.#e.createTexture();if(!e)throw new p("WORLD3D_CONTEXT_LOST","createTexture");let r={texture:e,version:-1,maxMip:0,unsubscribe:t.onDispose(()=>{this.#c.delete(t)&&this.#e.deleteTexture(e)})};this.#c.set(t,i=r)}return i}drawing;#p;clearTexture(){if(this.#p)return this.#p;let t=this.#e,i=t.createTexture();if(!i)throw new p("WORLD3D_CONTEXT_LOST","createTexture");return t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(4)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),this.#p=i}bindTexture(t,i){let e=this.#e;if(i.source instanceof N){let n=i.source===this.drawing?void 0:this.target(i.source).color;e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,n??this.clearTexture());return}let r=this.textureEntry(i);e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,r.texture),r.version!==i.version&&(e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,i.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE),W(i.source)?(this.compressedImage(i.source,i.colorSpace==="srgb"),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,i.source.levels.length-1)):(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,1e3),this.image(e.TEXTURE_2D,i.source,i.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8),i.mipmaps&&e.generateMipmap(e.TEXTURE_2D)),this.applySampler(e.TEXTURE_2D,i),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),r.version=i.version)}compressedFormat(t,i){let e=this.#e,n={bc1:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33777,35917],bc3:[["WEBGL_compressed_texture_s3tc","WEBGL_compressed_texture_s3tc_srgb"],33779,35919],bc7:[["EXT_texture_compression_bptc"],36492,36493],"etc2-rgb8":[["WEBGL_compressed_texture_etc"],37492,37493],"etc2-rgba8":[["WEBGL_compressed_texture_etc"],37496,37497],"astc-4x4":[["WEBGL_compressed_texture_astc"],37808,37840]}[t];if(!n)return;let s=n[0].length===2?[n[0][i?1:0]]:n[0];for(let o of s)if(!e.getExtension(o))return;return i?n[2]:n[1]}compressedImage(t,i,e=this.#e.TEXTURE_2D){let r=this.#e,n=this.compressedFormat(t.format,i);if(n===void 0)throw new p("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let s=t.width,o=t.height;t.levels.forEach((a,f)=>{r.compressedTexImage2D(e,f,n,s,o,0,a),s=Math.max(1,s>>1),o=Math.max(1,o>>1)})}bindCube(t,i){let e=this.#e,r=this.textureEntry(i);if(e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_CUBE_MAP,r.texture),r.version===i.version)return r.maxMip;e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);let n=i.faces[0];if(W(n)){let o=i.faces.filter(W);if(o.length!==6||o.some(a=>a.format!==n.format||a.width!==n.width||a.height!==n.width||a.levels.length!==n.levels.length))throw new p("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");return o.forEach((a,f)=>this.compressedImage(a,i.colorSpace==="srgb",e.TEXTURE_CUBE_MAP_POSITIVE_X+f)),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.levels.length-1),this.applySampler(e.TEXTURE_CUBE_MAP,i),r.maxMip=n.levels.length-1,r.version=i.version,r.maxMip}let s=1;return i.faces.forEach((o,a)=>{s=this.image(e.TEXTURE_CUBE_MAP_POSITIVE_X+a,o,i.colorSpace==="srgb"?e.SRGB8_ALPHA8:e.RGBA8)}),i.mipmaps&&e.generateMipmap(e.TEXTURE_CUBE_MAP),this.applySampler(e.TEXTURE_CUBE_MAP,i),r.maxMip=i.mipmaps?Math.floor(Math.log2(s)):0,r.version=i.version,r.maxMip}target(t,i=!1){let e=this.#e;if(t.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let r=this.#u.get(t);if(r&&r.version===t.version)return r;if(t.width>this.#v||t.height>this.#v)throw new p("WORLD3D_BUDGET","render target size");let n=!r;if(!r){let c=e.createFramebuffer(),l=e.createTexture();if(!c||!l)throw c&&e.deleteFramebuffer(c),l&&e.deleteTexture(l),new p("WORLD3D_CONTEXT_LOST","createFramebuffer");r={framebuffer:c,color:l,depth:void 0,depthTexture:void 0,version:-1,unsubscribe:t.onDispose(()=>this.releaseTarget(t))},this.#u.set(t,r)}let s=e.getParameter(e.DRAW_FRAMEBUFFER_BINDING),o=e.getParameter(e.TEXTURE_BINDING_2D),a=e.getParameter(e.RENDERBUFFER_BINDING),f=r.color,u=w(c=>{e.bindTexture(e.TEXTURE_2D,f),c?e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,t.width,t.height,0,e.RGBA,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,i?e.RGBA8:e.SRGB8_ALPHA8,t.width,t.height,0,e.RGBA,e.UNSIGNED_BYTE,null)},"storeColor");try{let c=t.format==="rgba16f"&&this.#h;if(u(c),this.applySampler(e.TEXTURE_2D,t.texture),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,r.framebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r.color,0),t.depthTexture){if(r.depthTexture??=e.createTexture()??void 0,!r.depthTexture)throw new p("WORLD3D_CONTEXT_LOST","createTexture");e.bindTexture(e.TEXTURE_2D,r.depthTexture),e.texImage2D(e.TEXTURE_2D,0,e.DEPTH_COMPONENT24,t.width,t.height,0,e.DEPTH_COMPONENT,e.UNSIGNED_INT,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,r.depthTexture,0)}else if(t.depth){if(r.depth??=e.createRenderbuffer()??void 0,!r.depth)throw new p("WORLD3D_CONTEXT_LOST","createRenderbuffer");e.bindRenderbuffer(e.RENDERBUFFER,r.depth),e.renderbufferStorage(e.RENDERBUFFER,e.DEPTH_COMPONENT24,t.width,t.height),e.framebufferRenderbuffer(e.DRAW_FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,r.depth)}let l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(!l&&c&&!e.isContextLost()&&(this.#h=!1,u(!1),l=e.checkFramebufferStatus(e.DRAW_FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE),!l&&!e.isContextLost())throw new p("WORLD3D_RESOURCE_FAILED","render target is incomplete");return r.version=t.version,r}catch(c){throw n&&(r.unsubscribe(),this.releaseTarget(t)),c}finally{e.bindFramebuffer(e.DRAW_FRAMEBUFFER,s),e.bindTexture(e.TEXTURE_2D,o),e.bindRenderbuffer(e.RENDERBUFFER,a)}}releaseTarget(t){let i=this.#u.get(t),e=this.#e;i&&(this.#u.delete(t),e.deleteFramebuffer(i.framebuffer),e.deleteTexture(i.color),i.depth&&e.deleteRenderbuffer(i.depth),i.depthTexture&&e.deleteTexture(i.depthTexture))}prune(t){if(t%$!==0)return;let i=this.#e;for(let[e,r]of this.#a)t-r.lastFrame<$||(i.deleteBuffer(r.matrices.buffer),r.colors&&i.deleteBuffer(r.colors.buffer),r.animation&&i.deleteBuffer(r.animation.buffer),i.deleteVertexArray(r.vao),this.#a.delete(e));for(let[e,r]of this.#f)t-r.lastFrame<$||(i.deleteTexture(r.texture),this.#f.delete(e))}reset(){this.#n="lost",this.#r.clear(),this.#p=void 0,this.drawing=void 0;for(let t of this.#t.values())t.unsubscribe();for(let t of this.#c.values())t.unsubscribe();for(let t of this.#u.values())t.unsubscribe();this.#o.clear(),this.#t.clear(),this.#a.clear(),this.#c.clear(),this.#f.clear(),this.#u.clear(),this.#l.clear()}dispose(){let t=this.#e;this.#n="disposed";for(let{program:i,shaders:e}of this.#r.values()){for(let r of e)t.deleteShader(r);t.deleteProgram(i)}this.#r.clear();for(let i of[...this.#t.keys()])this.#t.get(i).unsubscribe(),this.releaseGeometry(i);for(let i of this.#c.values())i.unsubscribe(),t.deleteTexture(i.texture);for(let i of this.#a.values())t.deleteBuffer(i.matrices.buffer),i.colors&&t.deleteBuffer(i.colors.buffer),i.animation&&t.deleteBuffer(i.animation.buffer),t.deleteVertexArray(i.vao);for(let i of this.#l.values())t.deleteTexture(i);this.#l.clear();for(let i of this.#f.values())t.deleteTexture(i.texture);for(let i of[...this.#u.keys()])this.#u.get(i).unsubscribe(),this.releaseTarget(i);for(let i of this.#o.values())t.deleteProgram(i.program);this.#p&&t.deleteTexture(this.#p),this.#p=void 0,this.drawing=void 0,this.#o.clear(),this.#c.clear(),this.#a.clear(),this.#f.clear()}};var d=Object.freeze({normal:1,tangent:2,uv:4,color:8,skin:16,morph:32,morphNormals:64,instancing:128,instanceColor:256,receiveShadow:512,fog:1024,toneMapped:2048,environment:4096,points:8192,depthOnly:16384,linearOutput:32768,mapFromTarget:65536,uv1:131072,occlusionSecond:262144,emissiveSecond:524288,lightSecond:1048576,transmission:2097152,skinInstancing:4194304,gpuParticles:8388608,softDepth:16777216,alphaToCoverage:33554432}),Ne=new Float32Array([1,0,0,0,1,0,0,0,1]);function Fe(h,t,i){let e=w(s=>(t&s)!==0,"has"),r=e(d.uv),n=[];if(i?n.push("DEPTH_ONLY"):n.push(h.shading==="unlit"?"SHADING_UNLIT":h.shading==="lambert"?"SHADING_LAMBERT":h.shading==="phong"?"SHADING_PHONG":h.shading==="toon"?"SHADING_TOON":h.shading==="matcap"?"SHADING_MATCAP":"SHADING_STANDARD"),e(d.normal)&&n.push("USE_NORMAL"),e(d.skin)&&n.push("USE_SKINNING"),e(d.morph)&&n.push("USE_MORPH"),e(d.morphNormals)&&(!i||h.shader?.glslVertex!==void 0)&&n.push("USE_MORPH_NORMALS"),e(d.instancing)&&n.push("USE_INSTANCING"),e(d.skinInstancing)&&n.push("USE_SKIN_INSTANCING"),e(d.gpuParticles)&&!i&&n.push("GPU_PARTICLES"),e(d.softDepth)&&n.push("USE_SOFT_DEPTH"),e(d.points)&&n.push("POINTS"),h.screenSpace?n.push("SCREEN_SPACE"):h.billboard&&n.push("BILLBOARD"),r&&h.map&&(n.push("USE_MAP"),e(d.mapFromTarget)&&n.push("MAP_FROM_TARGET")),r&&h.splat&&!i&&n.push("USE_SPLAT"),h.alphaMode==="mask"&&(n.push("ALPHA_MASK"),!i&&e(d.alphaToCoverage)&&n.push("ALPHA_TO_COVERAGE")),h.alphaMode==="blend"&&(n.push("ALPHA_BLEND"),!i&&h.blending==="premultiplied"&&n.push("PREMULTIPLIED_ALPHA")),e(d.color)&&n.push("USE_VERTEX_COLOR"),!i){let s=h.shading!=="unlit"&&h.shading!=="matcap";e(d.instanceColor)&&n.push("USE_INSTANCE_COLOR"),s&&r&&h.normalMap&&(n.push("USE_NORMAL_MAP"),e(d.tangent)&&n.push("USE_TANGENT")),s&&r&&h.metallicRoughnessMap&&h.shading==="standard"&&n.push("USE_MR_MAP");let o=e(d.occlusionSecond),a=e(d.emissiveSecond);s&&(r||o)&&h.occlusionMap&&(n.push("USE_AO_MAP"),o&&n.push("AO_UV1")),(r||a)&&h.emissiveMap&&h.shading!=="matcap"&&(n.push("USE_EMISSIVE_MAP"),a&&n.push("EMISSIVE_UV1")),s&&h.lightMap&&(r||e(d.lightSecond))&&(n.push("USE_LIGHT_MAP"),e(d.lightSecond)&&n.push("LIGHT_UV1")),h.flatShading&&n.push("FLAT_SHADED"),h.side==="double"&&n.push("DOUBLE_SIDED"),s&&e(d.receiveShadow)&&n.push("RECEIVE_SHADOW"),s&&e(d.environment)&&n.push("USE_ENVIRONMENT"),e(d.fog)&&h.fog&&n.push("USE_FOG"),e(d.toneMapped)&&h.toneMapped&&n.push("TONE_MAPPED"),e(d.linearOutput)&&n.push("LINEAR_OUTPUT"),e(d.transmission)&&h.shading==="standard"&&n.push("USE_TRANSMISSION"),h.reflectionMap&&h.shading==="standard"&&n.push("USE_REFLECTION_MAP")}return n}w(Fe,"buildMaterialDefinesWebGL23D");function Le(h,t,i,e,r,n){t.uColor&&h.uniform4f(t.uColor,r.color[0],r.color[1],r.color[2],r.opacity),t.uAlphaCutoff&&h.uniform1f(t.uAlphaCutoff,r.alphaCutoff);let s=t["uCustom[0]"]??t.uCustom;if(s&&r.shader&&h.uniform4fv(s,r.shader.uniforms),t.uMap&&r.map&&i.bindTexture(m.map,r.map),t.uUvTransform){let f=r.map;if(f?.hasTransform){let u=Math.cos(f.rotation),c=Math.sin(f.rotation),l=e;l[0]=u*f.repeat[0],l[1]=c*f.repeat[0],l[2]=0,l[3]=-c*f.repeat[1],l[4]=u*f.repeat[1],l[5]=0,l[6]=f.offset[0],l[7]=f.offset[1],l[8]=1,h.uniformMatrix3fv(t.uUvTransform,!1,l)}else h.uniformMatrix3fv(t.uUvTransform,!1,Ne)}if(t.uSprite&&h.uniform4f(t.uSprite,r.rotation,r.sizeAttenuation?1:0,0,0),t.uPointSize&&h.uniform2f(t.uPointSize,r.pointSize,r.sizeAttenuation?1:0),n)return;let o=r.emissiveIntensity;t.uEmissive&&h.uniform3f(t.uEmissive,r.emissive[0]*o,r.emissive[1]*o,r.emissive[2]*o),t.uClearcoat&&h.uniform2f(t.uClearcoat,r.clearcoat,r.clearcoatRoughness),t.uSurface&&h.uniform4f(t.uSurface,r.metallic,r.roughness,r.normalScale,r.occlusionStrength),t.uSpecular&&h.uniform4f(t.uSpecular,r.specular[0],r.specular[1],r.specular[2],r.shading==="toon"?r.toonSteps:r.shininess),t.uEnvironmentScale&&h.uniform1f(t.uEnvironmentScale,r.environmentIntensity),t.uNormalMap&&r.normalMap&&i.bindTexture(m.normalMap,r.normalMap),t.uMetallicRoughnessMap&&r.metallicRoughnessMap&&i.bindTexture(m.metallicRoughnessMap,r.metallicRoughnessMap),t.uOcclusionMap&&r.occlusionMap&&i.bindTexture(m.occlusionMap,r.occlusionMap),t.uEmissiveMap&&r.emissiveMap&&i.bindTexture(m.emissiveMap,r.emissiveMap),t.uLightMap&&r.lightMap&&i.bindTexture(m.lightMap,r.lightMap),t.uReflectionMap&&r.reflectionMap&&i.bindTexture(m.reflectionMap,r.reflectionMap);let a=r.splat;if(t.uSplatRepeat&&a){let f=w(u=>a.layers[u]??a.layers[0],"layer");i.bindTexture(m.map,f(0)),i.bindTexture(m.emissiveMap,f(1)),i.bindTexture(m.occlusionMap,f(2)),i.bindTexture(m.metallicRoughnessMap,f(3)),i.bindTexture(m.lightMap,a.weights),h.uniform4f(t.uSplatRepeat,a.repeat[0]??1,a.repeat[1]??1,a.repeat[2]??1,a.repeat[3]??1)}t.uSoftness&&h.uniform1f(t.uSoftness,r.softness),t.uReflection&&h.uniform2f(t.uReflection,r.reflectionStrength,r.reflectionDistortion),t.uSheen&&h.uniform4f(t.uSheen,r.sheenColor[0]*r.sheen,r.sheenColor[1]*r.sheen,r.sheenColor[2]*r.sheen,r.sheenRoughness),t.uExtra&&h.uniform2f(t.uExtra,r.lightMapIntensity,r.transmission),t.uRefraction&&h.uniform4f(t.uRefraction,r.ior,r.thickness,Number.isFinite(r.attenuationDistance)?r.attenuationDistance:0,0),t.uAttenuation&&h.uniform3f(t.uAttenuation,r.attenuationColor[0],r.attenuationColor[1],r.attenuationColor[2])}w(Le,"applyMaterialWebGL23D");function Oe(h,t,i){if(!i&&(h.layers&t.layerMask)===0)return!1;for(let e=h;e;e=e.parent)if(t.hidden.includes(e))return!1;return!0}w(Oe,"includesReflectionMesh");var Be=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function ee(h,t,i,e){return(h?d.fog:0)|(t!=="none"?d.toneMapped:0)|(i?d.environment:0)|(e?d.linearOutput:0)}w(ee,"colorProgramFlags");var Xe=`#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
out vec4 outColor;
void main() {
    gl_FragDepth = texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r;
    outColor = vec4(0.0);
}`,Ge=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uSource;
out vec4 outColor;
void main() {
    outColor = texture(uSource, vUv);
}`,te=class{static{w(this,"WebGL2Renderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=J();viewport;autoClear=!0;presentationResize;#e=!1;#o;#r;#n;#t;#a="main";#l;#c=new WeakSet;#f=-1;#u="none";#d;#R=[];#v={fog:!1,environment:void 0};info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#h;#V=J();#p=new Map;#M;#s;#N;#O;#ie;#m=new de;#x=new Float32Array(he);#L=new Map;#i;#_=null;#b=null;#P;#I;#E;#B=!1;#Z;#y=0;#k=!1;#g=!1;#U;#X="";#G="";#z;#A;#S;#H=!1;#Y;#$=new Float32Array(16);#W=new Float32Array(9);#j=new Float32Array(16);#re=new Int32Array(B);#ne=new Float32Array(B);#q;#K;constructor(t){let i=t?.canvas;if(!i||typeof i.getContext!="function")throw new p("WORLD3D_INPUT_INVALID","canvas");if(t.presentationResize!==void 0&&t.presentationResize!=="direct"&&t.presentationResize!=="stable")throw new p("WORLD3D_INPUT_INVALID","presentation resize");this.presentationResize=t.presentationResize??"direct",this.#ie=t,this.#N=t.alpha??!1;let e=i.getContext("webgl2",{alpha:this.#N,antialias:t.antialias??!0,depth:!0,stencil:!1,premultipliedAlpha:!0,powerPreference:t.powerPreference??"high-performance",preserveDrawingBuffer:t.preserveDrawingBuffer??!1});if(!e)throw new p("WORLD3D_CONTEXT_UNAVAILABLE","webgl2");this.canvas=i,this.#s=e,this.#O=typeof e.getContextAttributes=="function"&&e.getContextAttributes()?.antialias===!0,this.#t=new H(e),this.toneMapping=t.toneMapping??"aces",this.exposure=t.exposure??1,this.shadowsEnabled=t.shadows??!0,this.#Z=Math.min(t.shadowAtlasSize??2048,e.getParameter(e.MAX_TEXTURE_SIZE)),this.#i=new G(e),this.#q=r=>{r.preventDefault(),this.#k=!0,this.#i.reset(),this.#t.reset(!0),this.#c=new WeakSet,t.onContextLost?.()},this.#K=()=>{this.#i.reset(),this.#i=new G(e),this.#n?.dispose(!0),this.#n=void 0,this.#h=this.#M=void 0,this.#p.clear(),this.clearMaterialPrograms(),this.#_=this.#b=null,this.#T=null,this.#P=this.#I=void 0,this.#E=void 0,this.#B=!1,this.#w=void 0,this.resetState(),this.#k=!1,t.onContextRestored?.()},i.addEventListener("webglcontextlost",this.#q),i.addEventListener("webglcontextrestored",this.#K)}get isContextLost(){return this.#k||this.#s.isContextLost()}async preparePrograms(t,i={}){if(this.#g)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","program preparation");let e=[];for(let r of t){let{mesh:n,material:s,reflection:o}=r,a=o?.target??r.target;if(o&&r.target&&o.target!==r.target)throw new p("WORLD3D_INPUT_INVALID","reflection program target");let f,u;if(n===void 0){if(!("geometry"in r)||!(r.geometry instanceof Y)||!(s instanceof z)||o!==void 0||r.receiveShadow!==void 0&&typeof r.receiveShadow!="boolean")throw new p("WORLD3D_INPUT_INVALID","plain program preparation input");f=r.geometry,u=r.receiveShadow??!0}else{if("geometry"in r)throw new p("WORLD3D_INPUT_INVALID","mixed program preparation input");f=n.geometry}if(f.isDisposed||s.isDisposed||a?.isDisposed)throw new p("WORLD3D_DISPOSED","program preparation input");let c=r.pass??"color";if(c!=="color"&&c!=="shadow"&&c!=="depth-prepass")throw new p("WORLD3D_INPUT_INVALID","program preparation pass");let l=this.shadowsEnabled&&(o?.shadows??!0);if(o&&n&&(c==="shadow"&&!l||!Oe(n,o,c==="shadow")))continue;let E=!o&&this.postProcess.enabled,T=E&&c==="color"&&V(s),_=E?"none":q(K(this.toneMapping,this.postProcess.enabled,o),a),g=!o&&(E&&!T?this.postProcess.msaa:!a&&this.#O&&!(this.presentationResize==="stable"&&this.#o)),v=c==="color"?ee(r.fog===!0,_,r.environment===!0,T?!!a:E||!!a)|(r.receiveShadows&&(!o||l)?d.receiveShadow:0)|(r.softDepth?d.softDepth:0)|(r.transmission?d.transmission:0)|(g?d.alphaToCoverage:0):d.depthOnly,b=f.morphTargets,A=b.length?b.some(x=>x.normal)?2:1:0,M=this.meshProgramVariant(n,f,s,v,A,u);if(e.push(this.programRequest(s,M)),n&&i.includeAutoInstancing&&this.autoInstancing){n.updateWorldMatrix();let x=c==="shadow";ce(n,s,x)&&(!x||l&&n.castShadow)&&(c==="color"||f.topology==="triangles")&&(c!=="depth-prepass"||s.depthWrite)&&e.push(this.programRequest(s,M|d.instancing))}}await this.#i.preparePrograms(e)}async prepareGeometries(t,i={}){let e=this.#s,r=this.#i,n=w(()=>{if(this.#g)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost||this.#i!==r)throw new p("WORLD3D_CONTEXT_LOST","geometry preparation")},"requireCurrent");if(n(),!Array.isArray(t)||!i||typeof i!="object")throw new p("WORLD3D_INPUT_INVALID","geometry preparation");if(t.length>16384)throw new p("WORLD3D_BUDGET","geometry preparation list");let{budgetMs:s=4,maxPerSlice:o=16,signal:a}=i;if(!Number.isFinite(s)||s<.25||s>16||!Number.isInteger(o)||o<1||o>64||a!==void 0&&(!a||typeof a!="object"||typeof a.aborted!="boolean"))throw new p("WORLD3D_INPUT_INVALID","geometry preparation options");let f=w(()=>{if(n(),a?.aborted)throw new p("WORLD3D_RESOURCE_FAILED","geometry preparation cancelled",a.reason)},"check");f();let u=new Set;for(let E of t){if(!(E instanceof Y))throw new p("WORLD3D_INPUT_INVALID","geometry preparation input");if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");u.add(E)}let c=[...u],l=0;for(;l<c.length;){await new Promise(R=>setTimeout(R,0)),f();let E=performance.now(),T=Math.min(c.length,l+o),_=e.getParameter(e.VERTEX_ARRAY_BINDING),g=e.getParameter(e.ARRAY_BUFFER_BINDING),v=c.slice(l,T).some(R=>R.morphTargets.length>0),b=e.TEXTURE0+m.morph,A,M=null,x=!1;try{v&&(A=e.getParameter(e.ACTIVE_TEXTURE),x=e.getParameter(e.UNPACK_FLIP_Y_WEBGL),e.activeTexture(b),M=e.getParameter(e.TEXTURE_BINDING_2D),e.activeTexture(A));do{f();let R=c[l];if(R.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input");r.geometry(R),l++,f()}while(l<T&&performance.now()-E<s)}finally{!this.#g&&this.#i===r&&!this.isContextLost&&(e.bindVertexArray(_&&e.isVertexArray(_)?_:null),e.bindBuffer(e.ARRAY_BUFFER,g&&e.isBuffer(g)?g:null),A!==void 0&&(e.activeTexture(b),e.bindTexture(e.TEXTURE_2D,M&&e.isTexture(M)?M:null),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,x),e.activeTexture(A)))}}f();for(let E of c)if(E.isDisposed)throw new p("WORLD3D_DISPOSED","geometry preparation input")}get context(){return this.#s}get renderSize(){return this.#o??{width:this.canvas.width,height:this.canvas.height}}resizeOutput(t,i){let e=this.renderSize;return e.width===t&&e.height===i?!1:(this.presentationResize==="stable"&&this.#e?this.#o=Object.freeze({width:t,height:i}):(this.canvas.width!==t&&(this.canvas.width=t),this.canvas.height!==i&&(this.canvas.height=i)),!0)}setSize(t,i,e=1){let r=Math.max(1,Math.floor(t*e)),n=Math.max(1,Math.floor(i*e));if(!Number.isFinite(r)||!Number.isFinite(n))throw new p("WORLD3D_INPUT_INVALID","size");this.resizeOutput(r,n)}resizeToDisplaySize(t=1){let i=this.canvas;if(typeof i.clientWidth!="number")return!1;let e=Math.max(1,Math.floor(i.clientWidth*t)),r=Math.max(1,Math.floor(i.clientHeight*t));return this.resizeOutput(e,r)}get autoInstancing(){return this.#m.autoInstanceThreshold>1}set autoInstancing(t){this.#m.autoInstanceThreshold=t?8:0}get tiledLights(){return this.#m.tiledLights}set tiledLights(t){this.#m.tiledLights=!!t}#Q=new Float32Array(O.width*O.rows*4);#T=null;bindTiledLights(t,i,e,r,n){let s=this.#s,o=Ee(this.#x,this.#Q,this.#m.tiledPointLights,t.viewProjectionMatrix,i,e,!1,r,n);s.activeTexture(s.TEXTURE0+m.tiledLights),this.#T?s.bindTexture(s.TEXTURE_2D,this.#T):(this.#T=s.createTexture(),s.bindTexture(s.TEXTURE_2D,this.#T),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.texImage2D(s.TEXTURE_2D,0,s.RGBA32F,O.width,O.rows,0,s.RGBA,s.FLOAT,this.#Q)),o>0&&s.texSubImage2D(s.TEXTURE_2D,0,0,0,O.width,O.rows,s.RGBA,s.FLOAT,this.#Q),this.info.lightsTiled=o}measureFrame(t,i){if(this.#g)throw new p("WORLD3D_DISPOSED","renderer");return this.#t.capture(t,i?.gpuTiming===!0)}pollFrameTimings(){this.#t.poll()}render(t,i,e){if(!e&&this.presentationResize==="stable"&&this.#o){let{width:n,height:s}=this.#o;if(n!==this.canvas.width||s!==this.canvas.height){let o=this.#r??=new N(n,s,{name:"world3d.presentation"});return o.setSize(n,s),this.renderMeasuredView(t,i,o,"main")}this.#r?.dispose(),this.#r=void 0}let r=this.renderMeasuredView(t,i,e,e!==void 0&&this.#l===e?"reflection":e?"offscreen":"main");return!e&&r&&(this.#e=!0),r}renderReflection(t,i,e){let r=this.#l;this.#l=e;try{return this.recordReflection(e,this.render(t,i,e))}finally{this.#l=r}}renderReflectionPass(t,i,e){return this.recordReflection(e.target,this.renderMeasuredView(t,i,e.target,"reflection",e))}recordReflection(t,i){return i&&(this.#c.add(t),this.#t.recordReflection("rendered")),i}reuseReflection(t){return this.#g||this.isContextLost||!this.#c.has(t)?!1:(this.#t.recordReflection("reused"),!0)}renderMeasuredView(t,i,e,r,n){if(this.#g)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)return!1;let s=this.#t.beginView(),o=!n&&this.postProcess.enabled;if(s<0)return this.renderOutput(t,i,e,o,n);let a=performance.now(),f=this.#f,u=this.#a;this.#f=s,this.#a=r;try{return this.renderOutput(t,i,e,o,n)}finally{this.#f=f,this.#a=u,this.#t.endView(a)}}isPresentationTarget(t){return t!==void 0&&t===this.#r}renderOutput(t,i,e,r,n){let s=r?this.renderPost(t,i,e):this.renderView(t,i,e,"color",n);return s&&e&&this.isPresentationTarget(e)&&this.presentStableOutput(e),s}presentStableOutput(t){let i=this.#s,e=i.drawingBufferWidth,r=i.drawingBufferHeight,n=this.#i.target(t,!0).color,s=this.#i.program("presentation/encoded",()=>({vertex:I,fragment:Ge})),o=this.#t.begin(this.#a,this.#f,"postprocess",e,r);try{i.bindFramebuffer(i.FRAMEBUFFER,null),i.viewport(0,0,e,r),i.disable(i.DEPTH_TEST),i.disable(i.CULL_FACE),i.disable(i.BLEND),i.disable(i.SCISSOR_TEST),i.depthMask(!1),i.colorMask(!0,!0,!0,!0),i.useProgram(s.program),i.bindVertexArray(this.#b??=i.createVertexArray()),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,n),s.uniforms.uSource&&i.uniform1i(s.uniforms.uSource,0),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null),this.info.drawCalls++,this.info.triangles++,this.info.programs=this.#i.counts.programs,this.#t.record(1,1)}finally{this.#t.end(o),this.resetState()}}renderView(t,i,e,r="color",n){let s=this.#i,o=s.drawing;s.drawing=e;try{return this.drawView(t,i,e,r,n)}finally{s.drawing=o}}drawView(t,i,e,r,n){if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let s=this.#s,o=this.#m,a=this.info,f=this.#d;this.#d=void 0;let u=this.#u=q(K(this.toneMapping,this.postProcess.enabled,n),e);o.build(t,i,n),a.frame=o.frame,a.drawCalls=a.triangles=0,a.visited=o.stats.visited,a.culled=o.stats.culled,a.lightsDropped=o.stats.lightsDropped,this.resetState(),this.bindFrameBlock(),this.renderShadows(i,this.shadowsEnabled&&(n?.shadows??!0)),this.#B=o.transparent.some(b=>b.material.softness>0)&&this.renderSceneDepth(i,e);let c=this.viewport,l=e?.width??s.drawingBufferWidth,E=e?.height??s.drawingBufferHeight,T=c?Math.max(Math.round(c[2]*l),1):l,_=c?Math.max(Math.round(c[3]*E),1):E,g=this.#t.begin(this.#a,this.#f,r,l,E);try{if(e){let S=this.#i.target(e,this.isPresentationTarget(e));s.bindFramebuffer(s.FRAMEBUFFER,this.#M??S.framebuffer),s.viewport(0,0,e.width,e.height)}else s.bindFramebuffer(s.FRAMEBUFFER,null),s.viewport(0,0,s.drawingBufferWidth,s.drawingBufferHeight);this.#D=e!==void 0&&!this.isPresentationTarget(e);let b=t.background;s.depthMask(!0),this.#A=!0;let A=this.#D?S=>S:se;if(Array.isArray(b)?s.clearColor(A(b[0]),A(b[1]),A(b[2]),1):s.clearColor(0,0,0,(this.#D||this.#N)&&!b?0:1),s.clear(this.autoClear?s.COLOR_BUFFER_BIT|s.DEPTH_BUFFER_BIT:s.DEPTH_BUFFER_BIT),c){let S=Math.round(c[0]*l),P=Math.round(c[1]*E);s.viewport(S,P,T,_),s.enable(s.SCISSOR_TEST),s.scissor(S,P,T,_)}let M=0;this.#te=t.environment,t.environment&&(M=this.#i.bindCube(m.environment,t.environment)),pe(this.#x,t,i,o,this.#ee,{exposure:this.exposure,toneMapping:u,environmentMaxMip:M}),this.#x[Q.clipInfo+2]=c?c[2]:1,this.#x[Q.clipInfo+3]=c?c[3]:1,this.bindTiledLights(i,T,_,c?Math.round(c[0]*l):0,c?Math.round(c[1]*E):0),this.uploadFrameBlock();let x=ee(!!t.fog,u,!!t.environment,this.#D)|((e?this.#M!==void 0:this.#O)?d.alphaToCoverage:0),R=w(S=>!f||!V(S.material)?!0:(f.push(S),!1),"drawn");f&&(this.#v={fog:!!t.fog,environment:t.environment});for(let S of o.opaque)R(S)&&this.draw(S,x);b instanceof le&&this.drawSkybox(b,t.backgroundIntensity,i),this.#C=!1;for(let S of o.transparent)if(S.material.transmission>0&&S.material.shading==="standard"&&!(f&&V(S.material))){this.#C=this.grabScene(e);break}for(let S of o.transparent)R(S)&&this.draw(S,x);this.#C=!1,s.bindVertexArray(null),c&&s.disable(s.SCISSOR_TEST),e&&s.bindFramebuffer(s.FRAMEBUFFER,null)}finally{this.#S!==!1&&!s.isContextLost()&&s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),this.#S=!1,this.#t.end(g)}this.#i.prune(o.frame);let v=this.#i.counts;return a.programs=v.programs,a.geometries=v.geometries,a.textures=v.textures,a.shadowMaps=this.#y,!0}renderPost(t,i,e){let r=this.#s;if(e?.isDisposed)throw new p("WORLD3D_DISPOSED","render target");let n=e?e.width:r.drawingBufferWidth,s=e?e.height:r.drawingBufferHeight,o=this.#n??=new k(r,this.#i);if(o.scene.setSize(Math.max(n,1),Math.max(s,1)),this.isContextLost)return!1;this.#i.target(o.scene);let a=this.postProcess.msaa?this.multisample(o.scene.width,o.scene.height,this.#i.floatTargets?r.RGBA16F:r.SRGB8_ALPHA8):void 0;this.info.postSamples=a?.samples??1;let f;if(ve(this.postProcess)){o.mask.setSize(Math.max(n,1),Math.max(s,1));let _={layerMask:i.layerMask,override:t.overrideMaterial,background:t.background,shadows:this.shadowsEnabled,planes:t.clippingPlanes};i.layerMask=this.postProcess.outlineLayers,t.overrideMaterial=o.maskMaterial,t.background=[0,0,0],this.shadowsEnabled=!1;let g={...this.info};try{!this.isContextLost&&this.renderView(t,i,o.mask,"outline-mask")&&(f=this.#i.target(o.mask).color)}finally{i.layerMask=_.layerMask,t.overrideMaterial=_.override,t.background=_.background,this.shadowsEnabled=_.shadows,Object.assign(this.info,g)}}let u=this.#R;u.length=0,this.#d=u,this.#M=a?.framebuffer;let c;try{c=this.renderView(t,i,o.scene)}finally{this.#d=void 0,this.#M=void 0}if(!c)return u.length=0,!1;a&&(r.bindFramebuffer(r.READ_FRAMEBUFFER,a.framebuffer),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,this.#i.target(o.scene).framebuffer),r.blitFramebuffer(0,0,a.width,a.height,0,0,a.width,a.height,r.COLOR_BUFFER_BIT|r.DEPTH_BUFFER_BIT,r.NEAREST),r.bindFramebuffer(r.FRAMEBUFFER,null));let l=e?this.#i.target(e,this.isPresentationTarget(e)).framebuffer:null,E=this.#i.target(o.scene),T=this.#t.begin(this.#a,this.#f,"postprocess",n,s);try{let _=o.run(E.color,E.depthTexture,f,Te(i),n,s,l,e!==void 0&&!this.isPresentationTarget(e),ge(this.postProcess,a?.samples??1,this.#V),e?.format==="rgba16f"?"none":this.toneMapping,this.#b??=r.createVertexArray());this.info.drawCalls+=_,this.#t.record(_,_)}finally{this.#t.end(T)}this.resetState();try{u.length>0&&this.drawAfterPost(u,E.depthTexture,l,e,n,s)}finally{u.length=0,this.#v={fog:!1,environment:void 0}}return!0}drawAfterPost(t,i,e,r,n,s){let o=this.#s,a=this.#i,f=a.drawing,u=this.#t.begin(this.#a,this.#f,"color",n,s);a.drawing=r;try{o.bindFramebuffer(o.FRAMEBUFFER,e);let c=this.viewport,l=w(()=>{if(!c){o.viewport(0,0,n,s);return}let v=Math.round(c[0]*n),b=Math.round(c[1]*s),A=Math.max(Math.round(c[2]*n),1),M=Math.max(Math.round(c[3]*s),1);o.viewport(v,b,A,M),o.enable(o.SCISSOR_TEST),o.scissor(v,b,A,M)},"frame");if(l(),i){let v=a.program("post/scene-depth",()=>({vertex:I,fragment:Xe}));o.useProgram(v.program),o.bindVertexArray(this.#b??=o.createVertexArray()),o.disable(o.BLEND),o.disable(o.CULL_FACE),o.enable(o.DEPTH_TEST),o.depthFunc(o.ALWAYS),o.depthMask(!0),o.colorMask(!1,!1,!1,!1),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,i),v.uniforms.uDepth&&o.uniform1i(v.uniforms.uDepth,0),o.drawArrays(o.TRIANGLES,0,3),o.bindTexture(o.TEXTURE_2D,null),o.bindVertexArray(null),this.resetState(),l()}let E=this.#y>0?this.#P:this.#I??this.#P;E&&(o.activeTexture(o.TEXTURE0+m.shadow),o.bindTexture(o.TEXTURE_2D,E.texture)),this.#B&&this.#E&&(o.activeTexture(o.TEXTURE0+m.sceneDepth),o.bindTexture(o.TEXTURE_2D,this.#E.texture)),this.#T&&(o.activeTexture(o.TEXTURE0+m.tiledLights),o.bindTexture(o.TEXTURE_2D,this.#T));let{fog:T,environment:_}=this.#v;_&&a.bindCube(m.environment,_),this.#D=r!==void 0&&!this.isPresentationTarget(r),this.#C=!1;let g=ee(T,"none",_!==void 0,this.#D)|(e===null&&this.#O?d.alphaToCoverage:0);for(let v of t)this.draw(v,g);o.bindVertexArray(null),o.bindFramebuffer(o.FRAMEBUFFER,null)}finally{this.#S!==!1&&!o.isContextLost()&&o.disable(o.SAMPLE_ALPHA_TO_COVERAGE),this.#S=!1,a.drawing=f,this.#t.end(u),this.resetState()}}multisample(t,i,e){let r=this.#s,n=this.#p.get(e);if(n===void 0){n=1;try{let E=r.getInternalformatParameter(r.RENDERBUFFER,e,r.SAMPLES),T=r.getInternalformatParameter(r.RENDERBUFFER,r.DEPTH_COMPONENT24,r.SAMPLES);if(E&&T)for(let _ of E)_>n&&_<=4&&T.includes(_)&&(n=_)}catch{n=1}this.#p.set(e,n)}if(n<2)return;let s=this.#h;if(s&&s.width===t&&s.height===i&&s.samples===n&&s.format===e)return s;this.releaseMultisample();let o=r.createFramebuffer(),a=r.createRenderbuffer(),f=r.createRenderbuffer(),u={framebuffer:o,color:a,depth:f,width:t,height:i,samples:n,format:e};if(!o||!a||!f){this.releaseMultisample(u);return}let c=r.getParameter(r.RENDERBUFFER_BINDING);r.bindRenderbuffer(r.RENDERBUFFER,a),r.renderbufferStorageMultisample(r.RENDERBUFFER,n,e,t,i),r.bindRenderbuffer(r.RENDERBUFFER,f),r.renderbufferStorageMultisample(r.RENDERBUFFER,n,r.DEPTH_COMPONENT24,t,i),r.bindRenderbuffer(r.RENDERBUFFER,c),r.bindFramebuffer(r.FRAMEBUFFER,o),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.RENDERBUFFER,a),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.RENDERBUFFER,f);let l=r.checkFramebufferStatus(r.FRAMEBUFFER)===r.FRAMEBUFFER_COMPLETE;if(r.bindFramebuffer(r.FRAMEBUFFER,null),!l){this.releaseMultisample(u),r.isContextLost()||this.#p.set(e,1);return}return this.#h=u}releaseMultisample(t=this.#h){if(t===this.#h&&(this.#h=void 0),!t||this.isContextLost)return;let i=this.#s;t.framebuffer&&i.deleteFramebuffer(t.framebuffer),t.color&&i.deleteRenderbuffer(t.color),t.depth&&i.deleteRenderbuffer(t.depth)}grabScene(t){let i=this.#s,e=t?this.#M??this.#i.target(t,this.isPresentationTarget(t)).framebuffer:null,r=t?t.width:i.drawingBufferWidth,n=t?t.height:i.drawingBufferHeight,s=this.isPresentationTarget(t)?i.RGBA8:t?t.format==="rgba16f"&&this.#i.floatTargets?i.RGBA16F:i.SRGB8_ALPHA8:this.#N?i.RGBA8:i.RGB8,o=this.#w;if(i.activeTexture(i.TEXTURE0+m.sceneColor),o)i.bindTexture(i.TEXTURE_2D,o.texture);else{let a=i.createTexture(),f=i.createFramebuffer();if(!a||!f)return a&&i.deleteTexture(a),f&&i.deleteFramebuffer(f),i.activeTexture(i.TEXTURE0),!1;o=this.#w={texture:a,framebuffer:f,width:0,height:0,format:0},i.bindTexture(i.TEXTURE_2D,a),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE)}return(o.width!==r||o.height!==n||o.format!==s)&&(s===i.RGBA16F?i.texImage2D(i.TEXTURE_2D,0,s,r,n,0,i.RGBA,i.HALF_FLOAT,null):s===i.RGB8?i.texImage2D(i.TEXTURE_2D,0,s,r,n,0,i.RGB,i.UNSIGNED_BYTE,null):i.texImage2D(i.TEXTURE_2D,0,s,r,n,0,i.RGBA,i.UNSIGNED_BYTE,null),o.width=r,o.height=n,o.format=s,i.bindFramebuffer(i.FRAMEBUFFER,o.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,o.texture,0)),t?(i.bindFramebuffer(i.READ_FRAMEBUFFER,e),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,o.framebuffer),i.blitFramebuffer(0,0,r,n,0,0,r,n,i.COLOR_BUFFER_BIT,i.NEAREST),i.bindFramebuffer(i.FRAMEBUFFER,e)):(i.bindFramebuffer(i.FRAMEBUFFER,null),i.copyTexSubImage2D(i.TEXTURE_2D,0,0,0,0,0,r,n)),i.activeTexture(i.TEXTURE0),!0}#w;#C=!1;#se={};resetState(){let t=this.#s;this.#F=void 0,this.#J=void 0,this.#U=void 0,this.#X="",this.#G="",this.#z=void 0,this.#A=void 0,this.#S=void 0,this.#Y=void 0,this.#H=!1,!this.#s.isContextLost()&&(t.frontFace(t.CCW),t.depthFunc(t.LEQUAL),t.disable(t.POLYGON_OFFSET_FILL),t.disable(t.SCISSOR_TEST),t.colorMask(!0,!0,!0,!0))}bindFrameBlock(){let t=this.#s;this.#_||(this.#_=t.createBuffer(),t.bindBuffer(t.UNIFORM_BUFFER,this.#_),t.bufferData(t.UNIFORM_BUFFER,this.#x.byteLength,t.DYNAMIC_DRAW)),t.bindBufferBase(t.UNIFORM_BUFFER,0,this.#_)}uploadFrameBlock(){let t=this.#s;t.bindBuffer(t.UNIFORM_BUFFER,this.#_),t.bufferSubData(t.UNIFORM_BUFFER,0,this.#x)}#ee=new Map;createShadowAtlas(t){let i=this.#s,e=i.createTexture(),r=i.createFramebuffer();if(!e||!r)throw e&&i.deleteTexture(e),r&&i.deleteFramebuffer(r),new p("WORLD3D_CONTEXT_LOST","shadow atlas");return i.activeTexture(i.TEXTURE0+m.shadow),i.bindTexture(i.TEXTURE_2D,e),i.texStorage2D(i.TEXTURE_2D,1,i.DEPTH_COMPONENT24,t,t),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_COMPARE_FUNC,i.LEQUAL),i.bindFramebuffer(i.FRAMEBUFFER,r),i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,e,0),i.drawBuffers([i.NONE]),i.readBuffer(i.NONE),i.clearDepth(1),i.depthMask(!0),i.clear(i.DEPTH_BUFFER_BIT),i.bindFramebuffer(i.FRAMEBUFFER,null),{texture:e,framebuffer:r,size:t}}renderShadows(t,i){let e=this.#s,r=i?this.#P??=this.createShadowAtlas(this.#Z):this.#I??=this.createShadowAtlas(1);this.#y=0,e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,r.texture);let n=me(this.#x,this.#m,r.size,i,!1,this.#ee,t);if(n.length===0)return;let s=this.#f<0?void 0:this.#t.begin(this.#a,this.#f,"shadow",r.size,r.size,n.map(o=>o.tile));try{e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,r.framebuffer),e.viewport(0,0,r.size,r.size),e.depthMask(!0),this.#A=!0,e.clear(e.DEPTH_BUFFER_BIT),e.enable(e.SCISSOR_TEST),e.enable(e.POLYGON_OFFSET_FILL),e.polygonOffset(1.5,4),e.colorMask(!1,!1,!1,!1);for(let o of n){e.viewport(o.x,o.y,o.tile,o.tile),e.scissor(o.x,o.y,o.tile,o.tile),this.#j=o.matrix;for(let a of o.casters)this.drawDepth(a)}e.colorMask(!0,!0,!0,!0),e.disable(e.SCISSOR_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.shadow),e.bindTexture(e.TEXTURE_2D,r.texture),this.#y=n.length,this.#U=void 0,this.#F=void 0}finally{this.#t.end(s)}}renderSceneDepth(t,i){let e=this.#s,r=i?i.width:e.drawingBufferWidth,n=i?i.height:e.drawingBufferHeight,s=this.viewport,o=s?Math.max(Math.round(s[2]*r),1):r,a=s?Math.max(Math.round(s[3]*n),1):n,f=this.#t.begin(this.#a,this.#f,"depth-prepass",r,n);try{let u=this.#E;if(!u||u.width!==r||u.height!==n){u&&(e.deleteTexture(u.texture),e.deleteFramebuffer(u.framebuffer),this.#E=void 0);let c=e.createTexture(),l=e.createFramebuffer();if(!c||!l)return c&&e.deleteTexture(c),l&&e.deleteFramebuffer(l),!1;e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,c),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,r,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,l),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,c,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),u=this.#E={texture:c,framebuffer:l,width:r,height:n}}e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,null),e.bindFramebuffer(e.FRAMEBUFFER,u.framebuffer),s?e.viewport(Math.round(s[0]*r),Math.round(s[1]*n),o,a):e.viewport(0,0,r,n),e.depthMask(!0),this.#A=!0,e.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),this.#j=t.viewProjectionMatrix;for(let c of this.#m.opaque)c.geometry.topology==="triangles"&&c.material.depthWrite&&!c.material.billboard&&!c.material.screenSpace&&this.draw(c,0,"scene");return e.bindFramebuffer(e.FRAMEBUFFER,null),e.activeTexture(e.TEXTURE0+m.sceneDepth),e.bindTexture(e.TEXTURE_2D,u.texture),this.#U=void 0,this.#F=void 0,!0}finally{this.#t.end(f)}}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(t){let i=t.geometry,e=this.depthItem,r=i.groups;if(i.topology==="triangles")if(e.mesh=t,e.geometry=i,Array.isArray(t.material)&&r.length>0)for(let n of r)e.material=t.materialAt(n.materialIndex),e.start=n.start,e.count=n.count,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow");else e.material=t.materialAt(0),e.start=0,e.count=i.drawCount,e.material.visible&&!e.material.isDisposed&&!e.material.billboard&&this.draw(e,0,"shadow")}selectProgram(t,i){let e=this.#L.get(t.id);if(e)e.version!==t.version&&(e.version=t.version,e.variants.clear());else{let o=t.onDispose(()=>{this.#L.delete(t.id)});e={version:t.version,variants:new Map,unsubscribe:o},this.#L.set(t.id,e)}let r=e.variants.get(i);if(r)return r;let{key:n,sources:s}=this.programRequest(t,i);try{r=this.#i.program(n,s)}catch(o){if(!(o instanceof p&&o.code==="WORLD3D_SHADER_FAILED")||(i&d.depthOnly)===0||!j(t.shader?.glsl))throw o;let a=this.programRequest(t,i,!1);r=this.#i.program(a.key,a.sources)}return e.variants.set(i,r),r}programRequest(t,i,e=!0){let r=(i&d.depthOnly)!==0,n=Fe(t,i,r),s=r?e&&j(t.shader?.glsl)?t.shader?.glsl:void 0:t.shader?.glsl,o=t.shader?.glslVertex,a=r||t.shading==="unlit"||t.shading==="matcap"?void 0:t.shader?.glslNormal;return s!==void 0&&n.push("CUSTOM_FRAGMENT"),o!==void 0&&n.push("CUSTOM_VERTEX"),a!==void 0&&n.push("CUSTOM_NORMAL"),{key:n.join(" ")+(s===void 0&&o===void 0&&a===void 0?"":"|"+t.shader.key),sources:w(()=>Me(n,s,o,a),"sources")}}applyMaterial(t,i,e){Le(this.#s,t.uniforms,this.#i,this.#W,i,e)}applyState(t,i,e,r=!1){let n=this.#s;r!==this.#S&&(r?n.enable(n.SAMPLE_ALPHA_TO_COVERAGE):n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),this.#S=r);let s=i||t.side==="double"||t.billboard?"none":t.side;s!==this.#X&&(s==="none"?n.disable(n.CULL_FACE):(n.enable(n.CULL_FACE),n.cullFace(s==="back"?n.FRONT:n.BACK)),this.#X=s),e!==this.#H&&(n.frontFace(e?n.CW:n.CCW),this.#H=e);let o=t.depthTest,a=i||t.depthWrite;if(o!==this.#z&&(o?n.enable(n.DEPTH_TEST):n.disable(n.DEPTH_TEST),this.#z=o),a!==this.#A&&(n.depthMask(a),this.#A=a),i)return;let f=t.alphaMode==="blend"?t.blending:"off";f!==this.#G&&(f==="off"?n.disable(n.BLEND):(n.enable(n.BLEND),f==="additive"?n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ZERO,n.ONE):f==="multiply"?n.blendFuncSeparate(n.DST_COLOR,n.ZERO,n.ZERO,n.ONE):f==="premultiplied"?n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA):n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA)),this.#G=f);let u=t.polygonOffset;u!==this.#Y&&(u?(n.enable(n.POLYGON_OFFSET_FILL),n.polygonOffset(u[0],u[1])):n.disable(n.POLYGON_OFFSET_FILL),this.#Y=u)}meshProgramVariant(t,i,e,r,n,s=t?.receiveShadow??!0){let o=(r&d.depthOnly)!==0,a=t?.isInstanced===!0,f=t?.skeleton!==void 0&&i.getAttribute("joints")!==void 0&&i.getAttribute("weights")!==void 0;i.getAttribute("normal")&&(r|=d.normal);let u=t instanceof X&&t.skeleton===void 0;return i.getAttribute("tangent")&&!u&&(r|=d.tangent),i.getAttribute("uv1")&&!u&&(r|=d.uv1,!o&&e.occlusionMap?.channel===1&&(r|=d.occlusionSecond),!o&&e.emissiveMap?.channel===1&&(r|=d.emissiveSecond),!o&&e.lightMap?.channel===1&&(r|=d.lightSecond)),i.getAttribute("uv")&&(r|=d.uv,!o&&e.map?.source instanceof N&&(r|=d.mapFromTarget)),e.vertexColors&&i.getAttribute("color")&&!u&&(r|=d.color),f&&(r|=d.skin),n>0&&(r|=d.morph|(n===2?d.morphNormals:0)),a&&(r|=d.instancing|(t.instanceColors?d.instanceColor:0)),!f&&t instanceof X&&i.getAttribute("joints")!==void 0&&i.getAttribute("weights")!==void 0&&(r|=d.skinInstancing),a&&t instanceof ae&&(r|=d.gpuParticles),i.topology==="points"&&(r|=d.points),o||(e.softness>0||(r&=~d.softDepth),s||(r&=~d.receiveShadow),e.transmission>0||(r&=~d.transmission),e.alphaMode!=="mask"&&(r&=~d.alphaToCoverage)),r}draw(t,i,e,r){let n=e!==void 0,s=e==="shadow",o=this.#s,{mesh:a,geometry:f,material:u}=t,c=this.#i,l=c.geometry(f),E=n?d.depthOnly:i|(this.#B?d.softDepth:0)|(this.#y>0?d.receiveShadow:0)|(this.#C?d.transmission:0),T=this.meshProgramVariant(a,f,u,E,l.morph?.attributes??0);if(r)T&=~d.instancing;else if(c.hasPendingPrograms&&a instanceof ue&&u.shader===void 0&&c.canUsePreparedAlternative(this.programRequest(u,T).key,this.programRequest(u,T&~d.instancing).key)){for(let D=0;D<a.count;D++)this.draw(t,i,e,a.instanceMatrices.subarray(D*16,D*16+16));return}let _=(T&d.instancing)!==0,g=(T&d.skin)!==0,v=(T&d.skinInstancing)!==0?a:void 0,b=this.selectProgram(u,T),A=b.uniforms,M=this.#m.frame;b!==this.#U&&(o.useProgram(b.program),this.#U=b);let x=n&&u.alphaMode==="opaque"&&u.shader===void 0?this.#se:u;(b!==this.#F||x!==this.#J)&&(this.applyMaterial(b,u,n),this.#F=b,this.#J=x),n&&A.uDepthViewProjection&&o.uniformMatrix4fv(A.uDepthViewProjection,!1,this.#j);let R=r??a.matrixWorld,S=R[0]*(R[5]*R[10]-R[6]*R[9])-R[4]*(R[1]*R[10]-R[2]*R[9])+R[8]*(R[1]*R[6]-R[2]*R[5]);if(this.applyState(u,s,S<0&&!g,(T&d.alphaToCoverage)!==0),g){let D=c.bones(a.skeleton,M);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,D),A.uBindMatrix&&o.uniformMatrix4fv(A.uBindMatrix,!1,a.bindMatrix),A.uModel&&o.uniformMatrix4fv(A.uModel,!1,Be)}else{if(v){let D=c.animations(v.animations);o.activeTexture(o.TEXTURE0+m.bones),o.bindTexture(o.TEXTURE_2D,D)}if(A.uModel&&o.uniformMatrix4fv(A.uModel,!1,R),A.uNormalMatrix){if(r)for(let D=0;D<3;D++)for(let L=0;L<3;L++)this.#W[D*3+L]=R[D*4+L];else ne(this.#W,R);o.uniformMatrix3fv(A.uNormalMatrix,!1,this.#W)}}l.morph&&this.applyMorph(b,a,l),l.morph&&v&&A.uMorphCount&&o.uniform1i(A.uMorphCount,Math.min(B,v.animations.morphCount,f.morphTargets.length));let P=u.wireframe&&!s&&f.topology==="triangles"?c.wireframe(f):void 0;o.bindVertexArray(P?P.vao:_?c.instances(a,M):l.vao);let C=f.topology,F=P?o.LINES:C==="triangles"?o.TRIANGLES:C==="lines"?o.LINES:C==="line-strip"?o.LINE_STRIP:o.POINTS,U=a instanceof X?a.drawCount:_?a.count:1;if(!(U<=0)){if(P)_?o.drawElementsInstanced(F,P.count,P.type,0,U):o.drawElements(F,P.count,P.type,0);else if(l.indexed){let D=l.indexType===o.UNSIGNED_INT?4:l.indexType===o.UNSIGNED_SHORT?2:1;_?o.drawElementsInstanced(F,t.count,l.indexType,t.start*D,U):o.drawElements(F,t.count,l.indexType,t.start*D)}else _?o.drawArraysInstanced(F,t.start,t.count,U):o.drawArrays(F,t.start,t.count);this.#f>=0&&this.#t.record(1,F===o.TRIANGLES?Math.floor(t.count/3)*U:0),n||(this.info.drawCalls++,F===o.TRIANGLES&&(this.info.triangles+=t.count/3*U))}}applyMorph(t,i,e){let r=this.#s,n=t.uniforms,s=e.morph,o=i.morphWeights,a=this.#re,f=this.#ne,u=0;for(let c=0;c<o.length;c++){let l=o[c];if(l===0)continue;if(u<B){a[u]=c,f[u]=l,u++;continue}let E=0;for(let T=1;T<u;T++)Math.abs(f[T])<Math.abs(f[E])&&(E=T);Math.abs(l)>Math.abs(f[E])&&(a[E]=c,f[E]=l)}r.activeTexture(r.TEXTURE0+m.morph),r.bindTexture(r.TEXTURE_2D,s.texture),n.uMorphLayout&&r.uniform3i(n.uMorphLayout,s.vertexCount,s.width,s.attributes),n.uMorphCount&&r.uniform1i(n.uMorphCount,u),n.uMorphIndices&&r.uniform1iv(n.uMorphIndices,a),n.uMorphWeights&&r.uniform1fv(n.uMorphWeights,f)}drawSkybox(t,i,e){let r=this.#s,n=this.#i.program("skybox",()=>Pe),s=n.uniforms;if(r.useProgram(n.program),this.#U=n,this.#F=void 0,this.#i.bindCube(m.environment,t),!re(this.#$,e.viewProjectionMatrix))return;s.uInverseViewProjection&&r.uniformMatrix4fv(s.uInverseViewProjection,!1,this.#$),s.uOutput&&r.uniform4f(s.uOutput,i,this.#D?1:0,this.exposure,this.#u==="aces"?2:this.#u==="reinhard"?1:0),r.disable(r.CULL_FACE),this.#X="none",r.disable(r.BLEND),this.#G="off",r.enable(r.DEPTH_TEST),this.#z=!0,r.depthMask(!1),this.#A=!1,r.bindVertexArray(this.#b??=r.createVertexArray()),r.drawArrays(r.TRIANGLES,0,3),this.#f>=0&&this.#t.record(1,1),this.info.drawCalls++;let o=this.#te;o&&o!==t&&this.#i.bindCube(m.environment,o)}#te;#D=!1;#F;#J;assertReadbackAvailable(){if(this.#g)throw new p("WORLD3D_DISPOSED","renderer");if(this.isContextLost)throw new p("WORLD3D_CONTEXT_LOST","readback")}readFramebuffer(t,i,e,r,n){let s=this.#s,o=new Uint8Array(r*n*4),a=s.getParameter(s.READ_FRAMEBUFFER_BINDING);s.bindFramebuffer(s.READ_FRAMEBUFFER,t);try{s.readPixels(i,e,r,n,s.RGBA,s.UNSIGNED_BYTE,o)}finally{s.bindFramebuffer(s.READ_FRAMEBUFFER,a)}return o}readPixels(t=0,i=0,e=this.#s.drawingBufferWidth,r=this.#s.drawingBufferHeight){return this.assertReadbackAvailable(),this.readFramebuffer(null,t,i,e,r)}async readRenderTargetPixels(t){this.assertReadbackAvailable();let i=t.width,e=t.height;if(t.format==="rgba16f")throw new p("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");let r=this.readFramebuffer(this.#i.target(t).framebuffer,0,0,i,e),n=new Uint8Array(r.length);for(let s=0;s<e;s++)n.set(r.subarray((e-1-s)*i*4,(e-s)*i*4),s*i*4);return n}clearMaterialPrograms(){for(let t of this.#L.values())t.unsubscribe();this.#L.clear()}supportsCompressedFormat(t,i){let e=this.#i;return i!==void 0?e.compressedFormat(t,i==="srgb")!==void 0:e.compressedFormat(t,!1)!==void 0&&e.compressedFormat(t,!0)!==void 0}dispose(){if(this.#g)return;this.#g=!0,this.#t.reset(this.isContextLost);let t=this.#s;if(this.canvas.removeEventListener("webglcontextlost",this.#q),this.canvas.removeEventListener("webglcontextrestored",this.#K),this.#m.clear(),this.#r?.dispose(),this.#r=void 0,this.clearMaterialPrograms(),this.isContextLost){this.#n?.dispose(!0),this.#n=void 0,this.#h=void 0,this.#i.reset();return}this.#n?.dispose(),this.#n=void 0,this.#i.dispose(),this.#_&&t.deleteBuffer(this.#_),this.#T&&t.deleteTexture(this.#T),this.#T=null,this.#b&&t.deleteVertexArray(this.#b);for(let i of[this.#P,this.#I])i&&(t.deleteTexture(i.texture),t.deleteFramebuffer(i.framebuffer));this.#P=this.#I=void 0,this.#w&&(t.deleteTexture(this.#w.texture),t.deleteFramebuffer(this.#w.framebuffer),this.#w=void 0),this.#E&&(t.deleteTexture(this.#E.texture),t.deleteFramebuffer(this.#E.framebuffer),this.#E=void 0),this.releaseMultisample()}};function bt(h){return new te(h)}w(bt,"createWebGL2Renderer3D");export{te as a,bt as b};
