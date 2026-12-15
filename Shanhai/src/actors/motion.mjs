// Joint angles are offsets in character space (+Z forward, +Y up).
// The special creatures use aligned bones. Mixamo's local axes vary per
// joint, so rotate the bind pose in character space before going local.
import {mat4Decompose,quatFromEuler,quatMultiply} from '@egret/engine/world3d';
const clamp=t=>Math.max(0,Math.min(1,t));

const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const noop=()=>{};
function poseControl(bone,mixamo){
  if(!bone)return noop;
  if(!mixamo)return (x,y=0,z=0)=>bone.setRotation(x,y,z);
  const parent=new Float32Array(4), bind=new Float32Array(4), q=new Float32Array(4);
  mat4Decompose(bone.parent.matrixWorld,new Float32Array(3),parent,new Float32Array(3));
  quatMultiply(bind,parent,bone.quaternion);
  parent[0]*=-1;parent[1]*=-1;parent[2]*=-1;
  return (x,y=0,z=0)=>{
    quatFromEuler(q,x,y,z);
    quatMultiply(q,q,bind);
    quatMultiply(q,parent,q);
    bone.setQuaternion(q[0],q[1],q[2],q[3]);
  };
}

// The first beat follows the combat clock. Later rings can continue after
// the attacker's recovery, so remember the remaining hazard times too.
function schedule(m,e,s){
  m.move=e.moveNo??0;
  m.stage=e.phase;
  m.duration=e.windupMax||e.windup||0;
  m.shape='circle';
  const times=m.beats;
  times.length=0;
  times.push(m.duration);
  if(s.hazards)for(const h of s.hazards){
    if(h.source!==e.id||h.tide||!h.duration)continue;
    if(h.duration===m.duration)m.shape=h.lightning?'bolt':h.kind;
    if(!times.includes(h.duration))times.push(h.duration);
  }
  times.sort((a,b)=>a-b);
}

function cue(m,e,s){
  m.blow=m.charge=m.echo=m.load=m.follow=0;
  if(e.hp<=0){m.move=null;return;}
  if(e.windup||e.attack){
    if(m.move!==(e.moveNo??0)||m.duration!==e.windupMax||m.stage!==e.phase)schedule(m,e,s);
    m.lastTime=s.time;
    m.elapsed=e.windup?m.duration-e.windup:m.duration+.4-e.attack;
  }else if(m.move==null||m.stage!==e.phase||m.move!==(e.moveNo??0)||m.elapsed<m.duration){
    m.move=null;
    return;
  }
  const elapsed=m.elapsed+s.time-m.lastTime;
  if(elapsed>m.beats[m.beats.length-1]+.36){m.move=null;return;}
  const first=m.beats[0];
  if(first>0)m.charge=smooth(elapsed/(.74*first))*(1-smooth((elapsed-first+.146)/.146));
  // Weight arrives at the rear leg before the arms lift. The loose end
  // of a tail, wing or mane only snaps after the damage tick.
  if(first>0)m.load=smooth(elapsed/(.40*first))*(1-smooth((elapsed-first+.24)/.18));
  m.follow=smooth((elapsed-first+.035)/.119)*(1-smooth((elapsed-first-.091)/.24));
  for(let i=0;i<m.beats.length;i++){
    const age=elapsed-m.beats[i];
    const weight=smooth((age+.121)/.119)*(1-smooth(age/.355));
    if(i===0)m.blow=weight;
    else m.echo=Math.max(m.echo,weight);
  }
}

