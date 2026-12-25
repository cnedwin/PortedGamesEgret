import { flowerPanel, guardianStone, carvedSpandrel } from './stone-cut.mjs';
import { rampartFacing, trailingVines, glazedRibs, silkLantern, pagodaTrim, marshGrass, mooringRope, galleryScreen, gatePaper, ridgeGuardian } from './shuitingmen.mjs';
import { tiledRoof, pagodaEaves } from './roof-tiles.mjs';
import { plaque } from './lane-cloth.mjs';
import {traveler,animateTraveler,passerby,marketWalk} from './figures.mjs';
import {
  Mesh3D, Object3D, Scene3D,
  createAmbientLight3D, createBoxGeometry3D, createCylinderGeometry3D,
  createDirectionalLight3D, createGeometry3D, createGeometryBuilder3D,
  createHemisphereLight3D, createLambertMaterial3D, createPerspectiveCamera3D, createPointLight3D,
  createSphereGeometry3D, createSurfaceMaterial3D, createUnlitMaterial3D,
} from '@egret/engine/world3d';
import { seeded } from './world-look.mjs';
import { createLandscape, stoneGrain, cedarGrain, windowLight } from './ink-light.mjs';
import { grove } from './grove.mjs';
import { gables, workshop, dressLane } from './lanes.mjs';

const box = createBoxGeometry3D();
const crown = createSphereGeometry3D({ radius: 0.5, widthSegments: 10, heightSegments: 7 });
const stem = createCylinderGeometry3D({ radiusTop: 0.5, radiusBottom: 0.5, height: 1, radialSegments: 8 });
const taper = createCylinderGeometry3D({ radiusTop: 0.32, radiusBottom: 0.5, height: 1, radialSegments: 10 });
const lit = createLambertMaterial3D({ vertexColors: true });
lit.shader = stoneGrain;
const fineCarving = createSphereGeometry3D({ radius: 0.5, widthSegments: 6, heightSegments: 4 });


const iron = 0x1d313b;
const roofInk = 0x354952;
const agedPlaster = 0xe5d8b7;
const scarlet = 0x8e4135;
const darkWood = 0x543b36;
const brick = 0x4a575a;
const stone = [0x969e94, 0xa49f88, 0xa1a79a, 0xada893, 0x8e9a93];

function group(parent, name, x = 0, z = 0) {
  const node = new Object3D();
  node.name = name;
  node.setPosition(x, 0, z);
  return parent.addChild(node);
}

function mesh(parent, geometry, material, name) {
  const result = new Mesh3D(geometry, material);
  result.name = name;
  return parent.addChild(result);
}

function add(builder, geometry, color, x, y, z, width, height, depth, rotation) {
  builder.add(geometry, {
    color, position: [x, y, z], scale: [width, height, depth], rotation,
  });
}

function slab(builder, color, x, y, z, width, height, depth, angle = 0) {
  add(builder, box, color, x, y, z, width, height, depth, [0, angle, 0]);
}

function blob(builder, color, x, y, z, width, height, depth, angle = 0) {
  add(builder, crown, color, x, y, z, width, height, depth, [0, angle, 0]);
}

function pillar(builder, color, x, y, z, width, height = 1) {
  add(builder, stem, color, x, y, z, width, height, width);
}

function edge(builder, color, ax, az, bx, bz, y, width, height = width) {
  slab(builder, color, (ax + bx) / 2, y, (az + bz) / 2, width, height,
    Math.hypot(bx - ax, bz - az), Math.atan2(bx - ax, bz - az));
}

function lantern(builder, x, y, z, color = 0xbd653b, size = 0.32) {
  pillar(builder, darkWood, x, y + size * 0.79, z, 0.025, size * 0.52);
  blob(builder, color, x, y, z, size, size * 1.15, size);
  pillar(builder, darkWood, x, y - size * 0.46, z, size * 0.53, 0.055);
  pillar(builder, 0xa8503d, x, y - size * 0.68, z, 0.04, 0.14);
}

function reeds(builder, x, z, seed) {
  const next = seeded(seed);
  for (let i = 0; i < 6; i++) {
    const h = 0.16 + next() * 0.52;
    add(builder, taper, i % 2 ? 0x778e77 : 0xa9a582,
      x + (next() - 0.5) * 0.48, h * 0.47, z + (next() - 0.5) * 0.36,
      0.045, h, 0.033, [next() * 0.25, 0, (next() - 0.5) * 0.42]);
  }
}

function hippedRoof(builder, x, y, z, width, depth, rise, color = roofInk) {
  builder.add(tiledRoof(width,depth,rise),{position:[x,y,z],color,keepColors:true});
  const tip = Math.min(.41,width*.073);
  slab(builder,iron,x,y+rise+.063,z,width*.65,.126,.156);
  slab(builder,0x677b79,x,y+rise+.13,z,width*.64,.034,.133);
  for (const side of [-1,1]) {
    const fin=x+side*width*.317;
    // Cast bronze ridge ornaments have a dark heel and a gilded lip.
    for(let i=0;i<4;i++) {
      const py=y+rise+.088+.038*i, px=fin+side*i*.023;
      add(builder,taper,i===3?0xb99155:0x425252,px,py,z,.164-.021*i,.129,.159-.022*i,[0,0,-.21*side]);
    }
    for(const face of [-1,1]) {
      const px=x+side*width*.496, pz=z+face*depth*.494;
      add(builder,fineCarving,0x998255,px,y+tip+.075,pz,.11,.127,.111);
      pillar(builder,0x57472e,px,y+tip-.144,pz,.019,.145);
      add(builder,taper,0xc48e4d,px,y+tip-.234,pz,.071,.083,.071);
    }
  }
}

function archBlock(inner, outer, start, finish, depth) {
  const xy = (radius, angle) => [Math.cos(angle) * radius, Math.sin(angle) * radius];
  const outline = [xy(inner, start), xy(outer, start), xy(outer, finish), xy(inner, finish)];
  const front = outline.map(p => [...p, depth / 2]), rear = outline.map(p => [...p, -depth / 2]);
  const faces = [[...front], [...rear].reverse()];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    faces.push([front[j], front[i], rear[i], rear[j]]);
  }
  const positions = faces.flat(2);
  const indices = faces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(index => i * 4 + index));
  return createGeometry3D({ positions, indices });
}

function stoneVault(builder, x, spring, z, inner, outer, depth) {
  const ashlar = [0xb3a389,0x998c7a,0xb9ae9a,0xa1998a,0xc2af92,0x998e7d];
  const voussoirs = 23, step = Math.PI / voussoirs;
  for (let i=0;i<voussoirs;i++) {
    const a=i*step, b=a+step, key=i===(voussoirs-1)/2;
    add(builder,archBlock(inner,outer,a,b,depth),0x63594e,x,spring,z,1,1,1);
    const stone=archBlock(inner-.019,outer+(key?.081:.019),a+.005,b-.005,key?.174:.123);
    add(builder,stone,ashlar[(i*5+1)%ashlar.length],x,spring,z+depth/2+.062,1,1,1);
    // A narrower warm arris picks up the light just inside the tunnel.
    const edge=archBlock(inner-.026,inner+.013,a+.004,b-.004,.026);
    add(builder,edge,0xd5c29f,x,spring,z+depth/2+.128,1,1,1);
  }
}

// Upturned ridge tails, eave bells and the golden edge of the trough tiles.
function glazedRoof(builder,x,y,z,width,depth,rise) {
  hippedRoof(builder,x,y,z,width,depth,rise,0x475058);
  builder.add(glazedRibs(width,depth,rise),{position:[x,y,z],keepColors:true});
  const sweep=Math.min(.41,width*.073);
  const ends=Math.min(29,Math.ceil(width/.193));
  for(let j=0;j<ends;j++) {
    const u=2*(j+.5)/ends-1;
    const h=y+sweep*u**6;
    add(builder,stem,j%4===0?0x947d5c:0x6f6d63,x+u*width*.5,h-.062,z+depth*.5,.071,.085,.071,[Math.PI/2,0,0]);
  }
  for(const s of [-1,1]) {
    const base=x+s*width*.313;
    const curl=[[0,.132,.05],[.061,.171,.44],[.096,.239,1.04],[.089,.31,1.95],[.028,.341,2.96],[-.03,.309,3.68]];
    for(const [dx,dy,angle] of curl) {
      add(builder,box,dy>.265?0x887457:0x564c3e,base+s*dx,y+rise+dy,z,.089,.067,.112,[0,0,s*angle]);
    }
    const px=x+s*width*.5,pz=z+depth*.5;
    add(builder,taper,0x4b4942,px+s*.049,y+sweep+.092,pz,.096,.288,.12,[0,0,-s*.88]);
    add(builder,taper,0xc0975d,px+s*.137,y+sweep+.221,pz,.054,.116,.088,[0,0,-s*.42]);
    pillar(builder,0xc1a26e,px,y+sweep-.245,pz,.018,.18);
    add(builder,taper,0xaf8245,px,y+sweep-.346,pz,.089,.073,.089);
  }
}

