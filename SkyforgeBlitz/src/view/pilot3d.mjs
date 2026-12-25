// Hand-built, articulated pilots. Each part is modelled in its own rest frame.
import { Object3D, disposeSubtree3D, Mesh3D, createSphereGeometry3D, createStandardMaterial3D,
  createTorusGeometry3D, createUnlitMaterial3D, createCustomShader3D } from '@egret/engine/world3d';
import { HEROES } from '../sim/heroes.mjs';
import { Cast, TAU, joint, enamel, gold, gild, copper, iron, ink } from './atelier3d.mjs';

const leather = 0x612f26, sky = 0x125196, red = 0xba2026, ivory = 0xffe6ba;
const sides = [-1,1];

// Keep the ascending chevrons on the shell during jumps and knockback.
function phaseShield() {
  const mat = createUnlitMaterial3D({
    color:[0.14,0.76,1.66], opacity:0.24, blending:'additive', depthWrite:false
  });
  mat.shader = createCustomShader3D({
    key: 'skyforge-phase-shield-v1', objectSpace: true, uniforms: [0,0,0,0],
    glsl: `
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float rim = 1.0 - abs(objectNormal.z);
  float wave = objectPosition.y + 0.32 * abs(objectPosition.x);
  float band = smoothstep(0.72, 0.99, cos(wave * 8.0 - uCustom[0].x));
  float charge = rim * rim + (0.16 + 0.55 * rim) * band;
  return vec4(base.rgb * 0.38 + vec3(0.5, 2.6, 3.2) * charge, base.a);
}`,
    wgsl: `
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let rim = 1.0 - abs(objectNormal.z);
  let wave = objectPosition.y + 0.32 * abs(objectPosition.x);
  let band = smoothstep(0.72, 0.99, cos(wave * 8.0 - material.custom[0].x));
  let charge = rim * rim + (0.16 + 0.55 * rim) * band;
  return vec4f(base.rgb * 0.38 + vec3f(0.5, 2.6, 3.2) * charge, base.a);
}`
  });
  return mat;
}

function goggles(b, x,y,z, r) {
  const ring = (c,s,a,d) => b.rod(c,[x,y,z+a*r],[x,y,z+d*r],s*r,s*r,24);
  ring(ink,1.1,-0.6,0.1);
  ring(gold,1,0.08,0.46);
  ring(gild,0.95,0.46,0.54);
  ring(ink,0.81,0.54,0.59);
  b.orb(0x075a7e,x,y,z+0.6*r,r*0.71,r*0.71,r*0.26,0,20);
  b.orb(0x4aeaff,x-r*0.14,y+r*0.19,z+0.8*r,r*0.5,r*0.22,r*0.064,0.53);
  b.orb(0xffffff,x-r*0.27,y+r*0.24,z+0.85*r,r*0.14);
  b.orb(0x34bfd6,x+r*0.33,y-r*0.3,z+0.8*r,r*0.22,r*0.07,r*0.04,0.55);
}

