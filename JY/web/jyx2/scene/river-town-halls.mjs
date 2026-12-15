import {
  signs, ink, tile, celadon, frost, shade, wood, red, bronze, gold, rock, stone, chalk, polar, facade, lamp,
} from './river-town-craft.mjs';
import { roof, spireRoof } from './river-town-roofs.mjs';

const plaster = 0xf1ede1, lacquer = 0x822d24, tea = 0xc68654, jade = 0x29616a;

function lattice({ panel, lozenge }, x, y, w, h, warm = true, d = 0) {
  panel(x,y,d+.006,w,h,shade,wood);
  panel(x,y+h*.092,d+.012,w*.87,h*.815,warm ? tea : 0x628088,warm ? 0xffe4a2 : 0xc5d3c6);
  for (const s of signs) {
    panel(x+s*w*.205,y+h*.072,d+.018,w*.049,h*.86,wood);
    if (warm) panel(x,y+h*(.476+s*.211),d+.020,w*.9,h*.054,shade);
  }
  lozenge(x,y+h*.5,d+.024,w*.178,h*.21,wood);
  lozenge(x,y+h*.5,d+.027,w*.1,h*.126,warm ? gold : frost);
}

function plaque({ panel, lozenge }, y, d, w, h) {
  panel(0,y,d,w,h,bronze,gold);
  panel(0,y+h*.085,d+.006,w*.94,h*.83,ink,jade);
  for (const i of [-1,0,1]) lozenge(i*w*.232,y+h*.5,d+.012,w*.068,i ? h*.184 : h*.3,gold);
}

function doors(f, y, w, h) {
  f.panel(0,y,.008,w,h,ink);
  for (const s of signs) {
    const u = s*w*.235;
    f.panel(u,y,.016,w*.443,h*.94,shade,lacquer);
    f.panel(u,y+h*.085,.024,w*.36,h*.29,wood,red);
    f.lozenge(s*w*.071,y+h*.418,.032,.025,.029,gold);
    lattice(f,u,y+h*.49,w*.372,h*.387,true,.025);
  }
}

function stair(b, z, width, height, run) {
  for (let i=0; i<3; i++) {
    b.box(0,0,z+run*(i+.5)/3,width+.036*i,height*(3-i)/3,run/3, i===1 ? stone : chalk,rock);
  }
}

function moonWindow(b, f) {
  const center = b.vertex(f.at(0,.62,.006),gold);
  const at = (a,r,d) => f.at(Math.cos(a)*r,.62+Math.sin(a)*r,d);
  for (let i=0; i<16; i++) {
    const a = Math.PI*i/8, c = Math.PI*(i+1)/8;
    const p = at(a,.276,.006), q = at(c,.276,.006);
    b.join(center,b.vertex(p,tea),b.vertex(q,tea));
    b.face(p,q,at(c,.307,.042),at(a,.307,.042),shade,wood);
    b.face(at(a,.307,.042),at(c,.307,.042),at(c,.33,0),at(a,.33,0),tile,ink);
  }
  for (const s of signs) {
    f.panel(s*.112,.365,.022,.026,.51,wood);
    f.panel(0,.61+s*.113,.025,.511,.02,wood);
  }
  f.lozenge(0,.62,.028,.112,.109,shade);
  f.lozenge(0,.62,.031,.075,.073,gold);
}

// Whitewashed fire walls rise in three steps above the tile field. The
// slanted cap of each step overhangs the gable and throws a thin shadow.
export function manor(b) {
  b.box(0,0,0,1.75,.139,1.402,stone,rock);
  b.box(0,.139,0,1.524,.955,1.19,plaster,0xbdbaa9);
  stair(b,.701,.675,.139,.228);
  roof(b,{ y:1.037,rise:.515,lift:.114,w:.836,d:.799,back:.93,ridge:.836,pans:16,size:.92 });
  for (const s of signs) {
    const x = s*.806;
    b.box(x,.137,0,.127,.889,1.323,plaster,0xc6c7be);
    b.box(x,.139,0,.146,.123,1.346,rock,ink);
    moonWindow(b,facade(b,s*.8695,0,s*Math.PI/2));
    for (let i=-2; i<=2; i++) {
      const j = Math.abs(i), z = i*.268, h = [1.664,1.48,1.295][j];
      b.box(x,1.022,z,.128,h-1.022,.268,plaster,0xe2ded1);
      b.box(x,h-.045,z,.16,.045,.27,wood,shade);
      for (const dir of signs) {
        const a = z-(j ? .151 : .17), c = z+(j ? .151 : .17);
        const at = (u,k) => [x+dir*k*.127,h+.072-k*.062+(u-z)*i*.08,u];
        b.face(at(a,1),at(c,1),at(c,0),at(a,0),tile,celadon);
        b.face(at(a,1),at(c,1),at(c,1.24),at(a,1.24),ink,rock);
      }
    }
    const f = facade(b,0,s*.595,s>0 ? 0 : Math.PI);
    for (const side of signs) {
      lattice(f,side*.505,.343,.346,.475,s>0);
      b.box(side*.306,.139,s*.611,.059,.875,.075,wood,shade);
      b.box(side*.509,.295,s*.616,.415,.04,.084,bronze,wood);
    }
    b.box(0,.926,s*.613,1.493,.092,.107,wood,shade);
    if (s>0) doors(f,.139,.552,.628);
    else lattice(f,0,.343,.514,.475,false);
  }
  // Small projecting porch with a separate, lower pitch.
  b.box(0,.747,.711,.876,.067,.258,wood,shade,true);
  roof(b,{ y:.811,rise:.182,lift:.072,w:.482,d:.178,z:.719,ridge:.313,
    pans:8,rows:2,beasts:false,size:.54 });
  plaque(facade(b,0,.845),.678,.003,.377,.118);
  for (const s of signs) {
    b.turn(s*.327,.139,.791,8,[[0,.051,rock],[.075,.048,stone],[.084,.033,wood],[.622,.032,red]]);
    lamp(b,s*.39,.635,.852,.078);
  }
}

