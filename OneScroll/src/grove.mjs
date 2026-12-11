import { Mesh3D,createCylinderGeometry3D,createGeometry3D,createGeometryBuilder3D,createLambertMaterial3D,createUnlitMaterial3D,createCustomShader3D,linearColor3D } from '@egret/engine/world3d';
import { seeded } from './world-look.mjs';

const limb = createCylinderGeometry3D({radiusTop:.32, radiusBottom:.56, height:1, radialSegments:7});
const branchInk = createLambertMaterial3D({vertexColors:true,side:'double'});
function bough(b,a,end,w,tint) {
  const [dx,dy,dz]=end.map((n,i)=>n-a[i]), length=Math.hypot(dx,dy,dz);
  const q=[dz,0,-dx,length+dy], len=Math.hypot(...q);
  if(len<.001) return;
  b.add(limb,{position:end.map((n,i)=>(n+a[i])*.5),scale:[w,length+w*.32,w],quaternion:q.map(v=>v/len),color:tint});
}
function leafCluster(geo,cx,cy,cz,width,depth,yaw,slant,tint) {
  const i=geo.positions.length/3, s=Math.sin(yaw), c=Math.cos(yaw);
  // Clumps sit across the branches at different inclinations. The silhouette
  // comes from the pigment cutout while every layer has its own depth.
  const inclination=Math.sin(cz*4.7+cx*2.15)*.225;
  for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const x=a*width*.5, y=b*depth*.5;
    geo.positions.push(cx+x*c+y*s*slant,cy+y*(1.-slant*.18)+x*inclination,cz-x*s-y*c*slant);
    geo.colors.push(...tint.map(t=>t*(b>0?1.17:.82)));
    geo.uvs.push((a*(inclination<0?-1:1)+1)/2,(b+1)/2);
  }
  geo.indices.push(i,i+1,i+2,i+2,i+1,i+3);
}

const leafWash = () => createCustomShader3D({key:'scroll-leaf',glslVertex:`
vec3 customVertex(vec3 p,vec3 local,vec3 n,vec2 uv,vec4 color) {
  float wind=uCustom[0].x;
  float flutter=sin(dot(p.xz,vec2(.86,.57))+wind*1.47)+.36*sin(p.z*2.+wind*2.65);
  return p+vec3(.052,.013,.025)*flutter*smoothstep(1.8,4.5,p.y);
}`,glsl:`
vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv){
  float fade=smoothstep(2.8,5.,length(uCameraPosition.xyz-p));
  if(fade<.5)discard;
  float light=smoothstep(1.76,5.5,p.y+sin(p.x*3.3+p.z)*.51);
  float tip=smoothstep(.58,.96,uv.y)*light;
  vec3 ink=c.rgb*mix(vec3(.52,.57,.64),vec3(1.21,1.13,.97),light);
  ink+=vec3(.073,.045,.009)*tip+vec3(.009,.012,.012);
  // The six courtyard trees turn from bronze on the inner boughs to
  // gamboge on the sunlit ends. Keep distant evergreens as a cool foil.
  if(uCustom[0].y>.5 && p.z> -14.3) {
    float leaf=dot(ink,vec3(.54,.39,.07));
    float yellow=smoothstep(.035,.44,leaf);
    ink=mix(ink,vec3(1.20,.658,.068)*leaf+vec3(.119,.115,.031)*yellow,.85);
    ink+=vec3(.106,.072,.011)*tip;
  }
  return vec4(ink,c.a);
}`});

