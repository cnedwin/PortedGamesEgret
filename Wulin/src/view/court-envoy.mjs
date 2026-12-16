// Two handcarts joined by a reversible drawbar. All coordinates are local
// to the leading cart, on the flat strip south of the gate.
import { Object3D, InstancedMesh3D, quatFromEuler } from '@egret/engine/world3d';
import { SECT_BY_ID } from '../data/sects.mjs';
import { regionOf } from './seat-region.mjs';
import { shadows } from './seat-garden.mjs';
import { BOX, ROD, TAPER, beam, build, grad, hexOf, mix, model, shade, TOON } from './shapes.mjs';

const wood=0x68361e,iron=0x342a2a,brass=0xe1b063,cream=0xffedbf,red=0xae2921;
const radius=.423, spacing=3.74, carts=[0,spacing], signs=[-1,1];
const dock=41,run=16.3;
const raised=new Set(['wudang','huashan','kunlun','quanzhen','tangmen']);
const axles=carts.flatMap(z=>signs.map(s=>z+s*.73));

function wheelPair(low){
  const parts=[],n=low?16:24,half=Math.PI/n;
  const r=radius*Math.cos(half)-.048;
  for(const s of signs){
    const x=s*.815;
    parts.push([ROD,[x,0,0],[.113,.204,.113],brass,[0,0,Math.PI/2]]);
    if(!low)parts.push([ROD,[x+s*.11,0,0],[.063,.04,.063],iron,[0,0,Math.PI/2]]);
    for(let j=0;j<n;j++){
      const a=j*half*2;
      parts.push([BOX,[x,r*Math.cos(a),r*Math.sin(a)],[.096,.096,2*radius*Math.sin(half)],j%4?iron:wood,[a,0,0]]);
    }
    for(let j=0;j<(low?4:6);j++)
      parts.push([BOX,[x,0,0],[.058,.74,.046],j?wood:brass,[j*Math.PI/(low?4:6),0,0]]);
  }
  return build(parts);
}

// Embroidered linework in the hanging silk's local frame. The same
// stitches read on either side, without a dynamic canvas or text atlas.
const crests={
  shaolin:['4846','2611','6671','1140','4071','1601','1606','3676','3673'],
  wudang:['0818','1878','0525','5575','0272'],
  emei:['1402','0240','4082','8274','1425','2540','4074','2548','4874'],
  huashan:['0036','3652','5287','3185'],
  gaibang:['0048','4880','4250','2142','4252'],
  mingjiao:['0612','1240','4072','7286','8624','2447','4762'],
  kunlun:['0448','4884','0440','4084','4840','0484'],
  caobang:['0022','2240','4062','6280','0426','2644','4466','6684'],
  yaowang:['4045','4517','1723','2342','4286','8682','8240'],
  chongsheng:['1015','4048','7075','0080','0525','3868','6585'],
  quanzhen:['0171','2448','4857','5774','7434','3426','2638'],
  tangmen:['4084','8448','4804','0440','2446','4664','6442','4224']
};
function standard(parts,guest,colour){
  const pole=[.626,0,.915],turn=.81,cs=Math.cos(turn),sn=Math.sin(turn);
  const at=(u,y)=>[pole[0]-u*cs,y,pole[2]+u*sn];
  const band=(u,y,w,h,d,c)=>parts.push([BOX,at(u,y),[w,h,d],c,[0,turn,0]]);
  parts.push([ROD,at(0,2.18),[.043,3.08,.043],wood],
    [TAPER,at(0,3.8),[.098,.23,.098],brass]);
  band(.485,3.56,1.34,.07,.07,wood);
  if(!guest){
    band(.34,3.22,.66,.61,.031,red);
    band(.34,3.22,.35,.35,.042,brass);
    band(.34,3.22,.16,.16,.053,iron);
    return;
  }
  const gold=0xf7d686,hem=shade(colour,.51);
  band(.55,2.81,1,1.46,.032,grad(colour,.77,1.2));
  for(const s of signs){
    band(.55+s*.452,2.81,.034,1.44,.047,gold);
    band(.55,2.81+s*.605,.91,.037,.048,gold);
    band(.55+s*.374,2.015,.23,.24,.035,hem);
    band(.55+s*.374,1.887,.17,.038,.035,gold);
  }
  const point=(u,v)=>at(.55+(u-4)*.078,2.81+(v-4)*.084);
  for(const [x,y,u,v] of crests[guest])
    parts.push(beam(point(x,y),point(u,v),.058,cream,BOX));
}

