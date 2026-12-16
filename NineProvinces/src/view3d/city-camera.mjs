// Compass on the miniature. The normal campaign remains north-up. Offsetting
// the *aim*, not the viewport, keeps projection and ray picking reciprocal.
export const STUDY_DISTANCE=7.8;
const radians=Math.PI/180;
export function campaignPitch(d){
  if(d<20)return (30+12*Math.max(0,(d-STUDY_DISTANCE)/(20-STUDY_DISTANCE)))*radians;
  return (64-22*(1-(d-20)/280)**1.6)*radians;
}
export function vista(f,aspect,kind,frame=0){
  const portrait=aspect<.93;
  const spread=Math.hypot(f.halfX,f.halfZ*.67);
  const fit=Math.min(155,Math.max(29,spread*2.5,(f.halfX+2)/(.31*aspect)+6));
  if(kind==='title'){
    const d=portrait?Math.min(fit,52):Math.max(31,Math.min(48,60/aspect));
    return {d,pitch:portrait?24:20,bearing:-.49,
      lateral:portrait?0:-Math.min(.3,aspect*.128),rise:portrait?-.104:.045};
  }
  if(frame===3){
    const d=portrait?12.25:aspect>2?9.5:8.45;
    return {d,pitch:3.1,bearing:-.29,lateral:0,rise:(f.b<3?1.23:1.51)/d,street:true};
  }
  if(frame===1)return {d:Math.max(13,Math.min(26,spread*1.3)),pitch:21,bearing:.47,lateral:0,rise:.072};
  if(frame===2)return {d:Math.min(191,fit*1.63),pitch:55,bearing:0,lateral:0,rise:.014};
  return {d:fit,pitch:29,bearing:-.43,lateral:0,rise:.034};
}
export const lights=[
 // low sun, high noon, blue hour
 {sun:[1,.702,.398],sky:[.72,.83,1],haze:[.524,.32,.209],streetHaze:[.173,.089,.065],strength:3.61,bounce:.59,dir:[-235,134,-135]},
 {sun:[1,.94,.82],sky:[.8,.93,1],haze:[.62,.73,.83],streetHaze:[.461,.58,.73],strength:3.05,bounce:.46,dir:[-155,218,139]},
 {sun:[.77,.74,1],sky:[.55,.7,1],haze:[.29,.355,.59],streetHaze:[.088,.11,.236],strength:1.48,bounce:.56,dir:[210,118,-40]}
];

// Conservative radius around the look-at point for a locked vista. Project
// the near and fog-plane corners onto the map; the furthest corner bounds
// the full convex frustum. Keep a border for silhouettes and shadow casters.
export function vistaReach(frame,aspect){
  const {d,lateral,pitch}=frame;
  const angle=pitch*radians, tangent=Math.tan(19*radians);
  const radius=z=>Math.hypot(Math.abs((z-d)*Math.cos(angle))+z*tangent*Math.sin(angle),
    Math.abs(lateral)*d+z*tangent*aspect);
  return Math.max(radius(0),radius(d*1.82+36))+12;
}

