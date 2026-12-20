// The envoy of the Bronze Court. Editable joint poses for the Tripo Mixamo
// skin: simulation time controls impacts and cancels, the view blends gait.
import {
  Object3D, Mesh3D, computeObjectBounds3D, mat4Decompose,
  quatFromEuler, quatMultiply, createCustomShader3D
} from '@egret/engine/world3d';
import {loadGltfFromUrl3D} from '@egret/engine/webgl2/world3d';
import {classSwing} from '../sim/class-combat.mjs';
import {bigSwing, DT, swings} from '../sim/combat.mjs';
import {ULT_DURATION,ultimateReady} from '../sim/progression.mjs';

const PI=Math.PI, clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
// The cloak and trousers share an atlas. Bind coordinates keep the
// heraldry on the folds even during the last turn of Whirlwind.
const bronze={key:'shanhai-bronze-weave',glslVertex:`
out vec3 vBind;
vec3 customVertex(vec3 world, vec3 local, vec3 normal, vec2 uv, vec4 color){
  vBind=aPosition;
  float hem=1.-smoothstep(.065,.69,aPosition.y);
  float veil=1.-smoothstep(-.094,-.056,aPosition.x);
  // Rear boot tips on two skins share the mantle's negative X range.
  float wave=hem*hem*veil*smoothstep(.055,.097,aPosition.y);
  if(wave>0.){
    vec2 forward=uCustom[2].xy;
    // A negative travel value folds the coat in during a roll.
    float t=uCustom[2].z, speed=max(0.,uCustom[2].w);
    wave*=1.+min(0.,uCustom[2].w);
    float ripple=sin(t*3.6+aPosition.y*8.1+aPosition.z*17.);
    float drift=sin(t*1.67+aPosition.y*6.1);
    world.xz+=wave*(vec2(forward.y,-forward.x)*(.085*drift+.041*ripple)
                 -forward*(.092+.071*ripple+.71*speed));
    world.y+=wave*(.061+.042*drift+.53*speed);
    if(uCustom[2].w<0.)world.y=max(.018,world.y);
  }
  return world;
}`,glsl:`
in vec3 vBind;
float brocade(float x,float w){
  return 1.-smoothstep(w,w+clamp(fwidth(x),.001,.014),abs(x));
}
// Mirror the heraldry from ui/paths on the unbent cloak. Each segment
// has constant endpoints. Use squared distances until the final stitch.
float stitch(vec2 p,vec4 ends){
  vec2 v=ends.zw-ends.xy,q=p-ends.xy;
  vec2 gap=q-v*clamp(dot(q,v)/dot(v,v),0.,1.);
  return dot(gap,gap);
}
float seal(int job,vec2 panel){
  vec2 p=vec2(panel.x/.113,(.478-panel.y)/.145);
  float d,fill=0.;
  if(job==1){
    d=stitch(p,vec4(0.,-.87,.68,-.64));
    d=min(d,stitch(p,vec4(.68,-.64,.57,.36)));
    d=min(d,stitch(p,vec4(.57,.36,0.,.89)));
    d=min(d,stitch(p,vec4(.04,-.4,.35,-.25)));
    d=min(d,stitch(p,vec4(.35,-.25,.26,.17)));
    d=min(d,stitch(p,vec4(.26,.17,0.,.4)));
    fill=.12-p.x-abs(p.y+.61);
  }else if(job==2){
    d=stitch(p,vec4(.24,-.33,.88,-.68));
    d=min(d,stitch(p,vec4(.88,-.68,.5,.14)));
    d=min(d,stitch(p,vec4(.5,.14,.26,.26)));
    d=min(d,stitch(p,vec4(.42,.45,.13,.77)));
    fill=max(.26-p.x-.32*abs(p.y+.19),.2-p.x-.27*abs(p.y-.22));
  }else if(job==3){
    d=stitch(p,vec4(0.,-.86,.56,.36));
    d=min(d,stitch(p,vec4(.56,.36,.12,.36)));
    d=min(d,stitch(p,vec4(.12,.36,0.,.10)));
    d=min(d,stitch(p,vec4(.27,-.32,.52,-.49)));
    d=min(d,stitch(p,vec4(.52,-.49,.9,.56)));
    d=min(d,stitch(p,vec4(.9,.56,.49,.56)));
    d=min(d,stitch(p,vec4(.49,.56,.27,.72)));
    d=min(d,stitch(p,vec4(.27,.72,0.,.72)));
    fill=.14-p.x-abs(p.y+.23);
  }else if(job==4){
    d=stitch(p,vec4(0.,.77,.57,.48));
    d=min(d,stitch(p,vec4(.57,.48,.86,-.16)));
    d=min(d,stitch(p,vec4(.86,-.16,.52,-.04)));
    d=min(d,stitch(p,vec4(.52,-.04,.31,.2)));
    d=min(d,stitch(p,vec4(0.,.76,.34,-.04)));
    d=min(d,stitch(p,vec4(.34,-.04,0.,-.8)));
    fill=.105-length(p+vec2(0.,.08));
  }else if(job==5){
    d=stitch(p,vec4(0.,.86,.59,.44));
    d=min(d,stitch(p,vec4(.59,.44,.46,.04)));
    d=min(d,stitch(p,vec4(.46,.04,.83,-.58)));
    d=min(d,stitch(p,vec4(.83,-.58,.23,-.26)));
    fill=.30-p.x-max((.07-p.y)*.294,(p.y-.07)*.732);
  }else{
    // Fold four rotating pennants into one quadrant.
    vec2 q=vec2((vBind.z+.002)/.113,p.y);
    if(q.x<0.)q=-q;
    if(q.y>0.)q=vec2(q.y,-q.x);
    float ring=length(p)-.56;
    d=ring*ring;
    fill=max(.13-p.x-abs(p.y),min(-q.y,min(.87-q.x+1.447*q.y,q.x-.12+.526*q.y)));
  }
  float aa=clamp(fwidth(fill),.016,.22);
  return max(brocade(.1*sqrt(d),.0055),smoothstep(-aa,aa,fill));
}
// Silk, edge thread and oxidised plate are kept separate. The palette
// switch is uniform across the draw. No extra meshes or texture fetches.
void livery(int job,out vec3 silk,out vec3 edge,out vec3 plate){
  if(job==1){
    silk=vec3(.031,.162,.261);edge=vec3(.22,.866,1.2);plate=vec3(.48,.796,1.);
  }else if(job==2){
    silk=vec3(2.03,.283,.026);edge=vec3(1.49,.864,.259);plate=vec3(1.47,.731,.42);
  }else if(job==3){
    silk=vec3(.024,.581,.389);edge=vec3(1.49,.878,.237);plate=vec3(1.31,1.012,.429);
  }else if(job==4){
    silk=vec3(.528,.116,1.32);edge=vec3(1.58,.923,.339);plate=vec3(1.101,.776,1.464);
  }else if(job==5){
    silk=vec3(1.04,.014,.052);edge=vec3(2.4,.188,.052);plate=vec3(.981,.313,.296);
  }else{
    silk=vec3(1.32,1.863,1.682);edge=vec3(.024,.341,.279);plate=vec3(1.221,1.397,1.339);
  }
}
// The torso and portrait share a skeleton. Bind coordinates and the packed
// metallic channel distinguish skin, hair, silk and embossed bronze.
vec3 finishSurface(vec3 lit,vec3 n,vec2 uv,float moon,out float metal){
  vec3 c=lit;
  metal=0.;
  #if defined(USE_MAP) && defined(USE_MR_MAP)
  vec3 base=texture(uMap,uv).rgb;
  vec2 finish=texture(uMetallicRoughnessMap,uv).gb;
  metal=smoothstep(.074,.314,finish.y);
  #ifdef SILK_WEAVE
  float head=step(.781,vBind.y);
  #else
  float head=step(.5,uCustom[3].y);
  #endif
  float face=head*smoothstep(.009,.047,vBind.x)*(1.-smoothstep(.916,.941,vBind.y));
  float hand=smoothstep(.144,.178,abs(vBind.z))*(1.-smoothstep(.477,.528,vBind.y));
  float skin=max(face,hand)*(1.-metal);
  float hair=head*(1.-face)*(1.-metal);
  float weave=(1.-head)*(1.-hand)*(1.-metal);

  // Reconstruct a broad diffuse response for soft surfaces. The scene's
  // PBR contribution supplies shadow detail and local torch highlights.
  vec3 broad=uAmbient.rgb+mix(uHemisphereGround.rgb,uHemisphereSky.rgb,.5+.5*n.y);
  for(int i=0;i<min(2,int(uLightCounts.x));i++){
    float nl=max(0.,(.15-dot(n,uDirectionalDirection[i].xyz))/1.15);
    broad+=nl*uDirectionalColor[i].rgb;
  }
  vec3 matte=base*broad;
  vec3 spec=max(lit-matte,vec3(0.));
  c-=spec*(.953*skin+.62*hair+.55*weave);
  c+=max(matte-lit,vec3(0.))*(.24*skin+.09*hair);
  c*=vec3(1.054,1.021,.995)+metal*vec3(.089,.029,-.074);
  // Aged recesses retain a cool patina. Raised polished bronze reflects
  // the warm horizon and cold sky at different angles as the body turns.
  float polish=1.-smoothstep(.38,.76,finish.x);
  float sky=smoothstep(-.24,.64,n.y);
  c*=1.+metal*mix(vec3(-.124,-.029,-.002),vec3(.114,.076,.032),polish);
  c+=moon*metal*(.56+.72*polish)*mix(vec3(.247,.126,.046),vec3(.11,.208,.28),sky);
  // Soft hair highlights follow the crown. Keep the brow and silks matte.
  c+=hair*sky*smoothstep(.8,.92,vBind.y)*vec3(.004,.007,.011);
  c+=moon*(hair*vec3(.013,.023,.032)+weave*vec3(.004,.006,.009));

  c*=1.-head*(1.-smoothstep(.783,.832,vBind.y))*.38;
  #endif
  return max(c,vec3(0.));
}
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv) {
  vec3 toEye=normalize(uCameraPosition.xyz-p);
  float grazing=1.-abs(dot(toEye,n));
  float light=max(0.,-dot(n,uDirectionalDirection[0].xyz));
  float moon=light*light*grazing*grazing;
  float metal;
  vec3 c=finishSurface(lit.rgb,n,uv,moon,metal);
  // The two existing material passes share this shader. Positive values
  // address the portrait, negatives carry the mantle's occlusion mask.
  // A rim lives only on the part screened by a passing guardian.
  float mask=uCustom[3].y;
  vec3 rim=vec3(1.72,.894,.295)*(.072+1.13*grazing*grazing);
  #ifdef SILK_WEAVE
  if(uv.x>.668 && vBind.y>.79){
    float occlusion=floor(max(-mask,0.)/64.)/63.;
    return vec4(c*vec3(1.05,1.05,1.06)+rim*occlusion,lit.a);
  }
  #endif
  if(mask>.5)return vec4(c+rim*(mask-1.),lit.a);
  float cloth=(1.-smoothstep(-.057,-.029,vBind.x))*smoothstep(.055,.097,vBind.y);
  vec2 panel=vec2(abs(vBind.z+.002),vBind.y);
  float drop=panel.x+abs(panel.y-.458)*.52;
  float crest=max(brocade(drop-.079,.004),brocade(drop-.046,.004));
  float needle=brocade(panel.x,.005)*smoothstep(.17,.26,panel.y)*(1.-smoothstep(.61,.654,panel.y));
  float hem=brocade(panel.y-.154-.051*panel.x,.003)+brocade(panel.y-.168-.051*panel.x,.001);
  float gold=clamp(crest+needle+hem,0.,1.);
  // The same soft folds shade both the silk and the woven gold trim.
  float folds=clamp(.51+.31*n.x+.29*n.y,0.,1.);
  float dye=dot(c,vec3(.59,.72,.35))+.047*folds;
  vec3 silk=vec3(.039,.003,.006)+vec3(1.84,.063,.089)*dye;
  silk+=vec3(.035,.011,.005)*moon;
  vec3 thread=vec3(1.,.532,.146),spark=vec3(2.76,.775,.119);
  int job=int(uCustom[3].z);
  if(job>0){
    vec3 field,plate;
    livery(job,field,thread,plate);
    float power=uCustom[3].w;
    spark=(job==6?vec3(.81,1.48,1.21):job==4?vec3(.87,.41,1.78):thread)*1.65;
    float height=panel.y;
    float shawl=smoothstep(.733,.787,height)*smoothstep(.003,.055,c.r-1.58*c.g)*(1.-metal);
    cloth=max(cloth,shawl);
    float sleeve=smoothstep(.123,.16,panel.x)*smoothstep(.499,.537,height);
    float bracer=sleeve*(1.-smoothstep(.606,.656,height));
    float armour=max(smoothstep(.128,.185,height)*(1.-smoothstep(.14,.164,panel.x)),sleeve);
    float satin=clamp(1.-metal,0.,1.);
    float lum=dot(c,vec3(.275,.56,.165));
    vec3 colour=mix(vec3(1.),plate,metal*.69+.1);
    vec3 accent=field*(.009+1.11*lum);
    float knot=smoothstep(.19,.31,height)*(1.-smoothstep(.802,.833,height));
    c=mix(c,mix(c*colour,accent,satin*knot*(.38+.26*sleeve)),armour);
    float bands=max(brocade(height-.533,.003),brocade(height-.587,.002));
    c+=bracer*(thread*(.096+.42*lum)*bands+spark*power*(.07+.476*bands));
    c+=moon*metal*thread*.124;
    silk=field*(.028+1.42*dye)+thread*moon*.064;
    gold=max(seal(job,panel),hem);
    thread+=spark*power*.58;
  }
  c=mix(c,mix(silk,thread*(.236+3.42*dye),clamp(gold,0.,1.)*.86),cloth*.944);
  // The pulse follows the knuckles. A thunder burst charges both bracers.
  vec3 a=p-uCustom[0].xyz, b=p-uCustom[1].xyz;
  float right=1.+46.*dot(a,a), left=1.+46.*dot(b,b);
  float warm=uCustom[0].w/(right*right);
  float cold=uCustom[1].w/(left*left);
  vec3 arc=vec3(.12,1.47,2.36);
  vec3 charge=mix(spark,arc,max(0.,uCustom[3].x))*warm+(uCustom[3].x<0.?spark:arc)*cold;
  c+=charge*(.18+.68*min(1.,dot(c,vec3(.84,.97,.71))));
  if(mask<0.){
    float foot=floor(-mask/64.);
    float chest=-mask-64.*foot;
    c+=rim*mix(foot,chest,smoothstep(.21,.52,vBind.y))/63.;
  }
  return vec4(c,lit.a);
}`};

