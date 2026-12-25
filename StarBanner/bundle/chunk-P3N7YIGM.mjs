// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{a as I,b as $,c as C}from"./chunk-LYKXCHQH.mjs";import{c as B,e as X,k as W,l as V,m as G,n as H,o as j,p as F,r as q}from"./chunk-MNHH4SA5.mjs";import{b as M}from"./chunk-JF2OSOGG.mjs";import"./chunk-SDX6IB7H.mjs";import{b as N}from"./chunk-TF3ZTVV5.mjs";import"./chunk-IZG3QDFX.mjs";import"./chunk-CYGXUESW.mjs";import{a as g}from"./chunk-2PKRZAXY.mjs";var y=5,K=g(d=>d.slice(0,d.lastIndexOf("void main() {")),"beforeMain"),L=g(d=>d.split(`
`).length-1,"lines"),O=`layout(std140) uniform S2DWindow { vec4 s2d_rows[1024]; };
`,J=`vec3 s2d_encode(vec3 c) {
    return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - vec3(0.055), greaterThan(c, vec3(0.0031308)));
}
vec3 s2d_decode(vec3 c) {
    return mix(c / 12.92, pow((c + vec3(0.055)) / 1.055, vec3(2.4)), greaterThan(c, vec3(0.04045)));
}
`,A=g((d,e,t)=>!e&&t?`vec4 ${d}(vec4 c) { return c; }
`:`vec4 ${d}(vec4 c) {
    float a = clamp(c.a, 0.0, 1.0);
    if (a <= 0.0) { return vec4(0.0); }
    vec3 u = clamp(c.rgb / a, vec3(0.0), vec3(1.0));
    ${e?"u = s2d_encode(u);":""}
    return vec4(${t?"u * a":"u"}, a);
}
`,"shown"),Q=g((d,e)=>`vec4 s2d_written(vec4 c) {
    float a = clamp(c.a, 0.0, 1.0);
${e?d?"    return vec4(clamp(c.rgb, vec3(0.0), vec3(1.0)), a);":`    vec3 u = clamp(a > 0.0 ? c.rgb / a : c.rgb, vec3(0.0), vec3(1.0));
    return vec4(s2d_decode(u) * (a > 0.0 ? a : 1.0), a);`:`    vec3 u = clamp(c.rgb, vec3(0.0), vec3(1.0));
    return vec4(${d?"u":"s2d_decode(u)"} * a, a);`}
}
`,"written");function P({textures:d}){let e=d.filter(t=>t.kind==="data");return e.some(t=>t.wrap!==e[0].wrap||t.filter!==e[0].filter)}g(P,"mixedSampling");function ce(d,e,t){let{kind:i,wrap:r,filter:s}=d.textures[e],o=`S2D_${e}`;if(i==="data"&&!P(d))return`vec4 s2d_texture${e}(vec2 uv) { return textureLod(${o}, uv, 0.0); }
`;let a=r==="repeat",l=i==="data"?"":"s2d_shown";return`vec4 s2d_texel${e}(ivec2 at, ivec2 size) {
    vec4 c = texelFetch(${o}, ${a?"(at + size) % size":"clamp(at, ivec2(0), size - ivec2(1))"}, 0);
    return ${t||i==="data"?"c":"vec4(s2d_decode(c.rgb), c.a)"};
}
`+`vec4 s2d_texture${e}(vec2 uv) {
    ivec2 size = textureSize(${o}, 0);
    vec2 at = ${a?"fract(uv)":"clamp(uv, vec2(0.0), vec2(1.0))"} * vec2(size);
`+(s==="nearest"?`    return ${l}(s2d_texel${e}(ivec2(floor(at)), size));
}
`:`    at -= vec2(0.5);
    ivec2 base = ivec2(floor(at));
    vec2 w = fract(at);
    return ${l}(mix(
        mix(s2d_texel${e}(base, size), s2d_texel${e}(base + ivec2(1, 0), size), w.x),
        mix(s2d_texel${e}(base + ivec2(0, 1), size), s2d_texel${e}(base + ivec2(1, 1), size), w.x), w.y));
}
`)}g(ce,"picture");var de=`vec4 s2d_screen(vec2 uv) {
    vec2 frame = s2d_rows[0].zw;
    vec2 at = clamp(uv * frame, vec2(0.5), frame - vec2(0.5)) - s2d_screenFrom;
    return s2d_seen(s2d_part(S2D_screen, at, s2d_screenSize));
}
`,le=`vec4 s2d_part(highp sampler2D picture, vec2 at, vec2 size) {
    vec2 part = clamp(min(at, size - at) + vec2(0.5), vec2(0.0), vec2(1.0));
    vec2 held = clamp(at, vec2(0.5), size - vec2(0.5));
    return textureLod(picture, vec2(held.x, size.y - held.y) / vec2(textureSize(picture, 0)), 0.0) * (part.x * part.y);
}
`,Z=g(d=>d.textures.map((e,t)=>`uniform highp sampler2D S2D_${t};
`).join("")+(d.usesScreen?`uniform highp sampler2D S2D_screen;
uniform vec2 s2d_screenFrom, s2d_screenSize;
`:""),"names");function ee(d,e,t){return`float s2d_time() { return s2d_rows[0].x; }
vec2 s2d_screenUv() { return s2d_place / s2d_rows[0].zw; }
`+d.textures.map((i,r)=>ce(d,r,e)).join("")+(d.usesScreen||t?le:"")+(d.usesScreen?de:"")}g(ee,"shared");function fe(d,e,t){let i=d.usesLocal||d.vertex,r=K(e?V:W)+O+`// Where the target of a group that reaches over the edge of the frame begins; the positions count from there.
uniform vec2 s2d_origin;
flat out int s2d_first;
out vec2 s2d_place;
out vec2 s2d_local;
int s2d_line;
`;return[r+(t===void 0?"":t.text+`
vec4 s2d_param(int slot) { return s2d_rows[s2d_line + slot]; }
float s2d_time() { return s2d_rows[0].x; }
vec2 s2d_texel;
vec2 s2d_pixelSize() { return s2d_texel; }
`)+`void main() {
    int slot = int(slotOpacity.x);
    int first = 1 + (slot / ${512}) * ${N(d)};
    s2d_line = first + ${i?2:0};
    s2d_first = s2d_line;
    vec2 at = position;
    s2d_place = position + s2d_origin;
${i?`    vec4 across = s2d_rows[first], down = s2d_rows[first + 1];
    s2d_local = vec2(dot(across.xyz, vec3(s2d_place, 1.0)), dot(down.xyz, vec3(s2d_place, 1.0)));`:"    s2d_local = vec2(0.0);"}
${e?"":`    int row = 3 * (slot % ${512});
    logicalTrim = regions[row];
    contentOrigin = regions[row + 1];
    uvec4 last = regions[row + 2];
    quarterTurn = last.x;
    pageOfRegion = uvec3(0u, last.zw);`}
${t===void 0?"":`    s2d_texel = ${e?"vec2(1.0)":"vec2(1.0) / (domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy))"};
    vec2 move = s2d_vertex(s2d_local, uv) - s2d_local;
    float far = length(move);
    if (far > down.w) { move *= down.w / far; }
    move = across.w * vec2(down.y * move.x - across.y * move.y, across.x * move.y - down.x * move.x);
    at += move;
    s2d_place += move;
    // As for every pixel, the place it is drawn at counts, not the one its corner came from.
    s2d_local = vec2(dot(across.xyz, vec3(s2d_place, 1.0)), dot(down.xyz, vec3(s2d_place, 1.0)));`}
    // Prepared positions use top-left backing pixels; the GL viewport starts at (0, 0).
    gl_Position = vec4(2.0 * at.x / viewport.x - 1.0, 1.0 - 2.0 * at.y / viewport.y, 0.0, 1.0);
    vertexUV = uv;
    vertexLight = light;
    vertexDark = dark;
    drawOpacity = slotOpacity.y;
}
`,L(r)]}g(fe,"drawVertex");function ue(d,e,t,i){let{coded:r,hardware:s}=t,o=e==="solid",a=d.alpha==="premultiplied",l=o?G(r):(s?j:H)(!1,r,e==="repeat"),n=K(l)+O+Z(d)+`flat in int s2d_first;
in vec2 s2d_place;
in vec2 s2d_local;
vec2 s2d_texel;
float s2d_rho;
`;return[n+i.text+`
`+J+A("s2d_shown",!0,a)+(d.usesScreen?A("s2d_seen",!r,a):"")+Q(r,a)+`vec4 s2d_param(int slot) { return s2d_rows[s2d_first + slot]; }
vec2 s2d_pixelSize() { return s2d_texel; }
vec2 s2d_localPosition() { return s2d_local; }
`+ee(d,s,!1)+`vec4 s2d_colored(vec4 value) {
    float a = clamp(value.a, 0.0, 1.0);
    vec3 p = clamp(value.rgb, vec3(0.0), vec3(a));
    vec3 v = p * vertexLight.rgb + (vec3(a) - p) * vertexDark;
    float factor = vertexLight.a * materialLight.a;
    return vec4(factor * (v * materialLight.rgb + (vec3(a) - v) * materialDark.rgb), factor * a);
}
vec4 s2d_tint() {
    float a = drawOpacity * vertexLight.a * materialLight.a;
    return vec4(s2d_encode(clamp(vertexLight.rgb * materialLight.rgb, vec3(0.0), vec3(1.0))) * a, a);
}
vec4 s2d_read(vec2 uv) {
`+(o?`    vec4 value = vec4(1.0);
`:s?`    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(uv * extent, extent) : hardwareSampled(uv, s2d_rho);
`:`    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(uv * extent, extent) : sampled(uv);
    if (domain.x == 1u) { value = mipmapped(value, uv, s2d_rho); }
`)+`    return s2d_shown(${d.appliesTint?"value":"s2d_colored(value)"});
}
vec4 s2d_source(vec2 uv) {
`+(d.appliesTint?`    return s2d_read(uv);
`:o?`    return uv == clamp(uv, vec2(0.0), vec2(1.0)) ? s2d_read(uv) : vec4(0.0);
`:`    bvec2 beside = notEqual(uv, clamp(uv, vec2(0.0), vec2(1.0)));
    bvec2 ends = equal(samplerPolicy.xy, uvec2(0u));
    return (beside.x && ends.x) || (beside.y && ends.y) ? vec4(0.0) : s2d_read(uv);
`)+`}
void main() {
`+(o?`    s2d_rho = 1.0;
    s2d_texel = abs(dFdx(vertexUV)) + abs(dFdy(vertexUV));
`:`    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec2 texels = vertexUV * extent;
    s2d_rho = max(length(dFdx(texels)), length(dFdy(texels)));
    s2d_texel = vec2(1.0) / extent;
`)+`    vec4 color = s2d_fragment(${d.appliesTint?"vec4(0.0)":"s2d_read(vertexUV)"}, vertexUV);
    fragmentColor = s2d_written(color)${d.appliesTint?"":" * drawOpacity"};
}
`,L(n)]}g(ue,"drawFragment");function he(d,{coded:e,hardware:t},i){let r=d.alpha==="premultiplied",s=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D S2D_picture;
${O}${Z(d)}layout(location = 0) out vec4 fragmentColor;
vec2 s2d_place;
`;return[s+i.text+`
`+J+(d.textures.some(o=>o.kind==="color")?A("s2d_shown",!0,r):"")+A("s2d_seen",!e,r)+Q(e,r)+`vec2 s2d_by(int row, vec2 at) {
    return vec2(dot(s2d_rows[row].xyz, vec3(at, 1.0)), dot(s2d_rows[row + 1].xyz, vec3(at, 1.0)));
}
vec4 s2d_param(int slot) { return s2d_rows[${8} + slot]; }
vec2 s2d_pixelSize() { return vec2(s2d_rows[1].w, s2d_rows[2].w); }
vec2 s2d_localPosition() { return s2d_by(3, s2d_place); }
vec4 s2d_tint() { return vec4(1.0); }
`+ee(d,t,!0)+`vec4 s2d_source(vec2 uv) {
${d.appliesTint?`    vec2 edge = min(0.5 * s2d_pixelSize(), vec2(0.5));
    uv = clamp(uv, edge, vec2(1.0) - edge);`:"    if (any(notEqual(uv, clamp(uv, vec2(0.0), vec2(1.0))))) { return vec4(0.0); }"}
    vec4 box = s2d_rows[5];
    return s2d_seen(s2d_part(S2D_picture, s2d_by(6, uv) - box.xy, box.zw));
}
void main() {
    vec4 box = s2d_rows[5];
    s2d_place = vec2(gl_FragCoord.x, box.w - gl_FragCoord.y) + box.xy;
    vec2 uv = s2d_by(1, s2d_place);
    vec4 color = s2d_fragment(s2d_seen(texelFetch(S2D_picture, ivec2(gl_FragCoord.xy), 0)), uv);
    fragmentColor = any(notEqual(uv, clamp(uv, vec2(0.0), vec2(1.0)))) ? vec4(0.0) : s2d_written(color);
}
`,L(s)]}g(he,"filterFragment");function te(d,e,t){let i=d.text("glsl","fragment"),r=d.vertex&&e!=="filter"?d.text("glsl","vertex"):void 0;if(i===void 0||d.vertex&&e!=="filter"&&r===void 0)return;let[s,o]=e==="filter"?he(d,t,i):ue(d,e,t,i),[a,l]=e==="filter"?[F,0]:fe(d,e==="solid",r);return{vertex:a,fragment:s,place:{vertex:[l,r?.lines.length??0],fragment:[o,i.lines.length]}}}g(te,"customWebGL2Sources");var ie=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D S2D_picture;
layout(location = 0) out vec4 fragmentColor;
void main() { fragmentColor = texelFetch(S2D_picture, ivec2(gl_FragCoord.xy), 0); }
`;var re=32,ve=1200,ge=120,pe=2e3,me=250,_e=37297,xe=[4,8],we=[1,4],Ee=1e3,Te=6,be=24,se=13,ye=[[2,0],[2,8],[4,16],[3,32],[2,44]],Re=g(d=>d.samplingDomain==="region"&&(d.addressU!=="clamp-to-edge"||d.addressV!=="clamp-to-edge"),"repeats"),z=g((d,e)=>e?"solid":Re(d)?"repeat":"page","kindOf"),U=g(d=>({stage:"link",target:"glsl",log:d instanceof Error?d.message:String(d)}),"failed"),ne=g(({x:d,y:e,width:t,height:i},r,s)=>d<0||e<0||d+t>r||e+i>s,"isOver"),ae=class{static{g(this,"SharedWebGL2Shading")}#e;heldBack=0;#s=new Map;#i;#r=[];#d=!1;#_=0;#x=!1;#w=!1;#l;#t=[];#f;#n=!1;#P;#E=[];#a=0;#c;#u;#o=new Map;#F=0;#T=0;constructor(e){this.#e=e}begin(e){this.#i=e,this.#y()}lose(){if(this.#i===void 0)return;this.#i=void 0,this.#c=void 0,this.#o.clear();let e=this.#t.flatMap(({variant:a})=>a?.entry.finding===void 0?a??[]:[]);this.#t=[],this.#f=void 0;for(let a of e)a.jams++;let t=this.#e.now(),i=[...this.#s.values()].filter(({finding:a})=>a===void 0),r=i.filter(({flying:a,finished:l})=>a>0&&l===void 0),s=new Set(r.length>0?r:e.length>0?[]:i.filter(({finished:a})=>a!==void 0&&t-a<pe)),[o]=e;r.length===0&&e.length===1&&(o.jams>1&&(o.held||o.alone)&&this.#h(o.entry,{stage:"device",target:"glsl",log:"The graphics device was lost each time this shader was compiled. The shader is off on this Host."}),o.alone=!0);for(let a of this.#s.values()){s.has(a)?(a.strikes++,s.size===1&&((a.held&&r.length===1&&e.length===0||a.doubt!==void 0)&&this.#h(a,{stage:"device",target:"glsl",log:"The graphics device was lost while it drew with this shader for the first time. The shader is off on this Host; look for a loop that is too long."}),a.doubt=r.length===1?"drawing":"drawn")):a.finished!==void 0&&(a.strikes=0,a.doubt=void 0),a.flying=0,a.finished=void 0,a.held=!1;for(let l of a.variants.values())l.program=void 0,l.owner=void 0,l.places.clear(),l.state==="ready"&&a.finding===void 0&&(l.state="waiting",this.#r.push(l),this.#x=!0)}}end(){return this.#n=!0,this.#r=[],this.#p(),this.#P??=new Promise(e=>{let t=g(i=>{!this.#d||i===0?e():this.#e.schedule(()=>t(i-1),8)},"wait");t(me)})}#p(){let e=this.#E;this.#E=[];for(let t of e)t()}#A(e){let t=this.#s.get(e.id);return t===void 0&&(t={shader:e,variants:new Map,told:new WeakSet,finding:void 0,used:this.#a,flying:0,finished:void 0,strikes:0,held:!1,doubt:void 0},this.#s.set(e.id,t)),t}#h(e,t){e.finding=t;let i=this.#i;for(let{owner:r}of e.variants.values())r!==void 0&&i?.cleanup(r);e.variants.clear(),e.shader.report(this.#e.host,t)}#b(e,t){let i=e.variants.get(t);return i===void 0&&(i={entry:e,kind:t,state:"waiting",jams:0,alone:!1,held:!1,program:void 0,owner:void 0,places:new Map},e.variants.set(t,i),this.#r.push(i),this.#y()),i}admit(e,t){let i=this.#A(e);if(i.used=this.#a,i.finding!==void 0){if(!i.told.has(e)){i.told.add(e);let{finding:s}=i;queueMicrotask(()=>e.report(this.#e.host,s))}return!1}if(this.#b(i,t===void 0?"filter":z(t.material,t.solid)).state!=="ready")return!1;if(i.told.has(e)||(i.told.add(e),queueMicrotask(()=>e.compiled(this.#e.host))),i.strikes===0||i.finished!==void 0)return!0;if(this.#t.some(({variant:s})=>s!==void 0&&s.jams>0))return this.heldBack++,!1;let r=this.#u;return(r===void 0||r.finding!==void 0||r.finished!==void 0||r.used<this.#a-1)&&(this.#u=i),this.#u!==i&&this.heldBack++,this.#u===i}async prepare(e,t){if(this.#n)return;let i=e.map(r=>{let s=this.#A(r);if(s.finding!==void 0)r.report(this.#e.host,s.finding);else if(t===void 0){let o=[...r.replaces&&this.#s.get(r.replaces)?.variants.keys()||[]],a=r.drawing==="offscreen"?["filter"]:["page","solid"];for(let l of o.length>0?o:a)this.#b(s,l)}return s});for(let r of t?.commands??[])if(r.kind!=="barrier"&&r.shader!==void 0){let s=i[t.shaderUses[r.shader.use].shaderIndex];s.finding===void 0&&this.#b(s,z(t.materials[r.materialIndex],r.kind==="rect"))}for(this.#_++;i.some(({finding:r,variants:s})=>r===void 0&&[...s.values()].some(o=>o.state!=="ready"))&&!(this.#n||this.#r.length===0&&!this.#d);)await new Promise(r=>this.#E.push(r));this.#_--,!this.#n&&i.forEach((r,s)=>{let o=e[s];r.told.has(o)||(r.told.add(o),r.finding!==void 0?o.report(this.#e.host,r.finding):[...r.variants.values()].some(({state:a})=>a==="ready")?o.compiled(this.#e.host):r.told.delete(o))})}#y(){this.#d||this.#r.length===0||(this.#d=!0,this.#z().finally(()=>{this.#d=!1,this.#p(),this.#i!==void 0&&this.#e.active()&&this.#y()}))}#R(e){return new Promise(t=>this.#e.schedule(t,e))}async#z(){let e,t=this.#e.now();for(;this.#r.length>0||this.#t.length>0&&!this.#n;){if(!this.#e.active()||this.#i===void 0){try{await this.#e.whenReady()}catch{for(let n of this.#r)n.entry.variants.get(n.kind)===n&&n.entry.variants.delete(n.kind);this.#r=[];return}if(this.#i===void 0&&await this.#R(0),this.#i===void 0)continue}this.#i!==e&&(e=this.#i,this.#l=void 0);let i=this.#_>0||this.#x,r=this.#w||this.#r.some(({jams:n})=>n>0),s=r?1:(e.parallelPrograms?xe:we)[i?1:0],o=[];for(let n of[...this.#r]){if(this.#t.length+o.length>s)break;let{entry:c,kind:f}=n;c.finding!==void 0||c.variants.get(f)!==n?this.#g(n):this.#t.some(u=>u.variant===n)||(await c.shader.prepare("glsl"),o.push(n))}if(await this.#R(this.#t.length===0&&!this.#D()?0:e.parallelPrograms?8:16),this.#i!==e||this.#n||!this.#e.active())continue;let a=this.#e.now(),l=a+(i?Math.max(be,a-t):Te);try{let n=[];for(let h of this.#t){if(!this.#U(e,h))break;n.push(h)}if(n.length>0){let{taken:h,kept:v}=this.#N(e,n,l,i);this.#t=[...v,...this.#t.slice(h)]}let c={sync:void 0,at:a},f=this.#t.length,u=this.#t;for(let h of o){if(u.length>=s||u.length>0&&this.#e.now()>l||this.#D())break;if(h.entry.finding!==void 0){this.#g(h);continue}let v=h.entry.shader.usesScreen&&this.#c===void 0;if(v&&this.#l===void 0&&!u.some(p=>p.variant===void 0)&&(this.#k(e,c,void 0,F,ie),r))break;let m=v?this.#l:void 0;try{let p=m??te(h.entry.shader,h.kind,this.#e.settings);p===void 0?m={stage:"compile",target:"glsl",log:"The source has no text in GLSL."}:"vertex"in p&&this.#k(e,c,h,p.vertex,p.fragment,p)}catch(p){if(this.#v(e))throw p;m=U(p),this.#t=u=u.filter(b=>b.variant!==h)}m!==void 0&&(this.#g(h),this.#h(h.entry,m),this.#p())}u.length>f&&!e.parallelPrograms&&(c.sync=e.create("Sync"),e.gl.flush())}catch(n){if(!this.#v(e)){this.#t=[];for(let c of[...this.#r])this.#g(c),c.entry.finding===void 0&&this.#h(c.entry,U(n))}}t=this.#e.now()}for(;this.#n&&e?.parallelPrograms&&!e.invalidated&&this.#i===e;){try{this.#t=this.#t.filter(i=>!this.#U(e,i))}catch{this.#t=[]}if(this.#t.length===0)break;await this.#R(8)}this.#f!==void 0&&e!==void 0&&!this.#v(e)&&e.cleanupTogether(Object.values(this.#f)),this.#f=void 0,this.#x=!1,this.#w=!1}#D(){let e=this.#u;return e!==void 0&&e.strikes>0&&e.flying>0&&e.finished===void 0}#v(e){return e.invalidated||this.#i!==e||!this.#e.active()}#g(e){let t=this.#r.indexOf(e);t>=0&&this.#r.splice(t,1)}#U({gl:e,parallelPrograms:t},{program:i,mark:r,drawn:s}){return t&&!s?e.getProgramParameter(i.value,_e)===!0:r.sync===void 0||this.#e.now()-r.at>Ee||e.clientWaitSync(r.sync.value,0,0)!==e.TIMEOUT_EXPIRED}#k(e,t,i,r,s,o){let a=e.gl,l={variant:i,built:o,vertex:e.create("Shader",0,a.VERTEX_SHADER),fragment:e.create("Shader",0,a.FRAGMENT_SHADER),program:e.create("Program"),mark:t,drawn:!1},n=l.program.value;this.#t.push(l),i!==void 0&&i.jams>0&&(i.held=!1,this.#e.watch(()=>!this.#t.includes(l),()=>i.held=!0));for(let[c,f]of[[l.vertex,r],[l.fragment,s]]){let u=c.value;a.shaderSource(u,f),a.compileShader(u),a.attachShader(n,u)}a.linkProgram(n)}#N(e,t,i,r){let s=[],o;this.#e.settle();for(let n of t){if(s.length>0&&(this.#e.now()>i||!r&&!n.drawn))break;let c;if(n.drawn){s.push({one:n,finding:c});continue}try{c=this.#$(e,n),c===void 0&&n.variant!==void 0&&this.#C(e,n.variant,n.program.value)}catch(f){if(this.#v(e))throw f;c=U(f)}s.push({one:n,finding:c})}try{e.check()}catch(n){o={cause:n}}if(o!==void 0&&this.#v(e))throw o.cause;let a=s.flatMap(({one:n})=>n.drawn?[]:[n.vertex,n.fragment]);for(let{mark:n}of t)n.sync!==void 0&&a.push(n.sync),n.sync=void 0;if(e.cleanupTogether(a),o!==void 0&&s.length>1)return e.cleanupTogether(s.map(({one:n})=>n.program)),this.#w=!0,{taken:s.length,kept:[]};let l=[];for(let{one:n,finding:c}of s){let{variant:f}=n,u=c;if(u===void 0&&o!==void 0&&(u=U(o.cause)),u!==void 0&&e.cleanup(n.program),u===void 0&&!n.drawn&&(f===void 0||this.#L(f))){l.push(n);continue}if(f===void 0){u===void 0?this.#c=n.program.value:this.#l=u;continue}let{entry:h}=f;if(this.#g(f),!this.#L(f)){u===void 0&&e.cleanup(n.program);continue}u===void 0&&h.shader.usesScreen&&this.#c===void 0&&(u=this.#l,e.cleanup(n.program)),u!==void 0?this.#h(h,u):(f.owner=n.program,f.program=n.program.value,f.state="ready",f.jams=0,f.alone=!1,h.told.add(h.shader),h.shader.compiled(this.#e.host))}return this.#p(),l.length>0&&this.#M(e,l),{taken:s.length,kept:l}}#L(e){return e.entry.finding===void 0&&e.entry.variants.get(e.kind)===e}#M(e,t){let i=e.gl,{framebuffer:r,picture:s,buffer:o,rows:a,none:l}=this.#f??=this.#I(e),n=g((f,u)=>{for(let[h,v]of[128,M,16384].entries())i.bindBufferRange(i.UNIFORM_BUFFER,h,f,0,v);i.bindBuffer(i.UNIFORM_BUFFER,null);for(let h=y;h>=0;h--)i.activeTexture(i.TEXTURE0+h),i.bindTexture(i.TEXTURE_2D,u)},"bind");i.bindFramebuffer(i.FRAMEBUFFER,r.value),i.viewport(0,0,1,1),n(o.value,s.value);for(let f of t){let u=(f.variant?.kind??"filter")==="filter";i.useProgram(f.program.value),i.bindVertexArray((u?l:a).value),u?i.disable(i.BLEND):(i.enable(i.BLEND),i.blendFuncSeparate(...q("normal"))),i.drawArrays(i.TRIANGLES,0,3),f.drawn=!0}i.disable(i.BLEND),i.bindVertexArray(null),i.useProgram(null),n(null,null),i.bindFramebuffer(i.FRAMEBUFFER,null);let c={sync:e.create("Sync"),at:this.#e.now()};for(let f of t)f.mark=c;i.flush()}#I(e){let t=e.gl,i=16384,r={framebuffer:e.create("Framebuffer"),target:e.create("Texture",4),picture:e.create("Texture",4),buffer:e.create("Buffer",i),rows:e.create("VertexArray"),none:e.create("VertexArray")};e.texture(r.picture,1,1,!0),e.texture(r.target,1,1,!0),t.bindTexture(t.TEXTURE_2D,null),t.bindFramebuffer(t.FRAMEBUFFER,r.framebuffer.value),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,r.target.value,0),t.bindBuffer(t.ARRAY_BUFFER,r.buffer.value),t.bufferData(t.ARRAY_BUFFER,i,t.DYNAMIC_DRAW),t.bindVertexArray(r.rows.value);for(let[s,[o,a]]of ye.entries())t.enableVertexAttribArray(s),t.vertexAttribPointer(s,o,t.FLOAT,!1,4*se,a),t.vertexAttribDivisor(s,0);return t.bindVertexArray(null),t.bindBuffer(t.ARRAY_BUFFER,null),r}#$(e,t){let i=e.gl,r=t.program.value;if(!i.getProgramParameter(r,i.LINK_STATUS)){for(let s of["vertex","fragment"]){let o=t[s].value;if(i.getShaderParameter(o,i.COMPILE_STATUS))continue;let a=(i.getShaderInfoLog(o)??"").replaceAll("\0","").trim(),l=/ERROR: \d+:(\d+):/.exec(a),[n,c]=t.built?.place[s]??[0,0],f=l===null?0:Number(l[1])-n;return{stage:"compile",target:"glsl",part:s,log:a,...f>=1&&f<=c?{line:f}:{}}}return{stage:"link",target:"glsl",log:(i.getProgramInfoLog(r)??"").replaceAll("\0","").trim()||"The driver did not link the program."}}}#C(e,{entry:t,kind:i},r){let s=e.gl;for(let[o,a]of[["DrawUniform",0],["RegionWindow",1],["S2DWindow",2]]){let l=s.getUniformBlockIndex(r,o);l!==s.INVALID_INDEX&&s.uniformBlockBinding(r,l,a)}s.useProgram(r),s.uniform1i(s.getUniformLocation(r,i==="filter"?"S2D_picture":"page"),0),t.shader.textures.forEach((o,a)=>s.uniform1i(s.getUniformLocation(r,`S2D_${a}`),a+1)),t.shader.usesScreen&&s.uniform1i(s.getUniformLocation(r,"S2D_screen"),y),s.useProgram(null)}*pages(e,t){let i=e.frame.shaderUses;for(let r of t)"shader"in r&&r.shader&&(yield*i[r.shader.use].pages);for(let{filters:r}of e.effects.groups)for(let{use:s}of r??[])yield*i[s].pages}#m({frame:e},t){return e.shaders[e.shaderUses[t].shaderIndex]}plan(e,t){let{width:i,height:r,frame:s,effects:o}=e,{groups:a}=o,l=new Map,n=a.some(v=>ne(v.rect,i,r)),c=new C,f=g(v=>c.need(v,v===0?{width:i,height:r}:o.levels[v-1]),"read");for(let v of t.sharedRanges){let{draw:m}=v,p=m.shader!==void 0&&this.#m(e,m.shader.use).usesScreen;if(!n&&!p)continue;let{ordinal:b}=m.prepared.command,w;for(let T of a)T.enter<b&&b<T.exit&&(w===void 0||T.depth>w.depth)&&(w=T);w!==void 0&&ne(w.rect,i,r)&&l.set(v,w.rect),p&&f(w?.depth??0)}for(let{filters:v,depth:m}of a)for(let{use:p}of v??[])this.#m(e,p).usesScreen&&f(m-1);let u;if(l.size>0){let v=B(t).slice(),m=X(t),p=new Float32Array(m.buffer);for(let[{vertexOffset:b,uniformOffset:w,draw:T},x]of l){for(let _=b/4,E=_+T.data.length;_<E;_+=se)v[_]=v[_]-x.x,v[_+1]=v[_+1]-x.y;p[w/4]=x.width,p[w/4+1]=x.height}u={rows:v,blocks:m}}let h=16384;for(;h<e.shading.table.byteLength;)h*=2;return{bytes:h,moved:u,origins:l,screens:c,drawn:new Set}}frame(){this.#a++;for(let[e,t]of this.#o)this.#a-t.used>ge&&this.#S(e,t);if(!(this.#s.size<=re))for(let[e,t]of this.#s){if(this.#s.size<=re)break;if(!(this.#a-t.used<=ve||t.flying>0)){for(let{owner:i}of t.variants.values())i!==void 0&&this.#i?.cleanup(i);t.variants.clear(),this.#s.delete(e)}}}releaseScreens(){for(let[e,t]of this.#o)this.#S(e,t)}#S(e,{owner:t}){this.#i?.cleanup(t),this.#o.delete(e)}#B(e,t,{width:i,height:r}){let s=e.gl,o=this.#o.get(t);if(o!==void 0&&(o.width!==i||o.height!==r)&&(e.check(),this.#S(t,o),o=void 0),o===void 0){let{recordOwners:a}=e;e.recordOwners=void 0;try{let l=e.create("Texture",4*i*r);if(e.texture(l,i,r,!0),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR),s.bindTexture(s.TEXTURE_2D,null),!e.hasRoom()){e.cleanup(l);return}o={owner:l,width:i,height:r,used:0},this.#o.set(t,o)}finally{e.recordOwners=a}}return o.used=this.#a,o}#O(e,{screens:t},{texture:i,rect:r,depth:s},o,a){let l=t.read(s);if(l===void 0)return!1;let n=e.gl,c=this.#B(e,s,t.sizeOf(s));if(c===void 0)return!1;let f=r.height-l.y-l.height,u=c.owner.value;return n.activeTexture(n.TEXTURE0+y),n.bindTexture(n.TEXTURE_2D,null),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,o),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,u,0),e.workingAttachment(u,null,!1),n.viewport(l.x,f,l.width,l.height),n.scissor(l.x,f,l.width,l.height),n.disable(n.BLEND),n.useProgram(this.#c),n.bindVertexArray(a),n.bindTexture(n.TEXTURE_2D,i),n.uniform1i(n.getUniformLocation(this.#c,"S2D_picture"),0),n.drawArrays(n.TRIANGLES,0,3),n.bindTexture(n.TEXTURE_2D,null),this.#F++,!0}before(e,t,i,{shader:r,data:s},o,a,l){let n=r!==void 0&&this.#m(i,r.use).usesScreen,c=n&&this.#O(e,t,o,a,l);return t.screens.drew(o.depth,n,()=>$(s,o.rect)),c}beforeFilter(e,t,i,r,s,o,a){return this.#m(i,r).usesScreen&&this.#O(e,t,s,o,a)}bind(e,t,i,r,s,o,a,l,n){let c=e.gl,{frame:f,shading:u}=i,h=f.shaderUses[r.use],v=this.#s.get(f.shaders[h.shaderIndex].id),m=v.variants.get(s===void 0?"filter":z(s.material,s.solid)),{shader:p}=v,b=m.program,w=[],T=g(x=>{let _=m.places.get(x);return _===void 0&&m.places.set(x,_=c.getUniformLocation(b,x)),_},"place");if(t.drawn.has(v)||(t.drawn.add(v),v.flying++===0&&v.finished===void 0&&this.#e.watch(()=>this.#i!==e||v.finished!==void 0||v.flying===0,()=>v.held=!0)),c.useProgram(b),c.bindBufferRange(c.UNIFORM_BUFFER,2,l,u.offsets[r.span],16384),s!==void 0&&c.uniform2f(T("s2d_origin"),o?.x??0,o?.y??0),h.pages.forEach((x,_)=>{let E=n(x),k=p.textures[_];if(c.activeTexture(c.TEXTURE1+_),c.bindTexture(c.TEXTURE_2D,E.native.value),w.push(_+1),k.kind!=="data"||P(p))return;let R=k.filter==="linear"?c.LINEAR:c.NEAREST,S=k.wrap==="repeat"?c.REPEAT:c.CLAMP_TO_EDGE;(E.minFilter!==R||E.magFilter!==R)&&(c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,R),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MAG_FILTER,R),E.minFilter=E.magFilter=R),(E.wrapS!==S||E.wrapT!==S)&&(c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_S,S),c.texParameteri(c.TEXTURE_2D,c.TEXTURE_WRAP_T,S),E.wrapS=E.wrapT=S)}),p.usesScreen){let{rect:x,depth:_}=a,E=this.#o.get(_);c.activeTexture(c.TEXTURE0+y),c.bindTexture(c.TEXTURE_2D,E?.owner.value??null),c.uniform2f(T("s2d_screenFrom"),x.x,x.y),c.uniform2f(T("s2d_screenSize"),x.width,x.height),w.push(y)}return c.activeTexture(c.TEXTURE0),w}finished({drawn:e,screens:t},i){this.#T===0&&t.skipped>0&&this.#e.shortOfCopies(I()),this.#T+=t.skipped,t.skipped=0;for(let r of e)if(r.flying=Math.max(0,r.flying-1),!(!i||r.finished!==void 0)&&(r.finished=this.#e.now(),r.doubt==="drawing"&&(r.doubt=void 0),r.strikes>0))for(let s of this.#s.values())s.strikes>0&&s.finished===void 0&&s.finding===void 0&&s.shader.compiled(this.#e.host);e.clear()}status(){let e=0,t=0;for(let i of this.#s.values()){i.finding!==void 0&&t++;for(let r of i.variants.values())r.state==="ready"&&e++}return Object.freeze({programs:e,compiling:this.#r.length,refused:t,screenCopies:this.#F,screenCopiesSkipped:this.#T})}};export{ae as SharedWebGL2Shading};