// A post supports a stepped bracket reaching out under the returning eaves.
function pillar(b, x, z, y, cap, temple) {
  const r = temple ? .055 : .043;
  b.turn(x,y,z,6,[[0,r*1.42,rock],[.075,r*1.3,stone],[.092,r,lacquer],[cap-y-.06,r,red]]);
  b.box(x,cap-.063,z,.182,.066,.149,temple ? jade : red,wood);
  if (temple && z>0) b.box(x,cap-.022,z,.12,.058,.245,gold,bronze);
}

function gallery(b, temple) {
  const y = temple ? .172 : .118, top = temple ? .806 : .692;
  b.box(0,0,0,1.69,y-.043,1.33,stone,rock);
  b.box(0,y-.043,0,1.746,.043,1.38,chalk,stone);
  stair(b,.69,.607,y,.24);
  b.box(0,y,0,1.252,.837-y,.868,temple ? red : wood,shade);
  for (const side of signs) {
    const front = facade(b,0,side*.434,side>0 ? 0 : Math.PI);
    const end = facade(b,side*.626,0,side*Math.PI/2);
    for (const s of signs) {
      lattice(front,s*.449,y+.069,.27,top-y-.195,side>0);
      lattice(end,s*.202,y+.085,.317,top-y-.216);
      pillar(b,side*.746,s*.559,y,top,temple);
    }
    if (side>0) doors(front,y,.558,top-y-.081);
    else lattice(front,0,y+.08,.498,top-y-.22,false);
    b.box(0,top-.002,side*.581,1.781,.079,.142,temple ? jade : lacquer,shade,true);
    b.box(side*.748,top+.001,0,.115,.076,1.1,wood,shade,true);
    if (temple) {
      b.box(side*.75,y+.127,0,.069,.052,1.101,bronze,red);
      for (const z of [-.3,0,.3]) b.box(side*.75,y,z,.043,.136,.051,lacquer);
    }
    lamp(b,side*.55,top-.154,.716,.098);
  }
  for (const side of signs) pillar(b,side*.301,.559,y,top,temple);
  plaque(facade(b,0,.659),top-.084,.006,.481,.157);
}

function upperHall(b, temple) {
  const y = temple ? 1.005 : .899;
  const h = temple ? .302 : .525;
  b.box(0,.829,0,1.218,y+h-.829,.888,temple ? lacquer : red,shade);
  for (const side of signs) {
    const f = facade(b,0,side*.444,side>0 ? 0 : Math.PI);
    const end = facade(b,side*.609,0,side*Math.PI/2);
    for (let i=-1; i<=1; i++) lattice(f,i*.386,y+.022,.332,h-.093,side>0);
    for (const s of signs) {
      lattice(end,s*.205,y+.022,.337,h-.093);
      if (!temple && side>0) {
        b.box(s*.674,y,side*.535,.05,h-.024,.053,red,wood);
        b.box(s*.194,y,side*.552,.039,h-.024,.051,red,wood);
      }
    }
    if (!temple && side>0) {
      b.box(0,y-.029,side*.547,1.439,.038,.236,wood,bronze,true);
      b.box(0,y+.123,side*.638,1.425,.035,.056,bronze,lacquer);
      for (let i=-3; i<=3; i++) b.box(i*.219,y+.009,side*.634,.031,.114,.032,red);
    }
  }
  b.box(0,y+h-.072,0,temple ? 1.395 : 1.634,.087,temple ? 1.013 : 1.242,jade,shade,true);
}

