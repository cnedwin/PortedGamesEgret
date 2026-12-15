import { createCustomShader3D } from '@egret/engine/world3d';

// Stable coordinates are cut with the pieces. Even when a wheel rotates or
// an island is reused, the fibres and the weathered strata remain attached.
const glsl=`
float patinaHash(vec2 q){
  vec3 p=fract(q.xyx*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float inkStain(vec2 q){
  vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(patinaHash(i),patinaHash(i+vec2(1,0)),f.x),
             mix(patinaHash(i+vec2(0,1)),patinaHash(i+vec2(1)),f.x),f.y);
}
vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv){
  float group=floor(uv.x*.01+.5);
  vec2 q=vec2(uv.x-group*100.,uv.y);
  float broad=inkStain(q*vec2(1.9,1.24));
  float fleck=inkStain(q*18.);
  float mip=1.-smoothstep(.06,.38,length(fwidth(q)));
  float f=.85+.21*broad+.09*fleck;
  vec3 tone=vec3(1);
  if(group<.5) {
    float fiber=inkStain(vec2(q.x*3.4+broad,q.y*73.+broad*3.4));
    f*=.72+mip*.42*(fiber-.49);
  } else if(group<1.5) {
    float ridge=inkStain(q*vec2(2.16,.35)+broad*.49);
    float seam=inkStain(q*vec2(.74,8.26)+ridge*2.);
    f*=.48+.65*ridge+.23*seam+.11*fleck;
    tone=mix(vec3(.86,.95,1.15),vec3(1.1,1.01,.88),ridge);
    float moss=smoothstep(.62,.9,broad*.7+fleck*.3);
    c.rgb+=vec3(.02,.07,.04)*moss;
  } else if(group<2.5) {
    vec2 xy=vec2(9.*q.x,13.*q.y)+vec2(broad*2.);
    f*=.75+.52*inkStain(xy)+.12*fleck;
  } else if(group<3.5) {
    float cuts=fract(q.y*5.7);
    f*=.59+.18*broad-mip*.19*(1.-smoothstep(0.,.14,cuts));
    tone=vec3(.83,.92,1.02);
  }
  c.rgb=c.rgb*f*tone;
  if(group<3.5){
    // Warm grazing light and indigo bounce in the carved recesses.
    float rim=smoothstep(.15,.97,dot(n,normalize(vec3(-.79,.53,-.28))));
    c.rgb+=vec3(.084,.046,.011)*rim;
    float open=smoothstep(-.56,.81,n.y);
    c.rgb*=mix(vec3(.47,.56,.74),vec3(1.02,1.,.96),open);
    c.rgb=mix(c.rgb,uCustom[0].rgb,.014);
  } else if(group<4.5){
    c.rgb*=vec3(1.32,.98,.79);
    c.rgb+=vec3(.19,.056,.011);
  } else if(group<5.5){
    c.rgb*=vec3(1.76,.95,.46);
    c.rgb+=vec3(.58,.025,.002);
  }
  float deep=1.-smoothstep(-19.,-6.,p.y);
  return vec4(mix(c.rgb,uCustom[0].rgb,deep*.41),c.a);
}`;
export function patina(mist) {
  return createCustomShader3D({key:'press-patina',glsl,uniforms:mist,
    glslVertex:`vec3 customVertex(vec3 world, vec3 local, vec3 n, vec2 uv, vec4 c){
      if(uv.x>550.){
        float t=uCustom[0].w;
        float depth=clamp((7.8-local.y)/5.,0.,1.);
        world.z+=depth*(.34*sin(2.87*t+1.3*local.y+local.x)+.17*sin(4.6*t+2.7*local.y));
      }
      return world;
    }`
  });
}
