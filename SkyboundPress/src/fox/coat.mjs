import { chain, curve, mix, mul, skin, smooth, tau, tint } from './surface.mjs';

const blue=0x24607e, dark=0x142341, pale=0xffe7c5, gold=0xec9b3d, red=0xcd2319, wine=0x6d1026;
export const brush=[
  [0,.434,.1,.045],[.133,.452,.213,.064],[.307,.443,.319,.079],
  [.452,.44,.417,.107],[.55,.559,.452,.142],[.576,.702,.487,.144],
  [.56,.834,.532,.092],[.499,.947,.559,.0001],
];
function plume(fur,j) {
  fur.sweep(t=>chain(j.tail,t),brush,(a,t)=>{
    const q=t+.036*Math.cos(a*3+2*t)+.018*Math.sin(a*7);
    const ring=smooth(.27,.295,q)*smooth(.398,.359,q)+smooth(.51,.54,q)*smooth(.61,.582,q);
    const strand=Math.cos(11*a+t*3);
    const body=tint(0x163358,0x60adb9,.94*t+.16*Math.cos(2*a)+.065*strand);
    const ink=tint(body,dark,ring);
    const tip=tint(0xbc6536,0xffefc7,smooth(.641,.84,q+.014*strand));
    return mul(tint(ink,tip,smooth(.635,.686,q+.017*strand)),.98+.035*strand);
  },24,49);
}

function costume({fur,metal},j) {
  const rig=(t,p)=>skin(j.pelvis,j.spine,smooth(.4,.56,p[1]));
  const tunic=[[0,.329,.006,.05,.057],[0,.374,.007,.149,.121],[0,.44,0,.169,.134],
    [0,.525,0,.139,.116],[0,.644,-.008,.156,.118],[0,.734,.003,.18,.113],
    [0,.786,.006,.141,.094],[0,.839,0,.076,.075],[0,.866,0,.035,.037]];
  fur.loft(rig,tunic,(a,t)=>{
    const cream=smooth(.67,.79,Math.cos(a)-.065*Math.sin(9*t));
    return mul(tint(tint(dark,blue,.2+t),pale,cream*smooth(.35,.44,t)),.9-.44*smooth(.47,.67,t));
  },32,23);
  const belt=[[0,.45,0,.167,.134],[0,.459,0,.173,.136],[0,.488,0,.166,.134],[0,.518,0,.154,.128],[0,.527,0,.145,.12]];
  fur.loft(rig,belt,(a,t)=>tint(0x31192e,0x69251e,t),32,10);
  for(const t of [.21,.79]) {
    const [x,y,z,w,d]=curve(belt,t);
    metal.loft(rig,[[x,y-.004,z,w+.004,d+.004],[x,y+.004,z,w+.002,d+.003]],gold,32);
  }
  // High cravat with a diagonal fold and a gold-tipped silk knot in front.
  const shawl=[[0,.699,0,.125,.101],[0,.732,0,.214,.158],[0,.762,0,.235,.168],
    [0,.785,0,.234,.162],[0,.798,0,.213,.156],[0,.815,0,.22,.167],
    [0,.85,0,.188,.161],[0,.886,0,.117,.128],[0,.903,0,.051,.058]];
  fur.loft(j.spine,shawl,(a,t)=>{
    const silk=tint(wine,red,.26+.71*Math.sin(Math.PI*t)**2+.23*Math.sin(t*12.8));
    return tint(silk,gold,t===.25?.71:0);
  },40,20,
    (p,a,t)=>{p[1]+=.019*Math.sin(2*a+3*t)-.034*Math.max(0,Math.cos(a));});
  for(const s of [-1,1]) {
    fur.sweep(j.spine,[[0,.72,-.165,.018,.009],[s*.045,.679,-.162,.024,.009],
      [s*.062,.64,-.153,.02,.007],[s*.043,.606,-.146,.001,.001]],(a,t)=>tint(wine,red,t),10,9);
  }
  metal.sweep(j.spine,[[0,.724,-.149,.023],[0,.724,-.176,.044],[0,.724,-.194,.029],[0,.724,-.197,.001]],gold,20,9);
  fur.sweep(j.spine,[[0,.724,-.191,.017],[0,.724,-.201,.018],[0,.724,-.205,.001]],0x067278,12,6);
}