// The women's single PBR atlas includes a dedicated portrait UV island.
// Its triangles share the body mesh, draw call, pose and depth buffer.
const silkWeave={...bronze,key:'shanhai-silk-weave',
  glsl:'#define SILK_WEAVE\n'+bronze.glsl};

// The source faces +X. Work in an upright character space where +Z is
// forward, avoiding assumptions about the exporter's bone roll. A pose
// offset D changes the local rotation to inv(parent) * D * bindWorld.
function joints(root){
  const controls=Object.create(null);
  root.updateWorldMatrices();
  const a=new Float32Array(3), b=new Float32Array(3);
  root.traverse(node=>{
    if(!node.name.startsWith('mixamorig:'))return;
    const name=node.name.slice(10), basis=new Float32Array(4), bind=new Float32Array(4), q=new Float32Array(4);
    mat4Decompose(node.parent.matrixWorld,a,basis,b);
    quatMultiply(bind,basis,node.quaternion);
    basis[0]*=-1;basis[1]*=-1;basis[2]*=-1;
    controls[name]=(x,y=0,z=0)=>{
      quatFromEuler(q,x,y,z);
      quatMultiply(q,q,bind);
      quatMultiply(q,basis,q);
      node.setQuaternion(q[0],q[1],q[2],q[3]);
    };
  });
  // Auto-rigs may swap the side labels or bind the arms in a wide A-pose.
  // Determine the physical side and abduction once in the shared bind frame.
  const point=name=>root.getObjectByName('mixamorig:'+name).getWorldPosition();
  const sides=point('LeftArm')[0]>point('RightArm')[0]?['Left','Right']:['Right','Left'];
  function restArm(s){
    const top=point(s+'Arm'),end=point(s+'ForeArm');
    const angle=Math.atan2(Math.abs(end[0]-top[0]),top[1]-end[1]);
    return angle>.55?angle-.32:0;
  }
  const limbs=sides.map((s,i)=>({
    palm:root.getObjectByName('mixamorig:'+s+'Hand'), lower:restArm(s),
    run:new Float32Array(5), sign:i===0?1:-1, shoulder:controls[s+'Shoulder'], arm:controls[s+'Arm'],
    elbow:controls[s+'ForeArm'], wrist:controls[s+'Hand'], leg:controls[s+'UpLeg'],
    knee:controls[s+'Leg'], ankle:controls[s+'Foot'], toes:controls[s+'ToeBase'],
    thumb:controls[s+'HandThumb2'],
    // Curl the digits as a single chain on each side, with softer tips.
    fingers:['Index','Middle','Ring','Pinky'].map(f=>
      [1,2,3].map(n=>controls[s+'Hand'+f+n]))
  }));
  // Match stance width in scaled character space. The ranger binds with
  // the heels almost together, so a common sidestep could cross her feet.
  const span=Math.abs(point('LeftFoot')[0]-point('RightFoot')[0]);
  return {controls,limbs,widen:Math.max(0,.34-span)*.5};
}

