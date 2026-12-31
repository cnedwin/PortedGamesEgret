import { createCustomShader3D } from '@egret/engine/world3d';

// The simulation and the displaced vertices remain one Water3D surface. The
// custom material only changes the optically small waves, scattering and spray.
const shoals = `
float twSeed(vec2 ij) {
  vec3 a=fract(vec3(ij.xyx)*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float twNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(twSeed(i),twSeed(i+vec2(1.,0.)),f.x),
             mix(twSeed(i+vec2(0.,1.)),twSeed(i+1.),f.x),f.y);
}
vec3 twNormal=vec3(0.,1.,0.);
vec4 customFragment(vec4 color,vec3 pos,vec3 normal,vec2 uv) {
  vec3 V=uCameraPosition.xyz-pos;
  float len=max(length(V),.0001);
  V/=len;
  float t=uCustom[0].x, chop=uCustom[2].z;
  float gap=max(0.,sceneDistance-surfaceDistance);
  vec2 p=pos.xz;
  vec2 drift=uCustom[1].xy*t;
  float beds=twNoise(p*.071);
  // Convert the optical ray to a vertical depth. Only use the seabed
  // at useful incidence, never confuse a mast's reflection with a shoal.
  float berth=uCustom[3].z;
  float depth=gap*max(.13,V.y);
  float channel=smoothstep(5.,16.,abs(p.x)+4.*(beds-.5));
  float contact=smoothstep(.11,.59,depth);
  float shoal=(1.-smoothstep(1.25,6.95,depth))*contact;
  float shelfTint=shoal*mix(.09,.78,channel)*(1.-berth*.63);
  float windrow=twNoise(p*vec2(.24,.074)-drift*.084+beds*.55);
  vec3 N=normalize(twNormal);
  float fresnel=pow(1.-max(0.,dot(V,N)),4.);
  // Protect the highlight path near the horizon. Preserve reflections from
  // the directional light, darkening the troughs rather than painting stripes.
  vec3 sea=max(color.rgb,vec3(0.));
  float height=pos.y/max(.05,uCustom[0].y);
  float crest=smoothstep(.22,1.72,height);
  float scatter=(.72+.17*beds+.18*windrow+.23*crest)*(1.-.33*chop);
  vec3 trough=vec3(.29,.48,.76);
  sea*=mix(trough,vec3(.98,1.14,1.01),shelfTint)*scatter;
  sea+=vec3(.005,.021,.039)*(.59+.56*windrow)*(1.-chop*.53);
  sea+=vec3(.014,.101,.074)*shelfTint*(.42+windrow)*(1.-fresnel)*(1.-chop*.68);
  sea+=vec3(.011,.051,.043)*crest*(1.-fresnel)*(1.-berth*.7);
  if(shelfTint>.08 && len<56.) {
    // The focus of the refracted sun drifts along the bottom as the crest moves.
    vec2 q=p+.36*N.xz*depth;
    vec2 a=vec2(twNoise(q*1.3+drift*.22),twNoise(q.yx*1.44-drift*.18));
    vec2 rays=abs(fract(q*.59+a*.89)-.5);
    float lace=1.-smoothstep(.008,.087+len*.00083,min(rays.x,rays.y));
    sea+=vec3(.059,.11,.071)*lace*shelfTint*(1.-chop)*(1.-smoothstep(13.,56.,len));
  }
  vec3 reflected=reflect(-V,N);
  float towardSun=max(0.,dot(reflected,normalize(vec3(-.064,.117,-.991))));
  float rays=pow(towardSun,416.)*.091+pow(towardSun,2980.)*1.09+pow(towardSun,8700.)*.64;
  sea=sea/(1.+sea*vec3(.34+.94*chop));
  sea+=vec3(1.,.80,.51)*rays*(1.-chop)*uCustom[2].w*(1.-.48*smoothstep(33.,114.,len));
  float glint=pow(max(0.,dot(reflected,normalize(vec3(.73,.68,-.231)))),740.);
  sea+=vec3(1.,.84,.69)*glint*.54*(1.-chop);
  float foam=0.;
  if(gap<1.1||height>.78) {
    float salt=twNoise(2.7*p-drift*.35+3.*windrow);
    float froth=twNoise(8.1*p+.41*drift+salt);
    // Two broken lines of wash. Keep the second line out of deep water
    // and dissolve sub-pixel foam before it flickers on the horizon.
    float reach=uCustom[3].x*(.68+.56*salt+.32*windrow+.19*height);
    float wash=gap/max(.056,reach);
    float lip=1.-smoothstep(.04,.31,abs(wash-.86-.21*(froth-.5)));
    float edge=((1.-smoothstep(.055,.83,wash))+.63*lip)*mix(.86,.26,berth);
    float comb=smoothstep(.86,1.82,height+.44*(salt-.42))*(.61+chop*.76+.19*shelfTint)*(1.-berth*.93);
    foam=smoothstep(.24,.99,max(edge,comb)*(.67*salt+.79*froth))*.82*(1.-smoothstep(32.,93.,len));
  }
  float pass=mix(mix(.14,.06,berth),1.,smoothstep(.08,.84,depth));
  return vec4(mix(sea,vec3(.73,.86,.87),foam),pass*(1.-foam)*(1.-.41*chop));
}`;
const capillaries = `
#undef customNormal
vec3 customNormal(vec3 normal,vec3 pos,vec2 uv){
  vec3 n=twSwell(normal,pos,uv);
  float t=uCustom[0].x;
  // Keep the noise domain fixed hundreds of metres out to sea.
  // The native swell varies the weights of its waves as the wind turns.
  vec2 flow=pos.xz;
  float dist=length(pos-uCameraPosition.xyz);
  float strength=(mix(.083,.043,uCustom[3].z)+.058*uCustom[2].z)/(1.+.021*dist);
  // Domain-warping breaks up the regular stripes of short wind waves.
  float bank=twNoise(flow*vec2(.42,.24)-vec2(t*.17,0.));
  vec2 q=flow*vec2(1.83,1.14)+2.85*bank;
  float a=twNoise(q-vec2(t*.89,0.));
  float b=twNoise(q.yx*2.33+vec2(t*.29,-t*.73)+a*1.36);
  float c=twNoise(q*5.35-vec2(t*1.63,-t*.4)+b*1.53);
  float close=1.-smoothstep(18.,63.,dist);
  vec2 micro=vec2(a+.73*b+.52*close*c-.865-.26*close,b-.5+close*(c-.5));
  n.xz+=micro*strength*vec2(2.45,1.96);
  twNormal=normalize(n);
  return twNormal;
}`;
export function tideSurface(water) {
  const material = water.material,
    stock = material.shader;
  const extra = createCustomShader3D({
    key: 'tidewake-sea-v3',
    glslVertex: stock.glslVertex,
    glslNormal: '#define customNormal twSwell\n' + stock.glslNormal + capillaries,
    glsl: shoals,
    uniforms: stock.uniforms,
  });
  material.shader = extra;
  material.reflectionStrength = 0.86;
  material.reflectionDistortion = 0.038;
  material.touch();
  return (rain, exposure, still = false) => {
    extra.uniforms.set(stock.uniforms);
    extra.uniforms[7] = still ? 0.021 : stock.uniforms[7];
    extra.uniforms[14] = still ? 1 : 0;
    extra.uniforms[12] = still ? 0.11 : 0.36;
    extra.uniforms[10] = rain;
    extra.uniforms[11] = exposure;
  };
}
