// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{h as T}from"./chunk-JF2OSOGG.mjs";import{b}from"./chunk-SDX6IB7H.mjs";import{a as r}from"./chunk-2PKRZAXY.mjs";var k=52,g=341,R=16368,$=33554432,E=16777216,D=50331648,G=67108864,F=33554432,P=100663296;function d(e){throw b(new T(e))}r(d,"fail");function A(e){return(!Number.isSafeInteger(e)||e<4||e>256||e%4!==0)&&d("device"),{sharedStride:Math.ceil(128/e)*e}}r(A,"qualifySharedWebGL2Alignment");function j(e,t,a){let{sharedStride:i}=A(t),o=e.length;(!Number.isSafeInteger(o)||o<0||o>65536)&&d("budget");let p=o*i,m=[],s=0;for(let c=0;c<o;c++){let n=e[c],l=n.data.byteLength;(!Number.isSafeInteger(n.vertexCount)||n.vertexCount<=0||!Number.isSafeInteger(l)||l<=0||l!==k*n.vertexCount||l>$-s||n.uniform.byteLength!==128)&&d("budget"),m.push({draw:n,vertexOffset:s,firstVertex:s/k,uniformOffset:c*i,uniformSize:128}),s+=l}(p>E||p>D-s)&&d("budget");let y;if(e.some(c=>c.regionWindow>=0)){let c=a?a.length/12:0,n=Math.ceil(c/g);(!a||!Number.isSafeInteger(c)||c<=0||c>4096||e.some(v=>v.regionWindow>=n))&&d("budget");let l=Math.ceil(R/t)*t,w=[];for(let v=0;v<n;v++)w.push({offset:v*l,data:a.subarray(12*g*v,Math.min(a.length,12*g*(v+1)))});y={bytes:(n-1)*l+R,stride:l,windows:w}}return{vertexBytes:s,uniformBytes:p,sharedRanges:m,regionTable:y}}r(j,"planSharedWebGL2Arenas");function U(e){let t=e.sharedRanges;return t.length===1?t[0].draw.data:O(e,new Float32Array(e.vertexBytes/4))}r(U,"packSharedWebGL2Vertices");function O(e,t){for(let a of e.sharedRanges)t.set(a.draw.data,a.vertexOffset/4);return t}r(O,"fillVertexRows");var z=class{static{r(this,"SharedWebGL2VertexUpload")}rows;writing=!1;write(t,a){if(t.sharedRanges.length<2||this.writing||t.vertexBytes>2*1024*1024){a(U(t));return}let i=t.vertexBytes/4;(!this.rows||this.rows.length<i)&&(this.rows=new Float32Array(i));let o=this.rows.length===i?this.rows:this.rows.subarray(0,i);this.writing=!0;try{a(O(t,o))}finally{this.writing=!1}}clear(){this.rows=void 0}};function X(e){let t=e.sharedRanges,a=t[t.length-1],i=new Uint8Array(a.uniformOffset+a.uniformSize);for(let o of t)i.set(o.draw.uniform,o.uniformOffset);return i}r(X,"packSharedWebGL2Uniforms");function H(e){let t=e.windows,a=t[t.length-1];if(t.length===1)return a.data;let i=new Uint32Array((a.offset+a.data.byteLength)/4);for(let o of t)i.set(o.data,o.offset/4);return i}r(H,"packSharedWebGL2RegionTable");function f(e,t,a){(!Number.isSafeInteger(e)||e<0||!Number.isSafeInteger(t)||t<0||t>a-e)&&d("backpressure")}r(f,"pending");function Y(e,t){f(t.pendingVertexArenaBytes,e.vertexBytes,G),f(t.pendingUniformArenaBytes,e.uniformBytes,F),f(t.pendingVertexArenaBytes+t.pendingUniformArenaBytes,e.vertexBytes+e.uniformBytes,P)}r(Y,"checkSharedWebGL2ArenaCapacity");var Q=`#version 300 es
precision highp float;
uniform vec2 origin, extent, viewportSize;
out vec2 layerUV;
const vec2 corners[6] = vec2[6](vec2(0,0), vec2(0,1), vec2(1,0), vec2(1,0), vec2(0,1), vec2(1,1));
void main() {
    vec2 corner = corners[gl_VertexID];
    vec2 position = (origin + extent * corner) / viewportSize;
    gl_Position = vec4(2.0 * position.x - 1.0, 1.0 - 2.0 * position.y, 0.0, 1.0);
    layerUV = vec2(corner.x, 1.0 - corner.y);
}`,Z=`#version 300 es
precision highp float;
uniform sampler2D layerTexture;
in vec2 layerUV;
out vec4 color;
void main() { color = texture(layerTexture, layerUV); }`,ee=`#version 300 es
precision highp float;
uniform sampler2D layerTexture;
uniform vec2 viewportSize, effectMin, effectMax, multiplyRG, multiplyBAddR, addGB;
in vec2 layerUV;
out vec4 color;
void main() {
    color = texture(layerTexture, layerUV);
    vec2 center = vec2(gl_FragCoord.x, viewportSize.y - gl_FragCoord.y);
    if (all(greaterThanEqual(center, effectMin)) && all(lessThan(center, effectMax))) {
        vec3 scale = vec3(multiplyRG, multiplyBAddR.x);
        vec3 add = vec3(multiplyBAddR.y, addGB);
        // Add light in linear premultiplied space and preserve coverage.
        color.rgb = min(color.rgb * scale + color.a * add, vec3(color.a));
    }
}`,u=`layout(std140) uniform DrawUniform {
    vec4 viewport;
    vec4 materialLight;
    vec4 materialDark;
    uvec4 pageUnits0;
    uvec4 pageUnits1;
    uvec4 domain;
    uvec4 samplerPolicy;
    uvec4 pageExecution;
};
`,V=`layout(std140) uniform RegionWindow {
    uvec4 regions[1023];
};
`,C=`    // Prepared positions use top-left backing pixels; the GL viewport starts at (0, 0).
    gl_Position = vec4(2.0 * position.x / viewport.x - 1.0,
        1.0 - 2.0 * position.y / viewport.y, 0.0, 1.0);
    vertexUV = uv;
    vertexLight = light;
    vertexDark = dark;
    drawOpacity = slotOpacity.y;
