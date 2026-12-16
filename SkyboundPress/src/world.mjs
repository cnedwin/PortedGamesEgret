// Scenery has no physics. The near islands sit beyond the traversal corridor,
// the sky follows the eye, and each fixed landmark wraps only behind the eye.
import {
  Object3D, Mesh3D, createCustomShader3D, createStandardMaterial3D, createUnlitMaterial3D,
  createAmbientLight3D, createDirectionalLight3D, createHemisphereLight3D,
  createGradientCubeTexture3D, disposeSubtree3D
} from '@egret/engine/world3d';
import { rgb, signs, randomSource, clamp } from './world/mesh.mjs';
import { island, dial } from './world/workshop.mjs';
import { pearCourt, portal, lampStand } from './world/courts.mjs';
import { patina } from './world/patina.mjs';
import { mistBanks } from './world/banks.mjs';
import { vault, weather } from './world/air.mjs';
import { kite, flock, lanterns, cascade, wind } from './world/drift.mjs';

const span=192;
const wrapped=(z,player)=>z+Math.floor((player+31-z)/span)*span;

// An island's bounding sphere can be much wider than the sun's whole tile.
// Project its local box onto each axis of the orthographic light before
// batching. Keep clearance for flapping wings, pennants and filtered edges.
function insideSun(mesh,light,axis,limit) {
  const a=light[axis],b=light[axis+1],c=light[axis+2];
  const w=mesh.matrixWorld, box=mesh.geometry.boundingBox;
  let lo=a*(w[12]-light[12])+b*(w[13]-light[13])+c*(w[14]-light[14]);
  let hi=lo;
  for(let i=0;i<3;i++) {
    const j=i*4, k=a*w[j]+b*w[j+1]+c*w[j+2];
    const x=k*box[i],y=k*box[i+3];
    lo+=Math.min(x,y);
    hi+=Math.max(x,y);
  }
  return lo<=limit && hi>=-limit;
}

// Support of the oriented box on the XY plane, along (a,b).
function projectionMax(mesh,a,b) {
  const w=mesh.matrixWorld,box=mesh.geometry.boundingBox;
  let high=a*w[12]+b*w[13];
  for(let i=0;i<3;i++) {
    const k=a*w[i*4]+b*w[i*4+1];
    high+=Math.max(k*box[i],k*box[i+3]);
  }
  return high;
}