function gateWall(builder, x, z) {
  const height=2.19, depth=1.66;
  const next=seeded(115);
  const stones=[0x8d877b,0x918778,0x7e8079,0x7d7a73,0x857e6f];
  for(const side of [-1,1]) {
    const limit=side===1?2.405:8.19;
    const span=limit-.99, wx=x+side*(.99+span*.5);
    slab(builder,0x504e4a,wx,height*.5,z,span,height,depth);
    slab(builder,0x696a61,x+side*(limit+.8)*.5,.094,z+.04,limit-.8,.15,depth+.31);
    for(let j=0;j<5;j++) {
      slab(builder,stones[j],x+side*.909,.123+.215*j,z,.207,.211,depth+.11);
      slab(builder,[0xb7a58e,0xa49886,0xb8ab97][j%3],x+side*.893,.128+.213*j,z+.927,.226,.204,.098);
    }
    // Backing follows the arch rather than leaving daylight above the voussoirs.
    for(let j=0;j<9;j++) {
      const y=1.08+j*.121, edge=Math.sqrt(Math.max(0,.99**2-(y-1.08)**2));
      slab(builder,0x605c56,x+side*(1+edge)*.5,y+.063,z,1.002-edge,.127,depth);
    }
    // A pair of open oak doors, with bosses and a lantern niche.
    slab(builder,0x4f342b,x+side*.737,.702,z-.24,.075,1.354,1.02);
    for(let j=0;j<5;j++)slab(builder,j%2?0x794d39:0x684535,x+side*.696,.71,z-.62+.194*j,.027,1.282,.183);
    for(const h of [.23,.94,1.28]){
      slab(builder,0x422e29,x+side*.665,h,z-.235,.051,.073,.99);
      for(const dz of [-.55,-.207,.093]) add(builder,fineCarving,0x956945,x+side*.632,h,z+dz,.049,.057,.057);
    }
  }
  stoneVault(builder,x,1.08,z,.811,.99,depth);
  builder.add(rampartFacing(),{position:[x,0,z],keepColors:true});
  builder.add(trailingVines(),{position:[x,0,z],keepColors:true});
  // A continuous sill catches the arch lights. Narrow gaps between
  // separate coplanar courses alias to black specks at the far quay.
  slab(builder,0x837d72,x,.052,z,1.604,.091,2.11);
  slab(builder,0x756c60,x,.084,z+.901,1.607,.047,.187);
  slab(builder,0x65675e,x-2.89,2.176,z,10.65,.117,depth+.124);
  for(let i=0;i<22;i++) {
    const px=x-7.945+i*.48;
    slab(builder,0xafa18b,px,2.215,z+.848,.469,.096,.335);
    if(Math.abs(px-x)<.78) continue;
    for(let j=0;j<2;j++)slab(builder,stones[Math.floor(next()*5)],px,2.316+j*.12,z+.717,.296,.116,.456);
    slab(builder,0xaa9b85,px,2.519,z+.717,.343,.064,.528);
  }
  for(let i=0;i<4;i++) {
    const pz=z-.63+.416*i;
    for(let j=0;j<2;j++) slab(builder,stones[i],x+2.236,2.316+j*.12,pz,.426,.116,.251);
    slab(builder,0xab9f85,x+2.236,2.519,pz,.462,.064,.298);
  }

  const chestnut=0x663a2c, umber=0x3d2b26, screen=galleryScreen();
  slab(builder,umber,x,2.394,z,3.27,.31,2.21);
  slab(builder,0x886045,x,2.948,z,2.94,1.186,1.922);
  for(const side of [-1,1]) {
    const face=z+side*1.105;
    for(const dx of [-1.45,-.49,.49,1.45]) {
      const px=x+dx;
      pillar(builder,chestnut,px,3.057,face,.147,1.24);
      pillar(builder,0x422d26,px,2.556,face,.181,.147);
      for(const h of [2.634,3.425,3.528])pillar(builder,0x9e7650,px,h,face,.156,.022);
      if(side===1) {
        for(const sign of [-1,1]) {
          add(builder,box,0x744837,px+sign*.138,3.498,face+.174,.302,.075,.089,[0,0,sign*.533]);
          slab(builder,0x4d3027,px+sign*.251,3.593,face+.194,.122,.09,.176);
        }
        slab(builder,0x886247,px,3.626,face+.309,.268,.072,.155);
      }
      for(let level=0;level<3;level++) {
        slab(builder,level===1?0x98613f:0x51332b,px,3.48+level*.069,face+side*(.042+level*.069),.169+level*.083,.074,.182);
      }
    }
    for(const dx of [-.972,0,.972]) {
      const px=x+dx;
      slab(builder,umber,px,3.027,z+side*1.016,.819,.911,.08);
      builder.add(screen,{position:[px,3.12,z+side*1.086],rotation:[0,side>0?0:Math.PI,0],keepColors:true});
      for(const j of [-1,0,1]) {
        slab(builder,0x88583b,px+j*.247,2.69,z+side*1.092,.224,.161,.047);
        slab(builder,0x614335,px+j*.247,2.69,z+side*1.121,.165,.103,.024);
      }
    }
    for (const h of [2.54,2.798,3.447,3.602]) {
      slab(builder,umber,x,h,face+side*.038,3.285,.078,.087);
      slab(builder,0xb08756,x,h+.037,face+side*.082,3.307,.018,.024);
    }
    for(let i=-4;i<=4;i++) {
      const px=x+i*.353;
      slab(builder,0x345048,px,3.534,face+side*.081,.317,.088,.053);
      add(builder,box,0xd5ae6b,px,3.534,face+side*.125,.052,.052,.039,[0,0,Math.PI/4]);
    }
    slab(builder,0x764b37,x+side*1.49,3.036,z,.083,1.125,2.109);
    for(const h of [2.829,3.414,3.583])slab(builder,umber,x+side*1.586,h,z,.118,.069,2.194);
    for(const dz of [-1.012,-.335,.335,1.012]) {
      slab(builder,0x673c30,x+side*1.583,3.045,z+dz,.098,.974,.087);
      slab(builder,0x986445,x+side*1.668,3.535,z+dz,.256,.084,.159);
    }
    for(const dz of [-.67,0,.67]) {
      slab(builder,0x503128,x+side*1.538,3.115,z+dz,.038,.553,.597);
      for(const j of [-2,-1,0,1,2])slab(builder,umber,x+side*1.576,3.115,z+dz+j*.107,.039,.573,.033);
      for(const h of [2.931,3.305])slab(builder,umber,x+side*1.591,h,z+dz,.045,.028,.564);
    }
  }
  // The plaque sits proud of the parapet, with a narrow cast shadow underneath.
  slab(builder,0x442e24,x,2.433,z+1.204,1.599,.451,.19);
  for(const sign of [-1,1]) {
    const px=x+sign*1.206;
    slab(builder,0x764532,px,2.411,z+1.132,.763,.19,.047);
    for(const h of [2.319,2.502]) slab(builder,0x9d7550,px,h,z+1.167,.758,.022,.033);
    for(const dir of [-1,1]) {
      add(builder,box,0x553428,px+dir*.182,2.417,z+1.176,.354,.043,.044,[0,0,-dir*.287]);
      slab(builder,0x693a2a,px+dir*.233,2.419,z+1.193,.075,.211,.065);
    }
  }
  glazedRoof(builder,x,3.69,z,4.75,3.06,.68);
  // Three recessed clerestory bays sit behind a projecting lintel. The
  // wider centre bay has a raised sill and a second row of pierced panels.
  slab(builder,0x56382d,x,4.405,z,2.82,.568,1.54);
  const dragon=ridgeGuardian();
  for(const sign of [-1,1]) {
    slab(builder,0x432b24,x,4.217,z+sign*.784,2.956,.124,.166);
    slab(builder,0x694334,x,4.624,z+sign*.884,3.046,.093,.118);
    slab(builder,0x42615c,x,4.568,z+sign*.883,2.976,.058,.073);
    slab(builder,0x986444,x,4.286,z+sign*.897,2.914,.048,.105);
    for(const dx of [-1.321,-.528,.528,1.321]) {
      const px=x+dx;
      slab(builder,chestnut,px,4.418,z+sign*.882,.123,.482,.152);
      slab(builder,0x3d2e2a,px,4.56,z+sign*.97,.192,.097,.16);
      slab(builder,0x9b6643,px,4.632,z+sign*1.03,.268,.059,.188);
      add(builder,box,0x71442e,px,4.594,z+sign*1.061,.074,.068,.348,[-sign*.433,0,0]);
    }
    for(const [y,width,depth,rise] of [[3.69,4.75,3.06,.68],[4.74,3.71,2.61,.68]]) {
      for(const t of [.66,.873]) {
        const px=sign*width*(.298+.202*t);
        const py=y+(1-t)**1.74*rise+Math.min(.41,width*.073)*t**3+.084;
        const pz=.046+(depth*.5-.046)*t;
        builder.add(dragon,{position:[x+px,py,z+pz],rotation:[0,-.74*sign,0],scale:[sign,.94,1],keepColors:true});
      }
    }
  }
  for(const slot of [-1,0,1]) {
    const px=x+slot*.931, w=slot===0?.902:.642;
    slab(builder,0x412822,px,4.418,z+.802,w,.266,.063);
    for(let j=-2;j<=2;j++)slab(builder,0x603a2e,px+j*w*.176,4.418,z+.891,.036,.258,.055);
    slab(builder,0x53382c,px,4.479,z+.916,w,.03,.037);
    slab(builder,0x452d25,px,4.317,z+.923,w,.047,.05);
  }
  glazedRoof(builder,x,4.74,z,3.71,2.61,.68);
}