`,L=r((e,t)=>`vec4 sampleCodes(vec2 texels, vec2 extent) {
    vec2 shifted = texels - vec2(0.5);
    vec2 first = floor(shifted);
    vec2 weight = fract(shifted);
    vec4 total = vec4(0.0);
    for (int i = 0; i < 4; ++i) {
        vec2 offset = vec2(i & 1, i >> 1);
        vec2 at = first + offset;
        vec2 held = ${t?"mix(clamp(at, vec2(0.0), extent), at, notEqual(samplerPolicy.xy, uvec2(0u)))":"clamp(at, vec2(0.0), extent)"};
        vec4 tap = domain.w == 1u ? ${e?"hardwareTap((at + vec2(0.5)) / extent, 0.0)":"pageTap(ivec2(at), samplerPolicy.xy)"}
            : ${e?t?"hardwareRegionTexel(ivec2(held), 0)":"hardwareNearestRegion(held, extent)":"regionTap(ivec2(held))"};
        if (tap.a > 0.0) {
            vec3 light = clamp(tap.rgb / tap.a, vec3(0.0), vec3(1.0));
            vec3 code = mix(12.92 * light, 1.055 * pow(light, vec3(1.0 / 2.4)) - vec3(0.055),
                greaterThan(light, vec3(0.0031308)));
            vec2 w = mix(vec2(1.0) - weight, weight, offset);
            total += vec4(code, 1.0) * (tap.a * w.x * w.y);
        }
    }
    if (total.a == 0.0) { return vec4(0.0); }
    vec3 code = total.rgb / total.a;
    vec3 light = mix(code / 12.92, pow((code + vec3(0.055)) / 1.055, vec3(2.4)),
        greaterThan(code, vec3(0.04045)));
    return vec4(light * total.a, total.a);
}
`,"codeFilter"),x=`vec4 tinted(vec4 value) {
    float a = clamp(value.a, 0.0, 1.0);
    // A numerical guard after sampling, never a per-tap recipe change.
    vec3 p = clamp(value.rgb, vec3(0.0), vec3(a));
    vec3 v = p * vertexLight.rgb + (vec3(a) - p) * vertexDark;
    float factor = drawOpacity * vertexLight.a * materialLight.a;
    return vec4(factor * (v * materialLight.rgb + (vec3(a) - v) * materialDark.rgb), factor * a);
}
`,h=r(e=>e?`vec4 finished(vec4 c) {
    float a = clamp(c.a, 0.0, 1.0);
    vec3 u = clamp(a > 0.0 ? c.rgb / a : c.rgb, vec3(0.0), vec3(1.0));
    vec3 e = mix(12.92 * u, 1.055 * pow(u, vec3(1.0 / 2.4)) - vec3(0.055), greaterThan(u, vec3(0.0031308)));
    return vec4(a > 0.0 ? a * e : e, a);
}
`:`vec4 finished(vec4 c) { return c; }
`,"finished"),te=`#version 300 es
precision highp float;
precision highp int;
${u}
${V}
layout(location = 0) in vec2 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec4 light;
layout(location = 3) in vec3 dark;
layout(location = 4) in vec2 slotOpacity;
out vec2 vertexUV;
out vec4 vertexLight;
out vec3 vertexDark;
flat out float drawOpacity;
flat out uvec4 logicalTrim;
flat out uvec4 contentOrigin;
flat out uint quarterTurn;
// The texture unit that holds the page of the region, and the page's width and height.
flat out uvec3 pageOfRegion;
void main() {
${C}
    int row = 3 * int(slotOpacity.x);
    logicalTrim = regions[row];
    contentOrigin = regions[row + 1];
    uvec4 last = regions[row + 2];
    quarterTurn = last.x;
    uint unit = 0u;
    for (int i = 1; i < 4; i++) { if (pageUnits0[i] == last.y) { unit = uint(i); } }
    for (int i = 0; i < 4; i++) { if (pageUnits1[i] == last.y) { unit = uint(i + 4); } }
    pageOfRegion = uvec3(unit, last.zw);
}
`,ae=`#version 300 es
precision highp float;
precision highp int;
${u}
layout(location = 0) in vec2 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec4 light;
layout(location = 3) in vec3 dark;
layout(location = 4) in vec2 slotOpacity;
out vec2 vertexUV;
out vec4 vertexLight;
out vec3 vertexDark;
flat out float drawOpacity;
void main() {
${C}
}
`,I=r(e=>`#version 300 es
precision highp float;
precision highp int;
${u}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
layout(location = 0) out vec4 fragmentColor;

