const brass = 0xb28041, gilt = 0xf1cd83, bronze = 0x52645b, ebony = 0x352226;
const ivory = 0xfff2cf, jade = 0x77a899, wine = 0x923d2e;
const circle = 2 * Math.PI;

// Each petal has a raised keel and a cupped, two-tone lip.
function blossom(b, x, y, z, r, white) {
  const rim = white ? 0xfff9e9 : 0xffdb81;
  const shadow = white ? 0xba91a0 : 0xb84520;
  for (const tier of [0, 1]) {
    const count = tier ? 7 : 10;
    for (let i = 0; i < count; i++) {
      const t = circle * (i + tier * .5) / count;
      const p = (d, h, u = 0) => [x + r * (Math.cos(t)*d - Math.sin(t)*u),
        y + r*h, z + r * (Math.sin(t)*d + Math.cos(t)*u)];
      const foot = p(.08, .02), ridge = p(tier ? .34 : .59, tier ? .52 : .29);
      const tip = p(tier ? .64 : 1, tier ? .98 : .52 + .11*(i%2));
      for (const side of [-1, 1]) {
        const wing = p(tier ? .37 : .58, tier ? .39 : .16, side * (tier ? .21 : .25));
        b.triangle(shadow, foot, wing, ridge, rim);
        b.triangle(white ? 0xe2d3d0 : 0xe68837, wing, ridge, tip, rim);
      }
    }
  }
  b.turn(x,y,z,8, [[.17*r,.21*r,brass],[.57*r,.25*r,gilt],[.66*r,0,0xffed96]]);
}

export function offering(b, f, white = true, r = .29) {
  const p = f.at(0,0);
  b.turn(...p, 12, [[0,.44*r,bronze],[.10*r,.52*r,gilt],[.19*r,.38*r,bronze],
    [.34*r,.85*r,jade],[.43*r,.91*r,ivory],[.46*r,.83*r,brass],[.4*r,0,0x39656a]]);
  blossom(b, ...f.at(0,.40*r), r, white);
}

// Stitched volumes sit on the long axis of the fitted cabinet or desk.
export function sutras(b, f, cover = 0x315767) {
  const { beam, at } = f;
  for (let i = 0; i < 3; i++) {
    const s = (i%2)*.044 - .02, h = i*.077, d = i*.014;
    beam(s,h,d,.56,.066,.365,0xf3dca4,0xa47a50);
    beam(s,h+.066,d,.574,.011,.38,i === 1 ? wine : cover);
    beam(s-.244,h+.004,d,.067,.068,.383,cover);
  }
  beam(.17,.231,.014,.097,.006,.276,ivory);
  beam(.17,.237,.006,.029,.004,.205,ebony);
  for (let i = 0; i < 4; i++) {
    const z = i*.092 - .123;
    b.face(gilt, at(-.307,.231,z), at(-.307,.231,z+.021), at(-.205,.236,z+.021), at(-.205,.236,z));
  }
}

export function censer(b, f) {
  const { at, beam } = f;
  beam(0,0,0,.94,.048,.64,wine,ebony);
  beam(0,.048,0,.88,.022,.57,brass);
  beam(0,.07,0,.82,.022,.52,ebony);
  b.turn(...at(0,.092), 16, [[0,.16,bronze],[.052,.19,gilt],[.11,.129,bronze],
    [.19,.249,0x384b43],[.274,.255,0x768675],[.31,.216,brass],[.344,.24,gilt],
    [.366,.207,brass],[.329,0,0x6c5a4c]]);
  for (const side of [-1,1]) {
    // Raised loop handles, fastened through both shoulders of the bowl.
    let prev;
    for (let i = 0; i <= 7; i++) {
      const t = i*Math.PI/7;
      const edge = r => at(side*(.207 + r*Math.sin(t)),.39 - r*.76*Math.cos(t),0);
      const pair = [edge(.102),edge(.149)];
      if (prev) b.face(brass,...prev,pair[1],pair[0],gilt);
      prev = pair;
    }
  }
  for (let i=-1;i<=1;i++) {
    const s=i*.073;
    beam(s,.416,0,.022,.351,.022,0xdca250,wine);
    beam(s,.767,0,.024,.029,.024,0xff9350);
  }
}

export function qin(b, f, scale = 1) {
  const { at, beam } = f;
  const p = (x,y,z) => at(x*scale,y,z*scale);
  for (const s of [-.34,.34]) beam(s*scale,0,0,.07*scale,.047,.19*scale,brass,ebony);
  const cuts = [[-.454,.109],[-.402,.129],[-.35,.096],[-.27,.114],
    [.06,.133],[.13,.101],[.19,.137],[.36,.154],[.435,.147],[.46,.11]];
  for (let i=1;i<cuts.length;i++) {
    const [x,w] = cuts[i-1], [u,v] = cuts[i];
    for (const sign of [-1,1]) {
      const a=p(x,.104,w*sign), c=p(u,.104,v*sign);
      b.face(ebony,p(x,.044,w*sign),p(u,.044,v*sign),c,a,wine);
      b.face(0x552529,a,c,p(u,.132,0),p(x,.132,0),0x81382c);
    }
  }
  for (const s of [-.403,.377]) beam(s*scale,.101,0,.022*scale,.047,.231*scale,gilt);
  for (let i=-3;i<=3;i++) {
    const z=i*.024;
    b.face(ivory,p(-.392,.148,z*.7),p(-.392,.148,z*.7+.006),p(.366,.148,z+.006),p(.366,.148,z));
  }
  for (const [s,w] of [cuts[0],cuts.at(-1)]) {
    b.face(ebony,p(s,.044,-w),p(s,.044,w),p(s,.104,w),p(s,.104,-w),wine);
    b.triangle(wine,p(s,.104,-w),p(s,.104,w),p(s,.132,0));
  }
}

// Turn the profile around the existing column rather than replacing its shaft.
export function collar(b, f, h, color, bloom = false) {
  b.turn(...f.at(0,h-.37), 12, [[0,.197,brass],[.046,.223,gilt],[.08,.211,color],
    [.224,.218,color],[.26,.25,brass],[.31,.273,gilt],[.37,.245,color],[.39,0,brass]]);
  if (bloom) blossom(b, ...f.at(0,h+.016), .354, true);
}
