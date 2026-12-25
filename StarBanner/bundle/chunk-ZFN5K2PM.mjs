// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{c as _}from"./chunk-SNNTFEHC.mjs";import{a as y}from"./chunk-NXTQ4H5B.mjs";import{b as S}from"./chunk-TF3ZTVV5.mjs";import{a as l}from"./chunk-2PKRZAXY.mjs";var E=l((o,e)=>{let t=o.alpha==="straight";return`
fn s2dEncode(c: vec3f) -> vec3f { return select(12.92 * c, 1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c > vec3f(0.0031308)); }
fn s2dDecode(c: vec3f) -> vec3f { return select(c / 12.92, pow((c + 0.055) / 1.055, vec3f(2.4)), c > vec3f(0.04045)); }
fn s2dGiven(c: vec4f) -> vec4f {
    let a = clamp(c.a, 0.0, 1.0); if (a <= 0.0) { return vec4f(); }
    return ${l(i=>t?`vec4f(${i}, a)`:`vec4f(${i} * a, a)`,"seen")("s2dEncode(clamp(c.rgb / a, vec3f(), vec3f(1.0)))")};
}
fn s2dHeld(c: vec4f) -> vec4f {
    ${e?t?"if (c.a <= 0.0) { return vec4f(); } return vec4f(clamp(c.rgb / c.a, vec3f(), vec3f(1.0)), c.a);":"return c;":"return s2dGiven(c);"}
}
fn s2dKept(value: vec4f) -> vec4f {
    let c = clamp(value, vec4f(), vec4f(1.0));
    ${t?`return vec4f(${e?"c.rgb":"s2dDecode(c.rgb)"} * c.a, c.a);`:e?"return c;":"if (c.a <= 0.0) { return vec4f(s2dDecode(c.rgb), 0.0); } return vec4f(s2dDecode(min(c.rgb / c.a, vec3f(1.0))) * c.a, c.a);"}
}
`},"colors"),T=l((o,e,t)=>o.textures.map(({kind:i},s)=>`@group(${e}) @binding(${1+s}) var s2dT${s}: texture_2d<f32>;
@group(${e}) @binding(${5+s}) var s2dS${s}: sampler;
fn s2d_texture${s}(uv: vec2f) -> vec4f { let c = textureSampleLevel(s2dT${s}, s2dS${s}, uv, 0.0); return ${i==="data"?"c":"s2dGiven(c)"}; }
`).join("")+(o.usesScreen?`@group(${e}) @binding(9) var s2dScreen: texture_2d<f32>;
@group(${e}) @binding(10) var s2dSmooth: sampler;
fn s2d_screen(uv: vec2f) -> vec4f {
    let frame = s2dWindow.rows[0].zw;
    return s2dHeld(s2dPart(s2dScreen, s2dSmooth, clamp(uv * frame, vec2f(0.5), frame - 0.5) - ${t}));
}
`:""),"bindings"),b=l(o=>`
struct S2DWindow { rows: array<vec4f, ${16384/16}> }
@group(${o}) @binding(0) var<uniform> s2dWindow: S2DWindow;
var<private> s2dRow: u32;
var<private> s2dBase: u32;
var<private> s2dPixel: vec2f;
var<private> s2dPlace: vec2f;
fn s2d_param(slot: i32) -> vec4f { return s2dWindow.rows[s2dBase + u32(slot)]; }
fn s2d_time() -> f32 { return s2dWindow.rows[0].x; }
fn s2d_pixelSize() -> vec2f { return s2dPixel; }
fn s2dMoved(row: u32, p: vec2f) -> vec2f {
    let x = s2dWindow.rows[row]; let y = s2dWindow.rows[row + 1u];
    return vec2f(x.x * p.x + x.y * p.y + x.z, y.x * p.x + y.y * p.y + y.z);
}
fn s2d_localPosition() -> vec2f { return s2dMoved(s2dRow, s2dPlace); }
fn s2d_screenUv() -> vec2f { return s2dPlace / s2dWindow.rows[0].zw; }
// A picture of a target at a place in its pixels, clear around it.
fn s2dPart(picture: texture_2d<f32>, soft: sampler, p: vec2f) -> vec4f {
    let size = vec2f(textureDimensions(picture));
    let inside = clamp(min(p, size - p) + 0.5, vec2f(), vec2f(1.0));
    return textureSampleLevel(picture, soft, clamp(p, vec2f(0.5), size - 0.5) / size, 0.0) * (inside.x * inside.y);
}
`,"table"),G=`fn s2d_fragment(color: vec4f, uv: vec2f) -> vec4f { return color; }
`;function R(o,e,t){let n="",i=_(f=>(n=f.code,{}),f=>f,o,e,t,o==="sampled"),s=n.indexOf("@vertex fn vertexMain"),d=o==="solid"?n.length:n.indexOf("@group(0) @binding(1)"),a=n.indexOf("@fragment fn fragmentMain"),r=n.slice(0,s).replace(/\}\n$/,`    @location(8) @interpolate(flat) row: u32,
}
`);return{descriptor:i,head:r,reads:o==="solid"?"":n.slice(d,a)}}l(R,"ownStage");var $="select(vec2f(input.logicalTrim.xy), vec2f(input.page.yz), draw.domain.w == 1u)";function I(o,e,t){let n=o.text("wgsl","fragment")?.text??G;if(e==="filter")return{vertex:D,fragment:`${n}${b(0)}${E(o,t)}${T(o,0,"s2dParent()")}
@group(0) @binding(11) var s2dSource: texture_2d<f32>;
@group(0) @binding(12) var s2dLinear: sampler;
struct S2DGroup { values: array<vec4f, 36> }
@group(0) @binding(13) var<uniform> s2dGroup: S2DGroup;
// Where the target a group is laid over lies in the frame: the place of the group less its place there.
fn s2dParent() -> vec2f { return s2dWindow.rows[5].xy - s2dGroup.values[6].zw; }
fn s2d_tint() -> vec4f { return vec4f(1.0); }
fn s2dOutside(uv: vec2f) -> bool { return any(uv < vec2f()) || any(uv > vec2f(1.0)); }
fn s2d_source(uv: vec2f) -> vec4f {
${o.appliesTint?"    let edge = min(0.5 * s2dPixel, vec2f(0.5)); let at = clamp(uv, edge, 1.0 - edge);":`    if (s2dOutside(uv)) { return vec4f(); }
    let at = uv;`}
    return s2dHeld(s2dPart(s2dSource, s2dLinear, s2dMoved(6u, at) - s2dWindow.rows[5].xy));
}
@fragment fn fragmentMain(@builtin(position) position: vec4f) -> @location(0) vec4f {
    s2dRow = 3u; s2dBase = ${8}u;
    s2dPixel = vec2f(s2dWindow.rows[1].w, s2dWindow.rows[2].w);
    s2dPlace = position.xy + s2dWindow.rows[5].xy;
    let uv = s2dMoved(1u, s2dPlace);
    let result = s2d_fragment(s2dHeld(textureLoad(s2dSource, vec2i(position.xy), 0)), uv);
    if (s2dOutside(uv)) { return vec4f(); }
    return s2dKept(result);
}
`};let{head:i,reads:s}=R(e,"normal",t),d=e==="solid"?1:2,a=S(o),r=a-o.rowVectors,f=l((h,w)=>`tint(${h}, s2dInput.light, s2dInput.dark, ${w})`,"tinted"),u=l(h=>`s2dGiven(${o.appliesTint?h:f(h,"1.0")})`,"given"),c=o.vertex?o.text("wgsl","vertex")?.text:void 0,v=`${c??""}${b(d)}${i}
@vertex fn vertexMain(@location(0) position: vec2f, @location(1) uv: vec2f, @location(2) light: vec4f,
    @location(3) dark: vec3f, @location(4) slotOpacity: vec2f) -> VertexOutput {
    var result: VertexOutput; var at = position;
    let slot = u32(slotOpacity.x);
    result.uv = uv; result.light = light; result.dark = dark; result.opacity = slotOpacity.y;
    result.row = 1u + (slot / ${512}u) * ${a}u;
${e==="solid"?"":`    let row = 3u * (slot % ${512}u); let last = regionWindow.regions[row + 2u];
    result.logicalTrim = regionWindow.regions[row]; result.contentOrigin = regionWindow.regions[row + 1u];
    result.quarterTurn = last.x; result.page = vec3u(0u, last.zw);
`}${c===void 0?"":`    s2dRow = result.row; s2dBase = s2dRow + ${r}u;
    ${e==="solid"?"s2dPixel = vec2f(1.0);":`let input = result; s2dPixel = 1.0 / ${$};`}
    let x = s2dWindow.rows[s2dRow]; let y = s2dWindow.rows[s2dRow + 1u];
    let local = s2dMoved(s2dRow, position); var by = s2d_vertex(local, uv) - local;
    let far = length(by); if (far > y.w) { by *= y.w / far; }
    at += vec2f(y.y * by.x - x.y * by.y, x.x * by.y - y.x * by.x) * x.w;
`}    result.position = vec4f(2.0 * (at.x - draw.viewport.z) / draw.viewport.x - 1.0,
        1.0 - 2.0 * (at.y - draw.viewport.w) / draw.viewport.y, 0.0, 1.0);
    return result;
}
`,p=`${n}${b(d)}${i}${s}${E(o,t)}${T(o,d,"draw.viewport.zw")}
var<private> s2dInput: VertexOutput;
fn s2d_tint() -> vec4f {
    let a = s2dInput.opacity * s2dInput.light.a * draw.materialLight.a;
    return vec4f(s2dEncode(clamp(s2dInput.light.rgb * draw.materialLight.rgb, vec3f(), vec3f(1.0))) * a, a);
}
${e==="solid"?`fn s2d_source(uv: vec2f) -> vec4f {
${o.appliesTint?"":`    if (any(uv < vec2f()) || any(uv > vec2f(1.0))) { return vec4f(); }
`}    return ${u("vec4f(1.0)")};
}
`:`fn s2dTexel(uv: vec2f) -> vec4f {
    var input = s2dInput; input.uv = uv; let extent = ${$};
    if (draw.samplerPolicy.z == 2u) { return sampleCodes(input, uv * extent, extent); }
    return sampled(input);
}
fn s2d_source(uv: vec2f) -> vec4f {
${o.appliesTint?"":`    let held = draw.samplerPolicy.xy == vec2u();
    if (any(held & (uv < vec2f())) || any(held & (uv > vec2f(1.0)))) { return vec4f(); }
`}    return ${u("s2dTexel(uv)")};
}
`}@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
    s2dInput = input; s2dRow = input.row; s2dBase = s2dRow + ${r}u;
    s2dPlace = input.position.xy + draw.viewport.zw;