${x}
${h(e)}
void main() { fragmentColor = finished(tinted(vec4(1.0))); }
`,"sharedWebGL2SolidFragment"),ie=I(!1),q=`ivec2 regionIndex(ivec2 logical, ivec2 extent) {
    return ivec2(addressed(logical.x, extent.x, samplerPolicy.x), addressed(logical.y, extent.y, samplerPolicy.y));
}

vec2 regionCoordinate(vec2 coordinate, vec2 extent) {
    vec2 q = coordinate * extent;
    return mix(clamp(q, vec2(0.0), extent), q, notEqual(samplerPolicy.xy, uvec2(0u)));
}
`,W=r(e=>`// One texel at (at, level): of the page, addressed by modes on a level of size texels; or, of a region, its logical
${e?`// texel on that level, wrapped or clamped to its logical extent, turned as it is packed and transparent outside its
// content.`:"// texel on that level, clamped to its logical extent, turned as it is packed and transparent outside its content."}
vec4 levelTap(ivec2 at, int level, bool region, ivec2 size, uvec2 modes) {
    ivec2 index;
    if (region) {
        ivec2 clamped = ${e?"regionIndex(at, ivec2(logicalTrim.xy) >> level)":"clamp(at, ivec2(0), (ivec2(logicalTrim.xy) >> level) - ivec2(1))"};
        ivec2 local = clamped - (ivec2(logicalTrim.zw) >> level);
        ivec2 content = ivec2(contentOrigin.xy) >> level;
        if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, content))) { return vec4(0.0); }
        ivec2 packedCoordinate = local;
        switch (quarterTurn) {
            case 1u: packedCoordinate = ivec2(content.y - 1 - local.y, local.x); break;
            case 2u: packedCoordinate = content - ivec2(1) - local; break;
            case 3u: packedCoordinate = ivec2(local.y, content.x - 1 - local.x); break;
            default: break;
        }
        index = (ivec2(contentOrigin.zw) >> level) + packedCoordinate;
    } else {
        index = ivec2(addressed(at.x, size.x, modes.x), addressed(at.y, size.y, modes.y));
    }
    return decodedLevelTap(index, level);
}

