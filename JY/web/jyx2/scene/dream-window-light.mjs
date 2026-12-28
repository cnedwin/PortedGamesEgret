import { createCustomShader3D } from '@egret/engine/world3d';

// The left row of windows faces +X. Each scene has its own wall and floor
// registration. Both the light in the air and the pattern underfoot use it.
export function casements(home, river) {
  return {
    x: home ? 14.93 : river ? 17.68 : 17.18,
    y: home ? .083 : river ? .007 : .001,
    z: home ? [18.66,19.83,22.99,24.11] : [16.61,18.77,21.86,23.87],
    reach: home ? 3.37 : 3.18, drift: home ? .064 : .107, halfWidth: home ? .47 : .81
  };
}

// Daylight projected on the actual stone material follows its world position
// and preserves the live contact shadows. It never covers a character or prop.
export function floorLight(sceneId) {
  const home = sceneId === 70, river = sceneId === 1;
  const { x, y, z, reach, drift, halfWidth } = casements(home,river);
  return createCustomShader3D({
    key:'jianghu-casement-floor',
    uniforms:[x,y,reach,drift,...z,halfWidth,home ? 17.06 : 15.08,home ? 24.82 : 30,home ? 25.7 : 26,
      home ? 1 : 0,river ? 1 : 0,0,0],
    glsl:`
float contact(vec2 p, vec2 center, vec2 radii) {
  vec2 d = (p - center) / radii;
  return 1. - smoothstep(.15, 1., dot(d,d));
}
// Desk_03 includes four benches. Fold its measured feet into one quadrant
// in mesh units so the web shadows stay registered even without SSAO.
float deskContact(vec2 delta) {
  vec2 d = abs(delta);
  vec2 folded = vec2(max(d.x,d.y), min(d.x,d.y));
  float soft = 1. - smoothstep(.48,1.55,folded.x+.25*folded.y);
  float feet = contact(folded,vec2(.59,.57),vec2(.225));
  float bench = contact(folded,vec2(1.046,.521),vec2(.27,.205));
  return min(1.,.68*soft+.56*feet+.77*bench);
}
float cabinet(vec2 delta, vec2 halfSize) {
  vec2 edge = max(abs(delta)-halfSize,vec2(0.));
  return 1.-smoothstep(0.,.24,dot(edge,edge));
}
vec4 customFragment(vec4 c, vec3 p, vec3 n, vec2 uv) {
  if (p.y > .154) return c;
  vec4 wall = uCustom[0];
  vec4 limits = uCustom[2];
  vec4 margin = vec4(p.x - wall.x, p.z - limits.y, limits.z - p.x, limits.w - p.z);
  float edge = min(min(margin.x, margin.y), min(margin.z, margin.w));
  if (edge < -.32) return c;
  float home = uCustom[3].x;
  float river = uCustom[3].y;
  vec4 openings = abs(vec4(p.z - margin.x * wall.w) - uCustom[1]);
  float across = min(min(openings.x, openings.y), min(openings.z, openings.w)) / limits.x;
  float above = (p.y - wall.y + margin.x / wall.z - 1.38) / .54;
  float border = max(across,abs(above));
  float window = 1. - smoothstep(.87,1.055,border);
  // The central panel is slightly narrower than its neighbours. The wider
  // falloff outside the mullions keeps the penumbra when seen on a phone.
  float bar = min(abs(across-.26), abs(abs(above)-.245));
  float pane = smoothstep(.018,.109,bar) * window;
  float soft = 1. - smoothstep(.63,1.41,border);
  float bounce = smoothstep(.18,3.35,edge);
  vec3 shaded = c.rgb * mix(vec3(.39,.46,.54),vec3(.73,.79,.82),bounce);
  float contactShade;
  if (home > .5) {
    contactShade = max(deskContact((p.xz-vec2(18.282,22.553))/vec2(1.2813,1.1995)),
                       max(.72*contact(p.xz,vec2(19.,17.7),vec2(3.2,1.06)),
                           cabinet(p.xz-vec2(22.943,17.67),vec2(1.58,.357))));
  } else {
    // The tables are five tiles apart. Only the nearest can touch this
    // fragment. The high inn has an L-shaped return, the river shop a bar.
    vec2 center = p.z < 20. ? vec2(19.5,17.5) : vec2(p.x < 22. ? 19.5 : 24.5,22.5);
    float counter = river > .5 ? cabinet(p.xz-vec2(26.,18.13),vec2(2.18,.392)) :
                max(cabinet(p.xz-vec2(22.275,18.287),vec2(1.703,.304)),
                    cabinet(p.xz-vec2(23.589,17.25),vec2(.39,1.341)));
    contactShade = max(counter,deskContact((p.xz-center)/vec2(1.07545,.90384)));
  }
  float sun = (pane * .86 + window * .18 + soft * .27) * (1. - .78*contactShade);
  // Restrict the highlight to textures with a nonzero diffuse response.
  float response = smoothstep(.012,.145,dot(c.rgb,vec3(.25,.67,.08)));
  float breeze = .21*sin(uCustom[3].z*1.1+p.z)+.064*sin(uCustom[3].z*2.67+p.x);
  float treetop = sin(p.x*3.1+p.z*2.+breeze) + sin(p.x*5.64-p.z*2.19-breeze) + .7*sin(p.x*3.2+p.z*9.+2.*breeze);
  float leaves = 1.-.43*smoothstep(.36,1.94,treetop);
  float weave = smoothstep(.003,.008,p.y-wall.y);
  vec3 pigment = mix(vec3(1.),clamp(c.rgb*2.38,.063,.81),weave);
  shaded += mix(vec3(.352,.182,.055),vec3(.328,.222,.097),river) * sun * leaves * (.16 + .84*response) * pigment;
  shaded += .18*weave*c.rgb;
  float firelight = contact(p.xz, vec2(wall.x+.53,limits.y+.7),vec2(2.08)) +
                    contact(p.xz, vec2(limits.z-.72,limits.y+.67),vec2(2.7));
  shaded += vec3(.105,.039,.009) * firelight;
  shaded *= 1. - .61 * contactShade;
  // Let daylight spill past the worn threshold. Actor contacts are
  // drawn separately across the floor, carpets and the exterior path.
  if (home < .5) {
    float threshold = contact(p.xz, vec2(22.,25.89),vec2(1.49,3.64));
    shaded += mix(vec3(.032,.045,.054),vec3(.056,.104,.142),river)*threshold*response;
  }
  return vec4(mix(c.rgb,shaded,smoothstep(-.32,.12,edge)),c.a);
}`
  });
}

// Dolly in along the measured camera offset, leaving its angle and the
// picking projection intact. Blend back across the threshold by position,
// without adding any timed movement or shifting the outdoor exit marker.
export function interiorScale(sceneId, x, z, aspect) {
  const home = sceneId === 70;
  const margin = home ? Math.min(x-12,28-x,z-14,29-z) : Math.min(x-14,33-x,z-12,30-z);
  const inside = Math.min(1,Math.max(0,margin/4));
  const portrait = Math.max(0,Math.min(1,(1.52-aspect)/1.06));
  const closer = (home ? .152 : sceneId === 1 ? .123 : .038) + .288*portrait;
  return 1 - closer*inside*inside*(3-2*inside);
}
