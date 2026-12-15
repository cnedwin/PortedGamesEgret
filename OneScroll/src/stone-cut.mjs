import { createGeometry3D, linearColor3D } from '@egret/engine/world3d';

const tau = Math.PI*2;
const jade = 0x727d71, deep = 0x434f48, shade = 0x566156, edge = 0xbeb59e, pale = 0xd4c9ad;

// Small sculpted forms share vertices around each ridge. Both halves of an
// incised line are actual slopes, so the highlight follows the morning sun.
function stone(sculpt=false, distant=false) {
  const positions=[], colors=[], indices=[];
  function point(x,y,z,c) {
    colors.push(...linearColor3D(c));
    return positions.push(x,y,z) / 3 - 1;
  }
  function tri(i,j,k,reverse=false) {
    if(reverse) indices.push(k,j,i);
    else indices.push(i,j,k);
  }

  // A tapered, triangular-section cut along a broken curve in the facade.
  // A negative side mirrors its shape without turning its normals inside out.
  function cut(path, side=1, base=.187, height=.045, light=edge, dark=shade) {
    let prior;
    path.forEach(([x,y,r], i)=>{
      const a=path[Math.max(0,i-1)], b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0], dy=b[1]-a[1], k=r/Math.hypot(dx,dy);
      const n=point(side*(x+k*dy),y-k*dx,base,dark);
      point(side*x,y,base+height*Math.min(1,.54+r*12),light);
      point(side*(x-k*dy),y+k*dx,base,dark);
      if (i) for (let j=0; j<2; j++) {
        tri(prior+j,n+j,prior+j+1,side<0);
        tri(prior+j+1,n+j,n+j+1,side<0);
      }
      prior=n;
    });
  }

  // An almond-shaped boss, cut from the same block as its recessed rim.
  function boss(x,y,z,rx,ry,depth,rim,top,count=8,tilt=0) {
    if(distant) count=Math.max(4, Math.ceil(count*.6));
    const centre=point(x,y,z+depth,top);
    const c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0; i<count; i++) {
      const a=i*tau/count;
      const px=rx*Math.cos(a), py=ry*Math.sin(a);
      point(x+px*c-py*s,y+px*s+py*c,z,rim);
      tri(centre,centre+1+i,centre+1+(i+1)%count);
    }
    if(sculpt) {
      // Cut back into the core. At an oblique angle the mane and jaw still
      // carry their own silhouette, with no open undersides between curls.
      const back=point(x,y,z-Math.max(.048,depth*1.58),rim);
      for(let i=0; i<count; i++) tri(back,centre+1+(i+1)%count,centre+1+i);
    }
  }
  function body(x,rows,count) {
    if(distant) count=Math.max(5,Math.floor(count*.7));
    let prior;
    for (const [y,z,r,d,pigment] of rows) {
      const start=positions.length/3;
      for (let i=0; i<count; i++) {
        const a=i*tau/count;
        point(x+r*Math.sin(a),y,z+d*Math.cos(a),pigment);
        if(prior===undefined) continue;
        const j=(i+1)%count;
        tri(prior+i,prior+j,start+i);
        tri(prior+j,start+j,start+i);
      }
      prior=start;
    }
  }
  return {cut,boss,body,build:()=>createGeometry3D({positions,indices,colors})};
}

export function flowerPanel(width,height) {
  const {cut,boss,build}=stone();
  const long=width>2.7, wide=width>height;
  const radius=Math.min(height*.306,width*.285);
  const petals=long ? 8 : 6;
  for (let i=0;i<petals;i++) {
    const angle=tau*i/petals;
    const r=radius*.597;
    boss(Math.cos(angle)*r,Math.sin(angle)*r,.191,radius*.496,radius*.238,.053,
      jade,i%2 ? pale : edge,6,angle);
  }
  boss(0,0,.209,radius*.38,radius*.38,.061,deep,0xc5b499,10);
  for(const side of [-1,1]) {
    const draw=(pts,raise=.043,top=pale)=>
      cut(pts.map(([x,y,r])=>[x*width*.5,y*height,r*height]),side,.189,raise,top);
    if (!wide) {
      draw([[.03,.209,.016],[.38,.286,.04],[.55,.35,.009]]);
      draw([[.03,-.209,.016],[.38,-.286,.04],[.55,-.35,.009]]);
      continue;
    }
    // A flowering tendril turns back at each end. Narrower bays use only
    // the outer stem, while the main panel carries paired long-tailed birds.
    draw([[.18,-.119,.014],[.32,-.253,.047],[.51,-.278,.045],[.68,-.163,.04],
      [.817,-.132,.047],[.862,.009,.046],[.801,.115,.041],[.747,.04,.014]],.044,edge);
    draw([[.61,-.197,.01],[.71,-.266,.065],[.824,-.244,.004]],.028,0xaca585);
    if (!long) {
      draw([[.21,.068,.018],[.36,.217,.063],[.57,.218,.039],[.67,.043,.039],[.56,-.007,.018]]);
      continue;
    }
    // Head, bill, neck and breast. The folded lower wing sits in a deeper bed.
    draw([[.132,.064,.004],[.208,.142,.054],[.252,.152,.078],[.297,.045,.057],
      [.362,-.036,.103],[.455,-.077,.099],[.531,-.056,.035]],.073);
    boss(side*width*.116,height*.167,.251,.013,.012,.007,deep,deep,6);
    draw([[.365,-.013,.011],[.41,.131,.074],[.501,.235,.077],[.617,.294,.003]],.079);
    draw([[.402,-.069,.008],[.485,.056,.06],[.625,.176,.012]],.061,edge);
    draw([[.446,-.068,.019],[.539,-.02,.051],[.71,.056,.006]],.055,pale);
    draw([[.495,-.069,.023],[.624,-.109,.041],[.727,-.056,.006]],.041,edge);
    draw([[.134,.196,.016],[.246,.303,.043],[.321,.251,.021],[.35,.3,.006]],.026,0xa5ad96);
    draw([[.724,.189,.01],[.82,.28,.053],[.896,.198,.012]],.033,edge);
  }
  return build();
}

