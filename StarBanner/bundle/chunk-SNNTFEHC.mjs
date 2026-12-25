// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{a}from"./chunk-2PKRZAXY.mjs";var h=["normal","add-accumulate","add-preserve","multiply-factor","screen","erase"],n=`struct DrawUniform {
    viewport: vec4<f32>, materialLight: vec4<f32>, materialDark: vec4<f32>,
    pageUnits0: vec4<u32>, pageUnits1: vec4<u32>, domain: vec4<u32>,
    samplerPolicy: vec4<u32>, pageExecution: vec4<u32>,
}
@group(0) @binding(0) var<uniform> draw: DrawUniform;
`,c=`fn tint(value: vec4<f32>, light: vec4<f32>, dark: vec3<f32>, opacity: f32) -> vec4<f32> {
    let a = clamp(value.a, 0.0, 1.0);
    // A numerical guard after native sampling, not a per-tap recipe change.
    let p = clamp(value.rgb, vec3<f32>(0.0), vec3<f32>(a));
    let v = p * light.rgb + (vec3<f32>(a) - p) * dark;
    let factor = opacity * light.a * draw.materialLight.a;
    return vec4<f32>(factor * (v * draw.materialLight.rgb + (vec3<f32>(a) - v) * draw.materialDark.rgb), factor * a);
}
`,s=a(e=>e?`fn finished(c: vec4<f32>) -> vec4<f32> {
    let a = clamp(c.a, 0.0, 1.0);
    var u = c.rgb; if (a > 0.0) { u = c.rgb / a; }
    u = clamp(u, vec3<f32>(0.0), vec3<f32>(1.0));
    let e = select(12.92 * u, 1.055 * pow(u, vec3<f32>(1.0 / 2.4)) - vec3<f32>(0.055), u > vec3<f32>(0.0031308));
    if (a > 0.0) { return vec4<f32>(a * e, a); }
    return vec4<f32>(e, a);
}
`:`fn finished(c: vec4<f32>) -> vec4<f32> { return c; }
`,"finished"),v=n+c+`struct VertexOutput {
    @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32>,
    @location(1) light: vec4<f32>, @location(2) dark: vec3<f32>, @location(3) @interpolate(flat) opacity: f32,
}
@vertex fn vertexMain(@location(0) position: vec2<f32>, @location(1) uv: vec2<f32>,
    @location(2) light: vec4<f32>, @location(3) dark: vec3<f32>, @location(4) slotOpacity: vec2<f32>) -> VertexOutput {
    var result: VertexOutput;
    result.position = vec4<f32>(2.0 * (position.x - draw.viewport.z) / draw.viewport.x - 1.0,
        1.0 - 2.0 * (position.y - draw.viewport.w) / draw.viewport.y, 0.0, 1.0);
    result.uv = uv; result.light = light; result.dark = dark; result.opacity = slotOpacity.y; return result;
}
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
    return finished(tint(vec4<f32>(1.0), input.light, input.dark, input.opacity));
}
`,f=a(e=>n+c+`struct RegionWindow { regions: array<vec4<u32>, 1023> }
@group(1) @binding(0) var<uniform> regionWindow: RegionWindow;
struct VertexOutput {
    @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32>,
    @location(1) light: vec4<f32>, @location(2) dark: vec3<f32>, @location(3) @interpolate(flat) opacity: f32,
    @location(4) @interpolate(flat) logicalTrim: vec4<u32>, @location(5) @interpolate(flat) contentOrigin: vec4<u32>,
    @location(6) @interpolate(flat) quarterTurn: u32, @location(7) @interpolate(flat) page: vec3<u32>,
}
@vertex fn vertexMain(@location(0) position: vec2<f32>, @location(1) uv: vec2<f32>,
    @location(2) light: vec4<f32>, @location(3) dark: vec3<f32>, @location(4) slotOpacity: vec2<f32>) -> VertexOutput {
    var result: VertexOutput;
    result.position = vec4<f32>(2.0 * (position.x - draw.viewport.z) / draw.viewport.x - 1.0,
        1.0 - 2.0 * (position.y - draw.viewport.w) / draw.viewport.y, 0.0, 1.0);
    result.uv = uv; result.light = light; result.dark = dark; result.opacity = slotOpacity.y;
    let row = 3u * u32(slotOpacity.x);
    result.logicalTrim = regionWindow.regions[row]; result.contentOrigin = regionWindow.regions[row + 1u];
    let last = regionWindow.regions[row + 2u];
    result.quarterTurn = last.x;
    var unit = 0u;${e?`
    for (var i = 1u; i < 4u; i++) { if (draw.pageUnits0[i] == last.y) { unit = i; } }
    for (var i = 0u; i < 4u; i++) { if (draw.pageUnits1[i] == last.y) { unit = i + 4u; } }`:""}
    result.page = vec3<u32>(unit, last.zw); return result;
}
`,"header"),r=a(e=>`    switch unit {
${[1,2,3,4,5,6,7].map(t=>`        case ${t}u: { return ${e("page"+t)}; }`).join(`
`)}
        default: { return ${e("page0")}; }
    }`,"units"),d=a(e=>`@group(0) @binding(1) var page0: texture_2d<f32>;