${e==="solid"?`    s2dPixel = abs(dpdx(input.uv)) + abs(dpdy(input.uv));
    let value = vec4f(1.0);
`:`    let extent = ${$}; s2dPixel = 1.0 / extent;
    let texels = input.uv * extent;
    let rho = max(length(dpdx(texels)), length(dpdy(texels)));
    var value = s2dTexel(input.uv);
    if (draw.domain.x == 1u) { value = mipmapped(value, input, rho); }
`}    return s2dKept(s2d_fragment(${u("value")}, input.uv))${o.appliesTint?"":" * input.opacity"};
}
`;return{vertex:v,fragment:p}}l(I,"customShaderWGSL2D");var D=`@vertex fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
    return vec4f(vec2f(f32(index & 1u), f32(index >> 1u)) * 4.0 - 1.0, 0.0, 1.0);
}
`,A=`@group(0) @binding(0) var drawn: texture_2d<f32>;
@fragment fn fragmentMain(@builtin(position) position: vec4f) -> @location(0) vec4f {
    return textureLoad(drawn, vec2i(position.xy), 0);
}
`,C=3600,H=600,B=2e3,x=1,g=2,N=["normal","add-accumulate","multiply-factor","screen","erase"],M=l(({kind:o,blend:e})=>o+":"+e,"variantKey"),W=class{static{l(this,"WebGPUShaderPrograms2D")}#s;#o;#d;#c;heldBack=0;#e=new Map;#i=new Set;#n;#t;#u=new Map;#a=new Map;#v;copy;#r=0;#l=!1;screenCopies=0;screenCopiesSkipped=0;constructor(e,t,n,i){this.#s=e,this.#o=t,this.#d=n,this.#c=i}status(){let e=0,t=0,n=0;for(let i of this.#e.values()){i.finding!==void 0&&n++;for(let s of i.variants.values())s.role!==void 0?e++:i.finding===void 0&&t++}return Object.freeze({programs:e,compiling:t,refused:n,screenCopies:this.screenCopies,screenCopiesSkipped:this.screenCopiesSkipped})}attach(e){if(!this.#l){this.#t=e;for(let t of this.#e.values())for(let n of t.variants.values())this.#g(t,n)}}detach(e){let t=this.#d(),n=[...this.#e.values()].filter(r=>r.drawn!==void 0&&(r.finished===void 0||t-r.finished<B)),i=n.filter(r=>r.finished===void 0),s=i.length>0?i:n,d=i.some(r=>r.held),a=new Set([...this.#e.values()].filter(r=>r.finished!==void 0));this.#t=void 0,this.#u.clear(),this.#a.clear(),this.#v=this.copy=void 0;for(let r of this.#e.values()){r.drawn=r.finished=void 0,r.held=!1;for(let f of r.variants.values())f.role!==void 0&&r.finding===void 0&&(f.settled=y()),f.role=void 0,f.busy=!1}if(this.#n=void 0,!!e){for(let r of this.#e.values())a.has(r)&&!s.includes(r)&&(r.doubt=void 0);for(let r of s){let f=s.length===1;f&&(d||r.doubt!==void 0)?this.#f(r,{stage:"device",target:"wgsl",log:"The graphics device was lost while it drew with this shader for the first time. The shader is off on this Host; look for a loop that is too long."}):(f&&(r.doubt=i.length===1?"drawing":"drawn"),this.#i.add(r))}}}settle(){for(let e of this.#e.values())for(let t of e.variants.values())t.settled.resolve()}close(){this.#l=!0,this.detach(!1),this.settle(),this.#e.clear(),this.#i.clear()}begin(){if(++this.#r%H===0){for(let[e,t]of this.#e)if(t.used<this.#r-C&&![...t.variants.values()].some(n=>n.busy)){for(let n of t.variants.values())n.settled.resolve();this.#e.delete(e),this.#i.delete(t);for(let n of["solid","sampled","filter"])this.#a.delete(e+n)}}}admit(e,t){let n=this.#p(e);return n.used=this.#r,n.finding!==void 0?!1:this.#h(n,t===void 0?{kind:"filter",blend:"normal"}:{kind:t.solid?"solid":"sampled",blend:t.material.blend}).role!==void 0&&this.#w(n)}role(e,t,n="normal"){return this.#e.get(e.id).variants.get(M({kind:t,blend:n})).role}async prepare(e,t){if(this.#l)return;let n=[],i=l((s,d)=>{let a=this.#p(s);a.used=this.#r,a.finding===void 0&&n.push(this.#h(a,d).settled.promise)},"want");if(t===void 0)for(let s of e){let d=[...s.replaces&&this.#e.get(s.replaces)?.variants.values()||[]];if(d.length>0)for(let{variant:a}of d)i(s,a);else if(s.drawing==="offscreen")i(s,{kind:"filter",blend:"normal"});else{for(let a of N)i(s,{kind:"sampled",blend:a});i(s,{kind:"solid",blend:"normal"})}}else for(let s of t.commands)s.kind!=="barrier"&&s.shader!==void 0&&i(e[t.shaderUses[s.shader.use].shaderIndex],{kind:s.kind==="rect"?"solid":"sampled",blend:t.materials[s.materialIndex].blend});await Promise.all(n)}drew(e,t){let n=[];for(let{id:d}of e){let a=this.#e.get(d);a===void 0||a.drawn!==void 0||(a.drawn=this.#d(),n.push(a))}if(n.length===0)return;let i=this.#t,s=!1;this.#c(()=>s||this.#t!==i,()=>{for(let d of n)d.held=!0}),t.then(()=>{if(s=!0,this.#t===i){for(let d of n)if(d.finished=this.#d(),d.doubt==="drawing"&&(d.doubt=void 0),!!this.#i.delete(d)){this.#n=void 0;for(let a of this.#i)for(let r of a.shaders)r.compiled(this.#s)}}},()=>{s=!0})}#w(e){return this.#i.size===0||!this.#i.has(e)?!0:((this.#n===void 0||this.#n.drawn===void 0&&this.#n.used<this.#r-1)&&(this.#n=e),this.#n!==e&&this.heldBack++,this.#n===e)}#p(e){let t=this.#e.get(e.id);return t===void 0&&this.#e.set(e.id,t={id:e.id,shaders:new Set,variants:new Map,finding:void 0,used:this.#r,drawn:void 0,finished:void 0,held:!1,doubt:void 0}),t.shaders.has(e)||(t.shaders.add(e),t.finding!==void 0?e.report(this.#s,t.finding):[...t.variants.values()].some(n=>n.role!==void 0)&&e.compiled(this.#s)),t}#h(e,t){let n=M(t),i=e.variants.get(n);return i===void 0&&(e.variants.set(n,i={variant:t,role:void 0,settled:y(),busy:!1}),this.#g(e,i)),i}#f(e,t){if(e.finding===void 0){e.finding=t,this.#i.delete(e),this.#n===e&&(this.#n=void 0);for(let n of e.shaders)n.report(this.#s,t);for(let n of e.variants.values())n.settled.resolve()}}#g(e,t){let n=this.#t;n===void 0||t.busy||t.role!==void 0||e.finding!==void 0||(t.busy=!0,this.#m(e,t.variant,n).then(i=>{if(this.#t===n&&(t.busy=!1,!(i===void 0||e.finding!==void 0))){t.role=i,t.settled.resolve();for(let s of e.shaders)s.compiled(this.#s)}},i=>{this.#t===n&&(t.busy=!1,this.#f(e,{stage:"link",target:"wgsl",log:i instanceof Error?i.message:String(i)}))}))}async#m(e,t,n){let i=e.shaders.values().next().value;if(await i.prepare("wgsl"),this.#t!==n)return;if(i.text("wgsl","fragment")===void 0&&i.text("wgsl","vertex")===void 0){this.#f(e,{stage:"compile",target:"wgsl",log:"The source has no WebGPU text."});return}let{kind:s,blend:d}=t,a=e.id+s,r=this.#a.get(a);if(r===void 0&&this.#a.set(a,r=this.#x(e,i,s,n)),i.usesScreen){let m=await(this.#v??=this.#y(n));if(this.#t!==n)return;this.copy??=m}let f=await r;if(f===void 0||this.#t!==n)return;let u=this.#b(i,s,n),c=R(s==="solid"?"solid":"sampled",d,this.#o).descriptor,[v]=c.fragment.targets,{blend:p,...h}=v;return{pipeline:await n.pipeline({...c,layout:n.pipelineLayout({bindGroupLayouts:u}),vertex:s==="filter"?{module:f.vertex,entryPoint:"vertexMain"}:{...c.vertex,module:f.vertex},fragment:{module:f.fragment,entryPoint:"fragmentMain",targets:[s==="filter"?h:v]}}),layout:u[0],regions:s==="sampled"?u[1]:void 0,own:u[u.length-1],group:u.length-1}}async#x(e,t,n,i){let s=I(t,n,this.#o),d=["vertex","fragment"].map(f=>({part:f,...k(i,()=>i.module({code:s[f]}))})),a=await Promise.all(d.map(async({part:f,value:u,fault:c})=>{let v=(await u.getCompilationInfo?.())?.messages??[],p=v.find(L=>L.type==="error"),h=await c;if(p===void 0&&h===null)return;let w=t.text("wgsl",f)?.lines.length??0,m=p!==void 0&&p.lineNum>0&&p.lineNum<=w?p.lineNum:void 0;return{stage:"compile",target:"wgsl",part:f,log:p?.message??h.message,...m===void 0?{}:{line:m}}}));if(this.#t!==i)return;let r=a.find(f=>f!==void 0);if(r===void 0)return{vertex:d[0].value,fragment:d[1].value};this.#f(e,r)}async#y(e){let t=e.module({code:D+A}),n=e.groupLayout({entries:[{binding:0,visibility:g,texture:{}}]}),i=await e.pipeline({layout:e.pipelineLayout({bindGroupLayouts:[n]}),vertex:{module:t,entryPoint:"vertexMain"},fragment:{module:t,entryPoint:"fragmentMain",targets:[{format:this.#o?"rgba8unorm":"rgba8unorm-srgb"}]},primitive:{topology:"triangle-list"}});return this.#t===e?{pipeline:i,layout:n}:void 0}#b(e,t,n){let i=l((u,c)=>{let v=this.#u.get(u);return v===void 0&&this.#u.set(u,v=n.groupLayout({entries:c()})),v},"layout"),s=l(u=>({binding:u,visibility:g,texture:{}}),"picture"),d=l(u=>({binding:u,visibility:g,sampler:{}}),"sampler"),a=l((u,c)=>({binding:u,visibility:c,buffer:{}}),"block"),r=i(`${t==="filter"?t:""}${e.textures.length}${e.usesScreen}`,()=>[a(0,t==="filter"?g:x|g),...e.textures.flatMap((u,c)=>[s(1+c),d(5+c)]),...e.usesScreen?[s(9),d(10)]:[],...t==="filter"?[s(11),d(12),a(13,g)]:[]]);if(t==="filter")return[r];let f=i(t,()=>t==="solid"?[a(0,x|g)]:[a(0,x|g),s(1),d(2)]);return t==="solid"?[f,r]:[f,i("regions",()=>[a(0,x)]),r]}};function k(o,e){o.push("validation");let t,n=Promise.resolve(null);try{t=e()}finally{n=o.pop(),n.catch(()=>{})}return{value:t,fault:n}}l(k,"scoped");export{W as WebGPUShaderPrograms2D,I as customShaderWGSL2D};
