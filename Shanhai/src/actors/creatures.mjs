// A loaded glTF owns the resources. Its scene stays in bind pose. Egret
// remaps the bones in each recursive clone and reuses the geometry, textures
// and inverse bind matrices. Only the pose and shader uniforms are private.
import {
  Object3D, Mesh3D, computeObjectBounds3D, createCustomShader3D
} from '@egret/engine/world3d';
import {makeMotion} from './motion.mjs';
import {articulate,validateRig} from './flight.mjs';
import {guardSight,guardFragment} from './cover.mjs';

const forms={
  // Size in metres. Wing span and swimming length matter more than height.
  grunt: {size:1.91, cadence:10.65, hue:[1.20,.41,.09]},
  archer:{size:2.05, cadence:8.73,  hue:[.20,.73,1.00]},
  brute: {size:2.39, cadence:6.74,  hue:[1.0,.46,.12]},
  turtle:{size:4.27, cadence:6.34,  hue:[.16,.90,.63]},
  fish:  {size:4.16, cadence:5.41,  hue:[1.0,.22,.13]},
  wing:  {size:4.91, cadence:5.08,  hue:[.28,.65,1.0]},
  kui:   {size:4.51, cadence:6.54,  hue:[.12,.68,.98]}
};
// Only shared infantry retain the local palette. Every guardian has its
// own baked PBR surface, without overlays or duplicate crest geometry.
const teal=[.063,1.03,.859],ice=[.32,.67,1.21],bone=[.921,.793,.449];
const spirit=[.556,.324,.892],jade=[.137,.85,.541],cinder=[.987,.378,.134];
const regional={
  4:{tone:[1.25,.354,.109],archer:bone},
  5:{tone:[1.53,.154,.042],brute:cinder},
  6:{tone:teal,archer:ice},
  7:{tone:bone,archer:spirit,brute:jade},
  8:{tone:[1.032,.792,.244],archer:teal},
  9:{tone:[.589,1.017,.098],archer:jade},
  10:{tone:ice,archer:cinder,brute:spirit}
};
const thunder=[[.09,.65,.83],[.13,.50,1.23],[.67,.26,1.16],[1.44,.53,.11]];
const twilight=[.414,.397,1.32];
// Strength of a broad reflected light on each guardian's head. White fur
// needs much less fill than black feathers or the dark face below a crown.
const portrait=[0,0,.71,.17,.82,.74,.71,.56,.41,.58,.56];
const edge={key:'liubo-creature-wake',glslVertex:`
out vec3 vRest;
vec3 customVertex(vec3 world,vec3 local,vec3 normal,vec2 uv,vec4 color){
  vRest=aPosition;
  if(uCustom[2].w>1.5){
    // Reuse the skin weights as a broad mask. This follows a turning
    // head (both twins included) without an extra varying or texture.
    vec4 joint=vec4(aJoints);
    vec4 d=min(abs(joint-uCustom[2].x),abs(joint-uCustom[2].z));
    vRest.x=uCustom[2].z<0.?smoothstep(.32,.63,aPosition.y):
      dot(aWeights,vec4(1.)-step(vec4(.5),d));
  }
  return world;
}`,glsl:`
in vec3 vRest;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec4 glow=uCustom[0],state=uCustom[1];
  float hit=state.x, gather=state.y, fire=state.z, elite=state.w;
  ${guardFragment}
  vec3 viewDir=normalize(uCameraPosition.xyz-p);
  float rim=1.-min(1.,abs(dot(viewDir,n)));
  float fresnel=rim*rim*rim;
  vec3 tint=mix(glow.rgb,vec3(.795,.227,1.32),elite);
  vec3 c=lit.rgb*vec3(1.07,1.055,1.066);
  float time=uCustom[2].x, phase=uCustom[2].z;
  #ifdef USE_MAP
  vec3 dye=texture(uMap,uv).rgb;
  if(uCustom[2].w>1.5){
    // Work in linear light, retaining Egret's normal-mapped PBR, contact
    // shadows and material highlights. Keep the light source fixed in the
    // world as the camera travels around a charging guardian.
    float head=smoothstep(.02,.87,vRest.x);
    float high=smoothstep(.04,.48,vRest.y);
    float sun=-dot(n,uDirectionalDirection[0].xyz);
    vec3 sky=clamp(.59*uDirectionalColor[0].rgb,.08,1.23);
    float soft=smoothstep(-.57,.94,dot(n,vec3(.45,.34,.827)));
    float wrap=smoothstep(-.63,.22,sun);
    float luma=dot(lit.rgb,vec3(.23,.68,.09));
    vec3 fiber=sqrt(dye);
    vec3 bounce=mix(vec3(.56,.76,1.14),vec3(1.19,.94,.72),.17+.71*soft);
    float amount=(.125+.74*head*uCustom[3].x)*(.16+.84*soft);
    amount*=1.-smoothstep(.15,.7,luma);
    c=lit.rgb*(.94+.12*high+.105*wrap);
    c+=bounce*(.65*dye+.19*fiber)*amount;
    // Broad, coloured reflections reveal the contour of black feathers
    // in the grotto and the bronze under the tiger's folded wings.
    float dark=(1.-smoothstep(.022,.24,luma))*(.31+.69*high)*(1.-.78*head);
    float slope=smoothstep(-.51,.73,n.y+.42*n.x);
    vec3 reflected=mix(sky,tint,.84);
    c+=reflected*dark*(.005+.045*wrap+.024*slope+.044*rim)*(.98+.51*glow.w);
    // Light crosses the thin edges of the feathers and hair on the sun
    // side only. A soft shoulder rolls off bright fur before the bloom.
    float veil=rim*rim*smoothstep(-.14,.56,sun);
    c+=sky*(.42*fiber+.11)*veil;
    c=max(vec3(0.),mix(vec3(dot(c,vec3(.23,.68,.09))),c,1.09));
    if(uCustom[2].w>2.5)c=mix(c,luma*(.24+.81*tint),.42);
    float peak=max(c.r,max(c.g,c.b));
    c/=1.+.67*max(peak-.47,0.);
    // Only a real charge or hit can light the full silhouette.
    c+=tint*(gather*gather*(.139+fresnel*.88)+fire*(.16+.55*rim));
    c+=hit*hit*(c*vec3(.53,.21,.06)+vec3(1.16,.435,.14)*(.092+.61*fresnel));
    return vec4(c*(1.-.67*uCustom[2].y),lit.a);
  }
  float bronze=smoothstep(.047,.32,dye.r-dye.b)*smoothstep(.042,.21,dye.g);
  float jade=smoothstep(.056,.32,min(dye.b,dye.g)-dye.r);
  float luma=dot(c,vec3(.27,.62,.11));
  c=max(vec3(0.),mix(vec3(luma),c,1.19));
  // Keep the undersides of scales in shadow. Upper ridges catch rain
  // light, while the recessed jade keeps its blue-green colour.
  float up=smoothstep(-.43,.68,n.y);
  c+=vec3(.201,.075,.012)*bronze*(.53+.95*up);
  c+=vec3(.044,.241,.26)*jade*(.46+.87*up);
  if(uCustom[2].w<-.5){
    // Keep the bronze shoulder plates legible under regional lighting.
    c=mix(c,luma*(vec3(.37,.55,.76)+tint*.69),.74);
    c+=bronze*vec3(.25,.103,.031)+jade*tint*.32;
    float sigil=smoothstep(.38,.83,vRest.y)*(.48+.47*sin(18.*vRest.y));
    c=mix(c,luma*(vec3(.27,.25,.24)+tint),.59);
    c+=tint*(.033+.129*sigil+.143*jade)+vec3(.254,.104,.031)*bronze;
  }
  // A cinnabar crest and gold shoulder trim keep soldiers readable on
  // wet blue slate. Place the accents in the skin's own bind coordinates.
  if(uCustom[2].w>.5){
    float crown=smoothstep(.817,.905,vRest.y);
    float shoulder=smoothstep(.068,.131,abs(vRest.z))*
      smoothstep(.568,.675,vRest.y)*(1.-smoothstep(.75,.797,vRest.y));
    float dyeMask=max(crown,shoulder);
    vec3 lacquer=mix(vec3(1.83,.156,.019),vec3(.713,.153,1.35),elite);
    c=mix(c,lacquer*(.068+luma),dyeMask*(1.-bronze)*.91);
    c+=vec3(.32,.142,.033)*dyeMask*(rim+.36);
    c+=vec3(.96,.37,.046)*smoothstep(.032,.25,dye.r-dye.g)*smoothstep(.74,.81,vRest.y);
  }
  if(phase>.5){
    // Concentric gilt thunder drums charge in counterpoint. Their inlaid
    // blue channels carry the colour of the current storm phase.
    float drum=smoothstep(.129,.31,abs(vRest.x))*smoothstep(.31,.56,vRest.y);
    float pulse=.50+.5*sin(time*4.72+vRest.x*4.5);
    float blue=smoothstep(.028,.17,dye.b-dye.r);
    c*=vec3(.838,.901,.972);
    c+=tint*(drum*(.23+.52*pulse+1.36*gather)+.041)*blue;
    c+=vec3(1.,.55,.18)*bronze*drum*(.27+.65*fire+.32*gather);
    // Anchored on the engraved brow and sockets, never on the camera plane.
    vec2 eye=vec2(abs(vRest.x+.002)-.068,vRest.y-.7115);
    eye.y-=.48*eye.x;
    eye*=vec2(51.,92.);
    float d=dot(eye,eye), face=smoothstep(.147,.242,vRest.z);
    float pupil=(1.-smoothstep(.42,1.18,d))+.16/(d+.31);
    vec2 stone=(vRest.xy-vec2(-.002,.798))*30.6;
    float gem=1.-smoothstep(.47,1.14,dot(stone,stone));
    c+=face*(tint+.34)*(pupil*(2.15+gather)+gem*(.15+.61*gather+.63*fire));
  }
  #endif
  // The wet side of the silhouette picks up blue light from the sky.
  c+=vec3(.053,.139,.154)*fresnel*(.49+.47*n.y);
  float accent=glow.w+.62*elite;
  if(accent>.28){
    float band=.5+.5*sin(p.y*7.5-time*5.);
    c+=tint*accent*(.022+.164*band*band*band*(rim+.17));
  }
  c+=tint*fresnel*(accent+.086);
  c+=tint*rim*(uCustom[3].x+.072*elite);
  float flare=phase>.5?.47:1.;
  vec3 chargeLight=uCustom[2].w>1.5?tint:vec3(1.13,.29,.045);
  c+=chargeLight*gather*gather*(.158+fresnel*.91)*flare;
  c+=tint*fire*(.16+.57*rim)*flare;
  // Preserve the engraved drums and face through the impact freeze.
  // A warm edge takes the hit while the centre retains its albedo.
  float spark=hit*hit*(phase>.5?.61:1.);
  c+=spark*(c*vec3(.53,.21,.06)+vec3(1.16,.435,.14)*(.092+.61*fresnel));
  return vec4(c*(1.-.67*uCustom[2].y),lit.a);
}`};