function pagoda(b, x, z, bulbs, silk) {
  const octagon=createCylinderGeometry3D({ radiusTop:.50, radiusBottom:.50, height:1, radialSegments:8 });
  const turn=Math.PI/8;
  const ring=(tint,y,w,h)=>add(b,octagon,tint,x,y,z,w,h,w,[0,turn,0]);
  ring(0x706f64,.10,2.87,.20);
  ring(0xa09a87,.055,2.96,.075);
  ring(0x5b5e57,.169,2.89,.056);
  ring(0x908d81,.235,2.65,.10);
  for(let floor=0;floor<5;floor++){
    const w=2.96-.36*floor;
    const foot=.28+floor*.968;
    ring(0x6e3d2a,foot+.368,w*.64,.75);
    ring(0x90634a,foot+.106,w*.74,.115);
    ring(0x402e2a,foot+.60,w*.705,.084);
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4, sn=Math.sin(angle), cs=Math.cos(angle);
      const place=(v,r)=>[x+sn*r+cs*v,z+cs*r-sn*v];
      const [wx,wz]=place(0,w*.299);
      const tone=[0xb3753c,0x8b5734,0xd0924c,0x96653f][(i*3+floor)%4];
      slab(bulbs,tone,wx,foot+.385,wz,w*.178,.389,.047,angle);
      for(let k=-2;k<=2;k++) {
        const [bx,bz]=place(k*w*.037,w*.309);
        slab(b,0x392e28,bx,foot+.397,bz,.024,.396,.044,angle);
      }
      const [px,pz]=place(.12*w,w*.292);
      pillar(b,0x864434,px,foot+.419,pz,.094,.65);
      const [ax,az]=place(-w*.145,w*.347), [ex,ez]=place(w*.145,w*.347);
      edge(b,0x763926,ax,az,ex,ez,foot+.224,.031,.042);
      for(const n of [-1,0,1]){
        const [sx,sz]=place(n*w*.117,w*.347);
        slab(b,0x9b5636,sx,foot+.164,sz,.033,.182,.037,angle);
      }
      const [bx,bz]=place(w*.194,w*.47);
      add(b,taper,0x9d774e,bx,foot+.534+w*.038,bz,.085,.092,.085);
      const [fx,fz]=place(w*.185,w*.451);
      add(b,box,0x4b4541,fx,foot+.645+w*.038,fz,.057,.071,w*.118,[-.44,angle+turn,0]);
      const [wx0,wz0]=place(0,w*.3);
      slab(b,0x503027,wx0,foot+.492,wz0,w*.213,.026,.094,angle);
    }
    b.add(pagodaEaves(w,floor===4),{position:[x,foot+.65,z],color:0x444e53,keepColors:true});
    b.add(pagodaTrim(w,floor===4),{position:[x,foot+.65,z],keepColors:true});
    ring(0x3f3029,foot+.594,w*.78,.075);
    ring(0x96774f,foot+.564,w*.79,.021);
  }
  // The entry projects as far as the first eave so the oak leaves and
  // little silk lamps remain readable from the top of the bridge.
  for(let j=0;j<3;j++)slab(b,0x9d9888-j*0x090908,x,.239-j*.09,z+1.212+.176*j,.99+j*.114,.108,.22);
  slab(b,0x473228,x,.571,z+1.078,.839,.658,.318);
  slab(b,0x3a3230,x,.866,z+1.322,1.125,.106,.388);
  slab(b,0x745238,x,.814,z+1.413,1.02,.053,.162);
  for(const sign of [-1,1]) {
    const px=x+sign*.433;
    slab(b,0x855034,x+sign*.158,.556,z+1.253,.295,.502,.054);
    for(const h of [.401,.69])slab(b,0x4d3029,x+sign*.161,h,z+1.291,.304,.044,.026);
    add(b,fineCarving,0xc5985c,x+sign*.083,.557,z+1.312,.052,.071,.041);
    slab(b,0x612f23,px,.555,z+1.283,.095,.557,.119);
    slab(b,0x8e8673,px,.303,z+1.304,.149,.132,.176);
    bulbs.add(silk,{position:[px,.625,z+1.438],scale:[.132,.186,.132],color:0xefd4bf,keepColors:true});
    for(const cap of [-1,1])slab(b,0x594334,px,.625+cap*.108,z+1.438,.102,.03,.096);
    slab(b,0x91432a,px,.478,z+1.438,.026,.094,.025);
    slab(b,0x604132,px,.761,z+1.438,.024,.086,.027);
  }
  pillar(b,0x6b4733,x,5.57,z,.068,.81);
  for(let j=0;j<5;j++) ring(0xca8b45,5.42+j*.09,.27-j*.036,.055);
  blob(b,0xf6c065,x,6.03,z,.098,.17,.098);
}

function clearHall(builder, x, z, width, depth, paper) {
  const tall = Boolean(paper);
  const h = tall ? 2.8 : 1.98;
  const front = z + depth * .41;
  const bayCount = tall ? 5 : 2;
  const bay = (width - .58) / bayCount;
  const frame = 0x502e28, trim = 0xbb8650;
  const silk = [0x977048, 0xb07844, 0xc98c51, 0xb07844, 0x977048];
  slab(builder, 0x8b8a77, x, .13, z, width + .6, .26, depth + .66);
  slab(builder, 0xbab094, x, .27, z, width + .65, .08, depth + .73);
  slab(builder, 0x712f26, x, h * .5, front - depth * .44, width - .36, h - .36, depth * .86);
  for (let i = 0; i <= bayCount; i++) {
    const px = x + (i - bayCount / 2) * bay;
    const lip = front + .34;
    pillar(builder, scarlet, px, h * .52, lip, .17, h - .18);
    pillar(builder, 0x8c8c7c, px, .4, lip, .31, .18);
    pillar(builder, trim, px, .5, lip, .233, .056);
    slab(builder, frame, px, h - .26, lip, .29, .16, .39);
    slab(builder, 0x57645a, px, h - .14, lip + .046, .51, .12, .45);
    slab(builder, trim, px, h - .043, lip + .065, .69, .066, .49);
    if (i === bayCount) break;
    const cx = px + bay / 2;
    const w = bay * .46, ph = h - 1.63;
    slab(builder, frame, cx, h - .41, front + .066, bay, .25, .13);
    slab(builder, 0x436360, cx, h - .41, front + .142, bay - .12, .14, .036);
    add(builder, box, trim, cx, h - .41, front + .169, .108, .108, .026, [0,0,Math.PI / 4]);
    for (const direction of [-1, 1]) {
      const dx = cx + direction * bay * .242;
      slab(builder, frame, dx, (h - .2) / 2, front + .071, w, h - .83, .125);
      slab(builder, scarlet, dx, .64, front + .15, w - .09, .51, .048);
      slab(builder, 0x66271d, dx, .64, front + .18, w - .2, .38, .026);
      slab(paper || builder, tall ? silk[i] : 0xc49462, dx, 1 + ph / 2, front + .14, w - .074, ph, .033);
      for (let j = -1; j <= 1; j++) {
        slab(builder, frame, dx + j * w * .21, 1 + ph / 2, front + .174, .032, ph, .033);
      }
      for (const row of [.14, .24, .73, .86]) {
        slab(builder, frame, dx, 1 + ph * row, front + .184, w - .05, .034, .032);
      }
      if (tall) {
        const knob = dx - direction * .22;
        blob(builder, trim, knob, .98, front + .21, .079, .086, .07);
        for (const turn of [-1,1]) {
          add(builder, box, 0x87422e, dx, 1 + ph * .49, front + .196, .03, .49, .022, [0,0,turn * .77]);
        }
      }
    }
  }
  slab(builder, darkWood, x, h - .04, front + .43, width + .12, .17, .23);
  slab(builder, trim, x, h - .11, front + .56, width + .12, .036, .043);
  const lowerRoof=tall ? glazedRoof : hippedRoof;
  lowerRoof(builder, x, h + .07, z, width + 1.05, depth + 1.15, tall ? .96 : .62);
  if (tall) {
    slab(builder, scarlet, x, h + .84, z, width * .65, .48, depth * .6);
    for (let i = -4; i <= 4; i++) {
      const dx = x + i * .543;
      slab(builder, frame, dx, h + .852, z + depth * .31, .391, .306, .082);
      for (let j = -1; j <= 1; j++) {
        slab(builder, trim, dx + j * .098, h + .858, z + depth * .323, .025, .25, .061);
      }
    }
    glazedRoof(builder, x, h + 1.06, z, width * .83, depth * .79, .77);
  }
}

function mark(builder, x, z, color) {
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    slab(builder, color, x + Math.cos(a) * 0.49, 0.042, z + Math.sin(a) * 0.49,
      i%6 ? .027 : .117, 0.013, .12, -a);
  }
  slab(builder, color, x, 0.047, z, 0.12, 0.014, 0.12, Math.PI / 4);
}

function route(parent, name, start, end, width, colors, count) {
  const builder = createGeometryBuilder3D();
  const span = (start - end) / count;
  slab(builder, colors[0], 0, -0.065, 0, width, 0.14, span + 0.02);
  slab(builder, colors[1], 0, 0.011, 0, width - 0.15, 0.026, span - 0.025);
  for (const side of [-1, 1]) {
    slab(builder, colors[2], side * (width / 2 - 0.082), 0.048, 0, 0.078, 0.044, span + 0.025);
  }
  const crossing=name==='ink-bridge';
  const deck = createLambertMaterial3D({ vertexColors:true });
  deck.shader = crossing ? cedarGrain : stoneGrain;
  if (crossing) {
    for(const side of [-1,1]){
      slab(builder,0xae7e50,0,.022,side*(span*.5-.021),width-.19,.012,.014);
      for(const dx of [-.89,.89]) pillar(builder,0x49382f,dx,.029,side*.124,.044,.011);
    }
  }
  for (const side of [-1,1]) {
    const x=side*(width*.5-.112);
    for(let i=0;i<3;i++) {
      const tone=[0x3d7e80,0x62a298,0x2a6866][i];
      if(!crossing)slab(builder,tone,side*(.17+i*.227),.032,-span*.26+i*.046,.56,.006,.015);
    }
    pillar(builder,0x534131,x,.068,0,.055,.032);
    if (!crossing) {
      edge(builder,0x498d87,0,-span*.48,.22*side,.002,.03,.033,.009);
      edge(builder,0x498d87,0,span*.48,.22*side,.002,.03,.033,.009);
    }
  }
  const shape = builder.build();
  const railing=createGeometryBuilder3D();
  for(const side of [-1,1]){
    const x=side*(width*.5-.08);
    const timber=crossing?0x58382a:0x3e6664;
    pillar(railing,timber,x,.186,0,.12,1.144);
    pillar(railing,0xba874d,x,.722,0,.147,.075);
    pillar(railing,0x493629,x,.794,0,.108,.076);
    for(const y of [.27,.605])slab(railing,timber,x,y,-span*1.5,.073,.066,span*3.03);
    for(let k=1;k<=3;k++) slab(railing,timber,x,.435,-span*k*.75,.041,.32,.046);
    slab(railing,crossing?0xad7643:0xb29559,x,.644,-span*1.5,.071,.013,span*3.03);
  }
  const rails=railing.build();
  const layer = group(parent, name);
  const glints = createGeometryBuilder3D(), dice = seeded(crossing ? 39 : 73);
  for (let i = 0; i < 48; i++) {
    const a = dice()*Math.PI*2, r = width*(.27+dice()*.32);
    const size = .014 + dice()*.036;
    add(glints, fineCarving, i%4 ? 0xffd68c : 0xfffbe4,
      Math.cos(a)*r,.06+dice()**3*.61, Math.sin(a)*r*.41,size,size*1.8,size);
  }
  const spray = mesh(layer,glints.build(),createUnlitMaterial3D({vertexColors:true,color:[2.3,1.8,1.24]}),'Flecks of gold leaf');
  spray.castShadow=false;
  spray.visible=false;
  const tiles = Array.from({ length: count }, (_, i) => {
    const tile = mesh(layer, shape, deck, name + '-tile');
    if(i%3===0 && i<count-2) mesh(tile,rails,lit,'Mooring stanchions');
    tile.setPosition(0, 0, start - (i + 0.5) * span);
    tile.visible = false;
    return tile;
  });
  let previous = 0;
  return progress => {
    const fraction = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
    if (fraction === previous) return;
    previous = fraction;
    spray.visible = fraction>0 && fraction<1;
    spray.setPosition(0,.05,start-(start-end)*fraction);
    spray.setRotation(0,fraction*.7,0);
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const amount = Math.min(1, Math.max(0, fraction * tiles.length - i));
      tile.visible = amount > 0;
      if (tile.visible) {
        tile.setScale(Math.max(0.08, amount), 1, 1);
        tile.setPosition(0, (amount - 1) * 0.24, start - (i + 0.5) * span);
      }
    }
  };
}

