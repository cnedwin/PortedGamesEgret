// A single transient colour stream. Rain falls in world space, so it follows
// the wind and the camera can orbit the waterspout without turning a billboard.
import {
  Attribute3D,
  Geometry3D,
  Mesh3D,
  createUnlitMaterial3D,
  createSphereGeometry3D,
  createCustomShader3D,
} from '@egret/engine/world3d';
const { sin, cos, PI } = Math;
const frac = (x) => x - Math.floor(x);
export function createSquall(scene) {
  const xyz = new Attribute3D(new Float32Array(21996 * 3), 3);
  const palette = new Attribute3D(new Float32Array(21996 * 4), 4);
  xyz.dynamic = palette.dynamic = true;
  const geometry = new Geometry3D().setAttribute('position', xyz).setAttribute('color', palette);
  const mesh = new Mesh3D(geometry, createUnlitMaterial3D({ vertexColors: true, alphaMode: 'blend', side: 'double' }));
  mesh.material.shader = createCustomShader3D({
    key: 'tidewake-distance-fade',
    glsl: `
  vec4 customFragment(vec4 color,vec3 pos,vec3 normal,vec2 uv){
    color.a*=smoothstep(1.9,6.,distance(pos,uCameraPosition.xyz));
    return color;
  }`,
  });
  mesh.name = 'Rain front and spray';
  mesh.frustumCulled = mesh.castShadow = mesh.receiveShadow = mesh.pickable = false;
  mesh.renderOrder = 4;
  scene.addChild(mesh);
  let i = 0,
    prev = 0;
  function dot(x, y, z, c, a) {
    const p = xyz.data,
      rgba = palette.data;
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = z;
    rgba[4 * i] = c * 0.77;
    rgba[4 * i + 1] = c * 0.89;
    rgba[4 * i + 2] = c;
    rgba[4 * i + 3] = a;
    i++;
  }
  return (v) => {
    const w = v?.weather;
    mesh.visible = !!w && (w.rain > 0.015 || w.swirl > 0.01);
    if (!mesh.visible) return;
    const s = v.ships[v.active],
      t = v.t,
      wx = sin(v.wind),
      wz = -cos(v.wind);
    const cx = w.center.x,
      cz = w.center.z;
    // Soft striations rotate at a different rate from the opaque core.
    if (w.swirl > 0.01) {
      const twister = w.pattern === 'spout';
      const h = twister ? 45 : 3.2;
      for (let n = 0; n < 108; n++) {
        let x = 0,
          y = 0,
          z = 0;
        const inner = n < 48,
          phase = 2 * PI * frac(n * 0.618034);
        for (let k = 0; k < 25; k++) {
          const f = k / 24,
            spin = phase + w.turn * (t * (2.5 - 0.08 * (n % 11)) + f * (twister ? 7 : 4));
          const radius = twister
            ? (1.3 + 8 * f * f + 0.6 * Math.cos(10 * f + phase)) *
              (inner ? 1 : 1.15 + 0.4 * frac(n * 0.167)) *
              (0.64 + 0.36 * w.swirl)
            : w.radius * (0.26 + 0.76 * f) * (1 + 0.09 * sin(n + k * 0.23));
          const xx = cx + cos(spin) * radius + f * (twister ? 5 * sin(t * 0.57 + f * 4) : 0);
          const zz = cz + sin(spin) * radius + f * (twister ? 2 * sin(t * 0.8 + f * 6) : 0);
          const yy = twister ? f * h : 0.18 + 0.06 * (n % 10) + f * f * (1 + sin(spin * 4 + n * 0.213)) * 0.22;
          if (k) {
            const offset = twister ? (inner ? 0.86 : 0.18) * (0.7 + f * 2) : 0.36;
            const c = twister ? 0.17 + 0.26 * (cos(spin) + 1) * 0.5 + 0.12 * f : 0.87;
            const a = w.swirl * (twister ? (inner ? 0.35 : 0.21) : 0.48);
            dot(x, y, z, c, a);
            dot(xx, yy, zz, c, a);
            dot(xx - offset * sin(spin), yy + (twister ? 0 : 0.22), zz + offset * cos(spin), c + 0.13, 0);
            dot(x, y, z, c, a);
            dot(xx, yy, zz, c, a);
            dot(x + offset * sin(spin), y, z - offset * cos(spin), c + 0.07, 0);
          }
          x = xx;
          y = yy;
          z = zz;
        }
      }
    }
    const count = Math.floor(1510 * w.rain);
    for (let k = 0; k < count; k++) {
      const y = 28 * frac(k * 0.192793 - t * (0.84 + 0.23 * frac(k * 0.168)));
      const x = s.x + 58 * (frac(k * 0.67231 + t * 0.15 * wx) - 0.5) - wx * y * 0.22;
      const z = s.z + 61 * (frac(k * 0.41435 + t * 0.15 * wz) - 0.5) - wz * y * 0.22;
      const d = 0.46 + 0.47 * frac(k * 0.618);
      dot(x, y, z, 0.91, 0.32);
      dot(x + 0.029, y + 0.02, z + 0.009, 0.85, 0.22);
      dot(x - wx * d * 0.34, y + d, z - wz * d * 0.34, 1, 0.018);
    }
    if (prev > i) xyz.data.fill(0, i * 3, prev * 3);
    prev = i;
    i = 0;
    xyz.touch();
    palette.touch();
  };
}