@group(0) @binding(2) var pageSampler: sampler;
${e?[1,2,3,4,5,6,7].map(t=>`@group(0) @binding(${2+t}) var page${t}: texture_2d<f32>;`).join(`
`)+`
`:""}fn pageLoad(unit: u32, at: vec2<i32>) -> vec4<f32> {
${e?r(t=>`textureLoad(${t}, at, 0)`):"    return textureLoad(page0, at, 0);"}
}
fn levelLoad(unit: u32, at: vec2<i32>, level: i32) -> vec4<f32> {
${e?r(t=>`textureLoad(${t}, at, level)`):"    return textureLoad(page0, at, level);"}
}
fn pageSample(unit: u32, at: vec2<f32>) -> vec4<f32> {
${e?r(t=>`textureSampleLevel(${t}, pageSampler, at, 0.0)`):"    return textureSampleLevel(page0, pageSampler, at, 0.0);"}
}
`,"pages"),g=`// A logical texel of a region of this extent: wrapped on an axis that repeats, held at the edge on one that does not.
// The period is the region's untrimmed size, so its trimmed margins are transparent in every tile.
fn regionIndex(logical: vec2<i32>, extent: vec2<i32>) -> vec2<i32> {
    return vec2<i32>(addressed(logical.x, extent.x, draw.samplerPolicy.x),
        addressed(logical.y, extent.y, draw.samplerPolicy.y));
}
// The coordinate of a region in its logical texels, clamped to its extent on an axis that does not repeat.
fn regionCoordinate(uv: vec2<f32>, extent: vec2<f32>) -> vec2<f32> {
    let q = uv * extent;
    return select(clamp(q, vec2<f32>(0.0), extent), q, draw.samplerPolicy.xy != vec2<u32>(0u));
}
`,x=a(e=>`fn addressed(value: i32, extent: i32, mode: u32) -> i32 {
    if (mode == 0u) { return clamp(value, 0, extent - 1); }
    if (mode == 1u) { return ((value % extent) + extent) % extent; }
    let period = 2 * extent; let index = ((value % period) + period) % period;
    return select(index, period - 1 - index, index >= extent);
}
${e?g:""}fn regionTap(logical: vec2<i32>, input: VertexOutput) -> vec4<f32> {
    let index = ${e?"regionIndex(logical, vec2<i32>(input.logicalTrim.xy))":"clamp(logical, vec2<i32>(0), vec2<i32>(input.logicalTrim.xy) - vec2<i32>(1))"};
    let local = index - vec2<i32>(input.logicalTrim.zw);
    let size = vec2<i32>(input.contentOrigin.xy);
    if (any(local < vec2<i32>(0)) || any(local >= size)) { return vec4<f32>(0.0); }
    var packed = local;
    switch input.quarterTurn {
        case 1u: { packed = vec2<i32>(size.y - 1 - local.y, local.x); }
        case 2u: { packed = size - vec2<i32>(1) - local; }
        case 3u: { packed = vec2<i32>(local.y, size.x - 1 - local.x); }
        default: {}
    }
    return pageLoad(input.page.x, vec2<i32>(input.contentOrigin.zw) + packed);
}
fn sampled(input: VertexOutput) -> vec4<f32> {
    let uv = input.uv;
    let pageSize = vec2<f32>(input.page.yz);
    if (draw.domain.w == 1u) {
        if (draw.samplerPolicy.z == 1u) { return pageSample(input.page.x, uv); }
        let q = uv * pageSize;
        let index = vec2<i32>(floor(q));
        return pageLoad(input.page.x, vec2<i32>(addressed(index.x, i32(input.page.y), draw.samplerPolicy.x),
            addressed(index.y, i32(input.page.z), draw.samplerPolicy.y)));
    }
    let extent = vec2<f32>(input.logicalTrim.xy);
    // Clamp only after fragment interpolation, before any integer conversion.
    let q = ${e?"regionCoordinate(uv, extent)":"clamp(uv * extent, vec2<f32>(0.0), extent)"};
    if (draw.samplerPolicy.z != 1u) { return regionTap(vec2<i32>(floor(q)), input); }
${e?`    // A region that repeats mixes its four wrapped taps, so that tiles meet as the texels of one image do.
    if (draw.samplerPolicy.w == 1u || any(draw.samplerPolicy.xy != vec2<u32>(0u))) {`:"    if (draw.samplerPolicy.w == 1u) {"}
        let shifted = q - vec2<f32>(0.5); let base = vec2<i32>(floor(shifted)); let w = fract(shifted);
        return mix(mix(regionTap(base, input), regionTap(base + vec2<i32>(1, 0), input), w.x),
            mix(regionTap(base + vec2<i32>(0, 1), input), regionTap(base + vec2<i32>(1, 1), input), w.x), w.y);
    }
    let r = clamp(q, vec2<f32>(0.5), extent - vec2<f32>(0.5));
    let trim = vec2<f32>(input.logicalTrim.zw); let size = vec2<f32>(input.contentOrigin.xy);
    let c = clamp(r, trim + vec2<f32>(0.5), trim + size - vec2<f32>(0.5));
    let coverage = min(vec2<f32>(1.0), min(max(vec2<f32>(0.0), r - trim + vec2<f32>(0.5)),
        max(vec2<f32>(0.0), trim + size + vec2<f32>(0.5) - r)));
    let local = c - trim; var packed = local;
    switch input.quarterTurn {
        case 1u: { packed = vec2<f32>(size.y - local.y, local.x); }
        case 2u: { packed = size - local; }
        case 3u: { packed = vec2<f32>(local.y, size.x - local.x); }
        default: {}
    }
    return pageSample(input.page.x, (vec2<f32>(input.contentOrigin.zw) + packed) / pageSize)
        * (coverage.x * coverage.y);
}
// A draw whose material asks for smaller copies reads them when it is drawn smaller than its texels, by the
// same rules as the WebGL2 Host: see MIPMAPPED there. Its texels are loaded, never filtered by a sampler.
fn levelPage(q: vec2<f32>, level: i32, modes: vec2<u32>, input: VertexOutput) -> vec4<f32> {
    let full = vec2<i32>(input.page.yz);
    let size = max(vec2<i32>(1), full >> vec2<u32>(u32(level)));
    let shifted = q * vec2<f32>(size) / vec2<f32>(full) - vec2<f32>(0.5);
    let base = vec2<i32>(floor(shifted)); let w = fract(shifted);
    var taps: array<vec4<f32>, 4>;
    for (var i = 0; i < 4; i++) {
        let at = base + vec2<i32>(i & 1, i >> 1u);
        taps[i] = levelLoad(input.page.x, vec2<i32>(addressed(at.x, size.x, modes.x), addressed(at.y, size.y, modes.y)), level);
    }
    return mix(mix(taps[0], taps[1], w.x), mix(taps[2], taps[3], w.x), w.y);
}
fn levelRegionTap(logical: vec2<i32>, level: i32, input: VertexOutput) -> vec4<f32> {
    let shift = vec2<u32>(u32(level));
    let extent = vec2<i32>(input.logicalTrim.xy) >> shift;
    let index = ${e?"regionIndex(logical, extent)":"clamp(logical, vec2<i32>(0), extent - vec2<i32>(1))"};
    let local = index - (vec2<i32>(input.logicalTrim.zw) >> shift);
    let size = vec2<i32>(input.contentOrigin.xy) >> shift;
    if (any(local < vec2<i32>(0)) || any(local >= size)) { return vec4<f32>(0.0); }
    var packed = local;
    switch input.quarterTurn {
        case 1u: { packed = vec2<i32>(size.y - 1 - local.y, local.x); }
        case 2u: { packed = size - vec2<i32>(1) - local; }
        case 3u: { packed = vec2<i32>(local.y, size.x - 1 - local.x); }
        default: {}
    }
    return levelLoad(input.page.x, (vec2<i32>(input.contentOrigin.zw) >> shift) + packed, level);
}
fn atLevel(input: VertexOutput, level: i32) -> vec4<f32> {
    if (draw.domain.w == 1u) { return levelPage(input.uv * vec2<f32>(input.page.yz), level, draw.samplerPolicy.xy, input); }
    let extent = vec2<f32>(input.logicalTrim.xy);
    let q = ${e?"regionCoordinate(input.uv, extent)":"clamp(input.uv * extent, vec2<f32>(0.0), extent)"};
    if (draw.domain.z == 1u) { return levelPage(q, level, ${e?"draw.samplerPolicy.xy":"vec2<u32>(0u)"}, input); }
    let shifted = q / f32(1 << u32(level)) - vec2<f32>(0.5);
    let base = vec2<i32>(floor(shifted)); let w = fract(shifted);
    return mix(mix(levelRegionTap(base, level, input), levelRegionTap(base + vec2<i32>(1, 0), level, input), w.x),
        mix(levelRegionTap(base + vec2<i32>(0, 1), level, input), levelRegionTap(base + vec2<i32>(1, 1), level, input), w.x), w.y);
}
fn mipmapped(top: vec4<f32>, input: VertexOutput, rho: f32) -> vec4<f32> {
    let deepest = i32(draw.domain.y);
    let lod = clamp(log2(max(rho, 1e-6)), 0.0, f32(deepest));
    if (lod <= 0.0) { return top; }
    let level = i32(floor(lod));
    let blend = lod - f32(level);
    var near = top;
    if (level > 0) { near = atLevel(input, level); }
    if (level >= deepest || blend == 0.0) { return near; }
    return mix(near, atLevel(input, level + 1), blend);
}
// Reuse the nearest address/trim path for policy 2. A zero-alpha texel contributes no colour.
fn sampleCodes(input: VertexOutput, texels: vec2<f32>, extent: vec2<f32>) -> vec4<f32> {
    let shifted = texels - vec2<f32>(0.5);
    let first = floor(shifted) + vec2<f32>(0.5);
    let weight = fract(shifted);
    var total = vec4<f32>(0.0);
    for (var i = 0u; i < 4u; i++) {
        let offset = vec2<f32>(f32(i & 1u), f32(i >> 1u));
        var corner = input;
        corner.uv = (first + offset) / extent;
        let tap = sampled(corner);
        if (tap.a > 0.0) {
            let light = clamp(tap.rgb / tap.a, vec3<f32>(0.0), vec3<f32>(1.0));
            let code = select(12.92 * light, 1.055 * pow(light, vec3<f32>(1.0 / 2.4)) - vec3<f32>(0.055),
                light > vec3<f32>(0.0031308));
            let w = mix(vec2<f32>(1.0) - weight, weight, offset);
            total += vec4<f32>(code, 1.0) * (tap.a * w.x * w.y);
        }
    }
    if (total.a == 0.0) { return vec4<f32>(0.0); }
    let code = total.rgb / total.a;
    let light = select(code / 12.92, pow((code + vec3<f32>(0.055)) / 1.055, vec3<f32>(2.4)),
        code > vec3<f32>(0.04045));
    return vec4<f32>(light * total.a, total.a);
}
@fragment fn fragmentMain(input: VertexOutput) -> @location(0) vec4<f32> {
    // Derivatives are taken here, where every fragment of the draw runs: the block is the same for all of them.
    var extent = vec2<f32>(input.logicalTrim.xy);
    if (draw.domain.w == 1u) { extent = vec2<f32>(input.page.yz); }
    let texels = input.uv * extent;
    let rho = max(length(dpdx(texels)), length(dpdy(texels)));
    var value: vec4<f32>;
    if (draw.samplerPolicy.z == 2u) { value = sampleCodes(input, texels, extent); }
    else { value = sampled(input); }
    if (draw.domain.x == 1u) { value = mipmapped(value, input, rho); }
    return finished(tint(value, input.light, input.dark, input.opacity));
}
`,"sampledStage");function m(e){let t={operation:"add",srcFactor:"one",dstFactor:"one-minus-src-alpha"};return e==="add-accumulate"?{color:{operation:"add",srcFactor:"one",dstFactor:"one"},alpha:{operation:"add",srcFactor:"one",dstFactor:"one"}}:e==="erase"?{color:{operation:"add",srcFactor:"zero",dstFactor:"one-minus-src-alpha"},alpha:{operation:"add",srcFactor:"zero",dstFactor:"one-minus-src-alpha"}}:e==="add-preserve"?{color:{operation:"add",srcFactor:"one",dstFactor:"one"},alpha:{operation:"add",srcFactor:"zero",dstFactor:"one"}}:{color:{operation:"add",srcFactor:e==="multiply-factor"?"dst":"one",dstFactor:e==="screen"?"one-minus-src":"one-minus-src-alpha"},alpha:t}}a(m,"blendState");var w=["solid","sampled","paged"];function y(e,t,i,u,l=!1,p=!1){let o=e({code:s(l)+(i==="solid"?v:f(i==="paged")+d(i==="paged")+x(p))});return t({layout:"auto",vertex:{module:o,entryPoint:"vertexMain",buffers:[{arrayStride:52,stepMode:"vertex",attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"},{shaderLocation:2,offset:16,format:"float32x4"},{shaderLocation:3,offset:32,format:"float32x3"},{shaderLocation:4,offset:44,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fragmentMain",targets:[{format:l?"rgba8unorm":"rgba8unorm-srgb",writeMask:15,blend:m(u)}]},primitive:{topology:"triangle-list",frontFace:"ccw",cullMode:"none",unclippedDepth:!1},multisample:{count:1,alphaToCoverageEnabled:!1}})}a(y,"createSharedWebGPUPipeline");export{h as a,w as b,y as c};
