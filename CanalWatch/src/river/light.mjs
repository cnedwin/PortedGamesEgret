// Egret's custom material hooks run in the normal forward and shadow passes.
// One moving cloud field crosses land, water and roofs. Finish numbers are in workshop.mjs.
import { createCustomShader3D, createUnlitMaterial3D,
  createDirectionalLight3D, createHemisphereLight3D, setColor3D } from '@egret/engine/world3d';

const reef = `
  #ifdef USE_INSTANCE_COLOR
    p.y -= max(0.,local.y-14.)*(1.-aInstanceColor.a);
  #endif
`;
const wind = `
vec3 customVertex(vec3 p, vec3 local, vec3 normal, vec2 uv, vec4 color) {
  ${reef}
  float t=uCustom[0].x, gust=1.+1.5*uCustom[0].y;
  if (uv.x == 3. || uv.x == 5.) {
    float q = t*2.3 + .09*p.x + .052*p.z;
    p.xz += gust * uv.y * vec2(.9*sin(q)+.25*cos(q*1.84),.45*sin(2.4*q));
  }
  if (uv.x == 10.) p.xz += uv.y * vec2(cos(t*9. + .08*p.x), sin(t*9.+.08*p.z));
  if (uv.x == 11.) p.x += uv.y * sin(t*13.+.21*p.x);
  return p;
}`;

// There is one directional light (the first and only shadow slot), one sky
// and no point, spot or environment lights. Specialize Egret's double-sided
// Lambert equation to these inputs. Keep its exact atlas clamp and all nine
// bilinear comparison taps, including at the tile's outermost texels.
const daylight = `
float sunVisibility(vec3 p, vec3 n) {
  vec4 params=uShadowParams[0];
  vec4 clip=uShadowMatrix[0]*vec4(p+n*params.y,1.);
  vec3 ndc=clip.xyz/clip.w*.5+.5;
  if (clip.w<=0. || any(lessThan(ndc,vec3(0.))) || any(greaterThan(ndc,vec3(1.)))) return 1.;
  vec4 rect=uShadowRect[0];
  vec2 margin=max(vec2(params.z),.5/vec2(textureSize(uShadowMap,0)));
  vec2 lower=rect.xy+margin, upper=rect.xy+rect.zw-margin;
  vec2 center=rect.xy+ndc.xy*rect.zw;
  float depth=ndc.z-params.x, lit=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
    vec2 uv=clamp(center+vec2(float(x),float(y))*params.z,lower,upper);
    lit+=texture(uShadowMap,vec3(uv,depth));
  }
  return lit/9.;
}
vec3 illuminate(vec3 base, vec3 p, vec3 normal) {
  vec3 n=gl_FrontFacing ? normal : -normal;
  vec3 irradiance=uAmbient.rgb+mix(uHemisphereGround.rgb,uHemisphereSky.rgb,n.y*.5+.5);
  vec3 color=base*irradiance;
  float nl=dot(n,-uDirectionalDirection[0].xyz);
  if(nl>0.) {
    float lit=uDirectionalDirection[0].w>=0. ? sunVisibility(p,n) : 1.;
    color+=base*uDirectionalColor[0].rgb*nl*lit;
  }
  return color;
}
`;

const grain = `
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.11369,.13787));
  q += dot(q, q.yxz + 19.19);
  return fract((q.x + q.y)*q.z);
}
float wash(vec2 p) {
  vec2 f=fract(p); f=f*f*(3.-2.*f);
  vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 air(vec3 rgb, vec3 p) {
  vec2 v = p.xz - vec2(480.,270.);
  float horizon=-dot(v,uCustom[1].xy);
  float farBank = smoothstep(182.,695.+130.*uCustom[1].x,horizon);
  float distanceFog=smoothstep(565.,1030.,length(v));
  float haze=.004+.46*distanceFog+farBank*(.38+uCustom[1].z);
  haze+=smoothstep(316.,570.,abs(v.y))*.44;
  float rim=smoothstep(.64,1.53,length(v*vec2(.00154,.00253)));
  rgb *= mix(vec3(1.04,1.02,1.),vec3(.58,.66,.78),rim);
  float cloud=wash(p.xz*.005+uCustom[0].x*vec2(-.032,.009));
  if(uCustom[1].z>0.) {
    float warm=smoothstep(0.,1.,.63-(v.x+v.y*.38)*.0015)*uCustom[1].z;
    float ray=wash(vec2((p.x-p.z*.46)*.012,uCustom[0].x*.013));
    rgb*=1.+warm*1.2*(ray-.36);
    rgb += vec3(.19,.068,.004)*warm*(.45+.65*ray);
  }
  rgb *= .83 + .26*smoothstep(.18,.65,cloud);
  vec3 cloudColor=uCustom[2].rgb*mix(vec3(1.),vec3(.39,.53,.57),distanceFog);
  return mix(rgb,cloudColor,clamp(haze+.046*uCustom[0].y,0.,.89));
}
`;