function riverDistrict(parent, terrain, textures) {
  const district=group(parent,'river');
  const city=createGeometryBuilder3D();
  terrain.surface(district,0,11.4,50,20);
  terrain.surface(district,0,-16.47,58,15.04);
  terrain.surface(district,0,-3.75,70,11.1,true);
  // The two rows of ashlar run beyond the widest camera view.
  for(const z of [1.48,-9.02]){
    for(let j=-16;j<=16;j++) {
      slab(city,[0x848076,0x656f6d,0x778381,0x989584][(j+16)%4],j*.978,-.21,z,.964,.51,.37);
    }
  }
  const wall=createGeometryBuilder3D();
  const gx=-3.75,gz=-5.8;
  // Build the long western rampart and terminate the eastern one before the pier.
  gateWall(wall,0,0);
  const gateNode=mesh(district,wall.build(),lit,'Shuitingmen barrel vault');
  gateNode.setPosition(gx,0,gz);
  plaque(district,textures.cloth,'水亭门',gx,2.434,gz+1.311,1.52);
  slab(city,0x465357,gx-4.28,-.25,gz-.46,13.38,.53,3.95);
  const next=seeded(664396);
  const wharf=[0x837d75,0x918b7e,0xa19583,0x757a75,0x7a7b71];
  const paver=()=>wharf[Math.floor(next()*wharf.length)];
  for(let j=0;j<21;j++) {
    const px=gx+2.084-j*.638;
    slab(city,paver(),px,-.037,gz+1.264,.626,.154,.67);
    slab(city,paver(),px,-.195,gz+1.513,.626,.264,.171);
  }
  for(let row=0;row<5;row++) {
    const width=2.18+row*.141;
    for(let j=0;j<5;j++) {
      slab(city,paver(),gx+(j-2)*width/5,-.034-row*.081,gz+1.519+row*.246,width/5-.012,.154,.267);
    }
  }
  for(const sign of [-1,1]) {
    for(let i=0;i<10;i++) {
      const px=gx+sign*(1.286+next()*.721),pz=gz+1.39+next()*.561;
      add(city,fineCarving,i%3?0x677067:0x8d8369,px,-.088-next()*.09,pz,.23+next()*.36,.337+next()*.325,.395,[.32,next(),-.12]);
    }
    for(let i=0;i<3;i++) {
      city.add(marshGrass(124+i+sign*8),{position:[gx+sign*(1.29+i*.272),.052,gz+1.396+next()*.188],keepColors:true});
    }
    for(let row=0;row<5;row++) {
      slab(city,paver(),gx+sign*(1.136+row*.069),.022-row*.083,gz+1.54+row*.247,.151,.195,.238);
    }
  }

  // The paper is a dimmer light source than the lantern silk. Its slats and
  // caps are opaque objects and occlude the light in both camera passes.
  const bulbs=createGeometryBuilder3D(), silk=silkLantern();
  pagoda(city,-.45,-14.0,bulbs,silk);
  function lamp(x,y,z,size,suspended=true) {
    bulbs.add(silk,{position:[x,y,z],scale:size,keepColors:true});
    for(const k of [-1,1]) {
      pillar(city,0x623826,x,y+k*size*.56,z,size*.648,size*.116);
      pillar(city,0xc49756,x,y+k*size*.497,z,size*.698,size*.043);
    }
    if(suspended) {
      pillar(city,0x6b4732,x,y+size*.891,z,size*.058,size*.578);
      pillar(city,0xad4126,x,y-size*.801,z,size*.112,size*.423);
    } else {
      add(city,taper,0x6a4734,x,y+size*.669,z,size*.722,size*.125,size*.722);
      pillar(city,0xca9952,x,y+size*.781,z,size*.175,size*.138);
      pillar(city,0x614932,x,y-size*.76,z,size*.288,size*.32);
    }
  }
  const paper=gatePaper();
  for(const slot of [-1,0,1]) {
    bulbs.add(paper,{position:[gx+slot*.972,3.12,gz+1.081],keepColors:true,color:slot?0xf3e2d7:0xfcefd8});
    bulbs.add(paper,{position:[gx+slot*.931,4.42,gz+.847],scale:[slot?.789:1.127,.426,1],keepColors:true,color:0xc69e85});
    for(const sign of [-1,1]) {
      bulbs.add(paper,{position:[gx+sign*1.562,3.115,gz+slot*.67],rotation:[0,sign*Math.PI/2,0],scale:[.714,.97,1],keepColors:true,color:0xddc1a0});
    }
  }
  for(const side of [-1,1]) {
    const x=gx+side*1.456;
    lamp(x,3.367,gz+1.39,.249);
    lamp(x,3.013,gz+1.39,.192);
    lamp(gx+side*.56,1.287,gz+.184,.193);
    const light=createPointLight3D({color:0xffb163,intensity:.71,range:2.93});
    light.setPosition(x,3.113,gz+1.73);
    district.addChild(light);
  }
  const vaultLight=createPointLight3D({color:0xffac69,intensity:2.03,range:2.84});
  vaultLight.setPosition(gx,.926,gz+.102);
  district.addChild(vaultLight);

  for(let j=0;j<8;j++){
    gables(city, -14+j*3.55, -18.1-Math.sin(j)*1.8, 3.48, 3.77, 2.55+Math.sin(j*28)*.5,j);
  }
  for(const [i,x] of [-9.1,-5.3,3.65,7.15,10.7].entries()) gables(city,x,-12.2,3.42,3.44,2.35+i%3*.36,i+1);
  for(const x of [-8.75,8.75]) gables(city,x,5,3.1,4.8,2.62,3);
  const breeze = grove(district,textures.maple,883,[
    [-6.46,4.06,4.07,2],[6.13,1.61,4.35,0],[-6.8,1.7,3.8,1],[7.41,5.2,4.1,1],
    [-7.48,-4.64,4.45,1],[-6.15,-8.1,4.2,0],[3.75,-9.31,4.3,1],[6.66,-9.74,4.91,2],
    [-2.83,-12,3.3,2],[.86,-16.6,3.6,1],[-5.26,-17.5,4.82,1],[4.51,-16,4.78,1]
  ]);
  for(let i=-22;i<=22;i++) {
    const x=i*.54;
    if (Math.abs(x)>1.85) reeds(city, x, i%2?1.25:-8.79,301+i);
  }
  const rope=mooringRope();
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=side*(1.52+j*1.6);
      pillar(city,0x513d32,x,.35,1.85,.187,.78);
      pillar(city,0x956946,x,.73,1.85,.221,.08);
      if(j%2===0) lamp(x,1.073,1.85,.344,false);
      pillar(city,0x87623c,x,.52,1.85,.204,.068);
      slab(city,0x7d7b70,x,.086,1.85,.241,.179,.244);
      if(j<5)city.add(rope,{position:[x,.002,1.85],scale:[side,1,1],keepColors:true});
    }
  }
  const lights=mesh(district,bulbs.build(),createUnlitMaterial3D({vertexColors:true,color:[1.32,1.08,.96]}),'Light through oiled paper');
  lights.castShadow=false;
  // Mooring rings, oar, split-bamboo awning and rice-straw lashings.
  const hull=createGeometryBuilder3D();
  for(let i=-9;i<=9;i++) {
    const t=i/9, beam=1.06-.76*Math.pow(Math.abs(t),2.5);
    slab(hull,0x52362c,t*1.62,.08+.15*t**4,0,.186,.18,beam);
    for(const side of [-1,1]) slab(hull,0xb78753,t*1.62,.21+.15*t**4,side*beam*.48,.201,.15,.055);
  }
  for(let j=-8;j<=8;j++) {
    const a=j*Math.PI/17;
    add(hull,box,j%4?0xa07b51:0x543d32,-.26,.24+.61*Math.cos(a),.51*Math.sin(a),1.5,.052,.109,[a,0,0]);
  }
  for(const bx of [-1.02,-.63,.1,.5]) for(let j=-8;j<=8;j++) {
    const a=j*Math.PI/17;
    add(hull,box,0x583b2d,bx,.24+.645*Math.cos(a),.538*Math.sin(a),.037,.046,.126,[a,0,0]);
  }
  add(hull,box,0x543323,.97,.357,.517,1.91,.043,.049,[0,-.32,-.19]);
  add(hull,box,0x9c7044,1.92,.181,.83,.48,.044,.121,[0,-.32,-.19]);
  pillar(hull,0x5b4138,1.15,.65,0,.054,1.1);
  lantern(hull,1.14,.92,.153,0xec6432,.22);
  // The boards and split bamboo rise with the river. Keep the grain in hull coordinates.
  const boards=createSurfaceMaterial3D({
    surface:'wood', space:'object', vertexColors:true, roughness:.91, metallic:0,
    scale:2.6, strength:.48, bump:.2
  });
  const boat=mesh(district,hull.build(),boards,'Awning boat');
  boat.setRotation(.02,-1.26,.014);
  // Ancient ferry poem stele on the eastern embankment.
  slab(city,0x6d736b,4.45,.11,2.05,.76,.22,.54);
  slab(city,0x939689,4.45,.24,2.05,.66,.07,.46);
  slab(city,0x5a635d,4.45,.88,2.05,.52,1.24,.18);
  blob(city,0x646d66,4.45,1.50,2.05,.52,.26,.18);
  slab(city,0x3f4945,4.45,.92,2.145,.38,.92,.02);
  mark(city,-3.8,2.6,0xfbc96e);
  mark(city,3.8,2.6,0xe8b86b);
  mark(city,0,2.8,0xf7ce7f);
  mark(city,0,-10.8,0xdd8443);
  mesh(district,city.build(),lit,'Embankments, mooring ropes and river houses');
  return {district,breeze,boat,bridge:route(district,'ink-bridge',1.62,-9.04,2.3,[0x524235,0x936747,0x463934],23)};
}

