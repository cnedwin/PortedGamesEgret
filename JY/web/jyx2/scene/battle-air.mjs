import { Mesh3D, createCustomShader3D, createGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { battleCellSeed } from './native-battle-terrain.mjs';

// Petals, fireflies, incense plumes and the glow around lit paper lanterns
// share a single transparent draw. Vertex displacement leaves the sheet
// entirely on the GPU. Suppress movement under the system preference.
export function battleAir(scene,spec,own,lights) {
  const {battlefieldId:id,width,height,layers}=spec;
  const positions=[],indices=[],uvs=[];
  function sheet(x,y,z,type,r) {
    const start=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      positions.push(x+(u-.5)*.125,y+(v-.5)*.125,z);
      uvs.push(type*2+u,v+r*2);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  for(const [x,y,z,smoke] of lights) {
    sheet(x,y,z,2,0);
    if(smoke) sheet(x,y+.55,z,3,1);
  }
  const blossom=id===11||id===20;
  const cave=id===16||id===17||id===18;
  const hall=id===14||id===19||id===20||id===23||id===25;
  const density=blossom ? .34 : hall||cave ? .53 : .18;
  const focus=spec.team?.[0];
  const contender=spec.enemy?.[0];
  const x0=focus&&contender?(focus.x+contender.x)*.5:27;
  const z0=focus&&contender?(focus.y+contender.y)*.5:28;
  let seed=battleCellSeed(id,73);
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<430*density;i++) {
    const x=x0+23*(rand()-.5),z=z0+23*(rand()-.5);
    if(x<0||z<0||x>=width-.5||z>=height-.5) continue;
    const index=Math.round(z)*width+Math.round(x);
    if(!layers.earth[index] || layers.building[index]) continue;
    sheet(x,.2+rand()*2.85,z,blossom?0:1,cave?1:0);
  }
  if(!indices.length) return;
  const material=own(createUnlitMaterial3D({side:'double',alphaMode:'blend',depthWrite:false,toneMapped:false}));
  material.shader=createCustomShader3D({key:'jy-duel-air',uniforms:[0,1],glslVertex:`
    vec3 customVertex(vec3 p,vec3 local,vec3 n,vec2 uv,vec4 color) {
      float kind=floor(.5*uv.x);
      vec2 corner=2.*(uv-2.*floor(.5*uv))-1.;
      p.xy-=corner*.0625;
      float time=uCustom[0].x;
      float phase=dot(p,vec3(2.1,9.2,6.3));
      float radius=.42;
      vec2 t=corner;
      if(kind<1.5) {
        float fall=fract(phase-.157*time);
        float angle=phase+time*(1.72+.38*cos(phase));
        radius=(kind<.5?.053:.039)*smoothstep(0.,.18,min(fall,1.-fall))*uCustom[0].y;
        p+=vec3(cos(angle*.6),kind<.5 ? 3.8*fall-p.y : .56*sin(angle*.5),.74*sin(angle*.73));
        float a=cos(angle),b=sin(angle);
        t=mat2(a,b,-b,a)*corner;
        if(kind<.5) t*=vec2(.94,.85+.41*sin(angle));
      } else if(kind>2.5) {
        t*=vec2(.93,1.82);
      }
      return p+radius*vec3(.707*t.x-.354*t.y,.866*t.y,-.707*t.x-.354*t.y);
    }`,glsl:`
    vec4 customFragment(vec4 c,vec3 world,vec3 normal,vec2 uv) {
      float kind=floor(.5*uv.x);
      vec2 p=2.*(uv-2.*floor(.5*uv))-1.;
      float d=dot(p,p);
      float t=uCustom[0].x;
      if(kind<.5) {
        float rim=length(p*vec2(1.32,.91)+vec2(.01+.19*p.y*p.y,.05));
        return vec4(mix(vec3(.89,.26,.39),vec3(1.,.89,.88),.5+.5*p.y),.88*(1.-smoothstep(.65,.97,rim)));
      }
      if(kind<1.5) {
        vec3 hue=uv.y>1.5 ? vec3(.22,.88,.97) : vec3(1.,.72,.31);
        return vec4(hue,.64*pow(max(0.,1.-d),3.));
      }
      if(kind<2.5) return vec4(1.,.31,.045,.31*pow(max(0.,1.-d),2.)+.49*exp(-19.*d));
      float w=p.x+.24*sin(6.*p.y-2.3*t)+.13*sin(9.*p.y-3.*t);
      return vec4(.89,.89,.82,.21*smoothstep(-1.,-.56,p.y)*(1.-smoothstep(-.7,1.,p.y))*exp(-19.*w*w));
    }`});
  const mesh=scene.addChild(new Mesh3D(own(createGeometry3D({positions,indices,uvs})),material));
  mesh.name='Light and drift over the arena';
  mesh.castShadow=mesh.receiveShadow=mesh.pickable=mesh.frustumCulled=false;
  return (seconds,still)=>{
    material.shader.uniforms[0]=still?0:seconds;
    material.shader.uniforms[1]=Number(!still);
  };
}
