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
    float band = smoothstep(0.21, 0.72, edge);
    vec3 bounce = vec3(0.74, 0.59, 0.19) * max(0.0, -n.y) * (rim + 0.018);
    vec3 gel = color.rgb * (1.0 - 0.74 * band + milk * 0.22);
    gel += vec3(0.45,0.30,0.18) * milk * smoothstep(0.18,0.52,dot(color.rgb, vec3(0.5)));
    gel += vec3(0.82,1.0,0.94) * arc + vec3(0.13,0.09,0.04) * milk * (1.0 - band);
    gel += glint + bounce + rim * rim * vec3(0.54, 0.84, 1.0);
    gel += vec3(0.31,0.59,0.75) * reflection + vec3(0.26,0.07,0.02) * band * (1.0 - edge);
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
    let band = smoothstep(0.21, 0.72, edge);
    let bounce = vec3f(0.74, 0.59, 0.19) * max(0.0, -n.y) * (rim + 0.018);
    var gel = color.rgb * (1.0 - 0.74 * band + milk * 0.22);
    gel += vec3f(0.45,0.30,0.18) * milk * smoothstep(0.18,0.52,dot(color.rgb, vec3f(0.5)));
    gel += vec3f(0.82,1.0,0.94) * arc + vec3f(0.13,0.09,0.04) * milk * (1.0 - band);
    gel += vec3f(glint) + bounce + rim * rim * vec3f(0.54, 0.84, 1.0);
    gel += vec3f(0.31,0.59,0.75) * reflection + vec3f(0.26,0.07,0.02) * band * (1.0 - edge);
    return vec4f(gel, color.a * (0.12 + 0.8 * band));
}`;

export function gelFinish(wobble, meshes) {
  const shader = Object.freeze({ ...wobble.shader, key: 'jelly-panda-gel', glsl, wgsl });
  for (const mesh of meshes) {
    mesh.material.shader = shader;
    mesh.material.touch();
  }
}
