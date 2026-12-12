// The packed birds start with folded primaries. Spread them at the wrist
// first, then lift the shoulder. Pose follows the sim's hit-stop clock.
function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// Lead the first damage tick with the shoulders. Feather tips and tails
// peak later, then settle in the opposite direction before control returns.
// Derive these from the cast, so even a freshly streamed rig joins mid-pose.
function stroke(m,e,s,hit,contact,heading){
  const wind=e.windup||0, remaining=e.attack||0;
  const progress=wind&&e.windupMax?smooth((1-wind/e.windupMax)/.79):0;
  const age=remaining ? .4-remaining : -wind;
  const live=e.hp>0&&(wind>0||remaining>0);
  const lead=live?smooth((age+.138)/.138)*smooth((.334-age)/.312):0;
  const lag=live?smooth((age+.041)/.143)*smooth((.36-age)/.24):0;
  const settle=live&&remaining?smooth((age-.13)/.107)*smooth((.4-age)/.16):0;
  // Echoes and individual venom heads disappear from hazards on contact.
  // Release their previous pose on the simulation clock, including hit-stop.
  const decay=(m.echo||m.heads||m.twins)&&m.move===e.moveNo&&m.phase===e.phase&&s.time>=m.time&&!e.stun&&e.hp>0?
    Math.exp(-12*(s.time-m.time)):0;
  let echo=m.echo*decay,dive=0;
  if(echo<.001)echo=0;
  if(m.heads)for(const head of m.heads)head.cue*=decay;
  if(m.twins)for(const bird of m.twins)bird.cue*=decay;
  if(e.hp>0)for(const h of s.hazards)if(h.source===e.id){
    if(h.echo)echo=Math.max(echo,smooth(1-h.t/.256));
    else if(h.ripple)dive=smooth(progress*1.7)*smooth(h.t/.265);
    const head=m.heads?.[h.head];
    if(head&&!h.pool)head.cue=Math.max(head.cue,smooth(1-h.t/.527));
    if(m.twins&&h.side){
      const bird=m.twins[h.side>0?0:1];
      bird.cue=Math.max(bird.cue,smooth(1-h.t/.395));
    }
  }
  const charge=e.hp>0?progress*smooth(wind/.181):0;
  const force=contact?.riposte?1.35:contact?.ultimate||contact?.combo===3?1.15:.84;
  const recoil=hit*force*(1-.7*Math.max(charge,lead,echo));
  const angle=contact?.angle!=null?contact.angle-heading:Math.PI;
  m.side=recoil?recoil*Math.sin(angle):0;
  m.back=recoil?-recoil*Math.cos(angle):0;
  m.time=s.time;m.move=e.moveNo;m.phase=e.phase;
  // The skin's impact flash stays on the damage tick even as the claw
  // travels forward. The warning on the floor retains the exact sim time.
  m.charge=charge;m.blow=remaining?lead:0;m.echo=echo;
  m.strike=Math.max(lead,.55*echo);
  m.dive=dive;m.follow=lag-.58*settle;m.settle=settle;
}
function motion(apply){
  const m={charge:0,blow:0,echo:0,apply,reset(){m.time=undefined;m.echo=0;}};
  return m;
}

