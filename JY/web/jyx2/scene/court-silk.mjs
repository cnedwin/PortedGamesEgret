const tau = 2 * Math.PI, gilt = 0xeac175, bronze = 0x956139, shell = 0xffefcb;
const ink = 0x192d34, walnut = 0x5b3026, plum = 0x872c20;

function disc(b, at, x, y, d, r, color, count = 24, start = 0, arc = tau) {
  const p = i => at(x+r*Math.cos(start+i*arc/count),y+r*Math.sin(start+i*arc/count),d);
  const center = at(x,y,d);
  for (let i=0;i<count;i++) b.triangle(color, center, p(i), p(i+1));
}

function rim(b, at, x, y, d, r, width, tone, edge) {
  const p = (i, outer) => at(x+(r+outer*width)*Math.cos(i*tau/32),
    y+(r+outer*width)*Math.sin(i*tau/32),d-.015*outer);
  for (let i=0;i<32;i++) b.face(tone,p(i,0),p(i+1,0),p(i+1,1),p(i,1),edge);
}

function drum(b, at, x, y, r, back, front) {
  const p = (i,d) => at(x+r*Math.cos(i*tau/32),y+r*Math.sin(i*tau/32),d);
  for (let i=0;i<32;i++) b.face(walnut,p(i,back),p(i+1,back),p(i+1,front),p(i,front),bronze);
}

// Two opposing half moons and their eyes sit inside a beveled octant scale.
export function cloudMirror(b, {at,beam}, y, r) {
  const p = (s,h,d) => at(s*r,y+h*r,d*r);
  for (const side of [-1,1]) {
    beam(side*r*.69,0,0,.37*r,.10*r,.39,bronze,walnut);
    beam(side*r*.69,.10*r,-.063,.135*r,y-.48*r,.13,0x34555a,ink);
    beam(side*r*.69,y-.52*r,-.062,.24*r,.074*r,.17,gilt);
  }
  drum(b,p,0,0,1,-.073,.043);
  disc(b,p,0,0,.028,1,ink,32);
  rim(b,p,0,0,.058,.934,.07,shell,bronze);
  rim(b,p,0,0,.062,.67,.042,gilt,bronze);
  disc(b,p,0,0,.056,.672,shell,16,-Math.PI/2,Math.PI);
  disc(b,p,0,.336,.07,.336,shell,16,Math.PI/2,Math.PI);
  disc(b,p,0,-.336,.07,.336,ink,16,-Math.PI/2,Math.PI);
  for (const sign of [-1,1]) disc(b,p,0,sign*.336,.083,.111,sign>0 ? ink : shell,12);
  const trigrams = [7,3,5,1,0,4,2,6];
  for (let i=0;i<8;i++) {
    const a = i*tau/8;
    const mark = (s,h) => p(s*Math.cos(a)+h*Math.sin(a),h*Math.cos(a)-s*Math.sin(a),.056);
    for (let k=0;k<3;k++) {
      const h=.754+.055*k;
      for (const [l,r] of trigrams[i] & (1<<k) ? [[-.154,.154]] : [[-.154,-.03],[.03,.154]]) {
        b.face(gilt,mark(l,h),mark(r,h),mark(r,h+.033),mark(l,h+.033));
      }
    }
  }
}

function lotusSeal(b, at, x, y, r, d) {
  for (let i=-2;i<=2;i++) {
    const a = i*.60;
    const p = (u,v,h) => at(x+r*(v*Math.sin(a)+u*Math.cos(a)),y+r*(v*Math.cos(a)-u*Math.sin(a)),d+h);
    const k=1-.12*Math.abs(i);
    for (const side of [-1,1]) {
      const shoulder = p(.222*side,.49*k,.012);
      b.triangle(plum,p(0,0,0),shoulder,p(0,.52*k,.032),gilt);
      b.triangle(gilt,shoulder,p(0,.52*k,.032),p(0,k,.008),shell);
    }
  }
  for (const sign of [-1,1]) {
    b.triangle(gilt,at(x,y,d+.013),at(x+r*sign*.92,y+r*.08,d+.01),at(x,y-.21*r,d+.02),bronze);
  }
}

