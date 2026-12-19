import { Object3D, disposeSubtree3D } from '@egret/engine/world3d';
import { Cast, enamel, painted, joint, TAU, gold, gild, copper, iron, ink } from './atelier3d.mjs';
import { MECHA_DRAKE_BOSS } from '../sim/heroes.mjs';
export { createHeroActor3D } from './pilot3d.mjs';

// Ignis-09. Its jaw, furnace and breakable dorsal battery are positioned
// relative to their matching hit volumes; view animation never drives hits.
export function createMechaDrakeBoss3D(sim) {
  const root = new Object3D(), frame = joint(root);
  root.setPosition(sim.x,sim.y,0);
  root.name = 'Ignis-09';
  const {drake_head, dorsal_turrets, furnace_core} = MECHA_DRAKE_BOSS.parts;
  const skull = joint(frame,drake_head.offsetX,drake_head.offsetY,0.982);
  const jaw = joint(skull,0.33,-0.182,0.073);
  const battery = joint(frame,dorsal_turrets.offsetX,dorsal_turrets.offsetY,0.086);
  battery.name = 'DorsalBattery';
  const heart = joint(frame,furnace_core.offsetX,furnace_core.offsetY,2.274);
  heart.name = 'Furnace';
  const mat = enamel(), glow = painted(), red = 0xac231f, steel = 0x485064;
  const yellow = [2.8,1.27,0.184], hot = [1.85,0.152,0.008];
  const tower = new Cast(0.748);
  tower.rod(iron,[2.53,-5,-2],[2.53,8.481,-2],2.192,1.143,16);
  for(let j=0;j<5;j++) {
    const r=2.056-j*0.177;
    tower.rod(copper,[2.53,-1.6+j*2.294,-2],[2.53,-1.273+j*2.294,-2],r+0.142,r+0.147,16);
  }
  for(let i=0;i<9;i++) {
    const x=2.448+1.096*Math.cos(i*TAU/9), z=-2+1.096*Math.sin(i*TAU/9);
    tower.rod(ink,[x,7.542,z],[x,10.186+Math.sin(i),z],0.343);
    tower.rod(gold,[x,9.886+Math.sin(i),z],[x,10.17+Math.sin(i),z],0.396);
  }
  const foundry = tower.mesh(root,mat);
  foundry.setPosition(2.584,-2,-2);

  const body = new Cast();
  body.orb(iron,-0.32,2.233,0,2.688,2.406,1.971,0,21);
  for(let i=0;i<6;i++) {
    const x=1.463+i*0.565,y=2.017-i*0.439+i*i*0.023;
    body.rod(i%2?red:steel,[x,y,0],[x+0.775,y-0.544,0],1.163-i*0.127,0.769-i*0.112);
    body.rod(gold,[x,y+0.312,0],[x+0.869,y+1.436-i*0.081,0],0.299,0.004);
  }
  for(let i=0; i<4; i++) {
    body.orb(i%2?steel:red,-1.378-i*0.58,2.572+i*0.464,0.412,0.931,1.144,0.946,-0.551);
  }
  body.orb(red,0.612,2.475,1.327,1.306,1.441,0.91);
  body.rod(gold,[0.591,2.613,2.015],[0.591,2.613,2.246],0.793,0.703,14);
  body.rod(iron,[0.591,2.613,2.234],[0.591,2.613,2.323],0.512,0.487,10);
  body.rod(steel,[0.535,1.951,1.345],[-0.031,0.494,1.857],0.626,0.805);
  for(let i=0;i<3;i++) {
    body.rod(0xabbac3,[i*0.417-0.286,0.681,2.152],[i*0.478-0.884,-0.131,2.448],0.276,0.037);
  }
  for (const [r,z,c] of [[1.436,1.331,ink],[1.236,1.771,copper],[1.172,1.924,gold],[0.994,2.167,iron]])
    body.rod(c,[-1.9,1.5,0.587],[-1.9,1.5,z],r,r,22);
  for(let i=0;i<10;i++) {
    const a=i*TAU/10;
    body.orb(gild,-1.9+Math.cos(a)*1.19,1.5+Math.sin(a)*1.19,1.957,0.118);
  }
  body.mesh(frame,mat,true);

  const fire = new Cast();
  fire.rod(hot,[0,0,-0.126],[0,0,0],0.913,0.928,22);
  fire.rod(yellow,[0,0,0],[0,0,0.041],0.595,0.596,21);
  for(let i=0;i<6;i++) {
    const a=i*TAU/6;
    fire.box(ink,0.813*Math.cos(a),0.813*Math.sin(a),0.068,0.416,0.136,0.119,a+0.347);
  }
  fire.box([4,2.1,0.711],0,0,0.097,0.574,0.574,0.181,0.785);
  fire.mesh(heart,glow);

  const cannon = new Cast();
  for(let i=0;i<4;i++) {
    const x=0.733*i-0.942, y=0.917-0.416*Math.abs(i-1.447);
    cannon.rod(ink,[x+0.538,-0.851,0],[x-0.181,y+0.371,0],0.441,0.347);
    cannon.rod(gold,[x-0.181,y+0.351,0],[x-0.264,y+0.598,0],0.403);
    cannon.rod(iron,[x-0.258,y+0.583,0],[x-0.384,y+0.893,0],0.376,0.318);
    cannon.orb(0xff7619,x-0.392,y+0.878,0.114,0.187);
    cannon.orb(red,x,0.037,0.231,0.424,0.522,0.411);
  }
  cannon.mesh(battery,mat,true);

  const head = new Cast(), eyes = new Cast();
  head.plate(iron,[[-1.819,0.398],[-0.622,1.071],[0.538,1.222],[1.068,0.289],[0.031,-0.332],[-1.711,-0.26]],0,1.486);
  head.plate(red,[[-1.889,0.371],[-0.912,0.467],[-0.75,-0.022],[-1.777,-0.227]],0,1.764);
  head.orb(ink,-1.526,0.244,0.897,0.167,0.106,0.089);
  head.plate(ink,[[-0.866,0.332],[0.752,0.946],[0.616,0.045],[-0.178,-0.018]],0.815,0.171);
  eyes.plate(yellow,[[-0.773,0.356],[0.417,0.657],[-0.114,0.146]],0.952,0.112);
  head.plate(red,[[-0.867,0.484],[0.045,1.237],[1.318,1.253],[-0.224,0.586]],0.836,0.318);
  head.rod(gold,[-0.902,0.421,0.988],[1.151,1.169,0.989],0.093,0.159);
  for(const s of [-1,1]) {
    head.rod(copper,[0.282,0.723,0.564*s],[1.227,1.726,0.947*s],0.404,0.281);
    head.rod(gild,[1.227,1.726,0.947*s],[1.591,2.735,1.249*s],0.281,0.016);
    head.rod(gold,[-1.574,0.28,0.592*s],[-1.927,0.939,0.772*s],0.201,0.005);
  }
  const lower = new Cast();
  lower.plate(iron,[[-2.04,-0.412],[-0.211,-0.222],[0.327,0.258],[0.454,-0.369],[-0.43,-0.802],[-1.78,-0.78]],0,1.214);
  lower.rod(gold,[-1.852,-0.662,0.608],[-0.114,-0.529,0.614],0.085);
  for(let i=0;i<4;i++) {
    const x=-1.522+i*0.413;
    head.rod(0xffefd1,[x,-0.138,0.682],[x-0.096,-0.487-(i?0:0.286),0.691],0.164,0.013);
    lower.rod(0xffefd1,[x-0.111,-0.416,0.564],[x-0.136,-0.021,0.613],0.134,0.013);
  }
  eyes.orb(hot,-0.39,-0.407,0.128,0.916,0.528,0.353);
  head.mesh(skull,mat,true);
  lower.mesh(jaw,mat);
  eyes.mesh(skull,glow);
  const wing = joint(frame,0.047,3.047,-0.347);
  const fin = new Cast();
  for(let i=0; i<4; i++) {
    const x=1.234+i*1.517,y=7.33-0.622*i-i*i*0.183;
    const edgeX = x+1.517, edgeY = y-0.622-(2*i+1)*0.183;
    const jointX = (x+edgeX)*0.412, jointY = (y+edgeY)*0.406;
    fin.plate(0x6c1c30,[[0,0],[x,y],[jointX,jointY]],0,0.158);
    fin.plate(0xa82728,[[0,0],[jointX,jointY],[edgeX,edgeY]],0,0.158);
    fin.rod(copper,[x,y,0.1],[jointX,jointY,0.1],0.082,0.053);
    fin.rod(copper,[jointX,jointY,0.1],[edgeX,edgeY,0.1],0.053,0.082);
    fin.rod(ink,[0,0,0.131],[x,y,0.131],0.256,0.068);
    fin.rod(gold,[x-0.123,y-0.112,0.131],[x+0.494,y+0.664,0.138],0.119,0.009);
  }
  fin.mesh(wing,mat);
  return {
    root,
    sync(b,t) {
      root.visible = Boolean(b?.alive);
      if (!root.visible) return;
      const pulse = Math.sin(t*(b.enraged?4.2:2.1));
      frame.setPosition(0,pulse*0.101,0);
      battery.visible = !b.parts.dorsal_turrets?.broken;
      const size = b.coreExposed ? 1.22+0.115*Math.sin(t*10) : 0.931+pulse*0.045;
      heart.setScale(size,size,size);
      heart.setRotation(0,0,t*(b.coreExposed?2:0.47));
      wing.setRotation(0,0,pulse*0.058-0.057);
      jaw.setRotation(0,0,b.coreExposed?0.473:0.107+pulse*0.055);
      skull.setRotation(0,0,b.coreExposed?-0.124:0.028*pulse);
    },
    dispose() { disposeSubtree3D(root); }
  };
}