// The bind pose already has the final joint layout and texture channels.
// Prepare this exact draw before publishing the skin to the actor pool. Its
// live clones still get independent animation and hit uniforms below.
export function creatureTemplate(asset,low){
  const shader=createCustomShader3D(edge);
  asset.scene.traverse(mesh=>{
    if(!(mesh instanceof Mesh3D))return;
    mesh.receiveShadow=mesh.castShadow=!low;
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      m.shader=shader;
      m.environmentIntensity=.13;
      m.touch();
    }
  });
  return asset.scene;
}

export function creatureSkin(kind,asset,low,variant){
  const form=variant??forms[kind],source=asset.scene;
  let bones=0,head=-1,mate=-1;
  source.traverse(n=>{
    if(!(n instanceof Mesh3D)||!n.skeleton)return;
    const joints=n.skeleton.bones;
    bones+=joints.length;
    if(variant){
      head=joints.findIndex(j=>j.name==='Head');
      mate=joints.findIndex(j=>j.name==='MateHead');
    }
  });
  if(!bones)throw new Error('Expected a rigged '+kind);
  if(variant)validateRig(variant,source);
  const b=computeObjectBounds3D(source);
  const humanoid=kind==='grunt'||kind==='brute'||kind==='archer';
  const length=variant?Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]):
    humanoid||kind==='kui'?b[4]-b[1]:Math.max(b[3]-b[0],b[5]-b[2]);
  if(!Number.isFinite(length)||length<=0)throw new Error('Invalid '+kind+' dimensions');
  const scale=form.size/length;

  function create(){
    const root=new Object3D(), pivot=root.addChild(new Object3D());
    const alignment=pivot.addChild(new Object3D());
    const model=alignment.addChild(source.clone(true));
    const shader=createCustomShader3D(edge), uniforms=shader.uniforms;
    const materials=new Map();
    const material=base=>{
      if(!materials.has(base)){
        const m=base.clone();
        m.shader=shader;
        m.normalScale=variant?.77:humanoid?.79:.89;
        if(variant)m.roughness*=1.11;
        m.environmentIntensity=.13;
        m.metallic*=.78;
        materials.set(base,m);
      }
      return materials.get(base);
    };
    root.name=kind;
    model.traverse(n=>{
      if(!(n instanceof Mesh3D))return;
      n.material=Array.isArray(n.material)?n.material.map(material):material(n.material);
      n.pickable=false;
      n.receiveShadow=!low;
      n.castShadow=!low;
      // The simulation's expanded screen bounds also cover the outstretched fins.
      n.frustumCulled=false;
    });
    model.setPosition(model.position[0]-(b[0]+b[3])*.5,model.position[1]-b[1],model.position[2]-(b[2]+b[5])*.5);
    alignment.setScale(scale);
    if(humanoid)alignment.setRotation(0,-Math.PI*.5,0);
    root.updateWorldMatrices();
    const motion=variant?articulate(form,model,pivot):makeMotion(kind,humanoid,root,pivot,model);
    const sight=guardSight(variant?.rig==='pair'?'twins':kind,model);

    function pose(e,s,walk,stride,hit,death,contact,heading,travel){
      motion.apply(e,s,walk,stride,hit,death,contact,heading,travel);
      const phase=Math.max(0,Math.min(3,(e.phase||1)-1));
      const region=humanoid&&regional[s.chapter];
      const hue=variant?(motion.dusk?twilight:form.hue):region?region[kind]??region.tone:kind==='kui'?thunder[phase]:form.hue;
      uniforms[0]=hue[0];uniforms[1]=hue[1];uniforms[2]=hue[2];
      uniforms[3]=kind==='kui'?.297+.126*phase:humanoid?.221:.276+.343*phase;
      uniforms[4]=hit;uniforms[5]=motion.charge;
      // Kui's drum starts moving before the damage tick. Hold the flash
      // until the same release as the other nine chapter guardians.
      uniforms[6]=kind==='kui'&&e.windup?0:Math.max(motion.blow,motion.echo*.73);
      uniforms[7]=e.elite?1:0;
      uniforms[8]=variant?mate:s.time;uniforms[9]=death;
      uniforms[10]=variant?head:kind==='kui'?phase+1:0;
      uniforms[11]=variant?(motion.dusk?3:2):region?-1:kind==='grunt'?1:0;
      uniforms[12]=variant?portrait[variant.chapter]:humanoid?.192:0;
      const player=s.hero;
      uniforms[13]=player?.x??0;
      uniforms[14]=player?.z??0;
      uniforms[15]=player&&e.major&&e.z>player.z-1.35&&e.z<player.z+6&&Math.abs(player.x-e.x)<3?1:0;
    }
    function dispose(){
      for(const material of materials.values())material.dispose();
      materials.clear();
    }
    return {root,pose,sight,reset:motion.reset,dispose,cadence:form.cadence};
  }
  return {asset,create};
}