function flight(form,model,pivot){
  const crane=form.rig==='crane';
  const span=form.span??(form.kind==='kui'?1:.764);
  const bone=name=>{
    const n=model.getObjectByName(name);
    if(!n)throw Error('Missing flight joint '+name);
    return n;
  };
  const body=bone('Body'),neck=bone('Neck'),head=bone('Head');
  const tail=bone('Tail'),end=bone('TailTip');
  const wings=['L','R'].map((side,i)=>({
    d:i?-1:1,arm:bone('Drum'+side),tip:bone('Tip'+side),
    leg:crane?null:bone('Leg'+side),foot:crane?null:bone('Hoof'+side)
  }));
  const leg=crane&&bone('Leg'),foot=crane&&bone('Hoof');
  const m=motion(apply);
  function apply(e,s,walk,stride,hit,death,contact,heading){
    const t=s.time,cycle=t*(crane?3.2:3.76)+walk*.24;
    const beat=Math.sin(cycle),lift=(1-Math.cos(cycle))*.5;
    stroke(m,e,s,hit,contact,heading);
    const {dive,charge,strike:attack,side:recoil,back,follow,settle}=m;
    const stun=smooth((e.stun||0)*4),lunge=attack-.34*charge-.19*settle;
    const hop=.21*stride+.38*charge+.26*attack+(crane?.07:.15)*settle;
    pivot.setPosition(0,(crane?.039:.24)*lift+hop-1.67*dive-1.03*death,.381*lunge);
    body.setRotation(.114*stride+(crane?.123:.205)*lunge+.026*beat-.08*back-.14*dive,
      .09*recoil+.027*Math.sin(2.03*t),.033*Math.sin(2.47*t)-.174*recoil+.98*death);
    neck.setRotation((crane?.046:.082)*beat-.25*charge+.29*attack+.23*stun,.08*Math.sin(1.87*t),.121*recoil);
    head.setRotation(.072*Math.sin(cycle-.57)-.126*back-.16*dive+.055*lunge+(crane?.16:.085)*follow,.11*Math.sin(t*2.24)-.13*recoil,.036*beat);
    tail.setRotation(.101*Math.sin(cycle-.74)+.18*lunge-.11*follow,.132*Math.sin(t*1.93),-.21*recoil);
    end.setRotation(.092*Math.sin(cycle-1.42)+.21*follow,.098*Math.sin(cycle-1.07),.11*beat);
    for(const {d,arm,tip,leg,foot} of wings){
      const open=.323+.125*beat+.206*stride+.346*charge-.26*attack-.313*dive-.27*stun;
      const flare=.564+.335*Math.sin(cycle-.78)+.35*charge+.29*lunge-.49*dive-(crane?.21:.33)*follow;
      arm.setRotation(.041*beat,-d*(.104+.212*charge-.096*attack)*span,d*open*span+.09*recoil);
      tip.setRotation(.04*lift,-d*(.335+.089*beat+.189*charge)*span,d*flare*span);
      if(leg){
        leg.setRotation(.417*d*stride*Math.sin(walk)-.13*charge-.16*attack,.09*d,-.09*d*stride);
        foot.setRotation(.18*d*stride*Math.cos(walk)+.16*lift,0,0);
      }
    }
    if(crane){
      leg.setRotation(.39*stride*Math.cos(walk)+.18*charge-.17*attack,.08*Math.sin(cycle*.68),0);
      foot.setRotation(.21*lift*stride-.26*charge,0,0);
    }
  }
  return m;
}

const legs=['ForeLeft','ForeRight','PawLeft','PawRight','HindLeft','HindRight','HeelLeft','HeelRight'];
const tail=['Tail','TailTip'];
const pins=['DrumL','DrumR','TipL','TipR'];
const nine=Array.from({length:9},(_,i)=>['Root'+i,'Branch'+i]).flat();
const types={
  bat:['Neck',...pins,'ArmL','ArmR','PalmL','PalmR','ForeLeft','ForeRight','PawLeft','PawRight'],
  shark:['Neck',...tail,'FinLeft','FinRight','Dorsal'],
  ape:['Neck',...pins,'ForeLeft','ForeRight','PawLeft','PawRight'],
  fox:['Neck',...legs,...nine],
  leopard:['Neck',...legs,...nine.slice(0,10)],
  hydra:nine,
  siren:['Neck',...tail,...pins],
  land:['Neck',...tail,...legs],
  tiger:['Neck',...tail,...legs,'DrumL','DrumR'],
  eagle:['Neck',...tail,...pins,'LegL','LegR','HoofL','HoofR'],
  crane:['Neck',...tail,...pins,'Leg','Hoof'],
  dragon:['Spine','Throat','Neck','Crown',...tail],
  pair:['Mate','MateHead',...pins,'LegL','LegR','TailL','TailR']
};
export function validateRig(form,source){
  for(const joint of ['Body',...(form.rig==='hydra'?[]:['Head']),...types[form.rig]]){
    if(!source.getObjectByName(joint))throw new Error('Missing '+joint);
  }
}

