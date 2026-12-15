import { mix, sat, smooth, tau } from './surface.mjs';

export function motion(b,j) {
  let phase=0, run=0, speedLag=0, wind=0, turn=0, loft=0, flutter=0, start=0;
  let lastMode='title', gust=0, wasGrounded=true;
  const grip=[-.004,-.146,-.015],socket=new Float32Array(3);
  return function update(dt,{time=0,speed=0,vy=0,grounded=true,land=0,strafe=0,glide=false,mode='title',reduced=false,stamp=0,draft=0,sticky=0}) {
    if (mode==='pause') return;
    const fall=mode==='fall', win=mode==='result', title=mode==='title';
    const damp=rate=>1-Math.exp(-Math.min(.1,dt)*rate);
    const motion=reduced?.24:1;
    const t=reduced?0:time;
    if (lastMode==='fall'&&!fall) {
      wind=run=loft=speedLag=turn=0;
      start=1;
    }
    lastMode=mode;
    start*=1-damp(11);
    speedLag=mix(speedLag,speed,damp(7));
    const accel=Math.max(-1,Math.min(1,(speed-speedLag)*.23));
    run=mix(run,sat(speed*.29),damp(26));
    turn=mix(turn,strafe,damp(13));
    wind=mix(wind,sat(speed/9+.35*Number(glide)),damp(7));
    loft=mix(loft,grounded?0:1,damp(40));
    flutter=mix(flutter,glide?1:0,damp(10));
    // Settle onto the forward paw on the very first frame of contact.
    // The shoulder and cloth keep the inertia of the airborne pose.
    if(grounded&&!wasGrounded)phase=Math.PI*.53;
    wasGrounded=grounded;
    const air=grounded?0:loft;
    const rush=smooth(0,.38,draft)*motion,brake=smooth(0,.45,sticky)*motion;
    const reachDown=smooth(-2,-9,vy);
    gust=(gust+dt*(5+8*wind+3*rush)*motion)%tau;
    phase=(phase+dt*tau*(.98+.265*speed)*run*(1-air*.91))%tau;
    const stride=Math.sin(phase), push=Math.cos(phase), idle=Math.sin(3*t)*(1-run)*motion;
    const bounce=(1-air)*run;
    // Give the foot a quick backward sweep while it bears weight, keeping
    // the hip inside the two-link reach even when slowing to a standstill.
    const step=Math.tanh(stride*2.22)/Math.tanh(2.22);
    const shift=(land*.091+start*.055+.024*Math.abs(accel)*run+.026*brake)*motion;
    const hip=.416+.004*idle-.023*run-(.033*step*step+.014*stride*stride)*bounce-shift-stamp*.161;
    b[j.pelvis].setPosition(0,hip,0);
    const pitch=-.245*run-.185*accel-.165*loft-.24*land-.065*rush+.2*brake-.947*stamp+.34*Number(fall);
    b[j.spine].setRotation(pitch,.122*stride*bounce,-turn*.16-.035*push*bounce+.02*idle);
    const tilt=(title?.095:0)+.029*idle+.083*turn;
    b[j.head].setRotation(-pitch*.74+.04*idle+.014*vy+.08*Number(win)-stamp*.32,
      -.25*turn-.094*stride*bounce+(title?.12*Math.sin(t*1.5):0),tilt);
    const blink=Math.max(0,1-Math.abs((t%3.82)-2.17)/.083);
    for(const s of [-1,1]) {
      const k=j[s];
      b[k.eye].setScale(1,1-.965*blink-.065*Number(win)*(1-blink),1);
      b[k.brow].setRotation(0,0,s*(fall?-.45:win?.23:.053*idle-.14*stamp));
      const twitch=Math.sin(gust*2+s*.58)*wind*.073+.054*Math.sin(3.1*t+s);
      b[k.ear].setRotation(.32*wind+.14*rush+twitch*motion-.014*vy+.24*land,
        s*(.03*idle+.105*wind),-s*(.27*land+.145*accel+.14*Number(fall))-.092*turn);
      // Two-link planar IK. The stance sole remains parallel to the platform.
      const lift=Math.max(0,push*s);
      const up=mix(.157*lift**1.55*run,s===1?.178-.153*reachDown:.142-.063*reachDown,air);
      const z=mix(-s*step*.192*run,s===1?-.159:.169,air);
      const forward=mix(-.61*lift**1.6*run,(-.47+.37*s)*(1-.66*reachDown),air);
      const y=.07+up;
      const d=Math.hypot(z,hip-y), knee=Math.acos(sat(d/.35));
      const aim=Math.atan2(-z,hip-y);
      b[k.leg].setRotation(aim+knee,0,0);
      b[k.knee].setRotation(-2*knee,0,0);
      b[k.ankle].setRotation(forward-aim+knee,0,0);
      const reach=stamp*(s===-1?1:0);
      const cheer=win&&s===1?1:0;
      b[k.arm].setRotation(mix(-s*stride*bounce*1.04-.42*loft+.31*reachDown+.051*idle-.16*rush,.98,reach),
        0,s*mix(.055+.17*run+.68*loft+.42*flutter+.28*land+1.9*cheer+ .34*Number(fall),.02,reach));
      b[k.elbow].setRotation(.171+.475*run+.16*loft+.47*reach,.04*idle,s*(.07*idle+cheer*.45));
    }
    const take=smooth(0,.35,stamp);
    if (take>0) {
      b[j[-1].elbow].localToWorld(socket,grip);
      b[j.pelvis].worldToLocal(socket,socket);
    }
    b[j.seal].setPosition(mix(-.156,socket[0],take),
      mix(.073,mix(socket[1],.181-hip,smooth(.82,1,stamp)),take),
      mix(.183,socket[2],take));
    b[j.seal].setRotation(-.2*run,turn*.2,-.2*stride*run);
    for(let i=0;i<j.tail.length;i++) {
      const u=i/(j.tail.length-1);
      const wave=motion*(.052*Math.sin(t*3-u*2)+.028*bounce*Math.cos(phase*2-u*4));
      const lag=.043*Math.sin(gust-4*u)*wind*motion;
      // Lift the brush clear of the trailing ankle in a rear chase view.
      const lift=i===0?.17*wind+.07*loft:0;
      b[j.tail[i]].setRotation(.18*wind*u+.06*loft+wave+lag-.071*land-.042*accel-lift,
        -.131*wind*(1-u)-turn*.081+wave*.72+lag,-.027*wind-.023*turn+.028*idle+.76*lift);
    }
    for(let i=0;i<j.cape.length;i++) {
      const ripple=motion*(.019+.073*wind+.027*rush)*Math.sin(gust-i*.84);
      const flap=i===0?-.41*wind-.07*loft-.13*accel-.16*flutter+.2*land:-.065*wind+ripple;
      b[j.cape[i]].setRotation(flap,.052*turn,.042*turn+.018*Math.sin(gust-i)*wind*motion);
    }
  };
}