vec4 atLevel(vec2 coordinate, int level) {
    ivec2 size = max(ivec2(1), ivec2(pageOfRegion.yz) >> level);
    vec2 extent = vec2(logicalTrim.xy);
    vec2 q = ${e?"regionCoordinate(coordinate, extent)":"clamp(coordinate * extent, vec2(0.0), extent)"};
    vec2 shifted;
    bool region = false;
${e?`    // A region's address modes are clamp, or repeat on an axis that repeats.
    uvec2 modes = samplerPolicy.xy;`:"    uvec2 modes = uvec2(0u);"}
    if (domain.w == 1u) {
        vec2 position = coordinate * vec2(pageOfRegion.yz);
        shifted = position * vec2(size) / vec2(pageOfRegion.yz) - vec2(0.5);${e?"":`
        modes = samplerPolicy.xy;`}
    } else if (domain.z == 1u) {
        shifted = q * vec2(size) / vec2(pageOfRegion.yz) - vec2(0.5);
    } else {
        shifted = q / float(1 << level) - vec2(0.5);
        region = true;
    }
    ivec2 base = ivec2(floor(shifted));
    vec2 weight = fract(shifted);
    // The two taps of each row are mixed first, then the rows, in the order the separate taps were mixed.
    vec4 top = vec4(0.0), bottom = vec4(0.0);
    for (int i = 0; i < 4; i++) {
        vec4 value = levelTap(base + ivec2(i & 1, i >> 1), level, region, size, modes);
        if (i == 0) { top = value; }
        else if (i == 1) { top = mix(top, value, weight.x); }
        else if (i == 2) { bottom = value; }
        else { bottom = mix(bottom, value, weight.x); }
    }
    return mix(top, bottom, weight.y);
}

vec4 mipmapped(vec4 top, vec2 coordinate, float rho) {
    int deepest = int(domain.y);
    float lod = clamp(log2(max(rho, 1e-6)), 0.0, float(deepest));
    if (lod <= 0.0) { return top; }
    int level = int(floor(lod));
    float blend = lod - float(level);
    vec4 near = level == 0 ? top : atLevel(coordinate, level);
    if (level >= deepest || blend == 0.0) { return near; }
    return mix(near, atLevel(coordinate, level + 1), blend);
}`,"mipmapped"),S=r((e,t,a=!1)=>`#version 300 es
precision highp float;
precision highp int;
${u}
${e?[0,1,2,3,4,5,6,7].map(i=>`uniform highp sampler2D page${i};`).join(`
`):"uniform highp sampler2D page;"}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
flat in uvec4 logicalTrim;
flat in uvec4 contentOrigin;
flat in uint quarterTurn;
flat in uvec3 pageOfRegion;
layout(location = 0) out vec4 fragmentColor;

vec3 decoded(vec3 value) {
    return mix(value / 12.92, pow((value + vec3(0.055)) / 1.055, vec3(2.4)),
        greaterThan(value, vec3(0.04045)));
}

