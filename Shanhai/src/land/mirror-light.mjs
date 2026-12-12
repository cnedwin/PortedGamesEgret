import {createLambertMaterial3D,createCustomShader3D,createUnlitMaterial3D} from '@egret/engine/world3d';
import {responseShader,gustShader} from './surface-response.mjs';
import {weather} from './weather.mjs';

// The translucent skin of the lake sits above inverted, simplified geometry.
// No reflected camera, color-buffer read or extra lighting pass is needed.
const water=`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=p.xz;
  float t=uCustom[0].x;
  float wave=grain(q*vec2(.67,4.4)+vec2(.16*t,.1*t));
  float thread=grain(q*vec2(.37,9.7)-vec2(.091*t,wave));
  float cloud=grain(q*.149+.23*wave);
  float dusk=.5+.5*sin(q.x*.32+q.y*.11+cloud*2.4);
  vec3 c=mix(vec3(.041,.062,.143),vec3(.236,.091,.227),dusk*.81+cloud*.19);
  float r=length(fract(vec2(q.x+.17*wave,q.y)/7.)-.5);
  float age=fract(t*.26+dice(floor(q/7.)));
  float glint=smoothstep(.51,.83,thread*wave);
  c+=vec3(.35,.19,.23)*(wave*thread*cloud+glint);
  c+=vec3(.35,.2,.29)*ink(r-age*.4,.004)*(1.-age);
  c+=vec3(.26,.19,.092)*uCustom[1].x;
  return vec4(c,.62+.18*wave);
}`;

const echoVertex=`
vec3 customVertex(vec3 p,vec3 local,vec3 normal,vec2 uv,vec4 color){
  p.y-=1.48*uCustom[1].y;
  p.x+=.074*sin(p.y*13.+uCustom[0].x*2.+p.z);
  p.z+=.043*cos(p.x*3.+uCustom[0].x);
  return p;
}`;
const echo=`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float wave=grain(p.xy*vec2(1.2,14.)+vec2(p.z*.57,uCustom[0].x*.57));
  vec3 c=vColor.rgb*(.54+.92*wave)*vec3(.92,.77,1.2);
  return vec4(c,1.);
}`;

const palace=responseShader+`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec3 view=normalize(uCameraPosition.xyz-p);
  vec2 q=p.xz+p.y*vec2(.71,.19);
  float grit=grain(q*13.);
  float grainLine=grain(q*2.9);
  float rough=.68+.36*grainLine+.3*grit;
  float t=uCustom[0].x;
  vec3 c=lit.rgb*rough;
  if(uv.x>1.5){
    bool bridge=uv.x>7.;
    vec2 a=uv-vec2(bridge?10.:4.,0.);
    float clear=1.-.79*uCustom[0].y;
    float r=bridge?abs(a.x):length(a);
    float ripple=grain(q*vec2(.63,4.8)+vec2(t*.082,t*.26));
    float cloud=grain(q*.21+grainLine*.11);
    // Vermilion lacquer on real bridges. Mirages retain their translucent
    // split and have neither an echo nor nail heads.
    if(bridge){
      float strip=abs(fract(a.y*1.83)-.5);
      c*=vec3(1.31,.41,.49)*(.71+.51*grainLine);
      c*=1.-.64*smoothstep(.426,.496,strip);
      c+=vec3(.46,.201,.057)*(ink(r-.86,.021)+ink(r-.73,.008));
    }else{
      // A blue-black reflecting pool. Threads of foil describe nine
      // curling fox tails, opening onto the reflection of a full moon.
      float whirl=atan(a.y,a.x+.00001)*1.4323945-r*1.73+.29*r*r;
      float blade=abs(fract(whirl)-.5);
      float shape=.362*sin(clamp((r-.26)*4.69,0.,3.14159));
      float plume=blade-shape;
      float ends=smoothstep(.23,.39,r)*(1.-smoothstep(.88,.95,r));
      float foil=(ink(plume,.008)+.49*ink(plume+.049,.006)+.43*ink(blade,.009))*ends;
      float silk=(1.-smoothstep(-.06,.09,plume))*ends;
      vec2 moon=a+vec2(.0,.04);
      moon.y+=.034*(ripple-.5);
      float disk=length(moon);
      float gleam=1.-smoothstep(.183,.205,disk);
      float sky=.42+.48*sin(q.x*.28+q.y*.39+cloud*3.8);
      float veil=grain(q*vec2(.25,1.9)+.07*ripple);
      c*=vec3(.28,.22,.62)*(.37+cloud+.18*ripple);
      c+=vec3(.124,.022,.081)*(sky*.57+silk*(.24+veil));
      c+=vec3(.82,.367,.097)*foil*(.31+.61*grit+.54*grainLine*veil)*clear;
      c+=vec3(.28,.151,.201)*clear*(gleam*(.56+.55*veil)+1.35*ink(disk-.236,.003));
      // Trace the two pavilion windows in the fox court's lacquer.
      // Reverse the eye ray to the facade, then break the reflected
      // light with the same ripples as the moon. No second scene pass.
      if(p.z< -24.&&abs(p.x)<14.1&&view.z>.12){
        float depth=(a.y+.82)/view.z;
        float h=depth*view.y+.16*(veil-.5);
        float x=abs(a.x-view.x*depth+.16*(ripple-.5)+.029*(grit-.5));
        float flicker=(.25+veil*veil)*(.46+grit);
        float strip=1.-smoothstep(.046,.21,abs(x-.71));
        float windows=1.-smoothstep(.049,.18,abs(fract(h*4.1)-.44)*.4);
        float reach=smoothstep(-.06,.12,h)*(1.-smoothstep(.65,1.19,h));
        c+=vec3(.53,.153,.034)*clear*strip*reach*flicker*(.41+windows);
        c+=vec3(.144,.118,.249)*clear*flicker*(1.-smoothstep(.03,.38,x))*(1.-view.y);
      }
      c+=vec3(.11,.044,.128)*ripple*veil*clear;
    }
    vec2 fleck=q*2.37+vec2(.17*grainLine,.14*cloud);
    float mark=dice(floor(fleck));
    vec2 leaf=fract(fleck)-.5;
    leaf.x+=leaf.y*(mark*2.71-1.36);
    float drift=smoothstep(.57,.94,cloud+.32*r);
    c+=vec3(.64,.184,.213)*step(.93-drift*.44,mark)*(1.-smoothstep(.07,.14,length(leaf*vec2(1.9,.81))));
    if(uCustom[3].w>0.)c=groundResponse(c,p.xz,uCustom[3],vec3(1.,.39,.53),grit,bridge?0.:1.,clear);
    c*=1.-.54*smoothstep(.89,1.,r);
  }else{
    if(p.y>.26&&p.z>uCustom[0].w+.12){
      vec3 fromHero=p-vec3(uCustom[0].z,1.,uCustom[0].w);
      vec3 gap=fromHero-view*dot(fromHero,view);
      // The crane can rise straight through a moon gate. Fade the
      // entire near arch before it crosses the lens, including the
      // gold rim outside the existing character cutaway.
      float keep=smoothstep(2.08,4.27,length(gap))*smoothstep(3.4,7.2,uCameraPosition.z-p.z);
      if(keep<.999&&dice(floor(gl_FragCoord.xy))>keep)discard;
    }
    float rim=pow(max(0.,1.-abs(dot(n,view))),2.);
    c+=vec3(.209,.082,.108)*rim*(.51+.47*grainLine);
    if(vColor.r>1.){
      c=vColor.rgb*(.63+.37*grit+.29*rim);
    }else if(vColor.r>vColor.b*2.){
      c+=vec3(.33,.116,.03)*rim*grit;
    }
    if(vColor.r>.49&&vColor.b>.16)c+=vec3(.28,.069,.128)*(.41+grit);
  }
  return vec4(c,1.);
}`;