function cloak({silk,metal},j) {
  function mantle(u,v,offset=0) {
    const f=Math.pow(Math.abs(u),1.75),flute=(Math.cos(u*11)+.17*Math.cos(u*19))*v*v;
    const spread=.201+.135*Math.sin(v*1.43);
    const p=[spread*u,.8-v*(.327-.062*f)+.015*flute,
      .119+.109*v-.111*f+.024*flute+.021*Math.sin(v*3)+offset];
    return [p,chain(j.cape,v)];
  }
  silk.patch(40,28,(u,t)=>{
    const [p,w]=mantle(u*2-1,t), fold=Math.cos((u*2-1)*11);
    const ground=mul(tint(wine,0xe31714,smooth(.014,.44,t)),.8+fold*.225-.19*t**7+.037*Math.sin(u*122));
    // A lapis centre and gold thread held in the moving cloth, underneath
    // the raised metallic outline. Both follow the same four cape bones.
    const d=Math.abs(u-.5)*8.65+Math.abs(t-.43)*4.74;
    const inset=tint(ground,0x083b53,smooth(.97,.71,d));
    return [p,tint(inset,0xffd774,smooth(.51,.31,d)),w];
  },{open:true});
  for(const v of [.86,.961]) {
    const d=v>.9?.018:.008;
    metal.patch(40,1,(u,t)=>{
      const [p,w]=mantle(2*u-1,v+(2*t-1)*d,.003);
      return [p,gold,w];
    },{open:true});
  }
  // Couched gold thread, a folded leaf motif with a central ink lozenge.
  for(const s of [-1,1]) {
    for(const path of [
      [[0,.205],[.23,.405],[0,.677]],
      [[.21,.598],[.34,.537],[.39,.398],[.54,.403],[.62,.286]],
      [[.32,.681],[.49,.631],[.654,.623],[.789,.487]],
    ]) {
      metal.patch(22,1,(u,t)=>{
        const [a,b]=curve(path,u), [c,d]=curve(path,u+.001), [e,f]=curve(path,u-.001);
        const width=.019*(t*2-1)/Math.hypot(c-e,d-f);
        const [p,w]=mantle(s*(a-(d-f)*width),b+(c-e)*width,.004);
        return [p,0xffdd8a,w];
      },{open:true});
    }
  }
}

function seal({metal,fur},j) {
  const b=j.seal, x=-.156,z=.183;
  // The loop threads through a keeper fixed to the back of the sash.
  metal.sweep(j.pelvis,[[x+.047,.486,.103,.014],[x+.031,.508,.131,.014],
    [x,.49,.166,.011],[x,.464,.187,.008]],gold,9,12);
  for(const s of [-1,1]) {
    fur.sweep(b,[[x,.493,z,.009],[x+s*.026,.467,z,.009],[x,.438,z,.008]],0xbf2621,8,9);
  }
  const stamp=[[x,.312,z,.049,.044],[x,.322,z,.058,.051],[x,.338,z,.057,.052],
    [x,.345,z,.051,.046],[x,.393,z,.051,.046],[x,.399,z,.057,.05],
    [x,.409,z,.057,.05],[x,.416,z,.029,.026],[x,.438,z,.026,.022],[x,.447,z,.002,.002]];
  metal.loft(b,stamp,(a,t)=>tint(0x733019,gold,.52+.4*Math.cos(t*27)),24,27,(p,a,t)=>{
    const exponent=.28+.72*smooth(.64,.85,t);
    for(const [i,f] of [[0,x],[2,z]]) {
      const q=i===0?Math.sin(a):Math.cos(a);
      if(Math.abs(q)>.0001)p[i]=f+(p[i]-f)*Math.abs(q)**(exponent-1);
    }
  });
  metal.patch(4,2,(u,t)=>[[x+.037*t*Math.sin(tau*u),.367+.024*t*Math.cos(tau*u),z+.049],0x115055,b]);
  fur.patch(4,1,(u,t)=>[[x+t*.067*Math.sin(tau*u+Math.PI/4),.312,z+t*.061*Math.cos(tau*u+Math.PI/4)],red,b],{reverse:true});
}