// In a close inspection the origin is the leading figure's foot, including the
// formation offset and actual ground height. Framing only affects presentation.
// A screen-space margin keeps the lower edge above the controls on short phones.
export function inspectionShot(spec,aspect,t){
  const {subject,shot,short,quiet}=spec;
  const hero=subject.portrait,portrait=aspect<.93,wide=shot===2||!hero||spec.group;
  const close=shot===1&&!wide,lead=wide?subject:hero;
  const time=quiet?0:t;
  const sweep=.059*Math.sin(time*.25);
  if(spec.vehicle&&shot!==2){
    const tower=spec.vehicle==='tower',detail=shot===1;
    const yaw=(spec.bearing??subject.heading+(detail?-.64:-.84))+sweep;
    const fit=portrait?Math.max(1.25,.98/aspect):short?1.25:1;
    const d=(tower?6.45:4.32)*(detail?.774:1)*fit;
    const y=subject.y+(tower?1.45:detail?short?.71:.818:short?.57:.626);
    return {x:subject.x,y,z:subject.z,yaw,pitch:(detail?1.5:6.7)*radians,d};
  }
  const yaw=(spec.bearing??(subject.heading+(wide?.31:close?.19:.29)))+sweep;
  const scale=portrait?1.14:short?1.11:1;
  const groupDistance=spec.vehicle==='tower'?(portrait?Math.max(12,8/aspect):short?10.4:9.2)
    :portrait?Math.max(12,5.4/aspect):short?8.5:7.8;
  const d=wide?groupDistance*(shot===2||spec.vehicle?1:shot===1?.62:.81):(close?1.79:3.82)*scale;
  // Move a fraction of a step in the first two seconds, then breathe gently.
  const dolly=quiet?0:.074*Math.exp(-time*1.7)+.008*Math.sin(time*.41);
  const rise=wide?1.08:close?1.035:short?.635:.77;
  const pitch=(wide?7.6:close?-.9:1.35)*radians;
  const lateral=(wide||portrait?0:Math.min(2,aspect)*d*(close?.056:.038));
  return {x:lead.x+Math.cos(yaw)*lateral,y:lead.y+rise,
    z:lead.z-Math.sin(yaw)*lateral,yaw,pitch,d:d*(1+dolly)};
}

// Evaluate sight lines only on a cut. An advancing company can end up closer
// to the parapet than the camera boom is long. In that case a flank view
// looking back at the gate is preferable to an eye buried in the masonry.
export function clearBearing(spec,aspect,obstacles,heightAt){
  const preferred=inspectionShot(spec,aspect,0);
  const d=preferred.d;
  let best=preferred.yaw,score=Infinity;
  for(const delta of [0,-.42,.43,-.77,.84,-1.2,1.28,-1.58,1.62,-2,2.14,-2.59,2.64,Math.PI]){
    const yaw=preferred.yaw+delta,dx=Math.sin(yaw),dz=Math.cos(yaw);
    let penalty=delta*delta;
    for(const p of obstacles){
      const x=p.x-preferred.x,z=p.z-preferred.z;
      const along=x*dx+z*dz,side=Math.abs(x*dz-z*dx);
      if(along<-.12||along>d+p.r||side>p.r)continue;
      const distance=Math.hypot(side,Math.max(0,along-d));
      if(distance<p.r)penalty+=(p.wall?190:64)*(1-distance/p.r)+9;
    }
    for(const step of [.35,.65,1]){
      const offset=step*d;
      const floor=heightAt(preferred.x+dx*offset,preferred.z+dz*offset);
      if(floor>preferred.y+offset*Math.sin(preferred.pitch)-.24)penalty+=40;
    }
    if(penalty<score){score=penalty;best=yaw;}
    if(score===0)break;
  }
  return best;
}

// Choose a short, unobstructed street approach at the south gate. Evaluate the
// actual terrain on both sides of the entire orbit once, not on every frame.
// A shorter stepped-in view costs less than a steep top-down camera at a cliff.
export function streetApproach(frame,x,z,heightAt){
  const eye=heightAt(x,z)+frame.d*frame.rise;
  const minimum=frame.pitch*radians;
  let best,score=Infinity;
  for(const factor of [1,.84,.71])for(const bearing of [frame.bearing,.27,-.57,.54,0]){
    const distance=Math.max(6.3,frame.d*factor);
    let pitch=minimum;
    const dx=Math.sin(bearing),dz=Math.cos(bearing);
    for(let along=1;along<=Math.ceil(distance);along+=.5){
      const width=.29+.074*along;
      for(const offset of [-width,0,width]){
        const floor=heightAt(x+dx*along+offset*dz,z+dz*along-offset*dx);
        pitch=Math.max(pitch,Math.atan2(floor+.74-eye,along));
      }
    }
    const energy=pitch+Math.abs(bearing-frame.bearing)*.096+(1-factor)*.46;
    if(energy<score){
      score=energy;
      best={...frame,bearing,d:distance,pitch:pitch/radians,rise:frame.rise*frame.d/distance};
    }
    if(score===minimum)return best;
  }
  return best;
}
