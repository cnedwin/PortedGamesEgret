// A single borrowed atlas lease and one native Egret mesh per actor. Bind
// positions, UVs, triangle lists and bone weights are shared by matching poses.
import { createSharedGeometry2D } from '@egret/engine';
import { ease, unit } from './motion.mjs';
import { strideSource } from './stride.mjs';

function assign(weights, bone, strength) {
  const t=unit(strength);
  if (!t) return;
  for (const key of Object.keys(weights)) weights[key] *= 1-t;
  weights[bone]=(weights[bone]??0)+t;
}

function bindBody(x,y,frame,profile) {
  const h=frame.pivotY-8;
  const u=x/h, v=-y/h, side=Math.abs(u);
  const weights={root:1};
  assign(weights,'hip',ease((v-.12)/.29));
  assign(weights,'chest',ease((v-.4)/.23));
  if(profile==='wolf') {
    assign(weights,'muzzle',ease((u-.12)/.22)*ease((v-.21)/.2));
    assign(weights,'tail',ease((-u-.32)/.16)*ease((v-.3)/.25));
    const pair=u>-.1 ? 0 : 2;
    assign(weights,'paw'+(pair+(u>(pair===0?.24:-.34) ? 1 : 0)),ease((.53-v)/.26));
    return weights;
  }
  assign(weights,'cloth',ease((-u-.13)/.18)*ease((v-.23)/.26));
  assign(weights,'head',ease((v-.739)/.13)*(1-ease((side-.15)/.11)));
  const a=frame.weaponAnchor;
  const left=a && (a.x*2-a.tipX)<0;
  const held=(u<0)===Boolean(left);
  const outside=ease((side-.085)/.115);
  const sleeve=outside*ease((v-.32)/.16)*(1-ease((v-.73)/.12));
  assign(weights,held?'shoulder':'other',sleeve);
  assign(weights,held?'forearm':'elbow',sleeve*ease((.7-v)/.165));
  if (a) {
    const gripX=a.x*2-a.tipX,gripY=a.y*2-a.tipY;
    const dx=a.tipX-gripX,dy=a.tipY-gripY;
    const t=(dx*(x-gripX)+dy*(y-gripY))/(dx*dx+dy*dy);
    const staff=profile==='ritualist', bow=profile==='ranger';
    const projection=Math.max(staff ? -1.4 : -.25,Math.min(1.38,t));
    const distance=Math.hypot(x-gripX-dx*projection,y-gripY-dy*projection);
    let strength=1-ease((distance-(staff?8:bow?9:8))/(staff?6:8));
    if(bow && v>.44 && side>.15 && held) strength=Math.max(strength,ease((side-.15)/.12));
    assign(weights,'hand',strength);
  }
  if (frame.legs?.[0].boot) {
    // The separate knees pass under the skirt. Keep the hem attached to
    // the pelvis, instead of stretching its two halves with opposite legs.
    assign(weights,'hip',ease((.43-v)/.14)*(1-(weights.hand??0)));
  } else if (frame.legs) {
    const i = x<(frame.legs[0].heel+frame.legs[1].heel)*.5 ? 0 : 1;
    const leg=frame.legs[i];
    const weight=ease((y-leg.knee+17)/17)*(1-ease((Math.abs(x-leg.heel)-7)/14));
    assign(weights,'thigh'+i,weight*.61*(1-(weights.hand??0)));
  }
  return weights;
}