// Willow switches share their attachment point with the knot in the opaque
// branch mesh. UV.x is the distance down a switch, not a texture coordinate.
function landingWillow(parent, twigs) {
  const dice=seeded(709);
  const positions=[], colors=[], indices=[], uvs=[];
  const finger=(point,u,phase,tint)=>{
    positions.push(...point);
    colors.push(...tint);
    uvs.push(u,phase);
  };
  const foot=[3.61,-.22,-9.23], lean=[3.47,.91,-9.12], elbow=[3.18,1.64,-8.96], fork=[3.46,2.54,-8.91];
  bough(twigs,foot,lean,.37,0x514133);
  bough(twigs,lean,elbow,.30,0x483b32);
  bough(twigs,elbow,fork,.23,0x645241);
  for(let i=0;i<10;i++){
    const a=i*2.40, dx=Math.cos(a)*1.23, dz=Math.sin(a)*.84;
    const high=i>4;
    const base=high ? fork : elbow;
    const knob=[base[0]+dx*.46,base[1]+.44+dice()*.45,base[2]+dz*.57];
    bough(twigs,base,knob,.15,0x4f4332);
    for(let j=-1;j<=1;j++){
      const point=[knob[0]+dx*.53+j*.19,knob[1]+.04+dice()*.38,knob[2]+dz*.44-j*.17];
      bough(twigs,knob,point,.072,0x605036);
      for(let s=0;s<3;s++) {
        const length=Math.min(point[1]-.15,.74+dice()*1.77), phase=dice()*6.28;
        const tint=linearColor3D([0x868440,0x676b3c,0xa0a254,0x606644,0xb59e52][(i+j+s+1)%5]);
        const px=(dice()-.5)*.50, pz=(dice()-.5)*.72;
        const at=k=>[point[0]+px*k+Math.sin(phase+4*k)*.08*k,point[1]-length*k+.145*Math.sin(3.14*k),point[2]+pz*k];
        for(let k=0;k<=9;k++) {
          const u=k/9, [x,y,z]=at(u), w=.013-.008*u;
          const off=positions.length/3;
          finger([x-w,y,z],u,phase,tint);
          finger([x+w,y,z],u,phase,tint);
          if(k) indices.push(off-2,off-1,off,off,off-1,off+1);
        }
        for(let k=0;k<15;k++) {
          const u=(k+dice())/15, [x,y,z]=at(u);
          const w=(.024+dice()*.053)*(k%2 ? 1 : -1), h=.079+dice()*.126;
          const off=positions.length/3;
          const tip=tint.map((v,b)=>v*(1.13+dice()*.61)+[.028,.017,.006][b]);
          finger([x,y,z],u,phase,tint);
          finger([x+w*1.16,y-h*.53,z+.031],u,phase,tip);
          finger([x+w*.20,y-h*.50,z-.018],u,phase,tint);
          finger([x+w*1.24,y-h,z+.023],u,phase,tip);
          indices.push(off,off+1,off+2,off+2,off+1,off+3);
        }
      }
    }
  }
  const material=createUnlitMaterial3D({vertexColors:true,side:'double'});
  material.shader=createCustomShader3D({key:'scroll-willow',glslVertex:`
    vec3 customVertex(vec3 p,vec3 local,vec3 n,vec2 uv,vec4 color) {
      float t=uCustom[0].x;
      float sway=.105*sin(1.13*t+p.z*.7)+.057*cos(2.2*t+uv.y+p.y);
      return p+uv.x*uv.x*vec3(sway,.012*sin(.93*t+uv.y),sway*.27);
    }`});
  const willow=parent.addChild(new Mesh3D(createGeometry3D({positions,colors,indices,uvs}),material));
  willow.name='Willow over the landing';
  willow.castShadow=false;
  return material.shader.uniforms;
}