vec4 decodedLevelTap(ivec2 index, int level) {
    // Canonical rows retain their CPU order on upload. RGBA8 performs no sRGB decode.
    // Every read of a page is this one fetch${e?" from the unit that holds the region's page":""}.
${e?`    vec4 value;
    switch (pageOfRegion.x) {
${[1,2,3,4,5,6,7].map(i=>`        case ${i}u: value = texelFetch(page${i}, index, level); break;`).join(`
`)}
        default: value = texelFetch(page0, index, level); break;
    }`:"    vec4 value = texelFetch(page, index, level);"}
    return vec4(decoded(value.rgb), value.a);
}

vec4 decodedPageTap(ivec2 index) { return decodedLevelTap(index, 0); }

int wrapped(int value, int period) {
    // GLSL ES leaves negative integer remainder undefined. Both % operands stay non-negative.
    return value < 0 ? period - 1 - ((-1 - value) % period) : value % period;
}

int addressed(int value, int extent, uint mode) {
    if (mode == 0u) { return clamp(value, 0, extent - 1); }
    if (mode == 1u) { return wrapped(value, extent); }
    int period = 2 * extent;
    int index = wrapped(value, period);
    return index >= extent ? period - 1 - index : index;
}
${a?q:""}
vec4 pageTap(ivec2 index, uvec2 modes) {
    return decodedPageTap(ivec2(addressed(index.x, int(pageOfRegion.y), modes.x),
        addressed(index.y, int(pageOfRegion.z), modes.y)));
}

// The texel of the page at shifted, or, when linear, the four from shifted on, mixed by its fraction: a linear read
// has shifted its position by half a texel. Decode each integer tap before interpolation, including at repeat/mirror
// seams.
vec4 pageTaps(vec2 shifted, bool linear, uvec2 modes) {
    ivec2 base = ivec2(floor(shifted));
    vec4 top = pageTap(base, modes);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, pageTap(base + ivec2(1, 0), modes), weight.x),
        mix(pageTap(base + ivec2(0, 1), modes), pageTap(base + ivec2(1, 1), modes), weight.x), weight.y);
}

vec4 regionTap(ivec2 logical) {
    ivec2 index = ${a?"regionIndex(logical, ivec2(logicalTrim.xy))":"clamp(logical, ivec2(0), ivec2(logicalTrim.xy) - ivec2(1))"};
    ivec2 local = index - ivec2(logicalTrim.zw);
    ivec2 size = ivec2(contentOrigin.xy);
    if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, size))) { return vec4(0.0); }
    ivec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = ivec2(size.y - 1 - local.y, local.x); break;
        case 2u: packedCoordinate = size - ivec2(1) - local; break;
        case 3u: packedCoordinate = ivec2(local.y, size.x - 1 - local.x); break;
        default: break;
    }
    return decodedPageTap(ivec2(contentOrigin.zw) + packedCoordinate);
}

// The same for the logical texels of the region.
vec4 regionTaps(vec2 shifted, bool linear) {
    ivec2 base = ivec2(floor(shifted));
    vec4 top = regionTap(base);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, regionTap(base + ivec2(1, 0)), weight.x),
        mix(regionTap(base + ivec2(0, 1)), regionTap(base + ivec2(1, 1)), weight.x), weight.y);
}

vec4 sampled(vec2 coordinate) {
    // A nearest read and a linear read of the same texels share their taps, and each shifts its position in the
    // expression that computes it.
    if (domain.w == 1u) {
        // Existing preparation bounds these interpolated texel coordinates to 8192 or 2^20.
        vec2 q = coordinate * vec2(pageOfRegion.yz);
        bool linear = samplerPolicy.z == 1u;
        return pageTaps(linear ? q - vec2(0.5) : q, linear, samplerPolicy.xy);
    }
    vec2 extent = vec2(logicalTrim.xy);
    // Clamp after fragment interpolation, before integer conversion.
${a?["    vec2 q = regionCoordinate(coordinate, extent);","    // A region that repeats mixes its four wrapped taps, so that tiles meet as the texels of one image do.","    if (samplerPolicy.z != 1u || samplerPolicy.w == 1u || any(notEqual(samplerPolicy.xy, uvec2(0u)))) {"].join(`
`):["    vec2 q = clamp(coordinate * extent, vec2(0.0), extent);","    if (samplerPolicy.z != 1u || samplerPolicy.w == 1u) {"].join(`
`)}
        bool linear = samplerPolicy.z == 1u;
        return regionTaps(linear ? q - vec2(0.5) : q, linear);
    }
    vec2 r = clamp(q, vec2(0.5), extent - vec2(0.5));
    vec2 trim = vec2(logicalTrim.zw);
    vec2 size = vec2(contentOrigin.xy);
    vec2 c = clamp(r, trim + vec2(0.5), trim + size - vec2(0.5));
    vec2 coverage = min(vec2(1.0), min(max(vec2(0.0), r - trim + vec2(0.5)),
        max(vec2(0.0), trim + size + vec2(0.5) - r)));
    vec2 local = c - trim;
    vec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = vec2(size.y - local.y, local.x); break;
        case 2u: packedCoordinate = size - local; break;
        case 3u: packedCoordinate = vec2(local.y, size.x - local.x); break;
        default: break;
    }
    return pageTaps(vec2(contentOrigin.zw) + packedCoordinate - vec2(0.5), true, uvec2(0u)) * (coverage.x * coverage.y);
}

