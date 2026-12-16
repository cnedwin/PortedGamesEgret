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
  if(frame===1)return {d:Math.max(13,Math.min(26,spread*1.3)),pitch:21,bearing:.47,lateral:0,rise:.072};
  if(frame===2)return {d:Math.min(191,fit*1.63),pitch:55,bearing:0,lateral:0,rise:.014};
  return {d:fit,pitch:29,bearing:-.43,lateral:0,rise:.034};
}
export const lights=[
 // low sun, high noon, blue hour
 {sun:[1,.702,.398],sky:[.72,.83,1],haze:[.935,.68,.433],strength:3.75,bounce:.52,dir:[-235,134,-135]},
 {sun:[1,.94,.82],sky:[.8,.93,1],haze:[.71,.82,.87],strength:3.05,bounce:.46,dir:[-155,218,139]},
 {sun:[.77,.74,1],sky:[.55,.7,1],haze:[.475,.535,.742],strength:1.48,bounce:.56,dir:[210,118,-40]}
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