function pilotHead(id, p, detail) {
  const b = new Cast(detail);
  const buck = id==='buck', fizz = id==='fizz';
  const w = buck ? 0.405 : 0.35;
  b.orb(p.skin,0,0,0,w,0.365,0.349,0,24);
  for (const s of sides) {
    if (fizz) {
      b.plate(p.skin,[[0.25*s,0.14],[0.67*s,0.26],[0.43*s,-0.062],[0.27*s,-0.096]],0,0.11);
      b.plate(0x744037,[[0.31*s,0.07],[0.59*s,0.194],[0.41*s,-0.038]],0.061,0.018);
      b.orb(gild,s*0.448,-0.05,0.06,0.04);
      goggles(b,s*0.158,0.034,0.31,0.15);
    } else {
      b.orb(p.skin,s*(w-0.01),-0.015,0,0.082,0.11,0.07);
      b.orb(0x963d2a,s*(w+0.018),-0.014,0.046,0.042,0.066,0.024);
      // Slanted brows and glossy inlaid eyes.
      b.orb(0xf8e5c2,s*0.155,0.001,0.322,0.093,0.081,0.043,0.14*s,16);
      b.orb(ink,s*0.141,0,0.352,0.059,0.074,0.034,0.08*s,16);
      b.orb(0xffffff,s*0.133-0.014,0.024,0.383,0.016,0.016,0.008);
      b.orb(0x501c19,s*0.151,0.077,0.359,0.13,buck?0.043:0.028,0.045,0.31*s,16);
      b.orb(0xec825d,s*0.213,-0.079,0.271,0.078,0.028,0.038,0.23*s);
    }
  }
  if (buck) {
    // Scalloped beard, looped moustache, cap and paired aviation lenses.
    b.orb(0x8e2f18,0,-0.267,0.12,0.386,0.217,0.247,0,20);
    for (let i=-3; i<=3; i++) {
      const a = i*0.39, x = Math.sin(a)*0.33, z = 0.145+Math.cos(a)*0.221;
      b.orb(i%2 ? 0xb63a12 : p.hair,x,-0.313+0.023*Math.abs(i),z,0.08,0.175,0.081,-i*0.052,12);
      b.rod(0xe96418,[x,-0.28,z+0.08],[x*0.86,-0.47+Math.abs(i)*0.032,z+0.05],0.029,0.003,8);
    }
    for (const s of sides) {
      b.orb(0xa43214,s*0.35,-0.023,0.119,0.091,0.196,0.109,-s*0.34);
      b.orb(0xd84d15,s*0.15,-0.173,0.408,0.174,0.088,0.076,-s*0.36,18);
      b.orb(0xf16818,s*0.289,-0.197,0.398,0.114,0.046,0.054,s*0.42,14);
      b.rod(0xfe8a24,[s*0.067,-0.127,0.472],[s*0.26,-0.188,0.468],0.018,0.003,8);
      b.rod(gold,[s*0.195,-0.375,0.307],[s*0.2,-0.31,0.32],0.096,0.099);
      b.orb(gild,s*0.191,-0.342,0.409,0.026);
    }
    b.orb(0xed9061,0,-0.075,0.409,0.111,0.076,0.093,0,20);
    b.orb(0x132a54,0,0.206,-0.045,0.456,0.31,0.417,0,28);
    b.orb(sky,0,0.25,-0.048,0.435,0.282,0.403,0,28);
    b.rod(0x482325,[0,0.116,-0.008],[0,0.229,-0.008],0.454,0.451,32);
    b.rod(gold,[0,0.115,-0.008],[0,0.145,-0.008],0.463,0.463,32);
    b.orb(gold,0,0.516,-0.05,0.094,0.044,0.094);
    for (const s of sides) {
      b.orb(leather,s*0.414,0.059,-0.018,0.079,0.17,0.164);
      b.rod(gold,[s*0.469,0.056,-0.019],[s*0.499,0.056,-0.019],0.128,0.122,18);
      b.rod(iron,[s*0.499,0.056,-0.019],[s*0.51,0.056,-0.019],0.084,0.081,16);
      b.orb(gild,s*0.507,0.056,-0.019,0.041);
      goggles(b,s*0.18,0.288,0.331,0.164);
      b.rod(gild,[s*0.364,0.258,0.259],[s*0.426,0.21,0.173],0.03);
    }
    b.box(gold,0,0.25,0.385,0.12,0.071,0.087);
  } else {
    if (!fizz) b.orb(0x633126,0,-0.132,0.32,0.066,0.012,0.011,-0.11);
    b.orb(p.hair,0,0.174,-0.083,0.381,0.25,0.343,0,16);
    if (id==='vex') {
      for (const s of sides) {
        b.orb(p.hair,s*0.327,0.046,0.106,0.082,0.223,0.128,0.23*s);
        b.orb(p.trim,s*0.364,-0.003,0.024,0.057,0.123,0.12);
      }
      for (let i=-2;i<3;i++) {
        b.orb(i%2 ? p.hair : 0x08788a,i*0.122,0.312,0.137-i*i*0.025,0.126,0.234,0.177,-0.783);
      }
      b.orb(p.hair,-0.253,0.228,0.258,0.106,0.255,0.084,-0.65);
      b.orb(p.trim,0.039,0.301,0.298,0.068,0.236,0.064,-0.92);
    } else if (fizz) {
      b.orb(p.skin,0,-0.084,0.363,0.095,0.072,0.114);
      for (let i=-1; i<=1; i++) b.rod(p.hair,[0,0.26,0.12],[i*0.24,0.59-0.09*Math.abs(i),-0.03],0.131,0.008);
      b.rod(leather,[0,0.165,0],[0,0.225,0],0.394,0.381,20);
    } else {
      for (let i=-2;i<=2;i++) b.rod(red,[0,0.245,i*0.119],[0,0.618-i*i*0.035,i*0.163],0.111,0.019);
      b.orb(iron,0,-0.171,0.211,0.3,0.207,0.164);
      for (let i=-2; i<=2; i++) b.box(p.glow,i*0.06,-0.161,0.374-i*i*0.004,0.032,0.12,0.022);
    }
  }
  return b;
}