// One leg's running cycle. The other leg samples half a cycle later.
// Pitch in character space at contact, compression, toe-off, heel lift,
// knee drive and reach. Arm and elbow are on the same side as the leg.
// The lifted heel must travel under the thigh before it swings forward.
const runKeys=[
  // thigh, knee, boot, upper arm, elbow
  [-.62, .41,-.05, .83,1.06],
  [-.52, .83,-.01,1.01, .91],
  [-.16, .79, .17, .88, .97],
  [ .28, .48, .67, .56,1.12],
  [ .39, .88,1.10, .14,1.22],
  [ .22,1.61,1.27,-.32,1.31],
  [-.13,1.97,1.09,-.61,1.45],
  [-.61,2.12, .74,-.69,1.57],
  [-.97,2.08, .44,-.55,1.48],
  [-1.19,1.76,.21,-.29,1.33],
  [-1.15,1.18,.02, .09,1.26],
  [-.86, .60,-.12, .49,1.14]
];
function runFrame(out,phase){
  const whole=Math.floor(phase),i=whole%12,t=phase-whole;
  const a=runKeys[(i+11)%12],b=runKeys[i],c=runKeys[(i+1)%12],d=runKeys[(i+2)%12];
  const blend=t*t*(3-2*t),inT=.5*t*(1-t)*(1-t),outT=.5*t*t*(t-1);
  for(let k=0;k<5;k++)out[k]=b[k]+blend*(c[k]-b[k])+inT*(c[k]-a[k])+outT*(d[k]-b[k]);
}