const town = grain + `
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float t=uCustom[0].x, rain=uCustom[0].y, night=uCustom[0].z, dusk=uCustom[0].w;
  vec3 color=illuminate(base.rgb,p,n);
  if (uv.x > 5.5 && uv.x < 7.5) {
    float soil=wash(.025*p.xz), silt=wash(.071*p.xz), sand=hash(floor(p.xz*1.6));
    color *= .74 + .23*soil + .19*silt + .12*sand;
    if (uv.x < 6.5) {
      float moss=smoothstep(.34,.73,soil*.68+silt*.32);
      color *= mix(vec3(.99,.94,.88),vec3(.45,.76,.64),moss);
    } else {
      float rut=smoothstep(.02,.16,abs(abs(uv.y)-.38));
      color *= .90+.1*rut;
      color *= 1.-.17*smoothstep(.65,.98,abs(uv.y));
    }
    color += rain * vec3(.033,.046,.071) * smoothstep(.53,.71,soil*.7+silt*.3);
  } else if (uv.x > .5 && uv.x < 1.5) {
    float rib=uv.y*2.55;
    float detail=1.-smoothstep(2.2,5.4,fwidth(rib));
    color *= 1.+.23*detail*sin(rib);
    color += (rain+.14)*vec3(.04,.048,.062)*abs(n.y);
  } else if (uv.x > 1.5 && uv.x < 2.5) {
    vec2 m = abs(n.y)>.7 ? p.xz : vec2(p.x+p.z,p.y);
    vec2 q = m / vec2(11.,5.);
    q.x += mod(floor(q.y),2.)*.5;
    vec2 seam = abs(fract(q)-.5);
    color *= (.87 + .20*hash(floor(q))) * (1.-.24*smoothstep(.41,.5,max(seam.x,seam.y)));
    if(rain>0.) color += vec3(.024,.036,.053)*rain*wash(p.xz*.13);
    color *= mix(vec3(.42,.57,.61),vec3(1.),smoothstep(-6.,.28,p.y));
  } else if (abs(uv.x-4.)<.5 || abs(uv.x-11.)<.5) {
    color += vColor.rgb * (1.1+night*.5+.09*sin(t*4.+p.x));
  } else if (abs(uv.x-8.)<.5) {
    color += vec3(1.,.40,.071) * (.09 + .79*night + .41*dusk);
  } else if (abs(uv.x-3.)<.5) {
    color += vColor.rgb * (.16-.10*night);
  } else if(abs(uv.x-5.)<.5 || abs(uv.x-10.)<.5) {
    color+=vColor.rgb*(.12+night*.28);
  } else if(abs(uv.x-13.)<.5) {
    color+=vColor.rgb*(.16+night*.46);
  } else if(abs(uv.x-14.)<.5){
    color*=vec3(.72,.83,.91);
  }
  return vec4(air(color,p),base.a);
}`;

