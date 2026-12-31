import {
  Object3D, createAmbientLight3D, createHemisphereLight3D, createDirectionalLight3D,
  createPointLight3D, disposeSubtree3D, createPlaneGeometry3D, Attribute3D, Mesh3D, waterPreset3D
} from '@egret/engine/world3d';
import {ROOMS} from './sim/level.mjs';
import {levelMilestone} from './sim/progression.mjs';
import {createPrison,createPalace,createMarsh,createNight} from './land/northern.mjs';
import {createGorge,createCity,createFalls} from './land/southern.mjs';
import {createMirror} from './land/mirror.mjs';
import {createCavern} from './land/cavern.mjs';
import {skyline} from './land/skyline.mjs';
import {moonlight} from './land/moonlight.mjs';
import {surfaceResponse} from './land/surface-response.mjs';
import {Batch} from './land/batch.mjs';
import {createWeatherMaterials} from './land/weather.mjs';
import {island, horizon, makeBarrier} from './land/islands.mjs';

const thunder=[.19,.65,1],sunlight=[1,.71,.24];
const jobLights=[sunlight,thunder,[1,.33,.08],[.15,1,.62],[.62,.29,1],[1,.067,.091],[.43,1,.96]];
const rankLights={10:thunder,15:sunlight,35:jobLights[4],45:[1,.92,.71],60:sunlight};
const worlds=[null,createLiubo,createCavern,createMirror,createGorge,createCity,createFalls,
  createPrison,createPalace,createMarsh,createNight];
export function createEnvironment(scene,options={}){
  // The title always frames the coast, even after a save in a later chapter.
  // Clear the previous lighting rig and all shared per-chapter batches before
  // mounting the next one, so light counts and GPU allocations stay bounded.
  const horizon=skyline(scene,{load:options.sky,reduced:options.reduced});
  let build=createLiubo,world=build(scene,options),closed=false;
  return {
    update(s,dt,target){
      if(closed)return;
      const next=target.title?createLiubo:worlds[s.chapter]??createLiubo;
      if(build!==next){
        world.dispose();
        build=next;
        world=build(scene,options);
      }
      world.update(s,dt,target);
      horizon.update(s,dt,target);
    },
    emit(e){if(!closed)world.emit(e)},
    get sky(){return horizon},
    info(){return world.info()},
    dispose(){if(!closed){closed=true;horizon.dispose();world.dispose()}}
  };
}

// Concentrate samples on the 144 m bathymetry chart. Only the last ring
// extends to the horizon. The same material also shades the narrow wash
// strips on islands and causeways, with no extra reflection pass.
const coast=waterPreset3D('coast');
function eastSea(root,material,low){
  const steps=Math.ceil(144/(coast.wavelength*(low?.62:.31)))+2;
  const g=createPlaneGeometry3D({width:144,height:144,widthSegments:steps,heightSegments:steps});
  const pos=g.getAttribute('position'),p=pos.data,n=g.getAttribute('normal').data,uv=g.getAttribute('uv').data;
  for(let i=0,j=0;i<p.length;i+=3,j+=2){
    const x=Math.abs(p[i])===72?Math.sign(p[i])*150:p[i]*steps/(steps-2);
    const z=Math.abs(p[i+1])===72?-Math.sign(p[i+1])*130:8-p[i+1]*steps/(steps-2);
    p[i]=x;p[i+1]=-.68;p[i+2]=z;
    n[i+1]=1;n[i+2]=0;
    uv[j]=(x+72)/144;uv[j+1]=(z+64)/144;
  }
  pos.touch();
  g.setAttribute('color',new Attribute3D(new Float32Array(p.length).fill(1),3));
  const mesh=root.addChild(new Mesh3D(g,material));
  mesh.name='East Sea';mesh.renderOrder=9;mesh.pickable=false;
}

