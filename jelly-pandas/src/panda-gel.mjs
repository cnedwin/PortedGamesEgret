// Add a view-dependent sheen to the engine's existing deformation. The
// vertex program and *live* uniform array stay shared with the whole rig.
// Only geometry with sphere UVs gets a milky centre. For the refracting
// tier, alpha controls how much of the scene passes through the shell.
const glsl = /* glsl */ `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    vec3 n = mat3(uView) * normal;
    vec3 eye = -normalize((uView * vec4(worldPosition, 1.0)).xyz);
    float edge = 1.0 - clamp(dot(n, eye), 0.0, 1.0);
    vec2 spot = vec2(n.x + 0.46, n.y - 0.64);
    spot.y = (spot.y - 0.63 * spot.x) * 2.75;
    float softBox = 1.0 - smoothstep(0.012, 0.037, dot(spot, spot));
    float bead = 1.0 - smoothstep(0.001, 0.004, dot(n.xy - vec2(-0.655, 0.436), n.xy - vec2(-0.655, 0.436)));
    vec2 windowRay = n.xy - vec2(0.49, 0.31);
    windowRay.x = (windowRay.x + 0.47 * windowRay.y) * 3.4;
    float reflection = 1.0 - smoothstep(0.008, 0.047, dot(windowRay, windowRay));
    float glint = (softBox + bead) * 1.43;
    vec2 face = (uv - vec2(0.25, 0.456)) * vec2(6.6, 4.4);
    float milk = 1.0 - smoothstep(0.18, 1.06, dot(face, face));
    // The softbox follows the crown. A warmer core separates the milk
    // centre from the coloured, translucent rim at chase-camera distance.
    vec2 crown = n.xy - vec2(-0.12, 0.86);
    float arc = 1.0 - smoothstep(0.001, 0.015, dot(crown*vec2(0.35,1.8),crown*vec2(0.35,1.8)));
    float rim = edge * edge;
    float band = smoothstep(0.15, 0.74, edge);
    // A curved band of light through the underside, and a small bright
    // boundary where its thickness falls away. Retain the colour of the skin.
    float underside = max(0.0, -n.y);
    float lightBand = band * (1.0 - band);
    vec3 bounce = vec3(1.0, 0.82, 0.19) * underside * (0.72 * rim + lightBand);
    vec3 gel = color.rgb * (1.04 - 0.49 * band + milk * 0.20);
    float cream = milk * smoothstep(0.13,0.46,dot(color.rgb, vec3(0.5)));
    gel += vec3(0.71,0.43,0.21) * cream;
    gel += vec3(0.91,1.0,0.84) * arc + vec3(0.12,0.061,0.019) * milk * (1.0 - band);
    gel += glint + bounce + rim * rim * vec3(0.84, 1.09, 0.88);
    gel += vec3(0.57,0.71,0.78) * reflection + vec3(0.18,0.14,0.025) * lightBand;
    // Dissolved sugar specks stay in UV space. Fade sub-pixel details
    // smoothly at gameplay distance to prevent sparkling during rolls.
    vec2 lattice = uv * vec2(98.0, 52.0);
    vec2 cell = floor(lattice);
    float seed = fract(dot(fract(cell * vec2(0.1031,0.1136)), cell.yx+vec2(7.3)));
    vec2 offset = fract(lattice) - vec2(0.5);
    float density = 1.0 - smoothstep(0.18,0.54,length(fwidth(lattice)));
    float fleck = (1.0 - smoothstep(0.002,0.032,dot(offset,offset))) * density;
    gel += vec3(0.68,0.64,0.52) * fleck * smoothstep(0.86,0.99,seed) * (1.0 - cream);
    return vec4(gel, color.a * (0.12 + 0.8 * band));
}`;
const wgsl = /* wgsl */ `
fn customFragment(color: vec4f, worldPosition: vec3f, normal: vec3f, uv: vec2f) -> vec4f {
    let n = (frame.view * vec4f(normal, 0.0)).xyz;
    let eye = -normalize((frame.view * vec4f(worldPosition, 1.0)).xyz);
    let edge = 1.0 - clamp(dot(n, eye), 0.0, 1.0);
    var spot = vec2f(n.x + 0.46, n.y - 0.64);
    spot.y = (spot.y - 0.63 * spot.x) * 2.75;
    let softBox = 1.0 - smoothstep(0.012, 0.037, dot(spot, spot));
    let bead = 1.0 - smoothstep(0.001, 0.004, dot(n.xy - vec2f(-0.655, 0.436), n.xy - vec2f(-0.655, 0.436)));
    var windowRay = n.xy - vec2f(0.49, 0.31);
    windowRay.x = (windowRay.x + 0.47 * windowRay.y) * 3.4;
    let reflection = 1.0 - smoothstep(0.008, 0.047, dot(windowRay, windowRay));
    let glint = (softBox + bead) * 1.43;
    let face = (uv - vec2f(0.25, 0.456)) * vec2f(6.6, 4.4);
    let milk = 1.0 - smoothstep(0.18, 1.06, dot(face, face));
    // The softbox follows the crown. A warmer core separates the milk
    // centre from the coloured, translucent rim at chase-camera distance.
    let crown = n.xy - vec2f(-0.12, 0.86);
    let arc = 1.0 - smoothstep(0.001, 0.015, dot(crown*vec2f(0.35,1.8),crown*vec2f(0.35,1.8)));
    let rim = edge * edge;
    let band = smoothstep(0.15, 0.74, edge);
    // A curved band of light through the underside, and a small bright
    // boundary where its thickness falls away. Retain the colour of the skin.
    let underside = max(0.0, -n.y);
    let lightBand = band * (1.0 - band);
    let bounce = vec3f(1.0, 0.82, 0.19) * underside * (0.72 * rim + lightBand);
    var gel = color.rgb * (1.04 - 0.49 * band + milk * 0.20);
    let cream = milk * smoothstep(0.13,0.46,dot(color.rgb, vec3f(0.5)));
    gel += vec3f(0.71,0.43,0.21) * cream;
    gel += vec3f(0.91,1.0,0.84) * arc + vec3f(0.12,0.061,0.019) * milk * (1.0 - band);
    gel += vec3f(glint) + bounce + rim * rim * vec3f(0.84, 1.09, 0.88);
    gel += vec3f(0.57,0.71,0.78) * reflection + vec3f(0.18,0.14,0.025) * lightBand;
    // Dissolved sugar specks stay in UV space. Fade sub-pixel details
    // smoothly at gameplay distance to prevent sparkling during rolls.
    let lattice = uv * vec2f(98.0, 52.0);
    let cell = floor(lattice);
    let seed = fract(dot(fract(cell * vec2f(0.1031,0.1136)), cell.yx+vec2f(7.3)));
    let offset = fract(lattice) - vec2f(0.5);
    let density = 1.0 - smoothstep(0.18,0.54,length(fwidth(lattice)));
    let fleck = (1.0 - smoothstep(0.002,0.032,dot(offset,offset))) * density;
    gel += vec3f(0.68,0.64,0.52) * fleck * smoothstep(0.86,0.99,seed) * (1.0 - cream);
    return vec4f(gel, color.a * (0.12 + 0.8 * band));
}`;

export function gelFinish(wobble, meshes) {
  const shader = Object.freeze({ ...wobble.shader, key: 'jelly-panda-gel', glsl, wgsl });
  for (const mesh of meshes) {
    mesh.material.shader = shader;
    mesh.material.touch();
  }
}
