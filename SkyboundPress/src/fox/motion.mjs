import { mix, sat, smooth, tau } from './surface.mjs';

export function motion(b,j) {
  let phase=0, run=0, speedLag=0, wind=0, turn=0, loft=0, flutter=0, start=0;
  let lastMode='title', gust=0, wasGrounded=true, lead=1, incoming=0;
  let contact=1,impact=0,ascent=1,wing=1,lean=0,cast=0,lastTiles;
  const grip=[-.004,-.146,-.015],socket=new Float32Array(3);
  return function update(dt,{
    time=0,speed=0,vy=0,grounded=true,land=0,strafe=0,glide=false,mode='title',
    reduced=false,stamp=0,draft=0,sticky=0,soaring=false,events,tiles
  }) {
    if (mode==='pause'||mode==='settings'&&dt===0) return;
    const fall=mode==='fall', win=mode==='result', title=mode==='title';
    const damp=rate=>1-Math.exp(-Math.min(.1,dt)*rate);
    const motion=reduced?.24:1;
    const t=reduced?0:time;
    if (lastMode==='fall'&&!fall||tiles!==lastTiles||events?.includes('respawn')) {
      wind=run=loft=speedLag=turn=flutter=lean=cast=phase=impact=0;
      contact=ascent=wing=1;wasGrounded=true;
      start=lastMode==='fall'?1:0;
    }
    lastTiles=tiles;lastMode=mode;
    start*=1-damp(11);
    speedLag=mix(speedLag,speed,damp(7));
    const accel=Math.max(-1,Math.min(1,(speed-speedLag)*.23));
    run=mix(run,sat(speed*.29),damp(26));
    // Head looks into the turn. The chest banks a fraction later, while
    // the free edge of the cape and the brush continue the previous swing.
    const steer=Math.max(-1,Math.min(1,(strafe-turn)*1.85));
    turn=mix(turn,strafe,damp(17));
    lean=mix(lean,turn+.54*steer,damp(12));
    cast=mix(cast,lean,damp(7));
    wind=mix(wind,sat(speed/9+.35*Number(glide)),damp(7));
    loft=mix(loft,grounded?0:1,damp(40));
    flutter=mix(flutter,glide||soaring?1:0,damp(10));
    contact+=dt;ascent+=dt;wing+=dt;
    if(!grounded&&(wasGrounded||events?.includes('jump'))){
      lead=Math.sin(phase)>=0?1:-1;
      ascent=vy>0?0:1;
    }
    if(events?.includes('soar')){wing=ascent=0;lead=-lead;}
    // Plant the leading paw immediately, then compress over 55 ms and
    // lift through the chest. Crossing a level seam only flexes the knees.
    if(grounded&&!wasGrounded){
      phase=Math.PI*(lead>0?.53:1.53);
      contact=0;
      impact=.48+.52*smooth(1,10,-incoming);
    }
    wasGrounded=grounded;incoming=vy;
    const air=grounded?0:loft;
    const squash=grounded?impact*(.41+.59*smooth(0,.055,contact))*smooth(.166,.055,contact):0;
    const spring=grounded?impact*smooth(.107,.195,contact)*smooth(.314,.195,contact):0;
    const press=Math.max(land*.24,squash)*motion;
    const open=soaring&&!grounded?smooth(.49,.12,wing)*(.4+.6*smooth(0,.073,wing)):0;
    const kick=grounded?0:smooth(.187,.025,ascent)*motion;
    const rush=smooth(0,.38,draft)*motion,brake=smooth(0,.45,sticky)*motion;
    const reachDown=smooth(-2,-9,vy);
    gust=(gust+dt*(5+8*wind+3*rush)*motion)%tau;
    phase=(phase+dt*tau*(.98+.265*speed)*run*(1-air*.91))%tau;
    const stride=Math.sin(phase), push=Math.cos(phase), idle=Math.sin(3*t)*(1-run)*motion;
    const bounce=(1-air)*run;
    // Give the foot a quick backward sweep while it bears weight, keeping
    // the hip inside the two-link reach even when slowing to a standstill.
    const step=Math.tanh(stride*2.22)/Math.tanh(2.22);
    const shift=.083*press+(start*.055+.021*Math.abs(accel)*run+.026*brake)*motion-.018*kick;
    const hip=.416+.004*idle-.023*run-(.033*step*step+.014*stride*stride)*bounce-shift-stamp*.161;
    b[j.pelvis].setPosition(0,hip,0);
    const pitch=-.215*run-.155*accel-.183*loft-.26*press-.094*rush+.21*brake-.947*stamp
      +.34*Number(fall)+.113*kick+(.086*spring+.14*open)*motion;
    const bank=(.112*lean+.07*steer)*motion;
    b[j.spine].setScale(1+.031*press,1-.044*press+.054*kick+.028*spring*motion,1+.021*press);
    b[j.spine].setRotation(pitch,.14*stride*bounce+.11*lead*air*(1-open),-bank-.053*push*bounce+.02*idle);
    const tilt=(title?.095:0)+.029*idle+.48*bank;
    b[j.head].setRotation(-pitch*.72+.04*idle+.011*vy+.08*Number(win)-stamp*.32+.053*press,
      -.17*turn-.117*steer*motion-.11*stride*bounce+(title?.12*Math.sin(t*1.5):0),tilt);
    const blink=Math.max(0,1-Math.abs((t%3.82)-2.17)/.083);
    for(const s of [-1,1]) {
      const k=j[s];
      b[k.eye].setScale(1,1-.965*blink-.065*Number(win)*(1-blink),1);
      b[k.brow].setRotation(0,0,s*(fall?-.45:win?.23:.053*idle-.14*stamp));
      const twitch=Math.sin(gust*2+s*.58)*wind*.073+.054*Math.sin(3.1*t+s);
      const flick=motion*(.22*spring+.29*open);
      b[k.ear].setRotation(.32*wind+.19*rush+twitch*motion-.014*vy+.35*press-flick,
        s*(.03*idle+.105*wind),-s*(.3*press+.145*accel+.14*Number(fall)-.5*flick)-.092*lean);
      // Two-link planar IK. The stance sole remains parallel to the platform.
      const lift=Math.max(0,push*s);
      const leading=s===lead;
      const up=mix(.157*lift**1.55*run,leading?.194-.172*reachDown:.122-.056*reachDown+.039*kick,air);
      const z=mix(-s*step*.192*run,leading?-.171:.16,air);
      const forward=mix(-.61*lift**1.6*run,(-.47+.37*s*lead)*(1-.66*reachDown),air);
      const y=.07+up;
      const d=Math.hypot(z,hip-y), knee=Math.acos(sat(d/.35));
      const aim=Math.atan2(-z,hip-y);
      b[k.leg].setRotation(aim+knee,0,0);
      b[k.knee].setRotation(-2*knee,0,0);
      b[k.ankle].setRotation(forward-aim+knee,0,0);
      const reach=stamp*(s===-1?1:0);
      const cheer=win&&s===1?1:0;
      const swing=-s*stride*bounce*1.04-.43*loft+.36*reachDown+.051*idle-.19*rush;
      const spread=.055+.17*run+.68*loft+.42*flutter+.36*press+1.9*cheer+.34*Number(fall);
      b[k.arm].setRotation(mix(swing-s*lead*.33*kick,.98,reach),
        0,s*mix(spread+.57*open+.11*spring*motion,.02,reach)-bank*.6);
      b[k.elbow].setRotation(.171+.475*run+.16*loft+.47*reach-.33*open,.04*idle,s*(.07*idle+cheer*.45));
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
      const lift=i===0?.22*wind+.086*loft+.049*open:0;
      b[j.tail[i]].setRotation(.18*wind*u+.06*loft+wave+lag-.083*press-.042*accel-lift+.053*kick*(1-u),
        -.131*wind*(1-u)-mix(lean,cast,u)*.111+wave*.72+lag,
        -.024*wind-.026*cast+.028*idle+.79*lift+.035*open*u);
    }
    for(let i=0;i<j.cape.length;i++) {
      const ripple=motion*(.019+.073*wind+.027*rush)*Math.sin(gust-i*.84);
      const flap=i===0?-.41*wind-.07*loft-.13*accel-.16*flutter+.24*press-.24*open:-.065*wind+ripple;
      const curl=.12*(lean-cast)*motion;
      b[j.cape[i]].setRotation(flap,.057*cast+curl,.042*lean+curl+.018*Math.sin(gust-i)*wind*motion);
    }
  };
}