// A seated stone lion. The scalloped mane wraps a broad forehead, with a
// recessed eye socket, drooping moustache and a dark open mouth on each face.
export function guardianStone(distant=false) {
  const {body,boss,cut,build}=stone(true,distant);
  body(0,[[.32,-.043,.181,.166,shade],[.429,-.051,.203,.174,0x8a9181],
    [.552,-.039,.161,.157,0x888c7b],[.698,.046,.189,.172,shade],[.814,.067,.231,.191,jade],
    [.944,.048,.194,.172,0xaaa58d],[1.002,.054,.101,.116,0xbdb69f],[1.019,.047,.002,.002,edge]],10);
  for (const side of [-1,1]) {
    body(side*.101,[[.313,.148,.081,.131,shade],[.376,.15,.087,.125,edge],
      [.413,.134,.069,.083,0x979482],[.57,.093,.064,.086,edge],[.64,.074,.076,.088,jade]],6);
    if(!distant) for (const j of [-1,0,1]) boss(side*.101+j*.04,.369,.238,.025,.03,.04,jade,pale,5);
    // Ears are cut back into the face of the mane.
    boss(side*.183,.928,.071,.077,.103,.118,jade,edge,8,-side*.39);
    boss(side*.182,.936,.157,.045,.063,.031,deep,0x85897c,6,-side*.39);
  }
  const locks=distant ? 7 : 11;
  for(let i=0; i<locks; i++) {
    const a=(i/(locks-1)-.5)*4.19;
    const x=.193*Math.sin(a), y=.793+.182*Math.cos(a);
    const radius=distant ? .103 : .081;
    boss(x,y,.123,radius,radius,.109,shade,0xbeb59d,8,a);
    if(!distant) boss(x,y,.209,.043,.045,.036,0x6c7467,0xc4bca5,6);
  }
  boss(0,.764,.178,.196,.191,.156,0x7a8272,0xbeb69c,12);
  boss(0,.673,.258,.127,.091,.077,jade,edge,10);
  boss(0,.68,.304,.107,.036,.029,shade,0x43453e,8);
  for (const side of [-1,1]) {
    // Chiselled eye line, heavy brow and cheek sweep.
    boss(side*.078,.816,.268,.055,.033,.031,0x656d60,0x383c34,8,side*.17);
    boss(side*.076,.817,.292,.021,.014,.013,0x6d7365,0xbdb9a3,5);
    cut([[.009,.835,.016],[.067,.874,.034],[.126,.877,.028],[.169,.841,.006]],
      side,.249,.073,pale,jade);
    cut([[.166,.818,.011],[.153,.748,.026],[.132,.69,.032],[.113,.64,.006]],
      side,.218,.064,edge,jade);
    boss(side*.072,.737,.283,.081,.059,.075,0x787e71,pale,8,-side*.25);
    boss(side*.065,.695,.332,.013,.023,.011,0x93927c,edge,4);
    if(!distant) cut([[.015,.61,.006],[.062,.578,.017],[.131,.576,.006]],side,.156,.052,edge,deep);
  }
  boss(0,.767,.325,.063,.034,.038,deep,0x747668,8);
  boss(0,.526,.197,.048,.061,.048,jade,0xb2a68b,8);
  return build();
}

// A pierced, ruyi-shaped spandrel wraps each side of the central bays.
export function carvedSpandrel() {
  const {cut,boss,build}=stone();
  cut([[.14,.065,.028],[.21,.094,.062],[.296,.151,.067],[.335,.233,.057],
    [.441,.277,.049],[.578,.284,.032],[.71,.354,.009]],1,.126,.061,edge,jade);
  cut([[.16,.158,.016],[.209,.232,.045],[.29,.259,.024],[.322,.298,.008]],1,.151,.045,pale,shade);
  boss(.236,.169,.171,.068,.074,.046,deep,edge,10,Math.PI/5);
  boss(.236,.169,.211,.038,.039,.025,jade,0xbdb4a0,7);
  return build();
}