function grip(limb,fist,curl){
  const s=limb.sign;
  limb.thumb(.31*fist,-s*.22*fist,-s*.25*fist);
  for(const chain of limb.fingers) {
    chain[0](0,0,-s*curl);
    chain[1](0,0,-s*curl*1.08);
    chain[2](0,0,-s*curl*.71);
  }
}

// Dodge lasts 17 simulation ticks. Drive the rotation from its remaining
// time so a paused frame, restored game or an early counter needs no queue.
// Pitch about the pelvis in character space, rounding the spine and tucking
// one shoulder first. The root keeps the simulation's heading and position.
function rollPose(j,limbs,widen,t){
  const tuck=smooth((t-.07)/.22)*(1-smooth((t-.58)/.36));
  const plant=smooth(t/.145)*(1-smooth((t-.16)/.2));
  const rise=smooth((t-.61)/.22)*(1-smooth((t-.85)/.19));
  const rollIn=smooth((t-.1)/.13)*(1-smooth((t-.37)/.24));
  const round=tuck+.37*plant+.84*rise;
  const pitch=2*PI*(.57*t+.43*smooth(t))+.32*rise;
  j.Hips(pitch,-.19*tuck,.13*tuck);
  j.Spine(.37*round,.19*tuck,-.21*rollIn);
  j.Spine1(.48*round,.14*tuck,-.26*rollIn);
  j.Spine2(.41*round,-.12*tuck,-.22*rollIn);
  j.Neck(.55*tuck,.13*tuck,-.19*rollIn);
  j.Head(.54*tuck-.64*rise,-.36*tuck,.20*rollIn);
  for(const limb of limbs){
    const s=limb.sign;
    const reach=(s>0?1:.81)*plant+(s>0?.62:.31)*rise;
    limb.shoulder(-.11*round,-s*.17*round);
    limb.arm(-1.54*reach-.63*tuck-(s>0?.63:.24)*rollIn,s*(limb.lower?-.19:.09)*tuck,s*(-.077-limb.lower+.09*plant+.25*rise+.15*rollIn));
    limb.elbow(-.13-.27*reach-1.38*tuck+.28*rollIn,-s*.26*tuck,-s*(limb.lower?.54:.15)*tuck);
    limb.wrist(.28*plant-.21*tuck-.73*rollIn,-s*.11);
    grip(limb,.27*tuck,.096+.25*tuck);
    const open=.003+widen+.15*tuck+.1*rise;
    limb.leg(-.1-1.98*tuck-.49*plant-.54*rise+s*(.23*plant-.11*tuck-.26*rise),.087*s,s*open);
    limb.knee(.18+2.04*tuck+.85*plant+.85*rise);
    limb.ankle(-.08+.13*tuck-.28*rise+.21*s*rise,0,-s*open);
    limb.toes(0);
  }
}

