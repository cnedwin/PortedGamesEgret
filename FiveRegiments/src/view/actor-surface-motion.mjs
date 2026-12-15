// Noncontact acting layer for owned character surfaces and an isolated decorative head pose. It changes no mesh,
// body joint, position, light, texture, contact, or gameplay clock. Shared troop materials are
// deliberately untouched; the rendered ornament layer is independent.
const approach=(value,target,seconds,rate)=>target+(value-target)*Math.exp(-rate*seconds);
const snap=value=>value<1e-4?0:value;
export function createActorSurfaceMotion(materials,{owned=false}={}){
  const slots=owned?[...new Set(materials)].filter(m=>m?.color?.length>=3)
    .map(material=>({material,base:Float32Array.from(material.color)})):[];
  const orientation=new Float64Array(4);
  let warm=0,cool=0,hold=0,appliedWarm=0,appliedCool=0,expressiveFrames=0,responseFrames=0;
  function apply(){
    if(warm===appliedWarm&&cool===appliedCool)return;
    appliedWarm=warm;appliedCool=cool;
    // Muted ink tones; both channels only attenuate the original surface.
    // Texture identity, emissive intensity and renderer material variant stay intact.
    for(const {material,base} of slots){
      material.color[0]=base[0]*(1-.01*warm-.16*cool);
      material.color[1]=base[1]*(1-.08*warm-.09*cool);
      material.color[2]=base[2]*(1-.16*warm-.02*cool);
    }
  }
  function reset(){warm=cool=hold=0;apply();}
  return {
    notice(){if(slots.length)hold=.12;},
    update(dt,{expressive=false,enabled=true}={}){
      if(!slots.length)return;
      if(!enabled){reset();return;}
      if(!Number.isFinite(dt)||dt<=0)return;
      warm=snap(approach(warm,expressive?1:0,dt,14));
      const leading=Math.min(dt,hold);
      hold=Math.max(0,hold-leading);
      if(leading)cool=approach(cool,1,leading,20);
      if(dt>leading)cool=approach(cool,0,dt-leading,12);
      cool=snap(cool);
      if(warm>0)expressiveFrames++;
      if(cool>0)responseFrames++;
      apply();
    },
    // A small stylized expression around the existing local display axis. No
    // direction, force, targeting or authored contact data participates.
    decorateHead(base){
      if(warm===0&&cool===0)return base;
      const half=(.035*warm-.045*cool)/2,s=Math.sin(half),c=Math.cos(half);
      orientation[0]=base[0]*c+base[1]*s;
      orientation[1]=base[1]*c-base[0]*s;
      orientation[2]=base[2]*c+base[3]*s;
      orientation[3]=base[3]*c-base[2]*s;
      return orientation;
    },
    reset,
    snapshot:()=>({active:warm>0||cool>0,expressiveFrames,responseFrames})
  };
}