// Relief and folded eaves are part of the same static stone mesh. The height
// of each tile is in the roof itself, so a thin overlay cannot fight the slope.
function stoneEaves(frame, x, y, z, span, depth, rise, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const ribs = Math.round(span * 4.82), courses = 5;
  const weather = seeded(718 + Math.round(x*471 + z*339 + span*319));
  const pigment = Array.from({ length:ribs+1 }, () => .72 + .52*weather());
  // Paired samples form the raised edge and recessed shadow of each course.
  const edge = [0, .305, .34, .644, .682, 1];
  const overlap = [0, .024, -.002, .029, -.004, .016];
  const curl = Math.min(.34, span * .094);
  const ridge = span * .36;
  const pos = (u, v, lift) => [x + u*c + v*s, y+lift, z - u*s + v*c];
  const tile = (u,v,lift,w,h,d,color) => slab(frame,color,...pos(u,v,lift),w,h,d,angle);
  const profile = (u,v) => rise * (1-v)**1.72 + curl * Math.abs(u)**5 * (.23 + .77*v*v);
  const half = v => ridge + v*(span*.5 - ridge);
  const positions = [], indices = [], colors = [];
  function stripe(side, q, v, drop, light) {
    const u=q*2-1;
    const lift=.052*(.5+.5*Math.cos(2*Math.PI*q*ribs)) * (.7+.3*v);
    positions.push(u*half(v), profile(u,v)+lift-drop, side*v*depth*.5);
    colors.push(light*.87, light*.94, light*.97);
  }
  // Open channels between the half-round tiles carry a cool ink wash.
  const n = ribs*4;
  for (const sign of [-1,1]) {
    const offset=positions.length/3;
    for (let j=0; j<=courses+1; j++) for (let i=0; i<=n; i++) {
      const lip=j>courses;
      const wash=pigment[Math.floor(i/4)] * (.87 + .26*weather());
      const light=lip ? .092*wash : [.77,.35,.16,.41][i%4] * wash * (j%2 ? 1.25 : .72);
      stripe(sign,i/n,lip ? 1 : edge[j],lip ? .108 : -overlap[j],light);
      if (!j || !i) continue;
      const a=offset+(j-1)*(n+1)+i-1, b=a+n+1;
      if(sign>0) indices.push(a,b,a+1,a+1,b,b+1);
      else indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  // Fit a continuous recessed fascia to the sweep. Without this return,
  // looking up from the opening reveals sky beneath each half-round tile.
  for (const sign of [-1,1]) {
    const start=positions.length/3;
    for (const u of [-1,-.94,-.82,-.66,.66,.82,.94,1]) {
      const top=profile(u,1), i=positions.length/3;
      positions.push(u*span*.5,top-.005,sign*depth*.498,
        u*span*.461,top*.69-.158,sign*depth*.450);
      colors.push(.136,.15,.148, .067,.074,.071);
      if (i===start) continue;
      if (sign>0) indices.push(i-2,i-1,i, i,i-1,i+1);
      else indices.push(i-2,i,i-1, i,i+1,i-1);
    }
  }
  // The hips meet at the ridge. A continuous fan closes each end under the finial.
  for (const sign of [-1,1]) {
    let a=positions.length/3;
    positions.push(sign*ridge,profile(1,0)+.052*.7,0);
    colors.push(.24,.28,.29);
    for (let j=1;j<=courses;j++) {
      const v=edge[j], b=positions.length/3;
      for (const end of [-1,1]) {
        positions.push(sign*half(v),profile(1,v)+.052*(.7+.3*v)+overlap[j],end*v*depth*.5);
        colors.push(.22,.28,.29);
      }
      if(sign>0) {
        indices.push(a,b+1,b);
        if(j>1) indices.push(a,a+1,b+1);
      } else {
        indices.push(a,b,b+1);
        if(j>1) indices.push(a,b+1,a+1);
      }
      a=b;
    }
    tile(sign*ridge,0,rise+curl*.23+.12,.12,.29,.15,0x586961);
    add(frame,taper,0xb1ae98,...pos(sign*(ridge+.025),0,rise+curl*.23+.30),.155,.21,.155,[0,angle,-sign*.39]);
  }
  frame.add(createGeometry3D({positions,indices,colors}),{
    position:[x,y,z],rotation:[0,angle,0],color:0xabb9ae,keepColors:true
  });
  // A carved roll and a worn crest catch the light in front of the stone core.
  for (const sign of [-1, 1]) {
    const pts = [[.00,.00],[.061,.088],[.135,.104],[.197,.077],[.233,.008],[.212,-.04]];
    for (let i=1; i<pts.length; i++) {
      const [a,b]=pts[i-1], [u,v]=pts[i];
      const mid=pos(sign*(ridge+(a+u)*.5),0,rise+curl*.23+.346+(b+v)*.5);
      add(frame,box,i<3?0x73796d:0xb2a688,...mid,Math.hypot(u-a,v-b)+.025,.062,.082,
        [0,angle,Math.atan2(v-b,sign*(u-a))]);
    }
  }
  tile(0,0,rise+.053,ridge*2,.136,.175,0x465959);
  tile(0,0,rise+.136,ridge*2,.04,.123,0xa4aa9b);
  tile(0,0,-.125,span*.845,.118,depth*.83,0x435455);
  tile(0,0,-.203,span*.80,.052,depth*.76,0xaaa78f);
}

function carving(frame,x,y,z,w,h,angle=0) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const loc=(u,v,dy)=>[x+u*c+v*s,y+dy,z-u*s+v*c];
  const trim=(u,v,dy,a,b,d,col)=>slab(frame,col,...loc(u,v,dy),a,b,d,angle);
  trim(0,0,0,w,h,.311,0x9e9f8d);
  trim(0,.164,0,w-.085,h-.08,.046,0x526562);
  for (const sign of [-1,1]) {
    trim(0,.184,sign*(h-.05)/2,w+.02,.057,.063,sign>0?0xd1c8a9:0x76867d);
    trim(sign*(w-.08)/2,.196,0,.066,h+.025,.085,0xbeb79f);
  }
  frame.add(flowerPanel(w,h), {position:[x,y,z],rotation:[0,angle,0],keepColors:true});
}

let cachedCarvings;
function archCarvings() {
  cachedCarvings ??= {
    guardian: guardianStone(),
    farGuardian: guardianStone(true),
    knee: carvedSpandrel(),
  };
  return cachedCarvings;
}
function stoneGuardian(frame,x,z,angle) {
  const { guardian, farGuardian } = archCarvings();
  slab(frame,0x546865,x,-.105,z,.405,.67,.451,angle);
  slab(frame,0xb2ad93,x,.278,z,.451,.11,.585,angle);
  frame.add(angle===0 ? guardian : farGuardian,{position:[x,0,z],rotation:[0,angle,0],keepColors:true});
}

function stoneColumn(frame,x,z,outer) {
  const { knee } = archCarvings();
  const height=outer ? 3.43 : 4.86;
  slab(frame,0x455d59,x,-.179,z,.513,.462,.513);
  for(const [y,size,h,col] of [[.16,.50,.32,0x637770],[.365,.44,.12,0xbdb99e],[.483,.38,.14,0x878e7f]]) {
    slab(frame,col,x,y,z,size,h,size);
  }
  slab(frame,0xbdbba8,x,(height+.5)/2,z,.302,height-.5,.302);
  const dir=Math.sign(z);
  slab(frame,0x788479,x,1.496,z+dir*.145,.181,1.806,.038);
  slab(frame,0xafad98,x,1.493,z+dir*.163,.127,1.715,.035);
  for(const side of [-1,1]) {
    add(frame,box,0x899688,x+side*.312,2.321,z,.605,.148,.25,[0,0,side*.844]);
    if (!outer || side*x<0) {
      frame.add(knee,{position:[x,2.204,z],scale:[side,1,dir],keepColors:true});
    }
    // Stepped corbels carry the springing of the long crossbeam.
    for(let i=0;i<3;i++) {
      const w=.225+i*.136;
      slab(frame,i===1?0x677972:0xa9aa95,x+side*w/2,2.373+i*.108,z,w,.116,.304);
    }
  }
  for(const [dy,w,h,col] of [[0,.352,.2,0x596d68],[.134,.464,.093,0xcebea0],[.245,.561,.154,0x7b887d]]){
    slab(frame,col,x,height+dy,z,w,h,w);
  }
}

function xuGuoArch(parent,z,texture) {
  const arch=group(parent,'Xu Guo stone arch',0,z);
  const frame=createGeometryBuilder3D();
  // Paired three-bay fronts and two single-bay returns enclose an open well.
  // Proportions informed by https://txhz.hsu.edu.cn/b2/c7/c1952a45767/page.htm
  const front=1.38;
  for(const sign of [-1,1]) {
    const face=sign*front;
    const outward=sign>0 ? 0 : Math.PI;
    for(const x of [-3.16,-1.57,1.57,3.16]) {
      const outer=Math.abs(x)>2;
      stoneColumn(frame,x,face,outer);
      stoneGuardian(frame,x,face+sign*.425,outward);
      if(outer)stoneGuardian(frame,x+Math.sign(x)*.41,face,Math.sign(x)*Math.PI/2);
    }
    slab(frame,0x627670,0,2.697,face,6.68,.184,.386);
    slab(frame,0xc2bba2,0,2.82,face,6.74,.075,.46);
    slab(frame,0xaaa794,0,3.184,face,3.174,.682,.32);
    slab(frame,0x596b63,0,3.19,face+sign*.20,2.268,.65,.16);
    slab(frame,0xb8b29b,0,3.592,face,3.49,.151,.471);
    // A bevel and a shadowed reveal frame the incised inscription. Keep
    // the lettering on a single plane in front of its recessed stone bed.
    for (const dy of [-1,1]) {
      slab(frame,dy>0?0xd1c4a1:0x68665b,0,3.19+dy*.285,face+sign*.274,2.244,.042,.063);
      slab(frame,0x8d8873,dy*1.103,3.19,face+sign*.274,.046,.604,.063);
    }
    // Small lozenges on the beam and recessed leaf-shaped pendants under
    // the caps. The two faces share the same assembly and shadow pass.
    for (let i=-8; i<=8; i++) {
      const bx=i*.371;
      slab(frame,0x4f5850,bx,2.698,face+sign*.195,.287,.101,.026);
      add(frame,box,i%2 ? 0xb4a47b : 0xd3c39a,bx,2.698,face+sign*.218,.084,.084,.034,[0,0,.7854]);
    }
    for (const side of [-1,1]) {
      const px=1.57*side;
      slab(frame,0x4c5851,px,1.462,face+sign*.183,.129,1.565,.035);
      for(let j=0; j<3; j++){
        const py=1.016+j*.461;
        add(frame,box,0xb8b297,px,py,face+sign*.206,.113,.113,.037,[0,0,.7854]);
        slab(frame,0x918b73,px,py+.169,face+sign*.207,.035,.246,.033);
      }
    }
    for(const side of [-1,1]) {
      carving(frame,side*1.322,3.192,face,.387,.617,outward);
      carving(frame,side*2.364,3.119,face,1.334,.48,outward);
      stoneEaves(frame,side*2.364,3.67,face,1.85,.82,.259);
      // Paired brackets step out towards each side of the main roof.
      for(let i=0;i<3;i++){
        const bx=side*(.47+i*.474);
        slab(frame,0x516561,bx,4.69,face,.152,.379,.427);
        slab(frame,0xa7ab98,bx,4.832,face,.373,.121,.529);
        slab(frame,0x627471,bx,4.957,face,.221,.174,.619);
      }
    }
    carving(frame,0,4.212,face,2.95,.568,outward);
    slab(frame,0x75847c,0,4.539,face,3.453,.104,.38);
    slab(frame,0x8c9686,0,3.871,face,3.018,.106,.354);
    for(const x of [-1.12,-.558,0,.558,1.12]){
      slab(frame,0x4c635d,x,3.745,face,.268,.16,.372);
      slab(frame,0xb3b197,x,3.778,face+sign*.173,.154,.077,.11);
    }
    for(const side of [-1,1]){
      const end=side*1.57;
      // The pair of projecting pillars breaks the flat skyline at the crown.
      slab(frame,0x76867d,end,5.636,face,.175,.956,.163);
      slab(frame,0xbebba3,end,6.076,face,.238,.129,.224);
      slab(frame,0x6b7369,end,5.993,face,.271,.048,.269);
      slab(frame,0xa09e84,end,6.167,face,.188,.057,.175);
      add(frame,taper,0x72827c,end,6.275,face,.245,.368,.245);
    }
    stoneEaves(frame,0,5.19,face,4.025,1.075,.46);
  }
  for(const sign of [-1,1]) {
    const x=sign*3.16, angle=sign*Math.PI/2;
    slab(frame,0x647670,x,2.75,0,.315,.222,2.81);
    carving(frame,x,3.112,0,2.458,.476,angle);
    carving(frame,x,3.792,0,1.853,.495,angle);
    slab(frame,0x6c7b74,x,4.146,0,.41,.241,2.221);
    stoneEaves(frame,x,4.428,0,2.971,.906,.361,angle);
  }
  mesh(arch,frame.build(),lit,'four decorated stone facades');
  const name=plaque(arch,texture,'许国石坊',0,3.191,front+.288,2.156);
  name.material.color.fill(1.95);
  name.material.fog=false;
}

function huizhouDistrict(parent, terrain, textures) {
  const district = group(parent, 'huizhou');
  const street = createGeometryBuilder3D();
  terrain.surface(district,0,5.48,38,25);
  terrain.surface(district,0,-16.97,44,14.04);
  terrain.surface(district,0,-8.43,46,3.2,true);
  slab(street, 0x566054, 0, -0.28, -6.84, 30, .52, .32);
  slab(street, 0x566054, 0, -0.28, -10.1, 30, .52, .38);
  // Canal banks use a different bond on each side, with warm, worn coping
  // above the high-water mark and dark lichen between the lower stones.
  const next = seeded(1283);
  for (const side of [-1,1]) {
    const bank = side > 0 ? -9.945 : -6.97;
    for (let row=0; row<2; row++) {
      let left=-8.2 + next()*.21;
      while (left<8.2) {
        const width=.419 + next()*.462;
        const stoneTone = (row ? [0x8d8c7a,0xa09e88,0xb5ac90] : [0x50645b,0x606d60,0x74766a])[Math.floor(next()*3)];
        slab(street,stoneTone,left+width/2,row ? -.034 : -.231,bank+side*(.012+next()*.042),
          width-.013,row ? .142 : .241,.224);
        left+=width;
      }
    }
  }
  // Small grass blades interrupt the hard canal edge outside the crossing.
  const bankGrass = { positions:[], indices:[], colors:[] };
  for (let clump=0; clump<24; clump++) {
    const x=(clump%2 ? -1 : 1) * (1.885+next()*4.36);
    const z=clump%3 ? -9.768 : -7.096;
    for (let i=0; i<10; i++) {
      const root=x+(next()-.5)*.287, drift=(next()-.5)*.314;
      const h=.086+next()*.293, w=.009+next()*.021, rootY=-.174+next()*.113;
      const depth=z+(next()-.5)*.091, k=bankGrass.positions.length/3;
      bankGrass.positions.push(root-w,rootY,depth, root+w,rootY,depth, root+drift,rootY+h,depth+.051);
      bankGrass.indices.push(k,k+1,k+2);
      const ochre=next();
      bankGrass.colors.push(.039,.069,.04, .077,.091,.04, .17+ochre*.38,.232+ochre*.12,.08);
    }
  }
  street.add(createGeometry3D(bankGrass), {keepColors:true});
  const breeze = grove(district,textures.maple,202,[
    [-4.65,-7.4,4.4,2], [5.2,-7.3,4.5,0], [-7.4,7.3,3.45,0], [4.48,4.94,3.2,1],
    [-5.2,-15.6,5.6,1], [4.2,-16.1,5.6,2], [6.6,-19,5,1],[-2.8,-21,4.9,1]
  ]);
  for (let j=-2;j<=2;j++) gables(street, j*3.54, -19.7+Math.sin(j), 3.4,3,2.5+(j%2)*.49,j+3);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      gables(street, side * (8.55 + i * 0.25), 6.5 - i * 5.34,
        2.95 - i * 0.09, 4.12 - i * 0.23, 2.03 + i * 0.28, i);
    }
    gables(street, side * 5.5, -10.9, 2.95, 2.85, 2.23, side + 1);
  }
  xuGuoArch(district, -10.63, textures.cloth);
  // A street-side stall remains reachable from the open path and clear of the player marker.
  slab(street, darkWood, -5.59, 0.49, 3.02, 1.13, 0.86, 1.48);
  slab(street, 0x8b674d, -5.58, 0.96, 3.02, 1.29, 0.12, 1.6);
  const cookware = group(district, 'food cookware anchor', -5.33, 2.72);
  cookware.setPosition(-5.33, 1.03, 2.72);
  const stove = createGeometryBuilder3D();
  slab(stove, 0x5f523d, 0, 0.08, 0, 0.53, 0.15, 0.46);
  slab(stove, 0x81735a, 0, 0.066, 0.23, 0.22, 0.12, 0.021);
  pillar(stove, iron, 0, 0.18, 0, 0.67, 0.086);
  pillar(stove, 0x394742, 0, 0.215, 0, 0.58, 0.011);
  for (let i = 0; i < 5; i++) {
    const x = (i % 3 - 1) * 0.126;
    const z = (i < 3 ? 0.08 : -0.09);
    slab(stove, i % 2 ? 0xd3a568 : 0xe4c693, x, 0.244, z, 0.097, 0.053, 0.106, i * 0.13);
  }
  const fallbackGriddle = mesh(cookware, stove.build(), lit, 'fallback griddle');
  dressLane(district,textures.cloth);
  const workshopCloth = workshop(district, 0.44, -3.04, textures.cloth);
  // Mineral pigment counter outside the east shop and a sketch stone facing Xu Guo Arch.
  slab(street, darkWood, 4.18, 0.42, 0.72, 0.62, 0.78, 1.16);
  slab(street, 0x8f664a, 4.18, 0.84, 0.72, 0.70, 0.08, 1.26);
  for (const [dz, pigmentTone] of [[-0.34, 0x266c7a], [0, 0xc63f2b], [0.34, 0xc98b2e]]) {
    pillar(street, 0xf4efe2, 4.08, 0.90, 0.72 + dz, 0.19, 0.04);
    pillar(street, pigmentTone, 4.08, 0.925, 0.72 + dz, 0.13, 0.025);
  }
  pillar(street, 0xe3e7e2, 4.28, 0.92, 0.72, 0.22, 0.08);
  slab(street, 0x6b7873, -3.15, 0.34, -6.55, 0.52, 0.68, 0.44);
  slab(street, 0xa5a491, -3.15, 0.70, -6.55, 0.60, 0.07, 0.50);
  slab(street, 0xf6ebd2, -3.15, 0.742, -6.55, 0.42, 0.015, 0.32, 0.08);
  mark(street, -4, 3, 0xae7552);
  mark(street, 3.3, 0.8, 0xc95438);
  mark(street, -2.3, -6.2, 0x678a82);
  mark(street, 0, -3, 0x537f78);
  mark(street, 0, -11, 0x9b724a);
  mesh(district, street.build(), lit, 'stepped gables, food stall and print bench');
  return {
    district, breeze, workshopCloth, cookware, fallbackGriddle,
    printRoute: route(district, 'printed-lane', -6.94, -13.01, 2.6, [0x465850, 0x858e7d, 0x466b61], 14),
  };
}