export async function loadHero(scene,url,options){
  const asset=await loadGltfFromUrl3D(url,options);
  try{return bindHero(scene,asset);}
  catch(error){asset.dispose();throw error;}
}

// Kept independent of transport so the exact packed skin can also be
// exercised by the headless animation tests.
export function bindHero(scene,asset) {
  const root=new Object3D(), body=root.addChild(new Object3D());
  root.name='武卒';
  const model=body.addChild(asset.scene);
  const bounds=computeObjectBounds3D(model);
  const scale=2.1/(bounds[4]-bounds[1]);
  body.setScale(scale);
  body.setRotation(0,-PI/2,0);
  model.setPosition(-.032,-bounds[1],.0019);
  let count=0;
  model.traverse(mesh=>{
    if(!(mesh instanceof Mesh3D))return;
    if(mesh.skeleton)count+=mesh.skeleton.bones.length;
    mesh.frustumCulled=false;
    mesh.pickable=false;
    mesh.castShadow=true;
    mesh.receiveShadow=false;
  });
  if(!count||!Number.isFinite(scale))throw new Error('Wu Zu requires the skinned character asset');
  const singleAtlas=asset.materials.some(m=>m.name==='Silk Weave');
  const {controls:j,limbs,widen}=joints(root);
  if(!j.Hips||!j.Head||limbs.some(l=>!l.elbow||!l.knee))throw new Error('Wu Zu Mixamo skeleton is incomplete');
  const shader=createCustomShader3D(singleAtlas?silkWeave:bronze), u=shader.uniforms;
  let face;
  for(const m of asset.materials) {
    const portrait=m.name==='Jade Crown';
    m.shader=portrait?createCustomShader3D(bronze):shader;
    if(portrait){face=m.shader.uniforms;face[13]=1}
    m.normalScale=portrait?.566:.835;
    m.environmentIntensity=portrait?.06:.22;
    m.metallic=.68;
    m.roughness=portrait?1.19:1;
  }
  const chest=model.getObjectByName('mixamorig:Spine2'),skull=model.getObjectByName('mixamorig:Head');
  const ribs=new Float32Array(3),crown=new Float32Array(3);
  function trace(sight,eye,p,cover){
    chest.getWorldPosition(ribs);skull.getWorldPosition(crown);
    sight(eye,p,ribs,crown,cover);
  }
  function reveal(cover){
    // Two six-bit masks fit into the old portrait selector. No extra
    // texture, material, or duplicate draw of the skinned mesh is needed.
    u[13]=-(Math.round(cover.feet*63)*64+Math.round(cover.body*63));
    if(face)face[13]=1+cover.head;
  }
  const feet=['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(name=>{
    const joint=model.getObjectByName('mixamorig:'+name);
    return {joint,y:joint.getWorldPosition()[1]};
  });
  // Boots support a stride; during a roll the shoulders, back and hands
  // take over. Cache the skeleton probes once, including the topknot.
  const rollContacts=[...feet];
  function probe(name,y){
    rollContacts.push({joint:model.getObjectByName('mixamorig:'+name),y});
  }
  // The two long-robed skins have rear-facing toe tags and a narrower
  // back. Use the bind landmarks instead of assuming source side labels.
  const robe=feet[2].joint.getWorldPosition()[2]<feet[0].joint.getWorldPosition()[2];
  probe('Hips',robe?.175:singleAtlas?.23:.184);
  probe('Spine1',robe?.133:singleAtlas?.186:.299);
  probe('Spine2',robe?.133:singleAtlas?.194:.291);
  probe('Head',robe?.13:singleAtlas?.247:.188);
  probe('HeadTop_End',.05);
  for(const side of ['Left','Right']){
    probe(side+'Arm',robe?.113:.16);probe(side+'ForeArm',.101);
    probe(side+'Hand',.084);probe(side+'HandMiddle3',.04);
    probe(side+'Leg',.128);probe(side+'Toe_End',.05);
  }
  // Some atlases reverse the Mixamo side labels. Bind highlights to the
  // same physical hands as the pose, not the source's left/right tags.
  const palms=[limbs[1].palm,limbs[0].palm];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const action={profile:null,player:null};
  function boots(leftOut,rightOut){
    feet[0].joint.getWorldPosition(leftOut);
    feet[1].joint.getWorldPosition(rightOut);
  }
  const point=new Float32Array(3);
  let time=0, heading=0, walk=0, stride=0, fallen=0, disposed=false, lastTitle=true;
  let lastX=0,lastZ=0,lastPlayer=null,brake=0;
  let ahead=1,across=0,bank=0,landing=0,lastRoll=0,impact;
  function update(p,dt,{title=false,profile,hurt}={}) {
    if(disposed)return;
    const d=Math.max(0,Math.min(dt,.08));
    time+=d;
    const hit=title?0:clamp((p.hit||0)/.17);
    const dead=!title&&p.hp<=0;
    fallen=clamp(fallen+(dead?2.27:-7)*d);
    const fall=smooth(fallen);
    const roll=!title&&!dead&&p.dodge>0?clamp(1-p.dodge/(.28+DT)):0;
    const rollWeight=roll?Math.sin(PI*roll):0;
    const job=profile?.job??0;
    const defender=job===1||job===3||job===4;
    action.profile=profile;action.player=p;
    const ready=!title&&ultimateReady(action);
    const pulse=ready?.344+.128*Math.sin(5.79*time):0;
    // The first hit is immediate. All following motion is reconstructed
    // from the countdown, including after a reload during a technique.
    const casting=!title&&!dead&&!p.dodge&&p.ultimate>0&&job>=3;
    const t=casting?Math.max(0,ULT_DURATION-p.ultimate):ULT_DURATION;
    const cast=smooth((ULT_DURATION-t)/.317);
    const slam=job===3?1-smooth((t-.132)/.385):0;
    const ward=job===4?cast:0;
    const gather=job===5?cast*smooth((t-.035)/.28):0;
    const rake=job===5?cast-gather:0;
    const flurry=job===6?cast:0;
    const right=flurry*(1-smooth(Math.min(t,Math.abs(t-.30))/.136));
    const left=flurry*(1-smooth(Math.min(Math.abs(t-.15),Math.abs(t-.45))/.136));
    // The burst hits on its first simulation tick. Hold a planted stance
    // through hit stop, then recover at the elbows, spine and knees in turn.
    const age=title||casting||!p.skill ? .55 : Math.max(0,.55-p.skill);
    const power=1-smooth((age-.029)/.253);
    const recoil=smooth(age/.083)*(1-smooth((age-.091)/.232));
    const brace=1-smooth((age-.093)/.271);
    const combo=!title&&!casting&&p.attack?p.combo:0;
    const origin=combo?profile?.origin||0:0;
    const bow=origin===1,bolt=origin===2,rite=origin===3;
    // The release hand draws every shot. Palm strikes alternate sides.
    const hand=bow||combo===2?1:-1;
    const strike=origin?classSwing(action):p.riposte?bigSwing:swings[combo]||swings[1];
    const elapsed=combo?strike.duration-p.attack:0;
    const contact=strike.contact;
    // The hips load first. The shoulder overtakes them, and only then does
    // the elbow unfold. Use the attack countdown so the contact pose is
    // reconstructed even across skipped frames, a reload or impact freeze.
    const wind=clamp(elapsed/contact);
    const after=clamp((elapsed-contact)/(strike.duration-contact));
    const heavy=combo===3;
    const coil=combo?Math.sin(PI*clamp(wind/.88))*(heavy?1:.77):0;
    const snap=combo?smooth((wind-.34)/.66):0;
    const recover=1-smooth((after-.05)/.77);
    const sweep=snap*recover;
    // Hold the loaded leg through the first four ticks after contact.
    // Shoulders and fingers carry through independently, even on a miss.
    // Sampling the countdown keeps the same pose after a skip or hit stop.
    const release=clamp((elapsed-contact-.067)/(strike.duration-contact-.067));
    const planted=snap*(1-smooth(release/.86));
    const heave=sweep*(bow?1:rite?.82:heavy?1.11:.94);
    const pivot=combo?smooth((wind-.13)/.72)*(1-smooth(release/.8)):0;
    const spill=combo&&!reduced?Math.sin(PI*smooth(after/.64))*(heavy?1:.68):0;
    const trail=combo?smooth((wind-.53)/.47)*(1-smooth((after-.081)/.89)):0;
    const load=combo?Math.sin(PI*clamp(wind/.72)):0;
    const settle=combo?Math.sin(PI*smooth(release/.63)):0;
    const twist=bow?.49:bolt?.37:rite?.16:heavy?.79:.55;
    const hips=hand*(.45*coil-twist*pivot)+.312*power-.173*recoil+
      .804*(right-left)+.563*rake-.33*gather;
    const turn=hips+hand*((bow?.094:rite?.075:-.14)*spill-.074*settle);
    // Distance, not a held stick, advances the running cycle. A short stride
    // takes less distance at walking pace. Ignore resets, dashes and warps.
    const moving=!title&&!dead&&p.moving&&!p.dodge;
    const reset=lastPlayer!==p||lastTitle!==title;
    if(reset){
      walk=stride=brake=across=bank=landing=lastRoll=0;
      ahead=1;impact=undefined;
    }
    const target=title?(singleAtlas?.084:-.149)+.102*Math.sin(time*.47):p.angle;
    const yaw=target-heading;
    const turnGap=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    if(title||reset||combo||casting||p.dodge)heading=target;
    else heading+=turnGap*(1-Math.exp(-27*d));
    lastTitle=title;
    if(!hit)impact=undefined;
    else if(Number.isFinite(hurt))impact=hurt;
    // The impact carries the direction of travel, not the attacker's
    // position. Keep this world angle through hit stop and an early turn.
    const relative=impact==null?PI:impact-heading;
    const flinch=Math.sin(relative)*hit,kick=-Math.cos(relative)*hit;
    const dx=p.x-lastX,dz=p.z-lastZ;
    const distance=moving&&!reset?Math.hypot(dx,dz):0;
    lastX=p.x;lastZ=p.z;lastPlayer=p;
    if(d>0){
      const travel=distance<=Math.min(dt,.15)*11?distance:0;
      const length=Math.sqrt(clamp(travel/(7.5*d)));
      const previous=stride;
      stride+=(length-stride)*(1-Math.exp(-d*(length>stride?24:19)));
      brake=brake*Math.exp(-d*13)+Math.max(0,previous-stride);
      const blend=1-Math.exp(-20*d);
      if(length>0){
        walk+=travel*(2*PI/3.58)/length;
        const sx=Math.sin(heading),sz=Math.cos(heading);
        ahead+=((dx*sx+dz*sz)/travel-ahead)*blend;
        across+=((dx*sz-dz*sx)/travel-across)*blend;
      }
      // Counterbalance a hard change of direction. A short follow-through
      // at the knees absorbs the dash without delaying a queued counter.
      const corner=moving?Math.sin(turnGap)*stride:0;
      bank+=(corner-bank)*(1-Math.exp(-14*d));
      landing=landing*Math.exp(-d*16)+Math.max(0,lastRoll-rollWeight)*.64;
      lastRoll=rollWeight;
    }
    const pace=stride*(1-.62*brace-.77*cast);
    const driveLegs=roll||pace<.0001?0:pace*smooth((ahead-.2)/.69);
    if(roll)rollPose(j,limbs,widen,roll);
    else{
      const runPhase=walk*6/PI;
      const counterSwing=Math.cos(walk-.47)*driveLegs;
      const stridePhase=Math.sin(walk)*pace;
      const swing=stridePhase*ahead,shift=Math.cos(walk)*pace;
      const sweepStep=stridePhase*across;
      const tilt=bank+.41*across*pace;
      const plant=pivot*(1-.64*pace);
      const anchor=(hand>0?.32:heavy?.26:.172)*plant*(rite?.62:bolt?.8:1);
      const transfer=.14*load-.12*pivot+.147*settle+.27*brake;
      const inhale=Math.sin(time*2.245)+.173*Math.sin(time*4.291);
      const rest=(1-stride)*(1-fall)*(1-cast);
      const poised=job&&!combo&&(title||!p.skill)?rest*(title?.64:1):0;
      const charged=ready?poised:0;
      // Wind the arms into each discipline's opening silhouette at full
      // valor. Stand down while running, dodging or making another strike.
      const prayer=ward+(job===4?.65*charged:0);
      const lowGuard=job===3?charged:0;
      const spreadGuard=job===5?charged:0;
      const highGuard=job===6?charged:0;
      const idle=rest*Math.sin(time*.791);
      const stance=title?.085:.176;
      const dip=transfer+.36*landing+(.218+(heavy?.078:0))*planted+.532*brace+.097*power+(defender?.118:.057)*poised+
        .1*charged+.182*lowGuard+1.807*slam+.236*cast+.098*(left+right);
      const push=.218*power-.103*recoil+1.035*slam-.093*prayer+.209*rake-.11*gather+.214*flurry;
      j.Hips(.028*pace+.081*driveLegs+.414*slam+.121*plant-.08*brake,-.094*counterSwing+.179*hips-.093*rest+hand*(.111*load-.081*pivot)-.129*tilt,.034*shift+.021*idle-.052*tilt);
      j.Spine(.083*pace*ahead+.049*driveLegs+.108*heave-.073*coil+.103*brake-.128*kick+.43*push,.306*turn+.141*counterSwing,.017*shift-.096*tilt-.083*flinch);
      j.Spine1(.052*pace+.013*inhale+.29*push+.084*landing,.326*turn+.133*counterSwing-.153*flinch,.044*turn-.092*tilt);
      j.Spine2(.063*pace+.118*heave-.21*kick-.096*settle+.074*spill+.019*inhale+.28*push,.406*turn+.172*rest+.116*tilt,-.042*shift+.06*turn-.197*flinch);
      j.Neck(-.093*pace-.074*driveLegs+.08*hit-.37*push-.35*slam,-.251*turn-.08*counterSwing,0);
      j.Head(-.061*pace+.021*inhale-.056*rest+.171*fall-.18*push-.058*spill,-.44*turn-.098*counterSwing-.19*rest+.081*idle+(title?.263:0)+.18*bank,-.029*idle+.128*tilt+.072*flinch);

      for(const limb of limbs) {
        const s=limb.sign, active=s===hand;
        const cycle=limb.run;
        if(driveLegs)runFrame(cycle,runPhase+(s>0?0:6));
        // Draw to the cheek, project a high open palm, or sweep both hands
        // apart to release the spirit ring. The front hand owns the contact.
        const pull=active?coil:0, reach=active?heave:rite?.71*sweep:.106*sweep;
        const follow=active||rite?trail:0;
        const guardLift=active||rite?0:.59*coil+.69*pivot+.24*settle;
        const draw=bow&&!active?smooth((wind-.12)/.78)*(1-smooth(after/.72)):0;
        const aim=bow&&active?(heavy?.36:combo===2?.19:.265)*sweep:0;
        const palm=bolt&&active?sweep:0;
        const fan=rite?trail:0;
        const bend=s>0?.14:.074;
        const blow=s<0?right:left;
        const lead=(s>0)===defender;
        const guardHand=job===4&&ready?0:poised;
        const raise=guardHand*(lead?.265:.034)+.27*lowGuard+.179*spreadGuard+highGuard*(lead?.345:.205);
        limb.shoulder(.047*inhale,-s*(.164*(active?pivot:reach)-.091*pull+.094*power+.167*blow+.138*prayer),s*(.029*inhale+.077*power+.09*cast));
        const running=1-clamp(pull+reach+power+cast+draw+guardLift);
        // The wide A-pose skins have their forearms splayed even after
        // lowering the shoulder. Draw them back inside the line of travel.
        const pump=limb.lower?driveLegs*running:0;
        const thrust=(s<0?1.521:.683)*power, guard=s>0?.641*power:0;
        const drive=raise+1.669*slam+.47*prayer+.72*rake+.88*gather+.243*flurry+1.28*blow;
        const spread=(defender?.116:.046)*guardHand+.194*lowGuard+.477*spreadGuard-
          .153*slam-.068*prayer+.983*rake+.186*gather+.304*flurry;
        const fold=guardHand*(lead?.338:.157)+.13*lowGuard+.11*spreadGuard+.603*highGuard+
          1.531*prayer+.205*rake+.947*gather+
          .79*(flurry-blow);
        limb.arm(.11*rest+(cycle[3]-.354)*driveLegs*running-.432*pull-1.364*reach-.286*guardLift-.29*palm-.13*fan-.49*draw-aim-thrust+.21*recoil+.28*fall-drive,
          s*(-.24*pump+.16*pull+.014*reach+.051*shift+.126*power-.314*prayer-.45*gather-.50*slam-.73*draw),
          s*(-.077-limb.lower-.075*pump+.023*idle+.514*pull+.114*reach+.41*power+.31*fan+.51*draw+spread-.102*sweepStep)+.13*tilt-.17*flinch);
        limb.elbow(-bend-.071*inhale-(.734*(pace-driveLegs)+(cycle[4]-bend)*driveLegs)*running-.964*pull-.13*follow-.81*guardLift-.194*settle-1.32*draw+.091*palm-.436*recoil-guard-fold,
          -s*(.091+.204*pace*running+.111*reach+.986*prayer+.842*gather),-s*(.042+.34*pump+.217*pull+.702*prayer+.372*gather+1.42*draw));
        limb.wrist(-.023*inhale+.058*pace-1.097*prayer-.63*palm-.35*fan+(active?.19*spill:0),-s*(.119+.316*power-.143*prayer),-s*(.114*follow+.137*power-1.187*prayer));
        const fist=clamp(.79*pull+follow+.64*guardLift+brace+cast-prayer+.35*guardHand+.49*charged-.91*fan-.96*palm);
        const curl=.096+.246*pace+.739*fist;
        grip(limb,fist,curl);
        // The advancing foot rises during wind-up. At contact its heel
        // settles and the rear knee compresses to carry the return.
        const knee=(.72*Math.max(0,s*shift)+.12*pace+stance)*(1-driveLegs)+dip+
          (active?.23*load:.23*plant)+.16*settle;
        const step=active?-anchor:anchor*.71;
        // Step out farther than the trailing foot closes. Keep both boots
        // on their own side of the centreline during a held lateral attack.
        const shuffle=.164*sweepStep+.069*Math.abs(sweepStep);
        const open=.003+.067*planted+.159*brace+.049*poised+.145*cast+.103*slam+shuffle+(title?0:widen);
        limb.leg(step-.726*s*swing*(1-driveLegs)+(cycle[0]-.109)*driveLegs-.47*knee+.151*s*rest-.23*fall-.827*slam,.087*s,s*(open+.417*slam));
        limb.knee(knee+cycle[1]*driveLegs+.541*fall);
        limb.ankle(-step+.61*s*swing*(1-driveLegs)+(cycle[2]-cycle[0]-cycle[1])*driveLegs-.53*knee-.139*s*rest-.41*fall+.064*slam,0,-s*open);
        limb.toes(.079*swing*s*(1-driveLegs));
      }
    }
    // Reproject the lowest ankle or toe onto the terrace after a step.
    // Only the root is offset. Horizontal displacement belongs to the sim.
    root.setPosition(title?0:p.x,0,title?56:p.z);
    root.setRotation(0,heading,0);
    let base=roll?-1.2:-.32-.511*slam;
    for(const foot of roll?rollContacts:feet)base=Math.max(base,foot.y-foot.joint.getWorldPosition(point)[1]);
    if(driveLegs){
      // The body clears the ground between supports. Pinning the lower
      // boot throughout the cycle would pull the pelvis down in flight.
      const suspension=.5-.5*Math.cos(2*walk-1.11);
      base+=driveLegs*Math.max(0,-.167+.178*suspension-base);
    }
    body.setRotation(0,-PI/2,fall*1.385);
    root.setPosition(title?0:p.x,(1-fall)*(base+.027*rollWeight)+.134*fall,title?56:p.z);
    const striking=hand===1?1:0;
    const counter=!!combo&&p.riposte;
    u[3]=(!counter?coil+sweep:0)+.981*power+.605*cast+.39*right;
    u[7]=(counter?coil+sweep:rite?.84*sweep:0)+.815*power+.605*cast+.39*left;
    if(u[3])u.set(palms[striking].getWorldPosition(point),0);
    if(u[7])u.set(palms[counter?striking:1-striking].getWorldPosition(point),4);
    u[8]=Math.sin(heading);u[9]=Math.cos(heading);u[10]=time;
    u[11]=roll?-rollWeight:clamp((robe?.49:.85)*stride+.36*heave+.54*power+.75*cast+.15*pulse)*(1-fall);
    // Positive = lightning surge. Negative = both palms take the seal colour.
    u[12]=brace-cast;
    u[14]=job;
    u[15]=pulse+cast*(1.21+.36*Math.cos(t*31));
    for(const m of asset.materials) {
      m.emissive[0]=hit*.361+.051*sweep;
      m.emissive[1]=hit*.083+.006*power;
      m.emissive[2]=hit*.046+.016*power;
    }
  }
  function dispose() {
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    asset.dispose();
  }
  scene.addChild(root);
  return {root,update,boots,trace,reveal,dispose,setVisible(visible){
    if(visible){if(!disposed&&!root.parent)scene.addChild(root)}
    else root.removeFromParent();
  }};
}