export function articulate(form,model,pivot){
  if(form.rig==='eagle'||form.rig==='crane')return flight(form,model,pivot);
  const b=Object.create(null);
  model.traverse(n=>{if(n.name)b[n.name]=n});
  const wings=['L','R'].map((side,i)=>({
    d:i?-1:1,arm:b['Drum'+side],tip:b['Tip'+side],
    leg:b['Leg'+side],tail:b['Tail'+side],head:i?b.MateHead:b.Head,cue:0
  }));
  const m=motion(apply);
  const twins=form.rig==='pair';
  if(twins)m.twins=wings;
  const many=form.rig==='hydra'||form.rig==='fox'||form.rig==='leopard';
  const braid=many&&Array.from({length:form.rig==='leopard'?5:9},(_,i)=>({root:b['Root'+i],end:b['Branch'+i],i,cue:0}));
  if(form.rig==='hydra')m.heads=braid;
  const first=twins&&b.Body.position.slice(),second=twins&&b.Mate.position.slice();
  function apply(e,s,walk,stride,hit,death,contact,heading){
    const t=s.time,beat=Math.sin(t*3.46+walk*.37);
    stroke(m,e,s,hit,contact,heading);
    const {charge,strike:attack,side:recoil,back,follow,settle}=m;
    const stun=smooth((e.stun||0)*4),lunge=attack-.48*charge-.21*settle;
    pivot.setPosition(0,.096*stride*(1-Math.cos(walk*2))-.086*charge-.21*stun-.52*death,.24*lunge);
    if(many){
      const venom=form.rig==='hydra';
      // Luwu fans the nine tails from the centre. The fox sweeps across
      // the fan in one wave. Zheng whips all five tips through a pounce.
      const gate=form.chapter===8,cat=form.rig==='leopard';
      const swipe=venom?.087:gate?.085:.13;
      for(const part of braid){
        const {root,end,i,cue}=part;
        const phase=t*(venom?2.62:3.17)+i*.824;
        const spread=2*i/(braid.length-1)-1;
        let lash=0;
        if(!venom&&(charge||attack||follow)){
          if(gate)lash=.19*spread;
          else if(cat)lash=e.moveNo%2 ? .26 : -.26;
          else lash=.22*Math.sin(i*.48-1.25+1.72*follow);
        }
        root.setRotation(swipe*Math.sin(phase)-.18*charge+.137*attack+.37*cue,
          .114*Math.sin(.69*phase)+lash*(charge-.74*attack),.045*Math.sin(phase-.77)-.068*spread*charge);
        end.setRotation(.117*Math.cos(phase)-.06*recoil+.091*attack+.31*cue+.105*follow,
          .126*Math.sin(phase-.97)+lash*(attack-follow),.036*Math.cos(phase+.43)-.093*back-.102*recoil);
      }
      if(venom){
        b.Body.setRotation(.036*beat+.056*lunge-.053*back,.047*Math.sin(t*1.91),.032*beat+.541*death-.055*recoil);
        return;
      }
    }
    if(form.rig==='siren'){
      pivot.setPosition(0,.193+.147*beat-.613*death,.294*lunge);
      b.Body.setRotation(.064*beat+.193*lunge-.07*back,.071*Math.sin(t*1.83),.125*recoil+.71*death);
      b.Neck.setRotation(.052*beat+.154*lunge,-.14*beat,0);
      b.Head.setRotation(-.067*back-.142*charge+.121*follow,.109*Math.sin(t*1.68)-.13*recoil,.051*beat);
      b.Tail.setRotation(.283*beat+.114*attack,.117*Math.sin(t*3.43),-.103*beat);
      b.TailTip.setRotation(.337*Math.sin(t*3.39-1)-.196*follow,.227*Math.sin(t*2.24-1),0);
      for(const {d,arm,tip} of wings){
        arm.setRotation(.22*beat,-d*(.197+.57*attack),d*(.26*beat+.618*charge));
        tip.setRotation(.153*lunge,-d*(.362+.415*attack),d*(.181*beat+.146*charge));
      }
      return;
    }
    if(form.rig==='ape'||form.rig==='bat'){
      const reach=stride*Math.sin(walk);
      const bat=form.rig==='bat';
      b.Body.setRotation(.078*beat+.225*lunge-.134*back,.145*reach,.124*recoil+.68*death);
      b.Neck.setRotation(.083*beat+.113*lunge,-.157*reach,0);
      b.Head.setRotation(-.093*back-.157*charge+.085*follow,.133*Math.sin(t*1.77)-.12*recoil,.076*beat);
      for(const {d,arm,tip} of wings){
        if(bat){
          arm.setRotation(.107*beat,d*.082,d*(.171+.124*beat+.257*charge));
          tip.setRotation(.087*beat,-d*.032,d*(.074+.068*charge-.135*follow));
          const limb=d>0?b.ArmL:b.ArmR,palm=d>0?b.PalmL:b.PalmR;
          limb.setRotation(-.251*charge-.386*attack,d*.082*beat,d*.184);
          palm.setRotation(-.262*charge-.157*lunge,.169*recoil,0);
        }else{
          arm.setRotation(-.624*d*reach-1.77*charge-.64*attack,-d*.171*lunge,d*(.11+.29*charge));
          tip.setRotation(-.231-.616*charge-.283*attack+.213*follow,d*.121*beat,0);
        }
      }
      if(bat)pivot.setPosition(0,.243+.146*beat+.143*charge-.89*death,.334*lunge);
      b.ForeLeft.setRotation(.476*reach-.122*lunge,0,0);
      b.ForeRight.setRotation(-.476*reach-.091*lunge,0,0);
      b.PawLeft.setRotation(.417*Math.max(0,stride*Math.cos(walk)),0,0);
      b.PawRight.setRotation(.417*Math.max(0,-stride*Math.cos(walk)),0,0);
      return;
    }
    if(form.rig==='shark'){
      const wave=t*3.58+walk*.467;
      pivot.setPosition(0,.046+.13*beat-.41*death,.517*lunge);
      b.Body.setRotation(.217+.097*beat+.388*lunge-.138*back,.194*beat,.217*recoil+.89*death);
      b.Neck.setRotation(.097*beat+.211*lunge,-.108*beat,0);
      b.Head.setRotation(.074*back-.181*charge+.089*follow,.161*Math.sin(wave+.42)-.12*recoil,.091*beat);
      b.Tail.setRotation(.204*beat,.428*Math.sin(wave-.682),.143*Math.sin(wave-.14));
      b.TailTip.setRotation(.22*Math.sin(wave-.91),.539*Math.sin(wave-1.412)-.22*follow,.118*Math.cos(wave));
      b.FinLeft.setRotation(.091*lunge,.054*beat,.315*beat+.38*charge);
      b.FinRight.setRotation(.115*lunge,-.052*beat,-.319*beat-.38*charge);
      b.Dorsal.setRotation(.167*charge,0,.211*beat);
      return;
    }
    if(form.rig==='dragon'){
      const day=!(e.moveNo>0&&e.moveNo%2===0);
      const coil=(day?1:-1)*(.18*charge-.13*attack+.094*settle);
      b.Body.setRotation(.022*beat-.03*back,.092*Math.sin(t*.86),.031*recoil);
      b.Spine.setRotation(.053*beat+.082*lunge,.12*Math.sin(t*.92)+coil,.081*Math.sin(2.31*t));
      b.Throat.setRotation(.217*lunge-.076*back+.071*beat,.14*beat-.33*coil,.05*beat+.67*death);
      b.Neck.setRotation(.19*lunge-.141*recoil+.16*stun,.105*Math.sin(t)-.61*coil,.067*beat);
      b.Head.setRotation(.027+.106*attack-.16*charge-.075*back+.081*follow,.14*Math.sin(t*1.8)-.108*recoil,.08*recoil);
      b.Crown.setRotation(.042*charge-.13*follow,.07*beat,0);
      b.Tail.setRotation(.016*beat,.087*Math.sin(t*2.73)-coil,0);
      b.TailTip.setRotation(.053*beat,.18*Math.sin(t*2.73-1)+(day?.19:-.19)*follow,0);
      m.dusk=form.chapter===10&&!day;
      return;
    }
    if(twins){
      const split=s.drained||s.power===0||e.stun>0;
      const dist=(split?1.43+.088*beat:.105)/form.size;
      const up=.03*(1-beat);
      b.Body.setPosition(first[0]+dist,first[1]+up,first[2]);
      b.Mate.setPosition(second[0]-2*dist,second[1]+.025*beat,second[2]);
      b.Body.setRotation(.087*beat+.13*lunge,0,.06*recoil);
      b.Mate.setRotation(-.113*beat,.081*beat,.063*recoil);
      for(const {arm,tip,leg,tail,head,d,cue} of wings){
        const flap=Math.sin(t*4.38+.516*d);
        arm.setRotation(.17*beat,-d*(.131+.22*stride),d*(.426*flap+.35*charge-.35*attack-.19*cue));
        tip.setRotation(.038*beat,.073*beat,d*(.29*Math.sin(t*4.38+.516*d-.71)-.24*follow+.14*cue));
        leg.setRotation(.231*stride*Math.cos(walk)*d+.11*lunge,0,0);
        tail.setRotation(.072*beat+.128*follow,.125*Math.sin(t*2.81+d)+d*.16*cue,0);
        head.setRotation(.111*flap+.19*lunge-.098*back+.16*cue,d*(.152*beat-.118*charge),.08*recoil);
      }
      return;
    }
    const step=Math.sin(walk),rise=Math.cos(walk),push=.43*stride*step;
    b.Body.setRotation(.041*stride*rise+.125*lunge-.115*back,.025*beat,.043*stride*step-.14*recoil+.87*death);
    b.Neck.setRotation(.056*beat+.086*stride*rise+.175*lunge-.115*back+.179*stun,.083*Math.sin(t*2.24),-.069*recoil);
    b.Head.setRotation(-.041*beat-.073*back-.16*charge+.122*attack+.109*follow,.083*Math.sin(t*1.37)-.125*recoil,.056*beat);
    if(!many){
      b.Tail.setRotation(.138*beat-.215*charge,.219*Math.sin(t*2.65+walk*.37),.12*recoil);
      b.TailTip.setRotation(.098*Math.sin(t*2.51-.73)+.176*follow,.286*Math.sin(t*2.63+walk*.37-1.12),0);
    }
    b.ForeLeft.setRotation(push-.31*lunge,0,0);b.ForeRight.setRotation(-push-.24*lunge,0,0);
    b.PawLeft.setRotation(-stride*.36*Math.max(0,rise),0,0);b.PawRight.setRotation(stride*.36*Math.min(0,rise),0,0);
    b.HindLeft.setRotation(-push+.17*attack,0,0);b.HindRight.setRotation(push+.23*attack,0,0);
    b.HeelLeft.setRotation(stride*.41*Math.max(0,-rise),0,0);b.HeelRight.setRotation(stride*.41*Math.max(0,rise),0,0);
    if(form.rig==='tiger')for(const {d,arm} of wings){
      arm.setRotation(.058*beat,-d*(.11+.284*stride+.123*follow),d*(.284+.135*beat+.535*charge-.116*attack-.142*follow));
    }
  }
  return m;
}
