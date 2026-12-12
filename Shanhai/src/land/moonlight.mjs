// One immutable batch. Occluded by the world, under the combat markers.
// Seeds are in the geometry so revisiting a room or pausing cannot respawn
// the sparks. Light falls in the same direction as the shadow-casting key.
import {createUnlitMaterial3D,createCustomShader3D} from '@egret/engine/world3d';
import {Batch,random} from './batch.mjs';

const shafts={
  key:'liubo-moonlight',
  glslVertex:`
out float vPower;
vec3 customVertex(vec3 world, vec3 local, vec3 normal, vec2 uv, vec4 color){
  float t=uCustom[0].x, seed=color.r;
  float age=fract(seed+t*(.27+.31*color.g));
  float solar=uCustom[1].x;
  vec2 d=world.xz-uCustom[0].yz;
  float range=dot(d,d);
  float power=1.-smoothstep(200.,414.,range);
  if(color.b<.5){
    // A firefly-sized cinder. The point moves in world space even as
    // the camera rises out of the title portrait.
    world.y+=age*(1.08+color.g*2.3);
    world.x-=age*(.56+.38*sin(seed*80.+t*2.6));
    world.z+=age*(.22+.38*sin(seed*47.+t*3.2));
    power*=smoothstep(.0,.19,age)*(1.-smoothstep(.31,1.,age));
    power*=1.-.88*solar;
  }else if(color.b<1.5){
    float phase=seed*63.+.86*t;
    world.x-=1.24*sin(phase*.42);
    world.y+=.58*cos(phase);
    world.z+=.3*sin(phase);
    power*=.56+.44*sin(phase*2.1);
  }else{
    // A wash through moving cloud. The camera may pass through the
    // beam, in which case it should not cover the screen.
    power*=.72+.28*sin(seed+t*.68);
    power*=smoothstep(2.,8.,uCameraPosition.y);
  }
  vPower=power*(1.-.81*uCustom[0].w);
  return world;
}`,
  glsl:`
in float vPower;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec2 delta=uv-.5;
  vec3 c;
  if(vColor.b>1.5){
    float t=uCustom[0].x;
    float x=uv.x+.021*sin(.37*t+vColor.r*8.);
    float streak=.57+.23*sin(18.*x+vColor.r+t*.19)+.11*sin(57.*x-t*.28)+.086*sin(117.*x+t*.13);
    float beam=1.-smoothstep(.0,.49,abs(delta.x));
    float density=smoothstep(.0,.16,uv.y)*(1.-smoothstep(.56,.995,uv.y));
    vec3 tint=mix(vec3(.09,.205,.31),vec3(.32,.167,.042),uCustom[1].x);
    c=tint*beam*beam*density*streak*vColor.g;
  }else{
    float b=max(0.,1.-4.*dot(delta,delta));
    vec3 tint=vColor.b<.5?vec3(2.34,.62,.083):vec3(.31,.68,.79);
    c=tint*b*b;
  }
  return vec4(c*vPower,1.);
}`
};

export function moonlight(root,rooms,low){
  const batch=new Batch(),rng=random(2741);
  function mote(x,y,z,r,heat){
    const h=r*(heat?1.63:1.07);
    batch.face([rng(),rng(),heat?0:1],[[x-r,y-h,z+h],[x+r,y-h,z+h],[x+r,y+h,z-h],[x-r,y+h,z-h]]);
  }
  function beam(x,z,width,strength){
    const h=7,dx=h*19/14,dz=-h*23/14;
    batch.face([rng()*6.28,strength,2],[[x-width,.03,z],[x+width,.03,z],
      [x+dx+width*.64,h,z+dz],[x+dx-width*.64,h,z+dz]]);
  }
  for(const {id,x,z,r} of rooms){
    if(id!=='kui'&&id!=='bridge'){
      const side=id==='shore'?-1:Math.sign(rng()-.5);
      beam(x+side*.47*r,z-.09*r,r*.55,1.04);
      if(!low)beam(x+side*.18*r,z-.16*r,r*.19,.63);
    }
    for(let i=0;i<(low?16:36);i++){
      const u=r*(rng()*2-1),v=r*(rng()*2-1);
      mote(x+u,.81+2.7*rng(),z+v,.014+.029*rng(),false);
    }
  }
  for(const sign of [-1,1])for(let j=0;j<(low?8:19);j++){
    const x=sign>0?5.03:-6.37,z=sign>0?54.65:56.3;
    mote(x+.93*(rng()-.5),1.69+.38*rng(),z+.74*(rng()-.5),.014+.028*rng(),true);
  }
  const mat=createUnlitMaterial3D({side:'double',vertexColors:true,blending:'additive',fog:false});
  mat.shader=createCustomShader3D(shafts);
  batch.mesh(root,mat,'Wind over the causeway');
  const u=mat.shader.uniforms;
  return (x,z,time,danger,sun)=>{
    u[0]=time;u[1]=x;u[2]=z;u[3]=danger;u[4]=sun;
  };
}