export function pennant(b, {at,beam}, x, h, w, length) {
  const light = 0xf5c050, dark = 0xb4591e;
  beam(x,h-.05,.055,w+.126,.061,.124,bronze,walnut);
  const p = (i,v) => at(x+(i/8-.5)*w, h-.05-length*v,
    .093+.016*Math.cos(i*Math.PI*.75)+v*v*.042);
  for (let i=0;i<8;i++) {
    const c=i%3===0 ? dark : light;
    b.face(c,p(i,0),p(i+1,0),p(i+1,.88),p(i,.88),i%3===1 ? dark : light);
    b.face(plum,p(i,.88),p(i+1,.88),p(i+1,.92),p(i,.92),gilt);
    b.triangle(c,p(i,.92),p(i+1,.92),p(i+.5,1),bronze);
  }
  for (const s of [-1,1]) {
    const u=x+s*(w/2+.019);
    b.turn(...at(u,h-length-.04,.078),5,[[0,.024,plum],[.19,.045,plum],
      [.23,.036,gilt],[.26,.014,bronze],[length,.014,gilt],[length+.02,0,gilt]]);
  }
  drum(b,at,x,h-length*.42,w*.402,.071,.144);
  disc(b,at,x,h-length*.42,.143,w*.398,plum,32);
  rim(b,at,x,h-length*.42,.159,w*.35,w*.052,shell,gilt);
  lotusSeal(b,at,x,h-length*.54,w*.34,.163);
}

// The silk gathers at the same rail at both ends. Each fold has a curved hem.
export function valance(b, {at,beam}, span, h) {
  const bays = Math.round(span/2), width=(span-.1)/bays;
  beam(0,h-.074,.052,span-.045,.077,.11,bronze,walnut);
  for (let j=0;j<bays;j++) {
    const x=(j-bays/2)*width;
    const p = (i,v) => {
      const drop = v*(.27+.315*Math.sin(Math.PI*i/12));
      const depth = i>=4 && i<=8 ? drop*.158 : v*(.064+.047*Math.cos(i*2.61));
      return at(x+i*width/12,h-.052-drop,.081+depth);
    };
    for (let i=0;i<12;i++) {
      b.face(i%2 ? 0x224755 : 0x2c6473,p(i,0),p(i+1,0),p(i+1,.91),p(i,.91),
        i%2 ? 0x437c83 : 0x67a499);
      b.face(gilt,p(i,.91),p(i+1,.91),p(i+1,1),p(i,1),shell);
    }
    if (j) b.turn(...at(x,h-.702,.109),6,[[0,.046,0x286071],[.24,.068,0x85b2ad],
      [.332,.064,gilt],[.36,.018,bronze],[.602,.017,gilt],[.617,0,gilt]]);
    // A raised, tapering cloud scroll picked out on the deepest fold.
    let previous;
    for (let i=0;i<=20;i++) {
      const t=i/20, a=t*7.45-.62, r=.146*(1-.78*t);
      const s=x+width*.50+r*Math.cos(a), y=h-.31+r*Math.sin(a);
      const mark = sign => {
        const v = y+sign*.021*Math.sin(a);
        return at(s+sign*.021*Math.cos(a),v,.087+(h-.052-v)*.158);
      };
      const pair=[mark(-1),mark(1)];
      if (previous) b.face(shell,...previous,pair[1],pair[0],0xb6d8be);
      previous=pair;
    }
  }
}

// A continuous ink wash folded over the hinges. Sample both sides of each
// hinge so the ridge lines and the paper share exactly the same creases.
export function landscape(b, {at,beam}, n, h, dusk = false) {
  const step = .94, left = -step*n/2, tall = h-.258, m = n*8;
  const fold = u => .041+.062*Math.abs(1-2*Math.abs((u/16)%1));
  const p = (u,v,d=0) => at(left+u*step/8,.151+tall*v,fold(u)+d);
  const far = dusk ? 0xba7550 : 0x91a492, near = dusk ? 0x4f3137 : 0x37555a;
  const peaks = [0,.19,.29,.22,.60,.36,.47,.19,.28,.51,.72,.46,.24,.20,.44,.28,.36,.17,.25,.08];
  const height = (i,shift) => peaks[(i+shift)%peaks.length]*(.84+.16*Math.sin(i*.45));
  for (let i=0;i<m;i++) {
    b.face(0xf5dfba,p(i,0),p(i+1,0),p(i+1,1),p(i,1),dusk ? 0xc77354 : 0xd1ccb0);
    for (const [z,shift,offset,scale,color,fade] of [
      [.009,3,.269,.80,far,0xe6d9ba],[.019,0,.116,.9,dusk ? 0x784842 : 0x577679,0xc1c7aa],
      [.029,12,.014,.56,near,0x637368]]) {
      const a=height(i,shift)*scale+offset, c=height(i+1,shift)*scale+offset;
      b.face(fade,p(i,0,z),p(i+1,0,z),p(i+1,c,z),p(i,a,z),color);
      if (c-a>.104) b.triangle(color,p(i,a,z+.004),p(i+1,c,z+.004),p(i+.57,a*.69,z+.004),fade);
    }
  }
  // Keep the sun and seal within individual leaves.
  const sun = m-4.1;
  disc(b,(x,y,d)=>p(sun+x*8/step,.776+y/tall,d),0,0,.006,.157,0xc55634,18);
  b.face(plum,p(1.3,.73,.034),p(2,.73,.034),p(2,.86,.034),p(1.3,.86,.034));
  for (let i=0;i<=n;i++) {
    const s=left+i*step;
    beam(s,.087,fold(i*8),.051,h-.116,.092,bronze,walnut);
  }
  for (const y of [.094,h-.116]) {
    beam(0,y,.065,step*n+.119,.071,.148,walnut,ink);
    beam(0,y+.043,.141,step*n+.134,.027,.019,gilt,bronze);
  }
}