export function temple(b) {
  gallery(b,true);
  upperHall(b,true);
  roof(b,{ y:.86,rise:.193,lift:.179,back:.93,ridge:.544,curb:.373,pans:9,rows:2,trim:gold });
  roof(b,{ y:1.31,rise:.471,lift:.194,w:.858,d:.681,ridge:.389,pans:11,rows:3,trim:gold,size:.94 });
  b.turn(0,1.842,0,8,[[0,.121,bronze],[.057,.079,gold],[.086,.043,ink],
    [.146,.085,bronze],[.2,.043,gold],[.227,.052,bronze],[.353,0,gold]]);
  for (const s of signs) {
    b.box(s*.359,0,.788,.086,.222,.196,stone,rock);
    b.turn(s*.359,.222,.793,6,[[0,.065,chalk],[.039,.034,stone],[.067,.054,bronze],[.127,0,gold]]);
  }
}

// The split cloth hangs off the gallery, with a fold in plan and two tails.
function pennant(b) {
  b.box(-.706,1.137,.75,.054,.036,.44,bronze,wood,true);
  const f = facade(b,-.719,.843,Math.PI/2);
  for (const s of signs) {
    const at = (u,y) => f.at(s*u,y,-u*.31);
    b.face(at(0,.281),at(.099,.203),at(.099,1.14),at(0,1.14),lacquer,red);
    b.face(at(.099,.203),at(.118,.186),at(.118,1.14),at(.099,1.14),bronze,gold);
    b.face(f.at(0,.476,.004),f.at(s*.082,.701,-.021),f.at(0,.914,.004),null,gold);
    b.face(f.at(0,.582,.005),f.at(s*.047,.7,-.008),f.at(0,.819,.005),null,lacquer);
  }
}

export function inn(b) {
  gallery(b,false);
  upperHall(b,false);
  roof(b,{ y:.754,rise:.127,lift:.083,back:.97,ridge:.568,curb:.402,pans:9,rows:2,size:.77 });
  roof(b,{ y:1.442,rise:.428,lift:.123,ridge:.661,pans:12,rows:3 });
  pennant(b);
}

// The approach follows the first bay of the hexagon rather than cutting
// through a corner column. Return the stone cheeks to the plinth.
function towerSteps(b, f, level) {
  for (let i=0; i<3; i++) {
    const h = level*(3-i)/3, d = .26+i*.057, w = .199+i*.013;
    const p = (s,y,t) => f.at(s*w,y,d+t*.057);
    b.face(p(-1,h,1),p(1,h,1),p(1,h,0),p(-1,h,0),chalk,stone);
    b.face(p(-1,0,1),p(1,0,1),p(1,h,1),p(-1,h,1),rock,stone);
    for (const s of signs) b.face(p(s,0,0),p(s,0,1),p(s,h,1),p(s,h,0),rock,stone);
  }
}

// A three-storey scripture tower with open balustrades around each drum.
export function tower(b) {
  b.turn(0,0,0,6,[[0,.88,rock],[.137,.851,stone],[.152,.896,chalk],[.192,.896,stone],[.193,0,chalk]]);
  for (let level=0; level<3; level++) {
    const r = 1-level*.09, y = .193+level*.827, eave = y+.622, core = r*.577;
    const next = level===2 ? 0 : r*.408;
    spireRoof(b,eave,r,next,next ? .231 : .621,.133);
    b.turn(0,y,0,6,[[0,r*.721,shade],[.055,r*.721,bronze],[.056,core,wood],
      [.619,core,lacquer],[.62,r*.705,bronze],[.683,r*.717,jade]]);
    b.turn(0,y,0,6,[[.683,r*.717,jade],[.684,0,ink]]);
    for (let i=0; i<6; i++) {
      const angle = i*Math.PI/3, [x,,z] = polar(angle,r*.692,y);
      const [cx,,cz] = polar(angle+Math.PI/6,core*Math.cos(Math.PI/6),0);
      const f = facade(b,cx,cz,angle+Math.PI/6);
      b.turn(x,y,z,6,[[.054,.035,wood],[.622,.035,red]]);
      if (level===0 && i===0) {
        doors(f,y+.056,.425,.514);
        towerSteps(b,f,y);
      } else {
        lattice(f,0,y+.134,core*.813,.401,(i+level)%3!==1);
        b.beam([x,y+.18,z],polar(angle+Math.PI/3,r*.692,y+.18),.042,.038,bronze,shade);
      }
    }
  }
  b.turn(0,3.054,0,8,[[0,.125,ink],[.078,.133,bronze],[.135,.053,gold],[.228,.098,bronze],
    [.307,.041,gold],[.357,.069,bronze],[.547,0,gold]]);
}