export function bindSkin(art,key,profile,frontal=false) {
  const frame=art.frames[key], size=art.atlasSizes[frame.page];
  const uv=[],vertices=[],indices=[];
  function grid(source,left,top,nx,ny,legIndex=-1) {
    const start=vertices.length;
    for(let row=0;row<=ny;row++) for(let col=0;col<=nx;col++) {
      const p=col/nx,q=row/ny,x=left+p*source.w,y=top+q*source.h;
      uv.push((source.x+p*source.width)/size.width,(source.y+q*source.height)/size.height);
      const leg=legIndex<0 ? null : frame.legs[strideSource(frame.legs,legIndex,frontal)];
      let weights;
      if(leg?.boot) {
        weights={['thigh'+legIndex]:1};
        assign(weights,'shin'+legIndex,unit((y-leg.y)/(leg.knee-leg.y)));
        assign(weights,'foot'+legIndex,unit((y-leg.knee)/(leg.boot[1]-leg.knee-6)));
      } else if(leg) {
        weights={hip:1};
        assign(weights,'thigh'+legIndex,ease((y-leg.y)/Math.max(2,leg.knee-leg.y+1)));
        assign(weights,'shin'+legIndex,ease((y-leg.knee)/(-leg.knee*.35)));
        assign(weights,'foot'+legIndex,ease((q-.45)/.34));
      } else weights=bindBody(x,y,frame,profile);
      const influences=Object.entries(weights).filter(([,weight])=>weight>0);
      const shade=leg?.boot && legIndex===(key.includes('Back') ? 0 : 1) ? .79 : 1;
      vertices.push({ x,y,influences, shade, dye:leg ? ease((q-.3)/.32) : !frame.legs && Math.abs(x)<42
        ? ease((y+32)/15)*(1-(weights.hand??0)) : 0 });
      if (col<nx && row<ny) {
        const a=start+row*(nx+1)+col,b=a+nx+1;
        indices.push(a,a+1,b,b,a+1,b+1);
      }
    }
  }
  if (frame.legs) {
    const back=key.includes('Back');
    for (const i of back ? [0,1] : [1,0]) {
      const source=strideSource(frame.legs,i,frontal);
      const leg=frame.legs[source], part=art.frames['leg'+source+':'+key.slice(7)];
      grid(part,leg.x,leg.y,3,leg.boot ? 9 : 6,i);
    }
  }
  const player=Boolean(frame.weaponAnchor), gridSize=player ? 20 : profile==='heavy' ? 16 : profile==='wolf' ? 13 : 10;
  grid(frame,-frame.w/2,-frame.pivotY,gridSize,gridSize);
  const count=vertices.length;
  const template={positions:new Float32Array(count*2),uvs:new Float32Array(uv),
    lightColors:new Float32Array(count*4).fill(1),darkColors:new Float32Array(count*3),indices:new Uint16Array(indices)};
  let dye;
  return (bones,boots=null,occlusion=null)=>{
    let p=0,c=0;
    for(const vertex of vertices) {
      const {x,y,influences}=vertex;
      let px=0,py=0;
      for(let i=0;i<influences.length;i++) {
        const pair=influences[i],bone=bones[pair[0]],weight=pair[1];
        px+=(bone.a*x-bone.b*y+bone.x)*weight;
        py+=(bone.b*x+bone.a*y+bone.y)*weight;
      }
      template.positions[p++]=px;
      template.positions[p++]=py;
      // Feather only the part covering the player's head and torso. Outside
      // this ellipse the weapon, legs and attack silhouette stay opaque.
      if (occlusion) {
        const x=(px-occlusion.x)/44, y=(py-occlusion.y)/77;
        template.lightColors[c+3]=1-occlusion.weight*.93*(1-ease((x*x+y*y-.31)/.86));
      } else template.lightColors[c+3]=1;
      if(boots!==dye && (vertex.dye || vertex.shade<1)) {
        const tint=boots?vertex.dye:0, jade=boots==='wind-boots';
        template.lightColors[c]=vertex.shade*(1-tint*(jade?.25:0));
        template.lightColors[c+1]=vertex.shade*(1-tint*(jade?0:.14));
        template.lightColors[c+2]=vertex.shade*(1-tint*(jade?.1:.35));
      }
      c+=4;
    }
    dye=boots;
    // The public factory snapshots the streams, allowing safe scratch reuse.
    return createSharedGeometry2D(template);
  };
}