${W(a)}
${L(!1,a)}
${x}
${h(t)}
void main() {
    // Derivatives are taken here, where every fragment of the draw runs: the block is the same for all of them.
    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec2 texels = vertexUV * extent;
    float rho = max(length(dFdx(texels)), length(dFdy(texels)));
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(texels, extent) : sampled(vertexUV);
    if (domain.x == 1u) { value = mipmapped(value, vertexUV, rho); }
    fragmentColor = finished(tinted(value));
}
`,"sampledFragmentSource"),re=S(!1,!1),oe=S(!0,!1),B=`int wrapped(int value, int period) {
    // GLSL ES leaves negative integer remainder undefined. Both % operands stay non-negative.
    return value < 0 ? period - 1 - ((-1 - value) % period) : value % period;
}

int addressed(int value, int extent, uint mode) {
    return mode == 1u ? wrapped(value, extent) : clamp(value, 0, extent - 1);
}
${q}
// A region that repeats, on one level: the four logical texels around q, each wrapped into the region and read at its
// centre, mixed by hand so that tiles meet as the texels of one image do. A texel of a trimmed margin is transparent.
vec4 hardwareRegionTexel(ivec2 logical, int level) {
    ivec2 index = regionIndex(logical, max(ivec2(1), ivec2(logicalTrim.xy) >> level));
    ivec2 local = index - (ivec2(logicalTrim.zw) >> level);
    ivec2 content = ivec2(contentOrigin.xy) >> level;
    if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, content))) { return vec4(0.0); }
    ivec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = ivec2(content.y - 1 - local.y, local.x); break;
        case 2u: packedCoordinate = content - ivec2(1) - local; break;
        case 3u: packedCoordinate = ivec2(local.y, content.x - 1 - local.x); break;
        default: break;
    }
    vec2 size = vec2(max(ivec2(1), ivec2(pageOfRegion.yz) >> level));
    return hardwareTap((vec2((ivec2(contentOrigin.zw) >> level) + packedCoordinate) + vec2(0.5)) / size, float(level));
}

vec4 hardwareRepeatRegion(vec2 q, int level, bool linear) {
    vec2 shifted = q / float(1 << level) - (linear ? vec2(0.5) : vec2(0.0));
    ivec2 base = ivec2(floor(shifted));
    vec4 top = hardwareRegionTexel(base, level);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, hardwareRegionTexel(base + ivec2(1, 0), level), weight.x),
        mix(hardwareRegionTexel(base + ivec2(0, 1), level), hardwareRegionTexel(base + ivec2(1, 1), level), weight.x),
        weight.y);
}

`,ce=r((e,t,a=!1)=>`#version 300 es
precision highp float;
precision highp int;
${u}
${e?[0,1,2,3,4,5,6,7].map(i=>`uniform highp sampler2D page${i};`).join(`
`):"uniform highp sampler2D page;"}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
flat in uvec4 logicalTrim;
flat in uvec4 contentOrigin;
flat in uint quarterTurn;
flat in uvec3 pageOfRegion;
layout(location = 0) out vec4 fragmentColor;