function limbs({fur,metal},j,s) {
  const {arm,elbow,leg,knee,ankle}=j[s];
  const x=s*.103,w=s*.205, hand=s*.24;
  const sleeve=[[hand,.346,-.018,.002,.001],[hand,.364,-.017,.051,.044],[hand,.415,-.008,.064,.061],
    [hand,.472,.001,.049,.047],[s*.236,.549,.004,.053,.053],[s*.224,.612,.006,.058,.062],
    [w,.684,0,.067,.067],[s*.183,.727,0,.072,.065],[s*.174,.765,0,.045,.046],[s*.165,.78,0,.002,.001]];
  fur.loft((t,p)=>skin(elbow,arm,smooth(.496,.602,p[1])),sleeve,
    (a,t,p)=>tint(tint(dark,blue,smooth(.4,.73,p[1])),pale,smooth(.481,.449,p[1])),16,24);
  const cuff=[[hand,.442,-.001,.057,.057],[hand,.448,-.001,.06,.06],
    [hand,.48,.001,.06,.059],[hand,.487,.001,.053,.053]];
  fur.loft(elbow,cuff,0x7f1721,18);
  metal.loft(elbow,cuff.slice(0,2).map(([x,y,z,r,d])=>[x,y,z,r+.003,d+.003]),gold,18);
  fur.sweep(elbow,[[hand,.424,-.042,.025],[hand-.029*s,.411,-.059,.023],[hand-.039*s,.397,-.055,.001]],pale,9,8);
  const legRows=[[x,.073,0,.042,.043],[x,.153,0,.054,.055],[x,.221,-.013,.064,.063],
    [x,.284,-.011,.082,.082],[x,.347,0,.096,.095],[x,.401,0,.083,.087],[x,.442,0,.046,.04]];
  fur.loft((t,p)=>skin(knee,leg,smooth(.187,.297,p[1])),legRows,
    (a,t)=>tint(dark,blue,.1+.63*t),16,16);
  const paw=[[x,0,-.035,.062,.083],[x,.009,-.047,.078,.107],[x,.025,-.046,.081,.113],
    [x,.053,-.043,.082,.112],[x,.082,-.032,.073,.096],[x,.11,-.009,.064,.065],
    [x,.146,0,.06,.058],[x,.16,0,.054,.058]];
  fur.loft(ankle,paw,(a,t)=>{
    const toe=smooth(.04,.55,Math.cos(a))*smooth(.66,.425,t);
    return tint(tint(0x532235,0x102849,smooth(.082,.24,t)),pale,toe*smooth(.095,.175,t));
  },24,19,(p,a)=>{p[2]+=.01*Math.exp(-(((Math.abs(Math.sin(a))-.33)/.075)**2))*Math.max(0,Math.cos(a));});
  fur.patch(20,1,(u,t)=>[[x+.062*Math.sin(u*tau)*t,0,-.035-.083*Math.cos(u*tau)*t],0x25182a,ankle]);
  for(const dx of [-.038,0,.038]) {
    const z=dx===0?-.097:-.08;
    fur.patch(9,1,(u,t)=>[[x+dx+.015*Math.sin(tau*u)*t,-.0008,z+.022*Math.cos(tau*u)*t],0xeaa077,ankle],{reverse:true});
  }
  const rim=[[x,.122,0,.068,.067],[x,.14,0,.068,.067],[x,.154,0,.064,.064],[x,.16,0,.062,.061]];
  fur.loft(ankle,rim,0x812023);
  metal.loft(ankle,rim.slice(-2).map(([x,y,z,w,d])=>[x,y,z,w+.001,d+.001]),gold);
}

export function coat(layers,j) {
  costume(layers,j);
  cloak(layers,j);
  seal(layers,j);
  for(const s of [-1,1]) limbs(layers,j,s);
  plume(layers.fur,j);
}
