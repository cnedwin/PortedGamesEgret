// Approximate reflections of the actual pond furniture with a projected
// colour field. No second camera, scene copy, environment pass or readback.
import { Mesh3D, createGeometry3D, createStandardMaterial3D } from '@egret/engine/world3d';
import { mix,rgb,shade } from './shapes.mjs';
import { waterMaps } from './seat-natural.mjs';
const clamp=t=>Math.min(1,Math.max(0,t));
const sail=rgb(0xb4643a), rail=rgb(0xb05231), light=rgb(0xfbc579);
export function poolSurface(node,{x,z,rx,rz},id){
  const port=x>0,cold=id==='kunlun',warm=id==='mingjiao';
  const positions=[], indices=[], normals=[], colors=[],uvs=[];
  const sides=56,bands=13;
  const deep=cold?0x285e80:warm?0x383b39:0x124555;
  const edge=cold?0xb8d4e5:warm?0xb07b56:0x83b59d;
  for(let b=0;b<=bands;b++){
    const r=b/bands,base=positions.length/3;
    for(let i=0;i<sides;i++){
      const a=Math.PI*2*i/sides;
      const radius=r*(1+.034*Math.sin(a*6)+.048*Math.sin(a*3));
      const dx=Math.cos(a)*rx*radius,dz=Math.sin(a)*rz*radius;
      positions.push(x+dx,.068,z+dz);
      normals.push(.027*Math.cos(dx*.8),1,.024*Math.sin(dz*1.7));
      uvs.push(dx*.136+dz*.04,dz*.185+dx*.024);
      const shadeUnder=port ? clamp((5.1-Math.abs(dx))*.98)*clamp(2.8-Math.abs(dz-.7)) : Math.exp(-((dx-3.4)**2)*.74);
      const tone=mix(deep,edge,Math.pow(r,2.7));
      const rim=clamp((r-.89)*9);
      colors.push(...rgb(shade(tone,(1-.49*shadeUnder+.09*Math.sin(dx+dz))*(1-.37*rim))));
      if(base){
        const p=base+i,q=base+(i+1)%sides;
        if(b!==1)indices.push(p-sides,q-sides,q);
        indices.push(p-sides,q,p);
      }
    }
  }
  const {map,normalMap}=waterMaps();
  const mesh=new Mesh3D(createGeometry3D({positions,normals,uvs,colors,indices}),createStandardMaterial3D({
    map,normalMap,normalScale:cold ? .27:.66,vertexColors:true,roughness:cold ? .17:.29,
    metallic:.07,opacity:.88,alphaMode:'blend',depthWrite:false
  }));
  mesh.castShadow=mesh.pickable=false;
  mesh.receiveShadow=true;
  node.addChild(mesh);
  const colour=mesh.geometry.getAttribute('color');
  colour.dynamic=true;
  const original=colour.data.slice(),out=colour.data,xyz=mesh.geometry.getAttribute('position').data;
  let last=-1,previousX,previousY,previousZ,previousHour;
  return (time,hour,orbit)=>{
    map.offset[0]=time*.024%1;
    map.offset[1]=time*.063%1;
    const eye=orbit?.position;
    if(!eye)return;
    // Outside a close shot, retain the UV ripples but skip all CPU work.
    const dist2=(x-eye[0])**2+(z-eye[2])**2+eye[1]**2;
    if(dist2>35**2){
      if(last!==-1){out.set(original);colour.touch();last=-1;}
      return;
    }
    const frame=Math.floor(time*15);
    if(frame===last&&Math.abs(eye[0]-previousX)+Math.abs(eye[1]-previousY)+Math.abs(eye[2]-previousZ)<.32&&Math.abs(hour-previousHour)<.25)return;
    last=frame;
    [previousX,previousY,previousZ]=eye;
    previousHour=hour;
    const dark=clamp((Math.abs(hour-12.4)-4.9)/2);
    const slope=1/Math.max(eye[1]-.068,.5);
    for(let i=0;i<xyz.length;i+=3){
      const px=xyz[i]-x,pz=xyz[i+2]-z;
      const dx=(xyz[i]-eye[0])*slope,dz=(xyz[i+2]-eye[2])*slope;
      const jitter=.12*Math.sin(pz*11+px*2+time*4.4);
      let tint=rail,weight=0;
      if(port){
        // Ray to the red sail and mast. Fade when seen edge-on.
        const t=(-.32-pz)/(dz||.001);
        const spread=Math.abs(px+t*dx+.67+jitter);
        if(t>0&&t<6.43){
          tint=sail;
          weight=.46*clamp((6.43-t)*2)*clamp((t-2.48)*1.6)*clamp((2-.11*t-spread)*2);
        }
        const u=Math.abs(px+dx*1.29)-3.97,v=pz+dz*1.29-4.26;
        const torch=dark*clamp(1-2.1*u*u-3.3*v*v);
        if(torch>weight){weight=torch;tint=light;}
      }else{
        // The bridge arch is higher in the centre, with scarlet rails.
        const arch=.96-.054*pz*pz;
        const u=px+arch*dx-3.4+jitter;
        weight=.47*clamp(1.58-Math.abs(u)*1.37)*clamp(3.95-Math.abs(pz+arch*dz));
      }
      for(let k=0;k<3;k++)out[i+k]=original[i+k]+(tint[k]-original[i+k])*weight;
    }
    colour.touch();
  };
}