vec4 hardwareTap(vec2 uv, float lod) {
${e?`    switch (pageOfRegion.x) {
${[1,2,3,4,5,6,7].map(i=>`        case ${i}u: return textureLod(page${i}, uv, lod);`).join(`
`)}
        default: return textureLod(page0, uv, lod);
    }`:"    return textureLod(page, uv, lod);"}
}

${a?B:""}vec4 hardwareLinearRegion(vec2 q, vec2 extent, float scale, float lod) {
    float halfTexel = 0.5 * scale;
    vec2 r = clamp(q, vec2(halfTexel), max(vec2(halfTexel), extent - vec2(halfTexel)));
    vec2 trim = vec2(logicalTrim.zw);
    vec2 size = vec2(contentOrigin.xy);
    vec2 lo = trim + vec2(halfTexel);
    vec2 hi = max(lo, trim + size - vec2(halfTexel));
    vec2 c = clamp(r, lo, hi);
    vec2 coverage = min(vec2(1.0), min(max(vec2(0.0), (r - trim) / scale + vec2(0.5)),
        max(vec2(0.0), (trim + size - r) / scale + vec2(0.5))));
    vec2 local = c - trim;
    vec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = vec2(size.y - local.y, local.x); break;
        case 2u: packedCoordinate = size - local; break;
        case 3u: packedCoordinate = vec2(local.y, size.x - local.x); break;
        default: break;
    }
    return hardwareTap((vec2(contentOrigin.zw) + packedCoordinate) / vec2(pageOfRegion.yz), lod)
        * (coverage.x * coverage.y);
}

// The logical texel at q of a region that does not repeat, read at its centre. q is clamped to the extent.
vec4 hardwareNearestRegion(vec2 q, vec2 extent) {
    vec2 index = clamp(floor(q), vec2(0.0), extent - vec2(1.0));
    vec2 local = index - vec2(logicalTrim.zw);
    vec2 size = vec2(contentOrigin.xy);
    if (any(lessThan(local, vec2(0.0))) || any(greaterThanEqual(local, size))) { return vec4(0.0); }
    vec2 center = local + vec2(0.5);
    vec2 packedCoordinate = center;
    switch (quarterTurn) {
        case 1u: packedCoordinate = vec2(size.y - center.y, center.x); break;
        case 2u: packedCoordinate = size - center; break;
        case 3u: packedCoordinate = vec2(center.y, size.x - center.x); break;
        default: break;
    }
    return hardwareTap((vec2(contentOrigin.zw) + packedCoordinate) / vec2(pageOfRegion.yz), 0.0);
}

vec4 hardwareSampled(vec2 coordinate, float rho) {
    float lod = domain.x == 1u ? clamp(log2(max(rho, 1e-6)), 0.0, float(domain.y)) : 0.0;
    if (domain.w == 1u) {
        return hardwareTap(coordinate, lod);
    }
    vec2 extent = vec2(logicalTrim.xy);
${a?["    vec2 q = regionCoordinate(coordinate, extent);","    if (any(notEqual(samplerPolicy.xy, uvec2(0u)))) {","        bool linear = samplerPolicy.z == 1u;","        if (!linear || lod <= 0.0) { return hardwareRepeatRegion(q, 0, linear); }","        int level = int(floor(lod));","        float blend = lod - float(level);","        vec4 near = hardwareRepeatRegion(q, level, true);","        if (level >= int(domain.y) || blend == 0.0) { return near; }","        return mix(near, hardwareRepeatRegion(q, level + 1, true), blend);","    }"].join(`
`):"    vec2 q = clamp(coordinate * extent, vec2(0.0), extent);"}
    if (samplerPolicy.z != 1u) {
        return hardwareNearestRegion(q, extent);
    }
    if (domain.x == 1u && domain.z == 1u) {
        return hardwareTap(clamp(coordinate, vec2(0.0), vec2(1.0)), lod);
    }
    if (lod <= 0.0) {
        return hardwareLinearRegion(q, extent, 1.0, 0.0);
    }
    int level = int(floor(lod));
    float blend = lod - float(level);
    vec4 near = hardwareLinearRegion(q, extent, float(1 << level), float(level));
    if (level >= int(domain.y) || blend == 0.0) { return near; }
    return mix(near, hardwareLinearRegion(q, extent, float(1 << (level + 1)), float(level + 1)), blend);
}