function launcher(id, pivot, material, detail) {
  const p = HEROES[id].palette;
  const b = new Cast(detail), barrel = joint(pivot);
  const beam = (color,a,x,r,rEnd=r) => b.rod(color,[a,0,0],[x,0,0],r,rEnd,24);
  const spinner = joint(barrel,1.02,0,0);
  beam(iron,-0.16,0.26,0.205);
  beam(gold,-0.102,-0.05,0.221);
  b.box(leather,0.03,-0.23,0,0.152,0.326,0.152,-0.21);
  b.orb(0x442223,0.036,-0.271,0.062,0.155,0.148,0.14);
  for (let i=0; i<3; i++) b.orb(0x853c22,0.078,-0.205-0.071*i,0.18,0.087,0.043,0.052);
  if (id==='vex') {
    for(const s of sides) {
      b.box(iron,0.784,s*0.101,0,1.166,0.132,0.221);
      b.box(p.trim,0.836,s*0.08,0.116,0.986,0.038,0.034);
      b.box(ivory,0.536,s*0.141,0.092,0.556,0.046,0.064);
    }
    beam(p.trim,0.25,1.255,0.046);
    b.box(ink,0.25,0.2,0,0.166,0.17,0.1);
    b.rod(iron,[0.002,0.283,0],[0.556,0.283,0],0.073,0.105);
    b.orb(p.trim,0.554,0.283,0,0.036,0.082,0.082);
  } else if (id==='rex') {
    b.box(red,0.525,0,0,0.881,0.367,0.262);
    b.box(p.glow,0.476,0,0.133,0.561,0.07,0.02);
    const blade = new Cast(detail);
    for (let i=0;i<12;i++) {
      const a=i*TAU/12;
      blade.box(0xabbac3,Math.cos(a)*0.304,Math.sin(a)*0.304,0,0.149,0.106,0.096,a+0.46);
    }
    for(const [r,c,z] of [[0.314,iron,0.08],[0.249,p.glow,0.096],[0.19,ink,0.126],[0.083,gild,0.143]])
      blade.rod(c,[0,0,-z],[0,0,z],r,r,20);
    blade.mesh(spinner,material);
  } else {
    const cryo = id==='fizz';
    beam(ink,0.14,0.985,0.256,0.289);
    beam(copper,0.12,0.304,0.288);
    beam(gold,0.14,0.261,0.31);
    beam(gild,0.154,0.182,0.317);
    beam(cryo?0x4ed9ff:0xff5911,0.336,0.728,0.271,0.286);
    for(let i=0; i<12; i++) {
      const a=i*TAU/12, y=Math.cos(a), z=Math.sin(a);
      b.rod(iron,[0.289,y*0.261,z*0.261],[0.766,y*0.273,z*0.273],0.059);
      b.orb(gild,0.212,0.305*y,0.305*z,0.027);
      if (cryo && i%2===0) b.rod(p.trim,[0.801,0.254*y,0.254*z],[1.253,y*0.435,z*0.435],0.078,0.002);
    }
    beam(copper,0.69,0.765,0.297,0.356);
    beam(gold,0.763,0.966,0.356,0.379);
    beam(iron,0.799,0.916,0.372,0.385);
    beam(gild,0.95,1.016,0.39,0.36);
    beam(0x421e1e,1.016,1.026,0.294);
    beam(p.glow,1.026,1.032,0.248);
    beam(ink,1.032,1.038,0.204);
    for(let i=0;i<12;i++) {
      const a=i*TAU/12;
      b.orb(gold,0.856,Math.cos(a)*0.378,Math.sin(a)*0.378,0.032);
    }
    b.rod(iron,[0.193,0,0.29],[0.193,0,0.357],0.123,0.123,16);
    b.rod(ivory,[0.193,0,0.357],[0.193,0,0.37],0.094,0.094,16);
    b.box(red,0.219,0.018,0.375,0.101,0.021,0.018,0.73);
  }
  b.mesh(barrel,material,true);
  return {barrel, spinner};
}