// The courtyard is a narrative setting. Its double plinth, bracket sets and
// ginkgo court are studies of the southern clan temple in Quzhou.
function readingPorch(court, paper, height) {
  const hall=createGeometryBuilder3D(), screens=createGeometryBuilder3D();
  clearHall(hall,0,-10.75,7.8,4.45,screens);
  for(const [batch,built] of [[court,hall],[paper,screens]]){
    batch.add(built.build(),{position:[0,height,0],keepColors:true});
  }
  slab(court,0x66645e,0,.108,-10.77,8.87,.216,5.28);
  slab(court,0xb8ad91,0,.237,-10.77,8.99,.064,5.37);
  for(let j=-7;j<=7;j++) {
    const tint=stone[(j+7)%stone.length];
    slab(court,tint,j*.584,.129,-8.13,.567,.167,.073);
    slab(court,j%2 ? 0x84817b : 0x979182,j*.556,.416,-8.203,.548,.186,.078);
  }
  for(let step=0;step<5;step++){
    const h=(step+1)*.116;
    const z=-7.203-step*.224;
    slab(court,0x737772,0,h*.5,z,4.59,h,.24);
    for(let slabIndex=-2;slabIndex<=2;slabIndex++){
      slab(court,stone[(step+slabIndex+2)%5],slabIndex*.904,h-.021,z+.006,.899,.05,.254);
    }
  }
  // A shallow white stone balustrade. Each newel ends in a lotus bud.
  for(const side of [-1,1]){
    const x=side*2.36;
    for(const [offset,z,lift] of [[0,-7.285,.02],[0,-8.235,.471],[.88,-8.235,.471],[1.79,-8.235,.471]]){
      const px=x+offset*side;
      slab(court,0x888677,px,.30+lift,z,.202,.618,.212);
      for(const [y,w] of [[.123,.33],[.184,.248],[.57,.212],[.65,.27]]){
        slab(court,0xb8b49e,px,y+lift,z,w,.06,w);
      }
      add(court,taper,0xbcb7a3,px,.748+lift,z,.211,.174,.213);
      add(court,fineCarving,0xd3c6a5,px,.826+lift,z,.118,.112,.118);
      for(let j=0;j<4;j++){
        const a=Math.PI*.5*j;
        add(court,fineCarving,0xa7a08c,px+.077*Math.sin(a),.728+lift,z+.077*Math.cos(a),.089,.147,.087);
      }
    }
    for(const y of [.078,.443]) {
      add(court,box,0xb0a994,x,y+.272,-7.76,.135,.105,1.08,[.443,0,0]);
      slab(court,0xaea892,x+side*.89,y+.51,-8.235,1.88,.102,.132);
    }
    for(let i=0;i<9;i++){
      const px=side*(2.474+i*.203);
      slab(court,i%2 ? 0x908c7f:0xb3ae9b,px,.766,-8.235,.075,.356,.076);
    }
    for(let i=0;i<4;i++) {
      slab(court,0xa4a395,x,.325+i*.099,-7.438-i*.204,.088,.37,.097);
    }
  }
  // Painted bracket arms rise in tiers between the vermilion shafts and
  // the rafters. Over the doors the dark ground carries a paired gold curl.
  const span=1.444;
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*span;
    const y=height+2.555;
    for(let k=0;k<3;k++){
      slab(court,[0x7b4130,0x426262,0x93623c][k],x,y+.089*k,-8.36+.091*k,.32+.19*k,.089,.381+.116*k);
      for(const side of [-1,1]){
        const px=x+side*(.109+k*.095);
        slab(court,0xbf9053,px,y+.031+.089*k,-8.143+.144*k,.072,.053,.09);
      }
    }
    for(const side of [-1,1]) {
      add(court,box,0x8a4a31,x+side*.179,y-.111,-8.343,.422,.067,.125,[0,0,side*.645]);
      add(court,box,0xc0955c,x+side*.141,y-.154,-8.276,.271,.017,.03,[0,0,side*.645]);
    }
  }
  for(const side of [-1,1]) for(let panel=1;panel<=2;panel++){
    const x=side*panel*span, y=height+2.386;
    slab(court,0x243f41,x,y,-8.38,1.052,.215,.039);
    for(const v of [-1,1]){
      slab(court,0xb08a58,x,y+v*.103,-8.351,1.05,.018,.021);
      for(let j=0;j<7;j++){
        const q=j*.468;
        add(court,box,0xc1995b,x+v*(.069+.056*j),y+Math.sin(q*2)*.055,-8.35,.078,.025,.022,[0,0,v*Math.cos(q*2)*.64]);
      }
    }
    add(court,box,0xddac60,x,y,-8.337,.092,.092,.021,[0,0,Math.PI/4]);
  }
}