// A weather front enters over the actual horizon. Leave distant hills visible
// through the mist, but occlude the warm sun when the cloud deck closes.
export function stormSky(scene) {
  const material = createUnlitMaterial3D({ alphaMode: 'blend', side: 'double', fog: false, depthWrite: false });
  const sky = new Mesh3D(createSphereGeometry3D({ radius: 322, widthSegments: 36, heightSegments: 18 }), material);
  sky.name = 'Low cloud ceiling';
  sky.renderOrder = -10;
  sky.castShadow = sky.receiveShadow = sky.pickable = false;
  const { uniforms } = (material.shader = createCustomShader3D({
    key: 'tidewake-clouds',
    glsl: `
  float cell(vec2 p){
    vec3 h=fract(p.xyx*vec3(.109,.234,.138));
    h+=dot(h,h.yzx+25.63);
    return fract((h.x+h.y)*h.z);
  }
  float curl(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(cell(i),cell(i+vec2(1.,0.)),f.x),mix(cell(i+vec2(0.,1.)),cell(i+1.),f.x),f.y);
  }
  vec4 customFragment(vec4 color,vec3 pos,vec3 normal,vec2 uv){
    vec3 ray=normalize(pos-uCameraPosition.xyz);
    vec2 p=ray.xz*2.3/(.26+max(.0,ray.y));
    float t=uCustom[0].x;
    p+=vec2(.065,-.023)*t;
    float base=curl(p),f=0.;
    p+=base*.92;
    float d=.54;
    for(int i=0;i<5;i++){
      f+=d*curl(p);
      p=mat2(1.77,.89,-.89,1.77)*p;
      d*=.48;
    }
    float v=.23+.65*f;
    vec3 bank=mix(vec3(.006,.013,.027),vec3(.18,.231,.29),v*v);
    vec3 haze=mix(vec3(.147,.188,.238),bank,smoothstep(.01,.34,ray.y+.12*(f-.5)));
    haze+=uCustom[0].z*vec3(.37,.47,.62);
    return vec4(haze,smoothstep(.0,.76,uCustom[0].y+(.1*(f-.5))));
  }`,
  }));
  scene.addChild(sky);
  return (v, t) => {
    const w = v?.weather;
    sky.visible = !!w && w.rain > 0.001;
    if (!sky.visible) return;
    uniforms[0] = t;
    uniforms[1] = w.rain * (w.pattern === 'spout' ? 1.55 : 1);
    uniforms[2] = w.flash;
    const ship = v.ships[v.active];
    sky.setPosition(v.roam ? ship.x : 0, 0, ship.z);
  };
}
