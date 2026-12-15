// A single ground impulse lives at its world contact, never at a camera or
// interpolated actor position. A stronger cast can overtake a footfall.
export function surfaceResponse(low,reduced){
  let hero,lastX,lastZ,stride=0,side=1;
  const wave={x:0,z:0,age:0,power:0,emit,update};
  const spacing=low?1.66:1.13;
  function start(x,z,power){
    wave.x=x;wave.z=z;wave.age=0;wave.power=power;
  }
  function emit(e){
    if(reduced||!Number.isFinite(e.x)||!Number.isFinite(e.z))return;
    const power=e.type==='ultimate'?1:e.type==='skill'&&!e.echo ? .85 : e.type==='perfect' ? .8 :
      e.type==='impact'&&(e.riposte||e.combo===3) ? .7 : e.type==='dodge' ? .55 : 0;
    if(power>wave.power*(1-wave.age))start(e.x,e.z,power);
  }
  function update(p,dt){
    if(reduced)return;
    const dx=p?.x-lastX,dz=p?.z-lastZ;
    if(p!==hero||!p||dx*dx+dz*dz>25){
      if(hero||!p)wave.power=wave.age=0;
      hero=p;stride=0;side=1;
    }else if(dt>0){
      if(wave.power){
        wave.age+=dt/(.28+.42*wave.power);
        if(wave.age>=1)wave.power=wave.age=0;
      }
      if(!p.moving||p.dodge||p.hp<=0)stride=0;
      else{
        const step=Math.hypot(dx,dz);
        stride+=step;
        // Fade with actual traversal so sprinting never cuts off a bright print.
        if(wave.power===.35)wave.age=Math.max(wave.age,stride/spacing);
        if(stride>=spacing&&step>0){
          stride%=spacing;
          side=-side;
          if(wave.power<=.35)start(p.x+side*.16*dz/step,p.z-side*.16*dx/step,.35);
        }
      }
    }
    lastX=p?.x;lastZ=p?.z;
  }
  return wave;
}

// The signed profile below is a ridge, its trough and a broken wake. It
// samples the same rock fractures, sediment and wetness as the base pass.
// No texture, depth read, new transparent surface or screen pass.
export const responseShader=`
vec3 groundResponse(vec3 c,vec2 q,vec4 wave,vec3 tint,float grit,float wet,float quiet){
  vec2 d=q-wave.xy;
  float r2=dot(d,d),power=wave.w;
  float reach=.32+power*3.25;
  if(power<=0.||r2>reach*reach)return c;
  float age=wave.z;
  float radius=.14+(reach-.39)*age*(1.64-.64*age);
  float gain=power*quiet*(1.-age*age);
  float dist=sqrt(r2);
  if(wet<0.){
    // On fractured crust the front follows pre-existing fissures. Light
    // lingers in the seams after the surrounding plates have cooled.
    float pulse=1.-smoothstep(-.14,.13,dist-radius);
    float heat=.38+.62*smoothstep(-1.1,.0,dist-radius);
    return c+tint*grit*grit*pulse*gain*heat;
  }
  float edge=dist-radius+(.34-.24*wet)*(grit-.5);
  float crest=1.-smoothstep(.025,.127,abs(edge));
  float trough=1.-smoothstep(.0,.15,abs(edge+.123));
  float wake=1.-smoothstep(.0,.087,abs(edge+.275));
  float fragment=mix(smoothstep(.31,.76,grit),.56+.44*grit,wet);
  // A grazing highlight breaks the ring on the lee side.
  float rim=.66+dot(d,vec2(.22,-.28))/max(.12,dist);
  c*=1.-(.42*trough+.09*crest)*gain*(.5+.5*wet);
  return c+tint*(crest+.43*wake*wet+.23*trough*(1.-wet))*gain*fragment*rim;
}`;

// Reuse wind-blown petals, ash and motes. Bursts lift nearby particles
// before settling, leaving the distant backdrop and seals untouched.
export const gustShader=`
    vec4 burst=uCustom[3];
    if(burst.w>.4){
      vec2 d=p.xz-burst.xy;
      float w=burst.w*burst.z*(1.-burst.z)*4.*(1.-smoothstep(0.,18.,dot(d,d)));
      p.xz+=w*(d*.54+vec2(-d.y,d.x)*.26);
      p.y+=w*(.57+.85*color.g);
    }`;