export function makeMotion(kind,mixamo,root,pivot,model){
  const nodes=Object.create(null), controls=Object.create(null);
  model.traverse(n=>{if(n.name)nodes[n.name.replace(/^mixamorig:?/i,'')]=n;});
  const rotate=name=>controls[name]??(controls[name]=poseControl(nodes[name],mixamo));
  const anchors=mixamo?['RightFoot','LeftFoot','LeftToeBase','RightToeBase']:
    kind==='kui'?['Hoof']:kind==='turtle'?['ForeLeft','ForeRight','HindLeft','HindRight']:[];
  const contacts=anchors.map(n=>nodes[n]).filter(Boolean).map(bone=>({bone,y:bone.getWorldPosition()[1]}));
  const point=new Float32Array(3);
  const pose=mixamo?walker(kind,rotate,nodes):beast(kind,rotate,nodes);
  const m={reset,apply,beats:[],move:null,phase:0};
  function reset(e){
    m.move=null;
    const id=String(e.id);
    let seed=0;
    for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))&1023;
    m.phase=seed*.837;
  }
  function apply(e,s,walk,stride,hit,death,contact,heading,travel){
    cue(m,e,s);
    m.t=s.time+m.phase;
    m.walk=walk;
    m.stride=stride;
    m.ahead=travel?.ahead??1;
    m.across=travel?.across??0;
    m.gait=Math.sin(walk)*stride;
    m.sway=Math.cos(walk)*stride;
    // Contact normals point away from the player's fist. Convert to the
    // actor's space so a flank hit folds the torso instead of moving its
    // footprint or interrupting an already committed attack.
    const local=contact?contact.angle-heading:Math.PI;
    const weight=contact?.riposte?1.32:contact?.combo===3||contact?.ultimate?1.12:.8;
    const reaction=hit*weight*(1-.68*Math.max(m.charge,m.blow));
    m.hit=hit;
    m.side=Math.sin(local)*reaction;
    m.back=-Math.cos(local)*reaction;
    m.death=death;
    let height=pose(m,e);
    if(contacts.length){
      // Re-seat the planted foot after bending a knee. Only the display
      // pivot moves, so collisions and the ring on the floor remain fixed.
      pivot.setPosition(0,0,0);
      let correction=-.4;
      for(const contact of contacts){
        const y=contact.bone.getWorldPosition(point)[1]/root.scale[1];
        correction=Math.max(correction,contact.y-y);
      }
      height+=Math.min(.42,correction);
    }
    pivot.setPosition(0,height,0);
  }
  return m;
}

function walker(kind,rotate,nodes){
  const brute=kind==='brute', seer=kind==='archer';
  const hips=rotate('Hips'),back=rotate('Spine'),waist=rotate('Spine1'),chest=rotate('Spine2');
  const neck=rotate('Neck'),head=rotate('Head');
  const sides=['Left','Right'].map((name,i)=>{
    const sign=i? -1:1, arm=nodes[name+'Arm'],elbow=nodes[name+'ForeArm'];
    const a=arm?.getWorldPosition(), b=elbow?.getWorldPosition();
    const angle=a&&b?Math.atan2(sign*(b[0]-a[0]),a[1]-b[1]):.37;
    const turn=k=>rotate(name+k);
    return {sign,angle,blade:turn('Shoulder'),arm:turn('Arm'),elbow:turn('ForeArm'),
      hand:turn('Hand'),thigh:turn('UpLeg'),knee:turn('Leg'),ankle:turn('Foot')};
  });
  return (m,e)=>{
    const {t,sway,stride,charge:q,blow:b,hit,death,side,back:recoil,load,follow}=m;
    const gait=m.gait*m.ahead;
    const slide=m.across*stride;
    const breath=Math.sin(t*2.81), tilt=Math.sin(t*1.75);
    const hand=e.moveNo%2?1:-1, free=1-Math.max(q,b);
    const rush=m.shape==='line'&&!seer;
    // On a true interruption the casting arm drops and the head hangs
    // until recovery. A light hit never hides a live warning.
    const stagger=e.windup||e.hp<=0?0:smooth(((e.stun||0)-.046)/.23)*(1-.62*hit);
    const twist=(brute?.032*tilt:(seer?.27:.49)*hand*(q-b))-.23*side-.19*slide;
    const lean=(seer?.03:brute?.11:.17)+stride*m.ahead*.115+death*.44+
      (brute?.53:.29)*b-(brute?.28:.16)*q-(brute?.17:.29)*recoil+.104*follow+(rush?.22:0)*load+.234*stagger;
    hips(.1*lean,.112*gait-.16*twist+.105*hand*load,.031*sway-.047*slide);
    back(.31*lean,.39*twist-.073*gait,.028*sway-.059*slide);
    waist(.28*lean+.023*breath,.27*twist-.091*gait,.079*twist-.118*side);
    chest(.31*lean+.016*breath,.51*twist-.14*gait,.047*twist-.16*side);
    neck(-.42*lean-.108*recoil,-.31*twist,.066*side);
    head(-.23*lean+.038*breath+.17*death+.343*stagger,.092*tilt-.34*twist,.06*tilt-.084*side+.106*tilt*stagger);
    for(const l of sides){
      const sign=l.sign,front=sign===hand;
      const active=front||brute||seer;
      const pull=active?q:q*.32, push=active?b:b*.15;
      // Twin fists overhead telegraph a stone slam. The line charge
      // instead draws a shoulder back with one arm shielding the face.
      const lift=seer?1.14:brute?rush?(front?.48:1.13):2.11:.92;
      const open=seer?.56:brute?.315:.301;
      const reach=seer?1.33:brute?.892:1.28;
      l.blade(-.112*pull,-.104*sign*push,sign*.089*pull-.089*slide);
      l.arm(.036+(brute?.34:.52)*gait*sign*free-lift*pull-reach*push-.27*hit-.141*sign*side,
        sign*(.078*tilt+.17*push-.22*pull),sign*(open-l.angle+.035*breath+(seer?.63:.25)*pull-.08*push-.171*stagger));
      l.elbow(-.25-.213*stride*free-(seer?.42:.77)*pull-.11*push-.033*breath-.192*follow,-sign*(.09+.11*pull));
      l.hand(.079*breath-.189*pull+.143*follow,.25*sign*pull,sign*.16*push);
      const bend=(brute?.321:.182)+.62*Math.max(0,sign*sway)+.18*stride+
        (brute?.57:.31)*push+.19*pull+(front?.086:.26)*load+.113*follow+.98*death+.29*stagger;
      const shuffle=m.gait*m.across;
      const spread=(brute?.105:.062)+.048*(b+q)+.167*shuffle+.071*Math.abs(shuffle);
      const step=(brute?.43:.54)*sign*gait;
      l.thigh(-step-.48*bend+.089*sign*free,.073*sign,sign*spread);
      l.knee(bend);
      l.ankle(step*.84-.52*bend-.086*sign*free,0,-sign*spread);
    }
    return .033;
  };
}

