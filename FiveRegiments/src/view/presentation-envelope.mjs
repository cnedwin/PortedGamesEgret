// Decorative display envelopes. They own no simulation state or resources.
const saturate=value=>Math.min(1,Math.max(0,value));
const smooth=value=>{const x=saturate(value);return x*x*(3-2*x);};

/**
 * A single cosmetic light pulse, starting immediately at the requested peak.
 * The original duration is the entire window, including a smooth zero ending.
 * A new accent replaces the old one, so a burst of events never adds lights.
 */
export function createVisualPulse(){
  let peak=0,duration=0,elapsed=0;
  return {
    begin(level,seconds){
      peak=Number.isFinite(level)?Math.max(0,level):0;
      duration=Number.isFinite(seconds)?Math.max(0,seconds):0;
      elapsed=0;
      return duration>0?peak:0;
    },
    advance(dt){
      if(duration<=0||elapsed>=duration)return 0;
      elapsed+=Number.isFinite(dt)?Math.max(0,dt):0;
      if(duration-elapsed<1e-12){elapsed=duration;return 0;}
      return peak*smooth(1-elapsed/duration);
    },
    clear(){peak=duration=elapsed=0;}
  };
}

/** Keep the notice readable immediately, easing only its existing fade tail. */
export function noticeOpacity(remaining){
  return Number.isFinite(remaining)?smooth(remaining/.18):0;
}

/** A purely ornamental unfurl and turn within the existing expand-and-fade budget. */
export function decorativeEnergyEnvelope(elapsed,duration,shape='halo',out={}){
  const t=Number.isFinite(elapsed)&&Number.isFinite(duration)&&duration>0
    ?saturate(elapsed/duration):1;
  const scale=.54+.60*(1-(1-t)**3), opening=smooth(t/.75);
  const halo=shape==='halo',settle=smooth(t),ornamentTilt=Math.sin(Math.PI*t)**2;
  // Each axis is bounded by the old isotropic radius. No change to anchor,
  // opacity or lifespan, and the transform starts/ends with continuous easing.
  out.scale=scale;
  out.scaleX=scale*(halo ? .68+.32*opening : 1);
  out.scaleY=scale*(halo ? 1 : .60+.40*opening);
  out.scaleZ=scale;
  out.opacity=smooth(1-t);
  out.yaw=settle===0 ? 0 : (halo ? .86 : -.76)*settle;
  out.pitch=halo||t===1 ? 0 : .15*ornamentTilt;
  out.roll=halo||t===1 ? 0 : .10*ornamentTilt;
  return out;
}
