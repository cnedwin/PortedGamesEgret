// Cameras can sit above the shoulder, not just behind the player. Test the
// actual sight segments to the feet, ribs and crown against moving volumes
// on the guardian rig. The GPU's fragment test then clips only the skin
// pixels in front of the warrior. No readback or second skin draw.
const volumes={
  kui:{Body:.87,Neck:1.11,Head:.87,Mane:.93,DrumL:.81,DrumR:.81,Leg:.56,Hoof:.44},
  twins:{Body:.74,Head:.63,Mate:.74,MateHead:.63,DrumL:.61,DrumR:.61},
  fish:{Body:.74,Head:.73,Tail:.54,TailTip:.41,FinLeft:.38,FinRight:.38},
  wing:{Body:.63,Head:.53,Tail:.46,TailTip:.33,TipLeft:.59,TipRight:.59},
  turtle:{Body:1.14,Head:.61,Neck:.56,ForeLeft:.63,ForeRight:.63,HindLeft:.57,HindRight:.57}
};
function across(eye,x,y,z,parts){
  const dx=eye[0]-x,dy=eye[1]-y,dz=eye[2]-z;
  const inverse=1/(dx*dx+dy*dy+dz*dz);
  let opacity=0;
  for(const part of parts){
    const a=part.point[0]-x,b=part.point[1]-y,c=part.point[2]-z;
    const t=(dx*a+dy*b+dz*c)*inverse;
    if(t<=0||t>=1)continue;
    // Fade the outer band as the ray grazes the shell or mane.
    const u=a-dx*t,v=b-dy*t,w=c-dz*t;
    const coverage=(1-(u*u+v*v+w*w)*part.inverse)*2.3;
    if(coverage>=1)return 1;
    if(coverage>opacity)opacity=coverage;
  }
  return opacity;
}
export function guardSight(kind,model){
  const shapes=volumes[kind];
  if(!shapes)return;
  const parts=Object.entries(shapes).map(([name,radius])=>({
    bone:model.getObjectByName(name),point:new Float32Array(3),inverse:1/(radius*radius)
  })).filter(p=>p.bone);
  return (eye,p,ribs,head,cover)=>{
    for(const part of parts)part.bone.getWorldPosition(part.point);
    cover.feet=across(eye,p.x,.15,p.z,parts);
    cover.body=across(eye,ribs[0],ribs[1],ribs[2],parts);
    cover.head=across(eye,head[0],head[1]+.09,head[2],parts);
    cover.alpha=Math.max(cover.feet,cover.body,cover.head);
  };
}

// Shared by glTF guardians and the articulated Gu Diao.
export const guardFragment=`
  // A large guardian directly between the lens and the warrior can hide a
  // perfect dodge. Cut only pixels in front of the player's body, in view
  // space. Keep the rest of the skin opaque and depth-tested.
  if(uCustom[3].w>.5){
    vec3 center=vec3(uCustom[3].y,1.,uCustom[3].z);
    vec3 ray=uCameraPosition.xyz-center;
    float depth=length(ray);
    vec3 axis=ray/depth;
    vec3 gap=p-center;
    float ahead=dot(gap,axis);
    if(ahead>.25){
      // Perspective matters at close zoom. Reproject each fragment
      // onto the plane through the warrior before testing the capsule.
      vec3 q=(gap-axis*ahead)*(depth/max(.1,depth-ahead));
      vec3 up=normalize(vec3(0.,1.,0.)-axis*axis.y);
      q-=up*clamp(dot(q,up),-.43,.44);
      float d=dot(q,q);
      if(d<.83){
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        float fade=(1.-smoothstep(.11,.83,d))*smoothstep(.25,.76,ahead);
        if(grain<fade*.972)discard;
      }
    }
  }
`;