export function grove(parent, texture, seed, specs) {
  const rand=seeded(seed);
  const twigs=createGeometryBuilder3D();
  const willow=parent.name==='river' ? landingWillow(parent,twigs) : null;
  const leaves={positions:[],colors:[],uvs:[],indices:[]};
  const flecks={positions:[],colors:[],indices:[]};
  for(const [x,z,h,hue,baseY=0] of specs) {
    const lean=(rand()-.5)*h*.34, at=(r,d,w)=>[x+r*h,baseY+d*h,z+w*h];
    const root=at(0,0,0), crook=at(-lean/h*.3,.34,.01), knot=at(lean/h,.62,-.015);
    bough(twigs,root,crook,h*.084,0x57433a);
    bough(twigs,crook,knot,h*.054,0x4c3c35);
    for(let b=0;b<10;b++) {
      const a=b*2.39+rand()*.51, r=.16+rand()*.28, hi=.61+b*.045;
      const px=Math.sin(a)*r, pz=Math.cos(a)*r;
      const fork=at(px*.63+lean/h,hi-.13,pz*.56);
      bough(twigs,b<3?crook:knot,fork,h*(.021+rand()*.018),0x483831);
      for(let j=-1;j<=1;j++){
        const tip=at(px+lean/h+j*.054,hi+rand()*.085,pz+j*.073);
        bough(twigs,fork,tip,h*.014,0x5c4536);
        const shade=(.43+.63*rand())*(.63+hi*.36);
        const tint=hue===1?[.24*shade,.65*shade,.94*shade]:hue===2?[.87*shade,.32*shade,.37*shade]:[shade,1.05*shade,.84*shade];
        leafCluster(leaves,...tip,h*(.26+rand()*.26),h*(.175+rand()*.186),(j*.52+rand()*.76-.38),.045+rand()*.46,tint);
      }
    }
    for(let i=0;i<72;i++){
      const angle=rand()*6.28, radius=h*(.16+rand()*.82),xx=x+Math.sin(angle)*radius,zz=z+Math.cos(angle)*radius;
      const v=flecks.positions.length/3, size=.018+rand()*.057;
      const col=linearColor3D([0xbc5025,0xce822c,0xf5b850,0xe58a31,0x944526][i%5]);
      const floor=parent.name==='river' && zz<1.4 && zz>-8.93?-.331:.03;
      for(let q=0;q<5;q++){
        const a=q*1.2566+angle;
        flecks.positions.push(xx+Math.cos(a)*size, floor+rand()*.008,zz+Math.sin(a)*size*.78);
        flecks.colors.push(...col);
      }
      flecks.indices.push(v,v+2,v+1,v,v+3,v+2,v,v+4,v+3);
    }
  }
  const bark=parent.addChild(new Mesh3D(twigs.build(),branchInk));
  bark.name='Twisting camphor and maple branches';
  const canopyShader=leafWash();
  canopyShader.uniforms[1]=Number(parent.name==='temple');
  if(texture) {
    const foliage=createUnlitMaterial3D({map:texture,vertexColors:true,side:'double',alphaMode:'mask',alphaCutoff:.50});
    foliage.shader=canopyShader;
    const crown=parent.addChild(new Mesh3D(createGeometry3D(leaves),foliage));
    crown.name='Sunlit sprays of leaves';
  }
  const scatter=parent.addChild(new Mesh3D(createGeometry3D(flecks),branchInk));
  scatter.name='Rain-scattered leaves';
  scatter.castShadow=false;

  // The tiny folded leaves are a single mesh. Each seed stores a different
  // release time so the trees never shed in unison.
  const seeds={positions:[],indices:[],colors:[],uvs:[]};
  for(const [x,z,h] of specs) for(let j=0;j<4;j++) {
    const phase=rand(), rate=.09+rand()*.09;
    const cx=x+(rand()-.5)*h*.68, cz=z+(rand()-.5)*h*.42, cy=h*(.68+rand()*.26);
    const tint=linearColor3D([0xdf6b28,0xd54821,0xfbb545,0xffd179][j]);
    const base=seeds.positions.length/3;
    for (const [u,v] of [[-.071,0],[0,-.034],[.081,.005],[-.022,.044],[0,0]]) {
      seeds.positions.push(cx+u,cy+(u===0&&v===0?.026:0),cz+v);
      seeds.uvs.push(phase,rate);
      seeds.colors.push(...tint);
    }
    for(let i=0;i<4;i++) seeds.indices.push(base+i,base+4,base+(i+1)%4);
  }
  const drift=createUnlitMaterial3D({vertexColors:true,side:'double'});
  drift.shader=createCustomShader3D({key:'scroll-fall',glslVertex:`
    vec3 customVertex(vec3 p,vec3 local,vec3 n,vec2 uv,vec4 color) {
      float age=fract(uCustom[0].x*uv.y+uv.x), phase=uv.x*49.+age*11.;
      p.x+=.64*sin(phase)+age*1.98;
      p.z+=.64*cos(phase*.57);
      p.y=p.y*(1.-age)+sin(phase+p.x*7.)*.052+cos(phase*.54)*.05;
      return p;
    }`});
  const falling=parent.addChild(new Mesh3D(createGeometry3D(seeds),drift));
  falling.name='Leaves on the breeze';
  falling.castShadow=false;
  return time=>{
    if(willow) willow[0]=time;
    canopyShader.uniforms[0]=time;
    drift.shader.uniforms[0]=time;
  };
}