// Decorative lacquer cases hung in pairs on an open carved wall stand.
export function rack(b, {at,beam}, h) {
  for (const sign of [-1,1]) {
    beam(sign*.507,h-.68,.06,.084,.662,.14,0x8c4f32,walnut);
    beam(sign*.507,h-.077,.071,.148,.084,.161,gilt,walnut);
  }
  for (let row=0;row<2;row++) {
    const y=h-.219-row*.258;
    for (const s of [-.507,.507]) beam(s,y-.052,.081,.107,.079,.154,bronze,walnut);
    const p=(u,v,d) => at((row ? -1 : 1)*u, y+v+.047*u*u, d-.073);
    for (const [l,r,c] of [[-.83,-.74,gilt],[-.74,.333,row ? plum : ink],[.333,.409,gilt],
      [.409,.711,walnut],[.711,.8,gilt]]) {
      b.face(ink,p(l,0,.214),p(r,0,.214),p(r,.092,.214),p(l,.092,.214),c);
      b.face(c,p(l,.092,.214),p(r,.092,.214),p(r,.092,.128),p(l,.092,.128),shell);
    }
    beam(row ? -.37 : .37,y-.043,.099,.055,.202,.105,gilt,bronze);
  }
}

// A woody runner follows the soffit. The hanging stems attach at the
// runner's sampled nodes, leaving the existing window sills and lamps clear.
export function wisteria(b, {at,beam}, span, h) {
  const count=span*4, green=0x466254, bud=0xe6cfdf;
  const vine = i => h-.247+.075*Math.cos(i*.73);
  const u = i => (i/count-.5)*(span-.39);
  for (let i=0;i<=count;i++) {
    const x=u(i), y=vine(i);
    if (i%4===0) beam(x,y-.019,.061,.047,.063,.134,bronze,walnut);
    if (i) {
      const a=u(i-1), v=vine(i-1);
      b.face(0x4e3a28,at(a,v,.112),at(x,y,.112),at(x,y+.048,.112),at(a,v+.048,.112),0xad8852);
    }
    for (const side of [-1,1]) {
      const s=x+side*.108, tip=at(x+side*.171,y+.12*Math.sin(i*1.5+side),.177);
      b.triangle(green,at(x,y,.112),at(s,y+.085,.151),tip,0xb0bf72);
      b.triangle(0x334f46,at(x,y,.112),at(s,y-.069,.176),tip,0x789263);
    }
    if (i%5===0 || i%5===3) continue;
    const n=4+(i*7)%5;
    for (let k=0;k<n;k++) {
      const a=y-k*.103, w=.121*(1-.59*k/n), s=x+.032*Math.sin(k*1.13);
      const t=x+.032*Math.sin((k+1)*1.13);
      const d=k ? .118 : .112;
      b.face(green,at(s-.01,a,d),at(s+.01,a,d),at(t+.01,a-.103,.118),at(t-.01,a-.103,.118));
      for (const side of [-1,1]) {
        const edge=at(s+side*w,a-.064,.151), tip=at(s+side*w*.56,a-.169,.163);
        b.triangle(k<2 ? 0x765885 : 0xa78db4,at(s,a,d),edge,tip,bud);
        b.triangle(0x856498,at(s,a,d),at(s,a-.096,.169),tip,k%2 ? bud : 0xd8b3d9);
      }
    }
  }
}