function carriage(host,guest,reply,low){
  const parts=[],region=regionOf(guest??host);
  const silk=guest?hexOf(SECT_BY_ID[guest].color):region.border;
  const trim=mix(silk,iron,.43),edge=region.accent;
  const box=(x,y,z,w,h,d,c,angle=0)=>parts.push([BOX,[x,y,z],[w,h,d],c,[0,0,angle]]);
  for(const z of carts){
    box(0,.622,z,1.38,.157,2.46,grad(wood));
    box(0,.691,z,1.43,.021,2.5,brass);
    if(low)box(0,.718,z,1.407,.034,2.43,0xac6c36);
    else for(let n=-3;n<=3;n++)box(0,.718,z+.349*n,1.407,.034,.34,n%2?0x90502a:0xa76637);
    for(const s of signs){
      box(s*.51,.513,z,.121,.133,2.57,wood);
      box(0,radius,z+s*.73,1.67,.13,.11,iron);
      box(s*.646,.939,z,.085,.138,2.4,trim);
      for(const t of signs)box(s*.646,.858,z+t*1.12,.099,.43,.117,brass);
      const end=z?1:-1;
      box(s*.46,.637,z+end*1.76,.086,.102,1.18,wood);
      box(s*.46,.647,z+end*2.22,.105,.12,.268,trim);
    }
  }
  box(0,.62,spacing/2,.16,.124,1.5,wood);
  for(const z of [1.29,spacing-1.29])box(0,.62,z,.36,.2,.14,brass);

  function chest(z,y,w,d,h,c){
    box(0,y+h/2,z,w,h,d,grad(c,.68,1.17));
    box(0,y+h-.061,z,w+.045,.132,d+.045,shade(c,1.23));
    for(const s of signs)box(0,y+h/2,z+s*d*.324,w+.063,h+.051,.059,brass);
    box(0,y+h-.134,z,.17,.2,d+.068,brass);
    if(!low)for(const side of signs){
      box(side*(w*.5+.025),y+h-.135,z,.046,.137,.23,brass);
      box(side*(w*.5+.052),y+h-.155,z,.015,.051,.041,iron);
    }
  }
  chest(-.422,.736,1.115,1.21,.572,trim);
  chest(.665,.736,1.04,.794,.418,wood);
  if(reply==='aid'){
    chest(-.422,1.339,.986,.888,.441,red);
    box(0,1.794,-.422,.105,.052,.904,cream);
    for(const s of signs)box(s*.12,1.86,-.422,.294,.074,.11,brass,s*.43);
  }else if(reply==='explore'){
    box(0,1.36,-.422,.904, .052,1.01,cream);
    for(const s of signs)parts.push([ROD,[0,1.444,-.422+s*.49],[.07,1.04,.07],brass,[0,0,Math.PI/2]]);
    for(let i=0;i<6;i++)box(.17*Math.sin(i),1.394,-.7+i*.105,.056,.018,.061,red);
  }else{
    for(const x of [-.29,0,.29])parts.push([ROD,[x,1.473,-.422],[.139,1.055,.139],x?cream:edge,[Math.PI/2,0,0]]);
    for(const z of [-.72,-.13])box(0,1.612,z,.88,.036,.085,red);
  }
  standard(parts,guest,silk);

  // Lacquer jars and a bowed, striped canvas over the second cart.
  for(const s of signs)for(const d of signs){
    const x=s*.286,z=spacing+d*.48;
    const glaze=d===s?0x874224:0x235350;
    parts.push([TAPER,[x,.899,z],[.26,.33,.26],grad(glaze,1,.54),[Math.PI,0,0]],
      [TAPER,[x,1.192,z],[.26,.26,.26],grad(glaze,.99,1.32)],
      [ROD,[x,1.354,z],[.155,.093,.155],red]);
    if(!low)parts.push([ROD,[x,1.302,z],[.178,.046,.178],brass]);
    box(s*.609,1.43,spacing+d*.937,.069,1.409,.069,wood);
    if(!low)box(s*.609,2.041,spacing+d*.937,.094,.102,.094,brass);
  }
  for(const side of signs){
    box(0,2.071,spacing+side*.937,1.265,.073,.077,wood);
    box(side*.714,1.979,spacing,.094,.103,2.36,trim);
  }
  const panels=low?6:10;
  for(let i=0;i<panels;i++){
    const a=(i-(panels-1)/2)*2.48/panels;
    const x=.798*Math.sin(a),y=1.657+.798*Math.cos(a);
    const width=1.643*Math.tan(1.24/panels);
    box(x,y,spacing,width,.058,2.266,i%2?mix(silk,cream,.28):silk,-a);
    for(const s of signs)box(x,y,spacing+s*1.124,width,.091,.074,edge,-a);
  }
  return model(parts,TOON,false);
}

/** Refresh the manifest only when the campaign changes. Animation is
 * absolute in local time so that previews and skipped frames cannot drift. */
export function createCourtEnvoy(scene,low=false){
  const root=new Object3D(),q=new Float32Array(4);
  let wheels,body,host,guest,reply,lastZ,disposed=false;
  root.visible=false;
  scene.addChild(root);
  function setVisit(owner,visitor,answer){
    if(disposed)return;
    const next=SECT_BY_ID[visitor]?.id;
    if(!next)answer=undefined;
    if(owner===host&&next===guest&&answer===reply)return;
    host=owner;guest=next;reply=answer;
    root.visible=false;
    if(body){
      root.removeChild(body);
      body.geometry.dispose();
      body=null;
    }
  }
  function update(hour,still=false){
    if(disposed)return;
    root.visible=!!host&&hour>=12&&hour<17;
    if(!root.visible)return;
    if(!wheels){
      wheels=new InstancedMesh3D(wheelPair(low),TOON,axles.length);
      wheels.pickable=wheels.castShadow=false;
      wheels.receiveShadow=true;
      root.addChild(wheels);
      shadows(root,[...carts.map(z=>[0,z,1.24,1.71,.012,.91]),
        ...axles.flatMap(z=>signs.map(s=>[s*.815,z,.226,.372,.013,1]))]);
    }
    if(!body){
      body=carriage(host,guest,reply,low);
      body.pickable=false;
      root.addChild(body);
      lastZ=undefined;
    }
    const t=still?0:Math.max(0,Math.abs(hour-14.5)-1.15)/1.35;
    const z=dock+run*t*t*(3-2*t);
    if(lastZ===z)return;
    lastZ=z;
    root.setPosition(-1.04,raised.has(host) ? .0795 : 0,z);
    quatFromEuler(q,(z-dock)/radius,0,0);
    for(let i=0;i<axles.length;i++)wheels.setTransformAt(i,[0,radius,axles[i]],q,1);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    scene.removeChild(root);
    body?.geometry.dispose();
    wheels?.geometry.dispose();
    root.removeChildren();
    body=wheels=null;
  }
  return {setVisit,update,dispose};
}