function beast(kind,rotate,nodes){
  const body=rotate('Body'),neck=rotate('Neck'),head=rotate('Head');
  if(kind==='kui'){
    const jaw=rotate('Jaw'),mane=rotate('Mane'),leg=rotate('Leg'),hoof=rotate('Hoof');
    const left=rotate('DrumL'),right=rotate('DrumR');
    return (m,e)=>{
      const {t,gait,stride,shape,charge:q,blow:b,echo,death}=m;
      const phase=(e.phase||1)-1;
      const breath=Math.sin(t*(2.41+.137*phase)),shift=Math.sin(t*1.72);
      const line=shape==='line', ring=shape==='ring', call=shape==='bolt';
      const leap=(1-Math.cos(m.walk))*.5*stride;
      // Kui sinks onto his single hoof before the drum stroke. Ring,
      // charge and lightning keep distinct silhouettes throughout.
      const progress=e.windup&&m.duration>0?clamp(m.elapsed/m.duration):0;
      const sink=Math.sin(Math.PI*smooth(progress/.61));
      const brace=smooth((progress-.44)/.30)*(1-smooth((progress-.78)/.22));
      // The drums carry on after the hoof plants. Let the head catch up
      // first and the mane fall last, without disturbing the hoof anchor.
      const age=.4-(e.attack||0);
      const recover=smooth((age-.10)/.123)*smooth((.40-age)/.174);
      const drag=m.follow-.58*recover;
      const bow=.049*breath+.069*gait+.023*phase-.102*m.back+.323*death
        +.132*sink+(call?-.07:line?.097:-.041)*brace
        +(line?.12:call?-.321:-.183)*q+(line?.31:ring?.22:.366)*b+.084*echo-.071*recover;
      const roll=.044*shift+.049*gait+(line?.073:0)*(q-b)-.064*m.side;
      const twist=.059*shift+(ring?.243:line?.041:.092)*(q-b);
      body(bow,twist,roll);
      leg(-.78*bow+.111*gait,-.61*twist,-.76*roll);
      hoof(-.22*bow-.117*gait,-.39*twist,-.24*roll);
      nodes.Leg?.setScale(1,1-.179*sink-.112*q-.132*b-.06*echo-.147*death+.047*leap+.013*breath,1);
      neck(-.076-.026*breath-.112*m.back+(call?-.163:line?.082:-.137)*q+.081*b,-.34*twist-.094*m.side,-.46*roll-.066*m.side);
      head(-.178+.055*shift-.081*q-.095*b-.163*echo+.106*drag-.064*m.back,
        .073*Math.cos(t*2.03)-.46*twist-.103*m.side,.033*shift-.089*m.side);
      jaw(.051+.031*breath+.43*q+.32*b+.22*echo+.065*phase+.078*m.follow);
      mane(.091*Math.sin(t*4.7)+.208*q-.25*drag,.147*gait+.133*shift+.136*m.side,.055*breath);
      const rumble=.023*breath+.07*q-.094*b+.075*echo+.12*sink-.16*brace+.099*drag;
      const shake=.036*Math.sin(t*19)*(q+b+echo);
      left(rumble+shake,.037*shift-.106*q,.061*q-.041*b+shake+.092*brace-.078*Math.max(0,-m.side));
      right(rumble-shake,.037*shift+.106*q,-.061*q+.041*b+shake-.092*brace+.078*Math.max(0,m.side));
      return .025+.36*leap+(ring?.41:call?.25:line?.045:.336)*brace;
    };
  }
  const tail=rotate('Tail'),tip=rotate('TailTip');
  if(kind==='turtle'){
    const feet=['ForeLeft','ForeRight','HindLeft','HindRight'].map((name,i)=>({
      pose:rotate(name), side:i%2?-1:1, end:i<2?1:-1
    }));
    return (m,e)=>{
      const {t,gait,sway,charge:q,blow:b,echo,hit,death}=m;
      const snap=m.shape==='line', breath=Math.sin(t*2.26);
      const rake=snap?.213*(m.load-b):0;
      body(.017*breath-.079*q+.098*b-.069*m.back,.072*gait+rake,.029*sway+.069*echo-.087*m.side);
      neck((snap?-.382:-.286)*q+.369*b-.117*m.back+.038*breath,-.066*gait-.156*m.side-.72*rake);
      head(-.102*breath-.139*q+.154*b+.082*echo,.129*Math.sin(t*1.58),.106*m.side);
      tail(-.102*breath-.229*q,.375*Math.sin(t*3.41)+.247*gait);
      tip(-.106*breath,.58*Math.sin(t*3.41-1.14)-.28*m.follow);
      for(const f of feet){
        const swing=f.side*f.end*gait;
        f.pose(-.46*swing+.13*b*f.end,-.183*f.end*gait,f.side*(.096*Math.max(0,f.side*f.end*sway)+.176*q+.29*death));
      }
      return .041+(snap?.092:.219)*q+.105*Math.abs(gait)+.076*b-.037*m.follow;
    };
  }
  const wing=kind==='wing', dorsal=rotate('Dorsal');
  const sides=['Left','Right'].map((side,i)=>({
    fin:rotate((wing?'Wing':'Fin')+side),end:rotate('Tip'+side),sign:i?-1:1
  }));
  return (m,e)=>{
    const {t,gait,stride,charge:q,blow:b,echo,hit,death}=m;
    const frenzy=e.phase===2?1:0;
    const phase=t*(wing?5.04:3.84)+m.walk*.32;
    const swim=Math.sin(phase),wake=Math.sin(phase-.74);
    const circle=m.shape==='ring', arc=m.shape==='line';
    const surge=b+.39*echo;
    const bank=(arc?.198:circle?-.152:.065)*(m.load-.73*m.follow);
    body(.052*wake-(arc?.274:.16)*q+.153*surge-.141*m.back+.231*death,
      .138*gait+.082*swim+(circle?.31:0)*(q-b),.086*wake+.121*m.side+bank);
    neck(-.068*swim-.169*q+.137*surge,-.059*gait,-.034*wake);
    head(.046*wake-.13*q+.097*surge,.061*Math.sin(t*1.57));
    tail(.094*wake+.133*surge,(.261+.23*stride+.08*frenzy)*wake+.178*q);
    tip(.115*swim,(.361+.17*stride)*Math.sin(phase-1.61)+.17*q-.218*m.follow);
    dorsal(-.119*q-.055*swim,0,.144*wake+.13*hit);
    for(const f of sides){
      const amp=(wing?.29:.286)+.045*stride+.042*frenzy;
      const angle=wing?.133+.277*q-.164*surge:.436*q-.281*surge;
      f.fin(.115*wake+.14*f.sign*m.side,f.sign*(.13*stride+.17*q),f.sign*(amp*swim+angle));
      f.end(.134*swim,f.sign*.135*wake,f.sign*(.26*wake+.16*q-.25*m.follow)-.32*bank);
    }
    return (wing?.962-.161*swim:.731)+.096*Math.sin(phase-2.34)+.11*Math.sin(t*1.65)
      +.356*q-.143*b+.043*hit;
  };
}
