// Soft ground silhouettes on devices without a shadow map. Bind once per
// skin. Project the posed joints, not the attack timer or movement intent.
// Each connected segment reuses the existing instanced foot-contact batch.
export function groundRig(root,hero=false){
  const points=new Map(),links=[];
  function pin(name){
    if(!points.has(name)){
      const joint=root.getObjectByName(hero?'mixamorig:'+name:name);
      points.set(name,joint&&{joint,v:new Float32Array(3)});
    }
    return points.get(name);
  }
  function span(from,to,width,shade){
    const a=pin(from),b=pin(to);
    if(a&&b)links.push({a:a.v,b:b.v,width,shade});
  }
  if(hero){
    span('Hips','Spine2',.43,.57);
    span('Spine2','Head',.32,.43);
    span('Head','Head',.26,.43);
    for(const s of ['Left','Right']){
      span('Hips',s+'Foot',.218,.45);
      span('Spine2',s+'Hand',.171,.37);
    }
  }else{
    const paired=!!pin('Mate'),long=!!pin('Spine');
    const trunk=paired?.82:long?1.02:1.29;
    span('Body',long?'Spine':'Head',trunk,.39);
    span('Spine','Throat',.89,.38);
    span('Throat','Head',.77,.39);
    span('Head','Head',trunk*.72,.28);
    span('Mate','MateHead',trunk,.39);
    span('Body','TailTip',.59,.26);
    span('Body','Hoof',.45,.33);
    for(const s of ['L','R']){
      const body=paired&&s==='R'?'Mate':'Body';
      span(body,'Drum'+s,.77,.29);
      span('Drum'+s,'Tip'+s,.67,.33);
    }
    // Nine tails / nine necks. Thin out the almost coincident inner
    // branches to avoid an opaque fan covering the warning boundary.
    const heads=!pin('Head');
    for(let i=0;i<=8;i+=2)span('Root'+i,'Branch'+i,heads?.68:.47,heads?.34:.2);
  }
  const joints=[...points.values()].filter(Boolean);
  return function cast(mark,coast,opacity){
    if(opacity<=0)return;
    // Same light vectors as the sea and inland rigs. Limit the grazing
    // coastal projection to the walkable apron around each character.
    const dx=coast?-.76:-8/19,dz=coast?.92:14/19;
    for(const {joint,v} of joints){
      joint.getWorldPosition(v);
      const h=Math.max(0,v[1]);
      v[0]+=dx*h;v[2]+=dz*h;
    }
    for(const {a,b,width,shade} of links){
      const x=b[0]-a[0],z=b[2]-a[2];
      const blur=1+.06*Math.max(0,a[1]+b[1]);
      const r=width*blur;
      mark((a[0]+b[0])*.5,.055,(a[2]+b[2])*.5,Math.atan2(x,z),
        r,(.68*Math.sqrt(x*x+z*z)+r)/.811,opacity*shade/blur);
    }
  };
}