${L(!0,a)}
${x}
${h(t)}
void main() {
    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec2 texels = vertexUV * extent;
    float rho = max(length(dFdx(texels)), length(dFdy(texels)));
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(texels, extent) : hardwareSampled(vertexUV, rho);
    fragmentColor = finished(tinted(value));
}
`,"hardwareSampledFragmentSource"),ne=`#version 300 es
precision highp float;
precision highp int;
void main() {
    vec2 position = gl_VertexID == 0 ? vec2(-1.0, -1.0) :
        (gl_VertexID == 1 ? vec2(3.0, -1.0) : vec2(-1.0, 3.0));
    gl_Position = vec4(position, 0.0, 1.0);
}
`,N=r((e,t=!1)=>`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D workingTexture;
uniform bool opaque;${t?`
uniform vec2 outputSize;`:""}
layout(location = 0) out vec4 fragmentColor;
vec3 encoded(vec3 value) {
    return mix(12.92 * value, 1.055 * pow(value, vec3(1.0 / 2.4)) - vec3(0.055),
        greaterThan(value, vec3(0.0031308)));
}
void main() {
    // SRGB8_ALPHA8 integer fetch already decodes RGB; an RGBA8 target holds codes. Both targets use the same GL row.
    ${t?`
    ivec2 size = textureSize(workingTexture, 0);
    vec4 value;
    if (all(equal(size, ivec2(outputSize)))) {
        value = texelFetch(workingTexture, ivec2(gl_FragCoord.xy), 0);
    } else {
        // Resample the premultiplied working target in its blend space, with clamped edge texels.
        vec2 source = gl_FragCoord.xy * vec2(size) / outputSize - vec2(0.5);
        ivec2 base = ivec2(floor(source));
        vec2 weight = fract(source);
        ivec2 lo = ivec2(0);
        ivec2 hi = size - ivec2(1);
        vec4 a = mix(texelFetch(workingTexture, clamp(base, lo, hi), 0),
            texelFetch(workingTexture, clamp(base + ivec2(1, 0), lo, hi), 0), weight.x);
        vec4 b = mix(texelFetch(workingTexture, clamp(base + ivec2(0, 1), lo, hi), 0),
            texelFetch(workingTexture, clamp(base + ivec2(1, 1), lo, hi), 0), weight.x);
        value = mix(a, b, weight.y);
    }`:"vec4 value = texelFetch(workingTexture, ivec2(gl_FragCoord.xy), 0);"}
    if (opaque) {
        fragmentColor = vec4(${e?"clamp(value.rgb, vec3(0.0), vec3(1.0))":"encoded(clamp(value.rgb, vec3(0.0), vec3(1.0)))"}, 1.0);
        return;
    }
    float a = clamp(value.a, 0.0, 1.0);
    vec3 c = clamp(value.rgb, vec3(0.0), vec3(a));
    if (a == 0.0) { fragmentColor = vec4(0.0); }
    else { fragmentColor = ${e?"vec4(c, a)":"vec4(a * encoded(c / a), a)"}; }
}
`,"sharedWebGL2ResolveFragment"),le=N(!1);function ve(e){switch(e){case"normal":return[1,771,1,771];case"add-accumulate":return[1,1,1,1];case"add-preserve":return[1,1,0,1];case"multiply-factor":return[774,771,1,771];case"screen":return[1,769,1,771];case"erase":return[0,771,0,771];default:throw new TypeError("Unsupported shared blend")}}r(ve,"sharedWebGL2BlendFactors");export{A as a,j as b,U as c,z as d,X as e,H as f,Y as g,Q as h,Z as i,ee as j,te as k,ae as l,I as m,S as n,ce as o,ne as p,N as q,ve as r};