// Fan-shaped leaves use a notched blade and a previous year's ochre at the
// heel. All the leaves, steps, bannisters and carved rails share one mesh.
function ginkgoLitter(builder,side) {
  const positions=[],colors=[],indices=[];
  const next=seeded(738+side);
  for(let i=0;i<97;i++) {
    const x=side*(1.38+next()*4.4), z=-6.82+next()*5.66;
    const angle=next()*6.28, len=.060+next()*.118;
    const k=positions.length/3;
    positions.push(x,.028,z);
    colors.push(.235,.095,.018);
    const tint=.47+next()*.48;
    for(let j=0;j<=8;j++){
      const a=angle+(j-4)*.317, r=len*(j===4 ? .67 : .88+.11*next());
      positions.push(x+Math.sin(a)*r,.031+next()*.014,z+Math.cos(a)*r);
      colors.push(tint,tint*(.39+.26*next()),.034);
      if(j) indices.push(k,k+j,k+j+1);
    }
  }
  builder.add(createGeometry3D({positions,colors,indices}),{keepColors:true});
}

function templeDistrict(parent, terrain, textures) {
  const district = group(parent, 'temple');
  const court = createGeometryBuilder3D();
  terrain.surface(district,0,-4,45,46);
  const breeze = grove(district,textures.maple,44,[
    [-4.4,-4.3,5.3,0],[6.12,-4.3,5.5,0],[-5.8,3.9,4.4,0],[5.56,3.45,4.6,0],
    [.61,-18.4,4.92,1],[-6.1,-13.7,6.34,0],[4.1,-12.9,5.8,0],[-3.6,-14.86,5,1]
  ]);
  for (const side of [-1, 1]) {
    const x = side * 7;
    slab(court, agedPlaster, x, 0.83, -0.11, 0.51, 1.67, 18.2);
    slab(court, iron, x, 1.72, -0.11, 0.68, 0.14, 18.2);
    for (let z = -8; z <= 8; z += 2.67) {
      pillar(court, scarlet, x - side * 0.31, 0.94, z, 0.13, 1.85);
    }
    clearHall(court, side * 8.05, -7.1, 2.76, 2.9);
    ginkgoLitter(court,side);
  }
  const paper = createGeometryBuilder3D();
  const dais=.27;
  readingPorch(court,paper,dais);
  plaque(district, textures.cloth, '南孔书屋', 0, 2.43+dais, -8.23, 2.07);

  // Broken lines of brass lozenges glint between the wet paving stones.
  for (const side of [-1, 1]) {
    const x = side * 1.36;
    for (let i = 0; i < 8; i++) {
      const z = 7.88 - i * 2.12;
      slab(court, 0x667369, x, .023, z, .248, .015, .248, Math.PI / 4);
      slab(court, 0xb09b6b, x, .036, z, .186, .014, .186, Math.PI / 4);
      slab(court, 0x667369, x, .048, z, .118, .012, .118, Math.PI / 4);
      for (const end of [-1, 1]) {
        slab(court, 0x707971, x, .023, z + end * .421, .061, .014, .495);
        slab(court, 0xb69b6c, x, .026, z + end * .702, .08, .016, .08, Math.PI / 4);
      }
    }
    const lx = side * 2.19;
    pillar(court, darkWood, lx, 2.49+dais, -8.055, .026, .51);
    pillar(paper, 0xff9344, lx, 1.974+dais, -8.055, .417, .542);
    for (const y of [1.692+dais, 2.254+dais]) {
      pillar(court, darkWood, lx, y, -8.055, .49, .081);
      pillar(court, 0xc89756, lx, y + .042, -8.055, .434, .023);
    }
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      pillar(court, 0xb14e25, lx + Math.sin(angle) * .209, 1.974+dais, -8.055 + Math.cos(angle) * .209, .019, .544);
    }
    pillar(court, 0xb12f1a, lx, 1.514+dais, -8.055, .061, .327);
    const glow = createPointLight3D({color: 0xffa458, intensity: 2.14, range: 3.11});
    glow.setPosition(lx, 1.892+dais, -7.91);
    district.addChild(glow);

    // A pair of writing tables, with mortised rails, ink, paper and thread-bound books.
    const tx = side * 2.33, tz = -3.66;
    slab(court, 0x55372a, tx, .613, tz, 1.82, .114, .87);
    slab(court, 0x97603a, tx, .682, tz, 1.89, .047, .92);
    slab(court, 0x6e3925, tx, .524, tz + .318, 1.59, .152, .074);
    slab(court, 0xc18e53, tx, .465, tz + .361, 1.59, .027, .023);
    for (const leg of [-1, 1]) {
      const px = tx + leg * .747;
      for (const outline of [-1,1]) {
        slab(court, 0x543323, px, .313, tz + outline * .307, .109, .571, .111);
      }
      slab(court, 0x5b372c, px, .102, tz, .183, .129, .831);
    }
    const sheet = tx - side * .13;
    slab(court, 0xf6dda4, sheet, .718, tz, .773, .022, .461);
    for (const end of [-1, 1]) {
      const roller = sheet + end * .387;
      add(court, stem, 0x57302c, roller, .762, tz, .069, .643, .069, [Math.PI / 2,0,0]);
      add(court, stem, 0xe5c485, roller, .762, tz, .105, .497, .105, [Math.PI / 2,0,0]);
    }
    for (let j = 0; j < 8; j++) {
      const length = .16 + Math.sin(j * 3.77) * .086;
      slab(court, 0x46544c, sheet - .225 + j * .066, .733, tz - .136 + length / 2, .021, .007, length);
    }
    slab(court, 0xcd4827, sheet - .239, .734, tz + .127, .071, .008, .071);
    for (let j = 0; j < 3; j++) {
      const bx = tx + side * .59 + j * .014;
      const by = .744 + j * .076;
      slab(court, 0xd4b884, bx, by, tz + .083, .393, .061, .48);
      slab(court, j % 2 ? 0x784134 : 0x244753, bx, by + .036, tz + .083, .411, .021, .492);
      slab(court, 0xe0c79b, bx - .107, by + .05, tz + .014, .073, .012, .207);
    }
    const lampX = tx - side * .704;
    pillar(court, darkWood, lampX, .764, tz - .206, .27, .106);
    pillar(paper, 0xffb958, lampX, .981, tz - .206, .219, .345);
    for (const rib of [-1, 1]) {
      pillar(court, 0x814821, lampX + rib * .082, .981, tz - .135, .016, .352);
    }
    pillar(court, 0x703321, lampX, 1.172, tz - .206, .268, .044);
    pillar(court, 0xac773b, lampX, 1.225, tz - .206, .087, .07);
  }
  const lanterns = mesh(district, paper.build(),
    createUnlitMaterial3D({ vertexColors: true, color: [1.43, 1.18, .88] }), 'Oiled paper lamps and silk lattice windows');
  lanterns.castShadow = false;
  lanterns.material.shader=windowLight();
  mark(court, -2.7, -2.1, 0xc8934b);
  mark(court, 0, -3, 0xb88649);
  mesh(district, court.build(), lit, 'ginkgo courtyard and academy axis');
  return { district, breeze, lamps:lanterns.material.shader.uniforms };
}