export function createHeroActor3D(actor, showcase=false) {
  const root = new Object3D();
  const id = actor.heroId, p = HEROES[id].palette;
  const buck = id==='buck', heavy = buck || id==='rex';
  const uniform = actor.team===1 && buck ? 0xb7212c : p.armor;
  const mat = enamel(), detail = showcase ? 1 : 0.52;
  const body = joint(root), chest = joint(body), head = joint(chest,0,1.412,0.02);
  root.name = 'Pilot-'+id;
  const scale = showcase ? 1 : id==='fizz' ? 1.13 : 1.252;
  root.setScale(scale,scale,scale);
  const legs = sides.map(s=>{
    const leg = joint(body,s*0.213,0.45,-s*0.062), b = new Cast(detail);
    b.rod(iron,[0,-0.355,0],[0,0.109,0],0.143,0.149);
    b.orb(leather,0,-0.292,0.064,0.19,0.151,0.24);
    b.orb(ink,0,-0.391,0.057,0.201,0.065,0.25);
    b.orb(0x394053,0,-0.307,0.182,0.18,0.104,0.139);
    b.rod(gold,[0,-0.194,0],[0,-0.143,0],0.186,0.195);
    b.orb(uniform,0,-0.111,0.141,0.137,0.112,0.056);
    b.orb(gild,0,-0.114,0.189,0.038);
    if (showcase) {
      b.rod(gold,[0,-0.347,0.037],[0,-0.323,0.037],0.207,0.207,20);
      for(const sign of sides) b.orb(gild,sign*0.091,-0.278,0.293,0.016);
    }
    b.mesh(leg,mat,true);
    return leg;
  });

  const b = new Cast(detail);
  const w = heavy?0.411:0.331;
  b.orb(uniform,0,0.747,0,w,0.428,0.321,0,18);
  b.rod(leather,[0,0.462,0],[0,0.59,0],w,w,18);
  b.box(gold,0,0.533,w-0.012,0.241,0.174,0.074);
  b.box(ink,0,0.533,w+0.029,0.157,0.091,0.019);
  b.box(gild,0,0.533,w+0.042,0.059,0.059,0.022,0.78);
  for (const s of sides) {
    const x = (w+0.089)*s, r = heavy?0.253:0.164;
    b.rod(leather,[x,0.94,0],[x*1.18,0.676,0.173],r*0.6,r*0.71);
    b.orb(uniform,x,0.982,0,r,r*0.968,r*1.05,0,18);
    b.rod(gold,[x,0.86,0],[x,0.94,0],r*1.061,r*1.052,20);
    b.rod(gild,[x,0.923,0],[x,0.941,0],r*1.072,r*1.072,20);
    for (let k=-1; k<=1;k++) b.orb(gild,x+Math.sin(k)*r*0.88,1.001,Math.cos(k)*r,0.03);
    if (showcase) {
      b.rod(iron,[x,0.834,0],[x,0.861,0],r*1.009,r*1.022,20);
      for(const sign of sides) {
        b.plate(gild,[[x+sign*0.019,1.098],[x+sign*0.121,1.122],
          [x+sign*0.087,1.061],[x,1.032]],0.256,0.031);
        b.rod(gold,[x+sign*0.067,0.885,0.259],[x+sign*0.149,0.884,0.228],0.011);
      }
      b.box(gold,x,1.049,0.272,0.091,0.091,0.039,0.785);
      b.box(0x16bbd2,x,1.049,0.295,0.052,0.052,0.021,0.785);
    }
    if (s<0 || !showcase) {
      b.rod(gold,[x*1.18,0.655,0.083],[x*1.23,0.635,0.223],0.166,0.177);
      b.orb(leather,x*1.235,0.606,0.286,0.177,0.188,0.171);
      for(let k=-1;k<2;k++) b.orb(0x8a4331,x*1.25+0.086*k,0.606,0.428,0.055,0.101,0.056);
      b.orb(leather,x*1.011,0.651,0.382,0.079,0.115,0.074);
    }
    const tankX = s*w*0.73, h = buck?1.373:1.295;
    b.rod(iron,[tankX,0.535,-0.309],[tankX,h,-0.345],0.146,0.123);
    b.rod(buck?copper:p.glow,[tankX,0.651,-0.32],[tankX,h-0.076,-0.342],0.152,0.135);
    for(const y of [0.693,0.981,h-0.058]) b.rod(gold,[tankX,y,-0.339],[tankX,y+0.058,-0.339],0.158);
    if (id==='rex') b.rod(0xabbac3,[x,1.109,0],[x*1.563,1.461,0],0.144,0.004);
    if (buck) {
      b.rod(iron,[tankX,h,-0.34],[tankX*1.55,1.576,-0.366],0.093);
      b.rod(gold,[tankX*1.55,1.553,-0.366],[tankX*1.66,1.639,-0.366],0.112,0.119);
    }
    b.rod(leather,[s*0.141,0.589,0.315],[s*0.262,0.953,0.239],0.063);
    if(showcase) {
      b.box(gold,s*0.175,0.697,0.355,0.129,0.05,0.019,-s*0.32);
      b.orb(gild,s*0.215,0.789,0.347,0.023);
      b.orb(gild,s*0.247,0.507,0.328,0.019);
      b.orb(gild,s*0.316,0.507,0.264,0.019);
      b.rod(gold,[x*1.154,0.714,0.103],[x*1.173,0.737,0.087],0.174);
    }
  }
  b.orb(p.scarf??red,0,1.081,-0.017,0.405,0.12,0.349);
  b.orb(gold,0,0.83,0.295,0.132,0.135,0.064);
  b.orb(p.glow,0,0.838,0.354,0.084,0.084,0.041);
  b.mesh(chest,mat,true);
  pilotHead(id,p,detail).mesh(head,mat,true);

  const scarf = joint(chest,-0.219,1.09,-0.239);
  const silk = new Cast(detail);
  const cloth = p.scarf??red;
  silk.plate(cloth,[[0,0.072],[-0.48,0.248],[-0.696,0.058],[-0.074,-0.114]],0,0.071);
  silk.plate(cloth,[[-0.48,0.248],[-1.12,0.153],[-0.92,-0.022],[-0.696,0.058]],0,0.07);
  silk.plate(cloth,[[-0.696,0.06],[-1.231,-0.166],[-0.855,-0.137]],-0.047,0.06);
  silk.rod(gild,[-0.808,0.161,0.036],[-0.899,0.013,0.036],0.016);
  silk.rod(gold,[-0.749,0.194,0.036],[-0.849,0.009,0.036],0.009);
  silk.plate(0x781325,[[-0.696,0.058],[-0.92,-0.022],[-0.759,-0.012]],-0.014,0.048);
  silk.mesh(scarf,mat);

  const pivot = joint(root);
  const {barrel,spinner} = launcher(id,pivot,mat,detail);
  barrel.name = 'Barrel';
  const shield = new Mesh3D(createSphereGeometry3D({radius:1.302,widthSegments:16,heightSegments:10}),
    phaseShield());
  shield.name = 'PhaseShield';
  shield.setPosition(0,0.96,0);
  root.addChild(shield);
  const frozen = new Mesh3D(createSphereGeometry3D({radius:1,widthSegments:6,heightSegments:5}),
    createStandardMaterial3D({color:0x61ddff,alphaMode:'blend',opacity:0.6,roughness:0.26}));
  frozen.setPosition(0,0.951,0);
  frozen.setScale(0.947,1.21,0.836);
  root.addChild(frozen);
  const ring = new Mesh3D(createTorusGeometry3D({radius:0.846,tube:0.044,radialSegments:6,tubularSegments:24}),
    createUnlitMaterial3D({color:actor.team===0?[0.13,1.68,1.28]:[2,0.21,0.1]}));
  ring.setRotation(Math.PI/2,0,0);
  ring.setPosition(0,0.075,0);
  root.addChild(ring);
  // A short flash follows the same local muzzle axis as the fired shot.
  const flash = new Mesh3D(createSphereGeometry3D({radius:1,widthSegments:8,heightSegments:5}),
    createUnlitMaterial3D({color:p.glow,blending:'additive',opacity:0.83,depthWrite:false}));
  flash.setPosition(id==='vex'?1.448:1.187,0,0);
  flash.visible = false;
  barrel.addChild(flash);
  let lastX=actor.x, stride=0, step=0, recoil=0, flare=0;
  return {
    root,
    kickRecoil(strength = 0.38, reducedMotion = false) {
      recoil = strength;
      flare = reducedMotion ? 0 : 0.134;
    },
    sync(a,dt,t,active,reducedMotion=false) {
      root.visible = a.alive;
      if (!a.alive) return;
      if (!showcase) root.setPosition(a.x,a.y,0);
      const side = showcase || a.facing>=0 ? 1 : -1;
      const distance = a.x-lastX;
      lastX=a.x;
      step += distance*5.5;
      stride += (Math.min(1,Math.abs(distance)*10)-stride)*Math.min(1,dt*18);
      legs[0].setRotation(stride*Math.sin(step),0,0);
      legs[1].setRotation(-stride*Math.sin(step),0,0);
      recoil = Math.max(0,recoil-dt*1.86);
      flare = Math.max(0,flare-dt);
      flash.visible = flare>0;
      if (flash.visible) flash.setScale(5.121*flare,3.04*flare,3.04*flare);
      const breathe = Math.sin(t*2.69)*0.017;
      body.setRotation(0,showcase?0.094:side*0.644,0);
      chest.setPosition(-side*recoil*0.16,breathe+Math.abs(Math.sin(step))*stride*0.1,0);
      chest.setRotation(0,0,side*recoil*0.167);
      head.setRotation(-0.045+0.031*Math.sin(t*1.79),showcase?0.07*Math.sin(t):side*0.331,-0.061);
      scarf.setPosition(-0.219*side,1.09,-0.239);
      scarf.setRotation(0,showcase?-0.39:side===1?0.09:Math.PI,0.106*Math.sin(t*3.39));
      const angle = a.aimAngle*Math.PI/180;
      pivot.setPosition(showcase?0.43:0.476*side,0.839+breathe,showcase?0.362:0.352);
      pivot.setRotation(0,showcase?-0.751:side===1?0:Math.PI,showcase?0.55:angle);
      barrel.setPosition(-recoil,0,0);
      spinner.setRotation(0,0,-t*(active?14:6));
      shield.visible = !showcase && a.shieldTurns>0;
      if (shield.visible) shield.material.shader.uniforms[0] = reducedMotion ? 0 : t * 3;
      frozen.visible = !showcase && a.frozenTurns>0;
      ring.visible = active && !showcase;
      const pulse = 1+Math.sin(t*5.2)*0.063;
      ring.setScale(pulse,pulse,1);
    },
    dispose() { disposeSubtree3D(root); }
  };
}