export function createArenaPropsView3D(props) {
  const root = new Object3D();
  root.name = 'ArenaProps3D';

  const mat = enamel();
  const entries = props.map(p => {
    const b = new Cast(0.82);
    if (p.kind==='barrel') {
      b.rod(0xd12717,[0,-0.925,0],[0,0.925,0],0.745,0.745,16);
      for (const y of [-0.921,0.528,0.871]) {
        b.rod(iron,[0,y-0.064,0],[0,y+0.068,0],0.795,0.795,16);
        b.rod(gold,[0,y+0.054,0],[0,y+0.109,0],0.815,0.811,16);
      }
      b.box(0xffc340,0,0,0.742,0.648,0.648,0.082,0.785);
      b.box(ink,0,0.077,0.798,0.132,0.329,0.042);
      b.orb(ink,0,-0.196,0.794,0.088);
      b.rod(iron,[0,0.94,0],[0,1.297,0],0.144,0.11);
      b.orb(0xff891d,0,1.307,0,0.146);
    } else if (p.kind==='crystal') {
      for(const i of [-1,0,1]) {
        const c = i ? 0x0075b1 : 0x00dbed;
        const y = i ? 0.26 : 0.802;
        const mid = [i*0.442,y,i*0.143];
        b.rod(c,[0,-0.739,0],mid,i?0.067:0.279,0.325,6);
        b.rod(0x9dfbff,mid,[i*0.731,y+0.527,i*0.153],0.325,0.008,6);
      }
      b.rod(iron,[0,-0.946,0],[0,-0.534,0],0.311,0.631);
      b.rod(gold,[0,-0.584,0],[0,-0.418,0],0.628,0.708);
    } else {
      for(const [c,r,z] of [[ink,1,0.12],[0xfc2822,0.94,0.139],[0xffedda,0.73,0.166],[0xe11717,0.48,0.208],[gild,0.214,0.23]]) {
        b.rod(c,[0,0,-z],[0,0,z],r,r,24);
      }
    }
    const node=b.mesh(root,mat,true);
    node.setPosition(p.x,p.y,0);
    node.setScale(p.radius,p.radius,p.radius);
    return {node,kind:p.kind};
  });

  return {
    root,
    sync(simProps, timeSeconds) {
      for (let i = 0; i < entries.length; i++) {
        const view = entries[i];
        const sim = simProps[i];
        if (!sim || !sim.alive) {
          view.node.visible = false;
          continue;
        }
        view.node.visible = true;
        const bob = view.kind === 'target' || view.kind === 'crystal'
          ? Math.sin(timeSeconds * 2.6 + i * 1.4) * 0.18
          : 0;
        view.node.setPosition(sim.x, sim.y + bob, 0);
        if (view.kind === 'crystal') {
          view.node.setRotation(0, timeSeconds * 0.9, 0);
        }
      }
    },
    dispose() {
      disposeSubtree3D(root);
    }
  };
}