// The reflection is a small subset of actual riverside and boat meshes beneath
// the translucent channel. It needs neither a second scene pass nor a screen copy.
const reflected = grain + `
vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) {
  float glint = wash(p.xz*vec2(.09,.59) - uCustom[0].x*.81);
  vec3 c = color.rgb * (.052 + .38*glint)*(1.-.7*uCustom[0].z);
  if (abs(uv.x-4.)<.5 || abs(uv.x-8.)<.5) c += vec3(.94,.29,.026)*glint*(.31+uCustom[0].z+uCustom[0].w);
  return vec4(mix(c,vec3(.017,.083,.093),.24),1.);
}`;
const surface = grain + `
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float t=uCustom[0].x, rain=uCustom[0].y;
  vec2 q=p.xz;
  float eddy = wash(q*.03-t*.11);
  float swell = wash(q*vec2(.068,.285)+vec2(-t*.63,eddy*2.-t*.47));
  float wave = wash(q*vec2(.155,.57)+vec2(-t*.9,t*.93+swell));
  float shine = .52*swell + .48*wave;
  float bank=smoothstep(.57,1.03,abs(uv.y));
  vec3 c=illuminate(base.rgb,p,n)*(.60+.38*eddy+.53*shine);
  if(uCustom[1].z>0.) {
    float gold=uCustom[1].z*exp(-.000047*(p.x-173.)*(p.x-173.));
    c+=vec3(1.,.66,.18)*gold*(.28+2.13*smoothstep(.56,.84,shine));
  }
  c *= mix(vec3(1.),vec3(1.24,1.1,.89),bank);
  float star=smoothstep(.805,.944,shine)*(.17+smoothstep(.18,.81,eddy));
  float light = (1.-uCustom[0].z*.91);
  c += light * vec3(.64,.83,.85)*(star+.052*smoothstep(.56,.79,shine));
  c += vec3(.36,.19,.06)*uCustom[0].w*smoothstep(.5,.9,eddy)*shine;
  c += vec3(.05,.09,.10)*rain*wave;
  return vec4(air(c,p),.51+.19*wave+.23*star+.23*bank);
}`;

function material(key, glsl, lit = true, transparent = false, vertex) {
  const options = {side:'double', vertexColors:true, alphaMode:transparent ? 'blend' : 'opaque'};
  const mat = createUnlitMaterial3D(options);
  mat.shader = createCustomShader3D({key:'Bian'+key, glsl:lit ? daylight+glsl : glsl, glslVertex:vertex});
  return mat;
}
export function createDaylight(scene, size) {
  const sky=createHemisphereLight3D({color:0xc2deff,groundColor:0xcb906f});
  const sun=createDirectionalLight3D({color:0xffe9bc,castShadow:true});
  Object.assign(sun.shadow,{mapSize:size,extent:720,near:1,far:3000,radius:1.5,bias:.00027,normalBias:.62});
  scene.addChild(sky); scene.addChild(sun);
  const solid=material('Town',town,true,false,wind);
  const mirror=material('Beneath',reflected,false,false,`
    vec3 customVertex(vec3 p,vec3 local,vec3 n,vec2 uv,vec4 color) {
      ${reef}
      p.y = 2.*uCustom[1].w-p.y;
      p.xz += vec2(.9,.56)*sin(.94*p.z + .44*p.y + 2.6*uCustom[0].x);
      return p;
    }`);
  const river=material('River',surface,true,true);
  const materials=[solid,mirror,river];
  let lastLight;
  function update(time, angle, height, weather='clear', light='day', mist=0) {
    const rain=weather==='storm' ? 1 : weather==='rain' ? .63 : 0;
    const night=light==='night'?1:0, dusk=light==='dusk'?1:0;
    if(lastLight!==light) {
      lastLight=light;
      setColor3D(sun.color, night ? 0xa3ddff : dusk ? 0xffa963 : 0xffe1ad);
      setColor3D(sky.color, night ? 0x719fea : dusk ? 0xabb9f4 : 0xb3dfff);
      setColor3D(sky.groundColor, night ? 0x6a71a5 : 0xf0b687);
    }
    sky.intensity = night ? .59 : dusk ? .52 : .53 + .16*rain;
    sun.intensity = (night ? .62 : dusk ? 1.44 : 1.23)*(1-.67*rain);
    sun.setPosition(-410,1070-350*dusk,60+210*Math.sin(.021*time)).lookAt(480,0,260);
    for (const m of materials) {
      const u=m.shader.uniforms;
      u[0]=time; u[1]=rain; u[2]=night; u[3]=dusk;
      u[4]=Math.sin(angle); u[5]=Math.cos(angle); u[6]=mist; u[7]=height;
      u[8]=night?.024:dusk?.86:.69; u[9]=night?.079:dusk?.43:.76; u[10]=night?.19:dusk?.23:.78;
    }
  }
  return {solid,mirror,river,materials,update};
}