function brushBird(parent, i) {
  const bird = group(parent, 'swallow-' + i);
  const ink = createUnlitMaterial3D({ color:0x233844, side:'double', fog:false });
  const feather = createGeometry3D({
    positions:[0,0,0, .085,.126,-.03, .32,.18,-.16, .158,.05,0, .052,-.019,.052],
    indices:[0,1,3,1,2,3,0,3,4],
  });
  const body = mesh(bird, crown, ink, 'breast');
  body.setScale(.107,.091,.27);
  const left = mesh(bird, feather, ink, 'left pinion');
  left.setScale(-1,1,1);
  const right = mesh(bird, feather, ink, 'right pinion');
  return { bird, left, right };
}

export function createScrollWorld(textures = {}, { deferInactive = false } = {}) {
  const scene = new Scene3D();
  const terrain = createLandscape(scene, textures);
  const ambient=scene.addChild(createAmbientLight3D({color:0xffe1bd}));
  const skyFill=scene.addChild(createHemisphereLight3D({color:0xbed8f4,groundColor:0x998780}));
  const sun=scene.addChild(createDirectionalLight3D({color:0xffe0b0,castShadow:true}));
  Object.assign(sun.shadow, {mapSize:1536,extent:18,radius:1.68,bias:.00032,normalBias:.021});
  function setLighting(name) {
    const day=name==='huizhou', dusk=name==='temple';
    terrain.setLight(name);
    ambient.intensity=dusk ? .17 : day ? .36 : .34;
    skyFill.intensity=dusk ? .50 : day ? .76 : .66;
    sun.intensity=dusk ? .53 : day ? 1.42 : 1.48;
    sun.color.set(dusk ? [.95,.52,.34] : day ? [1,.81,.59] : [1,.73,.47]);
    skyFill.color.set(dusk ? [.43,.54,1.05] : [.55,.76,1.]);
    sun.setPosition(...(dusk ? [-17,12,-11] : day ? [15,19,-8] : [17,14,-14]));
    sun.lookAt(0,0,0);
  }

  const camera = createPerspectiveCamera3D({ fov:64, aspect: 400 / 860, near: 0.1, far: 150 });
  camera.setPosition(9, 17.5, 21);
  camera.lookAt(0, 0, 4.6);
  const world = group(scene, 'painted scroll');
  const districts = new Map();
  const breezes = new Map();
  const walkers = new Map();
  let river, huizhou, temple, birds = [];
  let active, clock = 0, latestPrintProgress = 0, pendingFoodProp = null;

  function applyFoodProp(node) {
    for (const child of huizhou.cookware.children.slice()) {
      if (child !== huizhou.fallbackGriddle) huizhou.cookware.removeChild(child);
    }
    huizhou.cookware.addChild(node);
    huizhou.fallbackGriddle.visible = false;
  }

  function ensureDistrict(name) {
    if (districts.has(name)) return districts.get(name);
    if (name === 'river') {
      river = riverDistrict(world, terrain, textures);
      birds = Array.from({ length: 4 }, (_, i) => brushBird(river.district, i));
      districts.set('river', river.district);
      breezes.set(river.district, river.breeze);
      walkers.set(river.district, [
        marketWalk(river.district, 'river resident', {
          x: 2.41, z: 3.22, width: .87, length: .58, pace: 0.53, phase: 0, robe: 0x607960, collar: 0x9b9b74
        }),
        marketWalk(river.district, 'ferryman', {
          x: -2.8, z: 3.36, width: .88, length: .45, pace: .48, phase: 1.0, robe: 0x597176, collar: 0xc5975d, carrying: true
        }),
      ]);
      river.district.visible = active === river.district;
      return river.district;
    }
    if (name === 'huizhou') {
      huizhou = huizhouDistrict(world, terrain, textures);
      districts.set('huizhou', huizhou.district);
      breezes.set(huizhou.district, huizhou.breeze);
      walkers.set(huizhou.district, [
        marketWalk(huizhou.district, 'tea apprentice', {
          x: -1.72, z: 1.48, width: .78, length: 1.6, pace: .64, phase: .25, robe: 0xb26b42, collar: 0xe6bb83, carrying: true
        }),
        marketWalk(huizhou.district, 'street neighbor', {
          x: 3.40, z: 4.0, width: 1.15, length: 1.85, pace: 0.52, phase: 1.3, robe: 0x596d73, collar: 0xc0a77a
        }),
        marketWalk(huizhou.district, 'paper courier', {
          x: -2.8, z: -2.24, width: 0.78, length: 2.23, pace: 0.49, phase: 4, robe: 0x8c6252, collar: 0xcfa479, carrying: true
        }),
      ]);
      passerby(huizhou.district, 'food vendor', -5.32, 4.14, Math.PI * .83, 0x536d68, 0xb1a075);
      passerby(huizhou.district, 'pigment keeper', 4.35, 1.48, -Math.PI * .42, 0x3b585e, 0xd4ad76);
      passerby(huizhou.district, 'stone scholar', -3.35, -5.85, Math.PI * .88, 0x5c6863, 0xc3b08a);
      passerby(huizhou.district, 'printmaker', 1.15, -3.85, 0.1, 0x65778a, 0xa9997f);
      huizhou.printRoute(latestPrintProgress);
      if (pendingFoodProp) {
        applyFoodProp(pendingFoodProp);
        pendingFoodProp = null;
      }
      huizhou.district.visible = active === huizhou.district;
      return huizhou.district;
    }
    if (name === 'temple') {
      temple = templeDistrict(world, terrain, textures);
      districts.set('temple', temple.district);
      breezes.set(temple.district, temple.breeze);
      walkers.set(temple.district, [
        marketWalk(temple.district, 'night reader', {
          x: 2.85, z: 1.9, width: 0.9, length: 1.8, pace: 0.46, phase: 0.55, robe: 0x7f784c, collar: 0xbba57b, carrying: true
        }),
      ]);
      passerby(temple.district, 'academy keeper', -2.7, -4.65, 0.65, 0x686850, 0xb9a279);
      temple.district.visible = active === temple.district;
      return temple.district;
    }
    throw new RangeError('Unknown scroll district: ' + name);
  }

  ensureDistrict('river');
  if (!deferInactive) {
    ensureDistrict('huizhou');
    ensureDistrict('temple');
  }
  const figure = traveler(world);

  function showDistrict(name) {
    const selected = ensureDistrict(name);
    if (active) active.visible = false;
    for (const district of districts.values()) district.visible = district === selected;
    active = selected;
    setLighting(name);
  }

  function warmNextDistrict() {
    for (const name of ['huizhou', 'temple']) {
      if (!districts.has(name)) {
        ensureDistrict(name);
        return true;
      }
    }
    return false;
  }

  function update(dt, state) {
    const { x, z } = state;
    const elapsed = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
    clock += elapsed;
    breezes.get(active)?.(clock);
    if (temple && active === temple.district) temple.lamps[0]=clock;
    animateTraveler(figure, elapsed, state);
    if(temple && active===temple.district && Math.abs(x)<2.2 && z < -7.06) {
      figure.player.setPosition(x,Math.min(.56,(-z-7.06)*.518),z);
    }
    if (huizhou && active === huizhou.district) huizhou.workshopCloth.setRotation(Math.sin(clock*.99)*.039,0,0);
    for (const walk of walkers.get(active) ?? []) walk(clock, elapsed, x, z);
    if (river && active === river.district) {
      river.boat.setPosition(1.99+Math.sin(clock*.34)*.11,-.265+Math.sin(clock*1.29)*.028,-3.15);
      for (let i = 0; i < birds.length; i++) {
        const { bird, left, right } = birds[i];
        const t = (clock * 0.05 + i * 0.065 + .28) % 1;
        bird.setPosition(6 - 23 * t, 5.93 + Math.cos(i*2)*.26 + Math.sin(t * 6) * .45, -15.7 - i * .77);
        bird.setRotation(.1, -.38, .09);
        const flap = Math.sin(clock * 8.8 + i * 0.77) * 0.31;
        left.setRotation(0, 0, flap);
        right.setRotation(0, 0, -flap);
      }
    }
    return figure.landing;
  }

  showDistrict('river');
  update(0, { x: 0, z: 6, angle: Math.PI, moving: false });
  function attachFoodProp(node) {
    if (!(node instanceof Object3D)) throw new TypeError('Food prop must be an Egret 3D object');
    if (!huizhou) {
      pendingFoodProp = node;
      return;
    }
    applyFoodProp(node);
  }

  return {
    scene, camera, showDistrict, warmNextDistrict, update, dispose() { river.boat.material.dispose(); terrain.dispose(); },
    reflect: (renderer, state, stroke) => terrain.reflect(renderer, camera, state, clock, stroke),
    bridge: progress => river.bridge(progress),
    printRoute: progress => {
      latestPrintProgress = progress;
      huizhou?.printRoute(progress);
    },
    attachFoodProp,
  };
}