export function createWorld(scene,renderer,{chapter=0,reduced=false,touchAA=false}={}) {
  const root=new Object3D(), ch=chapter, night=ch===1, sky=weather[ch];
  root.name='Skybound Press · '+['开版','灯河','铜漏'][ch];
  scene.addChild(root);
  const original={background:scene.background,environment:scene.environment,environmentIntensity:scene.environmentIntensity,fog:scene.fog};
  // Work in linear colour until the filmic composite. Protect the next two
  // landing faces inside the focal slab, even at the fastest forward pace.
  const post=renderer?.postProcess;
  const priorPost=post ? {...post} : null;
  if(post) Object.assign(post,{
    enabled:true,msaa:!touchAA,fxaa:touchAA,bloom:true,bloomThreshold:1.25,bloomIntensity:.135,bloomLevels:4,
    dof:true,dofFocus:11,dofRange:13,dofRadius:2.65,ssao:false,
    contrast:1.032,saturation:1.045,vignette:.29,brightness:.95
  });
  const env=night ? createGradientCubeTexture3D([68,85,173],[248,170,116],[86,68,95],32)
    :createGradientCubeTexture3D([84,162,204],[250,227,191],[105,146,150],32);
  scene.background=rgb(sky.haze);
  scene.environment=env;
  scene.environmentIntensity=night?.32:.235;
  scene.fog={kind:'linear',color:rgb(sky.mist),near:15,far:166};
  root.addChild(createAmbientLight3D({intensity:.065}));
  root.addChild(createHemisphereLight3D({color:night?0x9fa8ff:0xaddffb,groundColor:night?0xd8856b:0xc88e72,intensity:night?.67:.51}));
  const key=createDirectionalLight3D({color:night?0xc7d6ff:ch?0xfbe4c6:0xffd8a3,intensity:night?1.78:2.59,castShadow:true});
  Object.assign(key.shadow,{extent:15,near:.5,far:89,cascades:1,mapSize:1536,normalBias:.018,bias:.0005,radius:1.35});
  root.addChild(key);
  const fill=createDirectionalLight3D({color:night?0xffb175:0x94dcff,intensity:night?1.16:.49});
  root.addChild(fill);
  fill.setPosition(11,6,11).lookAt(0,0,0);
  const skyFrame=vault(root,ch), mistFrame=mistBanks(root,ch);
  const lit=createStandardMaterial3D({vertexColors:true,side:'double',roughness:.72,metallic:.08});
  lit.shader=patina(rgb(sky.mist));
  const paper=night?createUnlitMaterial3D({vertexColors:true,side:'double'}):null;
  const glide=wind(false), flap=wind(true);
  const roll=randomSource(104729+ch);
  const models=[island(ch,0),island(ch,1),island(ch,2),island(ch,3,false)];
  const distant=[island(ch,0,false),island(ch,1,false),island(ch,2,false)];
  const wheel=night?null:dial(ch),fall=cascade(ch);
  const blocks=[],actors=[],casters=[];
  // Prime the existing depth buffer before the expensive wood and stone
  // shaders. Identical vertices (including moving pennants), one shared
  // material, no depth texture or readback. Offset away from the camera so
  // the original opaque surface always wins the colour pass.
  const pre=touchAA?createUnlitMaterial3D({side:'double',fog:false}):null;
  if(pre) {
    pre.polygonOffset=[0,1];
    pre.shader=createCustomShader3D({key:'press-depth',glslVertex:lit.shader.glslVertex});
  }
  const add=(parent,geometry,material,name)=>{
    const mesh=new Mesh3D(geometry,material);
    mesh.name=name;
    mesh.receiveShadow=false;
    if(pre&&material===lit){
      const mask=new Mesh3D(geometry,pre);
      mask.castShadow=mask.receiveShadow=false;
      mask.name='Opaque depth';
      mask.renderOrder=-1;
      mesh.addChild(mask);
    }
    casters.push(mesh);
    parent.addChild(mesh);
    return mesh;
  };
  const orchard=[pearCourt(ch,0),pearCourt(ch,1)];
  const beacon=lampStand(ch);
  const gardens=[], arches=[];
  function court(mesh,x,y,z,name) {
    const node=add(root,mesh,lit,name);
    if(x<0) node.setRotation(0,-.21,0);
    else node.setRotation(0,.12,0);
    gardens.push({node,x,y,z,beacon:mesh===beacon});
  }
  // The three gardens occupy different intervals from the mill loop, so
  // each visit frames the workshops with a different season and foreground.
  const gardenSpan=253;
  for(const [side,z,season] of [[1,-15,0],[-1,-49,1],[1,-63,0],[-1,-113,0],[1,-147,1],[-1,-181,1],[1,-210,0],[-1,-229,0]]) {
    court(orchard[season],side*14.18,-4.66,z,season?'Copper pear':'White pear');
  }
  for(const [side,z] of [[-1,-13],[1,-26],[-1,-57],[1,-82],[1,-119],[-1,-135],[1,-167],[-1,-194],[1,-230]]) {
    court(beacon,side*10.7,-1.08,z,'Lamp & pennant');
  }
  const arch=portal(ch,0), longHall=portal(ch,1), academy=portal(ch,2);
  // Two copies are sufficient to cover consecutive checkpoints at the
  // longest view distance. All pieces remain attached for disposal.
  const entrance=[add(root,arch,lit,'Guild gate'),add(root,arch,lit,'Guild gate')];
  const gallery=add(root,longHall,lit,'Drying room');
  const school=add(root,academy,lit,'Academy');
  const gates=[...entrance,gallery,school];
  let activeCourse;
  const place=(index,x,y,z,turn,size)=>{
    const host=new Object3D();
    host.setScale(size).setRotation(0,turn,0);
    host.name='Suspended workshop';
    root.addChild(host);
    const near=add(host,models[index],lit,['Water mill','Printing hall','Bindery','Distant rooftops'][index]);
    const far=index<3?add(host,distant[index],lit,'Far eaves'):null;
    let disk;
    if(index===0 && wheel) {
      disk=add(host,wheel,lit,ch?'Celestial dial':'Pearwood wheel');
      disk.setPosition(0,ch?6.15:2.76,ch?0:4.68);
      if(ch) add(host,wheel,lit,'Armillary meridian').setPosition(0,6.15,0).setRotation(.32,1.35,0);
    }
    if((index===0 && !night) || index===1) add(host,fall.geometry,fall.material,'Runoff').setPosition(index?0:-2.8,.28,.55);
    blocks.push({host,x,y,z,disk,near,far,boat:night && index!==1,turn});
  };
  place(0,-18.8,-4.15,-22.6,.26,1.24);
  place(1,22.4,-6.2,-40,-.38,1.22);
  place(2,16,-15,-9,-.42,.96);
  place(2,-32,-6.6,-64,.65,1.32);
  place(0,19.4,-4.1,-81,-.58,1.06);
  place(1,-23.3,-9,-103,.47,1.62);
  place(2,20,-3.6,-126,.3,1.36);
  place(0,-18.3,-5,-145,.21,1.13);
  place(1,28,-8,-162,-.2,1.48);
  for(const s of signs) {
    for(let i=0;i<5;i++) place(3,s*(40+roll()*27),-19+roll()*14,-i*38-roll()*19,s*roll(),1.25+1.22*roll());
    for(let i=0;i<3;i++) place(3,s*(9+roll()*9),-17-roll()*5,-i*64-roll()*39,s*roll(),.8+roll()*.43);
  }
  const swallow=kite(ch), birds=flock(), lamp=night?lanterns():null;
  for(let i=0;i<5;i++) {
    const x=i%2===0?-6.3:10.4;
    const bird=add(root,swallow,glide,'Paper swift');
    actors.push({bird,x,y:3.27+roll()*1.6,z:-30-i*38,p:i*1.83});
  }
  for(let i=0;i<4;i++) {
    const bird=add(root,birds,flap,'Migrating egrets');
    const x=(i%2?-6:-25)+roll()*6;
    actors.push({bird,x,y:7.38+roll()*1.9,z:-60-i*47,p:i*.95,flock:true});
  }
  if(lamp) for(let i=0;i<52;i++) {
    const bird=add(root,lamp,paper,'Sky lantern');
    actors.push({bird,x:(i%2?1:-1)*(10+roll()*22),y:-10+24*roll(),z:-roll()*span,p:roll()*6,lamp:true});
  }
  let active=true, clock=0;
  function update(dt,{time,x=0,y=0,z=0,course,cover=0,replay}={}) {
    if(!active) return;
    clock=time??clock+dt;
    const t=reduced?0:clock;
    skyFrame(x,y,z,t,cover);
    mistFrame(z,t);
    key.setPosition(x-19,y+19,z-16).lookAt(x,y,z-5);
    fill.setPosition(x+11,y+6,z+11).lookAt(x,y,z);
    fall.material.shader.uniforms[0]=t;
    lit.shader.uniforms[3]=t;
    if(pre)pre.shader.uniforms[3]=t;
    glide.shader.uniforms[0]=t;
    if(course!==activeCourse) {
      activeCourse=course;
      arches.length=0;
      if(course) {
        const stops=course.tiles.filter(tile=>tile.kind==='checkpoint');
        const middle=Math.floor(stops.length/2);
        for(let j=0;j<stops.length;j++) arches.push({seal:stops[j],room:j===middle});
        const seal=course.tiles.find(tile=>tile.kind==='finish');
        if(seal) arches.push({seal,end:true});
      }
    }
    for(const gate of gates) gate.visible=false;
    let portalIndex=0, shelter=0;
    for(const {seal,room,end} of arches) {
      const delta=z-seal.z;
      if(room || end) shelter=Math.max(shelter,clamp(((room?21:15)-Math.abs(delta))/8));
      if(delta<(room||end?-35:-16) || delta>(room||end?128:105)) continue;
      const gate=end ? school : room ? gallery : entrance[portalIndex++];
      if(gate) {
        gate.visible=true;
        gate.setPosition(0,seal.y,seal.z);
      }
    }
    // Borrow the warm light of the shutters as the runner enters the gallery.
    shelter=shelter*shelter*(3-2*shelter);
    key.intensity=(night?1.78:2.59)*(1-.41*shelter);
    fill.intensity=(night?1.16:.49)+shelter*.62;
    const blue=rgb(night?0xffb175:0x94dcff), amber=rgb(0xffbb70);
    for(let k=0;k<3;k++) fill.color[k]=blue[k]+(amber[k]-blue[k])*shelter;
    for(const garden of gardens) {
      const at=garden.z+gardenSpan*Math.floor((z+22-garden.z)/gardenSpan);
      garden.node.visible=at<z+11 && at>z-76;
      if(!garden.node.visible) continue;
      // Test absolute slots, so passing a gate never moves a nearby tree.
      let inset=0;
      for(const {seal,room,end} of arches) if(Math.abs(seal.z-at)<(room?23:end?25:6)) inset=5.4;
      if(inset && garden.beacon) {garden.node.visible=false;continue;}
      const sink=clamp((z-at-47)/29);
      garden.node.setPosition(garden.x+Math.sign(garden.x)*inset,garden.y-22*sink*sink,at);
    }
    flap.shader.uniforms[0]=t;
    for(const slot of blocks) {
      const at=wrapped(slot.z,z);
      slot.host.visible=at<z+16 && at>z-122;
      if(!slot.host.visible) continue;
      // Long-distance models keep the wall proportions and curved ridges.
      // Two visible flags also let Egret release every LOD on disposal.
      const range=Math.hypot(slot.x-x,at-z);
      if(slot.far) {
        slot.near.visible=range<63;
        slot.far.visible=!slot.near.visible;
      }
      const lift=slot.boat ? .71*Math.sin(slot.z+t*.68) : 0;
      // Beyond the paper mills, the cloud bank hides the foot of each island
      // before the fog reaches full opacity. Preserve colour in the far eaves.
      const bank=clamp((range-72)/49);
      slot.host.setPosition(slot.x,slot.y+lift-43*bank*bank,at);
      if(slot.boat) slot.host.setRotation(0,slot.turn,lift*.053);
      if(slot.disk) slot.disk.setRotation(ch?.24:0,ch?.2:0,t*(ch?.14:-.23));
    }
    for(const actor of actors) {
      const {bird,p,lamp,flock}=actor;
      const at=wrapped(actor.z,z), a=t*.67+p;
      bird.visible=at<z+(lamp?12:flock?-18:-4) && at>z-134;
      if(flock && bird.visible) bird.setScale(clamp((z-at-18)/16));
      if(!bird.visible) continue;
      const dx=flock?Math.sin(.17*t+p)*8:Math.sin(a*.78)*1.35;
      // The string tightens and raises an approaching kite clear of the
      // high branch. It never crosses between the eye and a landing.
      const rise=lamp || flock ? 0 : clamp((26+at-z)/17);
      bird.setPosition(actor.x+dx,actor.y+Math.sin(a)*(lamp?2.4:.54)+rise*rise*8,at);
      bird.setRotation(.16*Math.cos(a),flock?.18*Math.cos(a):.24*Math.sin(a),lamp?.14*Math.sin(a):.22*Math.sin(a*1.12)-.16);
    }
    // Only trim shadow submissions. Leave colour visibility, receivers,
    // and the original shadow resolution untouched, including on rewinds.
    root.updateWorldMatrices();
    const limit=key.shadow.extent+1.5;
    // With light travelling along (19,-19,11), x increases, y decreases,
    // and x+y stays fixed. The press (including its tilted and sinking
    // platforms) fits inside x <= 10, y >= -6, x+y >= -13. Also enclose
    // both foxes, including a falling player or a replay on the other path.
    const gx=replay?.[0]??x,gy=replay?.[1]??y;
    const right=Math.max(10,x+3,gx+3),floor=Math.min(-6,y-3,gy-3);
    const diagonal=Math.min(-13,x+y-5,gx+gy-5);
    for(const mesh of casters) {
      if(!mesh.visible || !mesh.parent.visible) continue;
      mesh.castShadow=insideSun(mesh,key.matrixWorld,0,limit) &&
        insideSun(mesh,key.matrixWorld,4,limit) &&
        projectionMax(mesh,-1,0)>=-right && projectionMax(mesh,0,1)>=floor &&
        projectionMax(mesh,1,1)>=diagonal;
    }
  }
  update(0);
  return {root,update,dispose(){
    if(!active) return;
    active=false;
    if(scene.environment===env) {
      Object.assign(scene,original);
      if(post) Object.assign(post,priorPost);
    }
    disposeSubtree3D(root);
    env.dispose();
  }};
}
