import { Mesh3D, createGeometry3D, createCustomShader3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { createDetailBatch, wallFrame, screenWindow, tileEaves, releaseBatch } from './dream-craft.mjs';
import { innTables } from './dream-inn-seats.mjs';
import { casements } from './dream-window-light.mjs';

const wood = 0x80402b, darkWood = 0x3d211e, lacquer = 0xb54829, brass = 0xd29a54;
const jade = 0x347375, silk = 0xf3d9a7;
const innLights = river => river ? [21.67,25.74,28.47] : [21.67,24.98,28.47];

// Tapering ink strokes on the same silk as the landscape. Leave a blank
// corner on the right for the seal, even on the shorter cabinet scroll.
function brushwork(b, at, plum) {
  const ink = 0x203837;
  function stroke(x,y,u,v,w,tone=ink) {
    const k = w/Math.hypot(u-x,v-y);
    const a = (v-y)*k, c = (x-u)*k;
    b.face(tone,at(x-a,y-c),at(x+a,y+c),at(u+a*.43,v+c*.43),at(u-a*.43,v-c*.43));
  }
  if (plum) {
    for (const line of [[.06,.04,.23,.30,.045],[.21,.28,.48,.43,.033],[.46,.42,.60,.70,.023],
      [.59,.69,.78,.87,.013],[.31,.34,.26,.66,.019],[.26,.62,.12,.81,.012],
      [.50,.49,.76,.39,.017],[.74,.39,.94,.56,.011],[.60,.71,.53,.93,.011]]) stroke(...line);
    for (const [x,y,r] of [[.16,.77,.06],[.29,.62,.072],[.29,.78,.036],[.58,.71,.074],
      [.72,.82,.049],[.52,.91,.044],[.78,.40,.066],[.88,.52,.049],[.48,.45,.051]]) {
      const petal = a => at(x+r*Math.cos(a),y+1.21*r*Math.sin(a),.005);
      for (let i=0;i<5;i++) {
        const a=i*Math.PI*.4+x;
        b.triangle(0x9d1e29,petal(a),petal(a+1.1),at(x,y,.005),0xffae69);
      }
    }
  } else {
    for (const [x,y,u,v,w] of [[.12,.03,.21,.44,.031],[.21,.46,.34,.97,.025],
      [.41,.03,.43,.56,.019],[.43,.58,.41,.95,.014]]) stroke(x,y,u,v,w);
    for (const [x,y,u,v,tone] of [[.43,.57,.17,.72,0x749184],[.43,.57,.71,.45,0x749184],
      [.20,.44,.55,.62,ink],[.28,.75,.55,.85,ink],[.15,.20,.33,.36,ink],[.56,.62,.79,.57,ink]]) {
      stroke(x,y,u,v,.011,tone);
      const direction = Math.sign(u-x);
      for (const [dx,dy] of [[.135,.08],[.159,-.06],[.122,-.19],[.025,-.22],[-.059,-.16]]) {
        const a = direction*dx, h = dy+.042*Math.sin(27*v);
        b.face(tone,at(u,v,.005),at(u+.53*a-.14*h,v+.56*h+.14*a,.005),
          at(u+a,v+h,.005),at(u+.37*a+.09*h,v+.35*h-.09*a,.005),0x365951);
      }
    }
  }
}

// Painted silk mounted over brocade. Keep both dowels clear of the borrowed
// chair backs. The ridge facets become successively darker towards the river.
function scroll(b, wall, center, y, width, height, subject) {
  const { at, beam, panel } = wall;
  panel(center,y,.152,width,height,0x244843,0x597872);
  panel(center,y+.10,.161,width-.13,height-.20,0xdbc49c,0xffefca);
  for (const h of [y-.024,y+height-.024]) {
    beam(center,h,.16,width+.16,.048,.066,darkWood);
    for (const sign of [-1,1]) beam(center+sign*(width/2+.065),h,.16,.057,.052,.073,brass);
  }
  panel(center+width*.33,y+height*.76,.181,.076,.088,0xbc3e2a);
  if (subject) {
    const paper = (s,t,d=0) => at(center+(s-.5)*(width-.15),y+.12+t*(height-.24),.169+d);
    brushwork(b,paper,subject==='plum');
    return;
  }
  for (let layer=0;layer<3;layer++) {
    const point = (u,v) => at(center+u*(width-.15), y+.12+v*(height-.24),.167+layer*.006);
    const tone = [0x93aca1,0x4e827e,0x204a51][layer];
    const base = [0xdbc89d,0xc0cdb0,0x76a497][layer];
    let last = 0;
    for (let i=1;i<=20;i++) {
      const right = i/20-.5, left = right-.05;
      const peak = (.36+.35*Math.sin(i*.67+layer*2.2)**4+.18*Math.cos(i*1.9)**2)*(1-layer*.29);
      b.face(base,point(left,0),point(right,0),point(right,peak),point(left,last),tone);
      last = peak;
    }
  }
}

function manuscripts(b, x, y, z) {
  for (const [i,cover] of [jade,0x79392a,0x233d59].entries()) {
    const u = x + (i%2)*.036, v = y + i*.073;
    b.board(u,v,z,.445,.062,.31,0xe7cfa2,0x9b7145);
    b.board(u,v+.059,z,.464,.015,.33,cover);
    b.board(u-.173,v+.075,z,.012,0,.33,silk);
    if (i===2) b.board(u+.131,v+.076,z-.035,.064,0,.17,silk);
  }
}

function plumBough(b, x, y, z) {
  b.turn(x,y,z,8,[[0,.10,0x19353f],[.055,.105,0x98c3b1],[.135,.145,0x317576],
    [.25,.114,0x5da39e],[.32,.057,0xafe2c1],[.385,.066,brass],[.386,0,0x372623]]);
  for (let j=0;j<5;j++) {
    const direction = j*2.4;
    const p = (s,t=0) => [x+Math.cos(direction)*s*.39+t, y+.36+s*(.28+j*.092), z+Math.sin(direction)*s*.37];
    b.triangle(wood,p(0,-.019),p(0,.019),p(1.09));
    for (const node of [.57,.78,1]) {
      const [a,h,c] = p(node);
      b.triangle(0x315849,[a,h,c],[a-.045,h+.026,c+.025],[a-.11,h+.10,c+.03],0xb8bc6f);
      for (let k=0;k<4;k++) {
        const theta = k*Math.PI/2+j;
        b.triangle(0xd73223,[a,h,c],[a+.072*Math.cos(theta),h+.026,c+.072*Math.sin(theta)],
          [a+.062*Math.cos(theta+1.4),h+.064,c+.062*Math.sin(theta+1.4)],0xffb587);
      }
    }
  }
}

function homeInterior(b) {
  const north = wallFrame(b,19.79,0,16.995), west = wallFrame(b,14.76,0,21.36,true);
  for (const [wall,width] of [[north,10.18],[west,8.8]]) {
    tileEaves(b,wall,width,2.41,.34,.12);
    for (const [v,h,tone] of [[.11,.142,darkWood],[.72,.082,wood],[2.09,.112,wood],[2.18,.03,brass]]) {
      wall.beam(0,v,.109,width,h,.083,tone,darkWood);
    }
    for (let i=0; i<=4; i++) {
      const u = (i/4-.5)*(width-.18);
      wall.beam(u,.105,.107,.132,2.188,.151,wood,darkWood);
      wall.beam(u,.098,.109,.211,.28,.197,0x7c7962,0x383838);
      for (const [v,w,c] of [[.36,.19,brass],[1.94,.21,brass],[2.01,.33,wood],[2.17,.54,darkWood]]) {
        wall.beam(u,v,.121,w,.079,.23,c);
      }
    }
  }
  // West-facing casements look into the dining room rather than over the chests.
  for (const u of [-2.75,-1.63,1.53,2.70]) screenWindow(west,u,.875,.139,1.03,1.11);
  scroll(b,wallFrame(b,14.96,0,21.36,true),-.04,.73,1.47,1.31,'bamboo');
  scroll(b,north,-.80,1.23,1.20,.83);
  scroll(b,north,3.225,1.10,1.19,.99,'plum');
  manuscripts(b,21.83,.984,17.69);
  manuscripts(b,23.54,.984,17.62);
  plumBough(b,24.13,.984,17.7);
  // Woven strip on the existing square dining table, below the porcelain.
  b.board(18.28,1.112,22.55,.53,0,1.66,0x943f2b);
  for (const sign of [-1,1]) {
    b.board(18.28+.22*sign,1.114,22.55,.019,0,1.66,brass);
    b.board(18.28,1.115,22.55+.76*sign,.52,0,.024,brass);
  }
  // Tiny feet and brass pulls at cupboard height.
  for (const x of [15.75,21.875,22.947,24.01]) {
    for (const side of [-1,1]) {
      b.board(x+side*.082,.493,18.056,.044,.147,.046,brass,wood);
      b.board(x+side*.429,.165,18.054,.056,.738,.039,wood,darkWood);
    }
    b.board(x,.897,18.046,1.063,.037,.052,brass,wood);
  }
  for (const [x,z,w,d] of [[24.815,19.53,.27,5.42],[26.23,21.98,2.93,.27],[27.76,17.01,6.13,.27],
    [17.99,25.705,6.82,.27],[21.28,27.32,.27,5.15],[22.66,24.81,2.79,.27],[28.23,24.81,5.15,.27]]) {
    const across = w>d;
    b.board(x,2.31,z,w,.075,d,0x405457,0x243839);
    b.board(x,2.381,z,across ? w : .098,.047,across ? .098 : d,0x6b817e,0x203a40);
    for (const side of [-1,1]) {
      const a=x+(across?0:side*(w/2-.11)), c=z+(across?side*(d/2-.11):0);
      b.board(a,.09,c,.155,2.217,.158,wood,darkWood);
      b.board(a,2.045,c,.196,.072,.195,brass);
    }
    for (const h of [.102,2.151]) b.board(x,h,z,across ? w : .212,.118,across ? .212 : d,wood,darkWood);
  }
}

// Keep the centre of the portal open at every camera distance. The two
// short eave returns stop at the posts instead of covering the traveller.
function shopFront(b, river) {
  const center = river ? 22.94 : 22.84, z=25.88;
  const cloth = river ? jade : 0x963431;
  const tile=0x2a4448;
  for (const side of [-1,1]) {
    const x = center+side*(river ? 1.57 : 1.70);
    const outer=x+side*.85;
    for (const [y,h,w,c] of [[.05,.16,.345,darkWood],[.21,.07,.361,brass],
      [.28,1.69,.263,wood],[1.94,.085,.331,brass],[2.03,.12,.403,darkWood]]) {
      b.board(x,y,z,w,h,w,c,darkWood);
    }
    b.board(outer,2.12,z,1.99,.15,.37,wood,darkWood);
    b.board(outer,2.1,z+.17,2,.038,.07,brass);
    b.board(x,2.23,z+.32,.112,.107,.92,wood,darkWood);
    b.lantern(x,1.91,z+.67);
    for (const sign of [-1,1]) {
      const tip=outer+sign;
      b.face(tile,[outer,2.48,z],[tip,2.59,z],[tip,2.39,z+.47],[outer,2.29,z+.47],0x446568);
      b.face(tile,[outer,2.29,z+.47],[tip,2.39,z+.47],[tip,2.31,z+.47],[outer,2.21,z+.47],0x203539);
    }
    // Split silk with hand-cut gold borders. Recess the paper behind the
    // tassel so the doorway and the journey beyond it stay legible.
    b.board(outer,.60,z+.137,.44,1.41,.033,cloth,darkWood);
    for (const sign of [-1,1]) b.board(outer+sign*.176,.62,z+.17,.021,1.37,.012,brass);
    for (let i=-1;i<=1;i++) {
      const a=1.31+i*.331, r=i ? .059 : .11;
      const p=(u,v)=>[outer+u,a+v,z+.18];
      b.face(i ? brass : silk,p(-r,0),p(0,r*1.32),p(r,0),p(0,-r*1.32));
    }
    for (let i=0; i<5; i++) b.stone(center+side*(3.15+.31*Math.sin(i*1.8)),.003,28.53+i*.72,.28,.29,.096);
    for (let i=0;i<21;i++) {
      const x=center+side*(3.36+Math.sin(i)*.32);
      const a=28.61+Math.cos(5*i)*.37+i*.14;
      b.triangle(0x4b6434,[x-.067,.01,a],[x+.087,.01,a],[x+Math.sin(7*i)*.13,.13+.14*(i%3),a+.13],i%5?0xa8b667:0xffc968);
    }
  }
}

function innInterior(b, river) {
  shopFront(b, river);
  const dx = river ? .50 : 0;
  const north = wallFrame(b,23.42+dx,0,15.015), west = wallFrame(b,17.015+dx,0,20.35,true);
  for (const [wall,width] of [[north,12.92],[west,10.84]]) {
    tileEaves(b,wall,width,2.30,.43,.16);
    wall.beam(0,2.067,.016,width,.155,.265,wood,darkWood);
    wall.beam(0,2.194,.018,width,.026,.283,brass);
    wall.beam(0,.981,.11,width,.088,.21,wood,darkWood);
    for (let i=0;i<6;i++) {
      const s = (.5-i/5)*(width-.39);
      wall.beam(s,.05,.1,.104,2.12,.172,lacquer,darkWood);
      for (const [v,w,tone] of [[.07,.203,darkWood],[.29,.17,brass],[1.83,.17,brass],[1.911,.32,wood]]) {
        wall.beam(s,v,.12,w,v<.1 ? .22 : .081,.241,tone);
      }
    }
  }
  for (const {x,z,top} of innTables) b.tea(x,river ? .806 : top,z);
  if (river) {
    for (const z of [18.14,20.85]) {
      b.board(17.79,2.16,z,.74,.09,.088,wood);
      b.lantern(18.08,1.89,z);
    }
    b.rug(22,.017,23.16,1.89,5.39,0x284d50);
  } else {
    manuscripts(b,23.05,.94,18.32);
    plumBough(b,23.72,.94,16.42);
  }
  for (const x of innLights(river)) {
    north.beam(x-23.42,2.166,.32,.102,.09,.69,wood);
    b.lantern(x+dx,1.9,15.57);
  }
  scroll(b,north,2.83,.50,1.37,1.51);
}

function courtyard(b) {
  // Offset the near post along the fence to clear the exit sightline.
  for (const z of [25,29.25]) {
    const frame = wallFrame(b,37.12,0,z,true);
    tileEaves(b,frame,.99,2.60,.53,.15);
    for (const y of [.39,.56,2.17,2.37]) frame.beam(0,y,0,.27,.081,.27,brass,wood);
  }
  for (let i=0;i<52;i++) {
    const sign = i%2 ? -1 : 1;
    const x = 31.99 + Math.sin(i*12.773)*1.02 + (i%13)*.78;
    const z = 26.73 + sign*(1.08+2.1*Math.sin(i*.918)**2);
    if (x<32.1 || Math.abs(x-37.12)<.38) continue;
    for (let j=0;j<9;j++) {
      const a = 2.4*j+i*.31, r = .13+(j%3)*.061;
      const u = x + r*Math.cos(a), v = z + r*Math.sin(a);
      const h = .12+.24*Math.sin(i+j)**2;
      b.triangle(0x324c33,[u-.04,-.01,v],[u+.04,-.01,v],[u+.16*Math.cos(a),h,v+.11*Math.sin(a)],j%2?0x9fb449:0xc5b868);
      if (j%5===1) b.triangle(i%3?0xeab34d:0xdc6d56,[u+.16*Math.cos(a)-.054,h,v+.11*Math.sin(a)],
        [u+.16*Math.cos(a)+.054,h,v+.11*Math.sin(a)],[u+.16*Math.cos(a),h+.076,v+.14*Math.sin(a)],0xffedbc);
    }
  }
}

// A single depth-tested additive batch combines silk lanterns, window
// beams, motes and rising steam. UV ranges select their profiles.
function windowLight(home, river) {
  const positions = [], uvs = [], indices = [];
  function plane(a,b,c,d,kind) {
    const n=positions.length/3;
    positions.push(...a,...b,...c,...d);
    uvs.push(0,kind,1,kind,1,kind+1,0,kind+1);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  function glow(x,y,z,r) {
    const point = (u,v) => [x+.185+u*r*.69,y+.191+v*r,z+.149-u*r*.77];
    plane(point(-1,-1),point(1,-1),point(1,1),point(-1,1),0);
  }
  const dx = river ? .50 : 0;
  if (home) {
    for (const x of [15.46,23.96]) glow(x,1.97,17.55,1.06);
    for (const z of [25.48,29.73]) glow(37.12,2.045,z,.98);
  } else {
    for (const z of [18.14,20.85]) glow(17.58+dx,1.89,z,.99);
    const center = river ? 22.94 : 22.84;
    for (const s of [-1,1]) glow(center+s*(river?1.57:1.70),1.91,26.55,1.16);
    for (const x of innLights(river)) glow(x+dx,1.90,15.57,1.08);
  }
  function steam(x,y,z) {
    const p = (u,v) => [x+u*.219, y+v*(home ? .66 : .89), z-u*.236];
    plane(p(-1,0),p(1,0),p(1,1),p(-1,1),6);
  }
  if (home) {
    steam(18.14,1.378,23.01);
    glow(22.87,1.47,17.69,.71);
  } else {
    for (const {x,z,top} of innTables) steam(x-.278,(river ? .806 : top)+.19,z-.391);
    if (river) glow(24.52,1.49,18.16,.88);
  }
  const window = casements(home,river);
  for (const z of window.z) {
    const point = (u,t) => {
      const d = 1.89*t;
      return [window.x+window.reach*d,window.y+1.91-d,z+u*(window.halfWidth+.21*t)+d*window.reach*window.drift];
    };
    plane(point(-1,0),point(1,0),point(1,1),point(-1,1),2);
    for (let i=0;i<14;i++) {
      const [x,y,v] = point(Math.cos(i*7.353+z),.054+.878*Math.sin(i*4.77-z)**2);
      const r = .019+.019*(i%3)/2;
      plane([x-r,y-r,v+r],[x+r,y-r,v-r],[x+r,y+r,v-r],[x-r,y+r,v+r],4);
    }
  }
  const geometry = createGeometry3D({ positions, uvs, indices });
  const material = createUnlitMaterial3D({ side:'double', blending:'additive', depthWrite:false });
  material.shader = createCustomShader3D({ key:'jianghu-lantern-haze',
    glslVertex:`vec3 customVertex(vec3 p, vec3 local, vec3 n, vec2 uv, vec4 color) {
      if (uv.y >= 4.0 && uv.y < 6.) {
        float phase = uCustom[0].x * .55 + p.z * 1.75;
        p.xy += vec2(.055*cos(phase), .08*sin(phase));
      }
      return p;
    }`,
    glsl:`vec4 customFragment(vec4 c, vec3 p, vec3 n, vec2 uv) {
      float t = uCustom[0].x;
      if (uv.y >= 6.) {
        float v = uv.y-6.;
        float phase = v*7.-t*1.39+p.z;
        float u = uv.x-.5-.119*v*sin(phase)-v*.077*cos(phase*1.4);
        float a = abs(u+.052*sin(phase*1.7)) / (.048+.25*v);
        float b = abs(u-.14-.061*cos(phase)) / (.068+.16*v);
        float curl = exp(-a*a)+.63*exp(-b*b);
        float dissipate = .86+.14*sin(phase*2.24+p.x);
        return vec4(.98,.94,.84,curl*.295*dissipate*smoothstep(.0,.15,v)*(1.-smoothstep(.24,.97,v)));
      }
      if (uv.y >= 4.0) {
        float d = length(uv-vec2(.5,4.5));
        return vec4(1.,.87,.49,(.41+.30*cos(t*1.8+p.z*5.7))*(1.-smoothstep(.06,.5,d)));
      }
      if (uv.y >= 2.0) {
        float v = uv.y-2.;
        float stripe = .44+.56*smoothstep(.009,.073+v*.05,abs(abs(uv.x-.5)-.13));
        float edge = smoothstep(.0,.115+v*.087,min(uv.x,1.-uv.x));
        float a = edge * (1.-smoothstep(.0,1.,v)) * stripe * (.87+.13*sin(uv.x*38.));
        return vec4(1.,.716,.32,.133*a);
      }
      float r = length(uv-.5);
      float pulse = .97+.035*sin(t*4.53+p.x)+.015*sin((t*4.53+p.x)*2.42);
      return vec4(1.,.30,.04,pulse*(.24*exp(-20.*r*r)+.65*exp(-142.*r*r)));
    }` });
  const mesh = new Mesh3D(geometry,material);
  mesh.name = 'Light through the lattice';
  mesh.pickable = mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

export function createResidence(scene, sceneId, daylight) {
  if (![70,61,1].includes(sceneId)) return;
  const home = sceneId === 70, river = sceneId === 1;
  const joinery = createDetailBatch();
  if (home) homeInterior(joinery);
  else innInterior(joinery,river);
  const light = windowLight(home,river);
  const pieces = [joinery.finish(home?'Bamboo study':'Teahouse gallery'),light];
  if (river && daylight) pieces[0].material.shader = daylight;
  if (home) {
    const outside = createDetailBatch();
    courtyard(outside);
    pieces.push(outside.finish('Garden threshold'));
  }
  for (const piece of pieces) scene.addChild(piece);
  return {
    update(elapsedMs, still) { light.material.shader.uniforms[0] = still ? 0 : elapsedMs*.001; },
    dispose() { for (const piece of pieces) releaseBatch(piece); },
  };
}