function createLiubo(scene,{low=false,reduced=false}={}){
  const root=scene.addChild(new Object3D());
  root.name='Liubo';
  const materials=createWeatherMaterials(), lights=[], fires=[], parts=Array(ROOMS.length), roofs=[], wheels=[];
  const surfaces=Object.values(materials);
  const wave=surfaceResponse(low,reduced);
  const blue=[.013,.042,.079];
  const fog={kind:'linear',near:26,far:62,color:blue};
  const original={background:scene.background,fog:scene.fog};
  scene.background=blue;
  scene.fog=fog;
  const skyfill=root.addChild(createHemisphereLight3D({color:0xb5ddff,groundColor:0x796879,intensity:.47}));
  root.addChild(createAmbientLight3D({color:0xc8def5,intensity:.082}));
  const key=root.addChild(createDirectionalLight3D({color:0xb7ebff,intensity:1.08,castShadow:!low}));
  Object.assign(key.shadow,{mapSize:1280,extent:21,near:1,far:92,radius:1.49,bias:.00044,normalBias:.025});
  const bounce=root.addChild(createDirectionalLight3D({color:0xffbc87,intensity:.37}));
  bounce.setPosition(-10,4,6);
  bounce.lookAt(0,0,0);
  for(let i=0;i<(low?1:3);i++) lights.push(root.addChild(createPointLight3D({color:0xff8a35,range:5.6,intensity:2.7})));

  const skyline=root.addChild(new Object3D());
  horizon(skyline,materials,low);
  const sky=new Batch();
  sky.block(0xffffff,0,0,0,170,170,170);
  const vault=sky.mesh(root,materials.sky,'Night sky');
  vault.setPosition(3,3,63);
  vault.renderOrder=10;
  eastSea(root,materials.sea,low);

  // All room and collision data already exists in the simulation. Construct
  // only the title shore synchronously. A loaded save can be anywhere on the
  // map, so prefetch by distance from the actual hero, even under a menu.
  let built=0, visible=1, frame=0, moonPass;
  function build(i){
    const node=root.addChild(new Object3D());
    node.name=ROOMS[i].id;
    const start=fires.length;
    const fx=new Batch();
    island(node,materials,i,fires,low,roofs,wheels,fx);
    for(let j=start;j<fires.length;j++){
      const {x,y,z,size}=fires[j], h=size*1.39;
      fx.face(0xffffff,[[x-h,y-h,z+.72*h],[x+h,y-h,z+.72*h],[x+h,y+h,z-.72*h],[x-h,y+h,z-.72*h]]);
    }
    fx.mesh(node,materials.flame,'Cinders');
    if(node.name==='kui')moonPass=node.getObjectByName('Moon pass');
    parts[i]=node;
    built++;
    return node;
  }
  build(0);
  const air=moonlight(root,ROOMS,low);
  function prepare(s,x,z,title,dt,seesBox){
    frame++;
    visible=0;
    const before=built;
    let nearest=-1,best=Infinity;
    const focus=s.player??ROOMS[0];
    const slopeX=(key.position[0]-x)/key.position[1],slopeZ=(z-key.position[2])/key.position[1];
    for(let i=0;i<ROOMS.length;i++){
      const room=ROOMS[i];
      const show=title ? i===0 : Math.abs(x-room.x)<35+room.r && Math.abs(z-room.z)<24+room.r;
      if(show){
        // No pop-in after fast travel, immediate start or resume. Each
        // receiving island also owns its incoming causeways.
        const node=parts[i]??build(i);
        node.visible=true;
        // Static meshes are already in world coordinates. Include the
        // shadow volume cast onto the sea. The wheel rotates in local space.
        for(const mesh of node.children){
          const cast=!low&&mesh.castShadow;
          mesh.visible=title||!seesBox||wheels.includes(mesh)||
            seesBox(mesh.geometry.boundingBox,cast?slopeX:0,cast?slopeZ:0);
        }
        visible++;
      }else if(parts[i]){
        parts[i].visible=false;
      }else{
        // Keep the title warm only for an immediate resume. In play, an
        // extra eight metres outside the visibility window covers a dash.
        // Never delay the synchronous visible branch above for a teleport.
        const dx=focus.x-room.x,dz=focus.z-room.z,margin=title?0:8;
        if(Math.abs(dx)>=35+room.r+margin||Math.abs(dz)>=24+room.r+margin)continue;
        const d=dx*dx+dz*dz;
        if(d<best){best=d;nearest=i;}
      }
    }
    // The first render never waits for a hidden island. Build at most one
    // extra island per later update. No timer survives pause or disposal.
    if(frame>1 && built===before && nearest>=0 &&
      !(title&&s.chapter>1) && (title||!s.trial&&!s.phase&&dt>0) &&
      (!low||best<54*54) && (title||dt<.034||frame%4===0))
      build(nearest).visible=false;
  }
  const barrier=makeBarrier(root,materials,0,-11.5,3.18);
  const retreat=makeBarrier(root,materials,0,6,4.13,false,1.85);
  const flank=makeBarrier(root,materials,9,-.2,3.18,true,1.85);
  const arena=makeBarrier(root,materials,0,-24.5,3.5,false,1.85);
  let timer=0,closed=false,sun=0,flood=0,storm=0,turn=0,danger=0;
  const fireAges=[0,0,0], near=[null,null,null];
  // Retask one existing point light for the strongest nearby discharge.
  // Never add lights (or a new shader permutation) during combat.
  const strike={x:0,z:0,power:0,color:thunder,decay:3.83,follow:false};
  function emit(e){
    if(closed)return;
    wave.emit(e);
    const rank=e.type==='levelup'?levelMilestone(e):0;
    const ultimate=e.type==='ultimate',promotion=e.type==='promotion';
    if(reduced&&(rank||promotion||ultimate))return;
    const power=ultimate?1.49:promotion?1.27:rank?1.13:e.type==='skill' ? (e.echo ? .57 : 1) : e.type==='interrupt' ? .93 :
      e.type==='thunder' ? .78 : e.type==='perfect' ? .58 :
      e.type==='impact'&&(e.riposte||e.combo===3) ? .41 : 0;
    if(power<=strike.power || !Number.isFinite(e.x)||!Number.isFinite(e.z))return;
    strike.x=e.x;
    strike.z=e.z;
    strike.power=power;
    strike.color=(ultimate||promotion?jobLights[e.job]:rankLights[rank])??thunder;
    strike.decay=ultimate?2.19:rank||promotion?1.91:3.83;
    strike.follow=!!rank||promotion||ultimate&&(e.job===4||e.job===6);
  }
  function update(s,dt,target){
    if(closed)return;
    timer+=dt;
    const {x,z,title}=target;
    const time=timer%9.1;
    const dawn=s.victory&&!title;
    wave.update(title?null:s.player,dt);
    if(title)sun=flood=storm=strike.power=danger=0;
    if(strike.power&&strike.follow){strike.x=s.player.x;strike.z=s.player.z}
    if(dawn || (strike.x-x)**2+(strike.z-z)**2>169)strike.power=0;
    const tempest=title||dawn?0:Math.min(1,Math.max(0,(-z-10)/30))*(.4+Math.min(3,s.phase||0)*.2);
    sun+=((dawn?1:0)-sun)*Math.min(1,dt*1.28);
    storm+=(tempest-storm)*Math.min(1,dt*2);
    flood+=((s.phase>=2&&!s.drained&&!dawn&&!title?1:0)-flood)*Math.min(1,dt*1.7);
    // Keep actual attack warnings the brightest thing on the ground.
    const flash=(dawn?0:title?1:.24+.16*storm)*(Math.exp(-Math.abs(time-1.25)*11)+.55*Math.exp(-Math.abs(time-1.52)*14)+.38*Math.exp(-Math.abs(time-6)*12));
    skyline.visible=!!title;
    vault.visible=!!title||!!target.skyEye;
    if(title)vault.setPosition(3,3,63);
    else if(target.skyEye)vault.setPosition(...target.skyEye);
    barrier.visible=!title && s.power<0 && Math.abs(x)<29 && Math.abs(z+11.5)<26;
    retreat.visible=flank.visible=!title && s.power>=0 && !s.phase && Math.abs(x)<29 && Math.abs(z)<24;
    arena.visible=!title && s.phase>0 && !s.victory;
    blue[0]=.014+.36*sun+.022*storm;
    blue[1]=.055+.23*sun;
    blue[2]=.092+.081*sun+.041*storm;
    key.color[0]=.46+.82*sun+.097*storm;
    key.color[1]=.83+.12*sun-.17*storm;
    key.color[2]=1.-.46*sun;
    fog.near=title?8:16.2;
    fog.far=title?81:54;
    // Light crosses the wet lanes at a low angle. Project the resulting
    // long shadows into the same frustum used to cull the island meshes.
    key.setPosition(x+19+3*sun,14+3*sun,z-23);
    key.lookAt(x,0,z);
    key.intensity=1.72+2.38*flash+.16*sun+.15*storm;
    bounce.intensity=title ? .83 : .32+sun*.31;
    skyfill.intensity=(title?.39:.26)+.28*flash+.42*sun;
    prepare(s,x,z,title,dt,target.seesBox);
    const warning=!title&&!dawn&&s.hazards?.length;
    danger+=((warning?1:0)-danger)*Math.min(1,dt*(warning?13:4.2));
    air(x,z,reduced?1.8:timer,danger,sun);
    // The temple lintel can fill the whole lower half of the screen when the
    // camera crosses a gate. Lift that entire draw out, leaving the jambs lit.
    for(const roof of roofs){
      if(roof.z>=z-3.6&&Math.abs(roof.x-x)<=16)roof.mesh.visible=false;
    }
    turn+=dt*(s.drained?.72:.18);
    for(const wheel of wheels)if(wheel.parent.visible)wheel.setRotation(0,0,turn);
    near.fill(null);
    for(const fire of fires){
      if(!parts[fire.index].visible)continue;
      fire.dist=(fire.x-x)**2+(fire.z-z)**2;
      for(let i=0;i<3;i++){
        if(!near[i]||near[i].dist>fire.dist){
          for(let j=2;j>i;j--)near[j]=near[j-1];
          near[i]=fire;
          break;
        }
      }
    }
    const pulse=strike.power;
    for(let i=0;i<near.length;i++){
      const lamp=near[i],light=lights[i];
      fireAges[i]=lamp?(1-.51*sun)*(1+.094*Math.cos(timer*13+lamp.x)+.055*Math.sin(timer*29-lamp.z)):0;
      if(!light)continue;
      if(pulse && i===lights.length-1){
        light.setPosition(strike.x,1.54,strike.z);
        light.color[0]=strike.color[0];light.color[1]=strike.color[1];light.color[2]=strike.color[2];
        light.intensity=pulse*5.3;
      }else if(lamp){
        light.setPosition(lamp.x,lamp.y+.26,lamp.z);
        light.color[0]=1;light.color[1]=.244;light.color[2]=.037;
        light.intensity=4.36*fireAges[i];
      }else light.intensity=0;
    }
    for(const mat of surfaces){
      const u=mat.shader.uniforms;
      u[0]=timer;
      // Negative values dim reflections only in the fighting lane.
      // Attack warnings are drawn independently of this pass.
      u[1]=mat===materials.stone?flash-.5*danger:flash;
      u[2]=title?0:s.player.x;
      u[3]=title?56:s.player.z;
      for(let i=0;i<near.length;i++){
        const fire=near[i], j=4+i*4;
        // One shared weather value per lamp slot keeps all materials inside
        // the engine's four-vec4 uniform block.
        u[j+2]=i===0?sun:i===1?storm:flood;
        // The slate shader's negative channel encodes a blue lightning
        // reflection. Do not paint it beneath a warm or violet technique.
        if(i===2&&pulse&&strike.color===thunder){
          u[j]=strike.x;u[j+1]=strike.z;u[j+3]=-pulse;
          continue;
        }
        if(!fire){u[j+3]=0;continue;}
        u[j]=fire.x;
        u[j+1]=fire.z;
        u[j+3]=fireAges[i];
      }
      if(mat===materials.sky){
        // The storm drum already has its own moon. Hide the open-sea
        // disc when that backdrop is visible, keeping the cloud cover.
        u[2]=moonPass?.visible&&moonPass.parent.visible?0:1;
        u[15]=reduced?4.75:timer;
      }
      if(mat===materials.sea){
        // Long waves in a sheltered inlet. Smaller ripples stay optical.
        u[4]=Math.PI/coast.wavelength;
        u[5]=reduced?0:coast.amplitude*(low?.068:.19);
        // A single program per context, even when quality presets coexist.
        u[15]=low?1:0;
        u[2]=title?1:0;
        u[3]=moonPass?.visible&&moonPass.parent.visible?0:1;
      }
    }
    // The coast uses all four vec4s for three lanterns and weather.
    // Keep each weather value in [0,1] and put the contact in multiples
    // of two above it (1/32 m, 128 time steps). Only slate reads these.
    if(wave.power){
      const u=materials.stone.shader.uniforms;
      u[6]+=2*Math.round(wave.x*32);
      u[10]+=2*Math.round(wave.z*32);
      u[14]+=2*(128*Math.round(wave.power*20)+Math.floor(wave.age*128));
    }
    strike.power=Math.max(0,pulse-dt*strike.decay);
  }
  function dispose(){
    if(closed)return;
    closed=true;
    disposeSubtree3D(root);
    if(scene.fog===fog)scene.fog=original.fog;
    if(scene.background===blue)scene.background=original.background;
  }
  function info(){return {built,total:ROOMS.length,visible}}
  return {update,dispose,emit,info};
}