const ghost=`
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  float t=uCustom[0].x;
  float flow=grain(p.xz*vec2(2.2,4.1)+t*.36);
  float split=abs(fract((p.x+p.z)*.78+.17*flow)-.5);
  float line=ink(split,.011);
  vec3 c=mix(vColor.rgb*.65,vec3(.21,.128,.28),.4)+vec3(.64,.27,.39)*line;
  if(uv.x>7.)c+=vec3(.32,.19,.082)*ink(abs(uv.x-10.)-.88,.014);
  return vec4(c,.55+.29*flow);
}`;

const petalVertex=`
out float vPetal;
vec3 customVertex(vec3 p,vec3 local,vec3 normal,vec2 uv,vec4 color){
  float t=uCustom[0].x;
  vPetal=1.;
  if(color.b<.5){
${gustShader}
    float age=fract(color.r+t*(.097+.13*color.g));
    float a=6.28*(age+color.g);
    p.y+=4.46*(1.-age);
    p.x+=2.74*age+.56*sin(a);
    p.z-=.4*cos(a+color.r);
    vPetal=smoothstep(.01,.13,age)*(1.-smoothstep(.82,1.,age));
  }
  return p;
}`;

const petal=`
in float vPetal;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 q=uv-.5;
  float t=uCustom[0].x;
  vec3 c;
  if(vColor.b>2.5){
    float r=length(q*vec2(1.67,1.));
    float moon=ink(r-.297,.012)+ink(length((q-vec2(.052,.037))*vec2(1.67,1.))-.23,.007);
    float veil=grain(vec2(uv.x*42.,uv.y*3.-t*1.68));
    c=vec3(.94,.29,.53)*(moon+.11+.64*veil*veil+.88*exp(-uv.y*13.))*(1.-smoothstep(.4,1.,uv.y));
  }else if(vColor.b<.5){
    float a=t*1.7+vColor.r*42.;
    vec2 rot=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    float leaf=length(rot*vec2(1.,1.83+.7*sin(a)));
    c=vec3(1.37,.37,.45)*(1.-smoothstep(.25,.44,leaf))*vPetal*(1.-.78*uCustom[0].y);
  }else{
    float r=dot(q,q),light=max(0.,1.-4.*r);
    c=mix(vec3(.55,.18,.4),vec3(1.,.24,.011),vColor.r)*light*light*(.18+.88/(1.+95.*r));
    if(p.z>uCustom[0].w+.12)c*=smoothstep(3.4,7.2,uCameraPosition.z-p.z);
  }
  vec2 delta=p.xz-uCustom[0].zw;
  return vec4(c*(1.-smoothstep(511.,1470.,dot(delta,delta))),1.);
}`;

export function mirrorLight(){
  function make(key,code,options={},vertex){
    const lit=key==='palace';
    const mat=(lit?createLambertMaterial3D:createUnlitMaterial3D)({side:'double',vertexColors:true,...options});
    if(lit)mat.environmentIntensity=0;
    mat.shader=createCustomShader3D({key:'qingqiu-'+key,glsl:weather+code,glslVertex:vertex});
    return mat;
  }
  return {
    stone:make('palace',palace),water:make('lake',water,{alphaMode:'blend'}),
    air:make('petals',petal,{blending:'additive',fog:false},petalVertex),
    echo:make('echo',echo,{},echoVertex),phantom:make('phantom',ghost,{alphaMode:'blend'})
  };
}
